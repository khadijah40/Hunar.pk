const mongoose = require('mongoose');
const { PAYMENT_METHODS, ORDER_STATUS } = require('../config/constants');

const orderSchema = new mongoose.Schema(
  {
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    // NOTE: not `required` — Mongoose validates before the pre-save hook
    // below runs, so a `required` here would reject every new order.
    orderNumber: {
      type: String,
      unique: true,
    },
    status: {
      type: String,
      enum: {
        values: Object.values(ORDER_STATUS),
        message: 'Invalid order status: {VALUE}',
      },
      default: ORDER_STATUS.PENDING,
    },
    vendorOrders: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'VendorOrder',
      },
    ],
    itemsTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryAddress: {
      fullName: { type: String, required: true, trim: true, maxlength: 200 },
      phone: { type: String, required: true, trim: true, maxlength: 20 },
      street: { type: String, required: true, trim: true, maxlength: 300 },
      city: { type: String, required: true, trim: true, maxlength: 100 },
      province: { type: String, default: '', trim: true, maxlength: 100 },
      postalCode: { type: String, default: '', trim: true, maxlength: 20 },
      instructions: { type: String, default: '', trim: true, maxlength: 500 },
    },
    paymentMethod: {
      type: String,
      enum: {
        values: Object.values(PAYMENT_METHODS),
        message: 'Invalid payment method: {VALUE}',
      },
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Payment',
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    statusHistory: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      },
    ],
  },
  {
    timestamps: true,
  }
);

// Indexes
orderSchema.index({ customer: 1, createdAt: -1 });
orderSchema.index({ status: 1 });

// Auto-generate order number
orderSchema.pre('save', async function (next) {
  if (this.isNew) {
    const date = new Date();
    const prefix = `HB${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}`;
    const count = await mongoose.model('Order').countDocuments({
      orderNumber: new RegExp(`^${prefix}`),
    });
    this.orderNumber = `${prefix}${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;
