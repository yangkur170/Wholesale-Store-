// ============================================================
// Creates / updates all database tables from the models.
// Run with:  npm run db:sync
//   --force  drops and recreates everything (DESTROYS data)
// ============================================================

const { sequelize } = require('../models');

const force = process.argv.includes('--force');

(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Database connection OK.');

    await sequelize.sync({ force });
    console.log(
      force
        ? '✅ All tables DROPPED and recreated.'
        : '✅ All tables synced (created if missing).'
    );

    // Show what was created.
    const tables = Object.keys(sequelize.models);
    console.log('   Models:', tables.join(', '));

    await sequelize.close();
    process.exit(0);
  } catch (err) {
    console.error('❌ Sync failed:', err.message);
    process.exit(1);
  }
})();
