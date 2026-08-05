const VendorProfile = require('../models/VendorProfile');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const upload = require('../middleware/upload');

// ─── GET /api/vendors ──────────────────────────────────────────────
exports.getVendors = asyncHandler(async (req, res) => {
  const { page = 1, limit = 12, city, search } = req.query;

  const filter = { approvalStatus: 'approved' };

  if (city) {
    filter.city = { $regex: city, $options: 'i' };
  }

  if (search) {
    filter.$or = [
      { businessName: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);
  const total = await VendorProfile.countDocuments(filter);

  const vendors = await VendorProfile.find(filter)
    .populate('user', 'name email')
    .sort({ rating: -1, totalOrders: -1 })
    .skip(skip)
    .limit(Number(limit));

  return ApiResponse.success({
    vendors,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── GET /api/vendors/top ─────────────────────────────────────────
exports.getTopVendors = asyncHandler(async (req, res) => {
  const vendors = await VendorProfile.find({ approvalStatus: 'approved', isOpen: true })
    .populate('user', 'name email')
    .sort({ rating: -1, totalOrders: -1 })
    .limit(8);

  return ApiResponse.success(vendors).send(res);
});

// ─── GET /api/vendors/:id ──────────────────────────────────────────
exports.getVendor = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // The storefront links vendors by slug (VendorCard) or _id (ProductCard).
  // Never mix { _id: id } into an $or with a slug string — Mongoose casts the
  // _id branch and throws a CastError for non-ObjectId slugs (same trap noted
  // in productController.getProducts), so only add the _id branch for a real
  // ObjectId and let the slug branch match otherwise.
  const isObjectId = /^[0-9a-fA-F]{24}$/.test(id);
  const vendor = await VendorProfile.findOne({
    ...(isObjectId
      ? { $or: [{ slug: id.toLowerCase() }, { _id: id }] }
      : { slug: id.toLowerCase() }),
    approvalStatus: 'approved',
  }).populate('user', 'name email');

  if (!vendor) {
    throw ApiError.notFound('Vendor not found');
  }

  // Get vendor's products
  const products = await Product.find({
    vendor: vendor.user._id,
    isActive: true,
    isAvailable: true,
  })
    .populate('category', 'name slug')
    .sort({ createdAt: -1 });

  return ApiResponse.success({
    vendor,
    products,
  }).send(res);
});

// ────────────────────────────────────────────────────────────────────
// Vendor's own profile management (mounted at /api/vendor)
// ────────────────────────────────────────────────────────────────────

// ─── GET /api/vendor/me ────────────────────────────────────────────
exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findOne({ user: req.user.id });

  // Not an error — the frontend uses this to decide between
  // "complete your business details" and "show my status".
  return ApiResponse.success({ profile: profile || null }).send(res);
});

// ─── POST /api/vendor/me ───────────────────────────────────────────
exports.createProfile = asyncHandler(async (req, res) => {
  const existing = await VendorProfile.findOne({ user: req.user.id });
  if (existing) {
    throw ApiError.conflict('Business profile already exists. Use PUT to update it.');
  }

  const { businessName, businessCategory, description, city, phone, deliveryFee, minOrder } =
    req.body;

  const profile = await VendorProfile.create({
    user: req.user.id,
    businessName,
    businessCategory,
    description: description || '',
    city: city || '',
    phone: phone || '',
    deliveryFee: deliveryFee || 0,
    minOrder: minOrder || 0,
    approvalStatus: 'pending',
  });

  return ApiResponse.created(profile, 'Business profile submitted for review').send(res);
});

// ─── PUT /api/vendor/me ────────────────────────────────────────────
exports.updateProfile = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw ApiError.notFound('Business profile not found. Create it first.');
  }

  const allowed = [
    'businessName',
    'businessCategory',
    'description',
    'city',
    'phone',
    'deliveryFee',
    'minOrder',
  ];

  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  }

  // A previously-rejected vendor editing their details is re-submitted
  // for review (and their old rejection reason is cleared).
  if (profile.approvalStatus === 'rejected') {
    profile.approvalStatus = 'pending';
    profile.rejectionReason = '';
  }

  await profile.save();

  return ApiResponse.success(profile, 'Business profile updated').send(res);
});

// ─── POST /api/vendor/me/documents ─────────────────────────────────
// Verification documents (multer upload, field name "documents").
exports.uploadDocuments = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw ApiError.notFound('Business profile not found. Create it first.');
  }

  if (!req.files || req.files.length === 0) {
    throw ApiError.badRequest('No documents uploaded. Use the "documents" field.');
  }

  const urls = req.files.map(upload.publicUrl);
  profile.documents = [...(profile.documents || []), ...urls];
  await profile.save();

  return ApiResponse.success(
    { profile, uploaded: urls },
    `${urls.length} document(s) uploaded`
  ).send(res);
});

// ─── POST /api/vendor/me/branding ──────────────────────────────────
// Logo / banner images (fields "logo" and "banner").
exports.uploadBranding = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw ApiError.notFound('Business profile not found. Create it first.');
  }

  const files = req.files || {};
  if (files.logo?.[0]) profile.logo = upload.publicUrl(files.logo[0]);
  if (files.banner?.[0]) profile.banner = upload.publicUrl(files.banner[0]);
  if (!files.logo?.[0] && !files.banner?.[0]) {
    throw ApiError.badRequest('No image uploaded. Use "logo" or "banner" fields.');
  }

  await profile.save();

  return ApiResponse.success(profile, 'Branding updated').send(res);
});
