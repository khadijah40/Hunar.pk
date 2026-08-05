const Order = require('../models/Order');
const VendorOrder = require('../models/VendorOrder');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Payment = require('../models/Payment');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../middleware/asyncHandler');
const { ORDER_STATUS, VENDOR_ORDER_STATUS, PAYMENT_METHODS, PAYMENT_STATUS } = require('../config/constants');

// ─── POST /api/orders ──────────────────────────────────────────
exports.createOrder = asyncHandler(async (req, res) => {
  const { deliveryAddress, paymentMethod, notes } = req.body;

  if (!deliveryAddress || !paymentMethod) {
    throw ApiError.badRequest('Delivery address and payment method are required');
  }

  if (!Object.values(PAYMENT_METHODS).includes(paymentMethod)) {
    throw ApiError.badRequest('Invalid payment method');
  }

  // Get user's cart
  const cart = await Cart.findOne({ customer: req.user.id }).populate(
    'items.product',
    'name price stock isAvailable isActive vendor images'
  );

  if (!cart || cart.items.length === 0) {
    throw ApiError.badRequest('Cart is empty');
  }

  // Validate all items are available and in stock
  for (const item of cart.items) {
    const product = item.product;
    if (!product.isAvailable || !product.isActive) {
      throw ApiError.badRequest(`"${product.name}" is no longer available`);
    }
    if (product.stock !== -1 && item.quantity > product.stock) {
      throw ApiError.badRequest(
        `"${product.name}" only has ${product.stock} units available`
      );
    }
  }

  // Group items by vendor
  const vendorGroups = {};
  let itemsTotal = 0;

  for (const item of cart.items) {
    const vendorId = item.vendor.toString();
    if (!vendorGroups[vendorId]) {
      vendorGroups[vendorId] = {
        vendor: vendorId,
        vendorName: item.vendorName || 'Vendor',
        items: [],
        vendorTotal: 0,
      };
    }
    const lineTotal = item.price * item.quantity;
    vendorGroups[vendorId].items.push({
      product: item.product._id,
      name: item.productName,
      price: item.price,
      quantity: item.quantity,
      image: item.image || item.product.images?.[0] || null,
    });
    vendorGroups[vendorId].vendorTotal += lineTotal;
    itemsTotal += lineTotal;
  }

  const deliveryFee = itemsTotal >= 1000 ? 0 : 99;
  const grandTotal = itemsTotal + deliveryFee;

  // Create the top-level Order
  const order = new Order({
    customer: req.user.id,
    status: ORDER_STATUS.PENDING,
    itemsTotal,
    deliveryFee,
    grandTotal,
    deliveryAddress,
    paymentMethod,
    notes: notes || '',
    statusHistory: [{ status: ORDER_STATUS.PENDING, updatedBy: req.user.id }],
  });

  await order.save();

  // Create VendorOrders for each vendor group
  const vendorOrderIds = [];
  for (const group of Object.values(vendorGroups)) {
    const vendorOrder = new VendorOrder({
      order: order._id,
      vendor: group.vendor,
      items: group.items,
      vendorTotal: group.vendorTotal,
      deliveryFee: 0, // delivery fee handled at order level
      commission: Math.round(group.vendorTotal * 0.05), // 5% platform commission
      vendorEarnings: Math.round(group.vendorTotal * 0.95),
      status: VENDOR_ORDER_STATUS.PENDING,
      statusHistory: [{ status: VENDOR_ORDER_STATUS.PENDING, updatedBy: req.user.id }],
    });
    await vendorOrder.save();
    vendorOrderIds.push(vendorOrder._id);
  }

  // Link vendor orders to the main order
  order.vendorOrders = vendorOrderIds;
  await order.save();

  // Update product stock
  for (const item of cart.items) {
    const product = item.product;
    if (product.stock !== -1) {
      await Product.findByIdAndUpdate(product._id, {
        $inc: { stock: -item.quantity, orderCount: item.quantity },
      });
    } else {
      await Product.findByIdAndUpdate(product._id, {
        $inc: { orderCount: item.quantity },
      });
    }
  }

  // Create payment record — COD only, marked "paid" when delivered.
  const payment = new Payment({
    order: order._id,
    customer: req.user.id,
    amount: grandTotal,
    method: paymentMethod,
    status: PAYMENT_STATUS.PENDING,
  });
  await payment.save();

  order.payment = payment._id;
  await order.save();

  // Clear the cart
  cart.items = [];
  await cart.save();

  const populatedOrder = await Order.findById(order._id)
    .populate('vendorOrders')
    .populate('payment');

  return ApiResponse.created(populatedOrder, 'Order placed successfully').send(res);
});

// ─── GET /api/orders ────────────────────────────────────────────
exports.getOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Order.countDocuments({ customer: req.user.id });

  const orders = await Order.find({ customer: req.user.id })
    .populate({
      path: 'vendorOrders',
      populate: { path: 'rider', select: 'name' },
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  return ApiResponse.success({
    orders,
    pagination: {
      page: Number(page),
      limit: Number(limit),
      total,
      pages: Math.ceil(total / Number(limit)),
    },
  }).send(res);
});

// ─── GET /api/orders/:id ────────────────────────────────────────
exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    customer: req.user.id,
  })
    .populate({
      path: 'vendorOrders',
      populate: [
        { path: 'vendor', select: 'name' },
        { path: 'rider', select: 'name' },
      ],
    })
    .populate('payment');

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  return ApiResponse.success(order).send(res);
});

// ─── PUT /api/orders/:id/cancel ────────────────────────────────
exports.cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findOne({
    _id: req.params.id,
    customer: req.user.id,
  });

  if (!order) {
    throw ApiError.notFound('Order not found');
  }

  if (order.status !== ORDER_STATUS.PENDING) {
    throw ApiError.badRequest('Order can only be cancelled while pending');
  }

  // The parent order stays PENDING until delivery, so "pending" alone isn't
  // enough — if any seller has already accepted (or moved beyond), the order
  // is in motion and the customer can no longer cancel it unilaterally.
  const vendorOrders = await VendorOrder.find({ order: order._id });
  const IN_PROGRESS = [
    VENDOR_ORDER_STATUS.ACCEPTED,
    VENDOR_ORDER_STATUS.PREPARING,
    VENDOR_ORDER_STATUS.READY_FOR_PICKUP,
    VENDOR_ORDER_STATUS.ASSIGNED,
    VENDOR_ORDER_STATUS.OUT_FOR_DELIVERY,
    VENDOR_ORDER_STATUS.DELIVERED,
  ];
  const active = vendorOrders.find((vo) => IN_PROGRESS.includes(vo.status));
  if (active) {
    throw ApiError.badRequest(
      'This order is already being processed by the seller and can no longer be cancelled. Contact the seller instead.'
    );
  }

  // Update main order
  order.status = ORDER_STATUS.CANCELLED;
  order.statusHistory.push({
    status: ORDER_STATUS.CANCELLED,
    updatedBy: req.user.id,
  });
  await order.save();

  // Cancel only the vendor orders that are still cancellable (rejected ones
  // are already terminal).
  await VendorOrder.updateMany(
    { order: order._id, status: VENDOR_ORDER_STATUS.PENDING },
    {
      $set: { status: VENDOR_ORDER_STATUS.CANCELLED },
      $push: { statusHistory: { status: VENDOR_ORDER_STATUS.CANCELLED, updatedBy: req.user.id } },
    }
  );

  // Release the stock reservation for the orders we actually cancelled.
  // (Accepted/active orders never reach here — the guard above blocked them.)
  for (const vo of vendorOrders) {
    if (vo.status !== VENDOR_ORDER_STATUS.PENDING) continue;
    for (const item of vo.items) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: item.quantity, orderCount: -item.quantity },
      });
    }
  }

  return ApiResponse.success(order, 'Order cancelled successfully').send(res);
});
