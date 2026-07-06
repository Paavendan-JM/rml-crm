const express = require('express');
const router = express.Router();
const {
  getRenewals,
  getRenewalById,
  createRenewal,
  updateRenewal,
  deleteRenewal,
  requestRenewalAction,
  receiveTokensAction,
  approveRenewalAction,
  completeRenewalAction,
  cancelRenewalAction
} = require('../controllers/renewalController');
const { protect, authorize } = require('../middleware/auth');
const { validateRenewal, validateReceiveToken } = require('../validators/renewalValidator');

// Protect all routes with auth check
router.use(protect);

router.route('/')
  .get(getRenewals)
  .post(validateRenewal, createRenewal);

router.route('/:id')
  .get(getRenewalById)
  .patch(updateRenewal)
  .delete(authorize('admin'), deleteRenewal);

// Specific workflow action routes
router.post('/:id/request', requestRenewalAction);
router.post('/:id/receive', validateReceiveToken, receiveTokensAction);
router.post('/:id/approve', approveRenewalAction);
router.post('/:id/complete', completeRenewalAction);
router.post('/:id/cancel', cancelRenewalAction);

module.exports = router;
