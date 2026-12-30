import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import AuthLayout, { PasswordInput } from './AuthLayout';

export default function ForgotPassword() {
  const [step, setStep] = useState(1);
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { setLang, changeLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const handleLanguageChange = (e) => {
    const nextLang = e.target.value;
    (changeLanguage || setLang)(nextLang);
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

  // The drop in the side panel fills as the two recovery steps are completed.
  const level = loading
    ? 0.97
    : step === 1
    ? 0.28 + (identifier.trim() ? 0.22 : 0)
    : 0.62 + (otp.length === 6 ? 0.15 : 0) + (newPassword ? 0.15 : 0);

  return (
    <AuthLayout page="forgot" onLanguageChange={handleLanguageChange} level={level}>
      <div className="space-y-5">
        <div className="sbdn-steps" aria-label={`Step ${step} of 2`}>
          <i className="on" />
          <i className={step === 2 ? 'on' : ''} />
        </div>

        <div className="text-center">
          <h2 className="sbdn-title">{tr('passwordRecoveryHeading', 'Password Recovery')}</h2>
          <p className="sbdn-sub">
            {step === 1
              ? tr('recoveryStep1Desc', 'Enter your registered email or 10-digit phone number.')
              : tr('recoveryStep2Desc', 'Enter the 6-digit OTP code and your new password.')}
          </p>
        </div>

        {error && (
          <div role="alert" className="sbdn-alert">
            {error}
          </div>
        )}

        {step === 1 ? (
          <form className="space-y-4" onSubmit={handleRequestOTP}>
            <div>
              <label htmlFor="fp-id" className="sbdn-label">
                {tr('emailOrPhoneLabel', 'Email Address or Phone Number')}
              </label>
              <input
                id="fp-id"
                type="text"
                required
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="sbdn-input"
                placeholder={tr('recoveryIdentifierPlaceholder', 'name@example.com or 0901072272')}
              />
            </div>

            <button type="submit" disabled={loading} className="sbdn-btn w-full">
              {loading && <span className="sbdn-spinner" aria-hidden="true" />}
              {loading ? tr('sendingOtpBtnLoading', 'Sending OTP...') : tr('sendVerificationOtpBtn', 'Send Verification OTP →')}
            </button>
          </form>
        ) : (
          <form className="space-y-4" onSubmit={handleVerifyAndReset}>
            <div>
              <label htmlFor="fp-otp" className="sbdn-label">
                {tr('sixDigitOtpLabel', '6-Digit OTP Code')}
              </label>
              <input
                id="fp-otp"
                type="text"
                required
                maxLength="6"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                className="sbdn-input text-center"
                style={{ fontSize: 24, fontWeight: 700, letterSpacing: '0.45em', minHeight: 60 }}
                placeholder="••••••"
              />
            </div>

            <div>
              <label htmlFor="fp-password" className="sbdn-label">
                {tr('newPasswordLabel', 'New Password')}
              </label>
              <PasswordInput
                id="fp-password"
                required
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                showLabel={tr('showPassword', 'Show password')}
                hideLabel={tr('hidePassword', 'Hide password')}
              />
            </div>

            <button type="submit" disabled={loading} className="sbdn-btn w-full">
              {loading && <span className="sbdn-spinner" aria-hidden="true" />}
              {loading ? tr('verifyingBtnLoading', 'Verifying...') : tr('verifyAndResetPasswordBtn', 'Verify & Reset Password →')}
            </button>

            <div className="text-center">
              <button
                type="button"
                className="sbdn-link text-xs"
                onClick={() => {
                  setStep(1);
                  setOtp('');
                  setError('');
                }}
              >
                {tr('changeIdentifierBtn', 'Use a different email or phone')}
              </button>
            </div>
          </form>
        )}

        <div className="sbdn-foot" style={{ justifyContent: 'center' }}>
          <Link to="/login" className="sbdn-muted-link">
            {tr('backToSignInLink', '← Back to Sign In')}
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}