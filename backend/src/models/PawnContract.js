// ============================================================
// PawnContract model — the loan/ticket itself.
// Links ONE customer + ONE item, and holds the money terms.
//   status flow: open -> closed     (fully redeemed)
//                open -> overdue     (past due_date, still unpaid)
//                overdue -> forfeited (admin gives up on redemption)
// ============================================================

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const PawnContract = sequelize.define(
    'PawnContract',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      // Human-friendly ticket number, e.g. "PWN-2026-0001".
      contract_number: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      customer_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      item_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      // The loan amount given to the customer (USD).
      principal_amount: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      // Monthly interest rate, e.g. 10.00 means 10% per 30 days.
      interest_rate_percentage: {
        type: DataTypes.DECIMAL(5, 2),
        allowNull: false,
      },
      // Currency is fixed to USD per business decision, but stored
      // explicitly so adding KHR later is a non-breaking change.
      currency: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: 'USD',
      },
      start_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      // Next payment deadline. Advances by `term_days` on interest payment.
      due_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      // Agreed term length in days (due_date - start_date at creation).
      // Drives prorated interest so a 7-day or 45-day loan is charged fairly.
      term_days: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 30,
      },
      status: {
        type: DataTypes.ENUM('open', 'closed', 'overdue', 'forfeited'),
        allowNull: false,
        defaultValue: 'open',
      },
    },
    {
      tableName: 'pawn_contracts',
      underscored: true,
    }
  );

  return PawnContract;
};
