const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { generalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

// ── Local uploads (free, no Cloudinary) ─────────────────────────────
// The multer middleware in middleware/upload.js writes files here. Ensure
// the folder exists at boot so express.static has something to serve.
// On Vercel the deployment bundle is read-only; /tmp is the only writable
// path (and is ephemeral — see middleware/upload.js).
const UPLOADS_DIR = process.env.VERCEL
  ? '/tmp/uploads'
  : path.join(__dirname, '../uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const app = express();

// Behind Vercel's proxy — required so express-rate-limit and secure cookies
// see the real client IP/protocol instead of rejecting X-Forwarded-For.
app.set('trust proxy', 1);

// ── Security headers ────────────────────────────────────────────────
app.use(
  helmet({
    // Allow images/fonts/media from self, data:, and https (uploads are local, served at /uploads)
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'https:'],
        mediaSrc: ["'self'", 'https:'],
        fontSrc: ["'self'", 'data:', 'https:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'self'"],
      },
    },
  })
);

// ── CORS ────────────────────────────────────────────────────────────
app.use(
  cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true,
  })
);

// ── Rate limiting ───────────────────────────────────────────────────
app.use('/api', generalLimiter);

// ── Body parsing ────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// ── Static files: serve local uploads (product images, videos, docs) ──
// nosniff ensures the browser never guesses a content-type from the bytes —
// even if a malicious file somehow slips through, it can never be rendered as
// HTML/script from the API origin. (Extensions are already server-controlled.)
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
  },
  express.static(UPLOADS_DIR)
);

// ── Logging ─────────────────────────────────────────────────────────
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ── Health check ────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Server is running',
    timestamp: new Date().toISOString(),
  });
});

// ── Routes ──────────────────────────────────────────────────────────
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/categories', require('./routes/categoryRoutes'));
app.use('/api/products', require('./routes/productRoutes'));
app.use('/api/vendors', require('./routes/vendorRoutes'));
app.use('/api/vendor', require('./routes/vendorMeRoutes'));
app.use('/api/rider', require('./routes/riderMeRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api/cart', require('./routes/cartRoutes'));
app.use('/api/orders', require('./routes/orderRoutes'));
app.use('/api/wishlist', require('./routes/wishlistRoutes'));
app.use('/api/addresses', require('./routes/addressRoutes'));
app.use('/api', require('./routes/reviewRoutes'));
app.use('/api/chat', require('./routes/chatRoutes'));

// ── 404 handler ─────────────────────────────────────────────────────
app.use((_req, _res, next) => {
  next(ApiError.notFound('Route not found'));
});

// ── Global error handler ────────────────────────────────────────────
app.use(errorHandler);

module.exports = app;
