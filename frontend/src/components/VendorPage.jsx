import React, { useEffect, useState } from "react";
import axios from "axios";

const API_BASE = "http://localhost:5000"; // keep hardcoded while debugging

// Simple HistoryPanel component (vendor-specific)
function HistoryPanel({ vendorEmail, vendorName, title = "History", max = 200 }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  async function fetchHistory() {
    try {
      setLoading(true);
      const params = vendorEmail ? { vendorEmail } : vendorName ? { vendorName } : {};
      if (!params.vendorEmail && !params.vendorName) {
        setItems([]);
        return;
      }
      const res = await axios.get(`${API_BASE}/api/history/vendor`, { params });
      setItems(res.data || []);
    } catch (err) {
      console.error("fetchHistory error", err);
      setItems([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchHistory();
    // eslint-disable-next-line
  }, [vendorEmail, vendorName]);

  return (
    <div className="card" style={{ marginTop: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <h4 style={{ margin: 0 }}>{title}</h4>
        <div>
          <button className="button secondary" onClick={fetchHistory} disabled={loading}>
            {loading ? "Loading..." : "Refresh"}
          </button>
        </div>
      </div>

      {(!items || items.length === 0) ? (
        <div className="small" style={{ color: "#6b7280" }}>No history</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          {items.slice(0, max).map(it => (
            <div key={it._id} className="notification" style={{ padding: 12, borderRadius: 8, background: "#fff" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {it.eventType?.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase()) || "Event"}
                    {it.actorType ? ` — ${it.actorType === "vendor" ? "Vendor" : "Admin"}` : ""}
                  </div>
                  <div className="small" style={{ marginTop: 6, color: "#374151" }}>{it.message}</div>
                  {it.requestId && <div className="small" style={{ marginTop: 6, color: "#6b7280" }}>Request: {String(it.requestId).slice(0, 8)}</div>}
                </div>

                <div style={{ textAlign: "right" }}>
                  <div className="small" style={{ color: "#6b7280" }}>{new Date(it.createdAt).toLocaleString()}</div>
                  {it.eventType === "product_accepted" && (it.meta?.sellingPrice || it.meta?.sellingPrice === 0) && (
                    <div className="badge" style={{ marginTop: 8 }}>{`Selling: ₹${it.meta.sellingPrice}`}</div>
                  )}
                  {it.eventType === "product_rejected" && (
                    <div className="badge secondary" style={{ marginTop: 8 }}>REJECTED</div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function VendorPage() {
  const [drafts, setDrafts] = useState([]); // vendor drafts (published:false, sent:false)
  const [form, setForm] = useState({ title: "", brand: "", category: "", price: "", quantity: "", imageUrl: "" });
  const [vendorName, setVendorName] = useState("");
  const [vendorEmail, setVendorEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [approvedProducts, setApprovedProducts] = useState([]);

  useEffect(() => {
    // initial load
    fetchDrafts();
    fetchApprovedProducts();
    // eslint-disable-next-line
  }, []);

  // fetch drafts (products with published: false and not removed)
  async function fetchDrafts() {
    try {
      const res = await axios.get(`${API_BASE}/api/products/drafts`);
      setDrafts(res.data || []);
    } catch (e) {
      console.error("Could not load drafts", e);
    }
  }

  // fetch approved (published) products
  async function fetchApprovedProducts() {
    try {
      const res = await axios.get(`${API_BASE}/api/products`);
      setApprovedProducts(res.data || []);
    } catch (e) {
      console.error("Could not load approved products", e);
    }
  }

  // add a draft product (saves as draft on backend)
  async function addProduct(e) {
    e.preventDefault();
    if (!form.title || !form.brand || !form.price) {
      alert("Fill Title, Brand and Price");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        title: form.title,
        brand: form.brand,
        category: form.category,
        price: Number(form.price) || 0,
        quantity: Number(form.quantity) || 0,
        imageUrl: form.imageUrl || ""
      };
      const res = await axios.post(`${API_BASE}/api/products`, payload, { headers: { "Content-Type": "application/json" } });
      setDrafts(prev => [res.data, ...prev]);
      setForm({ title: "", brand: "", category: "", price: "", quantity: "", imageUrl: "" });
      alert("Product saved as draft");
    } catch (e) {
      console.error("Add product failed", e);
      alert("Add failed");
    } finally {
      setLoading(false);
    }
  }

  // delete a draft
  async function deleteDraft(id) {
    if (!window.confirm("Delete draft?")) return;
    try {
      await axios.delete(`${API_BASE}/api/products/${id}`);
      setDrafts(prev => prev.filter(d => d._id !== id));
    } catch (e) {
      console.error("Delete draft failed", e);
      alert("Delete failed");
    }
  }

  // send all drafts to admin
  async function sendToAdmin() {
    if (drafts.length === 0) {
      alert("No drafts to send");
      return;
    }
    if (!vendorName || !vendorEmail) {
      alert("Vendor name and vendor email are required before sending.");
      return;
    }

    // Build product payloads from drafts
    const payloadProducts = drafts.map(d => ({
      productId: d._id,
      title: d.title,
      brand: d.brand,
      category: d.category,
      price: d.price,
      quantity: d.quantity,
      imageUrl: d.imageUrl || ""
    }));

    const payload = {
      vendorName: vendorName.trim(),
      vendorEmail: vendorEmail.trim(),
      products: payloadProducts,
      message: "Vendor product list"
    };

    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/api/requests`, payload, { headers: { "Content-Type": "application/json" } });
      if (res.status === 201 || res.data) {
        alert("Sent to admin");
        // backend should mark drafts as sent; refresh local lists
        await fetchDrafts();
        await fetchApprovedProducts();
        // History panel will auto-refresh via its props when vendorEmail/name change
      } else {
        alert("Sent (no response) — check admin UI");
      }
    } catch (err) {
      console.error("sendToAdmin failed:", err);
      const serverMsg = err?.response?.data?.error || err?.response?.data?.message;
      alert(serverMsg || "Send failed");
    } finally {
      setLoading(false);
    }
  }

  const totalQty = drafts.reduce((s, p) => s + (Number(p.quantity) || 0), 0);

  return (
    <div>
      {/* Top row: vendor info + history */}
      <div className="row" style={{ marginBottom: 16 }}>
        <div className="col card">
          <h2>Vendor Dashboard</h2>
          <p className="small">Add products and send them to admin</p>

          <div className="card" style={{ marginTop: 12 }}>
            <h4>Vendor Info</h4>

            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <div style={{ flex: 1, minWidth: 220 }}>
                <label className="small">Vendor Name</label>
                <input className="input" value={vendorName} onChange={e => setVendorName(e.target.value)} placeholder="Your name" />
              </div>

              <div style={{ flex: 1, minWidth: 220 }}>
                <label className="small">Vendor Email</label>
                <input className="input" value={vendorEmail} onChange={e => setVendorEmail(e.target.value)} placeholder="you@example.com" />
              </div>

              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button className="button" onClick={sendToAdmin} disabled={loading}>{loading ? "Sending..." : "Send to Admin"}</button>
                <button className="button secondary" onClick={() => { fetchDrafts(); fetchApprovedProducts(); }} style={{ marginLeft: 8 }}>Refresh</button>
              </div>
            </div>

            {/* Vendor history */}
            <HistoryPanel vendorEmail={vendorEmail} vendorName={vendorName} title="Vendor History" />
          </div>
        </div>
      </div>

      {/* Main content: Add product + lists */}
      <div className="row" style={{ alignItems: "flex-start", marginBottom: 16 }}>
        <div style={{ flex: 2 }}>
          <div className="card">
            <h3>Add product</h3>
            <form onSubmit={addProduct}>
              <div className="form-grid" style={{ marginTop: 8 }}>
                <div>
                  <label className="small">Title *</label>
                  <input className="input" name="title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
                </div>

                <div>
                  <label className="small">Brand *</label>
                  <input className="input" name="brand" value={form.brand} onChange={e => setForm({ ...form, brand: e.target.value })} />
                </div>

                <div>
                  <label className="small">Category</label>
                  <input className="input" name="category" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} />
                </div>

                <div>
                  <label className="small">Price *</label>
                  <input className="input" name="price" type="number" value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} />
                </div>

                <div>
                  <label className="small">Quantity *</label>
                  <input className="input" name="quantity" type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
                </div>

                <div>
                  <label className="small">Image URL</label>
                  <input className="input" name="imageUrl" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
                </div>
              </div>

              <div style={{ marginTop: 10, display: "flex", gap: 8 }}>
                <button className="button" type="submit" disabled={loading}>{loading ? "Saving..." : "Add product"}</button>
                <button type="button" className="button secondary" onClick={() => setForm({ title: "", brand: "", category: "", price: "", quantity: "", imageUrl: "" })}>Clear</button>
              </div>

              <div className="stats" style={{ marginTop: 12 }}>
                <div className="stat">Total drafts: <strong>{drafts.length}</strong></div>
                <div className="stat">Total quantity: <strong>{totalQty}</strong></div>
              </div>
            </form>
          </div>
        </div>

        <div style={{ flex: 3 }}>
          <div className="card">
            <h3>Your Products</h3>

            <div className="product-grid">
              {drafts.map(p => (
                <div key={p._id} className="product-card card" style={{ padding: 12 }}>
                  <div style={{ width: "100%", height: 220, overflow: "hidden", borderRadius: 8 }}>
                    <img src={p.imageUrl || "https://via.placeholder.com/600x400"} alt={p.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>

                  <div style={{ marginTop: 8 }}>
                    <div className="title">{p.title}</div>
                    <div className="small" style={{ color: "#6b7280" }}>{p.brand} • {p.category || '-'}</div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                      <div className="price">₹{p.price}</div>
                      <div className="small">Qty: {p.quantity || 0}</div>
                    </div>
                    <div style={{ marginTop: 8 }}>
                      <button className="link" onClick={() => deleteDraft(p._id)}>Delete</button>
                    </div>
                  </div>
                </div>
              ))}
              {drafts.length === 0 && <div className="center" style={{ padding: 20 }}>No drafts yet</div>}
            </div>

            <h4 style={{ marginTop: 18 }}>Approved Products</h4>
            <div className="product-grid" style={{ marginTop: 8 }}>
              {approvedProducts.map(p => (
                <div key={p._id} className="product-card card" style={{ padding: 12 }}>
                  <div style={{ width: "100%", height: 220, overflow: "hidden", borderRadius: 8 }}>
                    <img src={p.imageUrl || "https://via.placeholder.com/600x400"} alt={p.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>

                  <div style={{ marginTop: 8 }}>
                    <div className="title">{p.title}</div>
                    <div className="small" style={{ color: "#6b7280" }}>{p.brand} • {p.category || '-'}</div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                      <div>₹{p.price}</div>
                      <div className="small">Qty: {p.quantity || 0}</div>
                    </div>
                  </div>
                </div>
              ))}
              {approvedProducts.length === 0 && <div className="center" style={{ padding: 20 }}>No approved products yet</div>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
