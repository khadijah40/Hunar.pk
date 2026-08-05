const Product = require('../models/Product');
const Category = require('../models/Category');
const VendorProfile = require('../models/VendorProfile');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const upload = require('../middleware/upload');

// ─── GET /api/products ────────────────────────────────────────────
exports.getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    vendor,
    minPrice,
    maxPrice,
    sort,
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isActive: true, isAvailable: true };

  // Text search
  if (search) {
    filter.$text = { $search: search };
  }

  // Category filter — the storefront sends a slug, but a Mongo _id also works.
  // (An $or with { _id: category } throws a CastError for slug strings, so look
  // up by slug first, then fall back to an ObjectId only for a valid _id.)
  if (category) {
    const cat =
      (await Category.findOne({ slug: category.toLowerCase() })) ||
      (/^[0-9a-fA-F]{24}$/.test(category)
        ? await Category.findById(category)
        : null);
    if (cat) filter.category = cat._id;
  }

  // Vendor filter
  if (vendor) {
    filter.vendor = vendor;
  }

  // Price range filter
  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  // Sorting
  let sortOption = { createdAt: -1 };
  if (sort === 'price_asc') sortOption = { price: 1 };
  else if (sort === 'price_desc') sortOption = { price: -1 };
  else if (sort === 'rating') sortOption = { rating: -1 };
  else if (sort === 'popular') sortOption = { orderCount: -1 };
  else if (sort === 'name') sortOption = { name: 1 };

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Product.countDocuments(filter);

  const products = await Product.find(filter)
    .populate('vendor', 'name email')
    .populate('category', 'name slug')
    .sort(sortOption)
    .skip(skip)
    .limit(Number(limit));

  return ApiResponse.success({
    products,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── GET /api/products/:id ────────────────────────────────────────
exports.getProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id)
    .populate('vendor', 'name email')
    .populate('category', 'name slug');

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  return ApiResponse.success(product).send(res);
});

// ─── GET /api/products/vendor/:vendorId ──────────────────────────
exports.getVendorProducts = asyncHandler(async (req, res) => {
  const { vendorId } = req.params;
  const { page = 1, limit = 20 } = req.query;

  const filter = { vendor: vendorId };
  // Only filter active for non-owner
  if (req.user?.id !== vendorId) {
    filter.isActive = true;
    filter.isAvailable = true;
  }

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  return ApiResponse.success({
    products,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── POST /api/products ───────────────────────────────────────────
exports.createProduct = asyncHandler(async (req, res) => {
  req.body.vendor = req.user.id;

  const product = await Product.create(req.body);

  return ApiResponse.created(product, 'Product created').send(res);
});

// ─── PUT /api/products/:id ────────────────────────────────────────
exports.updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  // Only vendor owner or admin can update
  if (product.vendor.toString() !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only update your own products');
  }

  // Empty string clears the video
  if ('video' in req.body && !req.body.video) req.body.video = null;

  Object.assign(product, req.body);
  await product.save();

  return ApiResponse.success(product, 'Product updated').send(res);
});

// ─── DELETE /api/products/:id ─────────────────────────────────────
exports.deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  if (product.vendor.toString() !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only delete your own products');
  }

  await product.deleteOne();

  return ApiResponse.success(null, 'Product deleted').send(res);
});

// ─── POST /api/products/:id/images ────────────────────────────────
// Appends uploaded image URLs to the product. Owner-only.
exports.uploadImages = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  if (product.vendor.toString() !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only edit your own products');
  }

  if (!req.files || req.files.length === 0) {
    throw ApiError.badRequest('No images uploaded');
  }

  if (product.images.length + req.files.length > 10) {
    throw ApiError.badRequest('Products can have at most 10 images');
  }

  product.images = [...product.images, ...req.files.map(upload.publicUrl)];
  await product.save();

  return ApiResponse.success(product, 'Images uploaded').send(res);
});

// ─── POST /api/products/:id/video ─────────────────────────────────
exports.uploadVideo = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    throw ApiError.notFound('Product not found');
  }

  if (product.vendor.toString() !== req.user.id && req.user.role !== 'admin') {
    throw ApiError.forbidden('You can only edit your own products');
  }

  if (!req.file) {
    throw ApiError.badRequest('No video uploaded');
  }

  product.video = upload.publicUrl(req.file);
  await product.save();

  return ApiResponse.success(product, 'Video uploaded').send(res);
});

// ─── GET /api/vendor/me/products ──────────────────────────────────
// Owner's full catalog (includes inactive/unavailable, unlike the public route).
exports.getMyProducts = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const filter = { vendor: req.user.id };
  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .populate('category', 'name slug')
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  return ApiResponse.success({
    products,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});
