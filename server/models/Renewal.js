const mongoose = require('mongoose');
const crypto = require('crypto');

const RenewalSchema = new mongoose.Schema({
  brandId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Brand',
    required: [true, 'Brand reference is required'],
    index: true
  },
  renewalId: {
    type: String,
    unique: true,
    index: true
  },
  requestedBy: {
    type: String,
    default: ''
  },
  requestedDate: {
    type: Date,
    default: null
  },
  requestMethod: {
    type: String,
    enum: ['MANUAL', 'GMAIL', 'SYSTEM'],
    default: 'MANUAL'
  },
  requestEmailSubject: {
    type: String,
    default: ''
  },
  requestEmailBody: {
    type: String,
    default: ''
  },
  mailSent: {
    type: Boolean,
    default: false
  },
  mailSentDate: {
    type: Date,
    default: null
  },
  responseReceived: {
    type: Boolean,
    default: false
  },
  responseReceivedDate: {
    type: Date,
    default: null
  },
  currentPrimaryToken: {
    type: String,
    default: ''
  },
  currentSecondaryToken: {
    type: String,
    default: ''
  },
  newPrimaryToken: {
    type: String,
    default: ''
  },
  newSecondaryToken: {
    type: String,
    default: ''
  },
  currentPrimaryExpiry: {
    type: Date,
    default: null
  },
  currentSecondaryExpiry: {
    type: Date,
    default: null
  },
  newPrimaryExpiry: {
    type: Date,
    default: null
  },
  newSecondaryExpiry: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: [
      'Healthy',
      'Renewal Requested',
      'Waiting for RML',
      'Token Received',
      'Pending Approval',
      'Approved',
      'Completed',
      'Cancelled'
    ],
    default: 'Healthy',
    index: true
  },
  remarks: {
    type: String,
    default: ''
  },
  approvedBy: {
    type: String,
    default: ''
  },
  approvedDate: {
    type: Date,
    default: null
  },
  completedDate: {
    type: Date,
    default: null
  },
  
  // Future Integrations Placeholders
  gmailThreadId: {
    type: String,
    default: ''
  },
  gmailMessageId: {
    type: String,
    default: ''
  },
  aiParsed: {
    type: Boolean,
    default: false
  },
  aiConfidence: {
    type: Number,
    default: 0
  },
  nextScheduleCheck: {
    type: Date,
    default: null
  },
  notificationSent: {
    type: Boolean,
    default: false
  },
  webhookStatus: {
    type: String,
    enum: ['Pending', 'Sent', 'Failed'],
    default: 'Pending'
  }
}, {
  timestamps: true
});

// Auto-generate a readable Renewal ID (e.g. REN-A5B2C3) before validation
RenewalSchema.pre('validate', function(next) {
  if (!this.renewalId) {
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
    this.renewalId = `REN-${randomHex}`;
  }
  next();
});

module.exports = mongoose.model('Renewal', RenewalSchema);
