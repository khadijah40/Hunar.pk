const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const authMiddleware = require('../middleware/authMiddleware');
const authorize = require('../middleware/authorize');

// Chat is order-scoped. Customers and vendors take part; admins review
// flagged messages via /api/admin/messages (not here).
router.use(authMiddleware);
router.use(authorize('customer', 'vendor'));

router.get('/conversations', chatController.getConversations);
router.get('/unread-count', chatController.getUnreadCount);
router.get('/orders/:orderId/messages', chatController.getMessages);
router.post('/orders/:orderId/messages', chatController.sendMessage);

// Pre-order (direct) conversations between a customer and a vendor.
router.post('/conversations', chatController.startConversation);
router.get(
  '/conversations/:conversationId/messages',
  chatController.getConversationMessages
);
router.post(
  '/conversations/:conversationId/messages',
  chatController.sendConversationMessage
);

module.exports = router;
