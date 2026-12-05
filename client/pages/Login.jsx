import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';

function looksLikePhoneInput(value) {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.includes('@')) return false;
  return /^[+0-9\s()-]+$/.test(trimmed);
}

function formatPhoneWithPlus251(rawValue) {
  const digitsOnly = rawValue.replace(/\D/g, '');
  if (!digitsOnly) return '+251';

  let subscriberDigits = digitsOnly;
  if (subscriberDigits.startsWith('251')) {
    subscriberDigits = subscriberDigits.slice(3);
  } else if (subscriberDigits.startsWith('0')) {
    subscriberDigits = subscriberDigits.slice(1);
  }

  return `+251${subscriberDigits.slice(0, 9)}`;
}

function toLocalEthPhone(plus251Phone) {
  if (/^\+251[79]\d{8}$/.test(plus251Phone)) {
    return `0${plus251Phone.slice(4)}`;
  }
  return plus251Phone;
}

export default function Login() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { lang, changeLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const handleLanguageChange = (e) => {
    changeLanguage(e.target.value);
  };

  const handleIdentifierChange = (e) => {
    const nextVal = e.target.value;
    if (error) setError('');

    if (nextVal === '') {
      setIdentifier('');
      return;
    }

    if (looksLikePhoneInput(nextVal)) {
      setIdentifier(formatPhoneWithPlus251(nextVal));
    } else {
      setIdentifier(nextVal);
    }
  };

  const isPhoneMode = looksLikePhoneInput(identifier);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedInput = identifier.trim();
    const isPhone = looksLikePhoneInput(trimmedInput);

    let normalizedPlus251 = '';
    let localEthPhone = '';

    if (isPhone) {
      normalizedPlus251 = formatPhoneWithPlus251(trimmedInput);
      localEthPhone = toLocalEthPhone(normalizedPlus251);

      const validPlus251Regex = /^\+251[79]\d{8}$/;
      if (!validPlus251Regex.test(normalizedPlus251)) {
        const errorMsg = tr(
          'ethPhoneValidationError',
          'Phone number must be 9 digits after +251 (starting with 7 or 9) or 10 digits starting with 07 or 09.'
        );
        setError(errorMsg);
        toast.error(errorMsg);
        return;
      }
    }

    const loadingToast = toast.loading(tr('authenticatingSession', 'Authenticating secure session...'));

    try {
      const res = await API.post('/auth/login', {
        email: isPhone ? undefined : trimmedInput,
        phone: isPhone ? normalizedPlus251 : undefined,
        localPhone: isPhone ? localEthPhone : undefined,
        identifier: isPhone ? normalizedPlus251 : trimmedInput,
        password,
      });

      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));

      toast.dismiss(loadingToast);

      if (res.data.user.role === 'donor') {
        toast.success(t('welcomeDonor'));
        navigate('/donor-dashboard');
      } else if (res.data.user.role === 'hospital') {
        toast.success(t('welcomeHospital'));
        navigate('/hospital-dashboard');
      } else if (res.data.user.role === 'admin') {
        toast.success(t('welcomeAdmin'));
        navigate('/admin-dashboard');
      } else {
        toast.success(tr('loginSuccessful', 'Login successful!'));
        navigate('/');
      }
    } catch (err) {
      toast.dismiss(loadingToast);
      const errorMsg = err.response?.data?.error || tr('invalidCredentials', 'Invalid credentials.');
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
          border-color: #B91C1C;
        }
        body { top: 0px !important; }
      `}</style>

      {/* Top Bar */}
      <div className="max-w-md w-full mx-auto flex items-center justify-between gap-3 mb-6">
        <Link to="/" className="inline-flex items-center gap-2.5 text-sm font-semibold" style={{ color: '#B91C1C' }}>
          <span
            className="w-11 h-11 rounded-[14px] inline-flex items-center justify-center shrink-0"
            style={{
              backgroundColor: '#FAF6EF',
              color: '#B91C1C',
            }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="#B91C1C" stroke="#B91C1C" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </span>
          <span className="sbdn-serif font-bold text-lg" style={{ color: '#1E2421' }}>
            {t('sbdnEnterprise')}
          </span>
        </Link>

        <select
          aria-label="Select language"
          value={lang}
          onChange={handleLanguageChange}
          className="cursor-pointer text-sm font-medium px-4 py-2 rounded-full"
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
            className="w-[60px] h-[60px] rounded-[14px] flex items-center justify-center mx-auto shrink-0"
            style={{
              backgroundColor: '#FAF6EF',
              color: '#B91C1C',
            }}
          >
            <svg width="28" height="28" viewBox="0 0 24 24" fill="#B91C1C" stroke="#B91C1C" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </div>
          <h2 className="sbdn-serif text-2xl sm:text-3xl font-semibold pt-1" style={{ color: '#1E2421' }}>
            {tr('loginTitle', 'Sign in to SBDN')}
          </h2>
          <p className="text-sm" style={{ color: '#55605B' }}>
            {tr('loginSubtitlePrefix', 'Enter your email or phone number')} (<span>+251</span>).
          </p>
        </div>

        {error && (
          <div
            className="p-4 rounded-[12px] text-sm font-medium"
            style={{
              backgroundColor: '#F5EEE2',
              border: '1px solid #B91C1C',
              color: '#B91C1C',
            }}
          >
            {error}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleLogin}>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider" style={{ color: '#55605B' }}>
                {tr('emailOrPhoneLabel', 'Email Address or Phone Number')}
              </label>
              {isPhoneMode && (
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded-full"
                  style={{ backgroundColor: '#F5EEE2', color: '#B91C1C', border: '1px solid #DDD5C5' }}
                >
                  +251
                </span>
              )}
            </div>
            <input
              type="text"
              required
              value={identifier}
              onChange={handleIdentifierChange}
              className="sbdn-input"
              placeholder={tr('emailOrPhonePlaceholder', 'name@example.com or +251901072272')}
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider" style={{ color: '#55605B' }}>
                {t('password')}
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold underline" style={{ color: '#B91C1C' }}>
                {t('forgotPassword')}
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
            style={{ backgroundColor: '#B91C1C', color: '#F5EEE2' }}
          >
            {t('signInSecurely')} →
          </button>
        </form>

        <div className="text-center pt-3 space-y-3" style={{ borderTop: '1px solid #DDD5C5' }}>
          <p className="text-sm" style={{ color: '#55605B' }}>
            {tr('noAccountPrompt', "Don't have an account?")}{' '}
            <Link to="/register" className="font-semibold underline" style={{ color: '#B91C1C' }}>
              {t('registerHere')}
            </Link>
          </p>
          <div>
            <Link to="/" className="text-sm font-medium" style={{ color: '#55605B' }}>
              ← {tr('backToHomepage', 'Back to Homepage')}
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto mt-6 text-center text-xs" style={{ color: '#55605B' }}>
        {tr('loginFooterCopyright', '© 2026 SBDN Ethiopia. All rights reserved.')}
      </div>
    </div>
  );
}