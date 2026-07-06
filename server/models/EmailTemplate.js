const mongoose = require('mongoose');

const EmailTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Template name is required'],
    unique: true,
    trim: true
  },
  subject: {
    type: String,
    required: [true, 'Template subject is required'],
    trim: true
  },
  body: {
    type: String,
    required: [true, 'Template body is required']
  },
  variables: {
    type: [String],
    default: ['brandName', 'rmlUsername', 'currentDate', 'currentExpiry', 'requestedBy', 'company', 'supportEmail']
  },
  enabled: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('EmailTemplate', EmailTemplateSchema);
