import Coupon from '../models/Coupon.js';
import { ApiResponse, asyncHandler } from '../utils/helpers.js';
import { validateCouponCode } from '../services/pricingService.js';

export const listActiveCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({
    isActive: true,
    expiryDate: { $gt: new Date() },
  })
    .select('code description discountType discountValue minPurchase maxDiscount expiryDate')
    .sort({ createdAt: -1 });
  res.json(new ApiResponse(200, { coupons }));
});

export const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;
  const result = await validateCouponCode(code, Number(subtotal) || 0);
  res.json(
    new ApiResponse(200, {
      code: result.coupon.code,
      discount: result.discount,
      description: result.coupon.description,
    })
  );
});
