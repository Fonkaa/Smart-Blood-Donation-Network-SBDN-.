import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import Register from './pages/Register';
import Login from './pages/Login';
import DonorDashboard from './pages/DonorDashboard';
import HospitalDashboard from './pages/HospitalDashboard';
import ProtectedRoute from './components/ProtectedRoute';

function Home() {
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user') || '{}');

  // If already logged in, redirect them right to their respective dashboard!
  if (token && user.role) {
    return <Navigate to={user.role === 'hospital' ? '/hospital-dashboard' : '/donor-dashboard'} replace />;
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-center px-4">
      <div className="bg-red-600 text-white p-6 rounded-3xl text-4xl mb-6 shadow-lg shadow-red-200">🩸</div>
      <h1 className="text-4xl font-black text-slate-900 mb-3">Smart Blood Donation Network</h1>
      <p className="text-lg text-slate-600 max-w-xl mb-8">
        Connecting heroes with hospitals instantly. Saving lives through real-time emergency response.
      </p>
      <div className="flex gap-4">
        <Link to="/register" className="bg-red-600 text-white px-6 py-3 rounded-xl font-bold shadow hover:bg-red-700 transition">
          Register Account
        </Link>
        <Link to="/login" className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold shadow hover:bg-slate-800 transition">
          Login Now
        </Link>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        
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
        
        {/* Catch-all fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Router>
  );
}