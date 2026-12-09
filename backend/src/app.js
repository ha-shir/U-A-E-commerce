import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { swaggerSpec } from './config/swagger.js';
import apiRoutes from './routes/index.js';
import { productOgHandler } from './controllers/productOgController.js';
import { apiRateLimiter } from './middleware/rateLimiters.js';
import { sanitizeNoSql } from './middleware/validate.js';
import { verifyCsrf } from './middleware/csrf.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());

  const allowedOrigins = [
    env.clientUrl,
    env.adminUrl,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : null,
    ...(!env.isProd ? ['http://127.0.0.1:5173', 'http://127.0.0.1:5174'] : []),
  ].filter(Boolean);
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || allowedOrigins.includes(origin)) {
          return cb(null, true);
        }
        return cb(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
    })
  );

  // Capture rawBody specifically for Razorpay webhook signature verification
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        if (req.originalUrl.startsWith('/api/v1/webhooks')) {
          req.rawBody = buf;
        }
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(sanitizeNoSql);

  if (env.nodeEnv !== 'test') {
    app.use(morgan('combined'));
  }

  const healthHandler = (_req, res) => {
    res.status(200).json({
      success: true,
      service: 'maison-etoffe-api',
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
    });
  };

  app.get('/health', healthHandler);
  app.get('/api/health', healthHandler);

  const attachOptionalDb = async (_req, _res, next) => {
    try {
      await connectDatabase();
    } catch {
      // Allow OG handler HTTP API fallback even if direct DB fails
    }
    next();
  };

  app.get('/api/product-og', attachOptionalDb, productOgHandler);
  app.get('/product/:slug', attachOptionalDb, productOgHandler);
  app.get('/product/:slug/*', attachOptionalDb, productOgHandler);
  app.get('/products/:slug', attachOptionalDb, productOgHandler);
  app.get('/products/:slug/*', attachOptionalDb, productOgHandler);

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use(
    '/api/v1',
    async (_req, _res, next) => {
      try {
        await connectDatabase();
        next();
      } catch (err) {
        next(err);
      }
    },
    apiRateLimiter,
    verifyCsrf,
    apiRoutes
  );

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
