import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import githubRoutes from './routes/github.js';
import chatRoutes from './routes/chat.js';

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['GET', 'POST'],
  exposedHeaders: ['X-Repository-Scope'],
}));
app.use(express.json({ limit: '16kb' }));

// El estado se reinicia entre instancias serverless; el límite evita abusos
// básicos durante la vida de cada instancia.
const requestCounts = new Map();
app.use((req, res, next) => {
  const ip = req.ip;
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 60;
  const requests = (requestCounts.get(ip) || []).filter((time) => now - time < windowMs);

  if (requests.length >= maxRequests) {
    return res.status(429).json({ error: 'Demasiadas solicitudes. Intenta de nuevo en un momento.' });
  }

  requests.push(now);
  requestCounts.set(ip, requests);
  next();
});

app.use('/api/github', githubRoutes);
app.use('/api/chat', chatRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default app;
