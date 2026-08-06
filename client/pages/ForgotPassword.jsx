import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const loadingToast = toast.loading('Sending verification OTP...');

    try {
      const res = await API.post('/auth/forgot-password', { email });
      toast.dismiss(loadingToast);
      toast.success(res.data.message || 'OTP code sent to your email!');
      setStep(2);
    } catch (err) {
      toast.dismiss(loadingToast);
      const errMsg = err.response?.data?.error || 'Failed to send OTP code.';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndReset = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const loadingToast = toast.loading('Verifying OTP & updating password...');

    try {
      const res = await API.post('/auth/verify-otp', { email, otp, newPassword });
      toast.dismiss(loadingToast);
      toast.success(res.data.message || 'Password successfully reset!');
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      toast.dismiss(loadingToast);
      const errMsg = err.response?.data?.error || 'Invalid OTP or failed to reset password.';
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-red-600 selection:text-white">
      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-3xl shadow-sm border border-slate-200/80">
        
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-red-600 text-white rounded-2xl flex items-center justify-center text-2xl font-black mx-auto shadow-md shadow-red-200">
            ✉️
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Password Recovery (OTP)</h2>
          <p className="text-xs text-slate-500 font-medium">
            {step === 1 ? "Enter your email to receive a secure 6-digit verification code." : "Enter the OTP sent to your email and your new password."}
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-xl text-xs font-bold text-red-700">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form className="mt-8 space-y-5" onSubmit={handleRequestOTP}>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Email Address</label>
              <input 
                type="email" 
                required 
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
                placeholder="name@example.com"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-red-200 transition cursor-pointer"
            >
              {loading ? 'Sending...' : 'Send Verification OTP'}
            </button>
          </form>
        ) : (
          <form className="mt-8 space-y-5" onSubmit={handleVerifyAndReset}>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">6-Digit OTP Code</label>
              <input 
                type="text" 
                required 
                maxLength="6"
                value={otp} 
                onChange={(e) => setOtp(e.target.value)} 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-black tracking-widest text-center text-slate-900 text-lg focus:outline-none focus:border-red-600 transition" 
                placeholder="123456"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">New Password</label>
              <input 
                type="password" 
                required 
                value={newPassword} 
                onChange={(e) => setNewPassword(e.target.value)} 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
                placeholder="••••••••"
              />
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-red-200 transition cursor-pointer"
            >
              {loading ? 'Verifying...' : 'Verify & Reset Password'}
            </button>
          </form>
        )}

        <div className="text-center pt-2">
          <Link to="/login" className="text-xs font-bold text-slate-500 hover:text-slate-900 transition">
            ← Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}