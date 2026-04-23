import React from "react";
import "./NavBar.css";

export default function NavBar({ theme, setTheme, onViewDetails, hasData }) {
  return (
    <nav className="navbar">
      <div className="nav-logo">
        <span className="nav-logo-icon">🗺</span>
        <span className="nav-logo-text">Santz<b>Maps</b></span>
      </div>
      <div className="nav-center">
        <span className="nav-tag">Ozamiz · Tangub · Route Planner</span>
      </div>
      <div className="nav-actions">
        <button
          className={`view-details-btn${hasData ? " has-data" : ""}`}
          onClick={onViewDetails}
          title="View full API request & response details"
        >
          📊 View Details
          {hasData && <span className="vd-dot" />}
        </button>
        <button
          className="theme-toggle"
          onClick={() => setTheme(t => t === "dark" ? "light" : "dark")}
          title="Toggle dark/light mode"
        >
          {theme === "dark" ? "☀️" : "🌙"}
          <span>{theme === "dark" ? "Light" : "Dark"}</span>
        </button>
      </div>
    </nav>
  );
}
