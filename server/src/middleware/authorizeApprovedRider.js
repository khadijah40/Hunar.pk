const RiderProfile = require('../models/RiderProfile');
const ApiError = require('../utils/ApiError');

/**
 * Apply AFTER authorize('rider','admin'):
 *  - admin  → allowed (moderation bypass)
 *  - rider  → allowed only if their RiderProfile exists AND is approved.
 * A rider who has not completed their profile details, or is still pending
 * review, is blocked from accepting deliveries.
 */
const authorizeApprovedRider = async (req, _res, next) => {
  try {
    if (req.user.role === 'admin') return next();

    const profile = await RiderProfile.findOne({ user: req.user.id });

    if (!profile) {
      return next(
        ApiError.forbidden(
          'Complete your rider profile before accepting deliveries on Hunar.pk.'
        )
      );
    }

    if (profile.approvalStatus !== 'approved') {
      return next(
        ApiError.forbidden(
          `Your rider account is ${profile.approvalStatus}. Delivering starts after admin approval.`
        )
      );
    }

    next();
  } catch (err) {
    next(err);
  }
};

module.exports = authorizeApprovedRider;