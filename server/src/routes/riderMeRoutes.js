const express = require('express');
const router = express.Router();
const riderController = require('../controllers/riderController');
const deliveryController = require('../controllers/deliveryController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const authorizeApprovedRider = require('../middleware/authorizeApprovedRider');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const {
  createRiderValidator,
  updateRiderValidator,
} = require('../validators/riderValidator');

// Rider's own account management (only a rider can manage their profile)
router.use(authMiddleware);
router.use(authorize('rider'));

router.get('/me', riderController.getMyProfile);
router.post('/me', validate(createRiderValidator), riderController.createProfile);
router.put('/me', validate(updateRiderValidator), riderController.updateProfile);

// Verification documents (up to 5 images/PDFs, field "documents")
router.post(
  '/me/documents',
  upload.array('documents', 5),
  riderController.uploadDocuments
);

// ── Delivery flow (only for riders whose profile is admin-approved) ──
router.use('/deliveries', authorizeApprovedRider);

// `/available` must come before `/:id` so it isn't swallowed as an id.
router.get('/deliveries/available', deliveryController.getAvailableDeliveries);
router.get('/deliveries', deliveryController.getMyDeliveries);
router.get('/deliveries/:id', deliveryController.getDelivery);
router.post('/deliveries/:id/claim', deliveryController.claimDelivery);
router.post('/deliveries/:id/picked-up', deliveryController.markPickedUp);
router.post('/deliveries/:id/delivered', deliveryController.markDelivered);

module.exports = router;
