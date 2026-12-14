import Category from '../models/Category.js';
import { ApiResponse, asyncHandler } from '../utils/helpers.js';

export const listCategories = asyncHandler(async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ sortOrder: 1, name: 1 });
  res.json(new ApiResponse(200, { categories }));
});
