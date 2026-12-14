import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import ProductVariant from '../models/ProductVariant.js';
import { ApiError, ApiResponse, asyncHandler } from '../utils/helpers.js';
import { calculateOrderTotals, validateCouponCode } from '../services/pricingService.js';

const getCartQuery = (req) => {
  if (req.user) return { user: req.user._id };
  const sessionId = req.headers['x-session-id'];
  if (!sessionId) throw new ApiError(400, 'Session ID header (x-session-id) is required for guest cart.');
  return { sessionId };
};

const formatPopulatedCart = async (cart) => {
  if (!cart) {
    const totals = await calculateOrderTotals([]);
    return { items: [], couponCode: null, ...totals };
  }

  await cart.populate([
    { path: 'items.product', select: 'name slug sku images mrp sellingPrice stock isPublished' },
    { path: 'items.variant', select: 'colorName colorHex size mrp sellingPrice stock image sku' },
  ]);

  const validItems = cart.items.filter((i) => i.product && i.product.isPublished);
  const pricedItems = validItems.map((i) => {
    const unitPrice = i.variant ? i.variant.sellingPrice : i.product.sellingPrice;
    const unitMrp = i.variant ? i.variant.mrp : i.product.mrp;
    const availableStock = i.variant ? i.variant.stock : i.product.stock;
    return {
      _id: i._id,
      product: i.product._id,
      name: i.product.name,
      slug: i.product.slug,
      sku: i.variant ? i.variant.sku : i.product.sku,
      image: (i.variant && i.variant.image) || i.product.images[0] || '',
      variant: i.variant?._id || null,
      variantLabel: i.variant
        ? `${i.variant.colorName}${i.variant.size ? ` • ${i.variant.size}` : ''}`
        : i.variantLabel || '',
      quantity: i.quantity,
      price: unitPrice,
      mrp: unitMrp,
      availableStock,
    };
  });

  const totals = await calculateOrderTotals(pricedItems, cart.couponCode);
  return {
    _id: cart._id,
    items: pricedItems,
    ...totals,
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const query = getCartQuery(req);
  const cart = await Cart.findOne(query);
  const formatted = await formatPopulatedCart(cart);
  res.json(new ApiResponse(200, formatted));
});

export const addToCart = asyncHandler(async (req, res) => {
  const { productId, variantId = null, quantity = 1 } = req.body;
  const query = getCartQuery(req);

  const product = await Product.findOne({ _id: productId, isPublished: true });
  if (!product) throw new ApiError(404, 'Product not found.');

  let availableStock = product.stock;
  let variantLabel = '';
  if (variantId) {
    const variant = await ProductVariant.findOne({ _id: variantId, product: productId, isActive: true });
    if (!variant) throw new ApiError(404, 'Selected product variant not found.');
    availableStock = variant.stock;
    variantLabel = `${variant.colorName}${variant.size ? ` • ${variant.size}` : ''}`;
  }

  if (availableStock < quantity) {
    throw new ApiError(400, `Only ${availableStock} unit(s) available in stock.`);
  }

  let cart = await Cart.findOne(query);
  if (!cart) {
    cart = new Cart({ ...query, items: [] });
  }

  const existingIdx = cart.items.findIndex(
    (item) =>
      item.product.toString() === productId &&
      (item.variant ? item.variant.toString() : null) === (variantId || null)
  );

  if (existingIdx > -1) {
    const newQty = cart.items[existingIdx].quantity + Number(quantity);
    if (newQty > availableStock) {
      throw new ApiError(400, `Cannot add more than ${availableStock} unit(s) in stock.`);
    }
    cart.items[existingIdx].quantity = Math.min(20, newQty);
  } else {
    cart.items.push({
      product: productId,
      variant: variantId || null,
      variantLabel,
      quantity: Number(quantity),
    });
  }

  await cart.save();
  const formatted = await formatPopulatedCart(cart);
  res.status(200).json(new ApiResponse(200, formatted, 'Added to cart.'));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity, variantId } = req.body;
  const query = getCartQuery(req);
  const cart = await Cart.findOne(query);
  if (!cart) throw new ApiError(404, 'Cart not found.');

  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Cart item not found.');

  if (variantId !== undefined) {
    item.variant = variantId || null;
  }

  if (quantity !== undefined) {
    const qty = Number(quantity);
    if (qty <= 0) {
      cart.items.pull(req.params.itemId);
    } else {
      const product = await Product.findById(item.product);
      let maxStock = product?.stock || 0;
      if (item.variant) {
        const v = await ProductVariant.findById(item.variant);
        maxStock = v?.stock || 0;
      }
      if (qty > maxStock) {
        throw new ApiError(400, `Only ${maxStock} unit(s) available in stock.`);
      }
      item.quantity = Math.min(20, qty);
    }
  }

  await cart.save();
  const formatted = await formatPopulatedCart(cart);
  res.json(new ApiResponse(200, formatted, 'Cart updated.'));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const query = getCartQuery(req);
  const cart = await Cart.findOne(query);
  if (!cart) throw new ApiError(404, 'Cart not found.');

  cart.items.pull(req.params.itemId);
  await cart.save();
  const formatted = await formatPopulatedCart(cart);
  res.json(new ApiResponse(200, formatted, 'Item removed from cart.'));
});

export const applyCouponToCart = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const query = getCartQuery(req);
  const cart = await Cart.findOne(query);
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Add items to your cart before applying a coupon.');
  }

  const current = await formatPopulatedCart(cart);
  await validateCouponCode(code, current.subtotal);

  cart.couponCode = code.toUpperCase().trim();
  await cart.save();
  const updated = await formatPopulatedCart(cart);
  res.json(new ApiResponse(200, updated, `Coupon ${cart.couponCode} applied.`));
});

export const removeCouponFromCart = asyncHandler(async (req, res) => {
  const query = getCartQuery(req);
  const cart = await Cart.findOne(query);
  if (cart) {
    cart.couponCode = null;
    await cart.save();
  }
  const updated = await formatPopulatedCart(cart);
  res.json(new ApiResponse(200, updated, 'Coupon removed.'));
});

export const mergeGuestCart = asyncHandler(async (req, res) => {
  const sessionId = req.headers['x-session-id'];
  if (!sessionId || !req.user) {
    return res.json(new ApiResponse(200, null));
  }

  const guestCart = await Cart.findOne({ sessionId });
  if (!guestCart || guestCart.items.length === 0) {
    return res.json(new ApiResponse(200, null));
  }

  let userCart = await Cart.findOne({ user: req.user._id });
  if (!userCart) {
    guestCart.user = req.user._id;
    guestCart.sessionId = undefined;
    await guestCart.save();
    const formatted = await formatPopulatedCart(guestCart);
    return res.json(new ApiResponse(200, formatted, 'Cart merged.'));
  }

  for (const gItem of guestCart.items) {
    const idx = userCart.items.findIndex(
      (u) =>
        u.product.toString() === gItem.product.toString() &&
        (u.variant ? u.variant.toString() : null) === (gItem.variant ? gItem.variant.toString() : null)
    );
    if (idx > -1) {
      userCart.items[idx].quantity = Math.min(20, userCart.items[idx].quantity + gItem.quantity);
    } else {
      userCart.items.push(gItem);
    }
  }
  await userCart.save();
  await Cart.deleteOne({ _id: guestCart._id });

  const formatted = await formatPopulatedCart(userCart);
  res.json(new ApiResponse(200, formatted, 'Cart merged.'));
});
