import React from "react";
import { Navigate, Outlet } from "react-router-dom";

/**
 * ProtectedRoute component to restrict access to admin pages.
 * It checks for the 'isAdmin' flag in localStorage.
 */
const ProtectedRoute = () => {
    const isAdmin = localStorage.getItem("isAdmin") === "true";

    if (!isAdmin) {
        // Redirect to login if not an admin
        return <Navigate to="/login" replace />;
    }

    // If admin, render the child routes (via Outlet)
    return <Outlet />;
};

export default ProtectedRoute;
