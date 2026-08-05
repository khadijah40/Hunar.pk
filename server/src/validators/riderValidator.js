const { body } = require('express-validator');
const { VEHICLE_TYPES } = require('../config/constants');

const profileFields = [
  body('phone')
    .trim()
    .notEmpty()
    .withMessage('Phone number is required')
    .isLength({ max: 20 })
    .withMessage('Phone number too long')
    .escape(),
  body('vehicleType')
    .trim()
    .notEmpty()
    .withMessage('Vehicle type is required')
    .isIn(VEHICLE_TYPES)
    .withMessage('Invalid vehicle type'),
  body('licenseNumber')
    .optional()
    .trim()
    .isLength({ max: 40 })
    .withMessage('License number too long')
    .escape(),
  body('vehicleNumber')
    .optional()
    .trim()
    .isLength({ max: 40 })
    .withMessage('Vehicle number too long')
    .escape(),
];

const createRiderValidator = [...profileFields];
const updateRiderValidator = profileFields.map((chain) =>
  chain.optional({ nullable: true })
);

module.exports = { createRiderValidator, updateRiderValidator };
