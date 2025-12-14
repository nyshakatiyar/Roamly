const mongoose = require('mongoose');

const alertSchema = mongoose.Schema({
    user_wallet: { type: String, required: true },
    location: {
        lat: { type: Number, required: true },
        lng: { type: Number, required: true },
    },
    reason: { type: String, required: true },
}, { timestamps: true });

const Alert = mongoose.model('Alert', alertSchema);
module.exports = Alert;