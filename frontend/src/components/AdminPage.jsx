import React, { useEffect, useState } from "react";
import axios from "axios";

const API_BASE = "http://localhost:5000"; // keep while testing

// Local HistoryPanel included so you don't need an extra file
function HistoryPanel({ admin = false, title = "History", max = 100 }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  async function fetchHistory() {
    try {
      setLoading(true);
      if (admin) {
        const res = await axios.get(`${API_BASE}/api/history/admin`);
        setItems(res.data || []);
      } else {
        setItems([]);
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
  }, [admin]);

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
                </div>
                <div style={{ textAlign: "right" }}>
                  <div className="small" style={{ color: "#6b7280" }}>{new Date(it.createdAt).toLocaleString()}</div>
                  {it.eventType === "product_accepted" && (it.meta?.sellingPrice || it.meta?.sellingPrice === 0) && (
                    <div className="badge" style={{ marginTop: 8 }}>{`Selling: ₹${it.meta.sellingPrice}`}</div>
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

export default function AdminPage() {
  const [mode, setMode] = useState("login"); // login | register | dashboard
  const [loginForm, setLoginForm] = useState({ name: "", password: "" });
  const [regForm, setRegForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [token, setToken] = useState(localStorage.getItem("admin_token") || "");
  const [requests, setRequests] = useState([]);
  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [inline, setInline] = useState({}); // { [productSubId]: { sellingPrice, brand } }

  useEffect(() => {
    if (token) {
      localStorage.setItem("admin_token", token);
      fetchRequests();
      fetchProductsList();
      setMode("dashboard");
    } else {
      localStorage.removeItem("admin_token");
      setRequests([]);
      setProductsList([]);
      setMode("login");
    }
    // eslint-disable-next-line
  }, [token]);

  function getAuthHeaders() {
    const t = token || localStorage.getItem("admin_token");
    return t ? { Authorization: `Bearer ${t}` } : {};
  }

  function showServerError(err, fallback = "Action failed") {
    const serverMsg = err?.response?.data?.error || err?.response?.data?.message;
    const msg = serverMsg || err.message || fallback;
    alert(msg);
  }

  // Register
  async function handleRegister(e) {
    e.preventDefault();
    try {
      setLoading(true);
      await axios.post(`${API_BASE}/api/admin/register`, regForm, { headers: { "Content-Type": "application/json" } });
      alert("Registered. Please login.");
      setRegForm({ name: "", email: "", password: "", confirmPassword: "" });
      setMode("login");
    } catch (err) {
      showServerError(err, "Register failed");
    } finally {
      setLoading(false);
    }
  }

  // Login by name+password
  async function handleLogin(e) {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await axios.post(
        `${API_BASE}/api/admin/login`,
        { name: loginForm.name, password: loginForm.password },
        { headers: { "Content-Type": "application/json" } }
      );
      const t = res?.data?.token;
      if (!t) return alert("Login failed: no token returned");
      setToken(t);
      setLoginForm({ name: "", password: "" });
    } catch (err) {
      showServerError(err, "Login failed");
    } finally {
      setLoading(false);
    }
  }

  // Fetch requests
  async function fetchRequests() {
    try {
      const res = await axios.get(`${API_BASE}/api/requests`, { headers: getAuthHeaders() });
      setRequests(res.data || []);
      // initialize inline for pending items
      const nextInline = {};
      (res.data || []).forEach((req) => {
        (req.products || []).forEach((p) => {
          const id = p._id || p.productId;
          if (!p.status || p.status === "pending") {
            nextInline[id] = { sellingPrice: p.sellingPrice ?? "", brand: p.brand || "" };
          }
        });
      });
      setInline(nextInline);
    } catch (err) {
      showServerError(err, "Could not fetch requests");
    }
  }

  // Fetch published products
  async function fetchProductsList() {
    try {
      const res = await axios.get(`${API_BASE}/api/products`);
      setProductsList(res.data || []);
    } catch (err) {
      console.error("Could not fetch products", err);
    }
  }

  function setInlineValue(productSubId, field, value) {
    setInline((prev) => ({ ...prev, [productSubId]: { ...(prev[productSubId] || {}), [field]: value } }));
  }

  // Accept/Reject action (uses inline fields)
  async function decide(requestId, productId, decision) {
    try {
      const payload = { decision };
      if (decision === "accepted") {
        const data = inline[productId] || {};
        const sellingPrice = Number(data.sellingPrice);
        if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) return alert("Provide a valid selling price in the field.");
        payload.sellingPrice = sellingPrice;
        if (data.brand && typeof data.brand === "string") payload.brand = data.brand;
      }

      await axios.put(`${API_BASE}/api/requests/${requestId}/product/${productId}`, payload, {
        headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
      });

      // refresh after decision
      await fetchRequests();
      await fetchProductsList();
    } catch (err) {
      showServerError(err, "Action failed");
    }
  }

  function logout() {
    setToken("");
    setMode("login");
    alert("Logged out");
  }

  // Render login/register
  if (!token && (mode === "login" || mode === "register")) {
    return (
      <div className="login-box card" style={{ maxWidth: 520, margin: "24px auto" }}>
        <h2>{mode === "login" ? "Admin Login" : "Admin Register"}</h2>

        {mode === "register" ? (
          <form onSubmit={handleRegister} style={{ marginTop: 12 }}>
            <div style={{ marginBottom: 8 }}>
              <label className="small">Name</label>
              <input className="input" value={regForm.name} onChange={(e) => setRegForm({ ...regForm, name: e.target.value })} />
            </div>

            <div style={{ marginBottom: 8 }}>
              <label className="small">Email</label>
              <input className="input" value={regForm.email} onChange={(e) => setRegForm({ ...regForm, email: e.target.value })} />
            </div>

            <div style={{ marginBottom: 8 }}>
              <label className="small">Password</label>
              <input className="input" type="password" value={regForm.password} onChange={(e) => setRegForm({ ...regForm, password: e.target.value })} />
            </div>

            <div style={{ marginBottom: 8 }}>
              <label className="small">Confirm Password</label>
              <input className="input" type="password" value={regForm.confirmPassword} onChange={(e) => setRegForm({ ...regForm, confirmPassword: e.target.value })} />
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button className="button" type="submit" disabled={loading}>
                {loading ? "Registering..." : "Register"}
              </button>
              <button type="button" className="button secondary" onClick={() => setMode("login")}>
                Back to Login
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleLogin} style={{ marginTop: 12 }}>
            <div style={{ marginBottom: 8 }}>
              <label className="small">Name</label>
              <input className="input" value={loginForm.name} onChange={(e) => setLoginForm({ ...loginForm, name: e.target.value })} />
            </div>

            <div style={{ marginBottom: 8 }}>
              <label className="small">Password</label>
              <input className="input" type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} />
            </div>

            <div style={{ display: "flex", gap: 8 }}>
              <button className="button" type="submit" disabled={loading}>
                {loading ? "Logging in..." : "Login"}
              </button>
              <button type="button" className="button secondary" onClick={() => setMode("register")}>
                Register
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  // Dashboard render
  return (
    <div>
      <div className="row" style={{ justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
        <h2>Admin Dashboard</h2>
        <div>
          <button
            className="button secondary"
            onClick={() => {
              fetchRequests();
              fetchProductsList();
            }}
          >
            Refresh
          </button>
          <button className="button secondary" onClick={logout} style={{ marginLeft: 8 }}>
            Logout
          </button>
        </div>
      </div>

      <div className="row" style={{ gap: 16 }}>
        <div style={{ flex: 2 }}>
          <div>
            {requests.length === 0 && <div className="card">No requests yet</div>}
            {requests.map((req) => (
              <div key={req._id} className="card" style={{ marginBottom: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>Vendor: {req.vendorName}</div>
                    <div className="small" style={{ color: "#6b7280" }}>
                      Sent at: {new Date(req.createdAt).toLocaleString()}
                    </div>
                    {req.message && <div className="small" style={{ marginTop: 6 }}>{req.message}</div>}
                  </div>
                </div>

                <div style={{ marginTop: 8 }}>
                  {req.products.map((p) => {
                    const pid = p._id || p.productId;
                    const inp = inline[pid] || { sellingPrice: p.sellingPrice || "", brand: p.brand || "" };
                    return (
                      <div key={pid} className="req-product" style={{ padding: "8px 0", borderTop: "1px solid #eee", display: "flex", gap: 12, alignItems: "flex-start" }}>
                        {/* thumbnail */}
                        <div style={{ width: 110, minWidth: 110, height: 110, borderRadius: 8, overflow: "hidden", background: "#fff", boxShadow: "0 0 0 1px #f3f4f6 inset" }}>
                          <img src={p.imageUrl || "https://via.placeholder.com/300x300?text=No+Image"} alt={p.title} style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }} />
                        </div>

                        {/* details + controls (stacked to avoid overlap) */}
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                          <div>
                            <div style={{ fontWeight: 600 }}>{p.title}</div>
                            <div className="small" style={{ color: "#6b7280", marginTop: 6 }}>{p.brand} • Qty {p.quantity}</div>
                            <div className="small" style={{ marginTop: 6 }}>Vendor price: ₹{p.price}</div>
                          </div>

                          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", marginTop: 6 }}>
                            <input
                              className="input"
                              style={{ width: 120 }}
                              placeholder="Selling ₹"
                              value={inp.sellingPrice}
                              onChange={(e) => setInlineValue(pid, "sellingPrice", e.target.value)}
                            />
                            <input
                              className="input"
                              style={{ width: 160 }}
                              placeholder="Brand (optional)"
                              value={inp.brand}
                              onChange={(e) => setInlineValue(pid, "brand", e.target.value)}
                            />

                            {(!p.status || p.status === "pending") ? (
                              <>
                                <button className="button" onClick={() => decide(req._id, pid, "accepted")}>Accept</button>
                                <button className="button secondary" onClick={() => decide(req._id, pid, "rejected")}>Reject</button>
                              </>
                            ) : (
                              <div style={{ marginLeft: "auto", textAlign: "right" }}>
                                <div className={"badge " + (p.status || "pending")}>{(p.status || "pending").toUpperCase()}</div>
                                {p.sellingPrice && <div className="small" style={{ marginTop: 6, color: "#065f46" }}>Selling: ₹{p.sellingPrice}</div>}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ flex: 3 }}>
          <div className="card">
            <h3>Approved Products</h3>
            <div className="product-grid">
              {productsList.map((p) => (
                <div key={p._id} className="product-card card" style={{ padding: 12 }}>
                  <div style={{ width: "100%", height: 220, overflow: "hidden", borderRadius: 8 }}>
                    <img src={p.imageUrl || "https://via.placeholder.com/600x400"} alt={p.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                  </div>
                  <div style={{ marginTop: 8 }}>
                    <div className="title">{p.title}</div>
                    <div className="small">{p.brand} • {p.category || '-'}</div>
                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 6 }}>
                      <div className="price">₹{p.price}</div>
                      <div className="small">Qty: {p.quantity || 0}</div>
                    </div>
                  </div>
                </div>
              ))}
              {productsList.length === 0 && <div className="center" style={{ padding: 20 }}>No approved products yet</div>}
            </div>

            {/* Admin history */}
            <HistoryPanel admin={true} title="Admin History" />
          </div>
        </div>
      </div>
    </div>
  );
}
