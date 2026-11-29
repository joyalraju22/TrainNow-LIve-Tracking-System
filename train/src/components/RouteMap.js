import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useToast } from "../contexts/ToastContext";
import trainService from "../services/trainService";
import { MdTrain, MdExplore } from "react-icons/md";
import { IoWarning } from "react-icons/io5";
import { FaArrowLeft } from "react-icons/fa";
import "./RouteMap.css";
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix Leaflet marker icons
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

const trainIcon = L.divIcon({
  html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;">
    <div style="position:absolute;width:40px;height:40px;border-radius:50%;background:rgba(46,204,113,0.2);animation:trainPulseRing 2s infinite;"></div>
    <div style="position:absolute;width:28px;height:28px;border-radius:50%;background:rgba(46,204,113,0.15);animation:trainPulseRing 2s 0.5s infinite;"></div>
    <div style="color:#FFD700;filter:drop-shadow(0 0 12px #FFD700) drop-shadow(0 0 25px rgba(255,215,0,0.4));font-size:26px;z-index:2;">
      <svg stroke="currentColor" fill="currentColor" stroke-width="0" viewBox="0 0 24 24" height="1em" width="1em" xmlns="http://www.w3.org/2000/svg"><path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h12v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-6H6V6h5v5zm7.5 6c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6h-5V6h5v5z"></path></svg>
    </div>
  </div>`,
  className: 'custom-train-icon',
  iconSize: [40, 40],
  iconAnchor: [20, 20]
});

// Helper component to auto-center map
function ChangeView({ center, zoom }) {
  const map = useMap();
  map.setView(center, zoom);
  return null;
}

// Helper component to fix tile loading when map container resizes
function MapResizer({ isVisible }) {
  const map = useMap();
  useEffect(() => {
    if (isVisible) {
      // Wait for the CSS transition to finish, then tell Leaflet to recalculate
      const timer = setTimeout(() => {
        map.invalidateSize();
      }, 700); // slightly longer than the 0.6s CSS transition
      return () => clearTimeout(timer);
    }
  }, [isVisible, map]);
  return null;
}

const getDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return 0;
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

function RouteMap() {
  const [train, setTrain] = useState(null);
  const [liveData, setLiveData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const navigate = useNavigate();
  const { showError: showErrorToast } = useToast();

  const loadRoute = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const selected = sessionStorage.getItem("selectedTrain");
      if (!selected) {
        setTrain(null);
        setLoading(false);
        return;
      }

      const trainData = await trainService.getTrainRoute(selected);
      if (trainData) {
        setTrain({ ...trainData, trainNumber: selected });
      }

      const live = await trainService.getTrainLiveStatus(selected);
      setLiveData(live);

    } catch (err) {
      setError("Failed to load route information");
      showErrorToast("Error loading route");
    } finally {
      setLoading(false);
    }
  }, [showErrorToast]);

  useEffect(() => {
    loadRoute();
    const interval = setInterval(async () => {
      const selected = sessionStorage.getItem("selectedTrain");
      if (selected) {
        const live = await trainService.getTrainLiveStatus(selected);
        setLiveData(live);
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [loadRoute]);

  const handleNavigateToSearch = () => {
    navigate("/");
  };

  const getCurrentStationIndex = () => {
    if (!liveData || !train?.route) return -1;

    const currentCode = liveData.currentStationCode?.toUpperCase();
    const currentName = liveData.currentStation?.toLowerCase();

    // 1. Direct match in major route
    let idx = train.route.findIndex(s =>
      (currentCode && s.code.toUpperCase() === currentCode) ||
      (s.station.toLowerCase() === currentName)
    );

    if (idx !== -1) return idx;

    // 2. Fallback: Train is at a minor station. Find it in full API route, then find preceding major station
    if (liveData.stations && liveData.stations.length > 0) {
      const fullRouteIdx = liveData.stations.findIndex(s =>
        (currentCode && s.StationCode?.toUpperCase() === currentCode) ||
        (s.StationName?.toLowerCase() === currentName)
      );

      if (fullRouteIdx > 0) {
        // Look backwards from current minor station to find the most recent major station
        for (let i = fullRouteIdx - 1; i >= 0; i--) {
          const pastMinorStation = liveData.stations[i];
          const majorIdx = train.route.findIndex(s =>
            s.code.toUpperCase() === pastMinorStation.StationCode?.toUpperCase() ||
            s.station.toLowerCase() === pastMinorStation.StationName?.toLowerCase()
          );
          if (majorIdx !== -1) return majorIdx;
        }
      }
    }

    // 3. Fallback: Next station match. If we know the next major station, we are currently on the segment before it
    const nextCode = liveData.nextStation?.toLowerCase();
    if (nextCode) {
      const nextIdx = train.route.findIndex(s =>
        s.station.toLowerCase() === nextCode ||
        (s.code && s.code.toLowerCase() === nextCode)
      );
      if (nextIdx > 0) return nextIdx - 1;
      else if (nextIdx === 0) return 0;
    }

    return 0; // Safe fallback so the train is at least visible at the origin
  };

  const getSegmentProgress = () => {
    if (!liveData || !train?.route) return 0;

    // For simulation, fallback to pre-calculated percentage directly
    if (!liveData.isLive) return liveData.progressPercentage || 0;

    const currentIndex = getCurrentStationIndex();
    if (currentIndex < 0 || currentIndex >= train.route.length - 1) return 0;

    const startMajor = train.route[currentIndex];
    const endMajor = train.route[currentIndex + 1];

    if (liveData.latitude && liveData.longitude && startMajor.lat && startMajor.lng && endMajor.lat && endMajor.lng) {
      // Calculate real-time GPS progression geometry
      const coveredDist = getDistance(startMajor.lat, startMajor.lng, liveData.latitude, liveData.longitude);
      const distToEnd = getDistance(liveData.latitude, liveData.longitude, endMajor.lat, endMajor.lng);

      const totalDist = coveredDist + distToEnd;
      if (totalDist > 0) {
        let fraction = coveredDist / totalDist;
        return Math.max(0, Math.min(100, fraction * 100)); // Clamp between 0% and 100%
      }
    }

    if (liveData.stations && liveData.stations.length > 0) {
      const iStart = liveData.stations.findIndex(s =>
        (s.StationCode?.toUpperCase() === startMajor.code?.toUpperCase()) ||
        (s.StationName?.toLowerCase() === startMajor.station?.toLowerCase())
      );
      const iEnd = liveData.stations.findIndex(s =>
        (s.StationCode?.toUpperCase() === endMajor.code?.toUpperCase()) ||
        (s.StationName?.toLowerCase() === endMajor.station?.toLowerCase())
      );

      const currentCode = liveData.currentStationCode?.toUpperCase();
      const currentName = liveData.currentStation?.toLowerCase();

      const iCurr = liveData.stations.findIndex(s =>
        (currentCode && s.StationCode?.toUpperCase() === currentCode) ||
        (s.StationName?.toLowerCase() === currentName)
      );

      if (iStart !== -1 && iEnd !== -1 && iCurr !== -1 && iEnd > iStart) {
        if (iCurr <= iStart) return 0;
        if (iCurr >= iEnd) return 100;

        let fraction = (iCurr - iStart) / (iEnd - iStart);
        return fraction * 100;
      }
    }

    // Fallback guess if exact stations missing
    if (liveData.nextStation && liveData.nextStation.toLowerCase() === endMajor.station.toLowerCase()) {
      return 50;
    }

    return liveData.progressPercentage || 0;
  };

  return (
    <div className="route-page">

      {/* PAGE HEADER */}
      <div className="route-header-panel">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <h1 className="route-title">
              Route <span style={{ color: "#fff" }}>Architecture</span>
            </h1>
            <p className="route-subtitle">
              Precision mapping and journey synchronization
            </p>
          </div>
          <button
            className="gold-btn"
            onClick={() => setShowMap(!showMap)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "12px 25px",
              boxShadow: showMap ? "0 0 20px rgba(212, 175, 55, 0.4)" : "none"
            }}
          >
            <MdTrain size={20} />
            {showMap ? "CLOSE SATELLITE FEED" : "LIVE SATELLITE VIEW"}
          </button>
        </div>
      </div>

      {/* LOADING STATE */}
      {loading && (
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <p style={{ marginTop: "16px", color: "#6b7280" }}>Synchronizing telemetry...</p>
        </div>
      )}

      {/* ERROR STATE */}
      {error && !loading && (
        <div className="live-status-container">
          <div className="alert alert-error">
            <IoWarning size={20} style={{ color: "#ef4444", marginRight: "10px" }} />
            <div className="alert-content">
              <strong>{error}</strong>
              <p style={{ fontSize: "0.9rem", marginTop: "4px" }}>
                Please search for a train first to view its route information.
              </p>
            </div>
          </div>
          <div style={{ marginTop: "20px", textAlign: "center" }}>
            <button
              className="outline-btn"
              onClick={handleNavigateToSearch}
              style={{ minWidth: "200px", display: "flex", alignItems: "center", justifyContent: "center", gap: "10px" }}
            >
              <FaArrowLeft /> Search Inventory
            </button>
          </div>
        </div>
      )}

      {/* NOTHING SELECTED STATE */}
      {!loading && !train && !error && (
        <div
          className="premium-card animate-fade-in-up"
          style={{
            maxWidth: "600px",
            margin: "80px auto",
            padding: "60px 40px",
            textAlign: "center",
            borderRadius: "24px",
            background: "rgba(5, 5, 8, 0.98)",
            border: "1px solid rgba(212, 175, 55, 0.15)"
          }}
        >
          <div style={{
            width: "80px",
            height: "80px",
            background: "rgba(234, 221, 122, 0.05)",
            borderRadius: "50%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 30px",
            border: "1px solid rgba(234, 221, 122, 0.2)"
          }}>
            <MdExplore style={{ fontSize: "2.5rem", color: "#eadd7a" }} />
          </div>

          <h2 style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: "2.5rem",
            color: "#d4af37",
            marginBottom: "15px"
          }}>
            Route Archive Offline
          </h2>

          <p style={{
            color: "rgba(255,255,255,0.6)",
            fontSize: "1.1rem",
            lineHeight: "1.6",
            marginBottom: "35px",
            fontFamily: "'Outfit', sans-serif"
          }}>
            Select an active transit asset to synchronize mapping architectures.
          </p>

          <button
            className="gold-btn"
            onClick={handleNavigateToSearch}
            style={{ padding: "14px 40px", fontSize: "1rem" }}
          >
            SELECT ASSET
          </button>
        </div>
      )}

      {/* ROUTE INFORMATION */}
      {train && !loading && !error && (
        <div className="animate-fade-in-up">

          {/* LUXURY TRAIN HEADER */}
          <div className="train-header-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <span className="premium-label">Active Transit Asset</span>
                <h2 className="train-name-title">
                  {train.name}
                </h2>
                <p className="train-number-subtitle">
                  Registry ID: <span style={{ color: "#d4af37" }}>#{train.trainNumber}</span>
                </p>
              </div>
              <div style={{ textAlign: "right" }}>
                <span className="premium-label">{liveData?.isLive ? "SATELLITE SYNC" : "INTERNAL SIMULATION"}</span>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: liveData?.isLive ? "#2ecc71" : "#d4af37",
                  fontWeight: "600"
                }}>
                  <div className="bioluminescent-dot" style={{
                    width: "8px",
                    height: "8px",
                    background: liveData?.isLive ? "#2ecc71" : "#d4af37",
                    boxShadow: liveData?.isLive ? "0 0 10px #2ecc71" : "0 0 10px #d4af37"
                  }}></div>
                  {liveData?.status || "In Transit"}
                </div>
                <p style={{
                  fontSize: "0.75rem",
                  color: "rgba(255,255,255,0.4)",
                  marginTop: "4px",
                  fontFamily: "'Outfit', sans-serif"
                }}>
                  Last Sync: {liveData?.lastUpdated || "Initializing..."}
                </p>
              </div>
            </div>
          </div>

          {/* COLLAPSIBLE INTERACTIVE MAP */}
          <div className={`map-wrapper ${showMap ? "expanded" : "collapsed"}`}>
            <MapContainer
              center={[20.5937, 78.9629]}
              zoom={5}
              style={{ height: "100%", width: "100%" }}
            >
              {/* Fix tile loading on expand */}
              <MapResizer isVisible={showMap} />
              {/* Satellite Imagery Base Layer */}
              <TileLayer
                url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                attribution='&copy; Esri &mdash; Source: Esri, Maxar, Earthstar Geographics'
              />
              {/* Labels Overlay for Readability */}
              <TileLayer
                url="https://{s}.basemaps.cartocdn.com/dark_only_labels/{z}/{x}/{y}{r}.png"
                attribution='&copy; CartoDB'
              />

              {/* Draw Route Line — glowing gold */}
              {train.route.some(s => s.lat && s.lng) && (
                <>
                  {/* Glow effect layer */}
                  <Polyline
                    positions={train.route.filter(s => s.lat && s.lng).map(s => [s.lat, s.lng])}
                    color="rgba(212, 175, 55, 0.3)"
                    weight={8}
                    opacity={0.6}
                  />
                  {/* Main route line */}
                  <Polyline
                    positions={train.route.filter(s => s.lat && s.lng).map(s => [s.lat, s.lng])}
                    color="#d4af37"
                    weight={3}
                    opacity={0.9}
                    dashArray="8, 4"
                  />
                </>
              )}

              {/* Station Markers */}
              {train.route.filter(s => s.lat && s.lng).map((stop, i) => {
                const currentIdx = getCurrentStationIndex();
                const isPassed = i < currentIdx;
                const isCurrent = i === currentIdx;
                const isFirst = i === 0;
                const isLast = i === train.route.filter(s => s.lat && s.lng).length - 1;

                const stationIcon = L.divIcon({
                  html: `<div style="
                    width: ${isFirst || isLast ? '14px' : '10px'};
                    height: ${isFirst || isLast ? '14px' : '10px'};
                    background: ${isCurrent ? '#2ecc71' : isPassed ? '#d4af37' : 'rgba(255,255,255,0.5)'};
                    border: 2px solid ${isCurrent ? '#fff' : isPassed ? '#fff' : 'rgba(255,255,255,0.3)'};
                    border-radius: 50%;
                    box-shadow: ${isCurrent ? '0 0 20px #2ecc71, 0 0 40px rgba(46,204,113,0.3)' : isPassed ? '0 0 10px rgba(212,175,55,0.5)' : '0 0 5px rgba(255,255,255,0.2)'};
                  "></div>`,
                  className: 'custom-station-icon',
                  iconSize: [isFirst || isLast ? 14 : 10, isFirst || isLast ? 14 : 10],
                  iconAnchor: [isFirst || isLast ? 7 : 5, isFirst || isLast ? 7 : 5]
                });

                return (
                  <Marker key={i} position={[stop.lat, stop.lng]} icon={stationIcon}>
                    <Popup>
                      <div style={{ color: "#333", fontSize: "0.8rem", minWidth: "160px" }}>
                        <div style={{ fontWeight: 800, fontSize: "0.9rem", marginBottom: "4px", color: "#1a1a1a" }}>{stop.station}</div>
                        <div style={{ color: "#666", fontSize: "0.75rem", marginBottom: "6px", letterSpacing: "1px" }}>{stop.code}</div>
                        <div style={{ borderTop: "1px solid #eee", paddingTop: "6px" }}>
                          <span style={{ color: "#888" }}>Arr:</span> <strong>{stop.arr || 'Origin'}</strong><br />
                          <span style={{ color: "#888" }}>Dep:</span> <strong>{stop.dep || 'Terminal'}</strong>
                        </div>
                        {isCurrent && <div style={{ marginTop: "6px", color: "#2ecc71", fontWeight: 700, fontSize: "0.7rem", letterSpacing: "1px" }}>● TRAIN AT STATION</div>}
                      </div>
                    </Popup>
                  </Marker>
                );
              })}

              {/* Live Train Position - GPS ACCURATE */}
              {liveData && liveData.latitude && liveData.longitude && (
                <>
                  <ChangeView center={[liveData.latitude, liveData.longitude]} zoom={10} />
                  <Marker position={[liveData.latitude, liveData.longitude]} icon={trainIcon}>
                    <Popup>
                      <div style={{ minWidth: "180px", padding: "4px" }}>
                        <div style={{ fontWeight: 800, fontSize: "0.95rem", color: liveData.isLive ? "#059669" : "#b08d26", marginBottom: "6px" }}>
                          {liveData.isLive ? "● LIVE TELEMETRY" : "◎ SIMULATED POSITION"}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: "0.9rem", color: "#1a1a1a", marginBottom: "8px" }}>{train.name}</div>
                        <div style={{ fontSize: "0.78rem", color: "#555", lineHeight: "1.8" }}>
                          Speed: <strong>{liveData.speedKmh || 0} km/h</strong><br />
                          Next: <strong>{liveData.nextStation || 'N/A'}</strong><br />
                          Progress: <strong>{liveData.progressPercentage || 0}%</strong>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                </>
              )}
            </MapContainer>

            {/* FLOATING TELEMETRY HUD OVERLAY */}
            {showMap && liveData && (
              <div className="satellite-hud">
                <div className="hud-title">TELEMETRY FEED</div>
                <div className="hud-grid">
                  <div className="hud-item">
                    <span className="hud-label">SPD</span>
                    <span className="hud-value">{liveData.speedKmh || 0}<small>km/h</small></span>
                  </div>
                  <div className="hud-item">
                    <span className="hud-label">DST</span>
                    <span className="hud-value">{liveData.distanceRemaining || 0}<small>km</small></span>
                  </div>
                  <div className="hud-item">
                    <span className="hud-label">LAT</span>
                    <span className="hud-value">{(liveData.latitude || 0).toFixed(4)}</span>
                  </div>
                  <div className="hud-item">
                    <span className="hud-label">LNG</span>
                    <span className="hud-value">{(liveData.longitude || 0).toFixed(4)}</span>
                  </div>
                  <div className="hud-item">
                    <span className="hud-label">PRG</span>
                    <span className="hud-value">{liveData.progressPercentage || 0}<small>%</small></span>
                  </div>
                  <div className="hud-item">
                    <span className="hud-label">SRC</span>
                    <span className="hud-value" style={{ fontSize: '0.6rem' }}>{liveData.isLive ? 'SAT' : 'SIM'}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PREMIUM JOURNEY TIMELINE */}
          <div className="journey-timeline-section">
            <h3 className="section-title">Grand Journey Itinerary</h3>

            <div className="route-timeline-container">
              {train.route.map((stop, index) => {
                const currentIndex = getCurrentStationIndex();
                const isCurrent = index === currentIndex;
                const isPassed = index < currentIndex;

                return (
                  <div key={index} className={`timeline-node ${isCurrent ? "current" : ""} ${isPassed ? "passed" : ""}`}>
                    <div className="timeline-connector"></div>

                    {/* Dynamic Train Position on the Connector always visible for current */}
                    {isCurrent && (
                      <div
                        className="train-on-line"
                        style={{
                          position: "absolute",
                          left: "10px",
                          top: `calc(13px + ${getSegmentProgress()}%)`,
                          transform: "translate(-50%, -50%)",
                          zIndex: 999,
                          backgroundColor: liveData?.isLive ? "#2ecc71" : "#d4af37",
                          borderRadius: "50%",
                          width: "32px",
                          height: "32px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          boxShadow: liveData?.isLive ? "0 0 20px rgba(46,204,113,0.8)" : "0 0 20px rgba(212,175,55,0.8)",
                          transition: "top 5s linear"
                        }}
                      >
                        <MdTrain size={20} color="#000" />
                      </div>
                    )}

                    <div className="timeline-point"></div>

                    <div className="timeline-content">
                      <div className="station-brief">
                        <span className="station-code">{stop.code}</span>
                        <h4 className="station-title">{stop.station}</h4>
                      </div>
                      <div className="schedule-info">
                        <div className="schedule-item">
                          <span className="label">ARRIVAL</span>
                          <span className="value">
                            {stop.actualArr && stop.actualArr !== stop.arr ? (
                              <>
                                <span style={{ textDecoration: "line-through", opacity: 0.5, marginRight: "8px", fontSize: "0.8rem" }}>{stop.arr}</span>
                                <span style={{ color: "#2ecc71" }}>{stop.actualArr}</span>
                              </>
                            ) : (
                              stop.arr || "DNA"
                            )}
                          </span>
                        </div>
                        <div className="schedule-item">
                          <span className="label">DEPARTURE</span>
                          <span className="value">
                            {stop.actualDep && stop.actualDep !== stop.dep ? (
                              <>
                                <span style={{ textDecoration: "line-through", opacity: 0.5, marginRight: "8px", fontSize: "0.8rem" }}>{stop.dep}</span>
                                <span style={{ color: "#2ecc71" }}>{stop.actualDep}</span>
                              </>
                            ) : (
                              stop.dep || "DNA"
                            )}
                          </span>
                        </div>
                        <div className="schedule-item">
                          <span className="label">PLATFORM</span>
                          <span className="value" style={{ color: "#d4af37" }}>{stop.platform || (index % 5) + 1}</span>
                        </div>
                      </div>
                      {isCurrent && (!liveData?.progressPercentage || liveData.progressPercentage >= 100 || liveData.progressPercentage <= 0) && (
                        <div className="active-marker">
                          <MdTrain className="active-icon" />
                          <span className="active-text">CURRENTLY AT STATION</span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="route-actions">
            <button
              onClick={() => navigate("/live-status")}
              className="gold-btn"
              style={{ padding: "14px 40px" }}
            >
              PRO TELEMETRY VIEW
            </button>
            <button
              onClick={handleNavigateToSearch}
              className="outline-btn"
              style={{ padding: "14px 40px" }}
            >
              NEW INVESTIGATION
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default RouteMap;
