const VendorOrder = require('../models/VendorOrder');
const Order = require('../models/Order');
const Delivery = require('../models/Delivery');
const VendorProfile = require('../models/VendorProfile');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const { VENDOR_ORDER_STATUS } = require('../config/constants');
const { notifyUser } = require('../services/notificationService');

// Base population reused by list & detail — gives the vendor the customer's
// contact + delivery address from the parent order.
const POPULATE = {
  path: 'order',
  populate: {
    path: 'customer',
    select: 'name email phone',
  },
};

// ─── GET /api/vendor/orders ─────────────────────────────────────────
// A vendor sees only their own vendor-orders (optionally filtered by status).
exports.getVendorOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;

  const filter = { vendor: req.user.id };
  if (status && VENDOR_ORDER_STATUS[status.toUpperCase()]) {
    filter.status = status;
  }

  const skip = (Number(page) - 1) * Number(limit);
  const total = await VendorOrder.countDocuments(filter);

  const vendorOrders = await VendorOrder.find(filter)
    .populate(POPULATE)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  return ApiResponse.success({
    vendorOrders,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── GET /api/vendor/orders/:id ──────────────────────────────────────
exports.getVendorOrderById = asyncHandler(async (req, res) => {
  const vendorOrder = await VendorOrder.findOne({
    _id: req.params.id,
    vendor: req.user.id,
  }).populate(POPULATE);

  if (!vendorOrder) {
    throw ApiError.notFound('Vendor order not found');
  }

  return ApiResponse.success(vendorOrder).send(res);
});

// ─── Helpers ─────────────────────────────────────────────────────────
const getOwned = async (id, vendorId) => {
  const vo = await VendorOrder.findOne({ _id: id, vendor: vendorId });
  if (!vo) throw ApiError.notFound('Vendor order not found');
  return vo;
};

// Move a vendor-order to `next` only if its current status allows it.
const transition = (vo, allowedFrom, next, updatedBy) => {
  if (vo.status !== allowedFrom) {
    throw ApiError.badRequest(
      `Status is "${vo.status}" — cannot move to "${next}" from here`
    );
  }
  vo.status = next;
  vo.statusHistory.push({ status: next, updatedBy });
  return vo;
};

// Create an in-app notification for the customer who placed the order.
const notifyCustomer = async (vendorOrder, title, body) => {
  const order = await Order.findById(vendorOrder.order).select('customer');
  if (order) {
    await notifyUser({
      user: order.customer,
      type: 'order_update',
      title,
      body,
      data: { orderId: order._id.toString(), vendorOrderId: vendorOrder._id.toString() },
    });
  }
};

// ─── POST /api/vendor/orders/:id/accept ─────────────────────────────
// pending → accepted
exports.acceptOrder = asyncHandler(async (req, res) => {
  const vo = await getOwned(req.params.id, req.user.id);
  transition(vo, VENDOR_ORDER_STATUS.PENDING, VENDOR_ORDER_STATUS.ACCEPTED, req.user.id);
  await vo.save();

  await notifyCustomer(
    vo,
    'Order accepted',
    'A seller accepted your order and is preparing it.'
  );

  return ApiResponse.success(vo, 'Order accepted').send(res);
});

// ─── POST /api/vendor/orders/:id/reject ─────────────────────────────
// pending → rejected, with an optional reason
exports.rejectOrder = asyncHandler(async (req, res) => {
  const vo = await getOwned(req.params.id, req.user.id);
  transition(vo, VENDOR_ORDER_STATUS.PENDING, VENDOR_ORDER_STATUS.REJECTED, req.user.id);

  const reason = (req.body?.reason || '').trim();
  if (reason.length > 300) {
    throw ApiError.badRequest('Rejection reason cannot exceed 300 characters');
  }
  vo.rejectionReason = reason;
  await vo.save();

  // Stock was reserved at order placement — release it so the rejected units
  // go back on the shelf.
  for (const item of vo.items) {
    await Product.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity, orderCount: -item.quantity },
    });
  }

  await notifyCustomer(
    vo,
    'Order rejected',
    reason ? `A seller could not fulfil your order: ${reason}` : 'A seller could not fulfil your order.'
  );

  return ApiResponse.success(vo, 'Order rejected').send(res);
});

// ─── POST /api/vendor/orders/:id/preparing ──────────────────────────
// accepted → preparing
exports.markPreparing = asyncHandler(async (req, res) => {
  const vo = await getOwned(req.params.id, req.user.id);
  transition(vo, VENDOR_ORDER_STATUS.ACCEPTED, VENDOR_ORDER_STATUS.PREPARING, req.user.id);
  await vo.save();

  return ApiResponse.success(vo, 'Order marked as preparing').send(res);
});

// ─── POST /api/vendor/orders/:id/ready ──────────────────────────────
// preparing → ready_for_pickup (a Delivery is created so riders can claim it)
exports.markReady = asyncHandler(async (req, res) => {
  const vo = await getOwned(req.params.id, req.user.id);
  transition(vo, VENDOR_ORDER_STATUS.PREPARING, VENDOR_ORDER_STATUS.READY_FOR_PICKUP, req.user.id);

  if (req.body?.estimatedReadyTime) {
    vo.estimatedReadyTime = new Date(req.body.estimatedReadyTime);
  }
  await vo.save();

  // Auto-create the Delivery so this ready order enters the rider pool.
  await createDeliveryFor(vo);

  await notifyCustomer(
    vo,
    'Order ready',
    'Your order is ready for pick-up by the delivery rider.'
  );

  return ApiResponse.success(vo, 'Order marked ready').send(res);
});

// Create a Delivery for a vendor-order that just became ready_for_pickup, so
// it lands in the rider's claimable pool. Idempotent — each vendor-order gets
// at most one Delivery (unique index). Failures are logged, never fatal.
const createDeliveryFor = async (vo) => {
  try {
    const existing = await Delivery.findOne({ vendorOrder: vo._id });
    if (existing) return;

    const [order, vendorProfile] = await Promise.all([
      Order.findById(vo.order),
      VendorProfile.findOne({ user: vo.vendor }),
    ]);

    await Delivery.create({
      vendorOrder: vo._id,
      pickupLocation: {
        address: vendorProfile?.businessName || 'Vendor pickup',
        city: vendorProfile?.city || 'Lahore',
      },
      deliveryLocation: {
        address: order?.deliveryAddress?.street || 'Customer address',
        city: order?.deliveryAddress?.city || 'Lahore',
      },
      deliveryFee: order?.deliveryFee || 0,
      riderEarnings: order?.deliveryFee || 0,
    });
  } catch (err) {
    console.error('[delivery] createDeliveryFor failed:', err.message);
  }
};