import React from 'react';
import './ContentPage.css'; // We'll create this next

const ContentPage = ({ title, subtitle, cardsData }) => {
  return (
    <div className="content-page-container">
      <h2>{title}</h2>
      <p className="subtitle">{subtitle}</p>
      <div className="content-grid">
        {cardsData.map((card, index) => (
          <div className="content-card" key={index}>
            <img src={card.image} alt={card.title} />
            <div className="card-content">
              <h3>{card.title}</h3>
              <p>{card.description}</p>
              <button>Explore {card.title}</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default ContentPage;