const express = require('express');
const router = express.Router();
const {
  getTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  generateEmail,
  sendEmailPlaceholder,
  markEmailAsSent,
  getEmailHistory,
  getConfig,
  updateConfig
} = require('../controllers/emailController');
const { protect } = require('../middleware/auth');

// All routes under this router are protected by JWT authentication
router.use(protect);

router.route('/templates')
  .get(getTemplates)
  .post(createTemplate);

router.route('/templates/:id')
  .patch(updateTemplate)
  .delete(deleteTemplate);

router.post('/generate', generateEmail);
router.post('/send-placeholder', sendEmailPlaceholder);
router.post('/mark-sent', markEmailAsSent);
router.get('/history', getEmailHistory);

router.route('/config')
  .get(getConfig)
  .patch(updateConfig);

module.exports = router;
