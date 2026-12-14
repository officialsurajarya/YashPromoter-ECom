import express from 'express';
import {
  getDashboardAnalytics,
  uploadAdminMedia,
  adminListProducts,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
  adminCreateCategory,
  adminUpdateCategory,
  adminDeleteCategory,
  adminListOrders,
  adminUpdateOrderStatus,
  adminListCustomers,
  adminToggleCustomerStatus,
  adminListCoupons,
  adminCreateCoupon,
  adminUpdateCoupon,
  adminDeleteCoupon,
  adminListReviews,
  adminModerateReview,
  adminDeleteReview,
  adminUpdateStoreSettings,
  adminListBanners,
  adminCreateBanner,
  adminDeleteBanner,
  adminListAuditLogs,
  adminListAdmins,
} from '../controllers/adminController.js';
import { protect, authorizeAdmin } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = express.Router();

router.use(protect, authorizeAdmin);

router.get('/analytics', getDashboardAnalytics);
router.post('/upload', uploadMedia.array('files', 10), uploadAdminMedia);

router.get('/products', adminListProducts);
router.post('/products', adminCreateProduct);
router.put('/products/:id', adminUpdateProduct);
router.delete('/products/:id', adminDeleteProduct);

router.post('/categories', adminCreateCategory);
router.put('/categories/:id', adminUpdateCategory);
router.delete('/categories/:id', adminDeleteCategory);

router.get('/orders', adminListOrders);
router.put('/orders/:id', adminUpdateOrderStatus);

router.get('/customers', adminListCustomers);
router.put('/customers/:id/toggle-status', adminToggleCustomerStatus);

router.get('/coupons', adminListCoupons);
router.post('/coupons', adminCreateCoupon);
router.put('/coupons/:id', adminUpdateCoupon);
router.delete('/coupons/:id', adminDeleteCoupon);

router.get('/reviews', adminListReviews);
router.put('/reviews/:id', adminModerateReview);
router.delete('/reviews/:id', adminDeleteReview);

router.put('/settings', adminUpdateStoreSettings);
router.get('/banners', adminListBanners);
router.post('/banners', adminCreateBanner);
router.delete('/banners/:id', adminDeleteBanner);

router.get('/audit-logs', adminListAuditLogs);
router.get('/admins', adminListAdmins);

export default router;
