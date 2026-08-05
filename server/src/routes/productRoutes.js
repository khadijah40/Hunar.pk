const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const authorizeApprovedVendor = require('../middleware/authorizeApprovedVendor');
const validate = require('../middleware/validate');
const { body, query } = require('express-validator');
const upload = require('../middleware/upload');

// ── Validation ───────────────────────────────────────────────────
const createValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Product name is required')
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters')
    .escape(),
  body('category')
    .notEmpty().withMessage('Category is required')
    .isMongoId().withMessage('Invalid category ID'),
  body('price')
    .notEmpty().withMessage('Price is required')
    .isFloat({ min: 0 }).withMessage('Price must be positive'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description too long')
    .escape(),
  body('unit')
    .optional()
    .isIn(['piece', 'kg', 'g', 'dozen', 'packet', 'box', 'litre'])
    .withMessage('Invalid unit'),
  body('compareAtPrice')
    .optional()
    .isFloat({ min: 0 }).withMessage('Compare price must be positive'),
  body('stock')
    .optional()
    .isInt({ min: -1 }).withMessage('Stock must be -1 or higher'),
];

const PRODUCT_UNITS = ['piece', 'kg', 'g', 'dozen', 'packet', 'box', 'litre'];

const updateValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 }).withMessage('Name must be 2-100 characters')
    .escape(),
  body('category')
    .optional()
    .isMongoId().withMessage('Invalid category ID'),
  body('price')
    .optional()
    .isFloat({ min: 0 }).withMessage('Price must be positive'),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 2000 }).withMessage('Description too long')
    .escape(),
  body('unit')
    .optional()
    .isIn(PRODUCT_UNITS).withMessage('Invalid unit'),
  body('compareAtPrice')
    .optional({ nullable: true })
    .isFloat({ min: 0 }).withMessage('Compare price must be positive'),
  body('stock')
    .optional()
    .isInt({ min: -1 }).withMessage('Stock must be -1 or higher'),
  body('isAvailable')
    .optional()
    .isBoolean().withMessage('isAvailable must be boolean'),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be boolean'),
  body('images')
    .optional()
    .isArray({ max: 10 }).withMessage('At most 10 images')
    .custom((arr) => arr.every((url) => typeof url === 'string' && url.length > 0))
    .withMessage('Each image must be a non-empty URL string'),
  body('video')
    .optional({ nullable: true })
    .custom((v) => v === null || v === '' || /^https?:\/\//.test(v))
    .withMessage('Video must be a valid URL or empty'),
  body('tags')
    .optional()
    .isArray().withMessage('Tags must be an array')
    .custom((arr) => arr.every((t) => typeof t === 'string'))
    .withMessage('Each tag must be a string'),
];

// ── Routes ───────────────────────────────────────────────────────
router.get('/', productController.getProducts);
router.get('/vendor/:vendorId', productController.getVendorProducts);
router.get('/:id', productController.getProduct);

router.post(
  '/',
  authMiddleware,
  authorize('vendor', 'admin'),
  authorizeApprovedVendor,
  validate(createValidator),
  productController.createProduct
);

router.put(
  '/:id',
  authMiddleware,
  authorize('vendor', 'admin'),
  authorizeApprovedVendor,
  validate(updateValidator),
  productController.updateProduct
);

router.delete(
  '/:id',
  authMiddleware,
  authorize('vendor', 'admin'),
  authorizeApprovedVendor,
  productController.deleteProduct
);

// Image / video upload (must be after /:id GET so params are scoped)
router.post(
  '/:id/images',
  authMiddleware,
  authorize('vendor', 'admin'),
  authorizeApprovedVendor,
  upload.array('images', 10),
  productController.uploadImages
);

router.post(
  '/:id/video',
  authMiddleware,
  authorize('vendor', 'admin'),
  authorizeApprovedVendor,
  upload.single('video'),
  productController.uploadVideo
);

module.exports = router;
