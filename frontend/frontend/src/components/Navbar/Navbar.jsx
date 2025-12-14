import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext'; // Import the useTheme hook
import './Navbar.css';

const Navbar = () => {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme(); // Get theme and toggle function

  const handleLogout = () => {
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-logo">
        <Link to="/dashboard">
          <span className="logo-r">R</span> Roamly
        </Link>
        <span className="logo-subtitle">explore safely, roamly</span>
      </div>
      <div className="navbar-links">
        <Link to="/dashboard">Home</Link>
        <Link to="/map">Geo-fencing</Link>
        <Link to="/culture">Culture & History</Link>
      </div>
      <div className="navbar-actions">
        <button onClick={handleLogout} className="logout-button">Logout</button>
        {/* The functional theme toggle button */}
        <div className="theme-toggle" onClick={toggleTheme}>
          {theme === 'dark' ? '☀️' : '🌙'}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;