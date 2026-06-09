// ============================================================
// Database connection (Sequelize)
// ------------------------------------------------------------
// Architectural note:
// We use Sequelize as an ORM so the SAME model code runs on
// BOTH SQLite (development, zero-install) and MySQL (production).
// To switch databases later, you only change DB_DIALECT in .env
// from "sqlite" to "mysql" — no model code changes required.
// ============================================================

const path = require('path');
const fs = require('fs');
const { Sequelize } = require('sequelize');
require('dotenv').config();

const dialect = process.env.DB_DIALECT || 'sqlite';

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
    logging: false, // set to console.log to see raw SQL
  });
} else if (dialect === 'mysql') {
  // Used later in production. Requires the "mysql2" package:
  //   npm install mysql2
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
} else {
  throw new Error(`Unsupported DB_DIALECT: "${dialect}". Use "sqlite" or "mysql".`);
}

module.exports = sequelize;
