const mongoose = require('mongoose');

const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];

const applicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    company: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, required: true, trim: true, maxlength: 100 },
    status: { type: String, enum: STATUSES, default: 'Applied' },
    location: { type: String, trim: true, maxlength: 100, default: '' },
    jobUrl: { type: String, trim: true, default: '' },
    appliedDate: { type: Date, default: Date.now },
    followUpDate: { type: Date, default: null },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Application', applicationSchema);
module.exports.STATUSES = STATUSES;
