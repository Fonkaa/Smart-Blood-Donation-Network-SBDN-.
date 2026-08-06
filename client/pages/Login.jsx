import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    
    const loadingToast = toast.loading('Authenticating secure session...');

    try {
      const res = await API.post('/auth/login', { email, password });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      toast.dismiss(loadingToast);

      if (res.data.user.role === 'donor') {
        toast.success('Welcome back, Donor Hero! ❤️');
        navigate('/donor-dashboard');
      } else if (res.data.user.role === 'hospital') {
        toast.success('Welcome back, Hospital Representative! 🏥');
        navigate('/hospital-dashboard');
      } else if (res.data.user.role === 'admin') {
        toast.success('Welcome back, Administrator! ⚡');
        navigate('/admin-dashboard');
      } else {
        toast.success('Login successful!');
        navigate('/');
      }
    } catch (err) {
      toast.dismiss(loadingToast);
      const errorMsg = err.response?.data?.error || 'Invalid credentials.';
      setError(errorMsg);
      toast.error(errorMsg);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-red-600 selection:text-white">
      <div className="max-w-md w-full space-y-8 bg-white p-8 sm:p-10 rounded-3xl shadow-sm border border-slate-200/80">
        
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-red-600 text-white rounded-2xl flex items-center justify-center text-2xl font-black mx-auto shadow-md shadow-red-200">
            🩸
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Sign in to SBDN</h2>
          <p className="text-xs text-slate-500 font-medium">Enter your credentials to access your secure portal.</p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-xl text-xs font-bold text-red-700 animate-shake">
            {error}
          </div>
        )}

        <form className="mt-8 space-y-5" onSubmit={handleLogin}>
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

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">Password</label>
              <Link to="/forgot-password" className="text-xs font-bold text-red-600 hover:underline">
                Forgot Password?
              </Link>
            </div>
            <input 
              type="password" 
              required 
              value={password} 
              onChange={(e) => setPassword(e.target.value)} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
              placeholder="••••••••"
            />
          </div>

          <button 
            type="submit" 
            className="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-red-200 transition cursor-pointer"
          >
            Sign In Securely
          </button>
        </form>

        <div className="text-center pt-2">
          <p className="text-xs text-slate-500">
            Don't have an account? <Link to="/register" className="text-red-600 font-bold hover:underline">Register here</Link>
          </p>
          <div className="mt-4 pt-4 border-t border-slate-100">
            <Link to="/" className="text-xs font-bold text-slate-400 hover:text-slate-700 transition">
              ← Back to Homepage
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}