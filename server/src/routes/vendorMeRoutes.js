const express = require('express');
const router = express.Router();
const vendorController = require('../controllers/vendorController');
const productController = require('../controllers/productController');
const vendorOrderController = require('../controllers/vendorOrderController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const upload = require('../middleware/upload');
const {
  createVendorValidator,
  updateVendorValidator,
} = require('../validators/vendorValidator');

// Vendor's own account management (only a vendor can manage their profile)
router.use(authMiddleware);
router.use(authorize('vendor'));

router.get('/me', vendorController.getMyProfile);
router.post('/me', validate(createVendorValidator), vendorController.createProfile);
router.put('/me', validate(updateVendorValidator), vendorController.updateProfile);

// Vendor's own catalog (includes inactive/unavailable products)
router.get('/me/products', productController.getMyProducts);

// Verification documents (up to 2 images/PDFs, field "documents")
router.post(
  '/me/documents',
  upload.array('documents', 2),
  vendorController.uploadDocuments
);

// Branding (logo + banner images)
router.post(
  '/me/branding',
  upload.fields([
    { name: 'logo', maxCount: 1 },
    { name: 'banner', maxCount: 1 },
  ]),
  vendorController.uploadBranding
);

// Phase 3: vendor order management (pending → accepted/rejected → preparing → ready)
router.get('/orders', vendorOrderController.getVendorOrders);
router.get('/orders/:id', vendorOrderController.getVendorOrderById);
router.post('/orders/:id/accept', vendorOrderController.acceptOrder);
router.post('/orders/:id/reject', vendorOrderController.rejectOrder);
router.post('/orders/:id/preparing', vendorOrderController.markPreparing);
router.post('/orders/:id/ready', vendorOrderController.markReady);

module.exports = router;