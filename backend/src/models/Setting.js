// ============================================================
// Shop settings — a single row (id = 1) holding the shop profile
// that appears on printed pawn contracts. The owner can edit these.
// ============================================================

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Setting = sequelize.define(
    'Setting',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      shop_name: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'Pawn Shop',
      },
      shop_address: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'Phnom Penh, Cambodia',
      },
      shop_phone: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: '',
      },
      // Uploaded logo shown on the document header (optional).
      logo_url: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      // Terms & conditions text printed on the contract (one rule per line).
      terms: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // Accent color for the document header/title (hex).
      accent_color: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: '#111827',
      },
      // Editable document title (bilingual by default).
      doc_title: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'បណ្ណបញ្ចាំ · PAWN CONTRACT',
      },
      // Optional note printed at the bottom of the contract.
      footer_note: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: 'សូមអរគុណសម្រាប់ការប្រើប្រាស់សេវាកម្មរបស់យើង · Thank you for your business.',
      },
    },
    {
      tableName: 'settings',
      underscored: true,
    }
  );

  return Setting;
};
