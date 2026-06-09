// ============================================================
// Payment model — every money movement against a contract.
//   payment_type:
//     interest          -> monthly interest only (extends due_date)
//     principal         -> partial repayment of the loan amount
//     total_redemption  -> full payoff; contract closes, item redeemed
// ============================================================

const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Payment = sequelize.define(
    'Payment',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      contract_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      payment_date: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      amount_paid: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: false,
      },
      payment_type: {
        type: DataTypes.ENUM('interest', 'principal', 'total_redemption'),
        allowNull: false,
      },
      // Which staff/admin recorded this payment (audit trail). Optional.
      recorded_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      note: {
        type: DataTypes.STRING,
        allowNull: true,
      },
    },
    {
      tableName: 'payments',
      underscored: true,
    }
  );

  return Payment;
};
