import User from '../models/User.js';
import Admin from '../models/Admin.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import Category from '../models/Category.js';
import Order from '../models/Order.js';
import Coupon from '../models/Coupon.js';
import Review from '../models/Review.js';
import Banner from '../models/Banner.js';
import StoreSettings from '../models/StoreSettings.js';
import AuditLog from '../models/AuditLog.js';
import { ApiError, ApiResponse, asyncHandler, escapeRegex } from '../utils/helpers.js';
import { restoreInventory } from '../services/inventoryService.js';
import { recalculateProductRating } from './reviewController.js';
import { isCloudinaryConfigured, uploadBufferToCloudinary } from '../config/cloudinary.js';

const logAudit = async (req, action, resourceType, resourceId = '', details = {}) => {
  await AuditLog.create({
    admin: req.user._id,
    action,
    resourceType,
    resourceId: String(resourceId),
    details,
    ipAddress: req.ip || '',
  }).catch(() => {});
};

// --- ANALYTICS ---
export const getDashboardAnalytics = asyncHandler(async (req, res) => {
  const [
    totalOrders,
    pendingOrders,
    deliveredOrders,
    cancelledOrders,
    totalCustomers,
    totalProducts,
    revenueAgg,
    recentOrders,
    bestSellers,
    monthlySales,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ orderStatus: { $in: ['Order Placed', 'Payment Confirmed', 'Processing', 'Packed'] } }),
    Order.countDocuments({ orderStatus: 'Delivered' }),
    Order.countDocuments({ orderStatus: 'Cancelled' }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $group: { _id: null, totalSales: { $sum: '$totalAmount' } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(8).select('orderNumber shippingAddress.fullName totalAmount orderStatus paymentStatus paymentMethod createdAt'),
    Product.find().sort({ soldCount: -1 }).limit(5).select('name slug sellingPrice stock soldCount images'),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  res.json(
    new ApiResponse(200, {
      metrics: {
        totalSales: revenueAgg[0]?.totalSales || 0,
        totalOrders,
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        totalCustomers,
        totalProducts,
      },
      recentOrders,
      bestSellers,
      monthlySales,
    })
  );
});

// --- MEDIA UPLOAD ---
export const uploadAdminMedia = asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    throw new ApiError(400, 'No files provided.');
  }

  if (!isCloudinaryConfigured()) {
    throw new ApiError(
      503,
      'Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env, or paste an image/video URL directly.'
    );
  }

  const urls = [];
  for (const file of req.files) {
    const isVideo = file.mimetype.startsWith('video/');
    const uploaded = await uploadBufferToCloudinary(file.buffer, {
      folder: isVideo ? 'nexapulse/videos' : 'nexapulse/products',
      resourceType: isVideo ? 'video' : 'image',
    });
    urls.push(uploaded.secure_url);
  }

  res.json(new ApiResponse(200, { urls }, 'Media uploaded successfully.'));
});

// --- PRODUCTS ---
export const adminListProducts = asyncHandler(async (req, res) => {
  const products = await Product.find()
    .populate('category', 'name slug')
    .populate('variants')
    .sort({ createdAt: -1 });
  res.json(new ApiResponse(200, { products }));
});

export const adminCreateProduct = asyncHandler(async (req, res) => {
  const { variants = [], ...productData } = req.body;
  const product = await Product.create(productData);

  if (Array.isArray(variants) && variants.length > 0) {
    const createdVariants = await ProductVariant.insertMany(
      variants.map((v) => ({ ...v, product: product._id }))
    );
    product.variants = createdVariants.map((v) => v._id);
    await product.save();
  }

  await logAudit(req, 'CREATE_PRODUCT', 'Product', product._id, { name: product.name });
  const populated = await Product.findById(product._id).populate('category').populate('variants');
  res.status(201).json(new ApiResponse(201, { product: populated }, 'Product created.'));
});

export const adminUpdateProduct = asyncHandler(async (req, res) => {
  const { variants, ...updates } = req.body;
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');

  Object.assign(product, updates);

  if (Array.isArray(variants)) {
    await ProductVariant.deleteMany({ product: product._id });
    if (variants.length > 0) {
      const created = await ProductVariant.insertMany(
        variants.map((v) => ({
          sku: v.sku,
          colorName: v.colorName,
          colorHex: v.colorHex,
          size: v.size || 'Standard',
          mrp: Number(v.mrp ?? product.mrp),
          sellingPrice: Number(v.sellingPrice ?? product.sellingPrice),
          stock: Number(v.stock ?? 0),
          image: v.image || '',
          product: product._id,
        }))
      );
      product.variants = created.map((c) => c._id);
    } else {
      product.variants = [];
    }
  }

  await product.save();
  await logAudit(req, 'UPDATE_PRODUCT', 'Product', product._id, { name: product.name });
  const populated = await Product.findById(product._id).populate('category').populate('variants');
  res.json(new ApiResponse(200, { product: populated }, 'Product updated.'));
});

export const adminDeleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found.');
  await ProductVariant.deleteMany({ product: product._id });
  await logAudit(req, 'DELETE_PRODUCT', 'Product', product._id, { name: product.name });
  res.json(new ApiResponse(200, null, 'Product deleted.'));
});

// --- CATEGORIES ---
export const adminCreateCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);
  await logAudit(req, 'CREATE_CATEGORY', 'Category', category._id, { name: category.name });
  res.status(201).json(new ApiResponse(201, { category }, 'Category created.'));
});

export const adminUpdateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json(new ApiResponse(200, { category }, 'Category updated.'));
});

export const adminDeleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found.');
  res.json(new ApiResponse(200, null, 'Category deleted.'));
});

// --- ORDERS ---
export const adminListOrders = asyncHandler(async (req, res) => {
  const { status, search } = req.query;
  const filter = {};
  if (status) filter.orderStatus = status;
  if (search) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [
      { orderNumber: regex },
      { 'shippingAddress.fullName': regex },
      { 'shippingAddress.email': regex },
      { 'shippingAddress.phone': regex },
    ];
  }

  const orders = await Order.find(filter).sort({ createdAt: -1 });
  res.json(new ApiResponse(200, { orders }));
});

export const adminUpdateOrderStatus = asyncHandler(async (req, res) => {
  const { orderStatus, paymentStatus, trackingNumber, courierName, note } = req.body;
  const order = await Order.findById(req.params.id);
  if (!order) throw new ApiError(404, 'Order not found.');

  const prevStatus = order.orderStatus;
  if (orderStatus && orderStatus !== prevStatus) {
    if (
      ['Cancelled', 'Refunded'].includes(orderStatus) &&
      !['Cancelled', 'Refunded'].includes(prevStatus)
    ) {
      await restoreInventory(order.items);
    }
    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      note: note || `Order status updated to ${orderStatus} by admin.`,
    });
  }

  if (paymentStatus) order.paymentStatus = paymentStatus;
  if (trackingNumber !== undefined) order.trackingNumber = trackingNumber;
  if (courierName !== undefined) order.courierName = courierName;

  await order.save();
  await logAudit(req, 'UPDATE_ORDER', 'Order', order._id, { orderNumber: order.orderNumber, orderStatus });
  res.json(new ApiResponse(200, { order }, 'Order updated.'));
});

// --- CUSTOMERS ---
export const adminListCustomers = asyncHandler(async (req, res) => {
  const customers = await User.find({ role: 'customer' }).select('-passwordHash').sort({ createdAt: -1 });
  const orderStats = await Order.aggregate([
    { $match: { user: { $ne: null } } },
    { $group: { _id: '$user', orderCount: { $sum: 1 }, totalSpent: { $sum: '$totalAmount' } } },
  ]);
  const statMap = new Map(orderStats.map((s) => [s._id.toString(), s]));

  const enriched = customers.map((c) => ({
    ...c.toObject(),
    orderCount: statMap.get(c._id.toString())?.orderCount || 0,
    totalSpent: statMap.get(c._id.toString())?.totalSpent || 0,
  }));

  res.json(new ApiResponse(200, { customers: enriched }));
});

export const adminToggleCustomerStatus = asyncHandler(async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: 'customer' });
  if (!user) throw new ApiError(404, 'Customer not found.');
  user.isActive = !user.isActive;
  await user.save();
  await logAudit(req, 'TOGGLE_CUSTOMER_STATUS', 'User', user._id, { isActive: user.isActive });
  res.json(new ApiResponse(200, { user }, `Customer ${user.isActive ? 'activated' : 'deactivated'}.`));
});

// --- COUPONS ---
export const adminListCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().sort({ createdAt: -1 });
  res.json(new ApiResponse(200, { coupons }));
});

export const adminCreateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.create(req.body);
  await logAudit(req, 'CREATE_COUPON', 'Coupon', coupon._id, { code: coupon.code });
  res.status(201).json(new ApiResponse(201, { coupon }, 'Coupon created.'));
});

export const adminUpdateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  res.json(new ApiResponse(200, { coupon }, 'Coupon updated.'));
});

export const adminDeleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  res.json(new ApiResponse(200, null, 'Coupon deleted.'));
});

// --- REVIEWS ---
export const adminListReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find()
    .populate('product', 'name slug')
    .populate('user', 'name email')
    .sort({ createdAt: -1 });
  res.json(new ApiResponse(200, { reviews }));
});

export const adminModerateReview = asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['APPROVED', 'REJECTED', 'PENDING'].includes(status)) {
    throw new ApiError(400, 'Invalid review status.');
  }
  const review = await Review.findByIdAndUpdate(req.params.id, { status }, { new: true });
  if (!review) throw new ApiError(404, 'Review not found.');

  await recalculateProductRating(review.product);
  await logAudit(req, 'MODERATE_REVIEW', 'Review', review._id, { status });
  res.json(new ApiResponse(200, { review }, `Review marked as ${status}.`));
});

export const adminDeleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found.');
  await recalculateProductRating(review.product);
  res.json(new ApiResponse(200, null, 'Review deleted.'));
});

// --- WEBSITE SETTINGS & BANNERS ---
export const adminUpdateStoreSettings = asyncHandler(async (req, res) => {
  const settings = await StoreSettings.findOneAndUpdate(
    { key: 'default' },
    { $set: req.body },
    { new: true, upsert: true }
  );
  await logAudit(req, 'UPDATE_SETTINGS', 'StoreSettings', settings._id);
  res.json(new ApiResponse(200, { settings }, 'Store settings saved.'));
});

export const adminListBanners = asyncHandler(async (req, res) => {
  const banners = await Banner.find().sort({ sortOrder: 1 });
  res.json(new ApiResponse(200, { banners }));
});

export const adminCreateBanner = asyncHandler(async (req, res) => {
  const banner = await Banner.create(req.body);
  res.status(201).json(new ApiResponse(201, { banner }, 'Banner created.'));
});

export const adminDeleteBanner = asyncHandler(async (req, res) => {
  await Banner.findByIdAndDelete(req.params.id);
  res.json(new ApiResponse(200, null, 'Banner deleted.'));
});

// --- AUDIT LOGS & ADMIN USERS ---
export const adminListAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find()
    .populate('admin', 'name email')
    .sort({ createdAt: -1 })
    .limit(100);
  res.json(new ApiResponse(200, { logs }));
});

export const adminListAdmins = asyncHandler(async (req, res) => {
  const admins = await Admin.find().populate('user', 'name email isActive');
  res.json(new ApiResponse(200, { admins }));
});
