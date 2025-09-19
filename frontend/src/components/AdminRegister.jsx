// src/components/AdminRegister.jsx
import React, { useState } from "react";
import axios from "axios";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

export default function AdminRegister({ onRegistered }) {
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);

  function change(e) {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  }

  async function submit(e) {
    e.preventDefault();
    // basic client-side validation
    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      return alert("All fields are required.");
    }
    if (!form.email.endsWith("@ajio.com")) {
      return alert("Email must end with @ajio.com");
    }
    if (form.password.length < 6) {
      return alert("Password must be at least 6 characters.");
    }
    if (form.password !== form.confirmPassword) {
      return alert("Passwords do not match.");
    }

    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/api/admin/register`, form, {
        headers: { "Content-Type": "application/json" }
      });
      alert("Registered successfully. Please login.");
      if (onRegistered) onRegistered();
    } catch (err) {
      // show helpful error messages
      const serverMsg = err?.response?.data?.error || err?.response?.data?.message;
      const msg = serverMsg || err.message || "Registration failed";
      console.error("Register error:", err);
      alert("Register failed: " + msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ maxWidth: 420, margin: "20px auto" }} className="card">
      <h3>Admin Register</h3>
      <form onSubmit={submit} style={{ display: "grid", gap: 8 }}>
        <label>
          Name
          <input name="name" value={form.name} onChange={change} className="input" />
        </label>
        <label>
          Email (must end with @ajio.com)
          <input name="email" value={form.email} onChange={change} className="input" />
        </label>
        <label>
          Password
          <input name="password" type="password" value={form.password} onChange={change} className="input" />
        </label>
        <label>
          Confirm Password
          <input name="confirmPassword" type="password" value={form.confirmPassword} onChange={change} className="input" />
        </label>

        <div style={{ display: "flex", gap: 8 }}>
          <button type="submit" className="button" disabled={loading}>
            {loading ? "Registering..." : "Register"}
          </button>
          <button type="button" className="button secondary" onClick={() => setForm({ name: "", email: "", password: "", confirmPassword: "" })}>
            Clear
          </button>
        </div>
      </form>
    </div>
  );
}
