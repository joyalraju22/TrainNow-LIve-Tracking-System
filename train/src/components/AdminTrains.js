import { useEffect, useState, useCallback } from "react";
import adminService from "../services/adminService";
import "./Admin.css";

/**
 * AdminTrains — full CRUD via MongoDB backend through adminService.
 */
function AdminTrains() {
  const [trains, setTrains] = useState([]);
  const [filteredTrains, setFilteredTrains] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("number");
  const [form, setForm] = useState(emptyForm());
  const [stationSuggestions, setStationSuggestions] = useState([]);
  const [activeSuggestionIdx, setActiveSuggestionIdx] = useState(null);
  const [editingId, setEditingId] = useState(null);   // MongoDB _id
  const [successMessage, setSuccessMessage] = useState("");
  const [apiLoading, setApiLoading] = useState(false);

  function emptyForm() {
    return {
      number: "", name: "", currentStation: "",
      route: [
        { code: "", station: "", arr: "None", dep: "" },
        { code: "", station: "", arr: "", dep: "None" }
      ]
    };
  }

  /* Load trains from backend */
  const loadTrains = useCallback(async () => {
    const data = await adminService.getTrains();
    setTrains(data);
  }, []);

  useEffect(() => { loadTrains(); }, [loadTrains]);

  /* Search + sort */
  useEffect(() => {
    let filtered = trains.filter(t =>
      t.number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.currentStation?.toLowerCase().includes(searchTerm.toLowerCase())
    );
    filtered.sort((a, b) => {
      if (sortBy === "number") return (a.number || "").localeCompare(b.number || "");
      if (sortBy === "name") return (a.name || "").localeCompare(b.name || "");
      if (sortBy === "station") return (a.currentStation || "").localeCompare(b.currentStation || "");
      return 0;
    });
    setFilteredTrains(filtered);
  }, [searchTerm, sortBy, trains]);

  const showSuccess = (msg) => {
    setSuccessMessage(msg);
    setTimeout(() => setSuccessMessage(""), 2500);
  };

  /* SUBMIT — create or update */
  const handleSubmit = async () => {
    if (!form.number.trim() || !form.name.trim()) {
      alert("⚠️ Identification Number and Train Nomenclature are required");
      return;
    }
    if (!form.route.every(s => s.station.trim())) {
      alert("⚠️ All route stops must have a station defined");
      return;
    }
    setApiLoading(true);
    try {
      if (editingId) {
        await adminService.updateTrain(editingId, form);
        showSuccess("✓ Schedule Updated");
        setEditingId(null);
      } else {
        await adminService.createTrain(form);
        showSuccess("✓ Fleet Asset Initialized");
      }
      setForm(emptyForm());
      await loadTrains();
    } catch (err) {
      alert(`✗ ${err.message}`);
    } finally {
      setApiLoading(false);
    }
  };

  const handleEdit = (train) => {
    setForm({
      number: train.number,
      name: train.name,
      currentStation: train.currentStation || "",
      route: train.route?.length
        ? train.route
        : [{ code: "", station: "", arr: "None", dep: "" }, { code: "", station: "", arr: "", dep: "None" }]
    });
    setEditingId(train._id);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (train) => {
    if (!window.confirm(`Delete ${train.number} – ${train.name}?`)) return;
    setApiLoading(true);
    try {
      await adminService.deleteTrain(train._id);
      showSuccess("✓ Train deleted");
      await loadTrains();
    } catch (err) {
      alert(`✗ ${err.message}`);
    } finally {
      setApiLoading(false);
    }
  };

  const handleCancel = () => { setForm(emptyForm()); setEditingId(null); };

  const addRouteStop = () => {
    const r = [...form.route];
    r[r.length - 1] = { ...r[r.length - 1], dep: "" };
    r.push({ code: "", station: "", arr: "", dep: "None" });
    setForm({ ...form, route: r });
  };

  const removeRouteStop = (idx) => {
    if (form.route.length <= 2) return;
    const r = form.route.filter((_, i) => i !== idx);
    r[r.length - 1] = { ...r[r.length - 1], dep: "None" };
    setForm({ ...form, route: r });
  };

  const updateRouteStop = (idx, field, val) => {
    const r = [...form.route];
    r[idx] = { ...r[idx], [field]: val };
    setForm({ ...form, route: r });

    if (field === "station" || field === "code") {
      const managedStations = JSON.parse(localStorage.getItem("adminStations") || "[]");
      const query = val.toLowerCase().trim();
      if (!query) { setStationSuggestions([]); return; }
      setStationSuggestions(managedStations.filter(s =>
        s.name?.toLowerCase().includes(query) || s.code?.toLowerCase().includes(query)
      ).slice(0, 5));
      setActiveSuggestionIdx(idx);
    }
  };

  return (
    <div style={{ padding: "60px 40px" }} className="animate-fade-in-up">

      {/* ── PAGE HEADER ── */}
      <header className="admin-page-header">
        <span className="admin-page-eyebrow">Fleet Intelligence</span>
        <h1 className="admin-page-title">Schedule <span>Architect</span></h1>
        <p className="admin-page-subtitle">Precise route engineering and fleet orchestration</p>
      </header>

      {/* ── SUCCESS MSG ── */}
      {successMessage && <div className="admin-success-msg">{successMessage}</div>}

      {/* ── ADD / EDIT FORM ── */}
      <div className="admin-form-panel">
        <div className="admin-form-grid admin-form-grid-3" style={{ marginBottom: "40px" }}>
          <div>
            <label className="admin-label">Identification Number</label>
            <input className="admin-input" type="text" value={form.number}
              onChange={e => setForm({ ...form, number: e.target.value.toUpperCase() })}
              placeholder="e.g., 22415" />
          </div>
          <div>
            <label className="admin-label">Train Nomenclature</label>
            <input className="admin-input" type="text" value={form.name}
              onChange={e => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Vande Bharat" />
          </div>
          <div>
            <label className="admin-label">Tactical Position</label>
            <input className="admin-input" type="text" value={form.currentStation}
              onChange={e => setForm({ ...form, currentStation: e.target.value })}
              placeholder="Current Location" />
          </div>
        </div>

        {/* Route Editor */}
        <div className="admin-route-editor">
          <div className="admin-route-header">
            <h3 className="admin-section-title" style={{ margin: 0 }}>Route Sequence</h3>
            <button onClick={addRouteStop} className="outline-btn" style={{ padding: "8px 20px", fontSize: "0.8rem" }}>
              + ADD STOP
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px", position: "relative" }}>
            <div className="admin-route-track-line" />
            {form.route.map((stop, idx) => (
              <div key={idx} className="admin-route-stop">
                <div className="admin-route-node-dot" />
                <div style={{ position: "relative" }}>
                  <input className="admin-input" style={{ padding: "10px 15px" }}
                    type="text" placeholder="Station Name" value={stop.station}
                    onChange={e => updateRouteStop(idx, "station", e.target.value)}
                    onBlur={() => setTimeout(() => setActiveSuggestionIdx(null), 200)} />
                  {activeSuggestionIdx === idx && stationSuggestions.length > 0 && (
                    <div className="admin-suggestion-dropdown">
                      {stationSuggestions.map((s, si) => (
                        <div key={si} className="admin-suggestion-item"
                          onClick={() => {
                            const r = [...form.route];
                            r[idx] = { ...r[idx], station: s.name, code: s.code };
                            setForm({ ...form, route: r });
                            setStationSuggestions([]);
                            setActiveSuggestionIdx(null);
                          }}>
                          <span className="admin-suggestion-code">{s.code}</span>{s.name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <input className="admin-input" style={{ padding: "10px 15px" }} type="text"
                  placeholder="CODE" value={stop.code}
                  onChange={e => updateRouteStop(idx, "code", e.target.value.toUpperCase())} />
                <input className="admin-input" style={{ padding: "10px 15px" }} type="text"
                  placeholder="Arrive" value={stop.arr} disabled={idx === 0}
                  onChange={e => updateRouteStop(idx, "arr", e.target.value)} />
                <input className="admin-input" style={{ padding: "10px 15px" }} type="text"
                  placeholder="Depart" value={stop.dep} disabled={idx === form.route.length - 1}
                  onChange={e => updateRouteStop(idx, "dep", e.target.value)} />
                <button className="admin-route-remove-btn"
                  onClick={() => removeRouteStop(idx)} disabled={form.route.length <= 2}>×</button>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", gap: "15px" }}>
          <button onClick={handleSubmit} disabled={apiLoading} className="gold-btn">
            {apiLoading ? "SAVING…" : (editingId ? "COMMIT SCHEDULE" : "INITIALIZE FLEET ASSET")}
          </button>
          {editingId && <button onClick={handleCancel} className="outline-btn">ABORT MISSION</button>}
        </div>
      </div>

      {/* ── FILTER BAR ── */}
      <div className="admin-filter-bar">
        <input className="admin-search-input" type="text"
          placeholder="🔍  Search Fleet Inventory..." value={searchTerm}
          onChange={e => setSearchTerm(e.target.value)} />
        <select className="admin-sort-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
          <option value="number" style={{ background: "#050508" }}>Sequential ID</option>
          <option value="name" style={{ background: "#050508" }}>Class Nomenclature</option>
          <option value="station" style={{ background: "#050508" }}>Tactical Position</option>
        </select>
        <span className="admin-count-badge">{filteredTrains.length} ASSETS LOGGED</span>
      </div>

      {/* ── FLEET LIST ── */}
      <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
        {filteredTrains.map((train, idx) => (
          <div key={train._id || idx} className="admin-fleet-card">
            <div className="glow-bg" />
            <div style={{ flex: 1, zIndex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: "15px", marginBottom: "12px" }}>
                <span className="admin-fleet-num">{train.number}</span>
                <h4 className="admin-fleet-name">{train.name}</h4>
              </div>
              <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                {train.route?.map((stop, i) => (
                  <span key={i} style={{ fontSize: "0.75rem", color: "rgba(255,255,255,0.4)" }}>
                    {stop.code}{i < train.route.length - 1 && " →"}
                  </span>
                ))}
              </div>
            </div>
            <div style={{ display: "flex", gap: "12px" }}>
              <button onClick={() => handleEdit(train)} className="outline-btn" style={{ fontSize: "0.8rem", padding: "10px 20px" }}>EDIT</button>
              <button onClick={() => handleDelete(train)} disabled={apiLoading}
                className="outline-btn" style={{ fontSize: "0.8rem", padding: "10px 20px", color: "#ef4444", borderColor: "rgba(239,68,68,0.3)" }}>DELETE</button>
            </div>
          </div>
        ))}

        {filteredTrains.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 0", color: "rgba(255,255,255,0.3)" }}>
            <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "2rem", marginBottom: "10px", color: "rgba(212,175,55,0.4)" }}>
              Fleet Uncharted
            </div>
            <p style={{ fontSize: "0.9rem", letterSpacing: "1px" }}>No assets found. Seed assets from the dashboard or add one above.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminTrains;
