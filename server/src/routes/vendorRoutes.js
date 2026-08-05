const express = require('express');
const router = express.Router();
const vendorController = require('../controllers/vendorController');

// Public routes
router.get('/top', vendorController.getTopVendors);
router.get('/', vendorController.getVendors);
router.get('/:id', vendorController.getVendor);

module.exports = router;
