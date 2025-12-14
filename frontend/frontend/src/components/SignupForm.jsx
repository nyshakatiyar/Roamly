import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ethers } from 'ethers';
import axios from 'axios';
import './SignupForm.css'; // Uses the new CSS below
import { contractAddress, contractABI } from '../contractConfig';

// --- SVG Icon for Wallet ---
const WalletIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" fill="currentColor" viewBox="0 0 16 16">
    <path d="M11 5.5a.5.5 0 0 1 .5-.5h2a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1-.5-.5zm-2.43 4.757a.5.5 0 1 0-.866.5L10.06 13h1.88a.5.5 0 0 0 .447-.741zm1.338-3.95a.5.5 0 0 0-.447-.741h-1.88l-2.35-3.003a.5.5 0 1 0-.866.5L8.63 7h2.74z"/>
    <path d="M0 4a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2zm2.5 1a.5.5 0 1 0 0-1 .5.5 0 0 0 0 1m10.973.5H2.527L13.5 11.757zM2 3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4a1 1 0 0 0-1-1z"/>
  </svg>
);

const SignupForm = () => {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({ name: '', phone: '', gender: 'Male', nationality: '', emergency_contact: '' });
    const [walletAddress, setWalletAddress] = useState(null);
    const [message, setMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    // --- LOGIC (No changes needed) ---
    const connectWallet = async () => {
        if (window.ethereum) {
            try {
                const provider = new ethers.BrowserProvider(window.ethereum);
                const accounts = await provider.send("eth_requestAccounts", []);
                setWalletAddress(accounts[0]);
                setMessage('Wallet connected successfully!');
            } catch (error) {
                setMessage('Failed to connect wallet.');
            }
        } else {
            setMessage('Please install MetaMask!');
        }
    };

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!walletAddress) {
            setMessage('Please connect your wallet first.');
            return;
        }
        setIsLoading(true);
        console.log("--- DEBUG: Step 1: handleSubmit started. ---"); // Keep debug logs for now

        try {
            const fullData = { ...formData, wallet_address: walletAddress };
            console.log("--- DEBUG: Step 2: Sending data to backend... ---");
            const response = await axios.post('http://localhost:5000/api/users/signup', fullData);
            const { dataHash } = response.data;
            console.log("--- DEBUG: Step 3: Backend responded with hash. ---");

            setMessage('User data saved! Please confirm the blockchain transaction...');
            console.log("--- DEBUG: Step 4: Preparing blockchain transaction... ---");

            const provider = new ethers.BrowserProvider(window.ethereum);
            const signer = await provider.getSigner();
            console.log("--- DEBUG: Step 5: Got signer from MetaMask. ---");
            const contract = new ethers.Contract(contractAddress, contractABI, signer);
            console.log("--- DEBUG: Step 6: Calling contract.registerIdentity... (Waiting for MetaMask pop-up) ---");

            const tx = await contract.registerIdentity(`0x${dataHash}`);
            console.log("--- DEBUG: Step 7: Transaction sent. Waiting for confirmation... ---");
            setMessage('Transaction sent... waiting for confirmation...');
            await tx.wait();
            console.log("--- DEBUG: Step 8: Transaction confirmed! ---");

            setMessage('✅ Identity registered! Redirecting to dashboard...');
            setTimeout(() => navigate('/dashboard'), 2000);

        } catch (error) {
            console.error("--- SUBMIT FAILED ---", error);
            const errorMessage = error.response?.data?.message || error.reason || error.message;

            if (errorMessage && errorMessage.includes('already exists')) {
                setMessage('Welcome back! You are already registered. Redirecting...');
                setTimeout(() => navigate('/dashboard'), 2000);
            } else if (errorMessage && errorMessage.includes('Identity already registered')) {
                setMessage('Error: This wallet is already registered on the blockchain. Redirecting...');
                 setTimeout(() => navigate('/dashboard'), 2000);
            } else {
                setMessage(`Operation failed: ${errorMessage || 'An unknown error occurred.'}`);
            }
        } finally {
            setIsLoading(false);
        }
    };
    // --- END LOGIC ---

    return (
      <div className="video-background-container">
        {/* The video element */}
        <video autoPlay loop muted playsInline className="background-video">
          <source src="/travel_loop.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        {/* ✅ ADD the dark overlay */}
        <div className="video-overlay"></div>

        {/* Your existing form container */}
        <div className="modern-signup-container">
            <div className="modern-signup-form">
                <h2 className="form-title">Join Roamly Securely</h2>
                <p className="form-subtitle">Create your tamper-proof travel ID</p>

                <button onClick={connectWallet} className="modern-wallet-button">
                    <WalletIcon />
                    {walletAddress ? `Connected: ${walletAddress.substring(0, 6)}...${walletAddress.substring(walletAddress.length - 4)}` : 'Connect Your Wallet'}
                </button>

                <form onSubmit={handleSubmit} className="input-form">
                    <div className="input-group">
                        <label htmlFor="name">Full Name</label>
                        <input id="name" type="text" name="name" placeholder="Enter your full name" onChange={handleChange} required />
                    </div>
                    <div className="input-group">
                        <label htmlFor="phone">Phone Number</label>
                        <input id="phone" type="text" name="phone" placeholder="Enter your phone" onChange={handleChange} required />
                    </div>
                     <div className="input-group">
                        <label htmlFor="gender">Gender</label>
                        <select id="gender" name="gender" onChange={handleChange}>
                            <option value="Male">Male</option>
                            <option value="Female">Female</option>
                            <option value="Other">Other</option>
                        </select>
                    </div>
                     <div className="input-group">
                        <label htmlFor="nationality">Nationality</label>
                        <input id="nationality" type="text" name="nationality" placeholder="Enter your nationality" onChange={handleChange} required />
                    </div>
                     <div className="input-group">
                        <label htmlFor="emergency_contact">Emergency Contact</label>
                        <input id="emergency_contact" type="text" name="emergency_contact" placeholder="+91..." onChange={handleChange} required />
                    </div>

                    <button type="submit" className="modern-submit-button" disabled={isLoading || !walletAddress}>
                        {isLoading ? 'Processing...' : 'Create & Register ID'}
                    </button>
                </form>

                {message && <p className="modern-message">{message}</p>}
            </div>
        </div>
      </div>
    );
};

export default SignupForm;