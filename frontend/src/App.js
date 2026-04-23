import React, { useState, useRef, useCallback, useEffect } from "react";
import MapView      from "./components/MapView";
import Sidebar      from "./components/Sidebar";
import RoutePanel   from "./components/RoutePanel";
import NavBar       from "./components/NavBar";
import DetailsModal from "./components/DetailsModal";
import "./App.css";

export default function App() {
  const [theme, setTheme]               = useState("dark");
  const [routeData, setRouteData]       = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [loading, setLoading]           = useState(false);
  const [activeStep, setActiveStep]     = useState(-1);
  const [showModal, setShowModal]       = useState(false);
  const mapRef = useRef(null);

  useEffect(() => { document.body.className = theme; }, [theme]);

  useEffect(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setUserLocation({ lat, lng });
        mapRef.current?.flyTo([lat, lng], 14);
      },
      () => { setUserLocation({ lat: 8.1500, lng: 123.8417 }); }
    );
  }, []);

  const flyTo = useCallback((lat, lng, zoom = 15) => {
    mapRef.current?.flyTo([lat, lng], zoom);
  }, []);

  const handleRouteResult = (data) => {
    setRouteData(data);
    const shape = data?.route?.shape?.shapePoints;
    if (shape?.length >= 2) {
      const midIdx = Math.floor(shape.length / 4) * 2;
      flyTo(shape[midIdx], shape[midIdx + 1], 13);
    }
  };

  return (
    <div className="app">
      <NavBar
        theme={theme}
        setTheme={setTheme}
        onViewDetails={() => setShowModal(true)}
        hasData={!!routeData}
      />
      <div className="app-body">
        <Sidebar>
          <RoutePanel
            onResult={handleRouteResult}
            onLoading={setLoading}
            activeStep={activeStep}
            setActiveStep={setActiveStep}
            flyTo={flyTo}
            routeData={routeData}
            userLocation={userLocation}
          />
        </Sidebar>

        <div className="map-area">
          {loading && (
            <div className="map-loading">
              <div className="spin" />
              Calculating route…
            </div>
          )}
          <MapView
            ref={mapRef}
            routeData={routeData}
            userLocation={userLocation}
            activeStep={activeStep}
            theme={theme}
          />
        </div>
      </div>

      {showModal && (
        <DetailsModal
          routeData={routeData}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
