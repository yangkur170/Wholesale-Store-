// ============================================================
// Contract controller — the core of the pawn shop.
//   - createContract: one atomic operation that creates the customer
//     (or reuses an existing one), the item, and the contract.
//   - listContracts / getContract: read with related data.
//   - getOverdue: contracts past due_date and still unpaid.
//   - forfeit: move a long-overdue item to sales inventory.
// ============================================================

const { Op } = require('sequelize');
const {
  sequelize,
  Customer,
  PawnItem,
  PawnContract,
  Payment,
} = require('../models');
const {
  money,
  monthlyInterest,
  termInterest,
  nextDueDate,
  today,
  daysBetween,
} = require('../utils/finance');

// Grace period (days past due) after which an admin may forfeit.
const FORFEIT_GRACE_DAYS = 15;

// Build the next contract number like "PWN-2026-0007".
// Uses the HIGHEST existing number + 1 (not the count) so deleting a
// contract never causes a duplicate number.
async function generateContractNumber() {
  const year = new Date().getFullYear();
  const prefix = `PWN-${year}-`;
  const last = await PawnContract.findOne({
    where: { contract_number: { [Op.like]: `${prefix}%` } },
    order: [['contract_number', 'DESC']],
  });
  let next = 1;
  if (last) {
    const n = parseInt(last.contract_number.slice(prefix.length), 10);
    if (!Number.isNaN(n)) next = n + 1;
  }
  return `${prefix}${String(next).padStart(4, '0')}`;
}

// Attach computed financial fields to a contract for the frontend.
function withComputed(contract) {
  const c = contract.toJSON ? contract.toJSON() : contract;
  // Term length: stored value, else derived from dates, else one cycle.
  const termDays = c.term_days || Math.max(1, daysBetween(c.start_date, c.due_date)) || 30;
  const perMonth = monthlyInterest(c.principal_amount, c.interest_rate_percentage);
  const perTerm = termInterest(c.principal_amount, c.interest_rate_percentage, termDays);
  const overdueDays = daysBetween(c.due_date, today());
  return {
    ...c,
    term_days: termDays,
    monthly_interest: perMonth,        // full-month interest (reference)
    term_interest: perTerm,            // interest actually due for this term
    is_overdue: c.status !== 'closed' && c.status !== 'forfeited' && overdueDays > 0,
    days_overdue: overdueDays > 0 ? overdueDays : 0,
    can_forfeit: overdueDays > FORFEIT_GRACE_DAYS && c.status !== 'closed' && c.status !== 'forfeited',
  };
}

// ------------------------------------------------------------
// POST /api/contracts
// Body: {
//   customer: { first_name, last_name, phone, national_id?, address?, photo_url? }
//             OR  customer_id: <existing id>,
//   item:     { category, item_name, serial_number?, description?, condition?,
//               storage_location_tag?, photo_url? },
//   principal_amount, interest_rate_percentage,
//   start_date? (defaults to today)
// }
// ------------------------------------------------------------
async function createContract(req, res) {
  const t = await sequelize.transaction();
  try {
    const {
      customer,
      customer_id,
      item,
      principal_amount,
      interest_rate_percentage,
      start_date,
      due_date, // optional; defaults to start + 30 days if not provided
    } = req.body;

    // --- Validate the money terms ---
    if (principal_amount == null || Number(principal_amount) <= 0) {
      await t.rollback();
      return res.status(400).json({ error: 'principal_amount must be greater than 0.' });
    }
    if (interest_rate_percentage == null || Number(interest_rate_percentage) < 0) {
      await t.rollback();
      return res.status(400).json({ error: 'interest_rate_percentage is required.' });
    }
    if (!item || !item.category || !item.item_name) {
      await t.rollback();
      return res.status(400).json({ error: 'item.category and item.item_name are required.' });
    }

    // --- Resolve the customer (existing or new) ---
    let customerRecord;
    if (customer_id) {
      customerRecord = await Customer.findByPk(customer_id, { transaction: t });
      if (!customerRecord) {
        await t.rollback();
        return res.status(404).json({ error: 'customer_id not found.' });
      }
    } else {
      if (!customer || !customer.first_name || !customer.last_name || !customer.phone) {
        await t.rollback();
        return res.status(400).json({
          error: 'customer.first_name, last_name and phone are required (or pass customer_id).',
        });
      }
      // Blank optional fields -> null so empty National IDs don't collide
      // with each other on the unique constraint.
      const cleanCustomer = { ...customer };
      ['national_id', 'national_id_photo_url', 'address', 'photo_url'].forEach((f) => {
        if (!cleanCustomer[f]) cleanCustomer[f] = null;
      });
      customerRecord = await Customer.create(cleanCustomer, { transaction: t });
    }

    // --- Create the collateral item ---
    const itemRecord = await PawnItem.create(
      { ...item, status: 'active' },
      { transaction: t }
    );

    // --- Dates: start today (or given). Due date is admin-provided,
    //     otherwise defaults to one 30-day cycle from the start date. ---
    const start = start_date || today();
    const due = due_date || nextDueDate(start);
    // Agreed term length drives the prorated interest (min 1 day).
    const termDays = Math.max(1, daysBetween(start, due));

    // --- Create the contract ---
    const contract = await PawnContract.create(
      {
        contract_number: await generateContractNumber(),
        customer_id: customerRecord.id,
        item_id: itemRecord.id,
        principal_amount: money(principal_amount),
        interest_rate_percentage,
        currency: 'USD',
        start_date: start,
        due_date: due,
        term_days: termDays,
        status: 'open',
      },
      { transaction: t }
    );

    await t.commit();

    // Reload with associations for a complete response.
    const full = await PawnContract.findByPk(contract.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: PawnItem, as: 'item' },
      ],
    });

    return res.status(201).json(withComputed(full));
  } catch (err) {
    await t.rollback();
    if (err.name === 'SequelizeUniqueConstraintError') {
      const field = err.errors?.[0]?.path;
      return res.status(400).json({
        error:
          field === 'national_id'
            ? 'That National ID already belongs to another customer.'
            : `Duplicate value for "${field || 'a unique field'}".`,
      });
    }
    if (err.name === 'SequelizeValidationError') {
      return res
        .status(400)
        .json({ error: err.errors?.map((e) => e.message).join(', ') || 'Validation error.' });
    }
    return res.status(500).json({ error: err.message });
  }
}

// ------------------------------------------------------------
// GET /api/contracts?status=open|closed|overdue|forfeited
// Returns all contracts (optionally filtered) with computed fields.
// ------------------------------------------------------------
async function listContracts(req, res) {
  try {
    const where = {};
    if (req.query.status) where.status = req.query.status;

    const contracts = await PawnContract.findAll({
      where,
      include: [
        { model: Customer, as: 'customer' },
        { model: PawnItem, as: 'item' },
      ],
      order: [['created_at', 'DESC']],
    });

    return res.json(contracts.map(withComputed));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// ------------------------------------------------------------
// GET /api/contracts/overdue
// Contracts whose due_date has passed and that are not closed/forfeited.
// Side effect: flips their status to 'overdue' so it persists.
// ------------------------------------------------------------
async function getOverdue(req, res) {
  try {
    const now = today();

    // Persist the overdue flag for any open contract now past due.
    await PawnContract.update(
      { status: 'overdue' },
      {
        where: {
          status: 'open',
          due_date: { [Op.lt]: now },
        },
      }
    );

    const overdue = await PawnContract.findAll({
      where: {
        status: 'overdue',
        due_date: { [Op.lt]: now },
      },
      include: [
        { model: Customer, as: 'customer' },
        { model: PawnItem, as: 'item' },
      ],
      order: [['due_date', 'ASC']],
    });

    return res.json(overdue.map(withComputed));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// ------------------------------------------------------------
// GET /api/contracts/:id  -> single contract + customer + item + payments
// ------------------------------------------------------------
async function getContract(req, res) {
  try {
    const contract = await PawnContract.findByPk(req.params.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: PawnItem, as: 'item' },
        { model: Payment, as: 'payments' },
      ],
    });
    if (!contract) return res.status(404).json({ error: 'Contract not found.' });
    return res.json(withComputed(contract));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// ------------------------------------------------------------
// POST /api/contracts/:id/forfeit  (admin only)
// Allowed only after the grace period. Moves item -> sales inventory
// by setting item.status = 'forfeited' and contract.status = 'forfeited'.
// ------------------------------------------------------------
async function forfeitContract(req, res) {
  const t = await sequelize.transaction();
  try {
    const contract = await PawnContract.findByPk(req.params.id, {
      include: [{ model: PawnItem, as: 'item' }],
      transaction: t,
    });
    if (!contract) {
      await t.rollback();
      return res.status(404).json({ error: 'Contract not found.' });
    }
    if (contract.status === 'closed' || contract.status === 'forfeited') {
      await t.rollback();
      return res.status(400).json({ error: `Contract already ${contract.status}.` });
    }

    const overdueDays = daysBetween(contract.due_date, today());
    if (overdueDays <= FORFEIT_GRACE_DAYS) {
      await t.rollback();
      return res.status(400).json({
        error: `Cannot forfeit yet. Grace period is ${FORFEIT_GRACE_DAYS} days; currently ${overdueDays} day(s) overdue.`,
      });
    }

    contract.status = 'forfeited';
    await contract.save({ transaction: t });

    contract.item.status = 'forfeited'; // now part of sales inventory
    await contract.item.save({ transaction: t });

    await t.commit();
    return res.json({ message: 'Contract forfeited; item moved to sales inventory.', contract: withComputed(contract) });
  } catch (err) {
    await t.rollback();
    return res.status(500).json({ error: err.message });
  }
}

// ------------------------------------------------------------
// PUT /api/contracts/:id/full
// Edit everything about a contract in one save: customer details,
// item details, and loan terms. term_days is recomputed from dates.
// Body: { customer:{...}, item:{...}, principal_amount,
//         interest_rate_percentage, start_date, due_date }
// ------------------------------------------------------------
async function updateContractFull(req, res) {
  const t = await sequelize.transaction();
  try {
    const contract = await PawnContract.findByPk(req.params.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: PawnItem, as: 'item' },
      ],
      transaction: t,
    });
    if (!contract) {
      await t.rollback();
      return res.status(404).json({ error: 'Contract not found.' });
    }

    const { customer, item, principal_amount, interest_rate_percentage, start_date, due_date } = req.body;

    if (customer && contract.customer) {
      ['first_name', 'last_name', 'phone', 'national_id', 'national_id_photo_url', 'address', 'photo_url'].forEach(
        (f) => {
          if (customer[f] !== undefined) contract.customer[f] = customer[f];
        }
      );
      await contract.customer.save({ transaction: t });
    }

    if (item && contract.item) {
      ['category', 'item_name', 'serial_number', 'condition', 'storage_location_tag', 'description', 'photo_url'].forEach(
        (f) => {
          if (item[f] !== undefined) contract.item[f] = item[f];
        }
      );
      await contract.item.save({ transaction: t });
    }

    if (principal_amount !== undefined) contract.principal_amount = money(principal_amount);
    if (interest_rate_percentage !== undefined) contract.interest_rate_percentage = interest_rate_percentage;
    if (start_date !== undefined) contract.start_date = start_date;
    if (due_date !== undefined) contract.due_date = due_date;
    // Keep the term length in sync with the (possibly changed) dates.
    contract.term_days = Math.max(1, daysBetween(contract.start_date, contract.due_date));
    await contract.save({ transaction: t });

    await t.commit();

    const full = await PawnContract.findByPk(contract.id, {
      include: [
        { model: Customer, as: 'customer' },
        { model: PawnItem, as: 'item' },
      ],
    });
    return res.json(withComputed(full));
  } catch (err) {
    await t.rollback();
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'That National ID already belongs to another customer.' });
    }
    return res.status(500).json({ error: err.message });
  }
}

// ------------------------------------------------------------
// DELETE /api/contracts/:id  (admin only)
// Removes the contract, its payments and item. The customer is
// removed too if they have no other contracts left.
// ------------------------------------------------------------
async function deleteContract(req, res) {
  const t = await sequelize.transaction();
  try {
    const contract = await PawnContract.findByPk(req.params.id, { transaction: t });
    if (!contract) {
      await t.rollback();
      return res.status(404).json({ error: 'Contract not found.' });
    }
    const { item_id, customer_id } = contract;

    await Payment.destroy({ where: { contract_id: contract.id }, transaction: t });
    await contract.destroy({ transaction: t });
    await PawnItem.destroy({ where: { id: item_id }, transaction: t });

    const remaining = await PawnContract.count({ where: { customer_id }, transaction: t });
    if (remaining === 0) {
      await Customer.destroy({ where: { id: customer_id }, transaction: t });
    }

    await t.commit();
    return res.json({ message: 'Contract deleted.' });
  } catch (err) {
    await t.rollback();
    return res.status(500).json({ error: err.message });
  }
}

module.exports = {
  createContract,
  listContracts,
  getOverdue,
  getContract,
  forfeitContract,
  deleteContract,
  updateContractFull,
  withComputed,
  FORFEIT_GRACE_DAYS,
};
