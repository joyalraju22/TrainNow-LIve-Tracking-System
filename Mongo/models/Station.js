const mongoose = require('mongoose');

const StationSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, trim: true, uppercase: true },
  city: { type: String, default: '' },
  lat:  { type: Number },
  lng:  { type: Number },
}, { timestamps: true });

module.exports = mongoose.model('Station', StationSchema);
