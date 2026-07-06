const mongoose = require('mongoose');

const EmailLogSchema = new mongoose.Schema({
  brandId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Brand',
    required: [true, 'Brand reference is required'],
    index: true
  },
  renewalId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Renewal',
    default: null,
    index: true
  },
  subject: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  generatedBy: {
    type: String,
    required: true
  },
  generatedAt: {
    type: Date,
    default: Date.now
  },
  sent: {
    type: Boolean,
    default: false
  },
  sentAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('EmailLog', EmailLogSchema);
