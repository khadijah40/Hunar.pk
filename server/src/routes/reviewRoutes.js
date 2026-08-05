const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

// Public — anyone can view reviews on a product page.
router.get('/products/:id/reviews', reviewController.getProductReviews);

// Customer-only — writing, editing, and deleting reviews.
router.post('/reviews', authMiddleware, authorize('customer'), reviewController.createReview);
router.put('/reviews/:id', authMiddleware, authorize('customer'), reviewController.updateReview);
router.delete('/reviews/:id', authMiddleware, authorize('customer'), reviewController.deleteReview);

module.exports = router;
