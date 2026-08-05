const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');

// ─── GET /api/wishlist ─────────────────────────────────────────────
// Returns the customer's wishlist with populated products plus a flat
// list of product ids (so the UI can light up heart buttons cheaply).
exports.getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ customer: req.user.id }).populate(
    'products',
    'name price images vendor rating ratingCount isAvailable isActive'
  );

  if (!wishlist) {
    wishlist = await Wishlist.create({ customer: req.user.id, products: [] });
  }

  // Drop any products the vendor made inactive/unavailable.
  const active = wishlist.products.filter(
    (p) => p && p.isActive && p.isAvailable
  );
  if (active.length !== wishlist.products.length) {
    wishlist.products = active;
    await wishlist.save();
  }

  return ApiResponse.success({
    products: wishlist.products,
    productIds: wishlist.products.map((p) => p._id.toString()),
  }).send(res);
});

// ─── POST /api/wishlist/:productId ────────────────────────────────
exports.addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const product = await Product.findById(productId);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  let wishlist = await Wishlist.findOne({ customer: req.user.id });
  if (!wishlist) {
    wishlist = new Wishlist({ customer: req.user.id, products: [] });
  }

  if (!wishlist.products.some((id) => id.toString() === productId)) {
    wishlist.products.push(productId);
    await wishlist.save();
  }

  return ApiResponse.success(wishlist, 'Added to wishlist').send(res);
});

// ─── DELETE /api/wishlist/:productId ──────────────────────────────
exports.removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;

  const wishlist = await Wishlist.findOne({ customer: req.user.id });
  if (!wishlist) {
    throw ApiError.notFound('Wishlist not found');
  }

  wishlist.products = wishlist.products.filter(
    (id) => id.toString() !== productId
  );
  await wishlist.save();

  return ApiResponse.success(wishlist, 'Removed from wishlist').send(res);
});
