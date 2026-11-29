import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { isAuthenticated } from "../utils/auth";
import bookingService from "../services/bookingService";
import { MdTrain, MdArrowForward, MdSearch, MdQrCode } from "react-icons/md";
import TicketView from "./TicketView";
import "./MyBookings.css";
import "../pages/TrackTrains.css";

function MyBookings() {
    const [bookings, setBookings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [cancelTarget, setCancelTarget] = useState(null);
    const [cancelling, setCancelling] = useState(false);
    const [selectedBooking, setSelectedBooking] = useState(null);
    const navigate = useNavigate();
    const loggedIn = isAuthenticated();

    const fetchBookings = useCallback(async () => {
        try {
            setLoading(true);
            const data = await bookingService.getMyBookings();
            setBookings(data.bookings || []);
        } catch (err) {
            console.error("Failed to fetch bookings:", err);
            setBookings([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        if (loggedIn) {
            fetchBookings();
        } else {
            setLoading(false);
        }
    }, [loggedIn, fetchBookings]);

    const handleCancel = async () => {
        if (!cancelTarget) return;
        setCancelling(true);
        try {
            await bookingService.cancelBooking(cancelTarget);
            setBookings(prev => prev.filter(b => b.id !== cancelTarget));
        } catch (err) {
            console.error("Cancel failed:", err);
        } finally {
            setCancelling(false);
            setCancelTarget(null);
        }
    };

    // Login prompt
    if (!loggedIn) {
        return (
            <div className="my-bookings-page">
                <div className="empty-bookings">
                    <div className="empty-bookings-icon">
                        <MdTrain style={{ fontSize: "inherit" }} />
                    </div>
                    <h2>Login Required</h2>
                    <p>Please sign in to view your reservations.</p>
                    <button className="gold-btn pulse-button" onClick={() => navigate("/login")} style={{ padding: "14px 40px", fontSize: "1rem" }}>
                        LOGIN TO CONTINUE
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="my-bookings-page">
            {/* HERO HEADER — matches LiveStatus hero panel */}
            <div className="route-header-panel" style={{ marginBottom: "40px" }}>
                <span className="premium-label">Reservation History</span>
                <h2
                    className="glow-text"
                    style={{
                        fontFamily: "'Cormorant Garamond', serif",
                        fontSize: "3.5rem",
                        color: "#d4af37",
                        marginBottom: "5px",
                        lineHeight: 1,
                        textShadow: "0 4px 20px rgba(212, 175, 55, 0.3)"
                    }}
                >
                    My <span style={{ color: "#fff" }}>Bookings</span>
                </h2>
                <p style={{ color: "#94a3b8", fontSize: "1.1rem", fontWeight: 300, letterSpacing: "2px", textTransform: "uppercase", margin: 0 }}>
                    Your complete journey records
                </p>
            </div>

            {/* Loading */}
            {loading && (
                <div className="bookings-loading">
                    <div className="bookings-spinner" />
                    <h3 className="glow-text" style={{ fontFamily: "'Cormorant Garamond', serif", fontSize: "1.5rem", color: "#d4af37" }}>
                        Fetching Reservations...
                    </h3>
                </div>
            )}

            {/* Empty State */}
            {!loading && bookings.length === 0 && (
                <div className="empty-bookings">
                    <div className="empty-bookings-icon">
                        <MdSearch style={{ fontSize: "inherit" }} />
                    </div>
                    <h2>No Reservations Found</h2>
                    <p>You haven't made any reservations yet. Start your premium journey today.</p>
                    <button className="gold-btn pulse-button" onClick={() => navigate("/booking")} style={{ padding: "14px 40px", fontSize: "1rem" }}>
                        BOOK YOUR FIRST TICKET
                    </button>
                </div>
            )}

            {/* Bookings List */}
            {!loading && bookings.length > 0 && (
                <div className="booking-list">
                    {bookings.map((booking) => (
                        <div key={booking.id} className={`booking-entry ${booking.status.toLowerCase()}`}>
                            {/* Header */}
                            <div className="booking-entry-header">
                                <div className="booking-train-info">
                                    <span className="booking-train-name">{booking.trainName}</span>
                                    <span className="booking-train-number">#{booking.trainNumber}</span>
                                </div>
                                <span className={`booking-status ${booking.status.toLowerCase()}`}>
                                    {booking.status}
                                </span>
                            </div>

                            {/* Body */}
                            <div className="booking-entry-body">
                                <div className="booking-route">
                                    <span className="booking-station">{booking.fromStation}</span>
                                    <span className="booking-route-arrow"><MdArrowForward /></span>
                                    <span className="booking-station">{booking.toStation}</span>
                                </div>

                                <div className="booking-meta-grid">
                                    <div className="booking-meta-item">
                                        <span className="booking-meta-label">PNR</span>
                                        <span className="booking-meta-value" style={{ color: "#d4af37", fontFamily: "'Outfit', monospace", letterSpacing: "2px" }}>
                                            {booking.pnr}
                                        </span>
                                    </div>
                                    <div className="booking-meta-item">
                                        <span className="booking-meta-label">Journey Date</span>
                                        <span className="booking-meta-value">{booking.journeyDate}</span>
                                    </div>
                                    <div className="booking-meta-item">
                                        <span className="booking-meta-label">Class</span>
                                        <span className="booking-meta-value">{booking.className}</span>
                                    </div>
                                    <div className="booking-meta-item">
                                        <span className="booking-meta-label">Total Fare</span>
                                        <span className="booking-meta-value" style={{ color: "#d4af37" }}>₹{booking.totalFare}</span>
                                    </div>
                                    <div className="booking-meta-item">
                                        <span className="booking-meta-label">Passengers</span>
                                        <span className="booking-meta-value">{booking.passengers.length}</span>
                                    </div>
                                    <div className="booking-meta-item">
                                        <span className="booking-meta-label">Booked On</span>
                                        <span className="booking-meta-value">
                                            {new Date(booking.bookedAt).toLocaleDateString("en-IN", {
                                                day: "numeric", month: "short", year: "numeric"
                                            })}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="booking-entry-footer">
                                <span className="booking-passengers-summary">
                                    {booking.passengers.map(p => p.name).join(", ")}
                                </span>
                                {booking.status !== "Cancelled" && (
                                    <div style={{ display: "flex", gap: "10px" }}>
                                        <button
                                            className="ticket-btn"
                                            onClick={() => setSelectedBooking(booking)}
                                            style={{
                                                padding: "10px 18px",
                                                background: "rgba(212, 175, 55, 0.1)",
                                                border: "1px solid rgba(212, 175, 55, 0.3)",
                                                color: "#d4af37",
                                                borderRadius: "10px",
                                                cursor: "pointer",
                                                fontSize: "0.9rem",
                                                display: "flex",
                                                alignItems: "center",
                                                gap: "8px",
                                                fontWeight: 600,
                                                transition: "0.3s"
                                            }}
                                        >
                                            <MdQrCode /> View Pass
                                        </button>
                                        <button
                                            className="cancel-btn"
                                            onClick={() => setCancelTarget(booking.id)}
                                        >
                                            Cancel Booking
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {selectedBooking && (
                <TicketView
                    booking={selectedBooking}
                    onClose={() => setSelectedBooking(null)}
                />
            )}

            {/* Cancel Confirmation Dialog */}
            {cancelTarget && (
                <div className="cancel-overlay" onClick={() => !cancelling && setCancelTarget(null)}>
                    <div className="cancel-dialog" onClick={(e) => e.stopPropagation()}>
                        <h3>Cancel Booking?</h3>
                        <p>This action cannot be undone. A refund will be processed within 3-5 business days.</p>
                        <div className="cancel-dialog-actions">
                            <button
                                className="outline-btn"
                                onClick={() => setCancelTarget(null)}
                                disabled={cancelling}
                                style={{
                                    padding: "12px 30px",
                                    background: "none",
                                    border: "1px solid rgba(255,255,255,0.15)",
                                    color: "rgba(255,255,255,0.7)",
                                    borderRadius: "10px",
                                    cursor: "pointer",
                                    fontSize: "0.9rem",
                                    fontFamily: "'Outfit', sans-serif"
                                }}
                            >
                                Keep Booking
                            </button>
                            <button
                                onClick={handleCancel}
                                disabled={cancelling}
                                style={{
                                    padding: "12px 30px",
                                    background: "linear-gradient(135deg, #ff6b6b, #cc4444)",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "10px",
                                    cursor: "pointer",
                                    fontSize: "0.9rem",
                                    fontFamily: "'Outfit', sans-serif",
                                    fontWeight: 600
                                }}
                            >
                                {cancelling ? "Cancelling..." : "Yes, Cancel"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default MyBookings;
