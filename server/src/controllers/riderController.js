const RiderProfile = require('../models/RiderProfile');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const upload = require('../middleware/upload');

// ────────────────────────────────────────────────────────────────────
// Rider's own profile management (mounted at /api/rider)
// ────────────────────────────────────────────────────────────────────

// ─── GET /api/rider/me ──────────────────────────────────────────────
exports.getMyProfile = asyncHandler(async (req, res) => {
  const profile = await RiderProfile.findOne({ user: req.user.id });

  // Not an error — the frontend uses this to decide between
  // "complete your delivery details" and "show my status".
  return ApiResponse.success({ profile: profile || null }).send(res);
});

// ─── POST /api/rider/me ─────────────────────────────────────────────
exports.createProfile = asyncHandler(async (req, res) => {
  const existing = await RiderProfile.findOne({ user: req.user.id });
  if (existing) {
    throw ApiError.conflict('Rider profile already exists. Use PUT to update it.');
  }

  const { phone, vehicleType, licenseNumber, vehicleNumber } = req.body;

  const profile = await RiderProfile.create({
    user: req.user.id,
    phone,
    vehicleType,
    licenseNumber: licenseNumber || '',
    vehicleNumber: vehicleNumber || '',
    approvalStatus: 'pending',
  });

  return ApiResponse.created(profile, 'Rider profile submitted for review').send(res);
});

// ─── PUT /api/rider/me ──────────────────────────────────────────────
exports.updateProfile = asyncHandler(async (req, res) => {
  const profile = await RiderProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw ApiError.notFound('Rider profile not found. Create it first.');
  }

  const allowed = ['phone', 'vehicleType', 'licenseNumber', 'vehicleNumber'];

  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      profile[field] = req.body[field];
    }
  }

  // A previously-rejected rider editing their details is re-submitted
  // for review (and their old rejection reason is cleared).
  if (profile.approvalStatus === 'rejected') {
    profile.approvalStatus = 'pending';
    profile.rejectionReason = '';
  }

  await profile.save();

  return ApiResponse.success(profile, 'Rider profile updated').send(res);
});

// ─── POST /api/rider/me/documents ───────────────────────────────────
// Verification documents (multer upload, field name "documents").
exports.uploadDocuments = asyncHandler(async (req, res) => {
  const profile = await RiderProfile.findOne({ user: req.user.id });
  if (!profile) {
    throw ApiError.notFound('Rider profile not found. Create it first.');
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
