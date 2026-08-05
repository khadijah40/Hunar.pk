const VendorProfile = require('../models/VendorProfile');
const RiderProfile = require('../models/RiderProfile');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Message = require('../models/Message');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const { notifyUser } = require('../services/notificationService');

// ─── Helper: count documents per approval status ─────────────────────
const statusCounts = async (Model, statuses) => {
  const counts = { total: 0 };
  for (const s of statuses) {
    counts[s] = await Model.countDocuments({ approvalStatus: s });
    counts.total += counts[s];
  }
  return counts;
};

// ─── GET /api/admin/vendors ────────────────────────────────────────
// List vendor applications. Defaults to pending; supports ?status=all|pending|approved|rejected|suspended
exports.listVendorApplications = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 12 } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.approvalStatus = status;
  }

  const skip = (Number(page) - 1) * Number(limit);
  const total = await VendorProfile.countDocuments(filter);

  const vendors = await VendorProfile.find(filter)
    .populate('user', 'name email createdAt isBlocked')
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(Number(limit));

  // Counts per status for dashboard quick-filters
  const counts = await statusCounts(VendorProfile, ['pending', 'approved', 'rejected', 'suspended']);

  return ApiResponse.success({
    vendors,
    counts,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── PUT /api/admin/vendors/:id/approve ────────────────────────────
exports.approveVendor = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findById(req.params.id);

  if (!profile) {
    throw ApiError.notFound('Vendor application not found');
  }

  if (profile.approvalStatus === 'suspended') {
    throw ApiError.badRequest('Suspended vendors must be un-suspended, not approved.');
  }

  profile.approvalStatus = 'approved';
  profile.approvalDate = new Date();
  profile.reviewedBy = req.user.id;
  await profile.save();

  await notifyUser({
    user: profile.user,
    type: 'approval',
    title: 'Vendor account approved',
    body: `Congratulations! Your business "${profile.businessName}" is approved. You can now add products and manage orders.`,
    data: { vendorId: profile._id },
  });

  return ApiResponse.success(profile, 'Vendor approved').send(res);
});

// ─── PUT /api/admin/vendors/:id/reject ─────────────────────────────
exports.rejectVendor = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  if (!reason || !reason.trim()) {
    throw ApiError.badRequest('A rejection reason is required');
  }

  const profile = await VendorProfile.findById(req.params.id);
  if (!profile) {
    throw ApiError.notFound('Vendor application not found');
  }

  if (profile.approvalStatus === 'suspended') {
    throw ApiError.badRequest('Suspended vendors need to be un-suspended first.');
  }

  profile.approvalStatus = 'rejected';
  profile.approvalDate = null;
  profile.rejectionReason = reason.trim();
  profile.reviewedBy = req.user.id;
  await profile.save();

  await notifyUser({
    user: profile.user,
    type: 'rejection',
    title: 'Vendor application rejected',
    body: `Your application for "${profile.businessName}" was not approved: ${reason}`,
    data: { vendorId: profile._id, reason },
  });

  return ApiResponse.success(profile, 'Vendor application rejected').send(res);
});

// ─── PUT /api/admin/vendors/:id/suspend ────────────────────────────
exports.suspendVendor = asyncHandler(async (req, res) => {
  const profile = await VendorProfile.findById(req.params.id);
  if (!profile) {
    throw ApiError.notFound('Vendor application not found');
  }

  profile.approvalStatus = 'suspended';
  profile.approvalDate = null;
  profile.reviewedBy = req.user.id;
  await profile.save();

  await notifyUser({
    user: profile.user,
    type: 'suspension',
    title: 'Vendor account suspended',
    body: `Your business "${profile.businessName}" has been suspended. Contact support for details.`,
    data: { vendorId: profile._id },
  });

  return ApiResponse.success(profile, 'Vendor suspended').send(res);
});

// ────────────────────────────────────────────────────────────────────
// Rider application management (mirrors vendor flow)
// ────────────────────────────────────────────────────────────────────

// ─── GET /api/admin/riders ──────────────────────────────────────────
// List rider applications. Defaults to pending; supports ?status=all|pending|approved|rejected|suspended
exports.listRiderApplications = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 12 } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.approvalStatus = status;
  }

  const skip = (Number(page) - 1) * Number(limit);
  const total = await RiderProfile.countDocuments(filter);

  const riders = await RiderProfile.find(filter)
    .populate('user', 'name email createdAt isBlocked')
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(Number(limit));

  // Counts per status for dashboard quick-filters
  const counts = await statusCounts(RiderProfile, ['pending', 'approved', 'rejected', 'suspended']);

  return ApiResponse.success({
    riders,
    counts,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── PUT /api/admin/riders/:id/approve ──────────────────────────────
exports.approveRider = asyncHandler(async (req, res) => {
  const profile = await RiderProfile.findById(req.params.id);

  if (!profile) {
    throw ApiError.notFound('Rider application not found');
  }

  if (profile.approvalStatus === 'suspended') {
    throw ApiError.badRequest('Suspended riders must be un-suspended, not approved.');
  }

  profile.approvalStatus = 'approved';
  profile.approvalDate = new Date();
  profile.reviewedBy = req.user.id;
  await profile.save();

  await notifyUser({
    user: profile.user,
    type: 'approval',
    title: 'Rider account approved',
    body: `Congratulations! Your rider account is approved. You can now accept deliveries and start earning.`,
    data: { riderId: profile._id },
  });

  return ApiResponse.success(profile, 'Rider approved').send(res);
});

// ─── PUT /api/admin/riders/:id/reject ───────────────────────────────
exports.rejectRider = asyncHandler(async (req, res) => {
  const { reason } = req.body;

  if (!reason || !reason.trim()) {
    throw ApiError.badRequest('A rejection reason is required');
  }

  const profile = await RiderProfile.findById(req.params.id);
  if (!profile) {
    throw ApiError.notFound('Rider application not found');
  }

  if (profile.approvalStatus === 'suspended') {
    throw ApiError.badRequest('Suspended riders need to be un-suspended first.');
  }

  profile.approvalStatus = 'rejected';
  profile.approvalDate = null;
  profile.rejectionReason = reason.trim();
  profile.reviewedBy = req.user.id;
  await profile.save();

  await notifyUser({
    user: profile.user,
    type: 'rejection',
    title: 'Rider application rejected',
    body: `Your rider application was not approved: ${reason}`,
    data: { riderId: profile._id, reason },
  });

  return ApiResponse.success(profile, 'Rider application rejected').send(res);
});

// ─── PUT /api/admin/riders/:id/suspend ──────────────────────────────
exports.suspendRider = asyncHandler(async (req, res) => {
  const profile = await RiderProfile.findById(req.params.id);
  if (!profile) {
    throw ApiError.notFound('Rider application not found');
  }

  profile.approvalStatus = 'suspended';
  profile.approvalDate = null;
  profile.reviewedBy = req.user.id;
  await profile.save();

  await notifyUser({
    user: profile.user,
    type: 'suspension',
    title: 'Rider account suspended',
    body: 'Your rider account has been suspended. Contact support for details.',
    data: { riderId: profile._id },
  });

  return ApiResponse.success(profile, 'Rider suspended').send(res);
});

// ────────────────────────────────────────────────────────────────────
// Business analytics for the admin overview page
// ────────────────────────────────────────────────────────────────────

// ─── GET /api/admin/analytics ───────────────────────────────────────
// Returns headline totals, an orders/revenue series for the last 30 days,
// the top vendors by order count, and the latest orders.
exports.getAnalytics = asyncHandler(async (_req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const APPROVAL_STATUSES = ['pending', 'approved', 'rejected', 'suspended'];
  const ORDER_STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled'];

  const [
    customers,
    vendors,
    riders,
    products,
    orders,
    revenue,
    ordersLast30Days,
    topVendors,
    recentOrders,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),

    statusCounts(VendorProfile, APPROVAL_STATUSES),

    statusCounts(RiderProfile, APPROVAL_STATUSES),

    Product.countDocuments(),

    // Total orders + count per status
    Order.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]).then((rows) => {
      const byStatus = {};
      let total = 0;
      for (const s of ORDER_STATUSES) byStatus[s] = 0;
      for (const r of rows) {
        byStatus[r._id] = r.count;
        total += r.count;
      }
      return { total, byStatus };
    }),

    // COD revenue — deliveries mark the Payment record paid
    Payment.aggregate([
      { $group: { _id: '$status', amount: { $sum: '$amount' } } },
    ]).then((rows) => {
      const out = { paid: 0, pending: 0 };
      for (const r of rows) {
        if (out[r._id] !== undefined) out[r._id] = r.amount;
      }
      return out;
    }),

    // Orders per day for the last 30 days (revenue excludes cancelled orders)
    Order.aggregate([
      { $match: { createdAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          revenue: {
            $sum: {
              $cond: [{ $ne: ['$status', 'cancelled'] }, '$grandTotal', 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]).then((rows) =>
      rows.map((r) => ({ date: r._id, count: r.count, revenue: r.revenue }))
    ),

    // Top 5 approved vendors by lifetime order count
    VendorProfile.find({ approvalStatus: 'approved' })
      .sort({ totalOrders: -1 })
      .limit(5)
      .select('businessName city rating ratingCount totalOrders'),

    // Latest 8 orders with the customer name for display
    Order.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('customer', 'name'),
  ]);

  return ApiResponse.success({
    totals: {
      customers,
      vendors,
      riders,
      products,
      orders: orders.total,
      ordersByStatus: orders.byStatus,
      revenueCollected: revenue.paid,
      revenuePending: revenue.pending,
    },
    ordersLast30Days,
    topVendors,
    recentOrders,
  }).send(res);
});

// ─── GET /api/admin/messages/flagged ───────────────────────────────
// Messages where the contact filter caught contact info. Only admins see the
// raw content, so they can judge whether to allow or remove it.
exports.getFlaggedMessages = asyncHandler(async (req, res) => {
  const messages = await Message.find({ flaggedForContact: true })
    .populate('sender', 'name email role')
    .populate('receiver', 'name email role')
    .populate('order', 'orderNumber status')
    .sort({ createdAt: -1 });

  return ApiResponse.success(messages).send(res);
});

// ─── POST /api/admin/messages/:id/resolve ──────────────────────────
// Clear the flag after review (raw content stays stored; the party never sees
// it again unless a fresh copy is posted).
exports.resolveFlaggedMessage = asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);
  if (!message) {
    throw ApiError.notFound('Message not found');
  }
  message.flaggedForContact = false;
  await message.save();

  return ApiResponse.success(message, 'Flag cleared').send(res);
});