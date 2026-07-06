const Renewal = require('../models/Renewal');
const Brand = require('../models/Brand');
const Activity = require('../models/Activity');

// Rigid state transitions graph
const VALID_TRANSITIONS = {
  'Healthy': ['Renewal Requested', 'Cancelled'],
  'Renewal Requested': ['Waiting for RML', 'Token Received', 'Cancelled'],
  'Waiting for RML': ['Token Received', 'Cancelled'],
  'Token Received': ['Pending Approval', 'Approved', 'Cancelled'],
  'Pending Approval': ['Approved', 'Cancelled'],
  'Approved': ['Completed', 'Cancelled'],
  'Completed': [], // Terminal
  'Cancelled': []  // Terminal
};

/**
 * Validates whether a state transition is legal
 */
const checkTransition = (currentStatus, nextStatus) => {
  if (currentStatus === nextStatus) return true;
  
  // Terminal status check
  if (['Completed', 'Cancelled'].includes(currentStatus)) {
    return false;
  }

  // Rules:
  // "Cannot approve unless Token Received"
  if (nextStatus === 'Approved' && !['Token Received', 'Pending Approval'].includes(currentStatus)) {
    return false;
  }

  // "Cannot complete unless Approved"
  if (nextStatus === 'Completed' && currentStatus !== 'Approved') {
    return false;
  }

  // "Cannot receive token before request"
  if (nextStatus === 'Token Received' && !['Healthy', 'Renewal Requested', 'Waiting for RML'].includes(currentStatus)) {
    return false;
  }

  // Verify transition paths
  const allowed = VALID_TRANSITIONS[currentStatus] || [];
  if (allowed.includes(nextStatus)) return true;

  // Let's add fallbacks for flexible workflows
  if (nextStatus === 'Cancelled') return true;
  if (currentStatus === 'Token Received' && nextStatus === 'Pending Approval') return true;
  if (currentStatus === 'Pending Approval' && nextStatus === 'Approved') return true;
  if (currentStatus === 'Renewal Requested' && nextStatus === 'Waiting for RML') return true;
  if (currentStatus === 'Healthy' && nextStatus === 'Renewal Requested') return true;
  if (currentStatus === 'Healthy' && nextStatus === 'Waiting for RML') return true;

  return false;
};

/**
 * Creates a brand activity log entry
 */
const logActivity = async (brandId, brandName, action, description, username) => {
  return await Activity.create({
    brandId,
    brandName,
    action,
    description,
    performedBy: username || 'system'
  });
};

/**
 * Create a new renewal workflow document
 */
const createRenewal = async (brandId, remarks = '', username) => {
  // 1. Prevent duplicate active renewals
  const activeRenewal = await Renewal.findOne({
    brandId,
    status: { $nin: ['Completed', 'Cancelled'] }
  });

  if (activeRenewal) {
    throw new Error('An active renewal process already exists for this brand.');
  }

  // 2. Fetch brand profile details for snapshotting
  const brand = await Brand.findById(brandId);
  if (!brand) {
    throw new Error('Brand client not found.');
  }

  // 3. Create the renewal
  const renewal = new Renewal({
    brandId,
    currentPrimaryToken: brand.primaryToken || '',
    currentSecondaryToken: brand.secondaryToken || '',
    currentPrimaryExpiry: brand.primaryExpiry || null,
    currentSecondaryExpiry: brand.secondaryExpiry || null,
    status: 'Healthy',
    remarks,
    requestedBy: username
  });

  const savedRenewal = await renewal.save();

  // 4. Update the brand to reference this latest renewal
  brand.latestRenewal = savedRenewal._id;
  await brand.save();

  // Log activity
  await logActivity(
    brand._id,
    brand.name,
    'CREATE',
    `Initiated renewal workflow (ID: ${savedRenewal.renewalId}) for brand '${brand.name}'`,
    username
  );

  return savedRenewal;
};

/**
 * Request Renewal (Draft emails, set state)
 */
const requestRenewal = async (id, requestData, username) => {
  const renewal = await Renewal.findById(id).populate('brandId');
  if (!renewal) {
    throw new Error('Renewal not found.');
  }

  const nextStatus = requestData.mailSent ? 'Waiting for RML' : 'Renewal Requested';
  if (!checkTransition(renewal.status, nextStatus)) {
    throw new Error(`Invalid status transition from '${renewal.status}' to '${nextStatus}'.`);
  }

  renewal.status = nextStatus;
  renewal.requestedBy = username;
  renewal.requestedDate = requestData.requestedDate || new Date();
  renewal.requestMethod = requestData.requestMethod || 'MANUAL';
  renewal.requestEmailSubject = requestData.requestEmailSubject || '';
  renewal.requestEmailBody = requestData.requestEmailBody || '';
  
  if (requestData.mailSent) {
    renewal.mailSent = true;
    renewal.mailSentDate = requestData.mailSentDate || new Date();
  }

  if (requestData.remarks) {
    renewal.remarks = requestData.remarks;
  }

  const updatedRenewal = await renewal.save();

  // Log activities
  await logActivity(
    renewal.brandId._id,
    renewal.brandId.name,
    'RENEWAL_REQUESTED',
    `Renewal requested for brand '${renewal.brandId.name}' (Renewal ID: ${renewal.renewalId})`,
    username
  );

  if (renewal.mailSent) {
    await logActivity(
      renewal.brandId._id,
      renewal.brandId.name,
      'MAIL_SENT',
      `Renewal request email sent to Route Mobile for brand '${renewal.brandId.name}'`,
      username
    );
  }

  return updatedRenewal;
};

/**
 * Receive Tokens from Route Mobile
 */
const receiveTokens = async (id, tokenData, username) => {
  const renewal = await Renewal.findById(id).populate('brandId');
  if (!renewal) {
    throw new Error('Renewal not found.');
  }

  const nextStatus = 'Token Received';
  if (!checkTransition(renewal.status, nextStatus)) {
    throw new Error(`Cannot receive token before request. Status is current '${renewal.status}'.`);
  }

  renewal.status = 'Pending Approval'; // Set directly to Pending Approval as it's waiting for approval
  renewal.newPrimaryToken = tokenData.newPrimaryToken || '';
  renewal.newSecondaryToken = tokenData.newSecondaryToken || '';
  renewal.newPrimaryExpiry = tokenData.newPrimaryExpiry || null;
  renewal.newSecondaryExpiry = tokenData.newSecondaryExpiry || null;
  renewal.responseReceived = true;
  renewal.responseReceivedDate = tokenData.responseReceivedDate || new Date();

  if (tokenData.remarks) {
    renewal.remarks = tokenData.remarks;
  }

  const updatedRenewal = await renewal.save();

  await logActivity(
    renewal.brandId._id,
    renewal.brandId.name,
    'RESPONSE_RECEIVED',
    `Received renewed tokens from Route Mobile for brand '${renewal.brandId.name}'`,
    username
  );

  return updatedRenewal;
};

/**
 * Approve Renewal
 */
const approveRenewal = async (id, username) => {
  const renewal = await Renewal.findById(id).populate('brandId');
  if (!renewal) {
    throw new Error('Renewal not found.');
  }

  const nextStatus = 'Approved';
  if (!checkTransition(renewal.status, nextStatus)) {
    throw new Error(`Cannot approve unless Token Received first. Status is '${renewal.status}'.`);
  }

  renewal.status = 'Approved';
  renewal.approvedBy = username;
  renewal.approvedDate = new Date();

  const updatedRenewal = await renewal.save();

  await logActivity(
    renewal.brandId._id,
    renewal.brandId.name,
    'APPROVED',
    `Renewal approved for brand '${renewal.brandId.name}' (Renewal ID: ${renewal.renewalId})`,
    username
  );

  return updatedRenewal;
};

/**
 * Complete Renewal and apply tokens back to Brand client
 */
const completeRenewal = async (id, username) => {
  const renewal = await Renewal.findById(id).populate('brandId');
  if (!renewal) {
    throw new Error('Renewal not found.');
  }

  const nextStatus = 'Completed';
  if (!checkTransition(renewal.status, nextStatus)) {
    throw new Error(`Cannot complete unless Approved first. Status is '${renewal.status}'.`);
  }

  // Update renewal record
  renewal.status = 'Completed';
  renewal.completedDate = new Date();
  const updatedRenewal = await renewal.save();

  // Copy new tokens back to original Brand profile (DO NOT overwrite brand details until this point!)
  const brand = await Brand.findById(renewal.brandId._id);
  if (!brand) {
    throw new Error('Associated Brand client not found.');
  }

  brand.primaryToken = renewal.newPrimaryToken;
  brand.secondaryToken = renewal.newSecondaryToken;
  brand.primaryExpiry = renewal.newPrimaryExpiry;
  brand.secondaryExpiry = renewal.newSecondaryExpiry;
  
  // Brand status will automatically recalculate to 'Healthy' in pre-save hook
  await brand.save();

  await logActivity(
    brand._id,
    brand.name,
    'COMPLETED',
    `Renewal completed. Applied new tokens to brand '${brand.name}'`,
    username
  );

  return updatedRenewal;
};

/**
 * Cancel Renewal workflow
 */
const cancelRenewal = async (id, remarks = '', username) => {
  const renewal = await Renewal.findById(id).populate('brandId');
  if (!renewal) {
    throw new Error('Renewal not found.');
  }

  const nextStatus = 'Cancelled';
  if (!checkTransition(renewal.status, nextStatus)) {
    throw new Error(`Cannot cancel a workflow in terminal state '${renewal.status}'.`);
  }

  renewal.status = 'Cancelled';
  renewal.completedDate = new Date();
  if (remarks) {
    renewal.remarks = remarks;
  }

  const updatedRenewal = await renewal.save();

  await logActivity(
    renewal.brandId._id,
    renewal.brandId.name,
    'CANCELLED',
    `Renewal workflow cancelled for brand '${renewal.brandId.name}' (Remarks: ${remarks || 'None'})`,
    username
  );

  return updatedRenewal;
};

module.exports = {
  createRenewal,
  requestRenewal,
  receiveTokens,
  approveRenewal,
  completeRenewal,
  cancelRenewal
};
