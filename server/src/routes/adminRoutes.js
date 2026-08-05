const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const { body } = require('express-validator');
const validate = require('../middleware/validate');

router.use(authMiddleware);
router.use(authorize('admin'));

// Business analytics for the admin overview page
router.get('/analytics', adminController.getAnalytics);

// Chat moderation — messages where the contact filter caught contact info.
router.get('/messages/flagged', adminController.getFlaggedMessages);
router.post('/messages/:id/resolve', adminController.resolveFlaggedMessage);

// Vendor application management
router.get('/vendors', adminController.listVendorApplications);

router.put(
  '/vendors/:id/approve',
  adminController.approveVendor
);

router.put(
  '/vendors/:id/reject',
  validate([
    body('reason')
      .trim()
      .notEmpty()
      .withMessage('Rejection reason is required')
      .isLength({ max: 500 })
      .withMessage('Reason too long')
      .escape(),
  ]),
  adminController.rejectVendor
);

router.put('/vendors/:id/suspend', adminController.suspendVendor);

// Rider application management
router.get('/riders', adminController.listRiderApplications);

router.put(
  '/riders/:id/approve',
  adminController.approveRider
);

router.put(
  '/riders/:id/reject',
  validate([
    body('reason')
      .trim()
      .notEmpty()
      .withMessage('Rejection reason is required')
      .isLength({ max: 500 })
      .withMessage('Reason too long')
      .escape(),
  ]),
  adminController.rejectRider
);

router.put('/riders/:id/suspend', adminController.suspendRider);

module.exports = router;