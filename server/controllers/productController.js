import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { ApiError, ApiResponse, asyncHandler, escapeRegex } from '../utils/helpers.js';

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    brand,
    minPrice,
    maxPrice,
    inStock,
    featured,
    bestSeller,
    newArrival,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isPublished: true };

  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { shortDescription: regex }, { sku: regex }];
  }

  if (category) {
    const catDoc = await Category.findOne({ slug: category.toLowerCase() });
    if (catDoc) {
      filter.category = catDoc._id;
    } else {
      return res.json(
        new ApiResponse(200, { products: [], pagination: { total: 0, page: 1, pages: 0 } })
      );
    }
  }

  if (brand) filter.brand = new RegExp(`^${escapeRegex(brand)}$`, 'i');
  if (minPrice || maxPrice) {
    filter.sellingPrice = {};
    if (minPrice) filter.sellingPrice.$gte = Number(minPrice);
    if (maxPrice) filter.sellingPrice.$lte = Number(maxPrice);
  }
  if (inStock === 'true') filter.stock = { $gt: 0 };
  if (featured === 'true') filter.isFeatured = true;
  if (bestSeller === 'true') filter.isBestSeller = true;
  if (newArrival === 'true') filter.isNewArrival = true;

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { sellingPrice: 1 },
    price_desc: { sellingPrice: -1 },
    rating: { avgRating: -1, reviewCount: -1 },
    popular: { soldCount: -1, createdAt: -1 },
    discount: { discountPercent: -1 },
  };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('category', 'name slug')
      .populate('variants')
      .sort(sortMap[sort] || sortMap.newest)
      .skip(skip)
      .limit(limitNum),
    Product.countDocuments(filter),
  ]);

  res.json(
    new ApiResponse(200, {
      products,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        pages: Math.ceil(total / limitNum),
      },
    })
  );
});

export const getProductBySlug = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, isPublished: true })
    .populate('category', 'name slug')
    .populate('variants');

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const relatedProducts = await Product.find({
    category: product.category._id,
    _id: { $ne: product._id },
    isPublished: true,
  })
    .populate('category', 'name slug')
    .limit(4);

  res.json(new ApiResponse(200, { product, relatedProducts }));
});

export const checkDeliveryPincode = asyncHandler(async (req, res) => {
  const { pincode } = req.params;
  if (!/^\d{6}$/.test(pincode)) {
    throw new ApiError(400, 'Please enter a valid 6-digit Indian PIN code.');
  }

  // Metro & Tier-1/2 pincode prefix estimation
  const firstDigit = pincode[0];
  const isMetro = ['1', '2', '4', '5', '6', '7'].includes(firstDigit);
  const days = isMetro ? 3 : 5;
  const estDate = new Date();
  estDate.setDate(estDate.getDate() + days);

  res.json(
    new ApiResponse(200, {
      pincode,
      serviceable: true,
      codAvailable: true,
      estimatedDays: days,
      estimatedDeliveryDate: estDate.toISOString(),
      courier: 'NexaExpress Priority',
    })
  );
});
