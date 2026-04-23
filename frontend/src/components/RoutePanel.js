import React, { useState } from "react";
import axios from "axios";
import "./RoutePanel.css";

const BASE = process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";
const ARROWS = {0:"↑",1:"↑",2:"↗",3:"→",4:"↘",5:"↓",6:"↙",7:"←",8:"↖",9:"↺",10:"↻",11:"↑",12:"🏁",13:"↑",14:"⬆",15:"🚦"};
const OZAMIZ_BOX = "7.9,123.6,8.4,124.1";

function fmtDist(km){ return km<1?`${Math.round(km*1000)} m`:`${km.toFixed(1)} km`; }
function fmtTime(s){ const h=Math.floor(s/3600),m=Math.floor((s%3600)/60); return h>0?`${h}h ${m}m`:`${m} min`; }

export default function RoutePanel({ onResult, onLoading, activeStep, setActiveStep, flyTo, routeData, userLocation }) {
  const [from, setFrom]         = useState("");
  const [to, setTo]             = useState("");
  const [routeType, setRouteType] = useState("fastest");
  const [error, setError]       = useState("");
  const [loading, setLoading]   = useState(false);

  const useMyLocation = () => {
    if (!userLocation) { setError("GPS location not available yet."); return; }
    setFrom(`${userLocation.lat.toFixed(6)},${userLocation.lng.toFixed(6)}`);
    setError("");
  };

  const usePreset = () => {
    setFrom("Ozamiz City, Misamis Occidental, Philippines");
    setTo("Tangub City, Misamis Occidental, Philippines");
    setError("");
  };

  const getRoute = async () => {
    if (!from.trim() || !to.trim()) { setError("Please enter both start and destination."); return; }
    setError(""); setLoading(true); onLoading(true); setActiveStep(-1);
    try {
      const { data: routeRes } = await axios.post(`${BASE}/api/route`, { from: from.trim(), to: to.trim(), routeType });
      if (!routeRes.success) throw new Error(routeRes.error || "Route not found");
      let trafficData = null;
      try {
        const { data: traf } = await axios.get(`${BASE}/api/traffic`, { params: { boundingBox: OZAMIZ_BOX } });
        if (traf.success) trafficData = traf.data;
      } catch(_) {}
      onResult({ ...routeRes.data, traffic: trafficData });
    } catch(e) {
      setError(e.response?.data?.error || e.message || "Could not find route.");
    } finally { setLoading(false); onLoading(false); }
  };

  const route     = routeData?.route;
  const maneuvers = route?.legs?.[0]?.maneuvers || [];
  const incidents = routeData?.traffic?.incidents || [];

  return (
    <div className="rp">
      <div className="rp-top">
        <p className="rp-title">🧭 Get Directions</p>

        <div className="rp-field">
          <label className="rp-label">From</label>
          <div className="rp-input-wrap">
            <input className="rp-input" placeholder="Starting point…" value={from}
              onChange={e => setFrom(e.target.value)} onKeyDown={e => e.key==="Enter" && getRoute()} />
            <button className="rp-loc-btn" onClick={useMyLocation} title="Use my GPS location">📍</button>
          </div>
        </div>

        <div className="rp-field">
          <label className="rp-label">To</label>
          <input className="rp-input" placeholder="Destination…" value={to}
            onChange={e => setTo(e.target.value)} onKeyDown={e => e.key==="Enter" && getRoute()} />
        </div>

        <button className="rp-preset" onClick={usePreset}>
          📌 Quick: Ozamiz City → Tangub City
        </button>

        <div className="rp-modes">
          {[{v:"fastest",icon:"🚗",label:"Fastest"},{v:"shortest",icon:"📏",label:"Shortest"},
            {v:"pedestrian",icon:"🚶",label:"Walk"},{v:"bicycle",icon:"🚴",label:"Bike"}].map(m=>(
            <button key={m.v} className={`rp-mode${routeType===m.v?" active":""}`}
              onClick={()=>setRouteType(m.v)}>
              <span>{m.icon}</span><span>{m.label}</span>
            </button>
          ))}
        </div>

        <button className="rp-go" onClick={getRoute} disabled={loading}>
          {loading ? <><span className="btn-spin"/>Calculating…</> : "Get Directions →"}
        </button>

        {error && <div className="rp-error">⚠ {error}</div>}
      </div>

      {route && (
        <div className="rp-summary">
          <div className="rp-sum-row">
            <span className="rp-time">{fmtTime(route.time)}</span>
            <span className="rp-dist">{fmtDist(route.distance)}</span>
          </div>
          <div className="rp-sum-tags">
            {route.hasTollRoad && <span className="tag tag-warn">💰 Tolls</span>}
            {route.hasHighway  && <span className="tag tag-info">🛣 Highway</span>}
            {incidents.length>0 && <span className="tag tag-danger">⚠ {incidents.length} Incidents</span>}
          </div>
          <div className="rp-sum-locs">
            <span className="dot dot-green"/>
            <span>{route.locations?.[0]?.adminArea5 || "Start"}</span>
            <span className="arr">→</span>
            <span className="dot dot-red"/>
            <span>{route.locations?.[1]?.adminArea5 || "End"}</span>
          </div>
        </div>
      )}

      {incidents.length>0 && (
        <div className="rp-section">
          <p className="rp-sec-title">⚠ Traffic Incidents ({incidents.length})</p>
          {incidents.slice(0,5).map((inc,i)=>(
            <div key={i} className="rp-incident">
              <span className={`inc-sev s${inc.severity||2}`}/>
              <div>
                <p className="inc-desc">{inc.shortDesc||"Traffic Incident"}</p>
                {inc.fullDesc&&<p className="inc-sub">{inc.fullDesc}</p>}
              </div>
            </div>
          ))}
        </div>
      )}

      {maneuvers.length>0 && (
        <div className="rp-section">
          <p className="rp-sec-title">Turn-by-Turn ({maneuvers.length} steps)</p>
          {maneuvers.map((m,i)=>(
            <div key={i} className={`rp-step${activeStep===i?" active":""}`}
              onClick={()=>{ setActiveStep(i); flyTo(m.startPoint.lat, m.startPoint.lng, 16); }}>
              <div className="step-icon">{ARROWS[m.type]||"↑"}</div>
              <div className="step-body">
                <p className="step-text">{m.narrative}</p>
                <div className="step-meta">
                  <span>{fmtDist(m.distance)}</span>
                  <span>{fmtTime(m.time)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
