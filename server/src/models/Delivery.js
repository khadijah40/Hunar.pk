const mongoose = require('mongoose');

const deliverySchema = new mongoose.Schema(
  {
    vendorOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VendorOrder',
      required: true,
      unique: true,
    },
    rider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    pickupLocation: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      coordinates: {
        type: [Number],
        default: [],
      },
    },
    deliveryLocation: {
      address: { type: String, required: true },
      city: { type: String, required: true },
      coordinates: {
        type: [Number],
        default: [],
      },
    },
    status: {
      type: String,
      enum: ['pending', 'assigned', 'picked_up', 'in_transit', 'delivered'],
      default: 'pending',
    },
    pickedUpAt: {
      type: Date,
      default: null,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    distance: {
      type: Number,
      default: 0,
    },
    deliveryFee: {
      type: Number,
      default: 0,
    },
    riderEarnings: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

deliverySchema.index({ rider: 1, status: 1 });
deliverySchema.index({ status: 1 });

const Delivery = mongoose.model('Delivery', deliverySchema);
module.exports = Delivery;
