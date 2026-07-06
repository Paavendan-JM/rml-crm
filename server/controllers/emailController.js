const emailService = require('../services/emailService');
const configService = require('../services/configService');
const EmailTemplate = require('../models/EmailTemplate');

// @desc    Get all email templates
// @route   GET /api/email/templates
// @access  Protected
const getTemplates = async (req, res) => {
  try {
    const templates = await emailService.getTemplates();
    res.json({ success: true, data: templates });
  } catch (error) {
    console.error('Get Templates Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new template
// @route   POST /api/email/templates
// @access  Protected
const createTemplate = async (req, res) => {
  try {
    const { name, subject, body, variables, enabled } = req.body;
    const template = new EmailTemplate({ name, subject, body, variables, enabled });
    await template.save();
    res.status(201).json({ success: true, data: template });
  } catch (error) {
    console.error('Create Template Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Update a template (or toggle enabled)
// @route   PATCH /api/email/templates/:id
// @access  Protected
const updateTemplate = async (req, res) => {
  try {
    const template = await EmailTemplate.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }
    res.json({ success: true, data: template });
  } catch (error) {
    console.error('Update Template Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Delete a template
// @route   DELETE /api/email/templates/:id
// @access  Protected
const deleteTemplate = async (req, res) => {
  try {
    const template = await EmailTemplate.findByIdAndDelete(req.params.id);
    if (!template) {
      return res.status(404).json({ success: false, message: 'Template not found' });
    }
    res.json({ success: true, message: 'Template deleted successfully' });
  } catch (error) {
    console.error('Delete Template Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Generate email preview
// @route   POST /api/email/generate
// @access  Protected
const generateEmail = async (req, res) => {
  try {
    const { brandId, templateId, renewalId } = req.body;
    if (!brandId) {
      return res.status(400).json({ success: false, message: 'Brand ID is required' });
    }
    const emailPreview = await emailService.generateEmail(brandId, templateId, renewalId, req.user.username);
    res.json({ success: true, data: emailPreview });
  } catch (error) {
    console.error('Generate Email Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Mock send email placeholder
// @route   POST /api/email/send-placeholder
// @access  Protected
const sendEmailPlaceholder = async (req, res) => {
  try {
    const { emailLogId } = req.body;
    if (!emailLogId) {
      return res.status(400).json({ success: false, message: 'Email Log ID is required' });
    }
    const renewal = await emailService.sendEmailPlaceholder(emailLogId, req.user.username);
    res.json({ success: true, message: 'Mock email sent successfully', data: renewal });
  } catch (error) {
    console.error('Send Email Placeholder Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Mark email as sent
// @route   POST /api/email/mark-sent
// @access  Protected
const markEmailAsSent = async (req, res) => {
  try {
    const { brandId, renewalId, subject, body, emailLogId } = req.body;
    if (!brandId) {
      return res.status(400).json({ success: false, message: 'Brand ID is required' });
    }
    const renewal = await emailService.markEmailAsSent({
      brandId,
      renewalId,
      subject,
      body,
      emailLogId,
      username: req.user.username
    });
    res.json({ success: true, message: 'Email marked as sent. Renewal status set to Waiting for RML.', data: renewal });
  } catch (error) {
    console.error('Mark Email As Sent Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Get email log history
// @route   GET /api/email/history
// @access  Protected
const getEmailHistory = async (req, res) => {
  try {
    const logs = await emailService.getEmailHistory();
    res.json({ success: true, data: logs });
  } catch (error) {
    console.error('Get Email History Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get email config settings
// @route   GET /api/email/config
// @access  Protected
const getConfig = async (req, res) => {
  try {
    const config = await configService.getConfig();
    res.json({ success: true, data: config });
  } catch (error) {
    console.error('Get Email Config Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Update email config settings
// @route   PATCH /api/email/config
// @access  Protected
const updateConfig = async (req, res) => {
  try {
    const config = await configService.updateConfig(req.body);
    res.json({ success: true, data: config });
  } catch (error) {
    console.error('Update Email Config Error:', error);
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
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
};
