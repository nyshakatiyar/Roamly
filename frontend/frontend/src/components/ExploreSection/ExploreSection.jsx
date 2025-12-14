import React from 'react';
import './ExploreSection.css';

const ExploreSection = () => {
  return (
    <div className="explore-container">
      <h2>Explore Every Dimension</h2>
      <p>Dive deep into your destination with our comprehensive exploration categories</p>
      <div className="explore-grid">
        <div className="explore-card">
          {/* ✅ Using a more reliable placeholder URL */}
          <img src="https://picsum.photos/seed/culture/600/400" alt="Culture & History" />
          <div className="card-content">
            <h3>Culture & History</h3>
            <p>Discover heritage sites, monuments, and cultural landmarks.</p>
            <button>Explore Culture & History</button>
          </div>
        </div>
        <div className="explore-card">
          {/* ✅ Using a more reliable placeholder URL */}
          <img src="https://picsum.photos/seed/food/600/400" alt="Local Food" />
          <div className="card-content">
            <h3>Local Food</h3>
            <p>Explore authentic cuisine, street food, and traditional restaurants.</p>
            <button>Explore Local Food</button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ExploreSection;