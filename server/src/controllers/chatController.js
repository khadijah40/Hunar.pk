const Message = require('../models/Message');
const Order = require('../models/Order');
const VendorOrder = require('../models/VendorOrder');
const Conversation = require('../models/Conversation');
const VendorProfile = require('../models/VendorProfile');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const { notifyUser } = require('../services/notificationService');
const { sanitizeMessage } = require('../services/contactFilterService');

// ── Shared helpers ─────────────────────────────────────────────────

// Confirm the user may chat on this order. Customers own the order, vendors
// are a vendor on one of its vendor-orders, admins are allowed for support.
// Returns the populated order.
const assertParticipant = async (orderId, user) => {
  const order = await Order.findById(orderId).populate({
    path: 'vendorOrders',
    populate: { path: 'vendor', select: 'name' },
  });
  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  if (user.role === 'admin') return order;

  if (user.role === 'customer') {
    if (order.customer.toString() === user.id) return order;
    throw ApiError.forbidden('You can only chat about your own orders');
  }

  if (user.role === 'vendor') {
    const isVendor = order.vendorOrders.some(
      (vo) => vo.vendor && vo.vendor._id.toString() === user.id
    );
    if (isVendor) return order;
    throw ApiError.forbidden('You can only chat about orders you are part of');
  }

  throw ApiError.forbidden('You are not allowed to chat');
};

// Canonical order for a pair of user ids so [A,B] and [B,A] are the same
// conversation regardless of who initiated.
const pairKey = (a, b) => {
  const [x, y] = [String(a), String(b)].sort();
  return [x, y];
};

// Confirm the user may read/write this pre-order conversation. Exactly the two
// participants (or an admin, for support) are allowed.
const assertConversationParticipant = async (conversationId, user) => {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) throw ApiError.notFound('Conversation not found');
  if (user.role === 'admin') return conversation;
  const ids = [conversation.userA.toString(), conversation.userB.toString()];
  if (!ids.includes(user.id)) {
    throw ApiError.forbidden('You are not part of this conversation');
  }
  return conversation;
};

// People the viewer can talk to about an order.
const getCounterparties = (order, user) => {
  const others = [];
  if (user.role === 'customer' || user.role === 'admin') {
    for (const vo of order.vendorOrders || []) {
      const v = vo.vendor;
      if (v && v._id.toString() !== user.id) {
        others.push({ id: v._id, name: v.name || 'Vendor' });
      }
    }
  } else if (user.role === 'vendor') {
    const c = order.customer;
    if (c) others.push({ id: c._id, name: c.name || 'Customer' });
  }
  return others;
};

// Build the preview shown in the conversation list (sanitize the other side's
// flagged messages, keep the viewer's own text).
const previewFor = (message, viewerId) => {
  if (!message) return null;
  const mine = message.sender.toString() === viewerId;
  const raw = message.content || '';
  return {
    content:
      message.flaggedForContact && !mine
        ? message.sanitizedContent || '[contact filtered]'
        : raw,
    senderId: message.sender.toString(),
    createdAt: message.createdAt,
  };
};

// ─── GET /api/chat/conversations ───────────────────────────────────
// Every order the user is part of, one conversation per counterparty, with the
// last message preview + unread count.
exports.getConversations = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Orders where the user is the customer.
  let orders = await Order.find({ customer: userId }).populate({
    path: 'vendorOrders',
    populate: { path: 'vendor', select: 'name' },
  });

  // Orders where the user is a vendor.
  const myVendorOrderIds = await VendorOrder.find({ vendor: userId }).distinct('order');
  if (myVendorOrderIds.length > 0) {
    const asVendor = await Order.find({ _id: { $in: myVendorOrderIds } })
      .populate('customer', 'name')
      .populate({
        path: 'vendorOrders',
        populate: { path: 'vendor', select: 'name' },
      });
    const seen = new Set(orders.map((o) => o._id.toString()));
    for (const o of asVendor) {
      if (!seen.has(o._id.toString())) {
        orders.push(o);
        seen.add(o._id.toString());
      }
    }
  }

  const conversations = [];
  for (const order of orders) {
    for (const other of getCounterparties(order, req.user)) {
      const lastMsg = await Message.findOne({
        order: order._id,
        $or: [
          { sender: userId, receiver: other.id },
          { sender: other.id, receiver: userId },
        ],
      })
        .sort({ createdAt: -1 })
        .select('content createdAt sender flaggedForContact sanitizedContent');

      const unread = await Message.countDocuments({
        order: order._id,
        sender: other.id,
        receiver: userId,
        isRead: false,
      });

      conversations.push({
        orderId: order._id,
        type: 'order',
        orderNumber: order.orderNumber,
        orderStatus: order.status,
        counterparty: { id: other.id.toString(), name: other.name },
        lastMessage: previewFor(lastMsg, userId),
        unread,
        updatedAt: lastMsg ? lastMsg.createdAt : order.createdAt,
      });
    }
  }

  // Pre-order (direct) conversations the user is a participant in. The user can
  // talk to the vendor before ever placing an order.
  const convs = await Conversation.find({
    $or: [{ userA: userId }, { userB: userId }],
  });
  for (const conv of convs) {
    const otherId =
      conv.userA.toString() === userId ? conv.userB : conv.userA;
    const other = await User.findById(otherId).select('name role');
    if (!other) continue;

    const lastMsg = await Message.findOne({ conversation: conv._id })
      .sort({ createdAt: -1 })
      .select('content createdAt sender flaggedForContact sanitizedContent');

    const unread = await Message.countDocuments({
      conversation: conv._id,
      receiver: userId,
      isRead: false,
    });

    conversations.push({
      conversationId: conv._id,
      type: 'direct',
      counterparty: { id: other._id.toString(), name: other.name },
      lastMessage: previewFor(lastMsg, userId),
      unread,
      updatedAt: conv.lastMessageAt || conv.createdAt,
    });
  }

  conversations.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));

  return ApiResponse.success(conversations).send(res);
});

// ─── GET /api/chat/orders/:orderId/messages ────────────────────────
// Full thread for one order. Marks the viewer's incoming messages as read.
exports.getMessages = asyncHandler(async (req, res) => {
  const order = await assertParticipant(req.params.orderId, req.user);
  const userId = req.user.id;

  await Message.updateMany(
    { order: order._id, receiver: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  const messages = await Message.find({ order: order._id })
    .populate('sender', 'name role')
    .populate('receiver', 'name role')
    .sort({ createdAt: 1 });

  const visible = messages.map((m) => {
    const viewerSent = m.sender._id.toString() === userId;
    const showRaw = viewerSent || req.user.role === 'admin';
    return {
      _id: m._id,
      content:
        m.flaggedForContact && !showRaw
          ? m.sanitizedContent || '[contact filtered]'
          : m.content,
      isFlagged: m.flaggedForContact,
      sender: { id: m.sender._id, name: m.sender.name, role: m.sender.role },
      receiver: { id: m.receiver._id, name: m.receiver.name },
      createdAt: m.createdAt,
    };
  });

  return ApiResponse.success({
    orderId: order._id,
    orderNumber: order.orderNumber,
    messages: visible,
  }).send(res);
});

// ─── POST /api/chat/orders/:orderId/messages ───────────────────────
// Send a message in the thread. Scans for contact info, notifies the receiver.
exports.sendMessage = asyncHandler(async (req, res) => {
  const order = await assertParticipant(req.params.orderId, req.user);
  const userId = req.user.id;
  const { content, receiver } = req.body;

  if (!content || !String(content).trim()) {
    throw ApiError.badRequest('Message content is required');
  }
  if (String(content).trim().length > 2000) {
    throw ApiError.badRequest('Message cannot exceed 2000 characters');
  }

  // Resolve the recipient.
  let receiverId;
  if (req.user.role === 'customer') {
    if (!receiver) throw ApiError.badRequest('Receiver is required');
    const vo = await VendorOrder.findOne({ order: order._id, vendor: receiver });
    if (!vo) throw ApiError.badRequest('That vendor is not part of this order');
    receiverId = receiver;
  } else {
    // vendor → the order's customer
    receiverId = order.customer;
  }

  if (receiverId.toString() === userId) {
    throw ApiError.badRequest('You cannot message yourself');
  }

  const trimmed = String(content).trim();
  const { flagged, sanitized } = sanitizeMessage(trimmed);

  const message = await Message.create({
    order: order._id,
    sender: userId,
    receiver: receiverId,
    content: trimmed,
    sanitizedContent: flagged ? sanitized : null,
    flaggedForContact: flagged,
    messageType: 'text',
  });

  notifyUser({
    user: receiverId,
    type: 'message',
    title: 'New message',
    body: `${req.user.name}: ${flagged ? sanitized : trimmed}`.slice(0, 500),
    data: { order: order._id, orderNumber: order.orderNumber, message: message._id },
  });

  return ApiResponse.created(message, 'Message sent').send(res);
});

// ─── GET /api/chat/unread-count ────────────────────────────────────
exports.getUnreadCount = asyncHandler(async (req, res) => {
  const count = await Message.countDocuments({
    receiver: req.user.id,
    isRead: false,
  });
  return ApiResponse.success({ count }).send(res);
});

// ─── POST /api/chat/conversations ──────────────────────────────────
// Find-or-create the direct (pre-order) conversation between the caller
// (customer) and an approved vendor. Same pair → same conversation.
exports.startConversation = asyncHandler(async (req, res) => {
  const { vendorId } = req.body;
  if (!vendorId) throw ApiError.badRequest('Vendor is required');
  if (String(vendorId) === req.user.id) {
    throw ApiError.badRequest('You cannot message yourself');
  }

  // Must be an approved vendor (so customers can't message random accounts).
  const profile = await VendorProfile.findOne({
    user: vendorId,
    approvalStatus: 'approved',
  });
  if (!profile) throw ApiError.notFound('Vendor not found');

  const [a, b] = pairKey(req.user.id, vendorId);
  let conversation = await Conversation.findOne({ userA: a, userB: b });
  if (!conversation) {
    try {
      conversation = await Conversation.create({
        userA: a,
        userB: b,
        initiator: req.user.id,
      });
    } catch (err) {
      // Lost a race — someone created it between the findOne and create.
      if (err.code === 11000) {
        conversation = await Conversation.findOne({ userA: a, userB: b });
      } else {
        throw err;
      }
    }
  }

  const other = await User.findById(vendorId).select('name role');
  return ApiResponse.success({
    conversationId: conversation._id,
    counterparty: { id: vendorId, name: other ? other.name : 'Vendor' },
  }).send(res);
});

// ─── GET /api/chat/conversations/:conversationId/messages ──────────
// Full thread for a direct conversation. Marks the viewer's incoming as read.
exports.getConversationMessages = asyncHandler(async (req, res) => {
  const conversation = await assertConversationParticipant(
    req.params.conversationId,
    req.user
  );
  const userId = req.user.id;

  await Message.updateMany(
    { conversation: conversation._id, receiver: userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  const messages = await Message.find({ conversation: conversation._id })
    .populate('sender', 'name role')
    .populate('receiver', 'name role')
    .sort({ createdAt: 1 });

  const visible = messages.map((m) => {
    const viewerSent = m.sender._id.toString() === userId;
    const showRaw = viewerSent || req.user.role === 'admin';
    return {
      _id: m._id,
      content:
        m.flaggedForContact && !showRaw
          ? m.sanitizedContent || '[contact filtered]'
          : m.content,
      isFlagged: m.flaggedForContact,
      sender: { id: m.sender._id, name: m.sender.name, role: m.sender.role },
      receiver: { id: m.receiver._id, name: m.receiver.name },
      createdAt: m.createdAt,
    };
  });

  const otherId =
    conversation.userA.toString() === userId
      ? conversation.userB
      : conversation.userA;
  const other = await User.findById(otherId).select('name role');

  return ApiResponse.success({
    conversationId: conversation._id,
    counterparty: { id: otherId, name: other ? other.name : 'User' },
    messages: visible,
  }).send(res);
});

// ─── POST /api/chat/conversations/:conversationId/messages ─────────
// Send a message in a direct conversation. Recipient is always the other
// participant. Contact-scan + notify like the order thread.
exports.sendConversationMessage = asyncHandler(async (req, res) => {
  const conversation = await assertConversationParticipant(
    req.params.conversationId,
    req.user
  );
  const userId = req.user.id;
  const { content } = req.body;

  if (!content || !String(content).trim()) {
    throw ApiError.badRequest('Message content is required');
  }
  if (String(content).trim().length > 2000) {
    throw ApiError.badRequest('Message cannot exceed 2000 characters');
  }

  const receiverId =
    conversation.userA.toString() === userId
      ? conversation.userB
      : conversation.userA;
  if (String(receiverId) === userId) {
    throw ApiError.badRequest('You cannot message yourself');
  }

  const trimmed = String(content).trim();
  const { flagged, sanitized } = sanitizeMessage(trimmed);

  const message = await Message.create({
    conversation: conversation._id,
    sender: userId,
    receiver: receiverId,
    content: trimmed,
    sanitizedContent: flagged ? sanitized : null,
    flaggedForContact: flagged,
    messageType: 'text',
  });

  await Conversation.updateOne(
    { _id: conversation._id },
    { $set: { lastMessageAt: new Date() } }
  );

  notifyUser({
    user: receiverId,
    type: 'message',
    title: 'New message',
    body: `${req.user.name}: ${flagged ? sanitized : trimmed}`.slice(0, 500),
    data: { conversation: conversation._id, message: message._id },
  });

  return ApiResponse.created(message, 'Message sent').send(res);
});
