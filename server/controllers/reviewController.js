import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { ApiError, ApiResponse, asyncHandler } from '../utils/helpers.js';
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '../config/cloudinary.js';

export const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { product: productId, status: 'APPROVED' } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  const avgRating = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const reviewCount = stats[0] ? stats[0].reviewCount : 0;
  await Product.findByIdAndUpdate(productId, { avgRating, reviewCount });
};

export const getProductReviews = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.productId);
  if (!product) throw new ApiError(404, 'Product not found.');

  const reviews = await Review.find({ product: product._id, status: 'APPROVED' })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 });

  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const customerImages = [];
  for (const r of reviews) {
    breakdown[r.rating] = (breakdown[r.rating] || 0) + 1;
    if (r.images?.length) customerImages.push(...r.images);
  }

  res.json(
    new ApiResponse(200, {
      reviews,
      avgRating: product.avgRating,
      reviewCount: product.reviewCount,
      breakdown,
      customerImages,
    })
  );
});

export const createReview = asyncHandler(async (req, res) => {
  const { productId, rating, title, comment } = req.body;
  const product = await Product.findById(productId);
  if (!product) throw new ApiError(404, 'Product not found.');

  const existing = await Review.findOne({ product: productId, user: req.user._id });
  if (existing) {
    throw new ApiError(409, 'You have already submitted a review for this product.');
  }

  // Check verified purchase eligibility
  const deliveredOrder = await Order.findOne({
    user: req.user._id,
    'items.product': productId,
    orderStatus: 'Delivered',
  });

  const images = [];
  if (req.files && req.files.length > 0 && isCloudinaryConfigured()) {
    for (const file of req.files.slice(0, 4)) {
      const uploaded = await uploadBufferToCloudinary(file.buffer, {
        folder: 'nexapulse/reviews',
        resourceType: 'image',
      });
      images.push(uploaded.secure_url);
    }
  }

  const review = await Review.create({
    product: productId,
    user: req.user._id,
    order: deliveredOrder?._id || null,
    rating: Number(rating),
    title,
    comment,
    images,
    isVerifiedPurchase: Boolean(deliveredOrder),
    status: 'PENDING', // Admin moderates before publishing
  });

  res.status(201).json(
    new ApiResponse(
      201,
      { review },
      'Thank you! Your review has been submitted and is pending moderation.'
    )
  );
});
