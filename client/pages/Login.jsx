import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [selectedLang, setSelectedLang] = useState('en');
  const navigate = useNavigate();

  useEffect(() => {
    const match = document.cookie.match(/googtrans=\/en\/([a-z]{2})/);
    if (match && match[1]) {
      setSelectedLang(match[1]);
    }
  }, []);

  const handleLanguageChange = (e) => {
    const lang = e.target.value;
    setSelectedLang(lang);

    if (lang === 'en') {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=' + document.domain + '; path=/;';
      window.location.reload();
      return;
    }

    const applyGoogleTranslate = () => {
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect) {
        googleSelect.value = lang;
        googleSelect.dispatchEvent(new Event('change'));
        return true;
      }
      return false;
    };

    if (!applyGoogleTranslate()) {
      const interval = setInterval(() => {
        if (applyGoogleTranslate()) {
          clearInterval(interval);
        }
      }, 30);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedInput = identifier.trim();
    const isPhone = /^\d+$/.test(trimmedInput);

    if (isPhone) {
      const ethPhoneRegex = /^(07|09)\d{8}$/;
      if (!ethPhoneRegex.test(trimmedInput)) {
        const errorMsg = 'Phone number must be exactly 10 digits and start with 07 or 09.';
        setError(errorMsg);
        toast.error(errorMsg);
        return;
      }
    }

    const loadingToast = toast.loading('Authenticating secure session...');

    try {
      const res = await API.post('/auth/login', {
        email: isPhone ? undefined : trimmedInput,
        phone: isPhone ? trimmedInput : undefined,
        identifier: trimmedInput,
        password,
      });

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      toast.dismiss(loadingToast);

      if (res.data.user.role === 'donor') {
        toast.success('Welcome back, Donor Hero!');
        navigate('/donor-dashboard');
      } else if (res.data.user.role === 'hospital') {
        toast.success('Welcome back, Hospital Representative!');
        navigate('/hospital-dashboard');
      } else if (res.data.user.role === 'admin') {
        toast.success('Welcome back, Administrator!');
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
    <div
      className="min-h-screen flex flex-col justify-between py-10 px-4 sm:px-6 lg:px-8"
      style={{
        backgroundColor: '#F5EEE2',
        color: '#1E2421',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
        fontSize: '18px',
        lineHeight: 1.6,
        overflowX: 'clip',
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
        .sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
        .sbdn-input {
          width: 100%;
          padding: 12px 16px;
          background-color: #F5EEE2;
          border: 1px solid #DDD5C5;
          border-radius: 12px;
          font-weight: 500;
          color: #1E2421;
          font-size: 16px;
          transition: border-color 150ms ease;
        }
        .sbdn-input:focus {
          outline: none;
          border-color: #1F5C4D;
        }
        .goog-te-banner-frame.skiptranslate, body > .skiptranslate { display: none !important; }
        body { top: 0px !important; }
      `}</style>

      {/* Top Bar */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between gap-3 mb-6">
        <Link to="/" className="inline-flex items-center gap-2.5 text-sm font-semibold" style={{ color: '#1F5C4D' }}>
          <span
            className="w-10 h-10 rounded-[14px] inline-flex items-center justify-center"
            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </span>
          <span className="sbdn-serif font-bold text-lg" style={{ color: '#1E2421' }}>SBDN Enterprise</span>
        </Link>

        <select
          aria-label="Select language"
          value={selectedLang}
          onChange={handleLanguageChange}
          className="notranslate cursor-pointer text-sm font-medium px-4 py-2 rounded-full"
          style={{
            backgroundColor: '#EDE5D5',
            color: '#1E2421',
            border: '1px solid #DDD5C5',
          }}
        >
          <option value="en">English</option>
          <option value="am">አማርኛ</option>
          <option value="om">Afaan Oromoo</option>
        </select>
      </div>

      {/* Login Card */}
      <div
        className="max-w-md w-full mx-auto space-y-7 p-7 sm:p-10"
        style={{
          backgroundColor: '#EDE5D5',
          border: '1px solid #DDD5C5',
          borderRadius: '18px',
        }}
      >
        <div className="text-center space-y-2">
          <div
            className="w-14 h-14 rounded-[14px] flex items-center justify-center mx-auto"
            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
          <h2 className="sbdn-serif text-2xl sm:text-3xl font-semibold pt-1" style={{ color: '#1E2421' }}>
            Sign in to SBDN
          </h2>
          <p className="text-sm" style={{ color: '#55605B' }}>
            Enter your email or 10-digit phone number (<span className="notranslate">+251</span>).
          </p>
        </div>

        {error && (
          <div
            className="p-4 rounded-[12px] text-sm font-medium"
            style={{
              backgroundColor: '#F5EEE2',
              border: '1px solid #1F5C4D',
              color: '#17463A',
            }}
          >
            {error}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleLogin}>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
              Email Address or Phone Number
            </label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="sbdn-input"
              placeholder="name@example.com or +251901072272"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider" style={{ color: '#55605B' }}>
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold underline" style={{ color: '#1F5C4D' }}>
                Forgot Password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="sbdn-input"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            className="w-full h-14 px-6 font-semibold text-base rounded-[12px] transition cursor-pointer"
            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
          >
            Sign In Securely →
          </button>
        </form>

        <div className="text-center pt-3 space-y-3" style={{ borderTop: '1px solid #DDD5C5' }}>
          <p className="text-sm" style={{ color: '#55605B' }}>
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold underline" style={{ color: '#1F5C4D' }}>
              Register here
            </Link>
          </p>
          <div>
            <Link to="/" className="text-sm font-medium" style={{ color: '#55605B' }}>
              ← Back to Homepage
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto mt-6 text-center text-xs" style={{ color: '#55605B' }}>
        © 2026 SBDN Ethiopia. All rights reserved.
      </div>
    </div>
  );
}