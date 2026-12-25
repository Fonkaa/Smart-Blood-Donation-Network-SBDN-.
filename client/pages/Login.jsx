import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import AuthLayout, { PasswordInput } from './AuthLayout';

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
  const { t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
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

  const [busy, setBusy] = useState(false);

  // UI only: shows a spinner while handleLogin runs and blocks double submits.
  const onFormSubmit = async (e) => {
    setBusy(true);
    try {
      await handleLogin(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout page="login">
      <div className="space-y-5">
        <div>
          <h2 className="sbdn-title">{tr('loginTitle', 'Sign in to SBDN')}</h2>
          <p className="sbdn-sub">
            {tr('loginSubtitlePrefix', 'Enter your email or phone number')} (<span>+251</span>).
          </p>
        </div>

        {error && (
          <div role="alert" className="sbdn-alert">
            {error}
          </div>
        )}

        <form className="space-y-4" onSubmit={onFormSubmit}>
          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="login-id" className="sbdn-label">
                {tr('emailOrPhoneLabel', 'Email Address or Phone Number')}
              </label>
              {isPhoneMode && (
                <span className="text-[11px] font-bold px-2 py-0.5 mb-1.5 rounded-full" style={{ background: '#F3ECE0', color: '#A3122A' }}>
                  +251
                </span>
              )}
            </div>
            <input
              id="login-id"
              type="text"
              required
              autoComplete="username"
              value={identifier}
              onChange={handleIdentifierChange}
              className="sbdn-input"
              placeholder={tr('emailOrPhonePlaceholder', 'name@example.com or +251901072272')}
            />
          </div>

          <div>
            <div className="flex justify-between items-center gap-2">
              <label htmlFor="login-password" className="sbdn-label">
                {t('password')}
              </label>
              <Link to="/forgot-password" className="sbdn-link text-xs mb-1.5">
                {t('forgotPassword')}
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              showLabel={tr('showPassword', 'Show password')}
              hideLabel={tr('hidePassword', 'Hide password')}
            />
          </div>

          <button type="submit" className="sbdn-btn w-full" disabled={busy}>
            {busy && <span className="sbdn-spinner" aria-hidden="true" />}
            {t('signInSecurely')} →
          </button>
        </form>

        <div className="sbdn-foot">
          <span>
            {tr('noAccountPrompt', "Don't have an account?")}{' '}
            <Link to="/register" className="sbdn-link">
              {t('registerHere')}
            </Link>
          </span>
          <Link to="/" className="sbdn-muted-link">
            ← {tr('backToHomepage', 'Back to Homepage')}
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}