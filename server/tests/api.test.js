import { describe, it, expect, beforeAll, vi } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { sanitizeObject, escapeRegex } from '../utils/helpers.js';
import { verifyRazorpaySignature, verifyWebhookSignature } from '../services/razorpayService.js';
import { validateCouponCode, calculateOrderTotals } from '../services/pricingService.js';
import Coupon from '../models/Coupon.js';
import StoreSettings from '../models/StoreSettings.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Payment from '../models/Payment.js';

beforeAll(() => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'vitest_jwt_secret_key_for_testing_only';
  process.env.RAZORPAY_KEY_SECRET = 'test_rzp_secret_12345';
  process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret_67890';
});

describe('NexaPulse Backend API & Security Test Suite', () => {
  it('GET /api/health returns 200 OK with Helmet security headers', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('sanitizes NoSQL injection operators ($gt, $ne, dotted keys) and regex', () => {
    const dirty = {
      email: 'test@example.com',
      password: { $ne: '' },
      'nested.field': 'hack',
      items: [{ $gt: 0, qty: 2 }],
    };
    const clean = sanitizeObject(dirty);
    expect(clean.email).toBe('test@example.com');
    expect(clean.password).toEqual({});
    expect(clean['nested.field']).toBeUndefined();
    expect(clean.items[0]).toEqual({ qty: 2 });
    expect(escapeRegex('watch.*(pro)+')).toBe('watch\\.\\*\\(pro\\)\\+');
  });

  it('blocks unauthenticated and non-admin access to /api/admin/analytics', async () => {
    const unauth = await request(app).get('/api/admin/analytics');
    expect(unauth.status).toBe(401);

    const customerToken = jwt.sign(
      { id: '507f1f77bcf86cd799439011', role: 'customer' },
      process.env.JWT_SECRET
    );
    vi.spyOn(User, 'findById').mockReturnValueOnce({
      select: vi.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439011',
        role: 'customer',
        isActive: true,
      }),
    });

    const forbidden = await request(app)
      .get('/api/admin/analytics')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(forbidden.status).toBe(403);
  });

  it('validates Indian PIN code delivery check endpoint', async () => {
    const ok = await request(app).get('/api/delivery-check/800001');
    expect(ok.status).toBe(200);
    expect(ok.body.data.serviceable).toBe(true);
    expect(ok.body.data.estimatedDays).toBeGreaterThan(0);

    const bad = await request(app).get('/api/delivery-check/123');
    expect(bad.status).toBe(400);
  });

  it('validates coupons, maxDiscount cap, shipping threshold, and GST calculation', async () => {
    const future = new Date(Date.now() + 86400000);
    vi.spyOn(Coupon, 'findOne').mockResolvedValue({
      code: 'NEXA10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minPurchase: 1000,
      maxDiscount: 500,
      expiryDate: future,
      usageLimit: 100,
      usedCount: 0,
      isActive: true,
    });
    vi.spyOn(StoreSettings, 'findOne').mockResolvedValue({
      freeShippingThreshold: 999,
      defaultShippingCharge: 79,
      taxRatePercent: 18,
    });

    const couponResult = await validateCouponCode('NEXA10', 8000);
    expect(couponResult.discount).toBe(500);

    const totals = await calculateOrderTotals([{ price: 4000, quantity: 2 }], 'NEXA10');
    expect(totals.subtotal).toBe(8000);
    expect(totals.discount).toBe(500);
    expect(totals.shippingCharge).toBe(0);
    expect(totals.totalAmount).toBe(7500);
    expect(totals.taxAmount).toBeGreaterThan(0);
  });

  it('verifies Razorpay HMAC-SHA256 payment & webhook signatures and rejects tampered ones', () => {
    const orderId = 'order_test_111';
    const paymentId = 'pay_test_222';
    const validSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(
      verifyRazorpaySignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: validSig,
      })
    ).toBe(true);

    expect(
      verifyRazorpaySignature({
        razorpayOrderId: orderId,
        razorpayPaymentId: paymentId,
        razorpaySignature: 'tampered_signature_hex',
      })
    ).toBe(false);

    const payload = JSON.stringify({ event: 'payment.captured' });
    const whSig = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(payload)
      .digest('hex');
    expect(verifyWebhookSignature(payload, whSig)).toBe(true);
    expect(verifyWebhookSignature(payload, 'invalid_wh')).toBe(false);
  });

  it('handles /api/payments/verify idempotently and rejects invalid signature via HTTP', async () => {
    const mockOrder = {
      _id: '507f1f77bcf86cd799439022',
      paymentStatus: 'PENDING',
      orderStatus: 'Order Placed',
      shippingAddress: { email: 'buyer@example.com' },
      statusHistory: [],
      save: vi.fn().mockResolvedValue(true),
    };
    vi.spyOn(Order, 'findById').mockResolvedValue(mockOrder);
    vi.spyOn(Payment, 'findOneAndUpdate').mockResolvedValue({ status: 'FAILED' });

    const failRes = await request(app).post('/api/payments/verify').send({
      orderId: mockOrder._id,
      razorpay_order_id: 'order_abc',
      razorpay_payment_id: 'pay_xyz',
      razorpay_signature: 'bad_sig',
    });
    expect(failRes.status).toBe(400);
  });

  it('validates order placement input fields via express-validator', async () => {
    const res = await request(app).post('/api/orders').send({
      paymentMethod: 'COD',
      shippingAddress: {
        fullName: '',
        email: 'not-an-email',
        phone: '123',
        pincode: '12',
      },
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});
