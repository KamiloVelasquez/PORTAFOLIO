import express from 'express';
import cors from 'cors';
import chatRoutes from '../server/routes/chat.js';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['POST'],
}));
app.use(express.json({ limit: '16kb' }));

const requestCounts = new Map();
app.use((req, res, next) => {
  const ip =
    req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
    req.socket?.remoteAddress ||
    'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 30;
  const requests =
    (requestCounts.get(ip) || [])
      .filter((time) => now - time < windowMs);

  if (requests.length >= maxRequests) {
    return res.status(429).json({
      error: 'Demasiadas solicitudes. Intenta de nuevo en un momento.',
    });
  }

  requests.push(now);
  requestCounts.set(ip, requests);
  next();
});

app.use('/api/chat', chatRoutes);

export default app;
