// ============================================================
// PawnItem model — the physical object held as collateral.
//   status flow:  active  -> redeemed   (customer paid & took it back)
//                 active  -> forfeited   (not redeemed -> goes to sales)
// ============================================================

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PawnItem = sequelize.define(
    'PawnItem',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      category: {
        // e.g. "Phone", "Jewelry", "Motorbike", "Electronics"
        type: DataTypes.STRING,
        allowNull: false,
      },
      item_name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      // Serial number or IMEI (phones). Helps identify a specific unit.
      serial_number: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
      // Physical condition note, e.g. "Good", "Minor scratches".
      condition: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      // Where the item is physically stored in the shop, e.g. "Shelf A-12".
      storage_location_tag: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      // Path/URL to an uploaded photo of the item (optional).
      photo_url: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      status: {
        type: DataTypes.ENUM('active', 'redeemed', 'forfeited'),
        allowNull: false,
        defaultValue: 'active',
      },
    },
    {
      tableName: 'pawn_items',
      underscored: true,
    }
  );

  return PawnItem;
};
