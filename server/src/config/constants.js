const ROLES = {
  CUSTOMER: 'customer',
  VENDOR: 'vendor',
  RIDER: 'rider',
  ADMIN: 'admin',
};

const ROLES_ARRAY = Object.values(ROLES);

const VENDOR_APPROVAL_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  SUSPENDED: 'suspended',
};

const VEHICLE_TYPES = ['bike', 'car', 'van'];

const PRODUCT_UNITS = ['piece', 'kg', 'g', 'dozen', 'packet', 'box', 'litre'];

const ORDER_STATUS = {
  PENDING: 'pending',
  CONFIRMED: 'confirmed',
  PROCESSING: 'processing',
  SHIPPED: 'shipped',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
};

const VENDOR_ORDER_STATUS = {
  PENDING: 'pending',
  ACCEPTED: 'accepted',
  PREPARING: 'preparing',
  READY_FOR_PICKUP: 'ready_for_pickup',
  ASSIGNED: 'assigned',
  OUT_FOR_DELIVERY: 'out_for_delivery',
  DELIVERED: 'delivered',
  CANCELLED: 'cancelled',
  REJECTED: 'rejected',
};

// COD only — FYP runs without any paid payment gateway.
const PAYMENT_METHODS = {
  COD: 'cod',
};

const PAYMENT_STATUS = {
  PENDING: 'pending',
  PAID: 'paid',
  FAILED: 'failed',
  REFUNDED: 'refunded',
};

module.exports = {
  ROLES,
  ROLES_ARRAY,
  VENDOR_APPROVAL_STATUS,
  VEHICLE_TYPES,
  PRODUCT_UNITS,
  ORDER_STATUS,
  VENDOR_ORDER_STATUS,
  PAYMENT_METHODS,
  PAYMENT_STATUS,
};
