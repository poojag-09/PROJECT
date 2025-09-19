// src/components/Header.jsx
import React from "react";

export default function Header({ role, setRole }) {
  return (
    <div className="header">
      <div className="left">
        <div className="brand">
          <div className="logo">AJ</div>
          <div>
            <div className="title">Ajio — Vendor Admin</div>
            <div className="small" style={{ color: "var(--muted)" }}>Manage vendor items & approvals</div>
          </div>
        </div>
      </div>

      <div className="actions">
        <div style={{ display: "flex", gap: 8 }}>
          <button className="button" onClick={() => setRole("vendor")} style={{ opacity: role === "vendor" ? 1 : 0.85 }}>
            Vendor
          </button>
          <button className="button secondary" onClick={() => setRole("admin")} style={{ opacity: role === "admin" ? 1 : 0.85 }}>
            Admin
          </button>
        </div>
      </div>
    </div>
  );
}
