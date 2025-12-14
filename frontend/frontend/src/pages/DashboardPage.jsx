import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import MapPage from './MapPage';
import ExploreSection from '../components/ExploreSection/ExploreSection';
import Chatbot from '../components/Chatbot/Chatbot'; // <-- 1. Import Chatbot
import './DashboardPage.css';

const DashboardPage = () => {
  const [userData, setUserData] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [routeData, setRouteData] = useState(null);
  const [mapError, setMapError] = useState('');
  const positionRef = useRef(null);
  const [isChatVisible, setIsChatVisible] = useState(false); // <-- 2. Add state for chat visibility

  const userWalletAddress = "0xBB3F1B8FD539eACD9B6F4d70E0D38a15500b57e5";

  // --- Fetch User Data Effect ---
  useEffect(() => {
    const fetchUserData = async () => {
      console.log("--- DEBUG: Starting to fetch user data... ---"); // <-- ADDED DEBUG
      try {
        const url = `http://localhost:5000/api/users/profile/${userWalletAddress}`;
        console.log("--- DEBUG: Calling URL:", url, "---"); // <-- ADDED DEBUG
        const { data } = await axios.get(url);
        console.log("--- DEBUG: Received data:", data, "---"); // <-- ADDED DEBUG
        setUserData(data);
      } catch (error) {
        console.error("--- DEBUG: Failed to fetch user data:", error, "---"); // <-- ADDED DEBUG
        // Set fallback data only if the error isn't just 'User not found'
        if (error.response?.status !== 404) {
             setUserData({ name: 'Tourist', tourist_id: 'N/A', emergency_contact: 'N/A' });
        } else {
             console.log("User not found in DB, showing loading or signup prompt might be better.");
             // Currently keeps showing loading if user not found
        }
      }
    };
    fetchUserData();
  }, [userWalletAddress]);

  // Function to get the latest position from the MapPage component
  const updatePosition = (pos) => {
    positionRef.current = pos;
  };

  // Function to handle route search
  const handleSearch = async () => {
    if (!searchQuery) return;
    if (!positionRef.current) {
        setMapError("Your current location is not available yet.");
        return;
    }
    setMapError('');
    setRouteData(null);

    try {
      console.log("Requesting route from:", positionRef.current, "to:", searchQuery);
      const { data } = await axios.post('http://localhost:5000/api/route', {
        startCoords: positionRef.current,
        destinationQuery: searchQuery,
      });
      console.log("Received route:", data.route);
      setRouteData(data.route);
    } catch (error) {
      console.error("Route search failed:", error);
      setMapError(error.response?.data?.message || 'Failed to calculate route.');
    }
  };

  // Loading state
  if (!userData) {
    return <div className="loading-screen">Loading your dashboard...</div>;
  }

  // Main component render
  return (
    <div className="dashboard-page">
      <div className="dashboard-container">
        <div className="welcome-header">
          <h1>Welcome back, {userData.name}</h1>
          <div className="user-info">
            <span>Tourist ID: {userData.tourist_id}</span>
            <span>Emergency Contact: {userData.emergency_contact}</span>
          </div>
        </div>
        <div className="search-section">
          <input
            type="text"
            placeholder="Enter destination..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          />
          <button onClick={handleSearch}>Find Route</button>
        </div>
        {mapError && <p className="error-message">{mapError}</p>}
        <div className="map-integration-container">
          <MapPage routeData={routeData} updatePosition={updatePosition} />
        </div>
      </div>
      <ExploreSection />

      {/* --- 3. Add Chatbot and Floating Button --- */}
      <button
        className="fab-chat"
        onClick={() => setIsChatVisible(true)} // Toggle visibility
      >
        💬 {/* Chat icon emoji */}
      </button>

      <Chatbot
        isVisible={isChatVisible}
        onClose={() => setIsChatVisible(false)} // Function to close chat
      />
      {/* --- End Chatbot section --- */}

    </div>
  );
};
export default DashboardPage;