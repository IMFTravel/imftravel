const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const searchRoutes = require('./routes/search');
const healthRoutes = require('./routes/health');

const app = express();
const PORT = process.env.PORT || 3001;

app.set('trust proxy', 1); // Vercel/Render sit in front — rate-limit the real client IP
app.use(helmet());
app.use(express.json({ limit: '10kb' }));

const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map((s) => s.trim()).filter(Boolean)
  : ['http://localhost:5173', 'http://localhost:4173'];

app.use(cors({
  origin: (origin, callback) => callback(null, !origin || allowedOrigins.includes(origin)),
  methods: ['GET', 'POST'],
}));

// Never let a CDN or browser reuse an API answer: the CORS header differs per site
// that asks, and a cached one from another origin blocks the request in the browser.
app.use('/api', (req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });

const limit = (max, windowMs) => rateLimit({
  windowMs, max, standardHeaders: true, legacyHeaders: false, message: { error: 'rate_limited' },
});
// Autocomplete fires on every pause in typing — it needs its own, looser budget.
app.use('/api/search/airports', limit(300, 60 * 1000));
app.use('/api/search/flights', limit(60, 15 * 60 * 1000));
app.use('/api/search/order', limit(20, 15 * 60 * 1000));   // booking is rarer and costlier than searching

app.use('/api/health', healthRoutes);
app.use('/api/search', searchRoutes);

app.use((err, req, res, next) => {
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json' });
  console.error(err.stack);
  res.status(500).json({ error: 'internal_error' });
});

if (require.main === module) {
  app.listen(PORT, () => console.log(`IMFtravel backend running on port ${PORT}`));
}
module.exports = app; // Vercel imports the app instead of listening
