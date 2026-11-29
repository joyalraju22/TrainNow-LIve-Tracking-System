import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { isAuthenticated } from "../utils/auth";
import bookingService from "../services/bookingService";
import trainService from "../services/trainService";
import TicketView from "./TicketView";
import { MdTrain, MdEventSeat, MdPerson, MdPayment, MdCheckCircle, MdArrowForward, MdArrowBack, MdAdd, MdClose } from "react-icons/md";
import "./BookingPage.css";
import "../pages/TrackTrains.css";

const STEPS = [
    { label: "Search", icon: <MdTrain /> },
    { label: "Select", icon: <MdEventSeat /> },
    { label: "Passengers", icon: <MdPerson /> },
    { label: "Payment", icon: <MdPayment /> },
    { label: "Confirmed", icon: <MdCheckCircle /> },
];

const CLASS_OPTIONS = [
    { code: "SL", name: "Sleeper", farePerKm: 0.55 },
    { code: "3A", name: "AC 3 Tier", farePerKm: 1.35 },
    { code: "2A", name: "AC 2 Tier", farePerKm: 2.10 },
    { code: "1A", name: "AC First Class", farePerKm: 3.50 },
];

function BookingPage() {
    const [step, setStep] = useState(0);
    const navigate = useNavigate();

    // Step 1: Search
    const [trainQuery, setTrainQuery] = useState("");
    const [trainSuggestions, setTrainSuggestions] = useState([]);
    const [selectedTrain, setSelectedTrain] = useState(null);
    const [fromStation, setFromStation] = useState("");
    const [toStation, setToStation] = useState("");
    const [journeyDate, setJourneyDate] = useState("");
    const [trainStations, setTrainStations] = useState([]);
    const [showTrainDropdown, setShowTrainDropdown] = useState(false);

    // Step 2: Select class
    const [availability, setAvailability] = useState([]);
    const [selectedClass, setSelectedClass] = useState(null);
    const [loadingAvailability, setLoadingAvailability] = useState(false);

    // Step 3: Passengers
    const [passengers, setPassengers] = useState([
        { name: "", age: "", gender: "Male", berthPreference: "No Preference" }
    ]);

    // Step 4: Payment
    const [paymentMethod, setPaymentMethod] = useState("UPI");
    const [processing, setProcessing] = useState(false);

    // Step 5: Confirmation
    const [bookingResult, setBookingResult] = useState(null);
    const [showTicket, setShowTicket] = useState(false);

    const [error, setError] = useState("");

    // Check auth
    const loggedIn = isAuthenticated();

    // Train search
    const searchTrains = useCallback(async (query) => {
        if (query.length < 2) {
            setTrainSuggestions([]);
            return;
        }
        try {
            const results = await trainService.searchTrains(query);
            setTrainSuggestions(results.slice(0, 8));
        } catch {
            setTrainSuggestions([]);
        }
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => searchTrains(trainQuery), 300);
        return () => clearTimeout(timer);
    }, [trainQuery, searchTrains]);

    // Load train route when selected
    const handleSelectTrain = async (train) => {
        setSelectedTrain(train);
        setTrainQuery(`${train.number} - ${train.name}`);
        setShowTrainDropdown(false);
        setTrainSuggestions([]);
        try {
            const route = await trainService.getTrainRoute(train.number);
            if (route?.route) {
                setTrainStations(route.route);
                if (route.route.length >= 2) {
                    setFromStation(route.route[0].station);
                    setToStation(route.route[route.route.length - 1].station);
                }
            }
        } catch {
            setTrainStations([]);
        }
    };

    // Check availability for all classes
    const checkAllAvailability = async () => {
        if (!selectedTrain || !journeyDate) return;
        setLoadingAvailability(true);
        try {
            const results = await Promise.all(
                CLASS_OPTIONS.map(async (cls) => {
                    try {
                        const data = await bookingService.checkAvailability(selectedTrain.number, journeyDate, cls.code);
                        return { ...cls, ...data };
                    } catch {
                        return { ...cls, availableSeats: 72, totalSeats: 72, status: "Available" };
                    }
                })
            );
            setAvailability(results);
        } catch {
            setError("Failed to check availability");
        } finally {
            setLoadingAvailability(false);
        }
    };

    // Calculate fare
    const calculateFare = () => {
        if (!selectedClass) return 0;
        const cls = CLASS_OPTIONS.find(c => c.code === selectedClass);
        const baseFare = Math.round(800 * (cls?.farePerKm || 1));
        return baseFare;
    };

    // Handle next step
    const handleNext = async () => {
        setError("");
        if (step === 0) {
            if (!selectedTrain || !fromStation || !toStation || !journeyDate) {
                setError("Please fill all fields");
                return;
            }
            await checkAllAvailability();
            setStep(1);
        } else if (step === 1) {
            if (!selectedClass) {
                setError("Please select a travel class");
                return;
            }
            setStep(2);
        } else if (step === 2) {
            const valid = passengers.every(p => p.name.trim() && p.age && p.gender);
            if (!valid) {
                setError("Please fill all passenger details");
                return;
            }
            setStep(3);
        } else if (step === 3) {
            await processPayment();
        }
    };

    // Process payment (simulated)
    const processPayment = async () => {
        setProcessing(true);
        setError("");

        // Simulate payment processing
        await new Promise(r => setTimeout(r, 2500));

        try {
            const bookingData = {
                trainNumber: selectedTrain.number,
                trainName: selectedTrain.name,
                fromStation,
                toStation,
                journeyDate,
                travelClass: selectedClass,
                passengers: passengers.map(p => ({
                    name: p.name,
                    age: parseInt(p.age),
                    gender: p.gender,
                    berthPreference: p.berthPreference
                }))
            };

            const result = await bookingService.bookTicket(bookingData);
            setBookingResult(result.booking);
            setStep(4);
        } catch (err) {
            const status = err.response?.status;
            const msg = err.response?.data?.message;
            if (status === 401) {
                setError("Your session has expired. Please log out and log back in, then try again.");
            } else {
                setError(msg || "Booking failed. Please try again.");
            }
        } finally {
            setProcessing(false);
        }
    };

    // Passenger management
    const addPassenger = () => {
        if (passengers.length >= 6) return;
        setPassengers([...passengers, { name: "", age: "", gender: "Male", berthPreference: "No Preference" }]);
    };

    const removePassenger = (idx) => {
        if (passengers.length <= 1) return;
        setPassengers(passengers.filter((_, i) => i !== idx));
    };

    const updatePassenger = (idx, field, value) => {
        const updated = [...passengers];
        updated[idx] = { ...updated[idx], [field]: value };
        setPassengers(updated);
    };

    // Get minimum date (today)
    const getMinDate = () => {
        const d = new Date();
        return d.toISOString().split("T")[0];
    };

    // Login prompt
    if (!loggedIn) {
        return (
            <div className="booking-page">
                <div className="booking-card login-prompt">
                    <MdTrain style={{ fontSize: "4rem", color: "#d4af37", marginBottom: "20px" }} />
                    <h2>Login Required</h2>
                    <p>Please sign in to your account to book train tickets.</p>
                    <button className="gold-btn" onClick={() => navigate("/login")}>
                        LOGIN TO CONTINUE
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="booking-page">
            {/* HERO HEADER — matches LiveStatus hero panel */}
            <div className="route-header-panel" style={{ marginBottom: "40px" }}>
                <span className="premium-label">Reservation Portal</span>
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
                    Book <span style={{ color: "#fff" }}>Tickets</span>
                </h2>
                <p style={{ color: "#94a3b8", fontSize: "1.1rem", fontWeight: 300, letterSpacing: "2px", textTransform: "uppercase", margin: 0 }}>
                    Premium reservation experience
                </p>
            </div>

            {/* STEP INDICATOR */}
            <div className="step-indicator">
                {STEPS.map((s, i) => (
                    <div key={i} style={{ display: "flex", alignItems: "center" }}>
                        <div className={`step ${i === step ? "active" : i < step ? "completed" : "upcoming"}`}>
                            <div className="step-number">
                                {i < step ? "✓" : i + 1}
                            </div>
                            <span className="step-label">{s.label}</span>
                        </div>
                        {i < STEPS.length - 1 && (
                            <div className={`step-connector ${i < step ? "completed" : ""}`} />
                        )}
                    </div>
                ))}
            </div>

            {/* ERROR */}
            {error && (
                <div style={{
                    background: "rgba(255, 107, 107, 0.1)",
                    border: "1px solid rgba(255, 107, 107, 0.3)",
                    borderRadius: "12px",
                    padding: "14px 20px",
                    marginBottom: "20px",
                    color: "#ff6b6b",
                    display: "flex",
                    alignItems: "center",
                    gap: "10px"
                }}>
                    <MdClose /> {error}
                </div>
            )}

            {/* STEP 1: SEARCH */}
            {step === 0 && (
                <div className="step-content animate-fade-in-up">
                    <div className="booking-card">
                        <span className="premium-label" style={{ marginBottom: "5px" }}>Step 1 of 5</span>
                        <div className="card-title">
                            <MdTrain className="card-title-icon" />
                            Search Your Train
                        </div>
                        <div className="form-row">
                            <div className="form-field" style={{ position: "relative" }}>
                                <label>Train Number / Name</label>
                                <input
                                    type="text"
                                    placeholder="e.g. 12951 or Rajdhani"
                                    value={trainQuery}
                                    onChange={(e) => {
                                        setTrainQuery(e.target.value);
                                        setShowTrainDropdown(true);
                                        setSelectedTrain(null);
                                    }}
                                    onFocus={() => setShowTrainDropdown(true)}
                                />
                                {showTrainDropdown && trainSuggestions.length > 0 && (
                                    <div className="search-suggestions">
                                        {trainSuggestions.map((t, i) => (
                                            <div key={i} className="suggestion-item" onClick={() => handleSelectTrain(t)}>
                                                <span className="suggestion-code">{t.number}</span>
                                                {t.name}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <div className="form-field">
                                <label>Journey Date</label>
                                <input
                                    type="date"
                                    value={journeyDate}
                                    min={getMinDate()}
                                    onChange={(e) => setJourneyDate(e.target.value)}
                                />
                            </div>
                        </div>
                        <div className="form-row">
                            <div className="form-field">
                                <label>From Station</label>
                                <select value={fromStation} onChange={(e) => setFromStation(e.target.value)}>
                                    <option value="">Select Station</option>
                                    {trainStations.map((s, i) => (
                                        <option key={i} value={s.station}>{s.station} ({s.code})</option>
                                    ))}
                                </select>
                            </div>
                            <div className="form-field">
                                <label>To Station</label>
                                <select value={toStation} onChange={(e) => setToStation(e.target.value)}>
                                    <option value="">Select Station</option>
                                    {trainStations.map((s, i) => (
                                        <option key={i} value={s.station}>{s.station} ({s.code})</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    </div>
                    <div className="booking-actions">
                        <button className="gold-btn" onClick={handleNext} disabled={!selectedTrain || !journeyDate}>
                            CHECK AVAILABILITY <MdArrowForward style={{ verticalAlign: "middle", marginLeft: "8px" }} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 2: SELECT CLASS */}
            {step === 1 && (
                <div className="step-content animate-fade-in-up">
                    {/* Journey Summary */}
                    <div className="journey-summary">
                        <div className="journey-station">
                            <div className="journey-station-name">{fromStation}</div>
                        </div>
                        <div className="journey-arrow">→</div>
                        <div className="journey-station">
                            <div className="journey-station-name">{toStation}</div>
                        </div>
                        <div className="journey-meta">
                            <div style={{ color: "#d4af37", fontWeight: 600 }}>{selectedTrain?.name}</div>
                            <div>#{selectedTrain?.number} • {journeyDate}</div>
                        </div>
                    </div>

                    <div className="booking-card">
                        <span className="premium-label" style={{ marginBottom: "5px" }}>Step 2 of 5</span>
                        <div className="card-title">
                            <MdEventSeat className="card-title-icon" />
                            Select Travel Class
                        </div>

                        {loadingAvailability ? (
                            <div style={{ textAlign: "center", padding: "40px" }}>
                                <div className="payment-spinner" style={{ margin: "0 auto 16px" }} />
                                <p style={{ color: "rgba(255,255,255,0.5)" }}>Checking availability...</p>
                            </div>
                        ) : (
                            <div className="class-grid">
                                {availability.map((cls) => (
                                    <div
                                        key={cls.code}
                                        className={`class-card ${selectedClass === cls.code ? "selected" : ""}`}
                                        onClick={() => setSelectedClass(cls.code)}
                                    >
                                        <div className="class-name">{cls.name}</div>
                                        <div className="class-code">{cls.code}</div>
                                        <div className={`class-seats ${cls.availableSeats > 10 ? "available" : cls.availableSeats > 0 ? "limited" : "none"}`}>
                                            {cls.availableSeats}
                                        </div>
                                        <div className="class-label">
                                            {cls.availableSeats > 0 ? "Seats Available" : "Waiting List"}
                                        </div>
                                        <div className="fare-display">
                                            ₹{Math.round(800 * cls.farePerKm)}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="booking-actions">
                        <button className="outline-btn" onClick={() => setStep(0)}>
                            <MdArrowBack style={{ verticalAlign: "middle", marginRight: "8px" }} /> BACK
                        </button>
                        <button className="gold-btn" onClick={handleNext} disabled={!selectedClass}>
                            CONTINUE <MdArrowForward style={{ verticalAlign: "middle", marginLeft: "8px" }} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 3: PASSENGERS */}
            {step === 2 && (
                <div className="step-content animate-fade-in-up">
                    <div className="journey-summary">
                        <div className="journey-station">
                            <div className="journey-station-name">{fromStation}</div>
                        </div>
                        <div className="journey-arrow">→</div>
                        <div className="journey-station">
                            <div className="journey-station-name">{toStation}</div>
                        </div>
                        <div className="journey-meta">
                            <div style={{ color: "#d4af37", fontWeight: 600 }}>{selectedTrain?.name}</div>
                            <div>#{selectedTrain?.number} • {CLASS_OPTIONS.find(c => c.code === selectedClass)?.name}</div>
                        </div>
                    </div>

                    <div className="booking-card">
                        <span className="premium-label" style={{ marginBottom: "5px" }}>Step 3 of 5</span>
                        <div className="card-title">
                            <MdPerson className="card-title-icon" />
                            Passenger Details
                        </div>

                        {passengers.map((p, idx) => (
                            <div key={idx} className="passenger-card">
                                <div className="passenger-header">
                                    <span className="passenger-title">Passenger {idx + 1}</span>
                                    {passengers.length > 1 && (
                                        <button className="remove-passenger" onClick={() => removePassenger(idx)}>
                                            <MdClose style={{ verticalAlign: "middle" }} /> Remove
                                        </button>
                                    )}
                                </div>
                                <div className="form-row">
                                    <div className="form-field">
                                        <label>Full Name</label>
                                        <input
                                            type="text"
                                            placeholder="Enter full name"
                                            value={p.name}
                                            onChange={(e) => updatePassenger(idx, "name", e.target.value)}
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Age</label>
                                        <input
                                            type="number"
                                            placeholder="Age"
                                            min="1"
                                            max="120"
                                            value={p.age}
                                            onChange={(e) => updatePassenger(idx, "age", e.target.value)}
                                        />
                                    </div>
                                    <div className="form-field">
                                        <label>Gender</label>
                                        <select value={p.gender} onChange={(e) => updatePassenger(idx, "gender", e.target.value)}>
                                            <option value="Male">Male</option>
                                            <option value="Female">Female</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                    <div className="form-field">
                                        <label>Berth Preference</label>
                                        <select value={p.berthPreference} onChange={(e) => updatePassenger(idx, "berthPreference", e.target.value)}>
                                            <option value="No Preference">No Preference</option>
                                            <option value="Lower">Lower</option>
                                            <option value="Middle">Middle</option>
                                            <option value="Upper">Upper</option>
                                            <option value="Side Lower">Side Lower</option>
                                            <option value="Side Upper">Side Upper</option>
                                        </select>
                                    </div>
                                </div>
                            </div>
                        ))}

                        {passengers.length < 6 && (
                            <button className="add-passenger-btn" onClick={addPassenger}>
                                <MdAdd style={{ verticalAlign: "middle", marginRight: "8px" }} />
                                ADD PASSENGER ({passengers.length}/6)
                            </button>
                        )}

                        {/* Fare Summary */}
                        <div className="fare-summary">
                            <div className="fare-row">
                                <span>Base Fare × {passengers.length} passenger{passengers.length > 1 ? "s" : ""}</span>
                                <span>₹{calculateFare()} × {passengers.length}</span>
                            </div>
                            <div className="fare-row">
                                <span>Service Tax (5%)</span>
                                <span>₹{Math.round(calculateFare() * passengers.length * 0.05)}</span>
                            </div>
                            <div className="fare-total">
                                <span>Total Fare</span>
                                <span>₹{Math.round(calculateFare() * passengers.length * 1.05)}</span>
                            </div>
                        </div>
                    </div>

                    <div className="booking-actions">
                        <button className="outline-btn" onClick={() => setStep(1)}>
                            <MdArrowBack style={{ verticalAlign: "middle", marginRight: "8px" }} /> BACK
                        </button>
                        <button className="gold-btn" onClick={handleNext}>
                            PROCEED TO PAYMENT <MdArrowForward style={{ verticalAlign: "middle", marginLeft: "8px" }} />
                        </button>
                    </div>
                </div>
            )}

            {/* STEP 4: PAYMENT */}
            {step === 3 && (
                <div className="step-content animate-fade-in-up">
                    <div className="booking-card payment-container">
                        {!processing ? (
                            <>
                                <span className="premium-label" style={{ marginBottom: "5px", display: "block", textAlign: "center" }}>Step 4 of 5</span>
                                <div className="card-title" style={{ justifyContent: "center" }}>
                                    <MdPayment className="card-title-icon" />
                                    Payment Gateway
                                </div>

                                <div className="payment-amount">
                                    ₹{Math.round(calculateFare() * passengers.length * 1.05)}
                                </div>

                                <p style={{ color: "rgba(255,255,255,0.4)", marginBottom: "30px" }}>
                                    Select payment method
                                </p>

                                <div className="payment-methods">
                                    {["UPI", "Credit Card", "Debit Card", "Net Banking"].map(m => (
                                        <div
                                            key={m}
                                            className={`payment-method ${paymentMethod === m ? "selected" : ""}`}
                                            onClick={() => setPaymentMethod(m)}
                                        >
                                            <span className="payment-method-icon">
                                                {m === "UPI" ? "📱" : m === "Credit Card" ? "💳" : m === "Debit Card" ? "🏦" : "🌐"}
                                            </span>
                                            <span style={{ fontSize: "0.9rem" }}>{m}</span>
                                        </div>
                                    ))}
                                </div>

                                <div style={{ maxWidth: "400px", margin: "0 auto" }}>
                                    {paymentMethod === "UPI" && (
                                        <div className="form-field" style={{ marginBottom: "20px" }}>
                                            <label>UPI ID</label>
                                            <input type="text" placeholder="yourname@upi" defaultValue="user@oksbi" />
                                        </div>
                                    )}
                                    {(paymentMethod === "Credit Card" || paymentMethod === "Debit Card") && (
                                        <>
                                            <div className="form-field" style={{ marginBottom: "15px" }}>
                                                <label>Card Number</label>
                                                <input type="text" placeholder="•••• •••• •••• ••••" defaultValue="4242 4242 4242 4242" />
                                            </div>
                                            <div className="form-row">
                                                <div className="form-field">
                                                    <label>Expiry</label>
                                                    <input type="text" placeholder="MM/YY" defaultValue="12/28" />
                                                </div>
                                                <div className="form-field">
                                                    <label>CVV</label>
                                                    <input type="password" placeholder="•••" defaultValue="123" />
                                                </div>
                                            </div>
                                        </>
                                    )}
                                    {paymentMethod === "Net Banking" && (
                                        <div className="form-field" style={{ marginBottom: "20px" }}>
                                            <label>Select Bank</label>
                                            <select defaultValue="SBI">
                                                <option value="SBI">State Bank of India</option>
                                                <option value="HDFC">HDFC Bank</option>
                                                <option value="ICICI">ICICI Bank</option>
                                                <option value="PNB">Punjab National Bank</option>
                                            </select>
                                        </div>
                                    )}
                                </div>
                            </>
                        ) : (
                            <div className="payment-processing">
                                <div className="payment-spinner" />
                                <p style={{ color: "#d4af37", fontSize: "1.2rem", fontWeight: "600" }}>
                                    Processing Payment...
                                </p>
                                <p style={{ color: "rgba(255,255,255,0.4)" }}>
                                    Please do not close this page
                                </p>
                            </div>
                        )}
                    </div>

                    {!processing && (
                        <div className="booking-actions">
                            <button className="outline-btn" onClick={() => setStep(2)}>
                                <MdArrowBack style={{ verticalAlign: "middle", marginRight: "8px" }} /> BACK
                            </button>
                            <button className="gold-btn" onClick={handleNext}>
                                PAY ₹{Math.round(calculateFare() * passengers.length * 1.05)}
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* STEP 5: CONFIRMATION */}
            {step === 4 && bookingResult && (
                <div className="step-content animate-fade-in-up">
                    <div className="confirmation-card">
                        <div className="confirmation-icon">✓</div>
                        <h2 className="confirmation-title">Booking Confirmed!</h2>
                        <p style={{ color: "rgba(255,255,255,0.5)", marginBottom: "30px" }}>
                            Your reservation has been successfully processed.
                        </p>

                        <div className="pnr-display">
                            <div className="pnr-label">PNR Number</div>
                            <div className="pnr-number">{bookingResult.pnr}</div>
                        </div>

                        <div className="booking-details-grid">
                            <div className="detail-item">
                                <div className="detail-label">Train</div>
                                <div className="detail-value">{bookingResult.trainName}</div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-label">Train No</div>
                                <div className="detail-value">#{bookingResult.trainNumber}</div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-label">From</div>
                                <div className="detail-value">{bookingResult.fromStation}</div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-label">To</div>
                                <div className="detail-value">{bookingResult.toStation}</div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-label">Date</div>
                                <div className="detail-value">{bookingResult.journeyDate}</div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-label">Class</div>
                                <div className="detail-value">{bookingResult.className}</div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-label">Status</div>
                                <div className="detail-value" style={{ color: "#2ecc71" }}>{bookingResult.status}</div>
                            </div>
                            <div className="detail-item">
                                <div className="detail-label">Total Fare</div>
                                <div className="detail-value" style={{ color: "#d4af37" }}>₹{bookingResult.totalFare}</div>
                            </div>
                        </div>

                        {/* Passenger Table */}
                        <table className="passenger-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Name</th>
                                    <th>Age</th>
                                    <th>Gender</th>
                                    <th>Seat</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {bookingResult.passengers.map((p, i) => (
                                    <tr key={i}>
                                        <td>{i + 1}</td>
                                        <td>{p.name}</td>
                                        <td>{p.age}</td>
                                        <td>{p.gender}</td>
                                        <td style={{ color: "#d4af37" }}>{p.seatNumber || "—"}</td>
                                        <td>
                                            <span className={`status-badge ${p.status.toLowerCase()}`}>
                                                {p.status}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="booking-actions">
                        <button className="gold-btn" onClick={() => setShowTicket(true)}>
                            VIEW / DOWNLOAD TICKET
                        </button>
                        <button className="gold-btn" onClick={() => navigate("/my-bookings")}>
                            VIEW MY BOOKINGS
                        </button>
                        <button className="outline-btn" onClick={() => {
                            setStep(0);
                            setSelectedTrain(null);
                            setTrainQuery("");
                            setFromStation("");
                            setToStation("");
                            setJourneyDate("");
                            setSelectedClass(null);
                            setPassengers([{ name: "", age: "", gender: "Male", berthPreference: "No Preference" }]);
                            setBookingResult(null);
                        }}>
                            BOOK ANOTHER TICKET
                        </button>
                    </div>
                </div>
            )}
            {showTicket && bookingResult && (
                <TicketView booking={bookingResult} onClose={() => setShowTicket(false)} />
            )}
        </div>
    );
}

export default BookingPage;
