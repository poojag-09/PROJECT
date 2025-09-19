// backend/routes/products.js
const express = require('express');
const router = express.Router();
const Product = require('../models/Product');

/**
 * GET /api/products
 * Return only published (approved) products to public/admin approved list
 */
router.get('/', async (req, res) => {
  try {
    const products = await Product.find({ published: true }).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    console.error('GET /api/products error:', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

/**
 * GET /api/products/drafts
 * Return vendor drafts that are not yet sent (published: false, sent: false)
 * This is used by VendorPage to show "Your Products" (drafts)
 */
router.get('/drafts', async (req, res) => {
  try {
    const drafts = await Product.find({ published: false, sent: false }).sort({ createdAt: -1 });
    res.json(drafts);
  } catch (err) {
    console.error('GET /api/products/drafts error:', err);
    res.status(500).json({ error: 'Failed to fetch drafts' });
  }
});

/**
 * POST /api/products
 * Vendor creates product draft (published: false, sent:false)
 */
router.post('/', async (req, res) => {
  try {
    const { title, brand, category, price, quantity, imageUrl } = req.body;
    if (!title) return res.status(400).json({ error: 'Title required' });

    const p = new Product({
      title: title.trim(),
      brand: (brand || '').trim(),
      category: (category || '').trim(),
      price: Number(price) || 0,
      quantity: Number(quantity) || 0,
      imageUrl: imageUrl || '',
      published: false,
      sent: false
    });

    await p.save();
    res.status(201).json(p);
  } catch (err) {
    console.error('POST /api/products error:', err);
    res.status(400).json({ error: 'Create product failed' });
  }
});

/**
 * DELETE /api/products/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const p = await Product.findByIdAndDelete(req.params.id);
    if (!p) return res.status(404).json({ error: 'Product not found' });
    res.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/products/:id error:', err);
    res.status(400).json({ error: 'Delete failed' });
  }
});

/**
 * GET /api/products/all  (optional, admin)
 */
router.get('/all', async (req, res) => {
  try {
    const all = await Product.find().sort({ createdAt: -1 });
    res.json(all);
  } catch (err) {
    console.error('GET /api/products/all error:', err);
    res.status(500).json({ error: 'Failed to fetch all products' });
  }
});

module.exports = router;
