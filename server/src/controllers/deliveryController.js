const Delivery = require('../models/Delivery');
const VendorOrder = require('../models/VendorOrder');
const Order = require('../models/Order');
const RiderProfile = require('../models/RiderProfile');
const VendorProfile = require('../models/VendorProfile');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const {
  VENDOR_ORDER_STATUS,
  ORDER_STATUS,
} = require('../config/constants');
const { notifyUser } = require('../services/notificationService');
const { markPaid } = require('./paymentController');

const DELIVERY_STATUS = {
  PENDING: 'pending',
  ASSIGNED: 'assigned',
  PICKED_UP: 'picked_up',
  IN_TRANSIT: 'in_transit',
  DELIVERED: 'delivered',
};

// Populates the vendor-order → parent order → customer, so a delivery card
// can show item summaries, pickup/drop-off addresses, and who to contact.
const POPULATE = {
  path: 'vendorOrder',
  populate: {
    path: 'order',
    populate: { path: 'customer', select: 'name email phone' },
  },
};

// ─── GET /api/rider/deliveries?available=1 ───────────────────────────
// The claim pool — every ready vendor-order that no rider has picked up yet.
exports.getAvailableDeliveries = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const filter = { status: DELIVERY_STATUS.PENDING, rider: null };
  const total = await Delivery.countDocuments(filter);

  const deliveries = await Delivery.find(filter)
    .populate(POPULATE)
    .sort({ createdAt: 1 }) // oldest ready order first
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  return ApiResponse.success({
    deliveries,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── GET /api/rider/deliveries ───────────────────────────────────────
// Deliveries assigned to this rider (past + active).
exports.getMyDeliveries = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20 } = req.query;

  const filter = { rider: req.user.id };
  const total = await Delivery.countDocuments(filter);

  const deliveries = await Delivery.find(filter)
    .populate(POPULATE)
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  return ApiResponse.success({
    deliveries,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── GET /api/rider/deliveries/:id ───────────────────────────────────
exports.getDelivery = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id).populate(POPULATE);

  if (!delivery) {
    throw ApiError.notFound('Delivery not found');
  }

  // A rider may view a delivery they're assigned to, or one still available
  // in the pool (before claiming it).
  const isMine = delivery.rider?.toString() === req.user.id;
  const isAvailable = delivery.status === DELIVERY_STATUS.PENDING && !delivery.rider;
  if (!isMine && !isAvailable) {
    throw ApiError.forbidden('You can only view your own deliveries');
  }

  return ApiResponse.success(delivery).send(res);
});

// ─── Helpers ─────────────────────────────────────────────────────────
const getOwned = async (id, riderId) => {
  const delivery = await Delivery.findById(id);
  if (!delivery) throw ApiError.notFound('Delivery not found');
  if (delivery.rider?.toString() !== riderId) {
    throw ApiError.forbidden('You can only update your own deliveries');
  }
  return delivery;
};

// Sync the linked vendor-order status and push a status-history entry.
const syncVendorOrder = async (deliveryId, status, actorId) => {
  const vo = await VendorOrder.findById(deliveryId);
  if (!vo) return;
  vo.status = status;
  vo.statusHistory.push({ status, updatedBy: actorId });
  await vo.save();
  return vo;
};

const notifyCustomer = async (orderId, title, body) => {
  const order = await Order.findById(orderId).select('customer');
  if (order) {
    await notifyUser({
      user: order.customer,
      type: 'delivery',
      title,
      body,
      data: { orderId: order._id.toString() },
    });
  }
};

// ─── POST /api/rider/deliveries/:id/claim ────────────────────────────
// pending → assigned. The rider takes ownership of the ready order.
exports.claimDelivery = asyncHandler(async (req, res) => {
  const delivery = await Delivery.findById(req.params.id);

  if (!delivery) {
    throw ApiError.notFound('Delivery not found');
  }
  if (delivery.status !== DELIVERY_STATUS.PENDING) {
    throw ApiError.badRequest('This delivery has already been claimed');
  }

  // The linked vendor-order must actually be ready for pickup.
  const vo = await VendorOrder.findById(delivery.vendorOrder);
  if (!vo || vo.status !== VENDOR_ORDER_STATUS.READY_FOR_PICKUP) {
    throw ApiError.badRequest('This order is not ready for pickup');
  }

  delivery.rider = req.user.id;
  delivery.status = DELIVERY_STATUS.ASSIGNED;
  await delivery.save();

  vo.rider = req.user.id;
  vo.status = VENDOR_ORDER_STATUS.ASSIGNED;
  vo.statusHistory.push({ status: VENDOR_ORDER_STATUS.ASSIGNED, updatedBy: req.user.id });
  await vo.save();

  await notifyUser({
    user: vo.vendor,
    type: 'delivery',
    title: 'Rider assigned',
    body: 'A rider has claimed your ready order and is on the way to pick it up.',
    data: { deliveryId: delivery._id.toString() },
  });

  return ApiResponse.success(delivery, 'Delivery claimed').send(res);
});

// ─── POST /api/rider/deliveries/:id/picked-up ────────────────────────
// assigned → picked_up. The order leaves the vendor's hands.
exports.markPickedUp = asyncHandler(async (req, res) => {
  const delivery = await getOwned(req.params.id, req.user.id);

  if (delivery.status !== DELIVERY_STATUS.ASSIGNED) {
    throw ApiError.badRequest(
      `Status is "${delivery.status}" — mark it picked up only after claiming it`
    );
  }

  delivery.status = DELIVERY_STATUS.PICKED_UP;
  delivery.pickedUpAt = new Date();
  await delivery.save();

  const vo = await syncVendorOrder(
    delivery.vendorOrder,
    VENDOR_ORDER_STATUS.OUT_FOR_DELIVERY,
    req.user.id
  );

  if (vo) {
    await notifyUser({
      user: vo.vendor,
      type: 'delivery',
      title: 'Order picked up',
      body: 'A rider picked up your order and is now delivering it.',
      data: { deliveryId: delivery._id.toString() },
    });
  }

  return ApiResponse.success(delivery, 'Delivery picked up').send(res);
});

// ─── POST /api/rider/deliveries/:id/delivered ────────────────────────
// picked_up|in_transit → delivered. Finalizes payment, order, and stats.
exports.markDelivered = asyncHandler(async (req, res) => {
  const delivery = await getOwned(req.params.id, req.user.id);

  if (![DELIVERY_STATUS.PICKED_UP, DELIVERY_STATUS.IN_TRANSIT].includes(delivery.status)) {
    throw ApiError.badRequest(
      `Status is "${delivery.status}" — mark it delivered only after picking it up`
    );
  }

  delivery.status = DELIVERY_STATUS.DELIVERED;
  delivery.deliveredAt = new Date();
  await delivery.save();

  // Vendor order → delivered
  const vo = await syncVendorOrder(
    delivery.vendorOrder,
    VENDOR_ORDER_STATUS.DELIVERED,
    req.user.id
  );
  if (vo) {
    vo.deliveredAt = new Date();
    await vo.save();
  }

  // Parent order → delivered (vo.order is the parent Order id — delivery.vendorOrder
  // is the VendorOrder id, not the Order id)
  const order = vo ? await Order.findById(vo.order) : null;
  if (order) {
    order.status = ORDER_STATUS.DELIVERED;
    order.statusHistory.push({ status: ORDER_STATUS.DELIVERED, updatedBy: req.user.id });
    await order.save();
  }

  // COD → paid (the Payment record is keyed by the parent Order id)
  await markPaid(vo?.order);
  const rider = await RiderProfile.findOne({ user: req.user.id });
  if (rider) {
    rider.totalDeliveries += 1;
    rider.earnings = (rider.earnings || 0) + delivery.riderEarnings;
    await rider.save();
  }

  // Vendor stats
  if (vo) {
    const vendor = await VendorProfile.findOne({ user: vo.vendor });
    if (vendor) {
      vendor.totalOrders += 1;
      await vendor.save();
    }
  }

  await notifyCustomer(
    vo?.order,
    'Order delivered',
    'Your order has been delivered. Thank you for shopping on Hunar.pk!'
  );

  return ApiResponse.success(delivery, 'Delivery completed').send(res);
});
