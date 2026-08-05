const Review = require('../models/Review');
const Product = require('../models/Product');
const VendorProfile = require('../models/VendorProfile');
const Order = require('../models/Order');
const VendorOrder = require('../models/VendorOrder');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const { ORDER_STATUS } = require('../config/constants');

// Recompute a product's and a vendor's aggregate rating after any review
// change. Ratings are recomputed from all reviews, so create/update/delete
// stay consistent.
const recomputeRatings = async (productId, vendorId) => {
  const [productAgg, vendorAgg] = await Promise.all([
    Review.aggregate([
      { $match: { product: productId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
    Review.aggregate([
      { $match: { vendor: vendorId } },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);

  const p = productAgg[0];
  const v = vendorAgg[0];

  await Promise.all([
    Product.updateOne(
      { _id: productId },
      {
        $set: {
          rating: p ? Math.round(p.avg * 10) / 10 : 0,
          ratingCount: p ? p.count : 0,
        },
      }
    ),
    VendorProfile.updateOne(
      { user: vendorId },
      {
        $set: {
          rating: v ? Math.round(v.avg * 10) / 10 : 0,
          ratingCount: v ? v.count : 0,
        },
      }
    ),
  ]);
};

const assertRating = (rating) => {
  if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
    throw ApiError.badRequest('Rating must be a whole number between 1 and 5');
  }
};

// ─── GET /api/products/:id/reviews ────────────────────────────────
// Public. Lists all reviews for a product plus the computed average.
exports.getProductReviews = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  const reviews = await Review.find({ product: req.params.id })
    .populate('customer', 'name')
    .sort({ createdAt: -1 });

  const count = reviews.length;
  const average =
    count > 0
      ? Math.round(
          (reviews.reduce((sum, r) => sum + r.rating, 0) / count) * 10
        ) / 10
      : 0;

  return ApiResponse.success({ reviews, average, count }).send(res);
});

// ─── POST /api/reviews ────────────────────────────────────────────
// Customer writes a review for a product they actually received.
exports.createReview = asyncHandler(async (req, res) => {
  const { product: productId, order: orderId, rating, comment = '' } = req.body;

  if (!productId || !orderId) {
    throw ApiError.badRequest('Product and order are required');
  }
  assertRating(rating);
  if (String(comment).trim().length > 1000) {
    throw ApiError.badRequest('Comment cannot exceed 1000 characters');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  const order = await Order.findOne({ _id: orderId, customer: req.user.id });
  if (!order) {
    throw ApiError.notFound('Order not found');
  }
  if (order.status !== ORDER_STATUS.DELIVERED) {
    throw ApiError.badRequest('You can only review products from delivered orders');
  }

  // The product must actually be part of that order.
  const vendorOrder = await VendorOrder.findOne({
    order: order._id,
    'items.product': productId,
  });
  if (!vendorOrder) {
    throw ApiError.badRequest('That product is not part of this order');
  }

  const existing = await Review.findOne({
    customer: req.user.id,
    product: productId,
    order: orderId,
  });
  if (existing) {
    throw ApiError.badRequest('You have already reviewed this product');
  }

  const review = await Review.create({
    customer: req.user.id,
    product: productId,
    vendor: product.vendor,
    order: orderId,
    rating: Number(rating),
    comment: String(comment).trim(),
    isVerified: true, // reviewed after a delivered order
  });

  await recomputeRatings(productId, product.vendor);

  return ApiResponse.created(review, 'Review submitted').send(res);
});

// ─── PUT /api/reviews/:id ─────────────────────────────────────────
exports.updateReview = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;

  const review = await Review.findOne({
    _id: req.params.id,
    customer: req.user.id,
  });
  if (!review) {
    throw ApiError.notFound('Review not found');
  }

  if (rating !== undefined) {
    assertRating(rating);
    review.rating = Number(rating);
  }
  if (comment !== undefined) {
    if (String(comment).trim().length > 1000) {
      throw ApiError.badRequest('Comment cannot exceed 1000 characters');
    }
    review.comment = String(comment).trim();
  }

  await review.save();
  await recomputeRatings(review.product, review.vendor);

  return ApiResponse.success(review, 'Review updated').send(res);
});

// ─── DELETE /api/reviews/:id ──────────────────────────────────────
exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findOne({
    _id: req.params.id,
    customer: req.user.id,
  });
  if (!review) {
    throw ApiError.notFound('Review not found');
  }

  const { product, vendor } = review;
  await review.deleteOne();
  await recomputeRatings(product, vendor);

  return ApiResponse.success(null, 'Review deleted').send(res);
});
