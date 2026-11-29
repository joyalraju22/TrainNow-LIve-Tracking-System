const mongoose = require('mongoose');

const RouteStopSchema = new mongoose.Schema({
    code: { type: String, default: '' },
    station: { type: String, required: true },
    arr: { type: String, default: 'None' },
    dep: { type: String, default: 'None' },
    lat: { type: Number },
    lng: { type: Number },
}, { _id: false });

const TrainSchema = new mongoose.Schema({
    number: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    currentStation: { type: String, default: '' },
    route: { type: [RouteStopSchema], default: [] },
}, { timestamps: true });

module.exports = mongoose.model('Train', TrainSchema);
