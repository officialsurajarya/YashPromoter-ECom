import Order from '../models/Order.js';
import Payment from '../models/Payment.js';
import Cart from '../models/Cart.js';
import { ApiError, ApiResponse, asyncHandler } from '../utils/helpers.js';
import {
  verifyRazorpaySignature,
  verifyWebhookSignature,
} from '../services/razorpayService.js';
import { restoreInventory } from '../services/inventoryService.js';
import { sendEmail, emailTemplates } from '../config/mailer.js';

export const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  // Idempotency check: if already paid with same payment ID, return success safely
  if (order.paymentStatus === 'PAID') {
    const existingPayment = await Payment.findOne({
      order: order._id,
      razorpayPaymentId: razorpay_payment_id,
    });
    if (existingPayment) {
      return res.json(new ApiResponse(200, { order, payment: existingPayment }, 'Payment already verified.'));
    }
    throw new ApiError(409, 'This order has already been paid.');
  }

  const isValid = verifyRazorpaySignature({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
    razorpaySignature: razorpay_signature,
  });

  if (!isValid) {
    await Payment.findOneAndUpdate(
      { order: order._id, razorpayOrderId: razorpay_order_id },
      { status: 'FAILED', failureReason: 'Invalid payment signature' }
    );
    throw new ApiError(400, 'Payment signature verification failed.');
  }

  const payment = await Payment.findOneAndUpdate(
    { order: order._id, razorpayOrderId: razorpay_order_id },
    {
      razorpayPaymentId: razorpay_payment_id,
      razorpaySignature: razorpay_signature,
      status: 'CAPTURED',
    },
    { new: true }
  );

  order.paymentStatus = 'PAID';
  order.orderStatus = 'Payment Confirmed';
  order.statusHistory.push({
    status: 'Payment Confirmed',
    note: `Razorpay payment verified (Ref: ${razorpay_payment_id}).`,
  });
  await order.save();

  // Clear user or guest cart after successful payment
  if (order.user) {
    await Cart.findOneAndUpdate({ user: order.user }, { items: [], couponCode: null });
  } else if (req.headers['x-session-id']) {
    await Cart.findOneAndUpdate(
      { sessionId: req.headers['x-session-id'] },
      { items: [], couponCode: null }
    );
  }

  const tpl = emailTemplates.orderConfirmation(order);
  await sendEmail({
    to: order.shippingAddress.email,
    subject: tpl.subject,
    html: tpl.html,
  }).catch(() => {});

  res.json(new ApiResponse(200, { order, payment }, 'Payment verified and order confirmed.'));
});

export const handlePaymentFailure = asyncHandler(async (req, res) => {
  const { orderId, razorpay_order_id, reason } = req.body;
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (order.paymentStatus === 'PAID') {
    throw new ApiError(400, 'Cannot mark an already paid order as failed.');
  }

  if (order.paymentStatus !== 'FAILED') {
    order.paymentStatus = 'FAILED';
    order.orderStatus = 'Cancelled';
    order.statusHistory.push({
      status: 'Cancelled',
      note: reason || 'Online payment failed or was cancelled.',
    });
    await order.save();
    await restoreInventory(order.items);
  }

  await Payment.findOneAndUpdate(
    { order: order._id, razorpayOrderId: razorpay_order_id },
    { status: 'FAILED', failureReason: reason || 'Payment failed' }
  );

  res.json(new ApiResponse(200, { order }, 'Payment failure recorded and inventory restored.'));
});

export const razorpayWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const rawBody = req.rawBody || JSON.stringify(req.body);

  if (!verifyWebhookSignature(rawBody, signature)) {
    throw new ApiError(400, 'Invalid Razorpay webhook signature.');
  }

  const event = req.body;
  const eventId = req.headers['x-razorpay-event-id'] || event?.payload?.payment?.entity?.id;

  // Idempotent duplicate webhook check
  if (eventId) {
    const duplicate = await Payment.findOne({ webhookEventId: eventId });
    if (duplicate) {
      return res.json({ status: 'ok', duplicate: true });
    }
  }

  if (event.event === 'payment.captured') {
    const entity = event.payload.payment.entity;
    const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
    if (payment && payment.status !== 'CAPTURED') {
      payment.razorpayPaymentId = entity.id;
      payment.status = 'CAPTURED';
      payment.webhookEventId = eventId;
      await payment.save();

      const order = await Order.findById(payment.order);
      if (order && order.paymentStatus !== 'PAID') {
        order.paymentStatus = 'PAID';
        order.orderStatus = 'Payment Confirmed';
        order.statusHistory.push({
          status: 'Payment Confirmed',
          note: `Confirmed via Razorpay webhook (${entity.id}).`,
        });
        await order.save();
      }
    }
  } else if (event.event === 'payment.failed') {
    const entity = event.payload.payment.entity;
    const payment = await Payment.findOne({ razorpayOrderId: entity.order_id });
    if (payment && payment.status === 'CREATED') {
      payment.status = 'FAILED';
      payment.failureReason = entity.error_description || 'Webhook payment.failed';
      payment.webhookEventId = eventId;
      await payment.save();
    }
  }

  res.json({ status: 'ok' });
});
