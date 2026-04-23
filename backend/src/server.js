require("dotenv").config();
const express = require("express");
const axios   = require("axios");
const cors    = require("cors");

const app     = express();
const PORT    = process.env.PORT || 5000;
const KEY     = process.env.MAPQUEST_API_KEY;
const MQ      = "https://www.mapquestapi.com";

app.use(cors());
app.use(express.json());

/* ── Route (with full shape for polyline) ── */
app.post("/api/route", async (req, res) => {
  const { from, to, routeType = "fastest" } = req.body;
  if (!from || !to) return res.status(400).json({ success: false, error: "from and to are required" });
  try {
    const r = await axios.get(`${MQ}/directions/v2/route`, {
      params: {
        key: KEY, from, to, routeType,
        narrativeType: "text", unit: "k",
        fullShape: true, shapeFormat: "raw",
        generalize: 0, outFormat: "json",
        routeArcTolerance: 0.00001,
      },
    });
    const info = r.data?.info;
    if (info?.statuscode && info.statuscode !== 0) {
      return res.status(400).json({ success: false, error: info.messages?.[0] || "Route not found" });
    }
    res.json({ success: true, data: r.data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/* ── Geocode single address → lat/lng ── */
app.get("/api/geocode", async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ success: false, error: "q is required" });
  try {
    const r = await axios.get(`${MQ}/geocoding/v1/address`, {
      params: { key: KEY, location: q, outFormat: "json", maxResults: 5 },
    });
    res.json({ success: true, data: r.data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

/* ── Traffic incidents along a bounding box ── */
app.get("/api/traffic", async (req, res) => {
  // bounding box: minLat,minLng,maxLat,maxLng
  const { boundingBox } = req.query;
  if (!boundingBox) return res.status(400).json({ success: false, error: "boundingBox required" });
  try {
    const r = await axios.get(`${MQ}/traffic/v2/incidents`, {
      params: {
        key: KEY,
        boundingBox,
        filters: "incidents,construction,events",
        outFormat: "json",
      },
    });
    res.json({ success: true, data: r.data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

app.get("/", (_, res) => res.json({ status: "SantzMapquest v3 ✓" }));
app.listen(PORT, () => console.log(`✅  Backend → http://localhost:${PORT}`));
