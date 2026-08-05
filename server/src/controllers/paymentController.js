const Payment = require('../models/Payment');
const { PAYMENT_STATUS } = require('../config/constants');

// COD only — there is no payment gateway in this FYP build. Money is
// collected on delivery, so an order's payment flips to "paid" only when
// the order is actually delivered. Nothing here touches the network.
const markPaid = async (orderId) => {
  const payment = await Payment.findOne({ order: orderId });
  if (!payment) return null;

  payment.status = PAYMENT_STATUS.PAID;
  payment.paidAt = new Date();
  await payment.save();
  return payment;
};

module.exports = { markPaid };
