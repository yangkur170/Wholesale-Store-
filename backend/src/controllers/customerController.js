// ============================================================
// Customer controller — list/search & fetch customers.
// (Customers are usually created via the contract form, but these
//  endpoints support reuse of existing customers and lookups.)
// ============================================================

const { Op } = require('sequelize');
const { Customer } = require('../models');

// GET /api/customers?search=term  (matches name / phone / national_id)
async function listCustomers(req, res) {
  try {
    const where = {};
    if (req.query.search) {
      const term = `%${req.query.search}%`;
      where[Op.or] = [
        { first_name: { [Op.like]: term } },
        { last_name: { [Op.like]: term } },
        { phone: { [Op.like]: term } },
        { national_id: { [Op.like]: term } },
      ];
    }
    const customers = await Customer.findAll({ where, order: [['created_at', 'DESC']] });
    return res.json(customers);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// GET /api/customers/:id
async function getCustomer(req, res) {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });
    return res.json(customer);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// PUT /api/customers/:id — edit a customer's details.
async function updateCustomer(req, res) {
  try {
    const customer = await Customer.findByPk(req.params.id);
    if (!customer) return res.status(404).json({ error: 'Customer not found.' });

    // Only update known fields that were sent.
    const fields = [
      'first_name',
      'last_name',
      'phone',
      'national_id',
      'national_id_photo_url',
      'address',
      'photo_url',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) customer[f] = req.body[f];
    });

    await customer.save();
    return res.json(customer);
  } catch (err) {
    // Friendlier message for the unique national_id constraint.
    if (err.name === 'SequelizeUniqueConstraintError') {
      return res.status(400).json({ error: 'That National ID already belongs to another customer.' });
    }
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { listCustomers, getCustomer, updateCustomer };
