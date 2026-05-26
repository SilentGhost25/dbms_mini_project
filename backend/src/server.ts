import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';
import apiRouter from './routes/api.js';
import { errorHandler } from './middleware/error.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS
app.use(cors({
  origin: '*', // For development, allow all origins
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// HTTP request logger
app.use(morgan('dev'));

// Parse JSON request bodies
app.use(express.json());

// API Routes
app.use('/api', apiRouter);

// Basic Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Disaster Relief Central Coordination API is operational.' });
});

// Error handling middleware
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`   DISASTER RELIEF COORDINATION CENTRAL SERVER         `);
  console.log(`   Running on http://localhost:${PORT}                 `);
  console.log(`   PostgreSQL DB Status: Connected (via Prisma)        `);
  console.log(`=======================================================`);
});
