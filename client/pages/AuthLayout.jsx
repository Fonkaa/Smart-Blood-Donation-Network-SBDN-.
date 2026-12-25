import React, { memo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const AUTH_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');

  .sbdn-auth-root { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; overflow-x: clip; color: #1F1A19; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
    background: radial-gradient(900px 500px at 100% 0%, rgba(231,211,168,.35), transparent 60%), #FBF7F0; }
  .sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
  .sbdn-auth-top { width: min(1320px, 100%); margin: 0 auto; padding: 16px clamp(16px, 3vw, 40px); display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .sbdn-auth-brand { display: inline-flex; align-items: center; gap: 11px; min-width: 0; text-decoration: none; color: #1F1A19; font-weight: 600; font-size: 18px; }
  .sbdn-auth-brandmark { width: 40px; height: 40px; border-radius: 13px; display: grid; place-items: center; flex-shrink: 0; background: linear-gradient(145deg, #B8172F, #5E0915); box-shadow: 0 10px 20px -10px rgba(124,13,31,.8); }
  .sbdn-auth-language { border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; border-radius: 999px; min-height: 38px; padding: 0 14px; font: 600 12.5px 'Inter', sans-serif; cursor: pointer; flex-shrink: 0; }

  .sbdn-auth-main { width: min(1320px, 100%); margin: 0 auto; padding: 0 clamp(16px, 3vw, 40px) 12px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(20px, 3vw, 48px); flex: 1; }
  .sbdn-auth-main.is-register { grid-template-columns: minmax(0, .72fr) minmax(0, 1.28fr); }
  .sbdn-auth-visual { position: relative; overflow: hidden; isolation: isolate; border-radius: 28px; color: #FBF7F0; padding: clamp(24px, 3vw, 44px); display: flex; flex-direction: column; justify-content: space-between; gap: 18px;
    background: radial-gradient(circle at 50% 56%, #8E1426 0%, #560A17 40%, #2A070D 78%); box-shadow: 0 40px 70px -40px rgba(42,7,13,.7); }
  .sbdn-auth-visual::before { content: ''; position: absolute; inset: 12px; border: 1px solid rgba(231,211,168,.28); border-radius: 18px; pointer-events: none; }
  .sbdn-auth-eyebrow { display: flex; align-items: center; gap: 10px; font-size: 10.5px; font-weight: 700; letter-spacing: .2em; text-transform: uppercase; color: #E7D3A8; }
  .sbdn-auth-eyebrow::before { content: ''; width: 26px; height: 1px; background: #B8924F; flex-shrink: 0; }
  .sbdn-auth-headline { font: 600 clamp(28px, 3.2vw, 46px)/1.08 'Fraunces', Georgia, serif; letter-spacing: -.02em; margin: 14px 0 10px; max-width: 460px; }
  .sbdn-auth-copy { margin: 0; max-width: 410px; font-size: 14px; line-height: 1.65; color: rgba(251,247,240,.78); }
  .sbdn-blood-art { position: relative; width: min(270px, 80%); aspect-ratio: 1; margin: 0 auto; display: grid; place-items: center; pointer-events: none; flex-shrink: 0; }
  .sbdn-orbit { position: absolute; inset: 3%; border-radius: 50%; border: 1px solid rgba(231,211,168,.3); animation: sbdn-spin 30s linear infinite; }
  .sbdn-orbit.two { inset: 17%; border-style: dashed; border-color: rgba(251,247,240,.22); animation-direction: reverse; animation-duration: 40s; }
  .sbdn-orbit::before { content: ''; position: absolute; top: 13%; left: 15%; width: 7px; height: 7px; border-radius: 50%; background: #E7D3A8; box-shadow: 0 0 14px #E7D3A8; }
  .sbdn-drop-glow { position: absolute; width: 46%; height: 46%; border-radius: 50%; background: rgba(230,52,70,.4); filter: blur(38px); animation: sbdn-glow 4s ease-in-out infinite; }
  .sbdn-auth-drop { position: relative; width: 38%; filter: drop-shadow(0 16px 24px rgba(16,4,8,.55)); animation: sbdn-float 5s ease-in-out infinite; }
  .sbdn-ecg { width: 100%; height: 34px; color: #E7D3A8; opacity: .75; }
  .sbdn-ecg path { stroke-dasharray: 100; animation: sbdn-beat 3.6s linear infinite; }
  .sbdn-visual-bottom { display: flex; align-items: center; gap: 12px; font-size: 12.5px; color: rgba(251,247,240,.8); margin-top: 12px; }
  .sbdn-visual-icon { width: 36px; height: 36px; border-radius: 12px; border: 1px solid rgba(231,211,168,.35); color: #E7D3A8; display: grid; place-items: center; flex-shrink: 0; }

  .sbdn-auth-content { width: 100%; max-width: 500px; margin: auto; min-width: 0; animation: sbdn-enter .55s cubic-bezier(.2,.7,.2,1) both; }
  .sbdn-auth-content.is-register { max-width: 780px; }
  .sbdn-auth-card { background: #FFFDF9; border: 1px solid #E6DCCB; border-radius: 26px; padding: clamp(20px, 3vw, 38px); box-shadow: 0 2px 4px rgba(42,7,13,.04), 0 34px 70px -40px rgba(42,7,13,.4); }
  .sbdn-auth-footer { text-align: center; padding: 10px 18px 16px; font-size: 11.5px; color: #6B605C; }

  .sbdn-title { font: 600 clamp(23px, 2.4vw, 30px)/1.15 'Fraunces', Georgia, serif; letter-spacing: -.01em; margin: 0; }
  .sbdn-sub { margin: 6px 0 0; font-size: 13.5px; line-height: 1.55; color: #6B605C; }
  .sbdn-label { display: block; margin-bottom: 6px; font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: #6B605C; }
  .sbdn-input { width: 100%; min-width: 0; min-height: 46px; padding: 10px 14px; border-radius: 13px; border: 1px solid #E6DCCB; background: #FBF7F0; color: #1F1A19; font-size: 14px; font-weight: 500; transition: border-color .2s, box-shadow .2s, background-color .2s; }
  .sbdn-input:hover { border-color: #D9C9A6; }
  .sbdn-input:focus { outline: none; background: #fff; border-color: #A3122A; box-shadow: 0 0 0 4px rgba(163,18,42,.1); }
  .sbdn-pass { position: relative; }
  .sbdn-pass .sbdn-input { padding-right: 48px; }
  .sbdn-eye { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; display: grid; place-items: center; border: 0; border-radius: 10px; background: transparent; color: #6B605C; cursor: pointer; }
  .sbdn-btn { display: inline-flex; align-items: center; justify-content: center; gap: 9px; min-height: 50px; padding: 0 26px; border: 0; border-radius: 999px; cursor: pointer; font-weight: 600; font-size: 14px; color: #FFF8EE;
    background: linear-gradient(135deg, #B8172F, #7C0D1F); box-shadow: 0 14px 26px -14px rgba(124,13,31,.85); transition: transform .2s, box-shadow .2s, filter .2s; }
  .sbdn-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.08); }
  .sbdn-btn:active:not(:disabled) { transform: scale(.98); }
  .sbdn-btn:disabled { opacity: .7; cursor: wait; }
  .sbdn-spinner { width: 15px; height: 15px; border-radius: 50%; border: 2px solid rgba(255,248,238,.4); border-top-color: #FFF8EE; animation: sbdn-spin .7s linear infinite; }
  .sbdn-link { color: #A3122A; font-weight: 600; text-decoration: none; background: none; border: 0; padding: 0; cursor: pointer; }
  .sbdn-link:hover { text-decoration: underline; }
  .sbdn-muted-link { color: #6B605C; font-weight: 500; text-decoration: none; }
  .sbdn-muted-link:hover { color: #1F1A19; }
  .sbdn-foot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; border-top: 1px solid #E6DCCB; padding-top: 16px; font-size: 12.5px; color: #6B605C; }
  .sbdn-alert { display: flex; gap: 10px; align-items: flex-start; padding: 11px 14px; border-radius: 13px; border: 1px solid rgba(163,18,42,.28); background: #FCEEEE; color: #7C0D1F; font-size: 12.5px; font-weight: 500; line-height: 1.5; }
  .sbdn-alert::before { content: '!'; width: 18px; height: 18px; border-radius: 50%; background: #A3122A; color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 11px; flex-shrink: 0; }
  .sbdn-chip { position: relative; cursor: pointer; }
  .sbdn-chip input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .sbdn-chip span { display: flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 8px; border-radius: 12px; border: 1px solid #E6DCCB; background: #FBF7F0; font-size: 13px; font-weight: 700; transition: all .2s; }
  .sbdn-chip:hover span { border-color: #B8924F; }
  .sbdn-chip input:checked + span { background: linear-gradient(135deg, #B8172F, #7C0D1F); border-color: transparent; color: #FFF8EE; box-shadow: 0 10px 18px -12px rgba(124,13,31,.9); }
  .sbdn-chip input:focus-visible + span { outline: 2px solid #B8924F; outline-offset: 2px; }
  .sbdn-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 16px; background: #F3ECE0; }
  .sbdn-seg button { min-height: 42px; padding: 6px 14px; border: 0; border-radius: 12px; background: transparent; color: #6B605C; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: all .2s; }
  .sbdn-seg button[aria-pressed='true'] { background: #FFFDF9; color: #A3122A; box-shadow: 0 6px 14px -8px rgba(42,7,13,.35); }
  .sbdn-section { display: flex; align-items: center; gap: 10px; margin: 0 0 12px; font: 600 15px 'Fraunces', Georgia, serif; }
  .sbdn-section::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, #E7D3A8, transparent); }
  .sbdn-steps { display: flex; justify-content: center; gap: 6px; }
  .sbdn-steps i { width: 28px; height: 4px; border-radius: 9px; background: #E6DCCB; transition: background .3s; }
  .sbdn-steps i.on { background: #A3122A; }
  .sbdn-auth-root button:focus-visible, .sbdn-auth-root a:focus-visible, .sbdn-auth-language:focus-visible { outline: 2px solid #B8924F; outline-offset: 3px; }

  @keyframes sbdn-spin { to { transform: rotate(360deg); } }
  @keyframes sbdn-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
  @keyframes sbdn-glow { 0%, 100% { opacity: .55; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.1); } }
  @keyframes sbdn-beat { 0% { stroke-dashoffset: 100; } 55%, 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
  @keyframes sbdn-enter { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }

  @media (max-width: 980px) {
    .sbdn-auth-main, .sbdn-auth-main.is-register { grid-template-columns: minmax(0, 1fr); max-width: 720px; gap: 16px; align-content: start; }
    .sbdn-auth-visual { padding: 24px 26px; gap: 8px; border-radius: 22px; }
    .sbdn-auth-visual::before { inset: 8px; border-radius: 15px; }
    .sbdn-blood-art, .sbdn-visual-bottom { display: none; }
    .sbdn-auth-content { max-width: none !important; }
  }
  @media (max-width: 640px) {
    .sbdn-auth-headline { font-size: 26px; margin: 10px 0 6px; }
    .sbdn-auth-copy { font-size: 12.5px; }
    .sbdn-ecg { height: 24px; }
    .sbdn-input { font-size: 16px; }
    .sbdn-auth-brand { font-size: 16px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .sbdn-orbit, .sbdn-auth-drop, .sbdn-drop-glow, .sbdn-ecg path, .sbdn-auth-content { animation: none !important; }
    .sbdn-btn, .sbdn-input { transition: none !important; }
  }
`;

function renderAccentHeadline(text) {
  const trimmed = String(text || '').trim();
  const lastSpace = trimmed.lastIndexOf(' ');
  if (lastSpace === -1) return <span style={{ color: '#E7D3A8' }}>{trimmed}</span>;
  const lead = trimmed.slice(0, lastSpace + 1);
  const accent = trimmed.slice(lastSpace + 1);
  return (
    <>
      {lead}
      <span style={{ color: '#E7D3A8' }}>{accent}</span>
    </>
  );
}

const EYE = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z';

export function PasswordInput({ showLabel = 'Show password', hideLabel = 'Hide password', ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="sbdn-pass">
      <input {...props} type={visible ? 'text' : 'password'} className="sbdn-input" />
      <button type="button" className="sbdn-eye" onClick={() => setVisible((v) => !v)} aria-label={visible ? hideLabel : showLabel} aria-pressed={visible}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
          <path d={EYE} />
          <circle cx="12" cy="12" r="3" />
          {visible && <path d="M4 4l16 16" />}
        </svg>
      </button>
    </div>
  );
}

const VisualOrbitalPanel = memo(function VisualOrbitalPanel({ eyebrow, headline, copy, footerText }) {
  return (
    <aside className="sbdn-auth-visual" aria-label="SBDN blood donation message">
      <div>
        <div className="sbdn-auth-eyebrow">{eyebrow}</div>
        <h1 className="sbdn-auth-headline">{renderAccentHeadline(headline)}</h1>
        <p className="sbdn-auth-copy">{copy}</p>
      </div>

      <div className="sbdn-blood-art" aria-hidden="true">
        <div className="sbdn-drop-glow" />
        <div className="sbdn-orbit" />
        <div className="sbdn-orbit two" />
        <svg className="sbdn-auth-drop" viewBox="0 0 220 270" fill="none">
          <defs>
            <linearGradient id="sbdnBlood" x1="55" y1="20" x2="170" y2="250" gradientUnits="userSpaceOnUse">
              <stop stopColor="#FF9C94" />
              <stop offset=".4" stopColor="#D92B42" />
              <stop offset="1" stopColor="#7C0D1F" />
            </linearGradient>
          </defs>
          <path d="M110 10C91 45 28 112 28 169a82 82 0 1 0 164 0c0-57-63-124-82-159Z" fill="url(#sbdnBlood)" stroke="#E7D3A8" strokeOpacity=".7" strokeWidth="2.5" />
          <path d="M73 115c-13 21-21 40-21 58 0 13 4 24 11 33" stroke="#FFF0E8" strokeOpacity=".55" strokeWidth="11" strokeLinecap="round" />
        </svg>
      </div>

      <div>
        <svg className="sbdn-ecg" viewBox="0 0 600 40" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path pathLength="100" d="M0 20H210l12-7 12 7h20l10 14 14-32 14 30 9-12h28l14-9 14 9H600" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="sbdn-visual-bottom">
          <span className="sbdn-visual-icon">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
          </span>
          <span>{footerText}</span>
        </div>
      </div>
    </aside>
  );
});

export default function AuthLayout({ children, page = 'login', onLanguageChange }) {
  const { lang, changeLanguage, t } = useLanguage();
  const isRegister = page === 'register';
  const tr = (key, fallback) => {
    const value = t(key);
    return value === key ? fallback : value;
  };

  const eyebrow = tr('authEyebrow', 'SMART BLOOD DONATION NETWORK');
  const isForgot = page === 'forgot';
  const headline = isForgot
    ? tr('authForgotHeadline', 'Get back to saving lives.')
    : isRegister
    ? tr('authRegisterHeadline', 'Stand ready to save lives.')
    : tr('authLoginHeadline', 'Every drop can bring hope.');
  const copy = isForgot
    ? tr('authForgotCopy', 'Reset your password securely with a one-time code.')
    : isRegister
    ? tr(
        'authRegisterCopy',
        'Join verified donors and hospitals across Ethiopia in one fast onboarding flow.'
      )
    : tr(
        'authLoginCopy',
        'Connecting donors, hospitals, and communities to make lifesaving blood easier to find.'
      );
  const footerText = tr(
    'authVisualFooter',
    'One network. Stronger communities. More lives saved.'
  );

  return (
    <main className="sbdn-auth-root">
      <style>{AUTH_STYLES}</style>

      <header className="sbdn-auth-top">
        <Link to="/" className="sbdn-auth-brand">
          <span className="sbdn-auth-brandmark" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="#FFF8EE">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </span>
          <span className="sbdn-serif truncate">{t('sbdnEnterprise')}</span>
        </Link>

        <select
          aria-label="Select language"
          value={lang}
          onChange={onLanguageChange || ((e) => changeLanguage(e.target.value))}
          className="sbdn-auth-language notranslate"
        >
          <option value="en">English</option>
          <option value="am">አማርኛ</option>
          <option value="om">Afaan Oromoo</option>
        </select>
      </header>

      <section className={`sbdn-auth-main ${isRegister ? 'is-register' : ''}`}>
        <VisualOrbitalPanel eyebrow={eyebrow} headline={headline} copy={copy} footerText={footerText} />
        <div className={`sbdn-auth-content ${isRegister ? 'is-register' : ''}`}>
          <div className="sbdn-auth-card">{children}</div>
        </div>
      </section>

      <footer className="sbdn-auth-footer">
        {tr('loginFooterCopyright', '© 2026 SBDN Ethiopia. All rights reserved.')}
      </footer>
    </main>
  );
}