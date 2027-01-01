import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

// Shared frame for the register and password recovery pages, matching the login page.
const AUTH_STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Inter:wght@400;500;600;700&display=swap');
.au-root { min-height: 100vh; min-height: 100dvh; display: flex; flex-direction: column; overflow-x: clip; color: #1F1A19; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  background: radial-gradient(900px 500px at 100% 0%, rgba(231,211,168,.35), transparent 60%), #FBF7F0; }
.sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
.au-top { width: min(1280px, 100%); margin: 0 auto; padding: 16px clamp(14px, 3vw, 24px); display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-shrink: 0; }
.au-brand { display: inline-flex; align-items: center; gap: 11px; min-width: 0; color: #1F1A19; text-decoration: none; font-weight: 600; font-size: 17px; }
.au-mark { width: 40px; height: 40px; flex-shrink: 0; border-radius: 13px; display: grid; place-items: center; background: linear-gradient(145deg, #B8172F, #5E0915); box-shadow: 0 10px 20px -10px rgba(124,13,31,.8); }
.au-lang { min-height: 40px; padding: 0 14px; flex-shrink: 0; border-radius: 99px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; font: 600 12.5px 'Inter', sans-serif; cursor: pointer; }
.au-main { flex: 1; display: flex; justify-content: center; align-items: center; padding: 0 clamp(14px, 3vw, 24px) 16px; }
.au-shell { width: 100%; max-width: 1072px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); padding: 10px; gap: 10px; border-radius: 34px; background: #FFFDF9; border: 1px solid #E6DCCB;
  box-shadow: 0 2px 4px rgba(42,7,13,.04), 0 50px 90px -50px rgba(42,7,13,.45); animation: au-in .7s cubic-bezier(.2,.7,.2,1) both; }
.au-register .au-shell { max-width: 1232px; grid-template-columns: minmax(0, 1.9fr) minmax(0, 1fr); }
.au-form { display: flex; flex-direction: column; justify-content: center; min-width: 0; padding: clamp(22px, 3.4vw, 46px) clamp(16px, 3vw, 46px); }
.au-register .au-form { padding: 24px clamp(14px, 2.4vw, 34px); }
.au-panel { position: relative; isolation: isolate; overflow: hidden; min-width: 0; min-height: 560px; border-radius: 26px; color: #FBF7F0; padding: clamp(20px, 2.6vw, 34px); display: flex; flex-direction: column; justify-content: space-between; gap: 12px;
  background: radial-gradient(circle at 50% 54%, #8E1426 0%, #560A17 42%, #2A070D 80%); }
.au-panel::after { content: ''; position: absolute; inset: 11px; z-index: -1; border: 1px solid rgba(231,211,168,.26); border-radius: 18px; pointer-events: none; }
.au-eyebrow { margin: 0; font-size: 10.5px; font-weight: 700; letter-spacing: .18em; text-transform: uppercase; color: #E7D3A8; }
.au-headline { font-size: clamp(24px, 2.6vw, 36px); line-height: 1.14; font-weight: 600; letter-spacing: -.018em; margin: 12px 0 8px; }
.au-copytext { margin: 0; max-width: 400px; font-size: 13px; line-height: 1.65; color: rgba(251,247,240,.78); }
.au-motto { margin: 4px 0 0; font-size: 12px; color: rgba(251,247,240,.8); text-align: center; }
.lx-art { position: relative; flex: 1 1 0; min-height: 0; width: 100%; max-width: 300px; margin: 0 auto; }
.lx-art svg { position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; }
.lx-level { transition: transform 1.3s cubic-bezier(.3,.8,.25,1); }
.lx-wave { animation: au-wave 4.5s linear infinite; }
.lx-wave.back { animation: au-wave 7s linear infinite reverse; }
.lx-bubble { opacity: 0; animation: au-bubble 4s ease-in infinite; }
.lx-halo { fill: none; stroke: #E7D3A8; transform-origin: 110px 150px; opacity: 0; animation: au-halo 4.2s ease-out infinite; }
.lx-group { position: absolute; width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 700; background: rgba(251,247,240,.09); border: 1px solid rgba(231,211,168,.45); animation: au-bob 5s ease-in-out infinite; }
.au-ecg { width: 100%; height: 30px; flex-shrink: 0; }
.au-ecg path { fill: none; stroke: #E7D3A8; stroke-width: 1.6; stroke-linejoin: round; stroke-dasharray: 100; animation: au-beat 3.6s linear infinite; }

.sbdn-title { font: 500 clamp(24px, 2.6vw, 32px)/1.15 'Fraunces', Georgia, serif; letter-spacing: -.015em; margin: 0; }
.sbdn-sub { margin: 6px 0 0; font-size: 13.5px; line-height: 1.55; color: #6B605C; }
.sbdn-label { display: block; margin-bottom: 5px; font-size: 10.5px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: #6B605C; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.sbdn-input { width: 100%; min-width: 0; height: 48px; padding: 0 14px; border-radius: 14px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; font-size: 14px; font-weight: 500; transition: border-color .2s, box-shadow .2s; }
.sbdn-input:hover { border-color: #D2BF97; }
.sbdn-input:focus { outline: none; border-color: #A3122A; box-shadow: 0 0 0 4px rgba(163,18,42,.09); }
.sbdn-input[aria-invalid="true"] { border-color: #A3122A; background: #FFF8F8; }
.sbdn-input[aria-invalid="true"]:focus { box-shadow: 0 0 0 4px rgba(163,18,42,.14); }
.sbdn-field-error { margin: 4px 0 0; font-size: 11.5px; font-weight: 500; line-height: 1.35; color: #A3122A; }
.sbdn-pass { position: relative; }
.sbdn-pass .sbdn-input { padding-right: 46px; }
.sbdn-eye { position: absolute; right: 4px; top: 50%; transform: translateY(-50%); width: 38px; height: 38px; display: grid; place-items: center; border: 0; border-radius: 10px; background: transparent; color: #7A6F6A; cursor: pointer; }
.sbdn-btn { position: relative; overflow: hidden; display: inline-flex; align-items: center; justify-content: center; gap: 9px; min-height: 50px; padding: 0 28px; border: 0; border-radius: 16px; cursor: pointer; font-weight: 600; font-size: 14px; color: #FFF8EE;
  background: linear-gradient(135deg, #B8172F, #6E0A1A); box-shadow: 0 16px 28px -16px rgba(124,13,31,.9); transition: transform .2s, filter .2s; }
.sbdn-btn:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.07); }
.sbdn-btn:disabled { opacity: .72; cursor: wait; }
.sbdn-spinner { width: 15px; height: 15px; border-radius: 50%; border: 2px solid rgba(255,248,238,.4); border-top-color: #FFF8EE; animation: au-spin .7s linear infinite; }
.sbdn-link { color: #A3122A; font-weight: 600; text-decoration: none; background: none; border: 0; padding: 0; cursor: pointer; }
.sbdn-link:hover { text-decoration: underline; text-underline-offset: 3px; }
.sbdn-muted-link { color: #6B605C; font-weight: 500; text-decoration: none; }
.sbdn-muted-link:hover { color: #1F1A19; }
.sbdn-foot { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 10px; border-top: 1px solid #E6DCCB; padding-top: 14px; font-size: 12.5px; color: #6B605C; }
.sbdn-alert { padding: 10px 14px; border-radius: 13px; border: 1px solid rgba(163,18,42,.25); background: #FCEEEE; color: #7C0D1F; font-size: 12.5px; font-weight: 500; line-height: 1.45; }
.sbdn-chip { position: relative; cursor: pointer; }
.sbdn-chip input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.sbdn-chip span { display: flex; align-items: center; justify-content: center; height: 42px; padding: 0 6px; border-radius: 12px; border: 1px solid #E6DCCB; background: #FFFDF9; font-size: 13px; font-weight: 700; transition: all .2s; }
.sbdn-chip:hover span { border-color: #B8924F; }
.sbdn-chip input:checked + span { background: linear-gradient(135deg, #B8172F, #7C0D1F); border-color: transparent; color: #FFF8EE; box-shadow: 0 10px 18px -12px rgba(124,13,31,.9); }
.sbdn-chip input:focus-visible + span { outline: 2px solid #B8924F; outline-offset: 2px; }
.sbdn-seg { display: grid; grid-template-columns: 1fr 1fr; gap: 4px; padding: 4px; border-radius: 16px; background: #F3ECE0; }
.sbdn-seg button { min-height: 40px; padding: 6px 16px; border: 0; border-radius: 12px; background: transparent; color: #6B605C; font-size: 12.5px; font-weight: 600; cursor: pointer; }
.sbdn-seg button[aria-pressed='true'] { background: #FFFDF9; color: #A3122A; box-shadow: 0 6px 14px -8px rgba(42,7,13,.35); }
.sbdn-section { display: flex; align-items: center; gap: 10px; margin: 0 0 10px; font: 600 14px 'Fraunces', Georgia, serif; }
.sbdn-section::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, #E7D3A8, transparent); }
.sbdn-steps { display: flex; justify-content: center; gap: 6px; }
.sbdn-steps i { width: 30px; height: 4px; border-radius: 9px; background: #E6DCCB; transition: background .3s; }
.sbdn-steps i.on { background: #A3122A; }
.au-root button:focus-visible, .au-root a:focus-visible, .au-root select:focus-visible { outline: 2px solid #B8924F; outline-offset: 3px; }
@keyframes au-spin { to { transform: rotate(360deg); } }
@keyframes au-wave { to { transform: translateX(-220px); } }
@keyframes au-bubble { 0% { transform: translateY(0); opacity: 0; } 25% { opacity: .7; } 100% { transform: translateY(-85px); opacity: 0; } }
@keyframes au-halo { 0% { transform: scale(.8); opacity: .55; } 100% { transform: scale(1.4); opacity: 0; } }
@keyframes au-bob { 50% { transform: translateY(-9px); } }
@keyframes au-beat { 0% { stroke-dashoffset: 100; } 55%, 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
@keyframes au-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }

/* Desktop: everything fits the window. Scrolling is only a safety net for very short windows. */
@media (min-width: 861px) {
  .au-root { height: 100vh; height: 100dvh; min-height: 0; overflow-y: auto; }
  .au-top { padding-top: clamp(6px, 1.4vh, 16px); padding-bottom: clamp(6px, 1.4vh, 16px); }
  .au-main { min-height: 0; align-items: safe center; padding-bottom: clamp(6px, 1.4vh, 16px); }
  .au-shell { height: 100%; max-height: 700px; grid-template-rows: minmax(0, 1fr); }
  .au-form, .au-panel { min-height: 0; }
  .au-form { justify-content: safe center; padding-top: clamp(8px, 2.4vh, 34px); padding-bottom: clamp(8px, 2.4vh, 34px); }
  .au-register .au-form { padding-top: clamp(6px, 1.8vh, 22px); padding-bottom: clamp(6px, 1.8vh, 22px); }
  .au-register .space-y-5 > :not(:last-child) { margin-top: 0; margin-bottom: clamp(6px, 1.7vh, 18px); }
  .au-register .space-y-3 > :not(:last-child) { margin-top: 0; margin-bottom: clamp(5px, 1.3vh, 12px); }
}
@media (min-width: 861px) and (max-height: 800px) {
  .au-register .sbdn-sub, .au-register .sbdn-section { display: none; }
  .au-register .sbdn-input { height: 42px; }
  .au-register .sbdn-chip span { height: 36px; }
  .au-register .sbdn-btn { min-height: 44px; }
  .au-register .sbdn-title { font-size: 23px; }
  .au-register .sbdn-seg button { min-height: 34px; }
  .au-register .sbdn-foot { padding-top: 8px; }
  .au-register .sbdn-label { margin-bottom: 3px; }
}
@media (min-width: 861px) and (max-height: 660px) {
  .au-copytext, .au-motto, .lx-group { display: none; }
  .au-root:not(.au-register) .sbdn-sub { margin-top: 2px; }
  .au-register .sbdn-input { height: 38px; }
  .au-register .sbdn-chip span { height: 32px; }
  .au-register .sbdn-btn { min-height: 40px; }
  .au-register .space-y-5 > :not(:last-child) { margin-bottom: 6px; }
  .au-register .space-y-3 > :not(:last-child) { margin-bottom: 4px; }
  .au-register .au-eligibility { display: none; }
}

/* Phones and small tablets: one column, normal scrolling. */
@media (max-width: 860px) {
  .au-shell, .au-register .au-shell { grid-template-columns: minmax(0, 1fr); max-width: 560px; border-radius: 28px; padding: 8px; gap: 0; }
  .au-panel { order: -1; min-height: 0; border-radius: 21px; padding: 20px; display: grid; grid-template-columns: minmax(0, 1fr) 100px; align-items: center; gap: 6px 8px; }
  .au-panel::after { inset: 7px; border-radius: 15px; }
  .au-headline { font-size: 21px; margin: 8px 0 0; }
  .au-eyebrow { font-size: 9px; letter-spacing: .14em; }
  .au-copytext, .au-motto, .lx-group { display: none; }
  .lx-art { flex: none; width: 100px; height: 122px; }
  .au-ecg { grid-column: 1 / -1; height: 22px; }
  .au-form, .au-register .au-form { padding: 22px 14px 16px; }
  .sbdn-input { font-size: 16px; }
}
@media (prefers-reduced-motion: reduce) {
  .au-root *, .au-root *::before, .au-root *::after { animation: none !important; transition: none !important; }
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

export default function AuthLayout({ children, page = 'register', onLanguageChange, level = 0.4 }) {
  const { lang, changeLanguage, t } = useLanguage();
  const tr = (key, fallback) => {
    const value = t(key);
    return value === key ? fallback : value;
  };

  const isRegister = page === 'register';
  const headline = isRegister
    ? tr('authRegisterHeadline', 'Stand ready to save lives.')
    : tr('authForgotHeadline', 'Get back to saving lives.');
  const copy = isRegister
    ? tr('authRegisterCopy', 'Join verified donors and hospitals across Ethiopia in one fast onboarding flow.')
    : tr('authForgotCopy', 'Reset your password securely with a one-time code.');

  return (
    <main className={`au-root ${isRegister ? 'au-register' : ''}`}>
      <style>{AUTH_STYLES}</style>

      <header className="au-top">
        <Link to="/" className="au-brand">
          <span className="au-mark" aria-hidden="true">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="#FFF8EE">
              <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
            </svg>
          </span>
          <span className="sbdn-serif truncate">{t('sbdnEnterprise')}</span>
        </Link>
        <select aria-label="Select language" value={lang} onChange={onLanguageChange || ((e) => changeLanguage(e.target.value))} className="au-lang notranslate">
          <option value="en">English</option>
          <option value="am">አማርኛ</option>
          <option value="om">Afaan Oromoo</option>
        </select>
      </header>

      <div className="au-main">
        <div className="au-shell">
          <section className="au-form">{children}</section>
          <aside className="au-panel">
            <div>
              <p className="au-eyebrow">{tr('authEyebrow', 'Smart Blood Donation Network')}</p>
              <h1 className="au-headline sbdn-serif">{headline}</h1>
              <p className="au-copytext">{copy}</p>
            </div>
            <FillingDrop level={level} />
            <svg className="au-ecg" viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true">
              <path pathLength="100" d="M0 20H210l12-7 12 7h20l10 14 14-32 14 30 9-12h28l14-9 14 9H600" vectorEffect="non-scaling-stroke" />
            </svg>
            <p className="au-motto">{tr('authVisualFooter', 'One network. Stronger communities. More lives saved.')}</p>
          </aside>
        </div>
      </div>
    </main>
  );
}