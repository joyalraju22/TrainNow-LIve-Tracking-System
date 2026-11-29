import { Outlet, useLocation } from "react-router-dom";
import Navbar from "./Navbar";

function Layout() {
  const location = useLocation();
  const excludedPaths = ["/", "/login", "/register"];
  const isExcluded = excludedPaths.includes(location.pathname);

  return (
    <>
      <Navbar />

      {!isExcluded && (
        <div className="premium-train-bg">
          <div className="train-overlay"></div>
          <div className="light-sweep"></div>
        </div>
      )}

      <div style={{ position: "relative", zIndex: 1, paddingTop: "80px" }}>
        <Outlet />
      </div>
    </>
  );
}

export default Layout;
