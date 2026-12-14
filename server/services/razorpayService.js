import crypto from 'crypto';
import { getRazorpayInstance, isRazorpayConfigured } from '../config/razorpay.js';
import { ApiError } from '../utils/helpers.js';

export const createRazorpayOrder = async ({ amountInRupees, receipt, notes = {} }) => {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'Razorpay payment gateway is not configured. Please add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in server/.env or choose Cash on Delivery.'
    );
  }

  const razorpay = getRazorpayInstance();
  const options = {
    amount: Math.round(amountInRupees * 100), // paise
    currency: 'INR',
    receipt,
    notes,
  };

  return razorpay.orders.create(options);
};

export const verifyRazorpaySignature = ({ razorpayOrderId, razorpayPaymentId, razorpaySignature }) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const actualBuf = Buffer.from(razorpaySignature, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};

export const verifyWebhookSignature = (rawBody, signatureHeader) => {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret || !signatureHeader) return false;

  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const actualBuf = Buffer.from(signatureHeader, 'utf8');
  if (expectedBuf.length !== actualBuf.length) return false;

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
};
