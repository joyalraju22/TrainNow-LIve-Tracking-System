import { useEffect, useState } from "react";
import { MdQrCodeScanner } from "react-icons/md";
import adminService from "../services/adminService";
import AdminScanner from "./AdminScanner";
import "./Admin.css";

/**
 * AdminDashboard — fetches real stats from MongoDB via adminService.
 */
function AdminDashboard() {
  const [stats, setStats] = useState({ trainCount: 0, userCount: 0, stationCount: 0 });
  const [metrics, setMetrics] = useState({ neural: 88, core: 42, sat: 94 });
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [msg, setMsg] = useState('');
  const [showScanner, setShowScanner] = useState(false);

  /* Live telemetry animation */
  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => ({
        neural: Math.min(100, Math.max(80, prev.neural + (Math.random() * 4 - 2))),
        core: Math.min(100, Math.max(30, prev.core + (Math.random() * 6 - 3))),
        sat: Math.min(100, Math.max(90, prev.sat + (Math.random() * 2 - 1)))
      }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  /* Fetch real stats from backend */
  useEffect(() => {
    adminService.getStats()
      .then(data => setStats(data))
      .finally(() => setLoading(false));
  }, []);

  const handleSeed = async () => {
    if (!window.confirm("Initialize the 13 strategic fleet assets in the database?")) return;
    setSeeding(true);
    try {
      const result = await adminService.seedTrains();
      setMsg(`✓ ${result.upserted ?? 0} assets seeded, ${result.matched ?? 0} already existed.`);
      const fresh = await adminService.getStats();
      setStats(fresh);
    } catch (err) {
      setMsg(`✗ Seed failed: ${err.message}`);
    } finally {
      setSeeding(false);
      setTimeout(() => setMsg(''), 4000);
    }
  };

  const getSystemHealth = () => {
    if (stats.trainCount > 0)
      return { color: "#10b981", text: "Optimal", glow: "rgba(16,185,129,0.3)" };
    return { color: "#f59e0b", text: "Limited Data", glow: "rgba(245,158,11,0.3)" };
  };

  const health = getSystemHealth();

  return (
    <div style={{ padding: "60px 5%" }} className="animate-fade-in-up">

      {/* ── PAGE HEADER ── */}
      <div className="admin-page-header">
        <span className="admin-page-eyebrow">Secure Access</span>
        <h1 className="admin-page-title">
          Strategic <span>Intelligence</span>
        </h1>
        <p className="admin-page-subtitle">
          Real-time telemetry and fleet orchestration overview
        </p>
      </div>

      {/* ── STATS GRID ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "25px", marginBottom: "50px" }}>

        <div className="admin-stat-card stagger-1">
          <div style={{ position: "absolute", top: 0, right: 0, width: "100px", height: "100px", background: "radial-gradient(circle, rgba(212,175,55,0.1) 0%, transparent 70%)", filter: "blur(20px)" }} />
          <span className="admin-stat-label">Active Fleet</span>
          <p className="admin-stat-value">{loading ? "—" : stats.trainCount}</p>
          <p className="admin-stat-hint">Live Engines in MongoDB</p>
        </div>

        <div className="admin-stat-card stagger-2">
          <div style={{ position: "absolute", bottom: 0, left: 0, width: "100px", height: "100px", background: "radial-gradient(circle, rgba(255,255,255,0.05) 0%, transparent 70%)", filter: "blur(20px)" }} />
          <span className="admin-stat-label">Verified Agents</span>
          <p className="admin-stat-value">{loading ? "—" : stats.userCount}</p>
          <p className="admin-stat-hint">Registered Accounts</p>
        </div>

        <div className="admin-stat-card stagger-3">
          <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: "150px", height: "150px", background: `radial-gradient(circle, ${health.glow} 0%, transparent 70%)`, filter: "blur(30px)", zIndex: -1 }} />
          <span className="admin-stat-label">System Integrity</span>
          <p className="admin-stat-value" style={{ color: health.color, fontSize: "3rem", filter: `drop-shadow(0 0 10px ${health.glow})` }}>
            {loading ? "—" : health.text}
          </p>
          <p className="admin-stat-hint">Encryption Module</p>
        </div>

        <div className="admin-stat-card stagger-4">
          <div style={{ position: "absolute", top: 0, left: 0, width: "100px", height: "100px", background: "radial-gradient(circle, rgba(46,204,113,0.08) 0%, transparent 70%)", filter: "blur(20px)" }} />
          <span className="admin-stat-label">Station Nodes</span>
          <p className="admin-stat-value" style={{ color: "#10b981" }}>{loading ? "—" : stats.stationCount}</p>
          <p className="admin-stat-hint">Geo-nodes in MongoDB</p>
        </div>
      </div>

      {/* ── OPERATIONS + TELEMETRY ── */}
      <div className="admin-ops-panels">
        {/* Operations Hub */}
        <div className="admin-glass-panel">
          <h2 className="admin-section-title">Operations Hub</h2>

          {msg && <div className="admin-success-msg">{msg}</div>}

          <div style={{ display: "flex", gap: "20px", flexWrap: "wrap", position: "relative", zIndex: 1 }}>
            <button
              onClick={handleSeed}
              disabled={seeding}
              className="outline-btn"
              style={{ height: "48px", borderColor: "rgba(212,175,55,0.4)", background: "linear-gradient(90deg, rgba(212,175,55,0.1) 0%, transparent 100%)", opacity: seeding ? 0.6 : 1 }}
            >
              {seeding ? "SEEDING…" : "SEED REAL ASSETS"}
            </button>

            <button
              onClick={() => setShowScanner(true)}
              className="gold-btn"
              style={{ height: "48px", display: "flex", alignItems: "center", gap: "10px", padding: "0 25px" }}
            >
              <MdQrCodeScanner style={{ fontSize: "1.4rem" }} />
              QR SCANNER
            </button>

            <p style={{ fontSize: "0.9rem", color: "rgba(255,255,255,0.4)", marginTop: "10px", lineHeight: 1.6, width: "100%" }}>
              Populate the database with the 13 strategic fleet assets or verify passenger tickets via QR.<br />
              Use the sidebar to manage trains and station nodes.
            </p>
          </div>
        </div>

        {/* Telemetry */}
        <div className="admin-glass-panel">
          <span className="admin-page-eyebrow" style={{ marginBottom: "25px" }}>Strategic Telemetry</span>
          <div className="admin-telemetry-wrap">
            <TelemetryMetric label="Neural Sync" percentage={Math.round(metrics.neural)} color="#d4af37" />
            <TelemetryMetric label="Core Load" percentage={Math.round(metrics.core)} color="#10b981" />
            <TelemetryMetric label="Sat-Link" percentage={Math.round(metrics.sat)} color="#3b82f6" />
          </div>
        </div>
      </div>

      {showScanner && <AdminScanner onClose={() => setShowScanner(false)} />}
    </div>
  );
}

function TelemetryMetric({ label, percentage, color }) {
  return (
    <div className="admin-telemetry-row">
      <div className="admin-telemetry-header">
        <span className="admin-telemetry-label">{label}</span>
        <span className="admin-telemetry-pct" style={{ color, textShadow: `0 0 10px ${color}` }}>{percentage}%</span>
      </div>
      <div className="admin-telemetry-track">
        <div className="admin-telemetry-glow" style={{ width: `${percentage}%`, background: color }} />
        <div className="admin-telemetry-fill" style={{ width: `${percentage}%`, background: `linear-gradient(90deg, transparent 0%, ${color} 100%)`, boxShadow: `0 0 15px ${color}` }}>
          <div className="admin-telemetry-end-dot" style={{ boxShadow: `0 0 10px 2px ${color}` }} />
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
