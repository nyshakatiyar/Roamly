const express = require('express');
const crypto = require('crypto');
const User = require('../models/userModel');
const { ethers } = require('ethers'); // <-- 1. Add ethers
const { contractAddress, contractABI } = require('../contractConfig'); // <-- 2. Add contract config

const router = express.Router();

// @desc    Register a new tourist (or handle existing user)
// @route   POST /api/users/signup
// @access  Public
router.post('/signup', async (req, res) => {
  try {
    const { wallet_address, name, phone, gender, nationality, emergency_contact } = req.body;
    const userExists = await User.findOne({ wallet_address });
    if (userExists) {
      return res.status(400).json({ message: 'User with this wallet already exists' });
    }

    const tourist_id = `TRM${Date.now()}`;
    const userData = { tourist_id, wallet_address, name, phone, gender, nationality, emergency_contact };
    const newUser = await User.create(userData);

    if (newUser) {
      const dataString = JSON.stringify(userData, Object.keys(userData).sort());
      const dataHash = crypto.createHash('sha256').update(dataString).digest('hex');
      res.status(201).json({ ...userData, dataHash: dataHash });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    console.error("--- SIGNUP FAILED ON BACKEND ---", error);
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// ✅ --- THIS IS THE CRITICAL NEW ROUTE THAT WAS MISSING ---
// @desc    Get user profile by wallet address
// @route   GET /api/users/profile/:walletAddress
// @access  Public
router.get('/profile/:walletAddress', async (req, res) => {
    try {
        const user = await User.findOne({ wallet_address: req.params.walletAddress });
        if (user) {
            res.json({
                name: user.name,
                tourist_id: user.tourist_id,
                emergency_contact: user.emergency_contact,
            });
        } else {
            res.status(404).json({ message: 'User not found' });
        }
    } catch (error) {
        console.error("--- GET PROFILE FAILED ---", error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// --- ✅ 3. Add the New Verification Route ---
// @desc    Verify a user's identity against the blockchain
// @route   GET /api/users/verify/:walletAddress
// @access  Public
router.get('/verify/:walletAddress', async (req, res) => {
    try {
        const { walletAddress } = req.params;

        // --- a. Fetch user data from MongoDB ---
        const user = await User.findOne({ wallet_address: walletAddress });
        if (!user) {
            return res.status(404).json({ message: 'User not found in database.' });
        }

        // --- b. Connect to the blockchain ---
        // Using a read-only provider for public data is efficient
        const provider = new ethers.JsonRpcProvider('https://sepolia-rpc.scroll.io'); // Scroll Sepolia RPC
        const contract = new ethers.Contract(contractAddress, contractABI, provider);

        // --- c. Get the hash stored on the blockchain ---
        const storedHash = await contract.identities(walletAddress);
        if (storedHash === '0x0000000000000000000000000000000000000000000000000000000000000000') {
             return res.status(404).json({ message: 'Identity not found on the blockchain.' });
        }

        // --- d. Re-calculate the hash from database data ---
        const userData = {
            tourist_id: user.tourist_id,
            wallet_address: user.wallet_address,
            name: user.name,
            phone: user.phone,
            gender: user.gender,
            nationality: user.nationality,
            emergency_contact: user.emergency_contact
        };
        const dataString = JSON.stringify(userData, Object.keys(userData).sort());
        const calculatedHash = `0x${crypto.createHash('sha256').update(dataString).digest('hex')}`;

        // --- e. Compare hashes and send response ---
        const isVerified = (storedHash === calculatedHash);

        res.json({
            isVerified: isVerified,
            userData: {
                name: user.name,
                tourist_id: user.tourist_id,
                nationality: user.nationality
            },
            blockchainData: {
                walletAddress: user.wallet_address,
                storedHash: storedHash,
                calculatedHash: calculatedHash
            }
        });

    } catch (error) {
        console.error("--- VERIFICATION FAILED ---", error);
        res.status(500).json({ message: 'Server error during verification.', error: error.message });
    }
});


module.exports = router;