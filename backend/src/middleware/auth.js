// ============================================================
// Auth middleware: verifies the JWT and (optionally) the role.
// Usage:
//   router.post('/', authRequired, handler)             // any logged-in user
//   router.post('/', authRequired, requireRole('admin'), handler)
// ============================================================

const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';

// Verify "Authorization: Bearer <token>" and attach req.user.
function authRequired(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Missing authentication token.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET); // { id, username, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

// Restrict a route to one or more roles.
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient role.' });
    }
    next();
  };
}

module.exports = { authRequired, requireRole, JWT_SECRET };
