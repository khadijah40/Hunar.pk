const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { generalLimiter } = require('./middleware/rateLimiter');
const errorHandler = require('./middleware/errorHandler');
const ApiError = require('./utils/ApiError');

const app = express();

// Behind Vercel's proxy — required so express-rate-limit and secure cookies
// see the real client IP/protocol instead of rejecting X-Forwarded-For.
app.set('trust proxy', 1);

// ── Security headers ────────────────────────────────────────────────
app.use(
  helmet({
    // Allow images/fonts/media from self, data:, and https (uploads live on Cloudinary)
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
// FRONTEND_URL may be a comma-separated list (Vercel serves the frontend on
// several domains: project.vercel.app, git-branch aliases, previews).
// Trailing slashes are stripped because browsers send the Origin header
// without one and the match must be exact.
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, cb) => {
      // No Origin header = same-origin or non-browser client (curl, health checks)
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  })
);

// ── Database (Vercel) ─────────────────────────────────────────────
// Vercel's Express runtime imports src/app.js directly (it takes priority
// over src/server.js), so the connectDB() call in server.js never runs there.
// Ensure a live connection on every request: if a cold-start attempt failed,
// the next request retries instead of the instance staying broken forever.
if (process.env.VERCEL) {
  const ensureDB = require('./config/db').ensureConnection;
  ensureDB().catch((err) =>
    console.error('MongoDB connection failed:', err.message)
  );
  app.use(async (req, res, next) => {
    try {
      await ensureDB();
      next();
    } catch (err) {
      console.error('MongoDB connection failed:', err.message);
      res
        .status(503)
        .json({ success: false, message: 'Database unavailable, please retry' });
    }
  });
}

// ── Rate limiting ───────────────────────────────────────────────────
app.use('/api', generalLimiter);

// ── Body parsing ────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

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
