// ============================================================
// Payment controller.
//   - createPayment: records a payment and updates the contract.
//       interest         -> push due_date +30 days (contract stays open)
//       total_redemption -> close contract, mark item 'redeemed'
//       principal        -> reduce nothing structurally here, just logged
//                           (partial principal handling can be extended)
// ============================================================

const {
  sequelize,
  PawnContract,
  PawnItem,
  Payment,
} = require('../models');
const {
  money,
  termInterest,
  addDays,
  daysBetween,
  today,
} = require('../utils/finance');

// POST /api/payments
// Body: { contract_id, payment_type, amount_paid?, payment_date?, note? }
//   - For 'interest': amount_paid defaults to one month's interest.
//   - For 'total_redemption': amount_paid defaults to principal + one interest.
async function createPayment(req, res) {
  const t = await sequelize.transaction();
  try {
    const {
      contract_id,
      payment_type,
      amount_paid,
      payment_date,
      note,
    } = req.body;

    if (!contract_id || !payment_type) {
      await t.rollback();
      return res.status(400).json({ error: 'contract_id and payment_type are required.' });
    }

    const contract = await PawnContract.findByPk(contract_id, {
      include: [{ model: PawnItem, as: 'item' }],
      transaction: t,
    });
    if (!contract) {
      await t.rollback();
      return res.status(404).json({ error: 'Contract not found.' });
    }
    if (contract.status === 'closed' || contract.status === 'forfeited') {
      await t.rollback();
      return res.status(400).json({ error: `Contract is already ${contract.status}.` });
    }

    const date = payment_date || today();
    // The agreed term (in days) drives the prorated interest. Fall back to
    // the date span, then to a 30-day cycle, for older records.
    const termDays =
      contract.term_days || Math.max(1, daysBetween(contract.start_date, contract.due_date)) || 30;
    const oneTerm = termInterest(
      contract.principal_amount,
      contract.interest_rate_percentage,
      termDays
    );

    let finalAmount = amount_paid != null ? money(amount_paid) : null;
    let message;

    if (payment_type === 'interest') {
      // Default to exactly one term's interest if amount not provided.
      if (finalAmount == null) finalAmount = oneTerm;

      // Advance the deadline by one full term from the CURRENT due date,
      // so the next cycle matches the originally agreed length (1 week, etc.).
      contract.due_date = addDays(contract.due_date, termDays);
      // Paying interest brings an overdue contract back to 'open'.
      contract.status = 'open';
      message = `Interest paid. New due date: ${contract.due_date}.`;
    } else if (payment_type === 'total_redemption') {
      // Full payoff: principal + this term's interest by default.
      if (finalAmount == null) finalAmount = money(Number(contract.principal_amount) + oneTerm);

      contract.status = 'closed';
      contract.item.status = 'redeemed';
      await contract.item.save({ transaction: t });
      message = 'Contract fully redeemed and closed. Item returned to customer.';
    } else if (payment_type === 'principal') {
      // Partial principal repayment — logged for the audit trail.
      if (finalAmount == null || finalAmount <= 0) {
        await t.rollback();
        return res.status(400).json({ error: 'amount_paid is required for a principal payment.' });
      }
      message = 'Principal payment recorded.';
    } else {
      await t.rollback();
      return res.status(400).json({ error: 'Invalid payment_type.' });
    }

    const payment = await Payment.create(
      {
        contract_id: contract.id,
        payment_date: date,
        amount_paid: finalAmount,
        payment_type,
        recorded_by: req.user ? req.user.id : null,
        note: note || null,
      },
      { transaction: t }
    );

    await contract.save({ transaction: t });
    await t.commit();

    return res.status(201).json({
      message,
      payment,
      contract: {
        id: contract.id,
        contract_number: contract.contract_number,
        status: contract.status,
        due_date: contract.due_date,
      },
    });
  } catch (err) {
    await t.rollback();
    return res.status(500).json({ error: err.message });
  }
}

// GET /api/payments?contract_id=#
async function listPayments(req, res) {
  try {
    const where = {};
    if (req.query.contract_id) where.contract_id = req.query.contract_id;

    const payments = await Payment.findAll({
      where,
      order: [['payment_date', 'DESC'], ['id', 'DESC']],
    });
    return res.json(payments);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { createPayment, listPayments };
