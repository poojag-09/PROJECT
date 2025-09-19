// backend/models/History.js
const mongoose = require("mongoose");

const HistorySchema = new mongoose.Schema({
  // who initiated: "vendor" or "admin"
  actorType: { type: String, enum: ["vendor", "admin"], required: true },
  actorName: { type: String, default: "" },
  actorEmail: { type: String, default: "" },

  // event kind: "request_sent", "product_accepted", "product_rejected", "product_created", etc.
  eventType: { type: String, required: true },
  // human readable message
  message: { type: String, default: "" },

  // related references
  vendorName: { type: String, default: "" },
  vendorEmail: { type: String, default: "" },
  requestId: { type: mongoose.Schema.Types.ObjectId, ref: "Request", default: null },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", default: null }, // public product (if created/updated)
  requestProductId: { type: mongoose.Schema.Types.ObjectId, default: null }, // subdoc id inside Request

  // optional metadata
  meta: { type: mongoose.Schema.Types.Mixed, default: {} }
}, { timestamps: true });

module.exports = mongoose.model("History", HistorySchema);