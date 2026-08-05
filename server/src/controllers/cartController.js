const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');

// ─── POST /api/cart ──────────────────────────────────────────────
exports.addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;

  // Validate product
  const product = await Product.findById(productId).populate('vendor', 'name');
  if (!product) {
    throw ApiError.notFound('Product not found');
  }
  if (!product.isAvailable || !product.isActive) {
    throw ApiError.badRequest('Product is not available');
  }

  // Check stock
  if (product.stock !== -1 && quantity > product.stock) {
    throw ApiError.badRequest(`Only ${product.stock} units available`);
  }

  const vendorId = product.vendor._id || product.vendor;
  const vendorName = product.vendor.name || 'Vendor';

  // Find or create cart
  let cart = await Cart.findOne({ customer: req.user.id });

  if (!cart) {
    cart = new Cart({ customer: req.user.id, items: [] });
  }

  // Check if product already in cart
  const existingIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (existingIndex > -1) {
    // Update quantity
    const newQty = cart.items[existingIndex].quantity + quantity;
    if (product.stock !== -1 && newQty > product.stock) {
      throw ApiError.badRequest(`Only ${product.stock} units available`);
    }
    cart.items[existingIndex].quantity = newQty;
  } else {
    // Add new item
    cart.items.push({
      vendor: vendorId,
      vendorName,
      product: productId,
      productName: product.name,
      price: product.price,
      quantity,
      image: product.images?.[0] || null,
    });
  }

  await cart.save();

  return ApiResponse.success(cart, 'Item added to cart').send(res);
});

// ─── GET /api/cart ──────────────────────────────────────────────
exports.getCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ customer: req.user.id })
    .populate('items.product', 'name price images stock isAvailable isActive');

  if (!cart) {
    return ApiResponse.success({ items: [] }, 'Cart is empty').send(res);
  }

  return ApiResponse.success(cart).send(res);
});

// ─── PUT /api/cart/items/:productId ──────────────────────────────
exports.updateQuantity = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const { quantity } = req.body;

  if (!quantity || quantity < 1) {
    throw ApiError.badRequest('Quantity must be at least 1');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  if (product.stock !== -1 && quantity > product.stock) {
    throw ApiError.badRequest(`Only ${product.stock} units available`);
  }

  const cart = await Cart.findOne({ customer: req.user.id });
  if (!cart) {
    throw ApiError.notFound('Cart not found');
  }

  const item = cart.items.find(
    (item) => item.product.toString() === productId
  );
  if (!item) {
    throw ApiError.notFound('Item not found in cart');
  }

  item.quantity = quantity;
  await cart.save();

  return ApiResponse.success(cart, 'Quantity updated').send(res);
});

// ─── DELETE /api/cart/items/:productId ──────────────────────────
exports.removeItem = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const cart = await Cart.findOne({ customer: req.user.id });
  if (!cart) {
    throw ApiError.notFound('Cart not found');
  }

  cart.items = cart.items.filter(
    (item) => item.product.toString() !== productId
  );

  await cart.save();

  return ApiResponse.success(cart, 'Item removed from cart').send(res);
});

// ─── DELETE /api/cart ────────────────────────────────────────────
exports.clearCart = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ customer: req.user.id });
  if (!cart) {
    throw ApiError.notFound('Cart not found');
  }

  cart.items = [];
  await cart.save();

  return ApiResponse.success(cart, 'Cart cleared').send(res);
});
