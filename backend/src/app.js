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

const normalizeOrigin = (value = '') => value.trim().replace(/\/+$/, '');

function getAllowedCorsOrigins() {
  const configuredOrigins = [
    process.env.FRONTEND_URL,
    ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : []),
  ]
    .filter(Boolean)
    .map(normalizeOrigin);

  if (process.env.NODE_ENV !== 'production') {
    configuredOrigins.push('http://localhost:5173', 'http://localhost:5174');
  }

  return Array.from(new Set(configuredOrigins));
}

export function createApp() {
  const app = express();
  const allowedOrigins = getAllowedCorsOrigins();

  app.use(
    cors({
      origin: (origin, callback) => {
        // Allow requests without an Origin header (curl, server health checks, Postman)
        if (!origin) {
          return callback(null, true);
        }
        const normalized = normalizeOrigin(origin);
        if (allowedOrigins.includes(normalized)) {
          return callback(null, true);
        }
        return callback(new Error(`CORS policy blocked origin: ${origin}`));
      },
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
    if (err.message && err.message.startsWith('CORS policy blocked origin')) {
      return res.status(403).json({
        success: false,
        message: err.message,
      });
    }
    if (err.name === 'MulterError') {
      if (err.code === 'LIMIT_FILE_SIZE') {
        const mbLimit = process.env.VERCEL ? '4 MB' : '10 MB';
        return res.status(400).json({
          success: false,
          message: `File too large. Maximum upload size for this endpoint is ${mbLimit}.`,
        });
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return res.status(400).json({
          success: false,
          message: 'Too many files selected. Maximum 5 files allowed per upload.',
        });
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return res.status(400).json({
          success: false,
          message: 'Unexpected upload field name. Use the "evidence" field for file uploads.',
        });
      }
      return res.status(400).json({
        success: false,
        message: err.message || 'Invalid file upload payload.',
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
