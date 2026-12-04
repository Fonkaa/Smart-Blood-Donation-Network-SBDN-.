import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const handleLanguageChange = (e) => {
    const nextLang = e.target.value;
    setLang(nextLang);
    localStorage.setItem('lang', nextLang);
    document.cookie = `googtrans=/en/${nextLang}; path=/;`;
    if (window.location.hostname && window.location.hostname !== 'localhost') {
      document.cookie = `googtrans=/en/${nextLang}; domain=${window.location.hostname}; path=/;`;
    }
  };

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedInput = identifier.trim();
    const isPhone = /^\d+$/.test(trimmedInput);

    if (isPhone) {
      const ethPhoneRegex = /^(07|09)\d{8}$/;
      if (!ethPhoneRegex.test(trimmedInput)) {
        const errorMsg = tr(
          'ethPhoneValidationError',
          'Phone number must be exactly 10 digits and start with 07 or 09.'
        );
        setError(errorMsg);
        toast.error(errorMsg);
        return;
      }
    }

    setLoading(true);
    const loadingToast = toast.loading(tr('sendingOtpLoadingToast', 'Sending verification OTP...'));

    try {
      const res = await API.post('/auth/forgot-password', {
        email: isPhone ? undefined : trimmedInput,
        phone: isPhone ? trimmedInput : undefined,
        identifier: trimmedInput,
      });
      toast.dismiss(loadingToast);
      toast.success(res.data.message || tr('otpSentSuccessToast', 'OTP code sent successfully!'));
      setStep(2);
    } catch (err) {
      toast.dismiss(loadingToast);
      const errMsg = err.response?.data?.error || tr('otpSendErrorToast', 'Failed to send OTP code.');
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
    const loadingToast = toast.loading(tr('verifyingOtpResetToast', 'Verifying OTP & updating password...'));

    try {
      const trimmedInput = identifier.trim();
      const isPhone = /^\d+$/.test(trimmedInput);

      const res = await API.post('/auth/verify-otp', {
        email: isPhone ? undefined : trimmedInput,
        phone: isPhone ? trimmedInput : undefined,
        identifier: trimmedInput,
        otp,
        newPassword,
      });
      toast.dismiss(loadingToast);
      toast.success(res.data.message || tr('passwordResetSuccessToast', 'Password successfully reset!'));
      setTimeout(() => {
        navigate('/login');
      }, 2000);
    } catch (err) {
      toast.dismiss(loadingToast);
      const errMsg =
        err.response?.data?.error || tr('verifyOtpErrorToast', 'Invalid OTP or failed to reset password.');
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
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
          <span className="sbdn-serif font-bold text-lg" style={{ color: '#1E2421' }}>
            {tr('brandEnterpriseTitle', 'SBDN Enterprise')}
          </span>
        </Link>

        <select
          aria-label="Select language"
          value={lang}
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

      {/* Recovery Card */}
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
              <rect width="20" height="16" x="2" y="4" rx="2" />
              <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
            </svg>
          </div>
          <h2 className="sbdn-serif text-2xl sm:text-3xl font-semibold pt-1" style={{ color: '#1E2421' }}>
            {tr('passwordRecoveryHeading', 'Password Recovery')}
          </h2>
          <p className="text-sm" style={{ color: '#55605B' }}>
            {step === 1
              ? tr('recoveryStep1Desc', 'Enter your registered email or 10-digit phone number.')
              : tr('recoveryStep2Desc', 'Enter the 6-digit OTP code and your new password.')}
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

        {step === 1 ? (
          <form className="space-y-5" onSubmit={handleRequestOTP}>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                {tr('emailOrPhoneLabel', 'Email Address or Phone Number')}
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="sbdn-input"
                placeholder={tr('emailOrPhonePlaceholder', 'name@example.com or +251901072272')}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 px-6 font-semibold text-base rounded-[12px] transition cursor-pointer"
              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
            >
              {loading
                ? tr('sendingOtpBtnLoading', 'Sending OTP...')
                : tr('sendVerificationOtpBtn', 'Send Verification OTP →')}
            </button>
          </form>
        ) : (
          <form className="space-y-5" onSubmit={handleVerifyAndReset}>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                {tr('sixDigitOtpLabel', '6-Digit OTP Code')}
              </label>
              <input
                type="text"
                required
                maxLength="6"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="sbdn-input font-semibold tracking-widest text-center text-lg"
                placeholder="123456"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                {tr('newPasswordLabel', 'New Password')}
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="sbdn-input"
                placeholder="••••••••"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-14 px-6 font-semibold text-base rounded-[12px] transition cursor-pointer"
              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
            >
              {loading
                ? tr('verifyingBtnLoading', 'Verifying...')
                : tr('verifyAndResetPasswordBtn', 'Verify & Reset Password →')}
            </button>
          </form>
        )}

        <div className="text-center pt-3" style={{ borderTop: '1px solid #DDD5C5' }}>
          <Link to="/login" className="text-sm font-medium" style={{ color: '#55605B' }}>
            {tr('backToSignInLink', '← Back to Sign In')}
          </Link>
        </div>
      </div>

      <div className="max-w-md w-full mx-auto mt-6 text-center text-xs" style={{ color: '#55605B' }}>
        {tr('copyrightSbdn2026', '© 2026 SBDN Ethiopia. All rights reserved.')}
      </div>
    </div>
  );
}