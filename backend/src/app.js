// ============================================================
// Express application setup (separated from server.js so it can
// be imported in tests without starting a listener).
// ============================================================

const express = require('express');
const cors = require('cors');
const path = require('path');

const apiRoutes = require('./routes');

const app = express();

// --- Global middleware ---
app.use(cors()); // allow the React frontend (different port) to call us
app.use(express.json()); // parse JSON request bodies

// Serve uploaded images statically from /uploads.
app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));

// --- API routes ---
app.use('/api', apiRoutes);

// --- 404 fallback ---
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
