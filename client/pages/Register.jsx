import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function Register() {
  const [role, setRole] = useState('donor');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    blood_group: 'A+',
    date_of_birth: '',
    weight_kg: '',
    gender: 'Male',
    address: '',
    hospital_name: '',
    license_number: '',
    latitude: '9.0300',
    longitude: '38.7400'
  });
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const loadingToast = toast.loading('Creating your secure account...');

    try {
      const payload = { ...formData, role };
      await API.post('/auth/register', payload);
      toast.dismiss(loadingToast);
      toast.success('Registration successful! Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.dismiss(loadingToast);
      const errorMsg = err.response?.data?.error || 'Registration failed. Please check your inputs.';
      setError(errorMsg);
      toast.error(errorMsg);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans selection:bg-red-600 selection:text-white">
      <div className="max-w-lg w-full space-y-6 bg-white p-8 sm:p-10 rounded-3xl shadow-sm border border-slate-200/80 my-8">
        
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-red-600 text-white rounded-2xl flex items-center justify-center text-2xl font-black mx-auto shadow-md shadow-red-200">
            🩸
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">Create an Account</h2>
          <p className="text-xs text-slate-500 font-medium">Join the Smart Blood Donation Network</p>
        </div>

        {error && (
          <div className="bg-red-50 border-l-4 border-red-600 p-4 rounded-xl text-xs font-bold text-red-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => setRole('donor')}
            className={`py-2.5 text-xs font-extrabold rounded-xl transition cursor-pointer ${
              role === 'donor' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Standby Donor ❤️
          </button>
          <button
            type="button"
            onClick={() => setRole('hospital')}
            className={`py-2.5 text-xs font-extrabold rounded-xl transition cursor-pointer ${
              role === 'hospital' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Hospital Portal 🏥
          </button>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Full Name</label>
            <input 
              name="name" 
              type="text" 
              required 
              onChange={handleChange} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
              placeholder="Abebe Kebede"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Email Address</label>
            <input 
              name="email" 
              type="email" 
              required 
              onChange={handleChange} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
              placeholder="name@example.com"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Password</label>
            <input 
              name="password" 
              type="password" 
              required 
              onChange={handleChange} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
              placeholder="••••••••"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Phone Number</label>
            <input 
              name="phone" 
              type="text" 
              onChange={handleChange} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
              placeholder="+251 91 234 5678"
            />
          </div>

          {role === 'donor' ? (
            <>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Blood Group</label>
                  <select 
                    name="blood_group" 
                    onChange={handleChange} 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition"
                  >
                    {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Gender</label>
                  <select 
                    name="gender" 
                    onChange={handleChange} 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Date of Birth</label>
                  <input 
                    name="date_of_birth" 
                    type="date" 
                    required 
                    onChange={handleChange} 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Weight (kg)</label>
                  <input 
                    name="weight_kg" 
                    type="number" 
                    step="0.1" 
                    required 
                    onChange={handleChange} 
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
                    placeholder="65"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Hospital Name</label>
                <input 
                  name="hospital_name" 
                  type="text" 
                  required 
                  onChange={handleChange} 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
                  placeholder="St. Paul Hospital"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">License Number</label>
                <input 
                  name="license_number" 
                  type="text" 
                  required 
                  onChange={handleChange} 
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
                  placeholder="LIC-2026-ETH"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Address / Location</label>
            <input 
              name="address" 
              type="text" 
              required 
              onChange={handleChange} 
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-900 text-sm focus:outline-none focus:border-red-600 transition" 
              placeholder="Addis Ababa, Bole Sub-City"
            />
          </div>

          <button 
            type="submit" 
            className="w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl shadow-lg shadow-red-200 transition cursor-pointer mt-2"
          >
            Register as {role === 'donor' ? 'Donor Hero' : 'Hospital Portal'}
          </button>
        </form>

        <div className="text-center pt-2">
          <p className="text-xs text-slate-500">
            Already have an account? <Link to="/login" className="text-red-600 font-bold hover:underline">Login here</Link>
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