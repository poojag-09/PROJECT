// backend/models/Request.js
const mongoose = require('mongoose');

const ProductSubSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', default: null },
  title: { type: String, default: "" },
  brand: { type: String, default: "" },
  category: { type: String, default: "" },
  price: { type: Number, default: 0 },
  quantity: { type: Number, default: 0 },
  imageUrl: { type: String, default: "" }, // <-- ensure this exists
  status: { type: String, enum: ['pending', 'accepted', 'rejected'], default: 'pending' },
  sellingPrice: { type: Number, default: null }
}, { _id: true });

const RequestSchema = new mongoose.Schema({
  vendorName: { type: String, default: "" },
  vendorEmail: { type: String, default: "" },
  message: { type: String, default: "" },
  products: [ProductSubSchema]
}, { timestamps: true });

module.exports = mongoose.model('Request', RequestSchema);
