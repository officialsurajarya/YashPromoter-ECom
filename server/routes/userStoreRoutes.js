import express from 'express';
import {
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  getWishlist,
  toggleWishlist,
  getMyReviews,
} from '../controllers/userController.js';
import {
  getPublicStoreData,
  subscribeNewsletter,
  getSitemapXml,
  getRobotsTxt,
} from '../controllers/storeController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// User account routes
router.get('/addresses', protect, getAddresses);
router.post('/addresses', protect, createAddress);
router.put('/addresses/:id', protect, updateAddress);
router.delete('/addresses/:id', protect, deleteAddress);
router.get('/wishlist', protect, getWishlist);
router.post('/wishlist/toggle', protect, toggleWishlist);
router.get('/users/my-reviews', protect, getMyReviews);

// Store & SEO routes
router.get('/store/public', getPublicStoreData);
router.post('/store/newsletter', subscribeNewsletter);
router.get('/store/sitemap.xml', getSitemapXml);
router.get('/store/robots.txt', getRobotsTxt);

export default router;
