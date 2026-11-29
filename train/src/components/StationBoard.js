import { useState } from "react";
import trainService from "../services/trainService";

function StationBoard() {
  const [station, setStation] = useState("");
  const [stationCode, setStationCode] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState("");

  const searchStation = async () => {
    if (!stationCode) return;
    setLoading(true);
    try {
      const data = await trainService.getStationBoard(stationCode);
      setResults(data);
      setError("");
    } catch (err) {
      setError(err.message || "Station Board API failed.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const handleStationInput = (query) => {
    setStation(query);
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }
    const managedStations = trainService.getManagedStations();
    const filtered = managedStations.filter(
      s => s.name.toLowerCase().includes(query.toLowerCase()) || s.code.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 8);
    setSuggestions(filtered);
  };

  return (
    <div style={{ minHeight: "100vh", padding: "120px 8% 80px", color: "white" }}>
      <div className="animate-fade-in-up" style={{ maxWidth: "1000px", margin: "0 auto" }}>
        {/* Header Section */}
        <div style={{ textAlign: "center", marginBottom: "50px" }}>
          <span style={{ fontSize: "0.8rem", color: "#d4af37", letterSpacing: "4px", textTransform: "uppercase", fontWeight: "600", marginBottom: "15px", display: "block" }}>
            Live Terminal Feed
          </span>
          <h1 className="glow-text" style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "3.5rem", color: "#d4af37", marginBottom: "20px" }}>
            Station Intelligence
          </h1>
          <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "1.1rem", maxWidth: "600px", margin: "0 auto" }}>
            Access real-time arrival and departure manifest for any major rail terminal.
          </p>
        </div>

        <div className="premium-card" style={{ padding: "40px", borderRadius: "24px", marginBottom: "40px", background: "rgba(5, 5, 8, 0.98)", border: "1px solid rgba(212, 175, 55, 0.15)", position: "relative" }}>
          <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
            <div style={{ flex: 1, position: "relative" }}>
              <input
                type="text"
                placeholder="Search Station (e.g. ERS or Ernakulam)"
                value={station}
                onChange={(e) => handleStationInput(e.target.value)}
                style={{
                  width: "100%",
                  padding: "18px 25px",
                  background: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(212, 175, 55, 0.2)",
                  borderRadius: "12px",
                  color: "white",
                  fontSize: "1.2rem",
                  fontFamily: "'Outfit', sans-serif"
                }}
              />
              {suggestions.length > 0 && (
                <div style={{
                  position: "absolute", top: "100%", left: 0, width: "100%", background: "rgba(10, 10, 15, 0.98)",
                  border: "1px solid rgba(212, 175, 55, 0.3)", borderRadius: "12px", zIndex: 100, maxHeight: "250px", overflowY: "auto",
                  marginTop: "10px", boxShadow: "0 20px 40px rgba(0,0,0,0.6)", backdropFilter: "blur(20px)"
                }}>
                  {suggestions.map(s => (
                    <div
                      key={s.code}
                      onClick={() => { setStation(s.name); setStationCode(s.code); setSuggestions([]); }}
                      style={{ padding: "15px 20px", cursor: "pointer", borderBottom: "1px solid rgba(255,255,255,0.05)", transition: "background 0.3s" }}
                      onMouseEnter={(e) => e.target.style.background = "rgba(212, 175, 55, 0.05)"}
                      onMouseLeave={(e) => e.target.style.background = "transparent"}
                    >
                      <span style={{ color: "#d4af37", fontWeight: "bold", letterSpacing: "1px" }}>{s.code}</span> - <span style={{ color: "white" }}>{s.name}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={searchStation}
              className="gold-btn"
              disabled={loading}
              style={{ padding: "18px 40px", borderRadius: "12px" }}
            >
              {loading ? "SYNCING..." : "FETCH FEED"}
            </button>
          </div>
          {error && <p style={{ color: "#ef4444", marginTop: "15px", textAlign: "center", fontSize: "0.9rem" }}>{error}</p>}
        </div>

        {results.length > 0 && (
          <div className="animate-fade-in-up">
            <div className="premium-card" style={{ borderRadius: "24px", overflow: "hidden", background: "rgba(5, 5, 8, 0.98)", border: "1px solid rgba(212, 175, 55, 0.15)" }}>
              <div style={{ padding: "20px 30px", background: "rgba(212, 175, 55, 0.05)", borderBottom: "1px solid rgba(212, 175, 55, 0.1)", display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", fontSize: "0.7rem", color: "#d4af37", letterSpacing: "2px", fontWeight: "700" }}>
                <span>ASSET / NUMBER</span>
                <span>SCHEDULE (ARR/DEP)</span>
                <span>STATUS / VARIANCE</span>
                <span style={{ textAlign: "right" }}>PLATFORM</span>
              </div>
              {results.map((t, i) => (
                <div key={i} style={{
                  padding: "25px 30px",
                  borderBottom: "1px solid rgba(255,255,255,0.05)",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr 1fr 1fr",
                  alignItems: "center",
                  transition: "background 0.3s"
                }}>
                  <div>
                    <strong style={{ color: "white", fontSize: "1.1rem", display: "block" }}>{t.name}</strong>
                    <span style={{ color: "#888", fontSize: "0.8rem" }}>#{t.number}</span>
                  </div>
                  <div style={{ color: "rgba(255,255,255,0.8)", fontSize: "0.95rem" }}>
                    {t.arr !== "None" ? t.arr : "--"} <span style={{ opacity: 0.3 }}>/</span> {t.dep !== "None" ? t.dep : "--"}
                  </div>
                  <div>
                    <div style={{ color: t.delay.includes("On Time") ? "#4ade80" : "#fb7185", fontWeight: "700", fontSize: "0.9rem" }}>
                      {t.delay}
                    </div>
                  </div>
                  <div style={{ textAlign: "right", color: "#d4af37", fontWeight: "800", fontSize: "1.1rem" }}>
                    {t.platform || "TBD"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {results.length === 0 && stationCode && !loading && (
          <div style={{ textAlign: "center", padding: "40px", opacity: 0.5 }}>
            No active manifest data identified for this terminal.
          </div>
        )}
      </div>
    </div>
  );
}

export default StationBoard;
