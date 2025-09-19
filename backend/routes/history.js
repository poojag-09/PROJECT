// backend/routes/history.js
const express = require("express");
const router = express.Router();
const History = require("../models/History");

// GET vendor history by email or name
// /api/history/vendor?vendorEmail=... OR /api/history/vendor?vendorName=...
router.get("/vendor", async (req, res) => {
  try {
    const { vendorEmail, vendorName, limit = 100 } = req.query;
    const q = {};
    if (vendorEmail) q.vendorEmail = vendorEmail;
    if (vendorName) q.vendorName = vendorName;
    if (!vendorEmail && !vendorName) return res.status(400).json({ error: "Provide vendorEmail or vendorName" });

    const hist = await History.find(q).sort({ createdAt: -1 }).limit(Number(limit));
    res.json(hist);
  } catch (err) {
    console.error("GET /api/history/vendor error:", err);
    res.status(500).json({ error: "Could not fetch history" });
  }
});

// GET admin history (all)
router.get("/admin", async (req, res) => {
  try {
    const { limit = 200 } = req.query;
    const hist = await History.find({}).sort({ createdAt: -1 }).limit(Number(limit));
    res.json(hist);
  } catch (err) {
    console.error("GET /api/history/admin error:", err);
    res.status(500).json({ error: "Could not fetch history" });
  }
});

module.exports = router;
