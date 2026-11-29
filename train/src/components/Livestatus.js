import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../pages/TrackTrains.css";

import { useToast } from "../contexts/ToastContext";
import trainService from "../services/trainService";
import {
  MdLocationOn,
  MdUpdate,
  MdSpeed,
  MdTrendingUp,
  MdSearch,
} from "react-icons/md";


function LiveStatus() {
  const [train, setTrain] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastUpdate, setLastUpdate] = useState(null);
  const [, setRoute] = useState([]);
  const [coachData, setCoachData] = useState([]);

  const navigate = useNavigate();
  useToast();


  useEffect(() => {
    const selectedTrain = sessionStorage.getItem("selectedTrain");

    const fetchData = async () => {
      try {
        const liveStatus = await trainService.getTrainLiveStatus(selectedTrain);
        setTrain(liveStatus);
        setLastUpdate(new Date().toLocaleTimeString());

        const routeData = await trainService.getTrainRoute(selectedTrain);
        setRoute(routeData.route);

        // Skip coach architecture for Jan Shatabdi (12081)
        if (selectedTrain !== '12081') {
          const coaches = await trainService.getCoachPosition(selectedTrain);
          setCoachData(coaches);
        }

        setError("");
        setLoading(false);
      } catch (err) {
        setError("Unable to fetch live status. Please try again.");
        setLoading(false);
      }
    };

    fetchData();

    const interval = setInterval(() => {
      fetchData();
    }, 15000); // Refreshes every 15 seconds for true live feel

    return () => {
      clearInterval(interval);
    };
  }, []);


  return (
    <div
      style={{
        minHeight: "100vh",
        background: "transparent",
        padding: "120px 8% 80px",
        color: "white",
      }}
    >
      {loading && (
        <div style={{ textAlign: "center", marginTop: "100px", animation: "fadeInUp 0.8s ease-out" }}>
          <h3 className="glow-text" style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "2rem" }}>
            Synchronizing with Satellite Feed...
          </h3>
          <div style={{ width: "200px", height: "1px", background: "var(--gold-gradient)", margin: "20px auto", opacity: 0.5 }}></div>
        </div>
      )}

      {error && (
        <div
          className="premium-card"
          style={{
            padding: "30px",
            borderRadius: "12px",
            maxWidth: "600px",
            margin: "0 auto",
            textAlign: "center",
            borderColor: "rgba(239, 68, 68, 0.5)",
            background: "rgba(239, 68, 68, 0.05)"
          }}
        >
          <strong style={{ color: "#ef4444", display: "block", marginBottom: "10px" }}>Connectivity Issue</strong>
          <span style={{ opacity: 0.8 }}>{error}</span>
        </div>
      )}

      {!loading && !sessionStorage.getItem("selectedTrain") && !error && (
        <NothingSelected
          title="No Operations Identified"
          subtitle="Select an active transit asset to synchronize live telemetry data."
          onAction={() => navigate("/")}
        />
      )}

      {!loading && train && !error && (
        <div className="animate-fade-in-up">
          {/* HERO PANEL */}
          <div
            className="premium-card"
            style={{
              padding: "45px",
              marginBottom: "40px",
              borderRadius: "24px",
              position: "relative",
              overflow: "hidden",
              background: "rgba(5, 5, 8, 0.98)", // Overriding with dark luxury background
              border: "1px solid rgba(212, 175, 55, 0.15)"
            }}
          >
            {/* Background Decorative Element */}
            <div style={{ position: "absolute", top: "-50px", right: "-50px", width: "200px", height: "200px", background: "rgba(212, 175, 55, 0.03)", borderRadius: "50%", filter: "blur(40px)" }}></div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", position: "relative", zIndex: 1 }}>
              <div>
                <span style={{ fontSize: "0.8rem", color: "#d4af37", letterSpacing: "3px", textTransform: "uppercase", fontWeight: "600", marginBottom: "10px", display: "block" }}>
                  Active Transit Report
                </span>
                <h2
                  className="glow-text"
                  style={{
                    fontFamily: "'Cormorant Garamond', serif",
                    fontSize: "3.5rem",
                    color: "#d4af37",
                    marginBottom: "5px",
                    lineHeight: 1
                  }}
                >
                  {train.trainName}
                </h2>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <p style={{ color: "#c9c9c9", fontSize: "1.2rem", fontWeight: "300" }}>
                    Express Service #{train.trainNumber}
                  </p>
                  <div style={{ height: "4px", width: "4px", background: "rgba(255,255,255,0.2)", borderRadius: "50%" }}></div>
                  <span style={{
                    color: train.isLive ? "#2ecc71" : "#d4af37",
                    fontSize: "0.9rem",
                    fontWeight: "600",
                    textShadow: train.isLive ? "0 0 10px rgba(46, 204, 113, 0.3)" : "none"
                  }}>
                    {train.isLive ? "SATELLITE SYNC ACTIVE" : "LOCAL SIMULATION"}
                  </span>
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "15px" }}>
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  background: train.isLive ? "rgba(46, 204, 113, 0.08)" : "rgba(212, 175, 55, 0.08)",
                  padding: "10px 20px",
                  borderRadius: "100px",
                  border: `1px solid ${train.isLive ? "rgba(46, 204, 113, 0.2)" : "rgba(212, 175, 55, 0.2)"}`
                }}>
                  <div className="bioluminescent-dot" style={{
                    width: "8px",
                    height: "8px",
                    background: train.isLive ? "#2ecc71" : "#d4af37",
                    borderRadius: "50%",
                    boxShadow: train.isLive ? "0 0 10px #2ecc71" : "0 0 10px #d4af37"
                  }}></div>
                  <span style={{
                    color: train.isLive ? "#2ecc71" : "#d4af37",
                    fontSize: "0.75rem",
                    fontWeight: "800",
                    letterSpacing: "2px"
                  }}>
                    {train.isLive ? "LIVE TELEMETRY" : "DYNAMO-ESTIMATE"}
                  </span>
                </div>
                {train.source && (
                  <span style={{ fontSize: "0.7rem", color: "#d4af37", opacity: 0.6, letterSpacing: "1px" }}>
                    {train.source.toUpperCase()}
                  </span>
                )}
              </div>
            </div>

            <div
              style={{
                marginTop: "35px",
                display: "inline-flex",
                alignItems: "center",
                gap: "15px",
                padding: "12px 30px",
                background: "rgba(255, 255, 255, 0.03)",
                border: "1px solid rgba(255, 255, 255, 0.05)",
                borderRadius: "100px",
              }}
            >
              <span style={{ fontSize: "0.85rem", color: "#888" }}>Current Ops Status:</span>
              <span style={{ color: "#d4af37", fontWeight: "700", fontSize: "1rem" }}>{train.status}</span>
            </div>
          </div>

          {/* INFO GRID */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "25px",
              marginBottom: "40px",
            }}
          >
            <div className="stagger-1 animate-fade-in-up">
              <InfoCard
                label="GEO-LOCATION"
                value={train.currentStation}
                icon={<MdLocationOn />}
                highlight
              />
            </div>

            <div className="stagger-2 animate-fade-in-up">
              <InfoCard
                label="TERMINAL DESTINATION"
                value={train.nextStation}
                icon={<MdLocationOn />}
              />
            </div>

            <div className="stagger-3 animate-fade-in-up">
              <InfoCard
                label="VARIANCE (DELAY)"
                value={train.delay || "ON TIME"}
                icon={<MdUpdate />}
                highlight={train.delay && train.delay !== "No Delay" && train.delay !== "On Time" && !train.delay.includes("0")}
              />
            </div>

            <div className="stagger-4 animate-fade-in-up">
              <InfoCard
                label="DISTANCE REMAINING"
                value={`${train.distanceRemaining || 0} km`}
                icon={<MdLocationOn />}
                highlight
              />
            </div>

            <div className="stagger-5 animate-fade-in-up">
              <InfoCard
                label="TELEMETRY UPDATED"
                value={lastUpdate || "SYNCING..."}
                icon={<MdUpdate />}
              />
            </div>

            <div className="stagger-2 animate-fade-in-up">
              <InfoCard
                label="PLATFORM INTELLIGENCE"
                value={`PLATFORM ${train.platform || "TBD"}`}
                icon={<MdLocationOn />}
                highlight
              />
            </div>

          </div>

          {/* CINEMATIC COACH SEQUENCE (NEW) */}
          {coachData && coachData.length > 0 && (
            <div className="premium-card animate-fade-in-up" style={{ padding: "40px", marginBottom: "40px", borderRadius: "24px", background: "rgba(5, 5, 8, 0.98)", border: "1px solid rgba(212, 175, 55, 0.15)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
                <div>
                  <span className="premium-label" style={{ marginBottom: "5px" }}>Composition Analysis</span>
                  <h3 style={{ fontFamily: "'Cormorant Garamond', serif", color: "#fff", fontSize: "2rem", margin: 0 }}>Coach Architecture</h3>
                </div>
                <div style={{ textAlign: "right" }}>
                  <span className="premium-label" style={{ marginBottom: "5px" }}>Boarding Guide</span>
                  <div style={{ color: "#d4af37", fontWeight: "600", fontSize: "0.9rem" }}>
                    {coachData.length > 15 ? "Long Formation • Stand near Center" : "Standard Formation • Check Display"}
                  </div>
                </div>
              </div>

              <div className="coach-scroll-container" style={{ display: "flex", gap: "6px", overflowX: "auto", padding: "20px 0", scrollbarWidth: "none", msOverflowStyle: "none" }}>
                {/* Locomotive */}
                <div style={{
                  minWidth: "120px",
                  height: "60px",
                  background: "linear-gradient(to bottom, #d4af37, #b08d26)",
                  borderRadius: "8px 30px 8px 8px",
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  boxShadow: "0 0 20px rgba(212, 175, 55, 0.3)"
                }}>
                  <div style={{ position: "absolute", left: "20px", width: "15px", height: "10px", background: "rgba(0,0,0,0.4)", borderRadius: "2px" }}></div>
                  <span style={{ color: "black", fontWeight: "900", fontSize: "0.7rem", letterSpacing: "1px" }}>POWER-UNIT</span>
                </div>

                {/* Coaches */}
                {coachData.map((c, i) => {
                  const coachName = c.CoachName || c;
                  const isAC = coachName.startsWith('A') || coachName.startsWith('B') || coachName.startsWith('M') || coachName.startsWith('H');

                  return (
                    <div key={i} style={{
                      minWidth: "100px",
                      height: "60px",
                      background: isAC ? "rgba(212, 175, 55, 0.1)" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${isAC ? "rgba(212, 175, 55, 0.4)" : "rgba(255,255,255,0.1)"}`,
                      borderRadius: "8px",
                      position: "relative",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      transition: "all 0.3s ease"
                    }}>
                      <div style={{ display: "flex", gap: "4px", marginBottom: "5px" }}>
                        {[1, 2, 3, 4].map(w => (
                          <div key={w} style={{ width: "12px", height: "8px", background: "rgba(0,0,0,0.3)", borderRadius: "1px" }}></div>
                        ))}
                      </div>
                      <span style={{ color: isAC ? "#d4af37" : "#fff", fontWeight: "700", fontSize: "1.1rem" }}>{coachName}</span>
                    </div>
                  );
                })}
              </div>
              <p style={{ fontSize: "0.75rem", color: "#555", marginTop: "20px", letterSpacing: "1px", textAlign: "center", textTransform: "uppercase" }}>
                🛰️ SATELLITE VERIFIED COMPOSITION • ENGINE DIRECTION IS AT THE FRONT
              </p>
            </div>
          )}





          {/* ACTION BUTTONS */}
          <div style={{ display: "flex", gap: "25px", flexWrap: "wrap", justifyContent: "center" }}>
            <PremiumButton onClick={() => navigate("/route-map")}>
              EXPLORE ROUTE MAP
            </PremiumButton>

            <OutlineButton onClick={() => navigate("/")}>
              NEW INVESTIGATION
            </OutlineButton>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoCard({ label, value, highlight, icon }) {
  return (
    <div
      className="premium-card"
      style={{
        padding: "30px",
        borderRadius: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        height: "100%",
        background: "rgba(5, 5, 8, 0.96)", // Dark luxury card
        border: "1px solid rgba(212, 175, 55, 0.12)"
      }}
    >
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: "10px",
        color: highlight ? "#d4af37" : "#888",
        fontSize: "0.75rem",
        letterSpacing: "2px",
        fontWeight: "600"
      }}>
        <span style={{ fontSize: "1.2rem", color: highlight ? "#d4af37" : "rgba(212, 175, 55, 0.4)" }}>{icon}</span>
        {label}
      </div>
      <h3
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          fontSize: "1.6rem",
          color: highlight ? "#d4af37" : "white",
          margin: 0,
          lineHeight: 1.2
        }}
      >
        {value}
      </h3>
    </div>
  );
}

function PremiumButton({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      className="gold-btn pulse-button"
    >
      {children}
    </button>
  );
}

function OutlineButton({ children, onClick }) {
  return (
    <button
      onClick={onClick}
      className="outline-btn"
    >
      {children}
    </button>
  );
}


function NothingSelected({ title, subtitle, onAction }) {
  return (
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
        <MdSearch style={{ fontSize: "2.5rem", color: "#eadd7a" }} />
      </div>

      <h2 style={{
        fontFamily: "'Cormorant Garamond', serif",
        fontSize: "2.5rem",
        color: "#d4af37",
        marginBottom: "15px"
      }}>
        {title}
      </h2>

      <p style={{
        color: "rgba(255,255,255,0.6)",
        fontSize: "1.1rem",
        lineHeight: "1.6",
        marginBottom: "35px",
        fontFamily: "'Outfit', sans-serif"
      }}>
        {subtitle}
      </p>

      <button
        className="gold-btn"
        onClick={onAction}
        style={{ padding: "14px 40px", fontSize: "1rem" }}
      >
        BEGIN INVESTIGATION
      </button>
    </div>
  );
}


export default LiveStatus;
