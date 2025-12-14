const express = require('express');
const Zone = require('../models/zoneModel');

const router = express.Router();

// @desc    Fetch all zones
// @route   GET /api/zones
// @access  Public
router.get('/', async (req, res) => {
  try {
    const zones = await Zone.find({}); // Get all documents from the zones collection
    res.json(zones);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;