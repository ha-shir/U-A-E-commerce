import bcrypt from 'bcryptjs';
import { connectDatabase } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { logger } from '../src/utils/logger.js';

async function createInitialAdmin() {
  const email = process.env.INITIAL_ADMIN_EMAIL || 'admin@maisonetoffe.com';
  const password = process.env.INITIAL_ADMIN_PASSWORD;
  const name = process.env.INITIAL_ADMIN_NAME || 'Atelier Super Admin';

  if (!password || password.length < 10) {
    throw new Error('INITIAL_ADMIN_PASSWORD must be set in .env and be at least 10 characters.');
  }

  await connectDatabase();

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    logger.info('Super Admin already exists', { email });
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    role: 'super_admin',
    permissions: ['*'],
    status: 'active',
  });

  logger.info('Initial Super Admin created successfully', { email });
  process.exit(0);
}

createInitialAdmin().catch((err) => {
  logger.error('Failed to create initial admin', { error: err.message });
  process.exit(1);
});
