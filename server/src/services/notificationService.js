const Notification = require('../models/Notification');

/**
 * Create a Notification for a user. Fire-and-forget: a failure to write a
 * notification must never fail the request that triggered it.
 */
const notifyUser = async ({ user, type, title, body, data = {} }) => {
  try {
    await Notification.create({ user, type, title, body, data });
  } catch (err) {
    console.error('[notifyUser] failed:', err.message);
  }
};

module.exports = { notifyUser };
