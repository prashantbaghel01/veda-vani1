import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';

dotenv.config();

import bookRoutes from './server/routes/bookRoutes.js';
import authRoutes from './server/routes/authRoutes.js';
import progressRoutes from './server/routes/progressRoutes.js';
import bookmarkRoutes from './server/routes/bookmarkRoutes.js';

let dbStatus = 'Disconnected';

async function connectDB() {
  const mongoUri = process.env.MONGODB_URI;
  if (!mongoUri) {
    dbStatus = 'Error: MONGODB_URI missing';
    console.error('MONGODB_URI is not configured.');
    return;
  }

  mongoose.set('bufferCommands', false);

  try {
    dbStatus = 'Connecting...';
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
      connectTimeoutMS: 10000,
      family: 4,
    });
    dbStatus = 'Connected';
    console.log('Connected to MongoDB.');
  } catch (error) {
    dbStatus = `Error: ${error instanceof Error ? error.message : String(error)}`;
    console.error('MongoDB connection error:', error);
  }
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const allowedOrigins = (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && (allowedOrigins.includes(origin) || allowedOrigins.includes('*'))) {
      res.setHeader('Access-Control-Allow-Origin', allowedOrigins.includes('*') ? '*' : origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    next();
  });

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      status: 'ok',
      message: 'Veda Vani API is running',
      database: dbStatus,
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/books', bookRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/bookmarks', bookmarkRoutes);

  await connectDB();

  app.listen(port, '0.0.0.0', () => {
    console.log(`Veda Vani API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
