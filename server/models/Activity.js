const mongoose = require('mongoose');

const ActivitySchema = new mongoose.Schema({
  brandId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Brand',
    default: null
  },
  brandName: {
    type: String,
    default: ''
  },
  action: {
    type: String,
    required: true,
    enum: ['CREATE', 'EDIT', 'DELETE', 'RENEWAL_REQUESTED', 'MAIL_SENT', 'RESPONSE_RECEIVED', 'APPROVED', 'COMPLETED', 'CANCELLED']
  },
  description: {
    type: String,
    required: true
  },
  performedBy: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Activity', ActivitySchema);
