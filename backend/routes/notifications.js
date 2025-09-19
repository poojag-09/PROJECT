// backend/routes/notifications.js
const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');

/**
 * GET /api/notifications
 * Query by vendorEmail or vendorName:
 * /api/notifications?vendorEmail=you@example.com
 */
router.get('/', async (req, res) => {
  try {
    const { vendorEmail, vendorName } = req.query;
    const filter = {};
    if (vendorEmail) filter.vendorEmail = vendorEmail;
    if (vendorName && !vendorEmail) filter.vendorName = vendorName;
    const list = await Notification.find(filter).sort({ createdAt: -1 });
    res.json(list);
  } catch (err) {
    console.error('GET /api/notifications error:', err);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

/**
 * PUT /api/notifications/:id/read
 * Mark notification read
 */
router.put('/:id/read', async (req, res) => {
  try {
    const n = await Notification.findById(req.params.id);
    if (!n) return res.status(404).json({ error: 'Notification not found' });
    n.read = true;
    await n.save();
    res.json({ success: true });
  } catch (err) {
    console.error('PUT /api/notifications/:id/read error:', err);
    res.status(400).json({ error: 'Mark read failed' });
  }
});

module.exports = router;
