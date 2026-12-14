/**
 * CrisisConnect AI — Express Application Factory
 *
 * Separates Express app construction from DB connection / server.listen()
 * so integration tests (Jest + Supertest) can run against an isolated DB.
 */

import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import contactRoutes from './routes/contactRoutes.js';

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin:
        process.env.NODE_ENV === 'production'
          ? false
          : ['http://localhost:5173', 'http://localhost:5174'],
      credentials: true,
    })
  );

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/incidents', incidentRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/contact', contactRoutes);

  // Health Check
  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      message: 'CrisisConnect API is running',
      environment: process.env.NODE_ENV,
      timestamp: new Date().toISOString(),
    });
  });

  // Global Error Handler
  app.use((err, _req, res, _next) => {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: 'File too large. Maximum upload size is 10 MB.',
      });
    }
    if (err.message && err.message.includes('Invalid file type')) {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error('Unhandled server error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  });

  // 404 Handler
  app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
  });

  return app;
}

export default createApp;
