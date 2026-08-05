const VendorProfile = require('../models/VendorProfile');
const ApiError = require('../utils/ApiError');

/**
 * Apply AFTER authorize('vendor','admin'):
 *  - admin  → allowed (moderation bypass)
 *  - vendor → allowed only if their VendorProfile exists AND is approved.
 * A vendor who has not completed their business details, or is still pending
 * review, is blocked from selling on the platform.
 */
const authorizeApprovedVendor = async (req, _res, next) => {
  try {
    if (req.user.role === 'admin') return next();

    const profile = await VendorProfile.findOne({ user: req.user.id });

    if (!profile) {
      return next(
        ApiError.forbidden(
          'Complete your business profile before selling on Hunar.pk.'
        )
      );
    }

    if (profile.approvalStatus !== 'approved') {
      return next(
        ApiError.forbidden(
          `Your vendor account is ${profile.approvalStatus}. Selling starts after admin approval.`
        )
      );
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = authorizeApprovedVendor;