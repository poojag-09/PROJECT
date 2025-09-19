// frontend/src/components/HistoryPanel.jsx
import React, { useEffect, useState } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

export default function HistoryPanel({ vendorEmail, vendorName, admin = false, title = "History", max = 100, authToken }) {
  // vendorEmail OR vendorName for vendor; admin flag for admin history
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  async function fetchHistory() {
    try {
      setLoading(true);
      if (admin) {
        const res = await axios.get(`${API_BASE}/api/history/admin`);
        setItems(res.data || []);
      } else {
        const params = vendorEmail ? { vendorEmail } : vendorName ? { vendorName } : {};
        if (!params.vendorEmail && !params.vendorName) {
          setItems([]);
          setLoading(false);
          return;
        }
        const res = await axios.get(`${API_BASE}/api/history/vendor`, { params });
        setItems(res.data || []);
      }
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
  }, [vendorEmail, vendorName, admin]);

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
          {items.map(it => (
            <div key={it._id} className="notification" style={{ padding: 12, borderRadius: 8, background: "#fff", boxShadow: "0 1px 0 rgba(0,0,0,0.03) inset" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontWeight: 700 }}>
                    {it.eventType?.replace("_", " ").replace(/\b\w/g, c => c.toUpperCase()) || "Event"}
                    {it.actorType ? ` — ${it.actorType === "vendor" ? "Vendor" : "Admin"}` : ""}
                  </div>
                  <div className="small" style={{ marginTop: 6, color: "#374151" }}>{it.message}</div>
                </div>

                <div style={{ textAlign: "right" }}>
                  <div className="small" style={{ color: "#6b7280" }}>{new Date(it.createdAt).toLocaleString()}</div>
                  {it.eventType === "product_accepted" && it.meta?.sellingPrice && (
                    <div className="badge" style={{ marginTop: 8 }}>{`Selling: ₹${it.meta.sellingPrice}`}</div>
                  )}
                </div>
              </div>
            </div>
          )).slice(0, max)}
        </div>
      )}
    </div>
  );
}
