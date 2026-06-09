// ============================================================
// Models registry + associations (the "relational" part).
// Import models from here everywhere else, e.g.:
//   const { Customer, PawnContract } = require('../models');
// ============================================================

const sequelize = require('../config/database');

const User = require('./User')(sequelize);
const Customer = require('./Customer')(sequelize);
const PawnItem = require('./PawnItem')(sequelize);
const PawnContract = require('./PawnContract')(sequelize);
const Payment = require('./Payment')(sequelize);
const Setting = require('./Setting')(sequelize);

// --- Associations --------------------------------------------------

// A customer can have many contracts; each contract has one customer.
Customer.hasMany(PawnContract, { foreignKey: 'customer_id', as: 'contracts' });
PawnContract.belongsTo(Customer, { foreignKey: 'customer_id', as: 'customer' });

// An item belongs to one contract (one collateral per ticket here).
PawnItem.hasOne(PawnContract, { foreignKey: 'item_id', as: 'contract' });
PawnContract.belongsTo(PawnItem, { foreignKey: 'item_id', as: 'item' });

// A contract has many payments over its lifetime.
PawnContract.hasMany(Payment, { foreignKey: 'contract_id', as: 'payments' });
Payment.belongsTo(PawnContract, { foreignKey: 'contract_id', as: 'contract' });

// A payment is recorded by a user (audit trail).
User.hasMany(Payment, { foreignKey: 'recorded_by', as: 'payments' });
Payment.belongsTo(User, { foreignKey: 'recorded_by', as: 'recorder' });

module.exports = {
  sequelize,
  User,
  Customer,
  PawnItem,
  PawnContract,
  Payment,
  Setting,
};
