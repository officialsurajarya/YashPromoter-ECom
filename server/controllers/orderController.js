import crypto from 'crypto';
import Order from '../models/Order.js';
import Cart from '../models/Cart.js';
import Coupon from '../models/Coupon.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import { ApiError, ApiResponse, asyncHandler } from '../utils/helpers.js';
import { reserveInventory, restoreInventory } from '../services/inventoryService.js';
import { calculateOrderTotals } from '../services/pricingService.js';
import { createRazorpayOrder } from '../services/razorpayService.js';
import Payment from '../models/Payment.js';
import { sendEmail, emailTemplates } from '../config/mailer.js';

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `NP-${datePart}-${rand}`;
};

export const placeOrder = asyncHandler(async (req, res) => {
  const {
    shippingAddress,
    billingAddress,
    paymentMethod,
    couponCode,
    directItems,
  } = req.body;

  if (!['COD', 'RAZORPAY'].includes(paymentMethod)) {
    throw new ApiError(400, 'Invalid payment method. Choose RAZORPAY or COD.');
  }

  let sourceItems = [];
  let cartDoc = null;

  if (Array.isArray(directItems) && directItems.length > 0) {
    sourceItems = directItems;
  } else {
    const query = req.user ? { user: req.user._id } : { sessionId: req.headers['x-session-id'] };
    cartDoc = await Cart.findOne(query);
    if (!cartDoc || cartDoc.items.length === 0) {
      throw new ApiError(400, 'Your cart is empty.');
    }
    sourceItems = cartDoc.items.map((i) => ({
      productId: i.product.toString(),
      variantId: i.variant ? i.variant.toString() : null,
      quantity: i.quantity,
    }));
  }

  // Resolve fresh prices & metadata from database (never trust client prices)
  const resolvedItems = [];
  for (const item of sourceItems) {
    const product = await Product.findOne({ _id: item.productId, isPublished: true });
    if (!product) throw new ApiError(404, 'One or more products are no longer available.');

    let variant = null;
    if (item.variantId) {
      variant = await ProductVariant.findOne({
        _id: item.variantId,
        product: product._id,
        isActive: true,
      });
      if (!variant) throw new ApiError(404, `Selected variant for ${product.name} is unavailable.`);
    }

    const price = variant ? variant.sellingPrice : product.sellingPrice;
    const mrp = variant ? variant.mrp : product.mrp;
    const sku = variant ? variant.sku : product.sku;
    const image = (variant && variant.image) || product.images[0] || '';
    const variantLabel = variant
      ? `${variant.colorName}${variant.size ? ` • ${variant.size}` : ''}`
      : '';

    resolvedItems.push({
      product: product._id,
      variant: variant?._id || null,
      name: product.name,
      sku,
      image,
      variantLabel,
      quantity: Math.max(1, Number(item.quantity) || 1),
      mrp,
      price,
    });
  }

  const effectiveCoupon = couponCode || cartDoc?.couponCode || null;
  const totals = await calculateOrderTotals(resolvedItems, effectiveCoupon);

  // Atomically reserve inventory
  await reserveInventory(resolvedItems);

  const orderNumber = generateOrderNumber();
  const estDelivery = new Date();
  estDelivery.setDate(estDelivery.getDate() + 4);

  let order;
  try {
    order = await Order.create({
      orderNumber,
      user: req.user?._id || null,
      guestEmail: shippingAddress.email.toLowerCase(),
      guestPhone: shippingAddress.phone,
      items: resolvedItems,
      shippingAddress,
      billingAddress: billingAddress || shippingAddress,
      subtotal: totals.subtotal,
      discount: totals.discount,
      couponCode: totals.couponCode,
      shippingCharge: totals.shippingCharge,
      taxRatePercent: totals.taxRatePercent,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      paymentMethod,
      paymentStatus: 'PENDING',
      orderStatus: 'Order Placed',
      statusHistory: [
        {
          status: 'Order Placed',
          note:
            paymentMethod === 'COD'
              ? 'Order placed with Cash on Delivery.'
              : 'Order created. Awaiting online payment confirmation.',
        },
      ],
      estimatedDelivery: estDelivery,
      invoiceNumber: `INV-${orderNumber}`,
    });

    if (totals.couponCode) {
      await Coupon.findOneAndUpdate({ code: totals.couponCode }, { $inc: { usedCount: 1 } });
    }

    let razorpayOrder = null;
    if (paymentMethod === 'RAZORPAY') {
      razorpayOrder = await createRazorpayOrder({
        amountInRupees: totals.totalAmount,
        receipt: orderNumber,
        notes: { orderId: order._id.toString(), orderNumber },
      });

      await Payment.create({
        order: order._id,
        user: req.user?._id || null,
        gateway: 'RAZORPAY',
        razorpayOrderId: razorpayOrder.id,
        amount: totals.totalAmount,
        currency: 'INR',
        status: 'CREATED',
        idempotencyKey: `order_${order._id}_${razorpayOrder.id}`,
      });
    } else {
      await Payment.create({
        order: order._id,
        user: req.user?._id || null,
        gateway: 'COD',
        amount: totals.totalAmount,
        currency: 'INR',
        status: 'CREATED',
        idempotencyKey: `cod_${order._id}`,
      });

      if (cartDoc) {
        cartDoc.items = [];
        cartDoc.couponCode = null;
        await cartDoc.save();
      }

      const tpl = emailTemplates.orderConfirmation(order);
      await sendEmail({
        to: shippingAddress.email,
        subject: tpl.subject,
        html: tpl.html,
      }).catch(() => {});
    }

    res.status(201).json(
      new ApiResponse(
        201,
        {
          order,
          razorpayOrder,
          razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
        },
        'Order created successfully.'
      )
    );
  } catch (err) {
    // Restore reserved inventory if order creation or Razorpay order init fails
    await restoreInventory(resolvedItems).catch(() => {});
    if (order) {
      await Order.findByIdAndDelete(order._id).catch(() => {});
    }
    throw err;
  }
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(new ApiResponse(200, { orders }));
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  if (
    req.user.role !== 'admin' &&
    (!order.user || order.user.toString() !== req.user._id.toString())
  ) {
    throw new ApiError(403, 'You are not authorized to view this order.');
  }

  res.json(new ApiResponse(200, { order }));
});

export const trackOrder = asyncHandler(async (req, res) => {
  const { orderNumber, contact } = req.body;
  if (!orderNumber || !contact) {
    throw new ApiError(400, 'Order ID and registered email or mobile number are required.');
  }

  const normalizedContact = contact.trim().toLowerCase();
  const order = await Order.findOne({ orderNumber: orderNumber.trim().toUpperCase() });
  if (!order) {
    throw new ApiError(404, 'No order found with that Order ID.');
  }

  const emailMatch =
    (order.guestEmail && order.guestEmail.toLowerCase() === normalizedContact) ||
    (order.shippingAddress?.email &&
      order.shippingAddress.email.toLowerCase() === normalizedContact);
  const phoneMatch =
    (order.guestPhone && order.guestPhone.replace(/\D/g, '').endsWith(normalizedContact.replace(/\D/g, ''))) ||
    (order.shippingAddress?.phone &&
      order.shippingAddress.phone.replace(/\D/g, '').endsWith(normalizedContact.replace(/\D/g, '')));

  if (!emailMatch && !phoneMatch) {
    throw new ApiError(403, 'Order verification failed. Contact does not match this order.');
  }

  res.json(new ApiResponse(200, { order }));
});

export const cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) throw new ApiError(404, 'Order not found.');

  if (['Shipped', 'Out for Delivery', 'Delivered', 'Cancelled', 'Refunded'].includes(order.orderStatus)) {
    throw new ApiError(400, `Cannot cancel an order that is already ${order.orderStatus}.`);
  }

  await restoreInventory(order.items);
  order.orderStatus = 'Cancelled';
  order.statusHistory.push({
    status: 'Cancelled',
    note: req.body.reason || 'Cancelled by customer.',
  });
  await order.save();

  res.json(new ApiResponse(200, { order }, 'Order cancelled and stock restored.'));
});
