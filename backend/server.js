import 'dotenv/config';
import connectDB from './src/config/db.js';
import { createApp } from './src/app.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB();
    const app = createApp();
    app.listen(PORT, () => {
      console.log(`\nCrisisConnect AI Server`);
      console.log(`  Environment : ${process.env.NODE_ENV}`);
      console.log(`  Port        : ${PORT}`);
      console.log(`  Health      : http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
}

startServer();
