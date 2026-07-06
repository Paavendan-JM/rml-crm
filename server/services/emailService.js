const EmailLog = require('../models/EmailLog');
const EmailTemplate = require('../models/EmailTemplate');
const Brand = require('../models/Brand');
const Renewal = require('../models/Renewal');
const configService = require('./configService');
const templateEngine = require('./templateEngine');
const renewalService = require('./renewalService');
const Activity = require('../models/Activity');

/**
 * Ensures at least one default template exists in the database.
 */
const seedDefaultTemplate = async () => {
  const count = await EmailTemplate.countDocuments();
  if (count === 0) {
    const config = await configService.getConfig();
    await EmailTemplate.create({
      name: 'Standard Token Request',
      subject: config.subjectTemplate,
      body: config.requestTemplate,
      variables: ['brandName', 'rmlUsername', 'currentDate', 'currentExpiry', 'requestedBy', 'company', 'supportEmail'],
      enabled: true
    });
  }
};

/**
 * Retrieves all email templates.
 */
const getTemplates = async () => {
  await seedDefaultTemplate();
  return await EmailTemplate.find();
};

/**
 * Generates email content for a brand client.
 */
const generateEmail = async (brandId, templateId = null, renewalId = null, username = 'System') => {
  await seedDefaultTemplate();

  const brand = await Brand.findById(brandId);
  if (!brand) {
    throw new Error('Brand client not found');
  }

  const config = await configService.getConfig();

  let template;
  if (templateId) {
    template = await EmailTemplate.findById(templateId);
  } else {
    template = await EmailTemplate.findOne({ enabled: true });
  }

  if (!template) {
    throw new Error('No enabled email template found');
  }

  // Compile subject and body
  const context = templateEngine.getTemplateContext(brand, config, username);
  const subject = templateEngine.compileTemplate(template.subject, context);
  const body = templateEngine.compileTemplate(template.body, context);

  // Check if there is an active renewal to link
  let activeRenewalId = renewalId;
  if (!activeRenewalId) {
    const activeRenewal = await Renewal.findOne({
      brandId,
      status: { $nin: ['Completed', 'Cancelled'] }
    });
    if (activeRenewal) {
      activeRenewalId = activeRenewal._id;
    }
  }

  // Store in emailLogs
  const log = new EmailLog({
    brandId,
    renewalId: activeRenewalId,
    subject,
    body,
    generatedBy: username,
    sent: false
  });
  await log.save();

  // Highlight variables in response as requested by "EMAIL PREVIEW: Variables highlighted"
  // We can return the log along with configuration details (To, CC, BCC)
  return {
    emailLogId: log._id,
    brandId,
    renewalId: activeRenewalId,
    to: config.toEmail,
    cc: config.ccEmail,
    bcc: config.bccEmail,
    subject,
    body,
    variables: context
  };
};

/**
 * Marks a generated email as sent and updates/creates the associated renewal workflow.
 */
const markEmailAsSent = async ({ brandId, renewalId, subject, body, emailLogId, username }) => {
  let renewal;
  
  if (renewalId) {
    renewal = await Renewal.findById(renewalId);
  } else {
    // Look for active renewal
    renewal = await Renewal.findOne({
      brandId,
      status: { $nin: ['Completed', 'Cancelled'] }
    });
  }

  // If no active renewal exists, create a new one
  if (!renewal) {
    const brand = await Brand.findById(brandId);
    if (!brand) {
      throw new Error('Brand not found');
    }
    
    // Create new renewal
    renewal = new Renewal({
      brandId,
      currentPrimaryToken: brand.primaryToken || '',
      currentSecondaryToken: brand.secondaryToken || '',
      currentPrimaryExpiry: brand.primaryExpiry || null,
      currentSecondaryExpiry: brand.secondaryExpiry || null,
      status: 'Healthy',
      remarks: 'Created via email generation mark as sent',
      requestedBy: username
    });
    await renewal.save();
    
    brand.latestRenewal = renewal._id;
    await brand.save();

    await Activity.create({
      brandId: brand._id,
      brandName: brand.name,
      action: 'CREATE',
      description: `Initiated renewal workflow (ID: ${renewal.renewalId}) for brand '${brand.name}'`,
      performedBy: username
    });
  }

  // Update renewal fields as per requirement:
  // "Set Status Waiting for RML, Store: Sent Time, Requested By, Email Subject, Email Body"
  renewal.status = 'Waiting for RML';
  renewal.mailSent = true;
  renewal.mailSentDate = new Date();
  renewal.requestEmailSubject = subject;
  renewal.requestEmailBody = body;
  renewal.requestedBy = username;
  renewal.requestedDate = new Date();
  await renewal.save();

  // Log activity
  await Activity.create({
    brandId: renewal.brandId,
    brandName: (await Brand.findById(brandId))?.name || 'Unknown',
    action: 'MAIL_SENT',
    description: `Email sent to Route Mobile for renewal ID ${renewal.renewalId}`,
    performedBy: username
  });

  // Update email log if we have its ID
  if (emailLogId) {
    const log = await EmailLog.findById(emailLogId);
    if (log) {
      log.sent = true;
      log.sentAt = new Date();
      log.renewalId = renewal._id;
      await log.save();
    }
  } else {
    // Create a new log entry
    const log = new EmailLog({
      brandId,
      renewalId: renewal._id,
      subject,
      body,
      generatedBy: username,
      sent: true,
      sentAt: new Date()
    });
    await log.save();
  }

  return renewal;
};

/**
 * Mock email sender placeholder (used for direct placeholder triggering)
 */
const sendEmailPlaceholder = async (emailLogId, username) => {
  const log = await EmailLog.findById(emailLogId);
  if (!log) {
    throw new Error('Email log draft not found');
  }

  log.sent = true;
  log.sentAt = new Date();
  await log.save();

  // Run the mark email as sent workflow to trigger the renewal status changes
  return await markEmailAsSent({
    brandId: log.brandId,
    renewalId: log.renewalId,
    subject: log.subject,
    body: log.body,
    emailLogId: log._id,
    username
  });
};

/**
 * Fetches all email log history.
 */
const getEmailHistory = async () => {
  return await EmailLog.find()
    .populate('brandId', 'name clientId rmlUsername')
    .populate('renewalId', 'renewalId status')
    .sort({ createdAt: -1 });
};

module.exports = {
  seedDefaultTemplate,
  getTemplates,
  generateEmail,
  markEmailAsSent,
  sendEmailPlaceholder,
  getEmailHistory
};
