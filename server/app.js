import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import morgan from 'morgan';
import connectDB from './config/db.js';

import authRoutes from './routes/authRoutes.js';
import catalogRoutes from './routes/catalogRoutes.js';
import commerceRoutes from './routes/commerceRoutes.js';
import userStoreRoutes from './routes/userStoreRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import { razorpayWebhook } from './controllers/paymentController.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { sanitizeObject } from './utils/helpers.js';

const app = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter(Boolean)
  .map((host) => `https://${host.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`);

const allowedOrigins = Array.from(
  new Set([
    ...(process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    ...vercelOrigins,
  ])
);

app.use(
  cors({
    origin: (origin, callback) => {
      const normalizedOrigin = origin ? origin.replace(/\/+$/, '') : '';
      const isVercelPreview =
        Boolean(process.env.VERCEL) && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalizedOrigin);

      if (
        !origin ||
        allowedOrigins.includes(normalizedOrigin) ||
        isVercelPreview ||
        process.env.NODE_ENV === 'test'
      ) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
  })
);

app.use(compression());
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('dev'));
}

// Raw body capture for Razorpay Webhook signature verification
app.post(
  '/api/webhooks/razorpay',
  express.raw({ type: 'application/json' }),
  (req, res, next) => {
    req.rawBody = req.body.toString('utf8');
    try {
      req.body = JSON.parse(req.rawBody);
    } catch {
      req.body = {};
    }
    next();
  },
  razorpayWebhook
);

app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));
app.use(cookieParser());

// Sanitize request body & query against NoSQL injection
app.use((req, res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  next();
});

app.use('/api', apiLimiter);

if (process.env.NODE_ENV !== 'test') {
  app.use('/api', async (req, res, next) => {
    if (req.path === '/health') return next();
    try {
      await connectDB();
      next();
    } catch (err) {
      next(err);
    }
  });
}

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    service: 'YashPromoter E-Commerce API',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);
app.use('/api', commerceRoutes);
app.use('/api', userStoreRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
