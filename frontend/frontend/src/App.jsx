import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import SignupForm from './components/SignupForm';
import Navbar from './components/Navbar/Navbar';
import MapPage from './pages/MapPage';
import DashboardPage from './pages/DashboardPage';
import ContentPage from './pages/ContentPage'; // Import the new page
import VerificationPage from './pages/VerificationPage'; // <-- 1. Import the VerificationPage
// --- Dummy Data for the new page ---
const cultureData = [
  {
    title: "Monuments",
    description: "Discover ancient forts, palaces, and historical landmarks.",
    image: "https://picsum.photos/seed/monument/600/400"
  },
  {
    title: "Museums",
    description: "Explore collections of art, history, and science.",
    image: "https://picsum.photos/seed/museum/600/400"
  },
  {
    title: "Heritage Sites",
    description: "Visit locations of cultural and historical significance.",
    image: "https://picsum.photos/seed/heritage/600/400"
  }
];

function App() {
  const location = useLocation();
  const showNavbar = !['/', '/verify'].some(path => location.pathname.startsWith(path));

  return (
    <>
      {showNavbar && <Navbar />}
      <Routes>
        <Route path="/" element={<SignupForm />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/verify/:walletAddress" element={<VerificationPage />} />
        {/* Add the new route */}
        <Route 
          path="/culture" 
          element={<ContentPage 
            title="Culture & History"
            subtitle="Discover heritage sites, monuments, and cultural landmarks with rich historical background and stories."
            cardsData={cultureData} 
          />} 
        />
      </Routes>
    </>
  );
}

export default App;