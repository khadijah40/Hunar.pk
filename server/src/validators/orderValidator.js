const { body } = require('express-validator');
const { PAYMENT_METHODS } = require('../config/constants');

// Matches the client's own check (CheckoutPage.jsx): 03XX-XXXXXXX forms.
const PK_MOBILE = /^0[3-5]\d{2,3}[-\s]?\d{7}$/;

const orderValidator = [
  body('deliveryAddress')
    .isObject()
    .withMessage('Delivery address is required'),

  body('deliveryAddress.fullName')
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 200 })
    .withMessage('Full name must be 200 characters or less'),

  body('deliveryAddress.phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .matches(PK_MOBILE)
    .withMessage('Enter a valid Pakistani phone number'),

  body('deliveryAddress.street')
    .trim()
    .notEmpty()
    .withMessage('Street address is required')
    .isLength({ max: 300 })
    .withMessage('Street address must be 300 characters or less'),

  body('deliveryAddress.city')
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ max: 100 })
    .withMessage('City must be 100 characters or less'),

  body('deliveryAddress.province')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Province must be 100 characters or less'),

  body('deliveryAddress.postalCode')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Postal code must be 20 characters or less'),

  body('deliveryAddress.instructions')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Delivery instructions must be 500 characters or less'),

  body('paymentMethod')
    .notEmpty()
    .withMessage('Payment method is required')
    .isIn(Object.values(PAYMENT_METHODS))
    .withMessage('Invalid payment method'),

  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes must be 500 characters or less'),
];

module.exports = orderValidator;
