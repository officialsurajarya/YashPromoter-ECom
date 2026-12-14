# Database Schema Reference (MongoDB / Mongoose)

All 16 schemas live in `server/models/` with timestamps, validation, and indexes:

1. **User**: Core customer/admin credentials (`email` unique index, `role`, `passwordHash` bcrypt-12, `googleId`, verification/reset token hashes).
2. **Admin**: Links to `User`, stores `adminRole`, granular `permissions[]`, `department`, and `lastLoginAt`.
3. **Category**: `name`, `slug` (unique index), `parent` self-reference, `sortOrder`, `isActive`.
4. **Product**: `slug` (unique), `sku` (unique), `category` ref, `variants[]` refs, `mrp`, `sellingPrice`, auto-calculated `discountPercent`, `stock`, `specifications[]`, `features[]`, `highlights[]`, `faqs[]`, `seo`, `avgRating`, `reviewCount`, `soldCount`, and text search index.
5. **ProductVariant**: `product` ref, `sku` (unique), `colorName`, `colorHex`, `size`, `mrp`, `sellingPrice`, `stock`, `image`.
6. **Address**: `user` ref, `label`, `fullName`, `phone`, `street`, `landmark`, `city`, `state`, `pincode` (6-digit regex).
7. **Cart**: `user` ref or `sessionId` for guests, `items[]`, `couponCode`.
8. **Order**: `orderNumber` (unique), `user` ref / `guestEmail`, `items[]` price snapshots, `shippingAddress`, `billingAddress`, `subtotal`, `discount`, `shippingCharge`, `taxAmount`, `totalAmount`, `paymentMethod`, `paymentStatus`, `orderStatus` (10-stage enum), `statusHistory[]`.
9. **Payment**: `order` ref, `gateway`, `razorpayOrderId`, `razorpayPaymentId` (unique sparse), `razorpaySignature`, `webhookEventId`, `idempotencyKey`.
10. **Coupon**: `code` (unique uppercase), `discountType` (`PERCENTAGE`/`FIXED`), `discountValue`, `minPurchase`, `maxDiscount`, `expiryDate`, `usageLimit`, `usedCount`.
11. **Review**: `product` + `user` unique compound index, `order` ref, `rating`, `images[]`, `isVerifiedPurchase`, `status` (`PENDING`/`APPROVED`/`REJECTED`).
12. **Wishlist**: `user` (unique) + `products[]` refs.
13. **Banner**: `placement` (`HERO`/`PROMO`/`OFFER`), `title`, `ctaLink`, `image`, `sortOrder`.
14. **Newsletter**: `email` (unique), `isSubscribed`.
15. **StoreSettings**: Singleton (`key: 'default'`) for store name, announcement bar, shipping thresholds, and GST rate.
16. **AuditLog**: `admin` ref, `action`, `resourceType`, `resourceId`, `details`, `ipAddress`.
