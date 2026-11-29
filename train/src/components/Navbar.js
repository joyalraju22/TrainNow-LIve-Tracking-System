import { Link, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { isAuthenticated, logoutUser, isUserAdmin } from "../utils/auth";
import { MdKeyboardArrowDown, MdAccountCircle, MdLogout, MdDashboard, MdSearch, MdTimeline, MdExplore, MdConfirmationNumber, MdEventSeat, MdListAlt } from "react-icons/md";


function Navbar() {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();
  const [logoHover, setLogoHover] = useState(false);
  const [animateNav, setAnimateNav] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [username, setUsername] = useState("");

  useEffect(() => {
    setIsLoggedIn(isAuthenticated());
    setIsAdmin(isUserAdmin());

    // Get username from localStorage
    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    setUsername(storedUser.username || "Account");
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimateNav(true);
    }, 100);

    return () => clearTimeout(timer);
  }, []);


  const handleLogout = () => {
    logoutUser();
    setIsLoggedIn(false);
    navigate("/");
  };

  return (
    <nav
      style={{
        ...navbarStyle,

        opacity: animateNav ? 1 : 0,
        background: animateNav
          ? navbarStyle.background
          : "transparent",
        transform: animateNav ? "translateY(0)" : "translateY(-40px)",
        transition: "all 1s ease"
      }}
    >

      {/* LOGO */}
      <div
        style={{
          ...logoWrapper,
          opacity: animateNav ? 1 : 0,
          transform: animateNav ? "translateX(0)" : "translateX(-30px)",
          transition: "all 1.2s ease"
        }}
      >

        <Link
          to="/"
          style={{
            ...logoLink,
            transform: logoHover ? "scale(1.04)" : "scale(1)",
            transition: "all 0.35s ease"
          }}
          onMouseEnter={() => setLogoHover(true)}
          onMouseLeave={() => setLogoHover(false)}
        >
          <img
            src={`${process.env.PUBLIC_URL}/logo-icon.png`}
            alt="TrainNow Logo"
            style={{
              ...logoImage,
              filter: logoHover
                ? "drop-shadow(0 0 8px rgba(212,175,55,0.6))"
                : "none"
            }}
          />

          <span
            style={{
              ...logoText,
              background: "linear-gradient(90deg, #d4af37, #f5d27a)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              textShadow: logoHover
                ? "0 0 12px rgba(212,175,55,0.5)"
                : "none"
            }}
          >
            TrainNow
          </span>
        </Link>
      </div>


      {/* NAV LINKS */}
      {/* NAV LINKS */}
      <div
        style={{
          ...linksContainer,
          opacity: animateNav ? 1 : 0,
          transform: animateNav ? "translateX(0)" : "translateX(30px)",
          transition: "all 1.3s ease",
          transitionDelay: "0.2s"
        }}
      >


        {/* Primary */}
        <NavLink to="/" label="Home" />

        {/* Services Dropdown */}
        <div
          style={dropdownWrapper}
          onMouseEnter={() => setDropdownOpen(true)}
          onMouseLeave={() => setDropdownOpen(false)}
          onClick={() => setDropdownOpen(!dropdownOpen)}
        >
          <span style={{
            ...navLinkStyle,
            color: dropdownOpen ? "#eab506" : "#ffffff"
          }}>
            Services <MdKeyboardArrowDown style={{
              verticalAlign: "middle",
              transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
              transition: "transform 0.3s ease"
            }} />
          </span>

          {dropdownOpen && (
            <div style={dropdownMenu}>
              <Link to="/track-trains" className="dropdown-item-premium" style={dropdownItem}>
                <MdSearch style={dropdownIcon} />
                <span>Track Trains</span>
              </Link>
              <Link to="/live-status" className="dropdown-item-premium" style={dropdownItem}>
                <MdTimeline style={dropdownIcon} />
                <span>Live Status</span>
              </Link>
              <Link to="/route-map" className="dropdown-item-premium" style={dropdownItem}>
                <MdExplore style={dropdownIcon} />
                <span>Route Map</span>
              </Link>
              <Link to="/pnr-status" className="dropdown-item-premium" style={dropdownItem}>
                <MdConfirmationNumber style={dropdownIcon} />
                <span>PNR Status</span>
              </Link>
              <Link to="/booking" className="dropdown-item-premium" style={dropdownItem}>
                <MdEventSeat style={dropdownIcon} />
                <span>Book Tickets</span>
              </Link>
            </div>
          )}
        </div>

        {/* Utility */}
        <NavLink to="/help" label="Help" />

        {isLoggedIn ? (
          <div
            style={accountWrapper}
            onMouseEnter={() => setUserDropdownOpen(true)}
            onMouseLeave={() => setUserDropdownOpen(false)}
          >
            <div style={{
              ...accountTrigger,
              borderColor: userDropdownOpen ? "rgba(212, 175, 55, 0.4)" : "rgba(255,255,255,0.08)",
              background: userDropdownOpen ? "rgba(212, 175, 55, 0.05)" : "rgba(255,255,255,0.03)"
            }}>
              <MdAccountCircle style={{ fontSize: "1.6rem", color: "#eadd7a" }} />
              <span style={usernameText}>{username}</span>
              <MdKeyboardArrowDown style={{
                fontSize: "1.2rem",
                transform: userDropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                transition: "transform 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
                color: userDropdownOpen ? "#eadd7a" : "rgba(255,255,255,0.3)"
              }} />
            </div>

            {userDropdownOpen && (
              <div style={accountDropdown}>
                <div style={dropdownHeader}>
                  <p style={headerLabel}>Secure Session</p>
                  <p style={headerValue}>{username}</p>
                </div>

                <div style={dropdownDivider} />

                {isAdmin && (
                  <Link
                    to="/admin/dashboard"
                    className="dropdown-item-premium"
                    style={accountDropdownItem}
                  >
                    <MdDashboard style={dropdownIcon} />
                    <span>Admin Dashboard</span>
                  </Link>
                )}

                {!isAdmin && (
                  <Link
                    to="/my-bookings"
                    className="dropdown-item-premium"
                    style={accountDropdownItem}
                  >
                    <MdListAlt style={dropdownIcon} />
                    <span>My Bookings</span>
                  </Link>
                )}

                <button
                  onClick={handleLogout}
                  className="dropdown-item-premium logout-item"
                  style={accountDropdownItem}
                >
                  <MdLogout style={{ ...dropdownIcon, color: "#ff8585" }} />
                  <span style={{ color: "#ff8585" }}>Logout</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link to="/login" style={loginButton}>
            Login
          </Link>
        )}
      </div>

    </nav>
  );
}

/* Reusable NavLink Component */
function NavLink({ to, label }) {
  const [hover, setHover] = useState(false);

  return (
    <Link
      to={to}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        ...navLinkStyle,
        color: hover ? "#eab506" : "#ffffff",
        textShadow: hover
          ? "0 0 6px rgba(212,175,55,0.6)"
          : "none"
      }}
    >
      {label}
    </Link>
  );
}


/* ================= STYLES ================= */

const navbarStyle = {
  position: "fixed",
  top: 0,
  width: "100%",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  padding: "22px 8% 80px 8%",
  background: `
    linear-gradient(
      to bottom,
      rgba(0, 0, 0, 0.63) 0%,
      rgba(0, 0, 0, 0.84) 20%,
      rgb(0, 0, 0) 40%,
      rgba(0, 0, 0, 0.84) 65%,
      rgba(0, 0, 0, 0) 85%,
      rgba(0, 0, 0, 0) 100%
    )
  `,
  zIndex: 1000
};


const linksContainer = {
  display: "flex",
  gap: "30px",
  alignItems: "center"
};

const navLinkStyle = {
  fontFamily: "'Cormorant Garamond', serif",
  textDecoration: "none",
  color: "#ffffff",
  fontWeight: 500,
  fontSize: "1rem",
  letterSpacing: "1px",
  transition: "all 0.3s ease",
  position: "relative"
};


const loginButton = {
  fontFamily: "'Cormorant Garamond', serif",
  padding: "10px 18px",
  background: "#c79a29",
  color: "#000",
  borderRadius: "8px",
  textDecoration: "none",
  fontWeight: 600,
  fontSize: "1.05rem",
  letterSpacing: "1px",
  transition: "0.3s"
};


const logoWrapper = {
  display: "flex",
  alignItems: "center"
};

const logoLink = {
  display: "flex",
  alignItems: "center",
  gap: "10px",
  textDecoration: "none",
  cursor: "pointer"
};

const logoImage = {
  height: "60px",   // smaller icon
  width: "60px",
  objectFit: "contain",
  transition: "all 0.3s ease"
};

const logoText = {
  fontFamily: "'Cormorant Garamond', serif",
  fontSize: "1.55rem",   // slightly smaller text
  fontWeight: "500",
  color: "#d4af37",
  letterSpacing: "2px",
  lineHeight: "1",
  transition: "all 0.3s ease"
};

const dropdownWrapper = {
  position: "relative",
  cursor: "pointer",
  paddingBottom: "15px", // Bridge the gap
  marginBottom: "-15px"  // Compensate for padding
};

const dropdownMenu = {
  position: "absolute",
  top: "calc(100% - 10px)",
  left: 0,
  background: "rgba(5, 7, 12, 0.95)",
  backdropFilter: "blur(30px)",
  WebkitBackdropFilter: "blur(30px)",
  border: "1px solid rgba(234, 221, 122, 0.25)",
  borderRadius: "20px",
  padding: "12px",
  minWidth: "220px",
  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255,255,255,0.05)",
  zIndex: 1001,
  animation: "dropdownFadeIn 0.4s cubic-bezier(0.165, 0.84, 0.44, 1)"
};

const dropdownItem = {
  display: "flex",
  alignItems: "center",
  gap: "14px",
  padding: "12px 16px",
  color: "rgba(255,255,255,0.8)",
  textDecoration: "none",
  fontFamily: "'Cormorant Garamond', serif",
  fontSize: "1.1rem",
  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  border: "none",
  background: "transparent",
  width: "100%",
  textAlign: "left",
  cursor: "pointer",
  fontWeight: "500",
  letterSpacing: "0.5px"
};



const accountWrapper = {
  position: "relative",
  paddingBottom: "15px",
  marginBottom: "-15px",
  cursor: "pointer",
  zIndex: 2000
};

const accountTrigger = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  padding: "8px 20px",
  background: "rgba(255,255,255,0.03)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: "30px",
  transition: "all 0.4s cubic-bezier(0.165, 0.84, 0.44, 1)",
  boxShadow: "0 4px 15px rgba(0,0,0,0.1)"
};

const usernameText = {
  fontFamily: "'Cormorant Garamond', serif",
  fontSize: "1.1rem",
  fontWeight: "500",
  color: "#ffffff",
  letterSpacing: "0.5px",
  maxWidth: "120px",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis"
};

const accountDropdown = {
  position: "absolute",
  top: "calc(100% - 10px)",
  right: 0,
  background: "rgba(5, 7, 12, 0.95)",
  backdropFilter: "blur(30px)",
  WebkitBackdropFilter: "blur(30px)",
  border: "1px solid rgba(234, 221, 122, 0.25)",
  borderRadius: "20px",
  padding: "12px",
  minWidth: "240px",
  boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.7), inset 0 1px 0 rgba(255,255,255,0.05)",
  zIndex: 2001,
  animation: "dropdownFadeIn 0.4s cubic-bezier(0.165, 0.84, 0.44, 1)"
};

const dropdownHeader = {
  padding: "12px 16px",
};

const headerLabel = {
  fontFamily: "'Outfit', sans-serif",
  fontSize: "0.65rem",
  color: "rgba(255,255,255,0.35)",
  textTransform: "uppercase",
  letterSpacing: "2.5px",
  margin: "0 0 6px 0",
  fontWeight: "700"
};

const headerValue = {
  fontFamily: "'Cormorant Garamond', serif",
  fontSize: "1.4rem",
  fontWeight: "600",
  color: "#eadd7a",
  margin: 0,
  lineHeight: 1.1
};

const dropdownDivider = {
  height: "1px",
  background: "linear-gradient(90deg, transparent, rgba(234, 221, 122, 0.15), transparent)",
  margin: "10px 0"
};

const accountDropdownItem = {
  display: "flex",
  alignItems: "center",
  gap: "14px",
  padding: "12px 16px",
  color: "rgba(255,255,255,0.8)",
  textDecoration: "none",
  fontSize: "0.95rem",
  fontFamily: "'Outfit', sans-serif",
  borderRadius: "12px",
  transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
  border: "none",
  background: "transparent",
  width: "100%",
  textAlign: "left",
  cursor: "pointer",
  fontWeight: "400",
  letterSpacing: "0.3px"
};

const dropdownIcon = {
  fontSize: "1.3rem",
  color: "rgba(234, 221, 122, 0.6)",
  transition: "all 0.3s ease"
};


export default Navbar;
