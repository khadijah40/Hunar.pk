const mongoose = require('mongoose');
const { VENDOR_ORDER_STATUS } = require('../config/constants');

const vendorOrderSchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    items: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Product',
          required: true,
        },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true, min: 1 },
        image: { type: String, default: null },
      },
    ],
    vendorTotal: {
      type: Number,
      required: true,
      min: 0,
    },
    deliveryFee: {
      type: Number,
      default: 0,
      min: 0,
    },
    commission: {
      type: Number,
      default: 0,
      min: 0,
    },
    vendorEarnings: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: {
        values: Object.values(VENDOR_ORDER_STATUS),
        message: 'Invalid vendor order status: {VALUE}',
      },
      default: VENDOR_ORDER_STATUS.PENDING,
    },
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    statusHistory: [
      {
        status: String,
        timestamp: { type: Date, default: Date.now },
        updatedBy: { type: String },
      },
    ],
    vendorNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    estimatedReadyTime: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    rejectionReason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

vendorOrderSchema.index({ vendor: 1, status: 1 });
vendorOrderSchema.index({ order: 1 });
vendorOrderSchema.index({ rider: 1, status: 1 });

const VendorOrder = mongoose.model('VendorOrder', vendorOrderSchema);
module.exports = VendorOrder;
