// ============================================================
// Express application setup (separated from server.js so it can
// be imported in tests without starting a listener).
// ============================================================

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const apiRoutes = require('./routes');

const app = express();

// --- Global middleware ---
app.use(cors()); // allow the React frontend (different port) to call us
app.use(express.json()); // parse JSON request bodies

// Serve uploaded images statically from /uploads.
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// --- API routes ---
app.use('/api', apiRoutes);

// --- Serve the built React frontend (single-service / monolith deploy) ---
// In production we serve frontend/dist from the same server, so the app and
// the API share one domain (no CORS, no separate frontend host needed).
const frontendDist = path.resolve(__dirname, '../../frontend/dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  // SPA fallback: any non-API GET returns index.html so React Router works.
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) return next();
    res.sendFile(path.join(frontendDist, 'index.html'));
  });
}

// --- 404 fallback (API / unmatched) ---
app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// --- Central error handler ---
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
