/**
 * CrisisConnect AI — Main Express Server
 *
 * CHO Lecture 55: Express fundamentals, routing, middleware
 * CHO Lecture 56: Middleware pipeline, body parsing, REST conventions
 * CHO Lecture 60: Full-stack integration, CORS, JWT, production flow
 * CHO Lecture 54: NPM scripts, environment variables, nodemon
 */

import 'dotenv/config';
import connectDB from './src/config/db.js';
import { createApp } from './src/app.js';

// ── Connect to MongoDB Atlas (CHO Lecture 59) ────────────────────────────────
connectDB();

const app = createApp();

// ── Start Server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\nCrisisConnect AI Server`);
  console.log(`  Environment : ${process.env.NODE_ENV}`);
  console.log(`  Port        : ${PORT}`);
  console.log(`  Health      : http://localhost:${PORT}/api/health`);
});
