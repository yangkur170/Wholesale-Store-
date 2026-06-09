// ============================================================
// Database connection (Sequelize)
// ------------------------------------------------------------
// Runs the SAME model code on SQLite (dev) and MySQL (production).
//
// MySQL connection — easiest first:
//   1) MYSQL_URL (a full connection string, e.g. from Railway)  ← simplest
//   2) or individual MYSQL_HOST / MYSQL_PORT / MYSQL_DB / MYSQL_USER / MYSQL_PASSWORD
// If a MySQL URL is present we use MySQL automatically.
// ============================================================

const path = require('path');
const fs = require('fs');
const { Sequelize } = require('sequelize');
require('dotenv').config();

// A single connection string is the easiest way to wire a hosted DB.
const mysqlUrl = process.env.MYSQL_URL || process.env.DATABASE_URL;

// Pick the dialect: explicit DB_DIALECT wins; otherwise a MySQL URL implies mysql.
const dialect = process.env.DB_DIALECT || (mysqlUrl ? 'mysql' : 'sqlite');

let sequelize;

if (dialect === 'sqlite') {
  // Resolve the SQLite file path and make sure its folder exists.
  const storage = path.resolve(
    __dirname,
    '../../',
    process.env.SQLITE_STORAGE || './data/pawnshop.sqlite'
  );
  fs.mkdirSync(path.dirname(storage), { recursive: true });

  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage,
    logging: false,
  });
} else if (dialect === 'mysql') {
  if (mysqlUrl) {
    // One connection string handles host/port/db/user/password.
    sequelize = new Sequelize(mysqlUrl, {
      dialect: 'mysql',
      logging: false,
    });
  } else {
    sequelize = new Sequelize(
      process.env.MYSQL_DB,
      process.env.MYSQL_USER,
      process.env.MYSQL_PASSWORD,
      {
        host: process.env.MYSQL_HOST,
        port: Number(process.env.MYSQL_PORT) || 3306,
        dialect: 'mysql',
        logging: false,
      }
    );
  }
} else {
  throw new Error(`Unsupported DB_DIALECT: "${dialect}". Use "sqlite" or "mysql".`);
}

module.exports = sequelize;
