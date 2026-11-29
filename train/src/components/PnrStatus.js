import { useState } from "react";
import { MdSearch, MdConfirmationNumber, MdPerson, MdEvent, MdSubtitles } from "react-icons/md";
import trainService from "../services/trainService";
import "../pages/TrackTrains.css";

const PnrStatus = () => {
    const [pnr, setPnr] = useState("");
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSearch = async (e) => {
        e.preventDefault();
        if (pnr.length !== 10) {
            setError("Please enter a valid 10-digit PNR number.");
            return;
        }

        setLoading(true);
        setError("");
        setData(null);

        try {
            const result = await trainService.getPnrStatus(pnr);
            if (result) {
                setData(result);
            } else {
                setError("Unable to find status for this PNR. It might be expired or invalid.");
            }
        } catch (err) {
            setError(err.message || "Satellite synchronization failed. Please check your connection.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: "100vh", padding: "120px 8% 80px", color: "white" }}>
            <div className="animate-fade-in-up" style={{ maxWidth: "900px", margin: "0 auto" }}>
                {/* Header Section */}
                <div style={{ textAlign: "center", marginBottom: "50px" }}>
                    <span style={{ fontSize: "0.8rem", color: "#d4af37", letterSpacing: "4px", textTransform: "uppercase", fontWeight: "600", marginBottom: "15px", display: "block" }}>
                        Official Verification Portal
                    </span>
                    <h1 className="glow-text" style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "3.5rem", color: "#d4af37", marginBottom: "20px" }}>
                        PNR Intelligence
                    </h1>
                    <p style={{ color: "rgba(255,255,255,0.6)", fontSize: "1.1rem", maxWidth: "600px", margin: "0 auto" }}>
                        Retrieve real-time booking status and manifest details directly from official rail servers.
                    </p>
                </div>

                {/* Search Bar */}
                <form onSubmit={handleSearch} className="premium-card" style={{ padding: "40px", borderRadius: "24px", marginBottom: "40px", background: "rgba(5, 5, 8, 0.98)", border: "1px solid rgba(212, 175, 55, 0.15)" }}>
                    <div style={{ display: "flex", gap: "20px", alignItems: "center" }}>
                        <div style={{ flex: 1, position: "relative" }}>
                            <MdConfirmationNumber style={{ position: "absolute", left: "20px", top: "50%", transform: "translateY(-50%)", color: "#d4af37", fontSize: "1.5rem" }} />
                            <input
                                type="text"
                                placeholder="Enter 10-Digit PNR Number"
                                value={pnr}
                                onChange={(e) => setPnr(e.target.value.replace(/\D/g, '').slice(0, 10))}
                                style={{
                                    width: "100%",
                                    padding: "18px 20px 18px 60px",
                                    background: "rgba(255,255,255,0.03)",
                                    border: "1px solid rgba(212, 175, 55, 0.2)",
                                    borderRadius: "12px",
                                    color: "white",
                                    fontSize: "1.2rem",
                                    fontFamily: "'Outfit', sans-serif",
                                    letterSpacing: "2px"
                                }}
                            />
                        </div>
                        <button
                            type="submit"
                            className="gold-btn"
                            disabled={loading}
                            style={{ padding: "18px 40px", borderRadius: "12px", display: "flex", alignItems: "center", gap: "10px" }}
                        >
                            {loading ? "SEARCHING..." : <><MdSearch style={{ fontSize: "1.5rem" }} /> VERIFY PNR</>}
                        </button>
                    </div>
                    {error && <p style={{ color: "#ef4444", marginTop: "15px", textAlign: "center", fontSize: "0.9rem" }}>{error}</p>}
                </form>

                {/* Results Section */}
                {data && (
                    <div className="animate-fade-in-up">
                        {/* Main Info Card */}
                        <div className="premium-card" style={{ padding: "40px", borderRadius: "24px", marginBottom: "30px", background: "rgba(5, 5, 8, 0.98)", border: "1px solid rgba(212, 175, 55, 0.15)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "40px", borderBottom: "1px solid rgba(255,255,255,0.05)", paddingBottom: "20px" }}>
                                <div>
                                    <span style={{ fontSize: "0.7rem", color: "#888", letterSpacing: "2px" }}>TRAIN IDENTIFIER</span>
                                    <h3 style={{ fontSize: "1.8rem", color: "white", margin: "5px 0" }}>{data.TrainNo} - {data.TrainName}</h3>
                                </div>
                                <div style={{ textAlign: "right" }}>
                                    <span style={{ fontSize: "0.7rem", color: "#888", letterSpacing: "2px" }}>DATE OF JOURNEY</span>
                                    <h3 style={{ fontSize: "1.8rem", color: "#d4af37", margin: "5px 0" }}>{data.DateOfJourney}</h3>
                                </div>
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "30px" }}>
                                <InfoItem icon={<MdEvent />} label="BOARDING" value={`${data.BoardingStation} (${data.From})`} />
                                <InfoItem icon={<MdEvent />} label="DESTINATION" value={`${data.ReservationUpto} (${data.To})`} />
                                <InfoItem icon={<MdSubtitles />} label="CLASS" value={data.Class} />
                                <InfoItem icon={<MdSubtitles />} label="CHART STATUS" value={data.ChartPrepared ? "PREPARED" : "NOT PREPARED"} highlight={data.ChartPrepared} />
                            </div>
                        </div>

                        {/* Passenger Details */}
                        <div className="premium-card" style={{ padding: "40px", borderRadius: "24px", background: "rgba(5, 5, 8, 0.98)", border: "1px solid rgba(212, 175, 55, 0.15)" }}>
                            <h3 style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "2rem", color: "#d4af37", marginBottom: "30px" }}>Manifest Details</h3>
                            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                                {data.PassengerStatus.map((p, idx) => (
                                    <div key={idx} style={{
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        padding: "20px 30px",
                                        background: "rgba(255,255,255,0.02)",
                                        borderRadius: "15px",
                                        border: "1px solid rgba(255,255,255,0.05)"
                                    }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "15px" }}>
                                            <div style={{ width: "40px", height: "40px", borderRadius: "50%", background: "rgba(212, 175, 55, 0.1)", display: "flex", alignItems: "center", justifyContent: "center", color: "#d4af37" }}>
                                                <MdPerson />
                                            </div>
                                            <span style={{ fontSize: "1.1rem", fontWeight: "600" }}>Passenger {idx + 1}</span>
                                        </div>
                                        <div style={{ textAlign: "right" }}>
                                            <div style={{ fontSize: "0.7rem", color: "#888", marginBottom: "5px" }}>BOOKING STATUS</div>
                                            <div style={{ color: "#d4af37", fontWeight: "700" }}>{p.BookingStatus}</div>
                                        </div>
                                        <div style={{ textAlign: "right" }}>
                                            <div style={{ fontSize: "0.7rem", color: "#888", marginBottom: "5px" }}>CURRENT STATUS</div>
                                            <div style={{ color: p.CurrentStatus.includes("CNF") ? "#4ade80" : "#fbbf24", fontWeight: "700" }}>{p.CurrentStatus}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

const InfoItem = ({ icon, label, value, highlight }) => (
    <div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#888", fontSize: "0.75rem", marginBottom: "8px", letterSpacing: "1px" }}>
            {icon} {label}
        </div>
        <div style={{ fontSize: "1.1rem", fontWeight: "600", color: highlight ? "#d4af37" : "white" }}>
            {value}
        </div>
    </div>
);

export default PnrStatus;
