// ============================================================
// Server entry point. Connects DB, syncs models, starts Express.
// ============================================================

require('dotenv').config();
const app = require('./app');
const { sequelize, User } = require('./models');

const PORT = process.env.PORT || 5000;

// Create the default admin on first boot so a fresh deploy is usable
// immediately. Credentials can be overridden via env vars.
async function ensureAdmin() {
  const username = process.env.ADMIN_USERNAME || 'admin';
  const password = process.env.ADMIN_PASSWORD || 'admin123';
  const [admin, created] = await User.findOrCreate({
    where: { username },
    defaults: {
      full_name: 'System Administrator',
      role: 'admin',
      is_active: true,
      password_hash: await User.hashPassword(password),
    },
  });
  if (created) console.log(`✅ Default admin created (username: ${username}).`);
}

(async () => {
  try {
    await sequelize.authenticate();
    // Create tables if they don't exist yet (safe on every boot).
    await sequelize.sync();
    await ensureAdmin();
    console.log('✅ Database ready.');

    app.listen(PORT, () => {
      console.log(`🚀 API running at http://localhost:${PORT}`);
      console.log(`   Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err.message);
    process.exit(1);
  }
})();
