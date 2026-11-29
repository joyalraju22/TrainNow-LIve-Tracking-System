const mongoose = require('mongoose');

const PassengerSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true },
    age: { type: Number, required: true },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    berthPreference: { type: String, enum: ['Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper', 'No Preference'], default: 'No Preference' },
    seatNumber: { type: String, default: '' },
    status: { type: String, enum: ['Confirmed', 'RAC', 'Waiting', 'Cancelled'], default: 'Confirmed' },
}, { _id: false });

const BookingSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    trainNumber: { type: String, required: true },
    trainName: { type: String, required: true },
    fromStation: { type: String, required: true },
    toStation: { type: String, required: true },
    journeyDate: { type: String, required: true },
    travelClass: {
        type: String,
        enum: ['SL', '3A', '2A', '1A'],
        required: true
    },
    passengers: { type: [PassengerSchema], required: true },
    totalFare: { type: Number, required: true },
    pnr: { type: String, unique: true, required: true },
    status: {
        type: String,
        enum: ['Confirmed', 'Cancelled', 'Waiting'],
        default: 'Confirmed'
    },
    paymentId: { type: String, default: '' },
    bookedAt: { type: Date, default: Date.now },
    bookingHash: { type: String, unique: true, sparse: true },
    isVerified: { type: Boolean, default: false },
}, { timestamps: true });

// Generate a unique 10-digit PNR
BookingSchema.statics.generatePNR = async function () {
    let pnr;
    let exists = true;
    while (exists) {
        pnr = String(Math.floor(1000000000 + Math.random() * 9000000000));
        exists = await this.findOne({ pnr });
    }
    return pnr;
};

module.exports = mongoose.model('Booking', BookingSchema);
