const mongoose = require('mongoose');

const zoneSchema = mongoose.Schema({
  zone_id: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  coordinates: {
    lat: { type: Number, required: true },
    lng: { type: Number, required: true },
  },
  radius_m: { type: Number, required: true }, // Radius in meters
  type: { type: String, required: true, enum: ['safe', 'danger'] }, // Can only be 'safe' or 'danger'
});

const Zone = mongoose.model('Zone', zoneSchema);

module.exports = Zone;