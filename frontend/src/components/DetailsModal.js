import React, { useState } from "react";
import "./DetailsModal.css";

/* ── Helpers ── */
function fmtDist(km){ return km==null?"—":km<1?`${Math.round(km*1000)} m`:`${km.toFixed(2)} km`; }
function fmtTime(s){  if(s==null)return"—"; const h=Math.floor(s/3600),m=Math.floor((s%3600)/60); return h>0?`${h}h ${m}m`:`${m} min`; }
function safe(v){     return v==null||v===""?"—":String(v); }

function Table({ headers, rows }) {
  if (!rows.length) return <p className="dm-empty">No data available.</p>;
  return (
    <div className="dm-table-wrap">
      <table className="dm-table">
        <thead>
          <tr>{headers.map(h=><th key={h}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row,i)=>(
            <tr key={i}>
              {headers.map(h=><td key={h}>{safe(row[h])}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function DetailsModal({ routeData, onClose }) {
  const [tab, setTab] = useState("summary");

  const route     = routeData?.route;
  const info      = routeData?.info;
  const maneuvers = route?.legs?.[0]?.maneuvers || [];
  const locations = route?.locations || [];
  const incidents = routeData?.traffic?.incidents || [];

  /* ── Table data ── */
  // 1. API Request inputs
  const inputRows = [
    { Field: "From (Input)",        Value: locations[0]?.street ? `${locations[0].street}, ${locations[0].adminArea5}` : locations[0]?.adminArea5 || "—" },
    { Field: "To (Input)",          Value: locations[1]?.street ? `${locations[1].street}, ${locations[1].adminArea5}` : locations[1]?.adminArea5 || "—" },
    { Field: "Route Type",          Value: safe(route?.routeType) },
    { Field: "Units",               Value: "Metric (km)" },
    { Field: "Narrative Type",      Value: "Text" },
    { Field: "Full Shape",          Value: "true" },
    { Field: "API Status Code",     Value: safe(info?.statuscode) },
    { Field: "API Message",         Value: info?.messages?.[0] || "OK" },
  ];

  // 2. Route summary output
  const summaryRows = [
    { Field: "Total Distance",      Value: fmtDist(route?.distance) },
    { Field: "Total Duration",      Value: fmtTime(route?.time) },
    { Field: "Route Type",          Value: safe(route?.routeType) },
    { Field: "Fuel Used (est.)",    Value: route?.fuelUsed!=null?`${route.fuelUsed.toFixed(3)} L`:"—" },
    { Field: "Has Toll Road",       Value: route?.hasTollRoad?"Yes":"No" },
    { Field: "Has Highway",         Value: route?.hasHighway?"Yes":"No" },
    { Field: "Has Unpaved",         Value: route?.hasUnpaved?"Yes":"No" },
    { Field: "Has Bridge",          Value: route?.hasBridge?"Yes":"No" },
    { Field: "Has Tunnel",          Value: route?.hasTunnel?"Yes":"No" },
    { Field: "Has Ferry",           Value: route?.hasFerry?"Yes":"No" },
    { Field: "Shape Points Count",  Value: safe(route?.shape?.shapePoints?.length ? route.shape.shapePoints.length/2 : "—") },
    { Field: "Legs Count",          Value: safe(route?.legs?.length) },
  ];

  // 3. Locations
  const locationRows = locations.map((loc, i) => ({
    "#":            i===0?"Start":"End",
    "Street":       safe(loc.street),
    "City":         safe(loc.adminArea5),
    "County":       safe(loc.adminArea4),
    "State/Region": safe(loc.adminArea3),
    "Country":      safe(loc.adminArea1),
    "Postal Code":  safe(loc.postalCode),
    "Latitude":     loc.latLng?.lat?.toFixed(6) ?? "—",
    "Longitude":    loc.latLng?.lng?.toFixed(6) ?? "—",
    "Type":         safe(loc.type),
    "Quality Code": safe(loc.geocodeQualityCode),
  }));

  // 4. Maneuvers
  const maneuverRows = maneuvers.map((m,i)=>({
    "#":             i+1,
    "Instruction":   safe(m.narrative),
    "Distance":      fmtDist(m.distance),
    "Duration":      fmtTime(m.time),
    "Turn Type":     safe(m.type),
    "Start Lat":     m.startPoint?.lat?.toFixed(6) ?? "—",
    "Start Lng":     m.startPoint?.lng?.toFixed(6) ?? "—",
    "Streets":       Array.isArray(m.streets)?m.streets.join(", "):safe(m.streets),
  }));

  // 5. Traffic incidents
  const trafficRows = incidents.length
    ? incidents.map((inc,i)=>({
        "#":          i+1,
        "Type":       safe(inc.type),
        "Severity":   inc.severity===1?"Low":inc.severity===2?"Moderate":inc.severity===3?"Major":"Critical",
        "Short Desc": safe(inc.shortDesc),
        "Full Desc":  safe(inc.fullDesc),
        "Latitude":   safe(inc.lat ?? inc.startLat),
        "Longitude":  safe(inc.lng ?? inc.startLng),
        "Start Time": safe(inc.startTime),
        "End Time":   safe(inc.endTime),
      }))
    : [];

  const TABS = [
    { id:"summary",   label:"📋 Summary" },
    { id:"inputs",    label:"📥 API Inputs" },
    { id:"locations", label:"📍 Locations" },
    { id:"steps",     label:`🔄 Steps (${maneuverRows.length})` },
    { id:"traffic",   label:`⚠ Traffic (${trafficRows.length})` },
  ];

  const renderContent = () => {
    switch(tab){
      case "summary":   return <Table headers={["Field","Value"]}                                       rows={summaryRows}/>;
      case "inputs":    return <Table headers={["Field","Value"]}                                       rows={inputRows}/>;
      case "locations": return <Table headers={["#","Street","City","County","State/Region","Country","Postal Code","Latitude","Longitude","Type","Quality Code"]} rows={locationRows}/>;
      case "steps":     return <Table headers={["#","Instruction","Distance","Duration","Turn Type","Start Lat","Start Lng","Streets"]} rows={maneuverRows}/>;
      case "traffic":   return trafficRows.length
        ? <Table headers={["#","Type","Severity","Short Desc","Full Desc","Latitude","Longitude","Start Time","End Time"]} rows={trafficRows}/>
        : <p className="dm-empty">No traffic incidents recorded for this route.</p>;
      default: return null;
    }
  };

  return (
    <div className="dm-overlay" onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div className="dm-modal">
        {/* Header */}
        <div className="dm-header">
          <div>
            <h2 className="dm-title">📊 API Details</h2>
            <p className="dm-sub">All inputs & outputs from the MapQuest API request</p>
          </div>
          <button className="dm-close" onClick={onClose}>✕</button>
        </div>

        {/* Tabs */}
        <div className="dm-tabs">
          {TABS.map(t=>(
            <button key={t.id} className={`dm-tab${tab===t.id?" active":""}`} onClick={()=>setTab(t.id)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="dm-content">
          {route ? renderContent() : (
            <div className="dm-no-data">
              <span>🗺</span>
              <p>No route data yet.</p>
              <p className="dm-no-sub">Get directions first, then open this modal to see the full API response.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
