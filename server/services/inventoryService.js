import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import { ApiError } from '../utils/helpers.js';

/**
 * Atomically reserves stock for all order items.
 * Rolls back already-reserved items if any item lacks sufficient stock.
 */
export const reserveInventory = async (items) => {
  const reserved = [];

  try {
    for (const item of items) {
      if (item.variant) {
        const updatedVariant = await ProductVariant.findOneAndUpdate(
          { _id: item.variant, stock: { $gte: item.quantity }, isActive: true },
          { $inc: { stock: -item.quantity } },
          { new: true }
        );
        if (!updatedVariant) {
          throw new ApiError(400, `Insufficient stock for ${item.name} (${item.variantLabel || 'selected variant'})`);
        }
        await Product.findByIdAndUpdate(item.product, { $inc: { soldCount: item.quantity } });
        reserved.push({ type: 'variant', id: item.variant, productId: item.product, quantity: item.quantity });
      } else {
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: item.product, stock: { $gte: item.quantity }, isPublished: true },
          { $inc: { stock: -item.quantity, soldCount: item.quantity } },
          { new: true }
        );
        if (!updatedProduct) {
          throw new ApiError(400, `Insufficient stock for ${item.name}`);
        }
        reserved.push({ type: 'product', id: item.product, quantity: item.quantity });
      }
    }
    return reserved;
  } catch (err) {
    // Rollback any partial reservations
    for (const r of reserved) {
      if (r.type === 'variant') {
        await ProductVariant.findByIdAndUpdate(r.id, { $inc: { stock: r.quantity } });
        await Product.findByIdAndUpdate(r.productId, { $inc: { soldCount: -r.quantity } });
      } else {
        await Product.findByIdAndUpdate(r.id, { $inc: { stock: r.quantity, soldCount: -r.quantity } });
      }
    }
    throw err;
  }
};

export const restoreInventory = async (items) => {
  for (const item of items) {
    if (item.variant) {
      await ProductVariant.findByIdAndUpdate(item.variant, { $inc: { stock: item.quantity } });
      await Product.findByIdAndUpdate(item.product, { $inc: { soldCount: -item.quantity } });
    } else {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, soldCount: -item.quantity },
      });
    }
  }
};
