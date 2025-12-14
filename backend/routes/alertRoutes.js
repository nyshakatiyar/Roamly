const express = require('express');
const twilio = require('twilio');
const User = require('../models/userModel');
const Alert = require('../models/alertModel');

const router = express.Router();

// --- DEBUGGING BLOCK ---
// We will print the environment variables to see if they are loaded.
console.log("--- Checking Twilio Credentials ---");
console.log("Account SID from .env:", process.env.TWILIO_ACCOUNT_SID);
console.log("Auth Token from .env:", process.env.TWILIO_AUTH_TOKEN ? "Loaded" : "MISSING or FAILED TO LOAD");
console.log("---------------------------------");
// --- END DEBUGGING BLOCK ---

// Initialize Twilio Client
const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);

router.post('/', async (req, res) => {
    const { user_wallet, location, reason } = req.body;
    try {
        const user = await User.findOne({ wallet_address: user_wallet });
        if (!user) {
            console.error(`SOS Error: User with wallet ${user_wallet} not found.`);
            return res.status(404).json({ message: 'User not found' });
        }
        await Alert.create({ user_wallet, location, reason });
        const messageBody = `⚠️ Roamly SOS Alert from ${user.name}!\nReason: ${reason}\nLocation: https://www.google.com/maps?q=${location.lat},${location.lng}`;
        await client.messages.create({
            body: messageBody,
            from: process.env.TWILIO_PHONE_NUMBER,
            to: user.emergency_contact
        });
        res.status(200).json({ message: 'SOS Alert sent successfully!' });
    } catch (error) {
        console.error('--- SOS ALERT FAILED ---');
        console.error(error);
        res.status(500).json({ message: 'Failed to send alert. Check server logs.' });
    }
});

module.exports = router;