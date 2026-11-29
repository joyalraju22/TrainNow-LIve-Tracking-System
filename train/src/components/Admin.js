import { useEffect } from "react";
import { useNavigate, Link, Outlet, useLocation } from "react-router-dom";
import {
  MdTrain,
  MdDashboard,
  MdRoute,
  MdExitToApp,
  MdArrowBack
} from "react-icons/md";
import "./Admin.css";

/**
 * AdminLayout component provides the sidebar and common layout for all admin pages.
 */
function AdminLayout() {
  const navigate = useNavigate();
  const location = useLocation();

  /* 🔒 ADMIN PROTECTION */
  useEffect(() => {
    if (!localStorage.getItem("isAdmin")) {
      navigate("/login");
    }
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("isAdmin");
    localStorage.removeItem("token");
    navigate("/login");
  };

  const currentPath = location.pathname;

  return (
    <div className="admin-layout">
      {/* Ambient background glow */}
      <div className="admin-bg-glow" />

      {/* ── SIDEBAR ── */}
      <aside className="admin-sidebar">
        {/* Brand */}
        <div className="admin-brand">
          <h1 className="admin-brand-title">
            <MdTrain /> TrainNow
          </h1>
          <p className="admin-brand-sub">Command Centre</p>
        </div>

        {/* Navigation */}
        <nav className="admin-nav">
          <div className="admin-nav-section-label">Operations</div>

          <SidebarLink
            to="/admin/dashboard"
            icon={<MdDashboard />}
            label="Dashboard"
            isActive={currentPath === "/admin" || currentPath === "/admin/dashboard"}
          />

          <SidebarLink
            to="/admin/trains"
            icon={<MdTrain />}
            label="Manage Trains"
            isActive={currentPath === "/admin/trains"}
          />

          <SidebarLink
            to="/admin/logistics"
            icon={<MdRoute />}
            label="Station Network"
            isActive={currentPath === "/admin/logistics"}
          />

          <div className="admin-nav-divider" />

          <SidebarLink
            to="/"
            icon={<MdArrowBack />}
            label="Exit to Public Site"
          />
        </nav>

        {/* Logout */}
        <div className="admin-sidebar-footer">
          <button className="admin-logout-btn" onClick={handleLogout}>
            <MdExitToApp /> Logout
          </button>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}

function SidebarLink({ to, icon, label, isActive, isComingSoon }) {
  return (
    <Link
      to={isComingSoon ? "#" : to}
      className={`admin-nav-link${isActive ? " active" : ""}`}
      style={{ opacity: isComingSoon ? 0.4 : 1, cursor: isComingSoon ? "not-allowed" : "pointer" }}
    >
      <div className="admin-nav-link-inner">
        <span className="admin-nav-icon">{icon}</span>
        {label}
      </div>
      {isComingSoon && (
        <span style={{ fontSize: "0.6rem", letterSpacing: "1px", background: "rgba(255,255,255,0.1)", padding: "2px 6px", borderRadius: "10px" }}>
          SOON
        </span>
      )}
    </Link>
  );
}

export default AdminLayout;
