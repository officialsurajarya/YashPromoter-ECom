import Address from '../models/Address.js';
import Wishlist from '../models/Wishlist.js';
import Review from '../models/Review.js';
import { ApiError, ApiResponse, asyncHandler } from '../utils/helpers.js';

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json(new ApiResponse(200, { addresses }));
});

export const createAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }
  const address = await Address.create({ ...req.body, user: req.user._id });
  res.status(201).json(new ApiResponse(201, { address }, 'Address saved.'));
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new ApiError(404, 'Address not found.');

  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }
  Object.assign(address, req.body);
  await address.save();
  res.json(new ApiResponse(200, { address }, 'Address updated.'));
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!address) throw new ApiError(404, 'Address not found.');
  res.json(new ApiResponse(200, null, 'Address deleted.'));
});

export const getWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    match: { isPublished: true },
    populate: { path: 'category', select: 'name slug' },
  });
  res.json(new ApiResponse(200, { products: wishlist?.products || [] }));
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  if (!productId) throw new ApiError(400, 'Product ID is required.');

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [productId] });
    return res.json(new ApiResponse(200, { added: true, products: wishlist.products }, 'Added to wishlist.'));
  }

  const exists = wishlist.products.some((id) => id.toString() === productId);
  if (exists) {
    wishlist.products = wishlist.products.filter((id) => id.toString() !== productId);
  } else {
    wishlist.products.push(productId);
  }
  await wishlist.save();

  res.json(
    new ApiResponse(
      200,
      { added: !exists, products: wishlist.products },
      exists ? 'Removed from wishlist.' : 'Added to wishlist.'
    )
  );
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ user: req.user._id })
    .populate('product', 'name slug images')
    .sort({ createdAt: -1 });
  res.json(new ApiResponse(200, { reviews }));
});
