import express from 'express';
import cors from 'cors';
import { PORT } from './config/config.js';
import superAdminRouter from './routes/superAdmin.js';
import orgAdminRouter from './routes/orgAdmin.js';
import publicRouter from './routes/public.js';

const app = express();

// Standard middlewares
app.use(cors({
  origin: '*', // For development, allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());

// Request logging middleware
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// Route mountings
app.use('/api/super-admin', superAdminRouter);
app.use('/api/org-admin', orgAdminRouter);
app.use('/api/public', publicRouter);

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Server Error:', err);
  res.status(500).json({ error: 'Internal Server Error', details: err.message });
});

// Start Server
app.listen(PORT, () => {
  console.log(`==================================================`);
  console.log(`  Multi-Tenant Feature Flag Server Running`);
  console.log(`  Port: ${PORT}`);
  console.log(`  URL:  http://localhost:${PORT}`);
  console.log(`==================================================`);
});
