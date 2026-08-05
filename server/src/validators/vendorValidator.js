const { body } = require('express-validator');

const businessFields = [
  body('businessName')
    .trim()
    .notEmpty()
    .withMessage('Business name is required')
    .isLength({ min: 2, max: 100 })
    .withMessage('Business name must be 2-100 characters')
    .escape(),
  body('businessCategory')
    .trim()
    .notEmpty()
    .withMessage('Business category is required')
    .isLength({ max: 100 })
    .withMessage('Business category too long')
    .escape(),
  body('description')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Description cannot exceed 1000 characters')
    .escape(),
  body('city')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('City too long')
    .escape(),
  body('phone')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone number too long')
    .escape(),
  body('deliveryFee')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Delivery fee must be a positive number'),
  body('minOrder')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum order must be a positive number'),
];

const createVendorValidator = [...businessFields];
const updateVendorValidator = businessFields.map((chain) =>
  chain.optional({ nullable: true })
);

module.exports = { createVendorValidator, updateVendorValidator };
