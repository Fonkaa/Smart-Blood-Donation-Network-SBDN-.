import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from '../pages/Home';
import Register from '../pages/Register';
import Login from '../pages/Login';
import DonorDashboard from '../pages/DonorDashboard';
import HospitalDashboard from '../pages/HospitalDashboard';
import ProtectedRoute from '../components/ProtectedRoute';
import AdminDashboard from '../pages/AdminDashboard';
import FindDonor from '../pages/FindDonor';
import ForgotPassword from '../pages/ForgotPassword';

export default function App() {

  // 👉 Global mobile & desktop translation synchronization hook
  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang');
    if (!savedLang || savedLang === 'en') return;

    const forceTranslate = () => {
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect) {
        if (googleSelect.value !== savedLang) {
          googleSelect.value = savedLang;
          googleSelect.dispatchEvent(new Event('change'));
        }
      }
    };

    // Run immediately and periodically to combat mobile background-sleep/DOM re-painting
    forceTranslate();
    const interval = setInterval(forceTranslate, 1000);

    // Instant mobile re-scan when a user taps a card, button, or tab
    const handleTouch = () => {
      setTimeout(forceTranslate, 50);
    };

    window.addEventListener('touchend', handleTouch, { passive: true });

    return () => {
      clearInterval(interval);
      window.removeEventListener('touchend', handleTouch);
    };
  }, []);

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="/admin-dashboard" element={<AdminDashboard />} />
        <Route path="/find-donor" element={<FindDonor />} />
        
        <Route 
          path="/donor-dashboard" 
          element={
            <ProtectedRoute allowedRole="donor">
              <DonorDashboard />
            </ProtectedRoute>
          } 
        />
        
        <Route 
          path="/hospital-dashboard" 
          element={
            <ProtectedRoute allowedRole="hospital">
              <HospitalDashboard />
            </ProtectedRoute>
          } 
        />
        
        <Route path="/forgot-password" element={<ForgotPassword />} />
        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}