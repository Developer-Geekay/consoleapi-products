const mongoose = require('mongoose');

const PageVisitSchema = new mongoose.Schema(
  {
    path: {
      type: String,
      required: true,
      index: true,
      trim: true,
    },
    fullUrl: {
      type: String,
      trim: true,
    },
    referrer: {
      type: String,
      default: '',
      trim: true,
    },
    userAgent: {
      type: String,
      default: '',
    },
    ip: {
      type: String,
      default: '',
      index: true,
    },
    deviceType: {
      type: String,
      enum: ['Desktop', 'Mobile', 'Tablet', 'Bot'],
      default: 'Desktop',
    },
    browser: {
      type: String,
      default: 'Unknown',
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for deduplication and queries
PageVisitSchema.index({ ip: 1, path: 1, timestamp: -1 });

module.exports = mongoose.models.PageVisit || mongoose.model('PageVisit', PageVisitSchema);
