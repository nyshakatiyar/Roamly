import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { ethers } from 'ethers';
import { contractAddress, contractABI } from '../contractConfig'; // Ensure these are correct
import './VerificationPage.css';

// --- Status Icon Component ---
const StatusIcon = ({ isVerified, isLoading }) => {
    if (isLoading) {
        return <div className="status-icon loading">⏳</div>;
    }
    const icon = isVerified
        ? { char: '✓', color: '#28a745' }
        : { char: '✗', color: '#dc3545' };
    return <div className="status-icon" style={{ backgroundColor: icon.color }}>{icon.char}</div>;
};

const VerificationPage = () => {
  const { walletAddress } = useParams();
  const [verificationStatus, setVerificationStatus] = useState('Verifying...');
  const [userData, setUserData] = useState(null);
  const [blockchainData, setBlockchainData] = useState(null);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);

  useEffect(() => {
    const verifyIdentity = async () => {
      setIsLoading(true);
      setError('');
      setUserData(null);
      setBlockchainData(null);
      setIsVerified(false);
      setVerificationStatus('Verifying...');
      console.log(`Starting verification for: ${walletAddress}`); // Log start

      if (!walletAddress || !ethers.isAddress(walletAddress)) {
        setError('Error: Invalid wallet address provided.');
        setVerificationStatus('❌ Invalid Address');
        setIsLoading(false);
        return;
      }

      try {
        // --- Part 1: Get the hash from the Blockchain ---
        // ✅ Using Alchemy's public Sepolia RPC - generally reliable
        const provider = new ethers.JsonRpcProvider('https://eth-sepolia.g.alchemy.com/v2/demo');
        console.log("RPC Provider created.");

        // ✅ Verify contract address and ABI are correctly imported
        console.log("Contract Address:", contractAddress);
        // console.log("Contract ABI:", contractABI); // Can be very long, uncomment if needed

        const contract = new ethers.Contract(contractAddress, contractABI, provider);
        console.log("Contract instance created.");

        // ✅ IMPORTANT: Double-check 'identityHashes' is the EXACT name of your public mapping in Solidity
        const functionNameToCall = 'identityHashes';
        console.log(`Attempting to call contract function: ${functionNameToCall}(${walletAddress})`);

        let storedHash;
        try {
           storedHash = await contract[functionNameToCall](walletAddress);
        } catch (contractCallError) {
            console.error(`Error calling contract function '${functionNameToCall}':`, contractCallError);
            throw new Error(`Failed to read from contract. Check address, ABI, function name, and network. Original error: ${contractCallError.message}`);
        }

        console.log("Raw Blockchain hash received:", storedHash);

        // ✅ Check specifically for the 'empty' bytes32 value
        const emptyBytes32 = '0x0000000000000000000000000000000000000000000000000000000000000000';
        if (storedHash === emptyBytes32) {
            setError(`This wallet address (${walletAddress}) has not registered an identity on this contract yet.`);
            setVerificationStatus('❌ Not Registered on Blockchain');
            setIsLoading(false);
            return;
        }

        const cleanBlockchainHash = storedHash.startsWith('0x') ? storedHash.substring(2) : storedHash;

        // --- Part 2: Get the hash from our Server ---
        console.log("Fetching hash from server...");
        const { data: serverData } = await axios.get(`http://localhost:5000/api/users/verify/${walletAddress}`);
        console.log("Server data received:", serverData);
        const serverHash = serverData.serverHash;

        setUserData(serverData.userData);
        setBlockchainData({
            walletAddress: walletAddress,
            storedHash: `0x${cleanBlockchainHash}`,
            calculatedHash: `0x${serverHash}`
        });

        // --- Part 3: Compare the hashes ---
        console.log("Comparing Hashes:");
        console.log(" - Blockchain:", cleanBlockchainHash);
        console.log(" - Server:", serverHash);
        if (cleanBlockchainHash === serverHash) {
          setVerificationStatus('✅ Verified on Blockchain');
          setIsVerified(true);
        } else {
          setError('Data mismatch between server calculation and blockchain record.');
          setVerificationStatus('❌ Verification Failed: Hash Mismatch');
          setIsVerified(false);
        }

      } catch (err) {
        console.error("--- VERIFICATION PROCESS FAILED ---", err);
        // Use the specific error message if available, otherwise provide a generic one
        const message = err.message || 'Could not verify identity.';
        setError(message); // Display the specific error from the catch block
        setVerificationStatus('❌ Verification Error');
        setIsVerified(false);
      } finally {
        setIsLoading(false);
      }
    };

    verifyIdentity();
  }, [walletAddress]);

  return (
    <div className="verification-page">
      <div className="verification-card">
        <StatusIcon isVerified={isVerified} isLoading={isLoading} />
        <h1 className="status-title">
          {isLoading ? 'Verifying...' : (isVerified ? 'Identity Verified' : 'Verification Failed')}
        </h1>
        <p className="status-subtitle">
            Verifying identity associated with wallet address:
        </p>
        <p className="wallet-address"><span>{walletAddress}</span></p>

        {error && !isLoading && (
            <div className="status-box failed" style={{ fontSize: '1rem', textAlign: 'left', wordWrap: 'break-word' }}> {/* Make error box more readable */}
                <strong>Error:</strong> {error}
            </div>
        )}

        {userData && isVerified && !isLoading && (
          <div className="user-details">
            <h2>{userData.name}</h2>
            <p><strong>Tourist ID:</strong> {userData.tourist_id}</p>
            <p><strong>Nationality:</strong> {userData.nationality}</p>
            <p><strong>Wallet Address:</strong> {blockchainData?.walletAddress}</p>
          </div>
        )}

        {blockchainData && !isLoading && (
            <div className="blockchain-details">
                <h3>Blockchain Verification</h3>
                <div className={`hash-comparison ${isVerified ? 'match' : 'mismatch'}`}>
                    <p><strong>Hash Calculated from Database:</strong> <code>{blockchainData.calculatedHash}</code></p>
                    <p><strong>Hash Stored on Blockchain:</strong> <code>{blockchainData.storedHash}</code></p>
                    <p className="match-status">
                        {isVerified ? '✓ Hashes Match' : '✗ Hashes Do Not Match'}
                    </p>
                </div>
            </div>
        )}

         {isLoading && (
            <div className="status-box loading" style={{ fontSize: '1.2rem' }}>
                Communicating with blockchain and server...
            </div>
         )}
      </div>
    </div>
  );
};

export default VerificationPage;