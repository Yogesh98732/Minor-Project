import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import authRoutes       from './routes/auth.js';
import goalsRoutes      from './routes/goals.js';
import activitiesRoutes from './routes/activities.js';
import plansRoutes      from './routes/plans.js';
import scheduleRoutes   from './routes/schedule.js';
import aiRoutes         from './routes/ai.js';

const app  = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'], credentials: true }));
app.use(express.json());

// Routes
app.use('/api/auth',       authRoutes);
app.use('/api/goals',      goalsRoutes);
app.use('/api/activities', activitiesRoutes);
app.use('/api/plans',      plansRoutes);
app.use('/api/schedule',   scheduleRoutes);
app.use('/api/ai',         aiRoutes);

// Health check
app.get('/api/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// 404
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// Global error handler — 4 args required by Express
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error('[Unhandled]', err);
  if (!res.headersSent) {
    res.status(500).json({ error: err.message || 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`\n🏋️  Fitness_Stage API → http://localhost:${PORT}`);
  console.log(`   DB: ${process.env.DB_USER}@${process.env.DB_HOST}/${process.env.DB_NAME}\n`);
});