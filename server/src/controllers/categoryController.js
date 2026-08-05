const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');

// ─── GET /api/categories ──────────────────────────────────────────
exports.getCategories = asyncHandler(async (req, res) => {
  const { active } = req.query;
  const filter = {};
  if (active === 'true') filter.isActive = true;

  const categories = await Category.find(filter).sort({ order: 1, name: 1 });

  return ApiResponse.success(categories).send(res);
});

// ─── GET /api/categories/:id ──────────────────────────────────────
exports.getCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  return ApiResponse.success(category).send(res);
});

// ─── POST /api/categories ─────────────────────────────────────────
exports.createCategory = asyncHandler(async (req, res) => {
  const category = await Category.create(req.body);

  return ApiResponse.created(category, 'Category created').send(res);
});

// ─── PUT /api/categories/:id ──────────────────────────────────────
exports.updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  return ApiResponse.success(category, 'Category updated').send(res);
});

// ─── DELETE /api/categories/:id ───────────────────────────────────
exports.deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);

  if (!category) {
    throw ApiError.notFound('Category not found');
  }

  return ApiResponse.success(null, 'Category deleted').send(res);
});
