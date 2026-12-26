import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const LOGIN_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600;700&display=swap');
.lx-root { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; overflow-x: clip; color: #1F1A19; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  background: radial-gradient(900px 500px at 100% 0%, rgba(231,211,168,.35), transparent 60%), #FBF7F0; }
.lx-serif { font-family: 'Fraunces', Georgia, serif; }
.lx-top { width: min(1120px, 100%); margin: 0 auto; padding: 16px clamp(14px, 3vw, 24px); display: flex; justify-content: space-between; align-items: center; gap: 12px; }
.lx-brand { display: inline-flex; align-items: center; gap: 11px; min-width: 0; color: #1F1A19; text-decoration: none; font-weight: 600; font-size: 17px; }
.lx-mark { width: 40px; height: 40px; flex-shrink: 0; border-radius: 13px; display: grid; place-items: center; background: linear-gradient(145deg, #B8172F, #5E0915); box-shadow: 0 10px 20px -10px rgba(124,13,31,.8); }
.lx-lang { min-height: 40px; padding: 0 14px; flex-shrink: 0; border-radius: 99px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; font: 600 12.5px 'Inter', sans-serif; cursor: pointer; }
.lx-main { flex: 1; display: flex; align-items: center; justify-content: center; padding: 6px clamp(14px, 3vw, 24px) 18px; }
.lx-shell { width: 100%; max-width: 1072px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); padding: 10px; gap: 10px; border-radius: 34px; background: #FFFDF9; border: 1px solid #E6DCCB;
  box-shadow: 0 2px 4px rgba(42,7,13,.04), 0 50px 90px -50px rgba(42,7,13,.45); animation: lx-in .7s cubic-bezier(.2,.7,.2,1) both; }
.lx-form { display: flex; flex-direction: column; justify-content: center; min-width: 0; padding: clamp(22px, 4vw, 52px) clamp(16px, 4vw, 54px); }
.lx-title { font-size: clamp(28px, 3.2vw, 38px); line-height: 1.12; font-weight: 500; letter-spacing: -.018em; margin: 0 0 8px; }
.lx-sub { font-size: 13.5px; line-height: 1.6; color: #6B605C; margin: 0 0 26px; }
.lx-panel { position: relative; isolation: isolate; overflow: hidden; min-width: 0; min-height: 560px; border-radius: 26px; color: #FBF7F0; padding: clamp(22px, 3vw, 36px); display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
  background: radial-gradient(circle at 50% 54%, #8E1426 0%, #560A17 42%, #2A070D 80%); }
.lx-panel::after { content: ''; position: absolute; inset: 11px; z-index: -1; border: 1px solid rgba(231,211,168,.26); border-radius: 18px; pointer-events: none; }
.lx-eyebrow { display: flex; align-items: center; gap: 10px; margin: 0; font-size: 10.5px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; color: #E7D3A8; }
.lx-eyebrow::before { content: ''; width: 26px; height: 1px; flex-shrink: 0; background: #B8924F; }
.lx-headline { font-size: clamp(26px, 2.8vw, 38px); line-height: 1.12; font-weight: 600; letter-spacing: -.018em; margin: 12px 0 8px; }
.lx-copytext { margin: 0; max-width: 400px; font-size: 13.5px; line-height: 1.65; color: rgba(251,247,240,.78); }
.lx-art { position: relative; width: min(300px, 82%); aspect-ratio: 1; margin: 0 auto; }
.lx-art svg { width: 100%; height: 100%; overflow: visible; }
.lx-level { transition: transform 1.3s cubic-bezier(.3,.8,.25,1); }
.lx-wave { animation: lx-wave 4.5s linear infinite; }
.lx-wave.back { animation: lx-wave 7s linear infinite reverse; }
.lx-bubble { opacity: 0; animation: lx-bubble 4s ease-in infinite; }
.lx-halo { fill: none; stroke: #E7D3A8; transform-origin: 110px 150px; opacity: 0; animation: lx-halo 4.2s ease-out infinite; }
.lx-group { position: absolute; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700; color: #FBF7F0; background: rgba(251,247,240,.09); border: 1px solid rgba(231,211,168,.45); backdrop-filter: blur(6px); animation: lx-bob 5s ease-in-out infinite; }
.lx-ecg { width: 100%; height: 34px; }
.lx-ecg path { fill: none; stroke: #E7D3A8; stroke-width: 1.6; stroke-linejoin: round; stroke-dasharray: 100; animation: lx-beat 3.6s linear infinite; }
.lx-motto { margin: 8px 0 0; font-size: 12.5px; color: rgba(251,247,240,.8); text-align: center; }
.lx-field { position: relative; }
.lx-field input { width: 100%; height: 60px; padding: 22px 48px 6px 48px; border-radius: 16px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; font-size: 16px; font-weight: 500; transition: border-color .2s, box-shadow .2s; }
.lx-field input:hover { border-color: #D2BF97; }
.lx-field input:focus { outline: none; border-color: #A3122A; box-shadow: 0 0 0 4px rgba(163,18,42,.09); }
.lx-field label { position: absolute; left: 49px; right: 48px; top: 20px; font-size: 14px; color: #7A6F6A; pointer-events: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; transform-origin: left top; transition: transform .18s ease, color .18s ease; }
.lx-field input:focus + label, .lx-field input:not(:placeholder-shown) + label, .lx-field input:-webkit-autofill + label { transform: translateY(-12px) scale(.76); right: 0; color: #A3122A; font-weight: 600; }
.lx-icon { position: absolute; left: 17px; top: 21px; color: #9A7737; pointer-events: none; }
.lx-hint { display: flex; justify-content: space-between; gap: 10px; font-size: 11.5px; color: #7A6F6A; margin: 6px 4px 0; min-height: 17px; overflow-wrap: anywhere; }
.lx-eye { position: absolute; right: 8px; top: 10px; width: 40px; height: 40px; display: grid; place-items: center; border: 0; border-radius: 12px; background: transparent; color: #7A6F6A; cursor: pointer; }
.lx-link { color: #A3122A; font-weight: 600; text-decoration: none; }
.lx-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.lx-submit { position: relative; overflow: hidden; width: 100%; height: 56px; margin-top: 20px; border: 0; border-radius: 16px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; color: #FFF8EE; font-size: 14.5px; font-weight: 600; letter-spacing: .02em;
  background: linear-gradient(135deg, #B8172F, #6E0A1A); box-shadow: 0 18px 30px -16px rgba(124,13,31,.9); transition: transform .2s, filter .2s; }
.lx-submit::after { content: ''; position: absolute; inset: 0; background: linear-gradient(110deg, transparent 35%, rgba(255,232,190,.3) 50%, transparent 65%); transform: translateX(-110%); transition: transform .8s ease; }
.lx-submit:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); }
.lx-submit:hover:not(:disabled)::after { transform: translateX(110%); }
.lx-submit:disabled { opacity: .75; cursor: wait; }
.lx-spin { width: 16px; height: 16px; border-radius: 50%; border: 2px solid rgba(255,248,238,.35); border-top-color: #FFF8EE; animation: lx-spin .7s linear infinite; }
.lx-alert { margin-bottom: 14px; padding: 11px 14px; border-radius: 14px; background: #FCEEEE; border: 1px solid rgba(163,18,42,.25); color: #7C0D1F; font-size: 12.5px; font-weight: 500; line-height: 1.5; }
.lx-foot { margin-top: 22px; padding-top: 18px; border-top: 1px solid #E6DCCB; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 10px; font-size: 12.5px; color: #6B605C; }
.lx-back { color: #6B605C; text-decoration: none; font-weight: 500; }
.lx-back:hover { color: #1F1A19; }
.lx-copy { text-align: center; font-size: 11.5px; color: #6B605C; padding: 0 16px 16px; }
.lx-root a:focus-visible, .lx-root button:focus-visible, .lx-root select:focus-visible { outline: 2px solid #B8924F; outline-offset: 3px; }
@keyframes lx-spin { to { transform: rotate(360deg); } }
@keyframes lx-wave { to { transform: translateX(-220px); } }
@keyframes lx-bubble { 0% { transform: translateY(0); opacity: 0; } 25% { opacity: .7; } 100% { transform: translateY(-85px); opacity: 0; } }
@keyframes lx-halo { 0% { transform: scale(.8); opacity: .55; } 100% { transform: scale(1.4); opacity: 0; } }
@keyframes lx-bob { 50% { transform: translateY(-9px); } }
@keyframes lx-beat { 0% { stroke-dashoffset: 100; } 55%, 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
@keyframes lx-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
@media (max-width: 860px) {
  .lx-shell { grid-template-columns: minmax(0, 1fr); max-width: 520px; border-radius: 28px; padding: 8px; gap: 0; }
  .lx-panel { order: -1; min-height: 0; border-radius: 21px; padding: 20px; display: grid; grid-template-columns: minmax(0, 1fr) 118px; align-items: center; column-gap: 8px; row-gap: 6px; }
  .lx-panel::after { inset: 7px; border-radius: 15px; }
  .lx-headline { font-size: 21px; margin: 8px 0 0; }
  .lx-eyebrow { font-size: 9px; letter-spacing: .14em; }
  .lx-eyebrow::before { display: none; }
  .lx-copytext, .lx-motto, .lx-group { display: none; }
  .lx-art { width: 118px; }
  .lx-ecg { grid-column: 1 / -1; height: 22px; }
  .lx-form { padding: 24px 14px 18px; }
}
/* One screen: the page is locked to the window height and everything scales to fit.
   Scrolling remains only as a safety net (very short windows, phone keyboard open). */
.lx-root { height: 100vh; height: 100dvh; min-height: 0; overflow-y: auto; }
.lx-top, .lx-copy { flex-shrink: 0; }
.lx-top { padding-top: clamp(6px, 1.6vh, 16px); padding-bottom: clamp(6px, 1.6vh, 16px); }
.lx-copy { padding-bottom: clamp(5px, 1.4vh, 14px); }
.lx-main { min-height: 0; padding-top: 0; padding-bottom: clamp(6px, 1.4vh, 16px); }
.lx-main { align-items: safe center; }
.lx-shell { height: 100%; max-height: 680px; grid-template-rows: minmax(0, 1fr); }
.lx-form { min-height: 0; justify-content: safe center; padding-top: clamp(6px, 3vh, 40px); padding-bottom: clamp(6px, 3vh, 40px); }
.lx-panel { min-height: 0; padding-top: clamp(16px, 3.6vh, 36px); padding-bottom: clamp(14px, 3vh, 30px); gap: clamp(4px, 1.2vh, 12px); }
.lx-art { flex: 1 1 0; min-height: 0; width: 100%; max-width: 300px; aspect-ratio: auto; }
.lx-art svg { position: absolute; inset: 0; }
.lx-title { font-size: clamp(24px, min(3.2vw, 5vh), 38px); margin-bottom: clamp(2px, .8vh, 8px); }
.lx-sub { margin-bottom: clamp(10px, 2.8vh, 26px); }
.lx-field input { height: clamp(50px, 8vh, 60px); padding-top: 20px; }
.lx-field label { top: calc(50% - 10px); }
.lx-icon { top: calc(50% - 9px); }
.lx-field .lx-eye .lx-glyph { position: static; }
.lx-eye { top: calc(50% - 20px); }
.lx-submit { height: clamp(46px, 7.4vh, 56px); margin-top: clamp(10px, 2.2vh, 20px); flex-shrink: 0; }
.lx-foot { margin-top: clamp(10px, 2.6vh, 22px); padding-top: clamp(8px, 2.2vh, 18px); }
.lx-headline { font-size: clamp(22px, min(2.8vw, 5vh), 38px); }
@media (min-width: 861px) and (max-height: 620px) {
  .lx-copytext, .lx-motto, .lx-group { display: none; }
}
@media (max-width: 860px) {
  .lx-shell { height: auto; max-height: 100%; grid-template-rows: auto auto; }
  .lx-art { flex: none; width: 118px; height: clamp(84px, 15vh, 144px); }
  .lx-panel { padding-top: clamp(10px, 2vh, 20px); padding-bottom: clamp(8px, 1.6vh, 18px); row-gap: 2px; }
  .lx-headline { font-size: clamp(17px, 2.8vh, 21px); }
  .lx-title { font-size: clamp(22px, 3.6vh, 30px); }
  .lx-form { padding: clamp(10px, 2vh, 24px) 14px clamp(8px, 1.6vh, 18px); }
  .lx-sub { margin-bottom: clamp(8px, 1.8vh, 20px); }
}
@media (max-width: 860px) and (max-height: 740px) {
  .lx-ecg, .lx-copy, .lx-hint span { display: none; }
  .lx-hint { justify-content: flex-end; min-height: 0; margin-top: 2px; }
  .lx-art { height: 72px; }
  .lx-panel { grid-template-columns: minmax(0, 1fr) 70px; }
  .lx-art { width: 70px; }
}
@media (max-width: 860px) and (max-height: 620px) {
  .lx-panel { display: none; }
  .lx-sub { display: none; }
  .lx-field input { height: 48px; }
}
@media (prefers-reduced-motion: reduce) {
  .lx-root *, .lx-root *::before, .lx-root *::after { animation: none !important; transition: none !important; }
}
`;

// Decorative: the liquid rises as the form is completed.
const DROP_PATH = 'M110 10C91 45 28 112 28 169a82 82 0 1 0 164 0c0-57-63-124-82-159Z';
const WAVE = 'M0 0Q55 -13 110 0T220 0T330 0T440 0V270H0Z';

function FillingDrop({ level }) {
  return (
    <div className="lx-art" aria-hidden="true">
      <svg viewBox="0 0 220 270">
        <defs>
          <clipPath id="lx-clip"><path d={DROP_PATH} /></clipPath>
          <linearGradient id="lx-blood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#F0485F" />
            <stop offset="1" stopColor="#8A0E22" />
          </linearGradient>
        </defs>
        {[0, 1.4, 2.8].map((delay) => (
          <circle key={delay} className="lx-halo" cx="110" cy="150" r="100" style={{ animationDelay: `${delay}s` }} />
        ))}
        <path d={DROP_PATH} fill="rgba(251,247,240,.08)" />
        <g clipPath="url(#lx-clip)">
          <g className="lx-level" style={{ transform: `translateY(${251 - level * 225}px)` }}>
            <path className="lx-wave back" d={WAVE} fill="#FF8A8F" opacity=".45" />
            <g transform="translate(0 7)"><path className="lx-wave" d={WAVE} fill="url(#lx-blood)" /></g>
          </g>
          {[[78, 232, 5, 0], [128, 240, 3.5, 1.3], [152, 222, 4.5, 2.2], [102, 246, 2.5, 3]].map(([x, y, r, delay]) => (
            <circle key={delay} className="lx-bubble" cx={x} cy={y} r={r} fill="#FFE3E0" style={{ animationDelay: `${delay}s` }} />
          ))}
        </g>
        <path d={DROP_PATH} fill="none" stroke="#E7D3A8" strokeWidth="2.5" />
        <path d="M70 118c-13 21-21 40-21 58 0 13 4 24 11 33" fill="none" stroke="#FFF0E8" strokeOpacity=".55" strokeWidth="9" strokeLinecap="round" />
      </svg>
      {[['O−', { top: '10%', left: '2%' }, 0], ['A+', { top: '24%', right: '0%' }, 1.2], ['B+', { bottom: '14%', left: '0%' }, 2.1], ['AB+', { bottom: '6%', right: '4%' }, 0.6]].map(([name, pos, delay]) => (
        <span key={name} className="lx-group" style={{ ...pos, animationDelay: `${delay}s` }}>{name}</span>
      ))}
    </div>
  );
}

const Icon = ({ children, className = 'lx-icon' }) => (
  <svg className={className} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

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
  const { t, lang, changeLanguage } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  // Keep what the person types. Phone numbers are converted to +251 when the form is sent.
  const handleIdentifierChange = (e) => {
    if (error) setError('');
    setIdentifier(e.target.value);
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

  const [showPass, setShowPass] = useState(false);

  const level = busy ? 0.97 : 0.36 + (identifier.trim() ? 0.22 : 0) + (password ? 0.22 : 0);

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
    <main className="lx-root">
      <style>{LOGIN_CSS}</style>

      <header className="lx-top">
        <Link to="/" className="lx-brand">
          <span className="lx-mark" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="#FFF8EE">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </span>
          <span className="lx-serif truncate">{t('sbdnEnterprise')}</span>
        </Link>
        <select aria-label="Select language" value={lang} onChange={(e) => changeLanguage(e.target.value)} className="lx-lang notranslate">
          <option value="en">English</option>
          <option value="am">አማርኛ</option>
          <option value="om">Afaan Oromoo</option>
        </select>
      </header>

      <div className="lx-main">
        <div className="lx-shell">
          <section className="lx-form" aria-labelledby="login-title">
            <h1 id="login-title" className="lx-title lx-serif">{tr('loginTitle', 'Sign in to SBDN')}</h1>
            <p className="lx-sub">{tr('loginSubtitlePrefix', 'Enter your email or phone number')}</p>

            {error && (
              <div role="alert" className="lx-alert">
                {error}
              </div>
            )}

            <form onSubmit={onFormSubmit}>
              <div className="lx-field">
                <input id="login-id" type="text" required autoComplete="username" placeholder=" " value={identifier} onChange={handleIdentifierChange} aria-describedby="login-id-hint" />
                <label htmlFor="login-id">{tr('emailOrPhoneLabel', 'Email Address or Phone Number')}</label>
                {isPhoneMode ? (
                  <Icon><path d="M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1ZM11 18h2" /></Icon>
                ) : (
                  <Icon><path d="M4 6h16v12H4zM4 7l8 6 8-6" /></Icon>
                )}
              </div>
              <p id="login-id-hint" className="lx-hint">
                <span>{tr('emailOrPhonePlaceholder', 'name@example.com or +251901072272')}</span>
                {isPhoneMode && <strong style={{ color: '#A3122A' }}>+251</strong>}
              </p>

              <div className="lx-field" style={{ marginTop: 14 }}>
                <input id="login-password" type={showPass ? 'text' : 'password'} required autoComplete="current-password" placeholder=" " value={password} onChange={(e) => setPassword(e.target.value)} />
                <label htmlFor="login-password">{t('password')}</label>
                <Icon><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></Icon>
                <button type="button" className="lx-eye" onClick={() => setShowPass((v) => !v)} aria-pressed={showPass} aria-label={showPass ? tr('hidePassword', 'Hide password') : tr('showPassword', 'Show password')}>
                  <Icon className="">
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                    {showPass && <path d="M4 4l16 16" />}
                  </Icon>
                </button>
              </div>
              <div style={{ textAlign: 'right', marginTop: 10, fontSize: 12.5 }}>
                <Link to="/forgot-password" className="lx-link">{t('forgotPassword')}</Link>
              </div>

              <button type="submit" className="lx-submit" disabled={busy}>
                {busy && <span className="lx-spin" aria-hidden="true" />}
                {t('signInSecurely')} <span aria-hidden="true">→</span>
              </button>
            </form>

            <div className="lx-foot">
              <span>
                {tr('noAccountPrompt', "Don't have an account?")}{' '}
                <Link to="/register" className="lx-link">{t('registerHere')}</Link>
              </span>
              <Link to="/" className="lx-back">← {tr('backToHomepage', 'Back to Homepage')}</Link>
            </div>
          </section>

          <aside className="lx-panel">
            <div>
              <p className="lx-eyebrow">{tr('authEyebrow', 'Smart Blood Donation Network')}</p>
              <h2 className="lx-headline lx-serif">{tr('authLoginHeadline', 'Every drop can bring hope.')}</h2>
              <p className="lx-copytext">{tr('authLoginCopy', 'Connecting donors, hospitals, and communities to make lifesaving blood easier to find.')}</p>
            </div>
            <FillingDrop level={level} />
            <svg className="lx-ecg" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength="100" d="M0 20H210l12-7 12 7h20l10 14 14-32 14 30 9-12h28l14-9 14 9H600" vectorEffect="non-scaling-stroke" />
            </svg>
            <p className="lx-motto">{tr('authVisualFooter', 'One network. Stronger communities. More lives saved.')}</p>
          </aside>
        </div>
      </div>

      <footer className="lx-copy">{tr('loginFooterCopyright', '© 2026 SBDN Ethiopia. All rights reserved.')}</footer>
    </main>
  );
}