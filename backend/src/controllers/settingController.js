// ============================================================
// Shop settings controller. There's always exactly one row (id=1).
// ============================================================

const { Setting } = require('../models');

// Default terms printed on the contract if the owner hasn't set their own.
const DEFAULT_TERMS = [
  'អតិថិជនត្រូវសងការប្រាក់ ឬលោះទំនិញមុនថ្ងៃកំណត់។ / The customer must pay interest or redeem the item before the due date.',
  'ប្រសិនបើមិនសង ឬលោះក្នុងរយៈពេលអនុគ្រោះ ១៥ ថ្ងៃ ហាងមានសិទ្ធិលក់ទំនិញ។ / If not paid or redeemed within the 15-day grace period, the shop may sell the item.',
  'ហាងមិនទទួលខុសត្រូវចំពោះការខូចខាតធម្មជាតិនៃទំនិញ។ / The shop is not liable for natural wear of the item.',
].join('\n');

// Fetch (and lazily create) the single settings row.
async function getSettings(req, res) {
  try {
    const [setting] = await Setting.findOrCreate({
      where: { id: 1 },
      defaults: { id: 1, terms: DEFAULT_TERMS },
    });
    return res.json(setting);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// Update the shop settings.
async function updateSettings(req, res) {
  try {
    const [setting] = await Setting.findOrCreate({
      where: { id: 1 },
      defaults: { id: 1, terms: DEFAULT_TERMS },
    });

    const fields = [
      'shop_name',
      'shop_address',
      'shop_phone',
      'logo_url',
      'terms',
      'accent_color',
      'doc_title',
      'footer_note',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) setting[f] = req.body[f];
    });

    await setting.save();
    return res.json(setting);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

module.exports = { getSettings, updateSettings, DEFAULT_TERMS };
