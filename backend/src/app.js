import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import pool from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import tripRoutes from './routes/tripRoutes.js';
import bucketRoutes from './routes/bucketRoutes.js';
import consentRoutes from './routes/consentRoutes.js';
import destinationRoutes from './routes/destinationRoutes.js';
import alertRoutes from './routes/alertRoutes.js';
import insightsRoutes from './routes/insightsRoutes.js';
import aiRoutes from './routes/aiRoutes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, '');
      const isVercelApp = /^https:\/\/smart-travile[a-z0-9-]*\.vercel\.app$/i.test(cleanOrigin);
      if (allowedOrigins.includes('*') || allowedOrigins.includes(cleanOrigin) || isVercelApp) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '1mb' }));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' },
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'disconnected' });
  }
});

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/bucketlist', bucketRoutes);
app.use('/api/consent', consentRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/ai', authLimiter, aiRoutes);

// Error Middleware
app.use(notFound);
app.use(errorHandler);

export default app;
