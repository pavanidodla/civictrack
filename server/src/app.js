import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import issueRoutes from './routes/issueRoutes.js';
import departmentRoutes from './routes/departmentRoutes.js';
import userRoutes from './routes/userRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import extraRoutes from './routes/extraRoutes.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

app.use(cors()); // allow all origins (required for Vercel/SMZ frontend)
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ success: true, message: 'CivicTrack API is running' }));
app.use('/api/auth', authRoutes);
app.use('/api/issues', issueRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/categories', categoryRoutes);

app.use('/api/extra', extraRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;