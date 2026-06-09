// ============================================================
// Central router — mounts all feature routes under /api.
// ============================================================

const express = require('express');
const router = express.Router();

const { authRequired, requireRole } = require('../middleware/auth');
const authController = require('../controllers/authController');
const contractController = require('../controllers/contractController');
const paymentController = require('../controllers/paymentController');
const customerController = require('../controllers/customerController');
const { upload, handleUpload } = require('../controllers/uploadController');
const settingController = require('../controllers/settingController');

// --- Health check (no auth) ---
router.get('/health', (req, res) => res.json({ status: 'ok' }));

// --- Auth ---
router.post('/auth/login', authController.login);
router.get('/auth/me', authRequired, authController.me);

// Everything below requires a valid token.
router.use(authRequired);

// --- Customers ---
router.get('/customers', customerController.listCustomers);
router.get('/customers/:id', customerController.getCustomer);
router.put('/customers/:id', customerController.updateCustomer);

// --- Contracts ---
// NOTE: '/overdue' must be declared BEFORE '/:id' so it isn't
// captured as an :id parameter.
router.get('/contracts/overdue', contractController.getOverdue);
router.post('/contracts', contractController.createContract);
router.get('/contracts', contractController.listContracts);
router.get('/contracts/:id', contractController.getContract);
// Edit the whole contract (customer + item + loan terms) in one save.
router.put('/contracts/:id/full', contractController.updateContractFull);
// Forfeiting moves inventory to sales — admin only.
router.post('/contracts/:id/forfeit', requireRole('admin'), contractController.forfeitContract);
// Deleting a contract is destructive — admin only.
router.delete('/contracts/:id', requireRole('admin'), contractController.deleteContract);

// --- Payments ---
router.post('/payments', paymentController.createPayment);
router.get('/payments', paymentController.listPayments);

// --- Image upload (returns { url }) ---
router.post('/uploads', upload.single('image'), handleUpload);

// --- Shop settings (document template) ---
router.get('/settings', settingController.getSettings);
router.put('/settings', requireRole('admin'), settingController.updateSettings);

module.exports = router;
