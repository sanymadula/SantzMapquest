import React, { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./MapView.css";

const makeCircle = (color, glow) => L.divIcon({
  className: "",
  html: `<div style="width:16px;height:16px;background:${color};border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 3px ${color}55,0 2px 10px ${glow};"></div>`,
  iconAnchor: [8, 8], popupAnchor: [0, -12],
});

const startIcon = makeCircle("#22c55e", "rgba(34,197,94,0.6)");
const endIcon   = makeCircle("#ef4444", "rgba(239,68,68,0.6)");
const stepIcon  = makeCircle("#f97316", "rgba(249,115,22,0.8)");

const userIcon = L.divIcon({
  className: "",
  html: `<div class="user-dot"></div>`,
  iconAnchor: [10, 10], popupAnchor: [0, -14],
});

const trafficColors = { 1: "#22c55e", 2: "#f97316", 3: "#ef4444", 4: "#7c2d12" };
const makeTrafficIcon = (sev) => {
  const c = trafficColors[sev] || "#f97316";
  return L.divIcon({
    className: "",
    html: `<div style="width:12px;height:12px;background:${c};border:2px solid #fff;border-radius:3px;box-shadow:0 1px 4px rgba(0,0,0,0.4);"></div>`,
    iconAnchor: [6, 6],
  });
};

const MapView = forwardRef(function MapView({ routeData, userLocation, activeStep, theme }, ref) {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);
  const L_ref        = useRef({
    route: null, startM: null, endM: null,
    stepM: null, userM: null, traffic: [],
  });

  useEffect(() => {
    if (mapRef.current) return;
    const map = L.map(containerRef.current, {
      center: [8.1500, 123.8417],
      zoom: 13, zoomControl: false,
    });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap | Routing © MapQuest", maxZoom: 19,
    }).addTo(map);
    L.control.zoom({ position: "bottomright" }).addTo(map);
    mapRef.current = map;
    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useImperativeHandle(ref, () => ({
    flyTo: (latlng, zoom) => mapRef.current?.flyTo(latlng, zoom || 14, { duration: 1 }),
  }));

  // User location dot
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !userLocation) return;
    const lrs = L_ref.current;
    if (lrs.userM) map.removeLayer(lrs.userM);
    lrs.userM = L.marker([userLocation.lat, userLocation.lng], { icon: userIcon, zIndexOffset: 1000 })
      .bindPopup("<b>📍 Your Location</b>").addTo(map);
  }, [userLocation]);

  // Route drawing
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const lrs = L_ref.current;
    if (lrs.route)  { map.removeLayer(lrs.route);  lrs.route  = null; }
    if (lrs.startM) { map.removeLayer(lrs.startM); lrs.startM = null; }
    if (lrs.endM)   { map.removeLayer(lrs.endM);   lrs.endM   = null; }
    lrs.traffic.forEach(m => map.removeLayer(m)); lrs.traffic = [];

    if (!routeData?.route) return;
    const route = routeData.route;
    const shape = route.shape?.shapePoints;
    if (!shape?.length) return;

    const latlngs = [];
    for (let i = 0; i < shape.length; i += 2) latlngs.push([shape[i], shape[i+1]]);

    const shadow = L.polyline(latlngs, { color: "#7c3400", weight: 12, opacity: 0.3, lineJoin: "round", lineCap: "round" });
    const line   = L.polyline(latlngs, { color: "#f97316", weight: 6,  opacity: 1,   lineJoin: "round", lineCap: "round" });
    lrs.route = L.layerGroup([shadow, line]).addTo(map);

    const locs = route.locations || [];
    if (locs[0]?.latLng) {
      const {lat, lng} = locs[0].latLng;
      lrs.startM = L.marker([lat,lng], { icon: startIcon })
        .bindPopup(`<b>🟢 Start</b><br>${locs[0].adminArea5 || locs[0].street || ""}`).addTo(map);
    }
    if (locs[1]?.latLng) {
      const {lat, lng} = locs[1].latLng;
      lrs.endM = L.marker([lat,lng], { icon: endIcon })
        .bindPopup(`<b>🔴 Destination</b><br>${locs[1].adminArea5 || locs[1].street || ""}`).addTo(map);
    }

    // Traffic incidents
    const incidents = routeData.traffic?.incidents || [];
    incidents.forEach(inc => {
      const lat = inc.lat ?? inc.startLat;
      const lng = inc.lng ?? inc.startLng;
      if (lat == null || lng == null) return;
      const m = L.marker([lat,lng], { icon: makeTrafficIcon(inc.severity) })
        .bindPopup(`<b>⚠ ${inc.shortDesc || "Traffic Incident"}</b><br>${inc.fullDesc || ""}`)
        .addTo(map);
      lrs.traffic.push(m);
    });

    map.fitBounds(line.getBounds(), { padding: [50, 50] });
  }, [routeData]);

  // Step highlight
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const lrs = L_ref.current;
    if (lrs.stepM) { map.removeLayer(lrs.stepM); lrs.stepM = null; }
    if (activeStep < 0 || !routeData?.route) return;
    const mv = routeData.route.legs?.[0]?.maneuvers;
    if (!mv?.[activeStep]) return;
    const {lat, lng} = mv[activeStep].startPoint;
    lrs.stepM = L.marker([lat,lng], { icon: stepIcon })
      .bindPopup(`<b>Step ${activeStep+1}</b><br>${mv[activeStep].narrative}`)
      .addTo(map).openPopup();
    map.flyTo([lat,lng], 16, { duration: 0.8 });
  }, [activeStep, routeData]);

  return <div ref={containerRef} className="map-container" />;
});

export default MapView;
