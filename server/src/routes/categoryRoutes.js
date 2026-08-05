const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const { body, param } = require('express-validator');

// ── Validation rules ─────────────────────────────────────────────
const createValidator = [
  body('name')
    .trim()
    .notEmpty().withMessage('Category name is required')
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters')
    .escape(),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters')
    .escape(),
  body('icon')
    .optional()
    .trim()
    .escape(),
];

const updateValidator = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 }).withMessage('Name must be 2-50 characters')
    .escape(),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 200 }).withMessage('Description cannot exceed 200 characters')
    .escape(),
  body('isActive')
    .optional()
    .isBoolean().withMessage('isActive must be boolean'),
];

// ── Routes ───────────────────────────────────────────────────────
router.get('/', categoryController.getCategories);
router.get('/:id', categoryController.getCategory);

router.post(
  '/',
  authMiddleware,
  authorize('admin'),
  validate(createValidator),
  categoryController.createCategory
);

router.put(
  '/:id',
  authMiddleware,
  authorize('admin'),
  validate(updateValidator),
  categoryController.updateCategory
);

router.delete(
  '/:id',
  authMiddleware,
  authorize('admin'),
  categoryController.deleteCategory
);

module.exports = router;
