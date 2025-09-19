// backend/models/Product.js
const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  brand: { type: String, default: "" },
  category: { type: String, default: "" },
  price: { type: Number, default: 0 },         // vendor/original price
  quantity: { type: Number, default: 0 },
  imageUrl: { type: String, default: "" },
  sellingPrice: { type: Number },              // set by admin on accept
  published: { type: Boolean, default: false },// visible publicly only if true
  sent: { type: Boolean, default: false }      // true once vendor sends to admin
}, { timestamps: true });

module.exports = mongoose.model('Product', ProductSchema);
