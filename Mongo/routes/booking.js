const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Booking = require('../models/Booking');
const userAuth = require('../middleware/userAuth');
const adminAuth = require('../middleware/adminAuth');

// Class capacities and base fares per km
const CLASS_CONFIG = {
    'SL': { capacity: 72, farePerKm: 0.55 },
    '3A': { capacity: 48, farePerKm: 1.35 },
    '2A': { capacity: 24, farePerKm: 2.10 },
    '1A': { capacity: 12, farePerKm: 3.50 },
};

const CLASS_LABELS = { 'SL': 'Sleeper', '3A': 'AC 3 Tier', '2A': 'AC 2 Tier', '1A': 'AC First Class' };

// Simulated distance between any two stations (using a hash for determinism)
function simulateDistance(from, to) {
    let hash = 0;
    const str = from + to;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return 200 + Math.abs(hash % 1800); // 200–2000 km
}

/**
 * GET /api/booking/availability
 * Query: trainNumber, date, class
 */
router.get('/availability', async (req, res) => {
    try {
        const { trainNumber, date, class: travelClass } = req.query;
        if (!trainNumber || !date || !travelClass) {
            return res.status(400).json({ message: 'trainNumber, date, and class are required' });
        }

        const config = CLASS_CONFIG[travelClass];
        if (!config) {
            return res.status(400).json({ message: 'Invalid class. Use SL, 3A, 2A, or 1A' });
        }

        // Count non-cancelled bookings for this train/date/class
        const booked = await Booking.aggregate([
            {
                $match: {
                    trainNumber,
                    journeyDate: date,
                    travelClass,
                    status: { $ne: 'Cancelled' }
                }
            },
            { $unwind: '$passengers' },
            { $count: 'total' }
        ]);

        const bookedCount = booked.length > 0 ? booked[0].total : 0;
        const available = Math.max(0, config.capacity - bookedCount);

        return res.json({
            trainNumber,
            date,
            travelClass,
            className: CLASS_LABELS[travelClass],
            totalSeats: config.capacity,
            bookedSeats: bookedCount,
            availableSeats: available,
            status: available > 0 ? 'Available' : 'Waiting List'
        });
    } catch (err) {
        console.error('Availability error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

/**
 * POST /api/booking/book
 * Body: { trainNumber, trainName, fromStation, toStation, journeyDate, travelClass, passengers[] }
 * Auth: Required
 */
router.post('/book', userAuth, async (req, res) => {
    try {
        const { trainNumber, trainName, fromStation, toStation, journeyDate, travelClass, passengers } = req.body;

        if (!trainNumber || !trainName || !fromStation || !toStation || !journeyDate || !travelClass || !passengers?.length) {
            return res.status(400).json({ message: 'All fields are required including at least one passenger' });
        }

        const config = CLASS_CONFIG[travelClass];
        if (!config) {
            return res.status(400).json({ message: 'Invalid travel class' });
        }

        // Check availability
        const booked = await Booking.aggregate([
            {
                $match: {
                    trainNumber,
                    journeyDate,
                    travelClass,
                    status: { $ne: 'Cancelled' }
                }
            },
            { $unwind: '$passengers' },
            { $count: 'total' }
        ]);
        const bookedCount = booked.length > 0 ? booked[0].total : 0;
        const available = config.capacity - bookedCount;

        // Calculate fare
        const distance = simulateDistance(fromStation, toStation);
        const baseFare = Math.round(distance * config.farePerKm);
        const totalFare = baseFare * passengers.length;

        // Assign seats and status
        const processedPassengers = passengers.map((p, i) => {
            const seatIdx = bookedCount + i + 1;
            const isConfirmed = seatIdx <= config.capacity;
            return {
                name: p.name,
                age: p.age,
                gender: p.gender,
                berthPreference: p.berthPreference || 'No Preference',
                seatNumber: isConfirmed ? `${travelClass}-${String(seatIdx).padStart(3, '0')}` : '',
                status: isConfirmed ? 'Confirmed' : 'Waiting'
            };
        });

        const pnr = await Booking.generatePNR();
        const paymentId = 'PAY' + Date.now() + Math.random().toString(36).substr(2, 6).toUpperCase();
        const bookingStatus = available >= passengers.length ? 'Confirmed' : (available > 0 ? 'Confirmed' : 'Waiting');

        // Generate a unique hash for QR (SHA-256 of PNR + Timestamp)
        const bookingHash = crypto.createHash('sha256').update(pnr + Date.now()).digest('hex');

        const booking = new Booking({
            userId: req.user._id,
            trainNumber,
            trainName,
            fromStation,
            toStation,
            journeyDate,
            travelClass,
            passengers: processedPassengers,
            totalFare,
            pnr,
            status: bookingStatus,
            paymentId,
            bookingHash
        });

        await booking.save();

        return res.status(201).json({
            message: 'Booking successful',
            booking: {
                id: booking._id,
                pnr: booking.pnr,
                trainNumber: booking.trainNumber,
                trainName: booking.trainName,
                fromStation: booking.fromStation,
                toStation: booking.toStation,
                journeyDate: booking.journeyDate,
                travelClass: booking.travelClass,
                className: CLASS_LABELS[travelClass],
                passengers: booking.passengers,
                totalFare: booking.totalFare,
                status: booking.status,
                paymentId: booking.paymentId,
                bookedAt: booking.bookedAt,
                bookingHash: booking.bookingHash,
                isVerified: booking.isVerified
            }
        });
    } catch (err) {
        console.error('Booking error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

/**
 * GET /api/booking/my-bookings
 * Auth: Required
 */
router.get('/my-bookings', userAuth, async (req, res) => {
    try {
        const bookings = await Booking.find({ userId: req.user._id, status: { $ne: 'Cancelled' } })
            .sort({ bookedAt: -1 })
            .lean();

        const result = bookings.map(b => ({
            id: b._id,
            pnr: b.pnr,
            trainNumber: b.trainNumber,
            trainName: b.trainName,
            fromStation: b.fromStation,
            toStation: b.toStation,
            journeyDate: b.journeyDate,
            travelClass: b.travelClass,
            className: CLASS_LABELS[b.travelClass],
            passengers: b.passengers,
            totalFare: b.totalFare,
            status: b.status,
            paymentId: b.paymentId,
            bookedAt: b.bookedAt
        }));

        return res.json({ bookings: result });
    } catch (err) {
        console.error('My bookings error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

/**
 * PUT /api/booking/cancel/:id
 * Auth: Required
 */
router.put('/cancel/:id', userAuth, async (req, res) => {
    try {
        const booking = await Booking.findOne({ _id: req.params.id, userId: req.user._id });

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking.status === 'Cancelled') {
            return res.status(400).json({ message: 'Booking is already cancelled' });
        }

        booking.status = 'Cancelled';
        booking.passengers.forEach(p => { p.status = 'Cancelled'; });
        await booking.save();

        return res.json({ message: 'Booking cancelled successfully', status: 'Cancelled' });
    } catch (err) {
        console.error('Cancel error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

/**
 * GET /api/booking/:pnr
 * Public PNR lookup
 */
router.get('/:pnr', async (req, res) => {
    try {
        const booking = await Booking.findOne({ pnr: req.params.pnr }).lean();

        if (!booking) {
            return res.status(404).json({ message: 'No booking found with this PNR' });
        }

        return res.json({
            pnr: booking.pnr,
            trainNumber: booking.trainNumber,
            trainName: booking.trainName,
            fromStation: booking.fromStation,
            toStation: booking.toStation,
            journeyDate: booking.journeyDate,
            travelClass: booking.travelClass,
            className: CLASS_LABELS[booking.travelClass],
            passengers: booking.passengers,
            totalFare: booking.totalFare,
            status: booking.status,
            bookedAt: booking.bookedAt,
            bookingHash: booking.bookingHash,
            isVerified: booking.isVerified
        });
    } catch (err) {
        console.error('PNR lookup error:', err);
        return res.status(500).json({ message: 'Server error' });
    }
});

/**
 * GET /api/booking/verify/:hash
 * Verify a ticket via QR hash lookup
 * Auth: Admin required
 */
router.get('/verify/:hash', adminAuth, async (req, res) => {
    try {
        const { hash } = req.params;
        const booking = await Booking.findOne({ bookingHash: hash });

        if (!booking) {
            return res.status(404).json({ message: 'Invalid Ticket Handle' });
        }

        if (booking.status === 'Cancelled') {
            return res.status(400).json({ message: 'This ticket has been cancelled', booking });
        }

        // Mark as verified if not already
        if (!booking.isVerified) {
            booking.isVerified = true;
            await booking.save();
        }

        return res.json({
            message: 'Ticket Verified Successfully',
            booking: {
                pnr: booking.pnr,
                trainName: booking.trainName,
                fromStation: booking.fromStation,
                toStation: booking.toStation,
                journeyDate: booking.journeyDate,
                passengers: booking.passengers,
                isVerified: booking.isVerified
            }
        });
    } catch (err) {
        console.error('Verification error:', err);
        return res.status(500).json({ message: 'Verification lookup failed' });
    }
});

module.exports = router;
