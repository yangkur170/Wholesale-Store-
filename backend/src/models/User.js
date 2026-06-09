// ============================================================
// User model — Admin / Staff accounts with role-based access.
// Passwords are stored ONLY as bcrypt hashes (never plain text).
// ============================================================

const { DataTypes } = require('sequelize');
const bcrypt = require('bcryptjs');

module.exports = (sequelize) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      username: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      // We store the hash, not the password. Field name kept generic.
      password_hash: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      full_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      role: {
        // Role-based access control: admin can do everything,
        // staff is restricted (enforced in middleware later).
        type: DataTypes.ENUM('admin', 'staff'),
        allowNull: false,
        defaultValue: 'staff',
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: 'users',
      underscored: true, // created_at / updated_at columns
    }
  );

  // --- Helpers ---------------------------------------------------

  // Hash a plain password before saving a user.
  User.hashPassword = (plain) => bcrypt.hash(plain, 10);

  // Compare a plain password against this user's stored hash.
  User.prototype.checkPassword = function (plain) {
    return bcrypt.compare(plain, this.password_hash);
  };

  // Never leak the hash in API responses.
  User.prototype.toJSON = function () {
    const values = { ...this.get() };
    delete values.password_hash;
    return values;
  };

  return User;
};
