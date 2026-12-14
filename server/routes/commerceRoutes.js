import express from 'express';
import { body } from 'express-validator';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  applyCouponToCart,
  removeCouponFromCart,
  mergeGuestCart,
} from '../controllers/cartController.js';
import {
  placeOrder,
  getMyOrders,
  getOrderById,
  trackOrder,
  cancelMyOrder,
} from '../controllers/orderController.js';
import { verifyPayment, handlePaymentFailure } from '../controllers/paymentController.js';
import { listActiveCoupons, validateCoupon } from '../controllers/couponController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = express.Router();

// Cart
router.get('/cart', optionalAuth, getCart);
router.post('/cart/items', optionalAuth, addToCart);
router.put('/cart/items/:itemId', optionalAuth, updateCartItem);
router.delete('/cart/items/:itemId', optionalAuth, removeCartItem);
router.post('/cart/coupon', optionalAuth, applyCouponToCart);
router.delete('/cart/coupon', optionalAuth, removeCouponFromCart);
router.post('/cart/merge', protect, mergeGuestCart);

// Coupons
router.get('/coupons', listActiveCoupons);
router.post('/coupons/validate', validateCoupon);

// Orders
router.post(
  '/orders',
  optionalAuth,
  [
    body('shippingAddress.fullName').trim().notEmpty().withMessage('Full name is required'),
    body('shippingAddress.email').isEmail().withMessage('Valid email is required'),
    body('shippingAddress.phone').trim().isLength({ min: 10 }).withMessage('Valid phone number is required'),
    body('shippingAddress.street').trim().notEmpty().withMessage('Street address is required'),
    body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
    body('shippingAddress.state').trim().notEmpty().withMessage('State is required'),
    body('shippingAddress.pincode').matches(/^\d{6}$/).withMessage('Valid 6-digit PIN code is required'),
  ],
  validateRequest,
  placeOrder
);
router.get('/orders/my', protect, getMyOrders);
router.post('/orders/track', trackOrder);
router.get('/orders/:id', protect, getOrderById);
router.post('/orders/:id/cancel', protect, cancelMyOrder);

// Payments
router.post('/payments/verify', optionalAuth, verifyPayment);
router.post('/payments/failure', optionalAuth, handlePaymentFailure);

export default router;
