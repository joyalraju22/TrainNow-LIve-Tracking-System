import { useEffect, useState, useCallback } from "react";
import adminService from "../services/adminService";
import "./Admin.css";

/**
 * AdminLogistics — station CRUD via MongoDB backend through adminService.
 */
function AdminLogistics() {
    const [stations, setStations] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [editingId, setEditingId] = useState(null);   // MongoDB _id
    const [form, setForm] = useState(emptyForm());
    const [apiLoading, setApiLoading] = useState(false);
    const [msg, setMsg] = useState('');

    function emptyForm() {
        return { name: "", code: "", city: "", lat: "", lng: "" };
    }

    const showMsg = (text) => {
        setMsg(text);
        setTimeout(() => setMsg(''), 2500);
    };

    /* Load stations from backend */
    const loadStations = useCallback(async () => {
        const data = await adminService.getStations();
        setStations(data);
    }, []);

    useEffect(() => { loadStations(); }, [loadStations]);

    /* Seed stations from backend utils/stations.json */
    const handleSeed = async () => {
        if (!window.confirm("Seed all stations from stations.json into the database?")) return;
        setApiLoading(true);
        try {
            const result = await adminService.seedStations();
            showMsg(`✓ ${result.upserted ?? 0} stations seeded.`);
            await loadStations();
        } catch (err) {
            showMsg(`✗ Seed failed: ${err.message}`);
        } finally {
            setApiLoading(false);
        }
    };

    const handleSave = async () => {
        if (!form.name || !form.code) {
            alert("⚠️ Name and Code are mandatory.");
            return;
        }
        setApiLoading(true);
        try {
            if (editingId) {
                await adminService.updateStation(editingId, {
                    name: form.name, code: form.code.toUpperCase(),
                    city: form.city, lat: parseFloat(form.lat) || undefined, lng: parseFloat(form.lng) || undefined
                });
                showMsg("✓ Node updated");
                setEditingId(null);
            } else {
                await adminService.createStation({
                    name: form.name, code: form.code.toUpperCase(),
                    city: form.city, lat: parseFloat(form.lat) || undefined, lng: parseFloat(form.lng) || undefined
                });
                showMsg("✓ Node initialized");
            }
            setForm(emptyForm());
            await loadStations();
        } catch (err) {
            alert(`✗ ${err.message}`);
        } finally {
            setApiLoading(false);
        }
    };

    const filtered = stations.filter(s =>
        s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.code?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.city?.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div style={{ padding: "60px 40px" }} className="animate-fade-in-up">

            {/* ── PAGE HEADER ── */}
            <header className="admin-page-header">
                <span className="admin-page-eyebrow">Logistics Core</span>
                <h1 className="admin-page-title">Station <span>Network</span> Maintenance</h1>
                <p className="admin-page-subtitle">Configure telemetry nodes and geometric positioning</p>
            </header>

            {msg && <div className="admin-success-msg">{msg}</div>}

            {/* ── FORM ── */}
            <div className="admin-form-panel">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "25px" }}>
                    <h2 className="admin-form-title" style={{ margin: 0 }}>
                        {editingId ? "Modify Station Node" : "Register New Station Node"}
                    </h2>
                    <button onClick={handleSeed} disabled={apiLoading} className="outline-btn"
                        style={{ fontSize: "0.8rem", padding: "8px 18px", borderColor: "rgba(212,175,55,0.4)" }}>
                        {apiLoading ? "SEEDING…" : "SEED FROM DB"}
                    </button>
                </div>

                <div className="admin-form-grid admin-form-grid-5" style={{ marginBottom: "35px" }}>
                    <AdminInput label="Station Name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
                    <AdminInput label="Code" value={form.code} onChange={v => setForm({ ...form, code: v.toUpperCase() })} />
                    <AdminInput label="City" value={form.city} onChange={v => setForm({ ...form, city: v })} />
                    <AdminInput label="Latitude" value={form.lat} onChange={v => setForm({ ...form, lat: v })} />
                    <AdminInput label="Longitude" value={form.lng} onChange={v => setForm({ ...form, lng: v })} />
                </div>

                <div style={{ display: "flex", gap: "15px" }}>
                    <button onClick={handleSave} disabled={apiLoading} className="gold-btn">
                        {apiLoading ? "SAVING…" : (editingId ? "COMMIT NODE UPDATE" : "INITIALIZE NODE")}
                    </button>
                    {editingId && (
                        <button onClick={() => { setEditingId(null); setForm(emptyForm()); }} className="outline-btn">ABORT</button>
                    )}
                </div>
            </div>

            {/* ── SEARCH BAR ── */}
            <div className="admin-filter-bar">
                <input className="admin-search-input" type="text"
                    placeholder="🔍  Search Global Inventory..." value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)} />
                <span className="admin-count-badge">{filtered.length} NODES LOGGED</span>
            </div>

            {/* ── STATION LIST ── */}
            <div style={{ display: "flex", flexDirection: "column", gap: "15px" }}>
                {filtered.slice(0, 50).map((s, idx) => (
                    <div key={s._id || idx} className="admin-node-card">
                        <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
                            <div className="admin-node-dot" />
                            <div>
                                <h4 className="admin-node-name">
                                    {s.name}
                                    <span className="admin-node-code">{s.code || "???"}</span>
                                </h4>
                                <p className="admin-node-meta">
                                    City: {s.city || "Unknown"} &nbsp;|&nbsp; Pos: {s.lat || "0.00"}, {s.lng || "0.00"}
                                </p>
                            </div>
                        </div>
                        <button
                            onClick={() => { setEditingId(s._id); setForm({ name: s.name, code: s.code, city: s.city || "", lat: s.lat || "", lng: s.lng || "" }); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                            className="outline-btn" style={{ padding: "8px 20px", fontSize: "0.8rem" }}>
                            EDIT NODE
                        </button>
                    </div>
                ))}

                {filtered.length === 0 && (
                    <div style={{ textAlign: "center", padding: "60px 0", color: "rgba(255,255,255,0.3)" }}>
                        <div style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1.8rem", marginBottom: "8px", color: "rgba(212,175,55,0.4)" }}>
                            No Nodes Found
                        </div>
                        <p style={{ fontSize: "0.9rem" }}>Seed stations or add one above.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

function AdminInput({ label, value, onChange }) {
    return (
        <div>
            <label className="admin-label">{label}</label>
            <input className="admin-input" type="text" value={value || ""}
                onChange={e => onChange(e.target.value)} />
        </div>
    );
}

export default AdminLogistics;
