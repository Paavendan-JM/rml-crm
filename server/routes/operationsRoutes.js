const express = require('express');
const router = express.Router();
const {
  checkExpiring,
  toggleIgnore,
  generateRenewals,
  generateEmails,
  syncStatus,
  refreshDashboard
} = require('../controllers/operationsController');
const { protect } = require('../middleware/auth');

// All routes under this router are protected by JWT authentication
router.use(protect);

router.post('/check-expiring', checkExpiring);
router.post('/toggle-ignore/:brandId', toggleIgnore);
router.post('/generate-renewals', generateRenewals);
router.post('/generate-emails', generateEmails);
router.post('/sync', syncStatus);
router.post('/refresh-dashboard', refreshDashboard);

module.exports = router;
