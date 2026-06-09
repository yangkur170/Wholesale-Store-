// ============================================================
// Seeds a default admin account so you can log in immediately.
// Run with:  npm run db:seed
//   Default login ->  username: admin   password: admin123
//   (Change the password after first login in production!)
// ============================================================

const { sequelize, User } = require('../models');

(async () => {
  try {
    await sequelize.sync();

    const [admin, created] = await User.findOrCreate({
      where: { username: 'admin' },
      defaults: {
        full_name: 'System Administrator',
        role: 'admin',
        is_active: true,
        password_hash: await User.hashPassword('admin123'),
      },
    });

    console.log(
      created
        ? '✅ Default admin created -> username: admin / password: admin123'
        : 'ℹ️  Admin already exists, skipped.'
    );

    await sequelize.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seed failed:', err.message);
    process.exit(1);
  }
})();
