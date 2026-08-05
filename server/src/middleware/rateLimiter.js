const rateLimit = require('express-rate-limit');

// Automated test runs make hundreds of requests in seconds — far past the
// per-window limits — so tests boot the app with NODE_ENV=test and these
// become no-ops. Production/development are unaffected.
const isTest = process.env.NODE_ENV === 'test';
const noop = (_req, _res, next) => next();

const generalLimiter = isTest ? noop : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Too many requests, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = isTest ? noop : rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: 'Too many attempts, please try again later',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

module.exports = { generalLimiter, authLimiter };
