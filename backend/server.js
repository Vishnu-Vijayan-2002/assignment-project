require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const docRoutes = require('./routes/docRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

connectDB();

app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    service: 'DocuMint API',
    health: '/api/health',
    docs: '/api/docs',
  });
});

app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'DocuMint API',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/docs', docRoutes);

// 404 JSON fallback handler for unmatched routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
});

// Global error handler (e.g., malformed JSON payloads)
app.use((err, req, res, next) => {
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Invalid JSON payload in request body.',
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal server error.',
  });
});

app.listen(PORT, () => {
  console.log(`DocuMint API server running on port ${PORT}`);
});

