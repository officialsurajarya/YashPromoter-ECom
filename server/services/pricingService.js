import Coupon from '../models/Coupon.js';
import StoreSettings from '../models/StoreSettings.js';
import { ApiError } from '../utils/helpers.js';

export const validateCouponCode = async (code, subtotal) => {
  if (!code) return null;
  const coupon = await Coupon.findOne({ code: code.toUpperCase().trim(), isActive: true });
  if (!coupon) {
    throw new ApiError(400, 'Invalid or inactive coupon code.');
  }
  if (new Date(coupon.expiryDate) < new Date()) {
    throw new ApiError(400, 'This coupon has expired.');
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, 'This coupon has reached its maximum usage limit.');
  }
  if (subtotal < coupon.minPurchase) {
    throw new ApiError(400, `Minimum purchase of ₹${coupon.minPurchase} required for this coupon.`);
  }

  let discount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscount && discount > coupon.maxDiscount) {
      discount = coupon.maxDiscount;
    }
  } else {
    discount = Math.min(coupon.discountValue, subtotal);
  }

  return { coupon, discount };
};

export const calculateOrderTotals = async (items, couponCode = null) => {
  const settings = (await StoreSettings.findOne({ key: 'default' })) || {
    freeShippingThreshold: 999,
    defaultShippingCharge: 79,
    taxRatePercent: 18,
  };

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

  let discount = 0;
  let appliedCoupon = null;
  if (couponCode && subtotal > 0) {
    try {
      const result = await validateCouponCode(couponCode, subtotal);
      discount = result.discount;
      appliedCoupon = result.coupon.code;
    } catch {
      discount = 0;
      appliedCoupon = null;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discount);
  const shippingCharge =
    discountedSubtotal === 0 || discountedSubtotal >= settings.freeShippingThreshold
      ? 0
      : settings.defaultShippingCharge;

  // Prices are GST-inclusive in India; compute tax breakdown transparently
  const taxRatePercent = settings.taxRatePercent ?? 18;
  const taxAmount = Math.round(
    discountedSubtotal - discountedSubtotal / (1 + taxRatePercent / 100)
  );
  const totalAmount = Math.max(0, discountedSubtotal + shippingCharge);

  return {
    subtotal,
    discount,
    couponCode: appliedCoupon,
    shippingCharge,
    taxRatePercent,
    taxAmount,
    totalAmount,
    freeShippingThreshold: settings.freeShippingThreshold,
  };
};
