import mongoose from 'mongoose';
import { env } from './env.js';
import { logger } from '../utils/logger.js';

let localMongoServer = null;
let connectPromise = null;

export async function connectDatabase(uriOverride) {
  if (!uriOverride && mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!uriOverride && connectPromise) {
    return connectPromise;
  }

  const uri = uriOverride || env.mongoUri;
  if (!uri) {
    throw new Error('MONGODB_URI is not configured in environment variables');
  }

  mongoose.set('strictQuery', true);

  const runConnect = async () => {
    try {
      await mongoose.connect(uri, {
        autoIndex: !env.isProd,
        serverSelectionTimeoutMS: 30000,
        maxPoolSize: 10,
      });
      logger.info('MongoDB connected successfully', {
        database: mongoose.connection.name,
        host: mongoose.connection.host,
      });
      return mongoose.connection;
    } catch (err) {
      connectPromise = null;
      const allowFallback = !env.isProd && env.nodeEnv !== 'test' && process.env.ALLOW_INMEMORY_FALLBACK === 'true';
      if (!allowFallback) {
        logger.error('Failed to connect to MongoDB Atlas (set ALLOW_INMEMORY_FALLBACK=true only if you intentionally want a temporary in-memory DB)', {
          error: err.message,
        });
        throw err;
      }

      logger.warn('Primary MongoDB unreachable; starting local fallback database (ALLOW_INMEMORY_FALLBACK=true)', {
        error: err.message,
      });

      const { MongoMemoryServer } = await import('mongodb-memory-server');
      localMongoServer = await MongoMemoryServer.create();
      const localUri = localMongoServer.getUri();
      await mongoose.connect(localUri, { autoIndex: true });
      logger.info('Local fallback MongoDB connected successfully');
      return mongoose.connection;
    }
  };

  if (!uriOverride) {
    connectPromise = runConnect();
    return connectPromise;
  }
  return runConnect();
}

export async function stopLocalDatabase() {
  if (localMongoServer) {
    await localMongoServer.stop();
    localMongoServer = null;
  }
}
