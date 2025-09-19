import React, { useState } from "react";
import Header from "./components/Header";
import VendorPage from "./components/VendorPage";
import AdminPage from "./components/AdminPage";

export default function App(){
  const [role, setRole] = useState("vendor"); // vendor | admin
  return (
    <>
      <Header role={role} setRole={setRole} />
      <div className="container">
        {role === "vendor" ? <VendorPage /> : <AdminPage />}
      </div>
    </>
  );
}
