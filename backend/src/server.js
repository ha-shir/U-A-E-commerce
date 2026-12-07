import bcrypt from 'bcryptjs';
import { env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { startBackgroundJobs, stopBackgroundJobs } from './jobs/backgroundJobs.js';
import { logger } from './utils/logger.js';
import { Category } from './models/Category.js';
import { Product } from './models/Product.js';
import { User } from './models/User.js';
import { seedDatabase } from '../scripts/seed.js';

async function bootstrap() {
  await connectDatabase();

  // Auto-seed once only when the development database is completely empty
  if (!env.isProd) {
    const [catCount, prodCount, adminCount] = await Promise.all([
      Category.countDocuments(),
      Product.countDocuments(),
      User.countDocuments({ role: 'super_admin' }),
    ]);

    if (catCount === 0 && prodCount === 0) {
      await seedDatabase();
    }

    if (adminCount === 0 && env.initialAdminEmail && env.initialAdminPassword) {
      const passwordHash = await bcrypt.hash(env.initialAdminPassword, 12);
      await User.create({
        name: env.initialAdminName || 'Super Admin',
        email: env.initialAdminEmail.toLowerCase().trim(),
        passwordHash,
        role: 'super_admin',
        status: 'active',
      });
      logger.info('Initial admin account provisioned');
    }
  }

  const app = createApp();
  startBackgroundJobs();

  const server = app.listen(env.port, () => {
    logger.info(`API server listening on port ${env.port}`);
  });

  server.on('error', (err) => {
    stopBackgroundJobs();
    if (err.code === 'EADDRINUSE') {
      logger.error(`Port ${env.port} is already in use. Stop the existing process or set a different PORT.`, {
        port: env.port,
        code: err.code,
      });
    } else {
      logger.error('HTTP server error', { error: err.message, code: err.code });
    }
    process.exit(1);
  });

  const shutdown = () => {
    logger.info('Shutting down gracefully...');
    stopBackgroundJobs();
    server.close(() => process.exit(0));
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

bootstrap().catch((err) => {
  logger.error('Failed to start server', { error: err.message });
  process.exit(1);
});
