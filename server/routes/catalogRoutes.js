import express from 'express';
import {
  listProducts,
  getProductBySlug,
  checkDeliveryPincode,
} from '../controllers/productController.js';
import { listCategories } from '../controllers/categoryController.js';
import { getProductReviews, createReview } from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { uploadMedia } from '../middleware/upload.js';

const router = express.Router();

router.get('/categories', listCategories);
router.get('/products', listProducts);
router.get('/products/:slug', getProductBySlug);
router.get('/delivery-check/:pincode', checkDeliveryPincode);
router.get('/reviews/:productId', getProductReviews);
router.post('/reviews', protect, uploadMedia.array('images', 4), createReview);

export default router;
