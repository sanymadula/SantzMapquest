import React from "react";
import "./Sidebar.css";
export default function Sidebar({ children }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-scroll">{children}</div>
    </aside>
  );
}
