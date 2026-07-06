const mongoose = require('mongoose');
const { calculateStatus } = require('../utils/statusCalc');

const BrandSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Brand name is required'],
    trim: true
  },
  clientId: {
    type: String,
    required: [true, 'Client ID is required'],
    unique: true,
    trim: true
  },
  provider: {
    type: String,
    required: [true, 'Provider is required'],
    trim: true,
    default: 'Route Mobile'
  },
  rmlUsername: {
    type: String,
    required: [true, 'RML Username is required'],
    trim: true
  },
  primaryToken: {
    type: String,
    trim: true,
    default: ''
  },
  secondaryToken: {
    type: String,
    trim: true,
    default: ''
  },
  primaryExpiry: {
    type: Date,
    default: null
  },
  secondaryExpiry: {
    type: Date,
    default: null
  },
  status: {
    type: String,
    enum: ['Healthy', 'Expiring Soon', 'Expired', 'Inactive'],
    default: 'Healthy'
  },
  notes: {
    type: String,
    default: ''
  },
  latestRenewal: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Renewal',
    default: null
  },
  ignoredForRenewal: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Pre-save hook to calculate status before storing
BrandSchema.pre('save', function(next) {
  this.status = calculateStatus(this);
  next();
});

module.exports = mongoose.model('Brand', BrandSchema);
