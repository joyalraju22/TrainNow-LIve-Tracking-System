import { useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState, useRef } from "react";
import trainService from "../services/trainService";
import { MdStar, MdStarBorder } from "react-icons/md";
import "./TrackTrains.css";

function TrackTrains() {
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from;
  const to = location.state?.to;
  const trainSearch = location.state?.trainNumber;

  const [trains, setTrains] = useState([]);
  const [error, setError] = useState("");
  const [liveStatuses, setLiveStatuses] = useState({});
  const [favorites, setFavorites] = useState(() => {
    const saved = localStorage.getItem("favoriteTrains");
    return saved ? JSON.parse(saved) : [];
  });
  const liveIntervalRef = useRef(null);

  // Fetch live status for all trains
  const fetchAllLiveStatuses = (trainList) => {
    if (!trainList || trainList.length === 0) return;
    trainList.forEach(async (train) => {
      try {
        const live = await trainService.getTrainLiveStatus(train.number);
        setLiveStatuses(prev => ({ ...prev, [train.number]: live }));
      } catch (e) {
        // silently ignore per-train failures
      }
    });
  };

  useEffect(() => {
    setError("");
    setLiveStatuses({});

    const loadTrains = async () => {
      let data = [];
      try {
        if (trainSearch) {
          data = await trainService.searchTrains(trainSearch);
        } else if (from && to) {
          data = await trainService.planJourney(from, to);
        } else {
          setError("No search criteria provided. Please search from home.");
          return;
        }
        setTrains(data);
        fetchAllLiveStatuses(data);

        // Poll live status every 30 seconds
        if (liveIntervalRef.current) clearInterval(liveIntervalRef.current);
        liveIntervalRef.current = setInterval(() => fetchAllLiveStatuses(data), 30000);
      } catch (err) {
        setError(err.message);
      }
    };

    loadTrains();
    return () => {
      if (liveIntervalRef.current) clearInterval(liveIntervalRef.current);
    };
  }, [from, to, trainSearch]);

  const toggleFavorite = (train) => {
    let newFavs;
    const isFav = favorites.some(f => f.number === train.number);
    if (isFav) {
      newFavs = favorites.filter(f => f.number !== train.number);
    } else {
      newFavs = [...favorites, { number: train.number, name: train.name }];
    }
    setFavorites(newFavs);
    localStorage.setItem("favoriteTrains", JSON.stringify(newFavs));
  };

  if (!from && !to && !trainSearch) {
    return (
      <div style={{ padding: "150px", color: "white" }}>
        No search selected. Please return to home.
      </div>
    );
  }


  return (

    <div style={pageStyle} className="track-trains-page">
      <h2 style={titleStyle} className="page-title">
        {trainSearch
          ? `Searching: ${trainSearch}`
          : `Trains from ${from} → ${to}`}
      </h2>

      <p style={subtitleStyle} className="page-subtitle">
        {trains.length} result{trains.length !== 1 ? 's' : ''} found
      </p>

      {error && <p style={{ color: "red" }}>{error}</p>}

      {trains.map((train, index) => (
        <div
          key={train.number}
          style={cardStyle}
          className="train-card shimmer-effect"
        >

          {/* TOP ROW */}
          <div style={topRow}>
            <div className="top-row-anim" style={{ display: "flex", gap: "15px", alignItems: "flex-start" }}>
              <button
                onClick={() => toggleFavorite(train)}
                className="favorite-btn"
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  fontSize: "1.5rem",
                  color: favorites.some(f => f.number === train.number) ? "#FFD700" : "rgba(255,255,255,0.2)",
                  padding: 0,
                  marginTop: "-2px",
                  transition: "color 0.3s ease",
                  display: "flex",
                  alignItems: "center"
                }}
              >
                {favorites.some(f => f.number === train.number)
                  ? <MdStar />
                  : <MdStarBorder />
                }
              </button>
              <div>
                <h3 style={trainTitle}>
                  {liveStatuses[train.number]?.isLive && (
                    <span style={{
                      fontSize: '0.65rem',
                      background: '#ef4444',
                      color: 'white',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      verticalAlign: 'middle',
                      marginRight: '8px',
                      fontWeight: '800',
                      letterSpacing: '1px',
                      boxShadow: '0 0 10px rgba(239, 68, 68, 0.5)'
                    }}>LIVE</span>
                  )}
                  {train.number} - {train.name}
                </h3>
                <div style={platformText} className="platform-badge">
                  {liveStatuses[train.number]?.platform
                    ? `PF#${liveStatuses[train.number].platform}`
                    : "Platform TBD"}
                </div>
              </div>
            </div>

            <div style={timeBlock} className="time-anim">
              <div>
                <div style={stationCode}>
                  {liveStatuses[train.number]?.stations?.[0]?.StationName
                    || train.from
                    || from
                    || "Source"}
                </div>
                <div style={timeText}>
                  {liveStatuses[train.number]?.stations?.[0]?.DepartureTime
                    || liveStatuses[train.number]?.stations?.[0]?.ArrivalTime
                    || train.departureTime
                    || "--:--"}
                </div>
              </div>

              <div className="train-path-container" style={{ textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", color: "#94a3b8", marginBottom: "4px" }}>
                  {train.travelTime || "Direct"}
                </div>
                <div className="train-path-line"></div>
                {train.runningDays && (
                  <div style={{ fontSize: "0.65rem", color: "#d4af37", marginTop: "4px", letterSpacing: "1px" }}>
                    {train.runningDays}
                  </div>
                )}
              </div>

              <div>
                <div style={stationCode}>
                  {(() => {
                    const sts = liveStatuses[train.number]?.stations;
                    return (sts && sts.length > 0 ? sts[sts.length - 1]?.StationName : null)
                      || train.to
                      || to
                      || "Destination";
                  })()}
                </div>
                <div style={timeText}>
                  {(() => {
                    const sts = liveStatuses[train.number]?.stations;
                    if (sts && sts.length > 0) {
                      const last = sts[sts.length - 1];
                      return last.ArrivalTime || last.DepartureTime || train.arrivalTime || "--:--";
                    }
                    return train.arrivalTime || "--:--";
                  })()}
                </div>
              </div>

              {(() => {
                const live = liveStatuses[train.number];
                const delay = live?.delay;
                const isDelayed = delay && delay !== "No Delay" && delay !== "0" && delay !== "0m";
                return isDelayed ? (
                  <div style={delayText} className="warning-glow-pulse">
                    Delay {delay}
                  </div>
                ) : (
                  <div style={{ ...delayText, color: "#2ecc71", background: "rgba(46, 204, 113, 0.1)" }}>
                    On Time
                  </div>
                );
              })()}
            </div>
          </div>

          {/* CLASSES ROW (NEW) */}
          {train.classes && (
            <div style={{ display: "flex", gap: "8px", margin: "10px 0 0 55px" }}>
              {train.classes.split(',').map(cls => (
                <span key={cls} style={classBadge}>{cls}</span>
              ))}
            </div>
          )}

          {/* STATUS ROW */}
          <div style={statusRow} className="status-anim">
            <div style={liveDot} className="live-dot-pulse radar-pulse"></div>
            <span>
              {liveStatuses[train.number]
                ? `${liveStatuses[train.number].status} — Currently at ${liveStatuses[train.number].currentStation}`
                : `Departed from ${train.from || from || "Source"} at ${train.departureTime || "--:--"}`}
            </span>
          </div>

          {/* BUTTONS */}
          <div style={buttonRow} className="btn-anim">
            <button
              className="outline-btn"
              onClick={() => {
                sessionStorage.setItem("selectedTrain", train.number);
                navigate("/live-status");
              }}
            >
              TRACK LIVE STATUS
            </button>

            <button
              className="gold-btn"
              onClick={() => {
                sessionStorage.setItem("selectedTrain", train.number);
                navigate("/route-map");
              }}
            >
              VIEW ROUTE MAP
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ================= STYLES ================= */

const platformText = {
  color: "#94a3b8",
  fontSize: "0.85rem",
  marginTop: "5px",
  fontWeight: "500",
  letterSpacing: "0.5px"
};

const timeBlock = {
  display: "flex",
  alignItems: "center",
  gap: "30px",
  background: "rgba(0,0,0,0.2)",
  padding: "15px 25px",
  borderRadius: "12px",
  border: "1px solid rgba(255,255,255,0.05)"
};

const stationCode = {
  fontWeight: "700",
  color: "#d4af37",
  fontSize: "0.85rem",
  letterSpacing: "0.5px",
  marginBottom: "4px",
  maxWidth: "130px",
  lineHeight: "1.2",
  wordBreak: "break-word"
};

const delayText = {
  color: "#ff6b6b",
  fontSize: "0.85rem",
  fontWeight: "600",
  marginLeft: "10px",
  background: "rgba(255,107,107,0.1)",
  padding: "4px 10px",
  borderRadius: "20px"
};

const statusRow = {
  borderTop: "1px solid rgba(212,175,55,0.15)",
  borderBottom: "1px solid rgba(212,175,55,0.15)",
  padding: "16px 0",
  color: "#cbd5e1",
  display: "flex",
  alignItems: "center",
  gap: "12px",
  margin: "20px 0",
  fontSize: "0.95rem",
  fontWeight: "400"
};

const liveDot = {
  width: "10px",
  height: "10px",
  borderRadius: "50%",
  background: "#2ecc71",
  boxShadow: "0 0 10px #2ecc71"
};

const pageStyle = {
  padding: "120px 8% 80px",
  minHeight: "100vh",
  background: "transparent",
  color: "white"
};

const titleStyle = {
  fontFamily: "'Cormorant Garamond', serif",
  fontSize: "2.8rem",
  color: "#d4af37",
  marginBottom: "10px",
  textShadow: "0 2px 10px rgba(212,175,55,0.2)",
  fontWeight: "700",
  letterSpacing: "0.5px"
};

const subtitleStyle = {
  color: "#94a3b8",
  marginBottom: "50px",
  fontSize: "1.1rem",
  fontWeight: "300"
};

const cardStyle = {
  background: "rgba(5, 5, 8, 0.95)", // Deep dark professional background
  border: "1.2px solid rgba(212, 175, 55, 0.2)",
  borderRadius: "20px",
  padding: "30px",
  marginBottom: "35px",
  boxShadow: "0 15px 35px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.1)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)"
};

const topRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  marginBottom: "20px"
};

const trainTitle = {
  fontFamily: "'Cormorant Garamond', serif",
  color: "#fff",
  fontSize: "1.6rem",
  fontWeight: "600",
  letterSpacing: "0.5px",
  textShadow: "0 1px 2px rgba(0,0,0,0.5)"
};

const timeText = {
  color: "#e2e8f0",
  fontWeight: "500",
  fontSize: "1.1rem"
};

const buttonRow = {
  display: "flex",
  justifyContent: "flex-end",
  gap: "20px",
  marginTop: "10px"
};

const classBadge = {
  fontSize: "0.7rem",
  padding: "3px 8px",
  background: "rgba(212, 175, 55, 0.1)",
  border: "1px solid rgba(212, 175, 55, 0.3)",
  color: "#d4af37",
  borderRadius: "4px",
  fontWeight: "600",
  textTransform: "uppercase"
};

export default TrackTrains;