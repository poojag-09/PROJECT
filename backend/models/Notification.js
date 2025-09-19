// backend/models/Notification.js
const mongoose = require('mongoose');

const NotificationSchema = new mongoose.Schema({
  vendorName: { type: String, trim: true, default: "" },
  vendorEmail: { type: String, trim: true, lowercase: true, index: true },
  productSubId: { type: mongoose.Schema.Types.ObjectId },
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'Request' },
  message: { type: String, required: true },
  status: { type: String, enum: ['accepted', 'rejected', 'info'], default: 'info' },
  read: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now }
}, { timestamps: false });

NotificationSchema.index({ vendorEmail: 1, createdAt: -1 });
module.exports = mongoose.model('Notification', NotificationSchema);
