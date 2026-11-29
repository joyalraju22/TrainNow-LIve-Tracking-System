import { useEffect, useState } from "react";
import trainService from "../services/trainService";
import { useNavigate } from "react-router-dom";
import { useSearch } from "../contexts/SearchContext";
import { MdStar } from "react-icons/md";
import "../pages/TrackTrains.css";

function Home() {
  const {
    trainNumber, setTrainNumber
  } = useSearch();
  const navigate = useNavigate();
  const [animate, setAnimate] = useState(false);

  const [favorites] = useState(() => {
    const saved = localStorage.getItem("favoriteTrains");
    return saved ? JSON.parse(saved) : [];
  });


  const [trainNumberFocused, setTrainNumberFocused] = useState(false);
  const [trainNumberStations, setTrainNumberStations] = useState([]);



  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimate(true);
    }, 200);

    return () => clearTimeout(timer);
  }, []);


  useEffect(() => {
    const delay = setTimeout(() => {
      fetchTrainNumberStations(trainNumber);
    }, 300);

    return () => clearTimeout(delay);
  }, [trainNumber]);

  const fetchTrainNumberStations = async (query = "") => {
    const lowerQuery = query.toLowerCase().trim();
    const managedTrains = await trainService.getManagedTrains();

    // Get Train Matches (Dynamic from Database)
    const trainMatches = Object.entries(managedTrains)
      .filter(([number, train]) => {
        return number.includes(lowerQuery) || train.name.toLowerCase().includes(lowerQuery);
      })
      .slice(0, 15)
      .map(([number, train]) => ({
        code: number,
        name: train.name,
        city: train.route && train.route.length > 0 ? `${train.route[0].code} → ${train.route[train.route.length - 1].code}` : "No Route",
        type: 'train'
      }));

    // Put train matches only (Removed stationMatches)
    setTrainNumberStations(trainMatches);
  };

  const handleTrack = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate("/login");
      return;
    }

    if (!trainNumber.trim()) return;
    navigate("/track-trains", {
      state: { trainNumber: trainNumber }
    });
  };

  return (
    <div
      style={{
        position: "relative",
        height: "100vh",
        overflow: "hidden",
        color: "white"
      }}
    >
      {/* Background Video */}
      <video
        autoPlay
        loop
        muted
        playsInline
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          transform: "scale(1.08)",
          animation: "slowZoom 20s ease-in-out infinite alternate",
          zIndex: 0
        }}


      >
        <source
          src="/videos/hero.mp4"
          type="video/mp4"
        />
      </video>

      {/* Dark Overlay */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(90deg, rgba(0,0,0,0.85) 40%, rgba(0,0,0,0.6) 70%, rgba(0,0,0,0.4) 100%)",
          zIndex: 1
        }}
      />

      {/* Cinematic Edge Blur */}
      {/* Cinematic Blur + Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backdropFilter: "blur(2px)",
          background:
            "radial-gradient(circle at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.5) 100%)",
          pointerEvents: "none",
          zIndex: 1
        }}
      />

      {/* Film Grain Texture */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: `url("https://www.transparenttextures.com/patterns/asfalt-light.png")`,
          opacity: 0.05,
          pointerEvents: "none",
          zIndex: 1
        }}
      />


      {/* Content Wrapper */}
      <div
        style={{
          position: "relative",
          zIndex: 2,
          padding: "120px 4%",
          maxWidth: "1600px",
          width: "100%"
        }}
      >
        {/* HERO TEXT */}
        <h1
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: "3.2rem", // Decreased from 4.2rem
            fontWeight: 400,
            marginBottom: "15px",
            lineHeight: "1.2",
            color: "#fff",
            textShadow: "0 4px 15px rgba(0,0,0,0.5)",
            opacity: animate ? 1 : 0,
            transform: animate ? "translateY(0)" : "translateY(50px)",
            transition: "all 1s cubic-bezier(0.4, 0, 0.2, 1)"
          }}
        >
          Find your <span style={{ color: "#d4af37", fontWeight: 500 }}>perfect journey</span>
        </h1>

        <p
          style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontWeight: 400,
            fontSize: "1.2rem",
            letterSpacing: "0.8px",
            color: "#c9c9c9",

            opacity: animate ? 1 : 0,
            transform: animate ? "translateY(0)" : "translateY(40px)",
            transition: "all 1.2s ease",
            transitionDelay: "0.2s"
          }}
        >


          Travel in comfort and elegance. Track your train journey instantly.
        </p>

        {/* QUICK ACCESS FAVORITES */}
        {favorites.length > 0 && (
          <div
            style={{
              marginTop: "40px",
              marginBottom: "40px",
              opacity: animate ? 1 : 0,
              transform: animate ? "translateY(0)" : "translateY(30px)",
              transition: "all 1s ease",
              transitionDelay: "0.4s"
            }}
          >
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              marginBottom: "15px",
              color: "#FFD700",
              fontSize: "0.85rem",
              fontWeight: 700,
              letterSpacing: "1.2px",
              textTransform: "uppercase"
            }}>
              <MdStar style={{ fontSize: "1.1rem" }} /> Quick Access
            </div>

            <div
              style={{
                display: "flex",
                gap: "12px",
                overflowX: "auto",
                paddingBottom: "10px",
                scrollbarWidth: "none",
                msOverflowStyle: "none"
              }}
              className="favorites-scroll"
            >
              {favorites.map((fav) => (
                <div
                  key={fav.number}
                  onClick={() => {
                    setTrainNumber(fav.number);
                  }}
                  style={{
                    flex: "0 0 auto",
                    background: "rgba(255, 255, 255, 0.05)",
                    backdropFilter: "blur(12px)",
                    border: "1px solid rgba(255, 215, 0, 0.15)",
                    borderRadius: "14px",
                    padding: "14px 22px",
                    cursor: "pointer",
                    transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    minWidth: "140px"
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = "rgba(255, 215, 0, 0.1)";
                    e.currentTarget.style.borderColor = "rgba(255, 215, 0, 0.4)";
                    e.currentTarget.style.transform = "translateY(-4px)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = "rgba(255, 255, 255, 0.05)";
                    e.currentTarget.style.borderColor = "rgba(255, 215, 0, 0.15)";
                    e.currentTarget.style.transform = "translateY(0)";
                  }}
                >
                  <div style={{ color: "white", fontWeight: 700, fontSize: "1rem" }}>
                    {fav.number}
                  </div>
                  <div style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.75rem", whiteSpace: "nowrap" }}>
                    {fav.name}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}



        {/* BOOKING PANEL */}
        <div
          style={{
            background: "rgba(5, 5, 8, 0.98)",
            backdropFilter: "blur(40px)",
            border: "1px solid rgba(212, 175, 55, 0.15)",
            borderRadius: "16px",
            padding: "25px 35px",
            marginTop: "12px",
            boxShadow: "0 40px 100px rgba(0,0,0,0.9)",
            animation: animate ? "panelFadeUp 1.2s ease forwards" : "none",
            position: "relative",
            zIndex: 1
          }}
        >

          {/* ================= TRAIN NUMBER SEARCH ================= */}
          {(
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                gap: "20px",
                width: "100%"
              }}
            >
              <div style={{ flex: 1, position: "relative", zIndex: 100 }}>
                <label style={{ fontSize: "0.8rem", color: "#c9c9c9" }}>
                  Train No. or Name
                </label>

                <input
                  type="text"
                  placeholder="Enter the train no. or name"
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  onFocus={() => {
                    setTrainNumberFocused(true);
                    if (!trainNumber) fetchTrainNumberStations("");
                  }}
                  onBlur={() => {
                    setTimeout(() => setTrainNumberFocused(false), 200);
                  }}
                  style={inputStyle}
                />

                {trainNumberFocused && trainNumberStations.length > 0 && (
                  <div style={suggestionBoxStyle}>
                    {trainNumberStations.slice(0, 8).map((station) => (
                      <div
                        key={station._id || station.code}
                        style={suggestionItemStyle}
                        onClick={() => {
                          setTrainNumber(station.name);
                          setTrainNumberStations([]);
                        }}
                      >
                        <div style={{
                          fontWeight: "700",
                          fontSize: "0.85rem",
                          color: "#FFD700",
                          minWidth: "60px"
                        }}>
                          {station.code}
                        </div>

                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                            {station.name}
                          </div>
                          <div style={{
                            fontSize: "0.72rem",
                            color: "#9ca3af",
                            marginTop: "2px"
                          }}>
                            {station.type === 'train' ? `Train: ${station.city}` : station.city}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ marginLeft: "auto" }}>
                <button
                  onClick={handleTrack}
                  className="gold-btn pulse-button"
                >
                  TRACK
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%",
  padding: "12px 18px",
  marginTop: "8px",
  borderRadius: "10px",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  background: "rgba(255,255,255,0.02)",
  color: "#fff",
  fontSize: "1rem",
  outline: "none",
  transition: "all 0.4s ease",
  height: "48px" // Sync with button height
};

const suggestionBoxStyle = {
  position: "absolute",
  top: "108%",
  left: 0,
  width: "100%",
  maxHeight: "200px",   // 🔥 reduced from 280
  overflowY: "auto",
  background: "linear-gradient(145deg, rgba(12, 12, 18, 0.46), rgba(6, 4, 4, 0.6))",
  backdropFilter: "blur(14px)",
  borderRadius: "12px",   // 🔥 smaller radius
  border: "1px solid rgba(212,175,55,0.3)",
  boxShadow: "0 15px 40px rgba(0,0,0,0.7)",
  zIndex: 99999,
};

const suggestionItemStyle = {
  padding: "9px 14px",     // 🔥 reduced padding
  cursor: "pointer",
  display: "flex",
  alignItems: "center",
  gap: "12px",             // 🔥 smaller gap
  color: "white",
  borderBottom: "1px solid rgba(255,255,255,0.04)",
  transition: "all 0.2s ease",
};

export default Home;