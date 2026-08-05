const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

// All cart routes require authentication + customer role
router.use(authMiddleware);
router.use(authorize('customer'));

router.post('/', cartController.addToCart);
router.get('/', cartController.getCart);
router.put('/items/:productId', cartController.updateQuantity);
router.delete('/items/:productId', cartController.removeItem);
router.delete('/', cartController.clearCart);

module.exports = router;
