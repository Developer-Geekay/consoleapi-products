const mongoose = require('mongoose');

// Privacy-friendly first-party page view. No IP address, cookie or full user agent is stored:
// `visitorId` is a salted per-day hash, so visitors can be counted but not identified.
const PageVisitSchema = new mongoose.Schema(
  {
    path: { type: String, required: true, trim: true, maxlength: 200 },
    referrer: { type: String, default: '', trim: true, maxlength: 120 }, // host only
    utmSource: { type: String, default: '', trim: true, maxlength: 80 },
    utmMedium: { type: String, default: '', trim: true, maxlength: 80 },
    utmCampaign: { type: String, default: '', trim: true, maxlength: 80 },
    deviceType: { type: String, enum: ['Desktop', 'Mobile', 'Tablet', 'Bot'], default: 'Desktop' },
    browser: { type: String, default: 'Other', maxlength: 20 },
    visitorId: { type: String, required: true, maxlength: 64 },
    day: { type: String, required: true, index: true }, // YYYY-MM-DD (UTC)
    timestamp: { type: Date, default: Date.now },
  },
  { versionKey: false }
);

PageVisitSchema.index({ visitorId: 1, path: 1, timestamp: -1 });
// Raw page views are only kept for 13 months.
PageVisitSchema.index({ timestamp: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 395 });

module.exports = mongoose.models.PageVisit || mongoose.model('PageVisit', PageVisitSchema);
