// ============================================================
// Customer model — the person pawning an item.
// ============================================================

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Customer = sequelize.define(
    'Customer',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      first_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      last_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      phone: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // National ID card number (Cambodian ID). Unique when present.
      national_id: {
        type: DataTypes.STRING,
        allowNull: true,
        unique: true,
      },
      // Photo of the National ID card (uploaded or captured by camera).
      national_id_photo_url: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // Path/URL to an uploaded photo of the customer (optional).
      photo_url: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: 'customers',
      underscored: true,
    }
  );

  return Customer;
};
