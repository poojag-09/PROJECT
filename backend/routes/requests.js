// backend/routes/requests.js
const express = require("express");
const router = express.Router();
const Request = require("../models/Request");
const Product = require("../models/Product");
const Notification = require("../models/Notification");

// create a new vendor request (keeps vendor products as subdocs)
router.post("/", async (req, res) => {
  try {
    const payload = req.body;
    const r = new Request(payload);
    await r.save();
    return res.status(201).json(r);
  } catch (err) {
    console.error("POST /api/requests error:", err);
    return res.status(500).json({ error: "Failed to create request" });
  }
});

// get all requests (admin)
router.get("/", async (req, res) => {
  try {
    const requests = await Request.find().sort({ createdAt: -1 }).lean();
    return res.json(requests);
  } catch (err) {
    console.error("GET /api/requests error:", err);
    return res.status(500).json({ error: "Failed to fetch requests" });
  }
});

// endpoint to accept/reject a single sub-product inside a request
router.put("/:requestId/product/:productSubId", async (req, res) => {
  const { requestId, productSubId } = req.params;
  const { decision, sellingPrice, brand } = req.body;

  if (!["accepted", "rejected"].includes(decision)) {
    return res.status(400).json({ error: "decision must be 'accepted' or 'rejected'" });
  }

  try {
    const requestDoc = await Request.findById(requestId);
    if (!requestDoc) return res.status(404).json({ error: "Request not found" });

    // find the product subdoc
    const p = requestDoc.products.id(productSubId);
    if (!p) return res.status(404).json({ error: "Product not found in request" });

    // update status
    p.status = decision;

    // if admin provided brand, update subdoc brand
    if (brand) p.brand = brand;

    // if accepted: create or update a Product document and copy imageUrl
    if (decision === "accepted") {
      if (!sellingPrice && sellingPrice !== 0) {
        return res.status(400).json({ error: "sellingPrice required for accepted products" });
      }
      p.sellingPrice = Number(sellingPrice);

      // If productSub has a productId reference, update that product, otherwise create new
      let savedProduct = null;
      if (p.productId) {
        // update existing Product doc
        savedProduct = await Product.findByIdAndUpdate(
          p.productId,
          {
            title: p.title,
            brand: p.brand,
            category: p.category,
            price: Number(p.sellingPrice), // published price should be sellingPrice
            quantity: p.quantity,
            imageUrl: p.imageUrl || "",
            published: true,
          },
          { new: true, runValidators: true, upsert: true }
        );
      } else {
        // create new Product record (approved/published)
        const newProd = new Product({
          title: p.title,
          brand: p.brand,
          category: p.category,
          price: Number(p.sellingPrice),
          quantity: p.quantity,
          imageUrl: p.imageUrl || "",
          published: true,
        });
        savedProduct = await newProd.save();
      }

      // attach reference in request subdoc
      p.productId = savedProduct._id;

      // create vendor notification
      await Notification.create({
        vendorName: requestDoc.vendorName,
        vendorEmail: requestDoc.vendorEmail,
        requestId: requestDoc._id,
        productId: p.productId,
        message: `Your product "${p.title}" was accepted. Selling price: ₹${p.sellingPrice}.`,
        status: "accepted",
        read: false,
        actorType: "admin",
        eventType: "product_accepted",
        meta: { sellingPrice: p.sellingPrice }
      });
    } else {
      // rejected: create notification for vendor
      await Notification.create({
        vendorName: requestDoc.vendorName,
        vendorEmail: requestDoc.vendorEmail,
        requestId: requestDoc._id,
        productId: p.productId || null,
        message: `Your product "${p.title}" was rejected by admin.`,
        status: "rejected",
        read: false,
        actorType: "admin",
        eventType: "product_rejected",
      });
    }

    await requestDoc.save();

    // return fresh request object
    const updated = await Request.findById(requestId).lean();
    return res.json({ success: true, request: updated });
  } catch (err) {
    console.error("PUT /api/requests/:id/product/:id error:", err);
    return res.status(500).json({ error: "Failed to update product decision" });
  }
});

module.exports = router;
