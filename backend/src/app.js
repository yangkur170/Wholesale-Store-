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
// We serve the built frontend from the same server, so the app and the API
// share one domain (no CORS, no separate frontend host needed). We look for
// the build bundled into backend/public first (works when Railway's root is
// "backend"), then fall back to the monorepo frontend/dist.
const frontendDist = [
  path.resolve(__dirname, '../public'),
  path.resolve(__dirname, '../../frontend/dist'),
].find((p) => fs.existsSync(p));
if (frontendDist) {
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
  // Friendly messages for common upload errors (multer).
  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'Image is too large (max 10 MB).' });
  }
  if (err && err.message === 'Only image files are allowed.') {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Internal server error.' });
});

module.exports = app;
