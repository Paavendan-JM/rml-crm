const mongoose = require('mongoose');
const defaults = require('../config/emailConfig');

const EmailConfigSchema = new mongoose.Schema({
  fromEmail: {
    type: String,
    required: true,
    default: defaults.FROM_EMAIL
  },
  toEmail: {
    type: String,
    required: true,
    default: defaults.TO_EMAIL
  },
  ccEmail: {
    type: String,
    default: defaults.CC_EMAIL
  },
  bccEmail: {
    type: String,
    default: defaults.BCC_EMAIL
  },
  checkingEmail: {
    type: String,
    required: true,
    default: defaults.CHECKING_EMAIL
  },
  defaultSignature: {
    type: String,
    default: defaults.DEFAULT_SIGNATURE
  },
  companyName: {
    type: String,
    default: defaults.COMPANY_NAME
  },
  requestPrefix: {
    type: String,
    default: defaults.REQUEST_PREFIX
  },
  subjectPrefix: {
    type: String,
    default: '[TOKEN-RENEWAL]'
  },
  subjectTemplate: {
    type: String,
    default: defaults.SUBJECT_TEMPLATE
  },
  requestTemplate: {
    type: String,
    default: defaults.REQUEST_TEMPLATE
  },
  defaultReplyTo: {
    type: String,
    default: defaults.DEFAULT_REPLY_TO
  },
  rmlTeamName: {
    type: String,
    default: defaults.RML_TEAM_NAME
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('EmailConfig', EmailConfigSchema);
