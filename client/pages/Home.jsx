import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';
import LifelineStory from '../components/LifelineStory';

const SBDN_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
:root {
  --sb-ivory: #FBF7F0; --sb-cream: #F3ECE0; --sb-paper: #FFFDF9;
  --sb-crimson: #A3122A; --sb-crimson-2: #7C0D1F; --sb-wine: #2A070D;
  --sb-gold: #B8924F; --sb-gold-soft: #E7D3A8;
  --sb-ink: #1F1A19; --sb-muted: #6B605C; --sb-line: #E6DCCB;
  --sb-serif: 'Fraunces', Georgia, serif;
  --sb-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --sb-shadow: 0 1px 2px rgba(42,7,13,.04), 0 12px 32px -18px rgba(42,7,13,.22);
  --sb-shadow-lg: 0 2px 4px rgba(42,7,13,.05), 0 30px 60px -28px rgba(42,7,13,.38);
}
.sbdn-serif { font-family: var(--sb-serif); }
.sbdn-btn {
  align-items: center; justify-content: center; gap: 8px; min-height: 46px;
  border-radius: 999px; border: 1px solid transparent; font-weight: 600; font-size: 14px;
  cursor: pointer; position: relative; overflow: hidden; isolation: isolate; text-align: center;
  transition: transform .2s ease, box-shadow .2s ease, background-color .2s ease, border-color .2s ease;
}
.sbdn-btn:hover:not(:disabled) { transform: translateY(-1px); }
.sbdn-btn:active:not(:disabled) { transform: translateY(0) scale(.98); }
.sbdn-btn:disabled { cursor: not-allowed; }
.sbdn-btn-primary { background: linear-gradient(135deg, #B8172F, #7C0D1F); color: #FFF8EE; box-shadow: 0 10px 22px -12px rgba(124,13,31,.75); }
.sbdn-btn-primary::after {
  content: ''; position: absolute; inset: 0; z-index: -1;
  background: linear-gradient(110deg, transparent 35%, rgba(255,236,200,.28) 50%, transparent 65%);
  transform: translateX(-110%); transition: transform .7s ease;
}
.sbdn-btn-primary:hover:not(:disabled)::after { transform: translateX(110%); }
.sbdn-btn-ghost { background: var(--sb-paper); color: var(--sb-ink); border-color: var(--sb-line); }
.sbdn-btn-ghost:hover:not(:disabled) { border-color: var(--sb-gold); }
.sbdn-btn-ivory { background: #FBF7F0; color: var(--sb-crimson-2); }
.sbdn-btn-outline-light { background: transparent; color: #FBF7F0; border-color: rgba(251,247,240,.4); }
.sbdn-btn-outline-light:hover { background: rgba(251,247,240,.08); }
.sbdn-btn-muted { background: #EBE3D5; color: var(--sb-muted); }
.sbdn-btn:focus-visible, .sbdn-focus:focus-visible, .sbdn-field:focus-visible { outline: 2px solid var(--sb-gold); outline-offset: 3px; }
.sbdn-pulse path { stroke-dasharray: 100; animation: sbdn-beat 3.6s linear infinite; }
@keyframes sbdn-beat { 0% { stroke-dashoffset: 100; } 55%, 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
.sbdn-live { width: 8px; height: 8px; border-radius: 99px; background: currentColor; display: inline-block; flex-shrink: 0; animation: sbdn-ring 1.8s ease-out infinite; }
@keyframes sbdn-ring { 0% { box-shadow: 0 0 0 0 rgba(184,23,47,.45); } 100% { box-shadow: 0 0 0 10px rgba(184,23,47,0); } }
@keyframes sbdn-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .sbdn-pulse path, .sbdn-live, .sbdn-in, .sbdn-in > *, .sbdn-float { animation: none !important; }
  .sbdn-btn, .sbdn-lift { transition: none !important; }
}
html { scroll-behavior: smooth; }
body { top: 0px !important; }
.sbdn-page { background: var(--sb-ivory); color: var(--sb-ink); font-family: var(--sb-sans); line-height: 1.6; width: 100%; overflow-x: clip; }
.sbdn-wrap { max-width: 1320px; margin-left: auto; margin-right: auto; padding-left: clamp(18px,5vw,64px); padding-right: clamp(18px,5vw,64px); width: 100%; }
.sbdn-pad { padding-top: clamp(64px,9vw,120px); padding-bottom: clamp(64px,9vw,120px); scroll-margin-top: 88px; }
.sbdn-header-shell { position: fixed; top: 0; left: 0; right: 0; z-index: 50; padding: clamp(10px,1.6vw,16px) clamp(12px,3.2vw,32px) 0; pointer-events: none; transition: padding .35s cubic-bezier(.22,1,.36,1); }
.sbdn-header-shell.is-scrolled { padding-top: 10px; }
.sbdn-header {
  pointer-events: auto;
  max-width: 1320px; margin: 0 auto;
  border-radius: 999px;
  padding: 8px 10px 8px 14px;
  background: linear-gradient(135deg, rgba(64,12,22,.46), rgba(34,6,11,.36));
  backdrop-filter: blur(22px) saturate(165%);
  -webkit-backdrop-filter: blur(22px) saturate(165%);
  border: 1px solid rgba(231,211,168,.26);
  box-shadow:
    inset 0 1px 0 rgba(255,248,238,.26),
    inset 0 -1px 0 rgba(255,248,238,.06),
    0 18px 40px -18px rgba(18,3,6,.62);
  color: #FBF7F0;
  transition:
    background .38s cubic-bezier(.22,1,.36,1),
    border-color .38s cubic-bezier(.22,1,.36,1),
    box-shadow .38s cubic-bezier(.22,1,.36,1),
    color .38s cubic-bezier(.22,1,.36,1),
    padding .32s cubic-bezier(.22,1,.36,1);
}
.sbdn-header::before {
  content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none;
  background: linear-gradient(180deg, rgba(255,255,255,.14) 0%, rgba(255,255,255,0) 48%);
  opacity: .9; transition: opacity .35s ease;
}
.sbdn-header.is-scrolled {
  padding: 7px 9px 7px 13px;
  background: linear-gradient(135deg, rgba(255,253,249,.76), rgba(246,238,226,.64));
  backdrop-filter: blur(24px) saturate(185%);
  -webkit-backdrop-filter: blur(24px) saturate(185%);
  border-color: rgba(184,146,79,.3);
  box-shadow:
    inset 0 1px 0 rgba(255,255,255,.92),
    inset 0 -1px 0 rgba(42,7,13,.04),
    0 16px 38px -18px rgba(42,7,13,.28),
    0 2px 6px -2px rgba(42,7,13,.08);
  color: var(--sb-ink);
}
.sbdn-header.is-scrolled::before { opacity: .45; }
.sbdn-brand-sub { color: var(--sb-gold-soft); transition: color .35s ease; }
.sbdn-header.is-scrolled .sbdn-brand-sub { color: var(--sb-gold); }
.sbdn-nav-pill {
  padding: 4px; border-radius: 999px;
  background: rgba(255,248,238,.08);
  border: 1px solid rgba(255,248,238,.14);
  box-shadow: inset 0 1px 0 rgba(255,248,238,.1);
  transition: background .35s ease, border-color .35s ease;
}
.sbdn-header.is-scrolled .sbdn-nav-pill {
  background: rgba(42,7,13,.045);
  border-color: rgba(42,7,13,.08);
  box-shadow: inset 0 1px 2px rgba(42,7,13,.04);
}
.sbdn-progress { position: fixed; top: 0; left: 0; right: 0; height: 2.5px; z-index: 60; transform-origin: left; transform: scaleX(0); background: linear-gradient(90deg,#7C0D1F,#C21F38,#E7D3A8); }
@supports (animation-timeline: scroll()) { .sbdn-progress { animation: sbdn-scroll linear; animation-timeline: scroll(); } }
@keyframes sbdn-scroll { to { transform: scaleX(1); } }
.sbdn-drawer {
  pointer-events: auto;
  max-width: 1320px; margin: 10px auto 0;
  border-radius: 26px;
  background: linear-gradient(155deg, rgba(58,11,20,.84), rgba(30,5,10,.88));
  backdrop-filter: blur(26px) saturate(175%);
  -webkit-backdrop-filter: blur(26px) saturate(175%);
  border: 1px solid rgba(231,211,168,.24);
  box-shadow: inset 0 1px 0 rgba(255,248,238,.2), 0 28px 56px -22px rgba(18,3,6,.68);
  color: #FBF7F0;
  max-height: calc(100vh - 96px); overflow-y: auto; animation: sbdn-rise .24s cubic-bezier(.22,1,.36,1) both;
}
.sbdn-drawer.is-scrolled {
  background: linear-gradient(155deg, rgba(255,253,249,.9), rgba(246,238,226,.86));
  border-color: rgba(184,146,79,.28);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.92), 0 28px 56px -22px rgba(42,7,13,.3);
  color: var(--sb-ink);
}
.sbdn-navlink {
  position: relative; display: inline-flex; align-items: center;
  padding: 7px 15px; border-radius: 999px;
  color: rgba(251,247,240,.86); font-weight: 500; white-space: nowrap;
  transition: color .2s ease, background-color .2s ease, box-shadow .2s ease;
}
.sbdn-navlink:hover { color: #FFFDF9; background: rgba(255,248,238,.12); }
.sbdn-navlink.is-active {
  color: #2A070D; background: rgba(251,247,240,.94); font-weight: 600;
  box-shadow: 0 4px 12px -4px rgba(18,3,6,.35);
}
.sbdn-header.is-scrolled .sbdn-navlink { color: rgba(31,26,25,.78); }
.sbdn-header.is-scrolled .sbdn-navlink:hover { color: var(--sb-crimson-2); background: rgba(163,18,42,.08); }
.sbdn-header.is-scrolled .sbdn-navlink.is-active {
  color: #FFF8EE;
  background: linear-gradient(135deg, #B8172F, #7C0D1F);
  box-shadow: 0 6px 14px -6px rgba(124,13,31,.6);
}
.sbdn-signin {
  display: inline-flex; align-items: center; min-height: 40px; padding: 0 15px; border-radius: 999px;
  color: #FBF7F0; font-size: 13.5px; font-weight: 600; white-space: nowrap;
  border: 1px solid rgba(255,248,238,.22); background: rgba(255,248,238,.08);
  transition: background .2s ease, border-color .2s ease, color .2s ease, transform .2s ease;
}
.sbdn-signin:hover { background: rgba(255,248,238,.18); border-color: rgba(231,211,168,.45); transform: translateY(-1px); }
.sbdn-header.is-scrolled .sbdn-signin { color: var(--sb-ink); border-color: rgba(42,7,13,.14); background: rgba(255,253,249,.65); }
.sbdn-header.is-scrolled .sbdn-signin:hover { border-color: var(--sb-gold); color: var(--sb-crimson-2); background: rgba(255,253,249,.95); }
.sbdn-header-cta {
  min-height: 40px; font-size: 13.5px; white-space: nowrap;
  box-shadow: inset 0 1px 0 rgba(255,248,238,.3), 0 10px 22px -10px rgba(124,13,31,.82);
}
.sbdn-menu-btn {
  width: 40px; height: 40px; min-height: 40px; border-radius: 999px;
  border: 1px solid rgba(255,248,238,.22); background: rgba(255,248,238,.1);
  color: #FBF7F0; display: inline-flex; align-items: center; justify-content: center;
  cursor: pointer; transition: background .2s ease, border-color .2s ease, color .2s ease;
}
.sbdn-menu-btn:hover { background: rgba(255,248,238,.2); }
.sbdn-header.is-scrolled .sbdn-menu-btn { border-color: rgba(42,7,13,.14); background: rgba(255,253,249,.7); color: var(--sb-ink); }
.sbdn-header.is-scrolled .sbdn-menu-btn:hover { border-color: var(--sb-gold); background: rgba(255,253,249,.95); }
.sbdn-select {
  min-height: 40px; padding: 6px 30px 6px 32px; border-radius: 999px;
  border: 1px solid rgba(255,248,238,.22);
  background: rgba(255,248,238,.1);
  color: #FBF7F0; font-size: 13px; font-weight: 500; cursor: pointer;
  appearance: none; -webkit-appearance: none;
  transition: background .2s ease, border-color .2s ease, color .2s ease;
}
.sbdn-select:hover { background: rgba(255,248,238,.18); border-color: rgba(231,211,168,.42); }
.sbdn-select option { color: #1F1A19; background: #FFFDF9; }
.sbdn-header.is-scrolled .sbdn-select {
  border-color: rgba(42,7,13,.14); background: rgba(255,253,249,.72); color: var(--sb-ink);
}
.sbdn-header.is-scrolled .sbdn-select:hover { border-color: var(--sb-gold); background: rgba(255,253,249,.95); }
.sbdn-drawer .sbdn-select { border-color: rgba(255,248,238,.24); background: rgba(255,248,238,.1); color: #FBF7F0; }
.sbdn-drawer.is-scrolled .sbdn-select { border-color: rgba(42,7,13,.14); background: rgba(255,253,249,.8); color: var(--sb-ink); }
.sbdn-lang-wrap { position: relative; display: inline-flex; align-items: center; }
.sbdn-lang-icon { position: absolute; left: 11px; pointer-events: none; opacity: .82; }
.sbdn-lang-caret { position: absolute; right: 11px; pointer-events: none; opacity: .75; }
@media (max-width: 639px) {
  .sbdn-header { padding: 7px 8px 7px 11px; }
  .sbdn-header-shell { padding: 8px 10px 0; }
}
.sbdn-dark { background: radial-gradient(90% 120% at 85% 10%, #A3122A 0%, #5C0A17 48%, #2A070D 100%); color: #FBF7F0; }
.sbdn-hero { position: relative; isolation: isolate; overflow: hidden; background: #2A070D; color: #FBF7F0; }
.sbdn-hero-bg { position: absolute; inset: -2%; z-index: 0; pointer-events: none; }
.sbdn-hero-bg img {
  width: 100%; height: 100%; object-fit: cover; object-position: 68% 40%;
  filter: saturate(1.06) contrast(1.03) brightness(.96);
  transform: scale(1.04);
  animation: sbdn-hero-zoom 22s ease-in-out infinite alternate;
}
.sbdn-hero-scrim {
  position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background:
    linear-gradient(96deg, rgba(36,6,11,.94) 0%, rgba(48,8,15,.82) 38%, rgba(82,10,22,.42) 64%, rgba(34,6,11,.56) 100%),
    linear-gradient(180deg, rgba(32,5,10,.62) 0%, rgba(32,5,10,.08) 26%, rgba(32,5,10,.1) 66%, rgba(42,7,13,.88) 100%),
    radial-gradient(58% 68% at 72% 42%, rgba(184,146,79,.16), transparent 68%);
}
.sbdn-hero-grain {
  position: absolute; inset: 0; z-index: 2; pointer-events: none; opacity: .16;
  background: radial-gradient(circle at 18% 24%, rgba(194,31,56,.26), transparent 46%),
              radial-gradient(circle at 86% 78%, rgba(231,211,168,.18), transparent 42%);
  mix-blend-mode: screen;
}
@keyframes sbdn-hero-zoom {
  from { transform: scale(1.02) translate3d(0, 0, 0); }
  to { transform: scale(1.09) translate3d(-1.2%, -0.6%, 0); }
}
@media (max-width: 1023px) {
  .sbdn-hero-bg img { object-position: 70% 34%; }
  .sbdn-hero-scrim {
    background:
      linear-gradient(180deg, rgba(34,6,11,.84) 0%, rgba(48,8,15,.68) 46%, rgba(42,7,13,.88) 100%),
      radial-gradient(70% 55% at 65% 30%, rgba(184,146,79,.14), transparent 70%);
  }
}
@media (prefers-reduced-motion: reduce) {
  .sbdn-hero-bg img { animation: none !important; transform: none; }
}
.sbdn-h1 { font-family: var(--sb-serif); font-size: clamp(2.35rem,5vw,4.4rem); line-height: 1.07; font-weight: 500; letter-spacing: -.025em; }
.sbdn-h2 { font-family: var(--sb-serif); font-size: clamp(1.9rem,3.4vw,3rem); line-height: 1.14; font-weight: 500; letter-spacing: -.018em; }
.sbdn-h3 { font-family: var(--sb-serif); font-size: clamp(1.25rem,1.8vw,1.55rem); line-height: 1.28; font-weight: 600; }
.sbdn-eyebrow { display: flex; align-items: center; gap: 10px; font-size: 12px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: var(--sb-gold); }
.sbdn-prose { color: var(--sb-muted); font-size: 17px; line-height: 1.7; max-width: 62ch; }
.sbdn-dark .sbdn-prose { color: rgba(251,247,240,.8); }
.sbdn-dark .sbdn-eyebrow { color: var(--sb-gold-soft); }
.sbdn-arch { border-radius: 999px 999px 28px 28px; overflow: hidden; border: 1px solid rgba(231,211,168,.55); padding: 10px; }
.sbdn-arch img { border-radius: 999px 999px 20px 20px; }
.sbdn-float { background: rgba(255,253,249,.95); color: var(--sb-ink); border-radius: 20px; box-shadow: var(--sb-shadow-lg); animation: sbdn-bob 6s ease-in-out infinite; }
@keyframes sbdn-bob { 50% { transform: translateY(-8px); } }
.sbdn-in { animation: sbdn-rise .8s ease both; }
.sbdn-drop { flex-shrink: 0; border-radius: 50% 0 50% 50%; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg,#C21F38,#6E0A1A); color: #FFF8EE; box-shadow: 0 8px 18px -10px rgba(124,13,31,.8); }
.sbdn-drop > span { transform: rotate(45deg); font-family: var(--sb-serif); font-weight: 700; }
.sbdn-float .sbdn-drop { width: 46px; height: 46px; }
.sbdn-panel { background: var(--sb-paper); border: 1px solid var(--sb-line); border-radius: 24px; box-shadow: var(--sb-shadow); }
.sbdn-row { background: var(--sb-paper); border: 1px solid var(--sb-line); border-radius: 16px; transition: border-color .2s ease, transform .2s ease; }
.sbdn-row:hover { border-color: var(--sb-gold); transform: translateX(4px); }
.sbdn-photo { border-radius: 28px; overflow: hidden; box-shadow: var(--sb-shadow-lg); }
.sbdn-photo img { display: block; transition: transform 1s ease; }
.sbdn-photo:hover img { transform: scale(1.04); }
.sbdn-year { font-size: clamp(5rem,11vw,9rem); line-height: 1; font-weight: 500; margin: 12px 0; background: linear-gradient(160deg,#C21F38,#5C0A17); -webkit-background-clip: text; background-clip: text; color: transparent; }
.sbdn-track { height: 10px; border-radius: 99px; background: #EADFCE; overflow: hidden; }
.sbdn-track-fill { height: 100%; width: 100%; transform-origin: left; transform: scaleX(0); background: linear-gradient(90deg,#7C0D1F,#C21F38,#B8924F); transition: transform 2s ease .3s; }
.sbdn-fade-up.is-visible .sbdn-track-fill { transform: scaleX(1); }
.sbdn-tier { border: 1px solid rgba(231,211,168,.25); border-radius: 18px; background: rgba(251,247,240,.06); }
.sbdn-lift { transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; }
.sbdn-lift:hover { transform: translateY(-4px); box-shadow: var(--sb-shadow-lg); border-color: var(--sb-gold-soft); }
.sbdn-fade-up { opacity: 0; transform: translateY(22px); transition: opacity .7s ease, transform .7s ease; }
.sbdn-fade-up.is-visible { opacity: 1; transform: none; }
.sbdn-fade-up.sbdn-lift.is-visible:hover { transform: translateY(-4px); }
@media (prefers-reduced-motion: reduce) {
  html { scroll-behavior: auto; }
  .sbdn-fade-up { opacity: 1; transform: none; transition: none; }
  .sbdn-track-fill { transform: scaleX(1); transition: none; }
}
`;

function PulseLine({ className = '', color = '#E7D3A8' }) {
  return (
    <svg className={`sbdn-pulse ${className}`} viewBox="0 0 400 40" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path pathLength="100" d="M0 22H120l10-6 8 6h18l8-18 12 34 10-22 8 6h40l10-8 10 8H400" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CountUp({ value }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const target = Number(value) || 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setShown(target);
      return;
    }
    let frame;
    let start;
    const step = (now) => {
      start = start ?? now;
      const p = Math.min(1, (now - start) / 1400);
      setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <span>{shown}</span>;
}

export default function Home() {
  const [stats, setStats] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const { lang, changeLanguage, t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user') || '{}');

    if (token && user.role) {
      if (user.role === 'hospital') navigate('/hospital-dashboard');
      else if (user.role === 'donor') navigate('/donor-dashboard');
      else if (user.role === 'admin') navigate('/admin-dashboard');
    }

    fetchPublicStats();
  }, [navigate]);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.getElementById('about');
      if (hero) {
        setIsScrolled(hero.getBoundingClientRect().bottom <= 84);
      } else {
        setIsScrolled(window.scrollY > 420);
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    const sectionIds = ['importance', 'history', 'donor-welfare', 'how-it-works'];
    const sections = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
    if (!sections.length) return;

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(`#${visible[0].target.id}`);
        } else if (window.scrollY < 260) {
          setActiveSection('');
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    sections.forEach((sec) => sectionObserver.observe(sec));
    return () => sectionObserver.disconnect();
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const targets = document.querySelectorAll('.sbdn-fade-up');
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  const fetchPublicStats = async () => {
    try {
      const res = await API.get('/public/stats');
      setStats(res.data);
    } catch (err) {
      setStats(null);
    }
  };

  const handleLanguageChange = (e) => {
    changeLanguage(e.target.value);
  };

  const navLinks = [
    ['#importance', tr('navWhyDonate', 'Why donate')],
    ['#history', tr('navLegacy', 'Ethiopian legacy')],
    ['#donor-welfare', tr('navWelfare', 'Donor welfare')],
    ['#how-it-works', tr('navOperations', 'Operations')],
  ];

  const languageSelect = (
    <span className="sbdn-lang-wrap">
      <svg className="sbdn-lang-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <path d="M2 12h20" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
      <select aria-label="Select language" value={lang} onChange={handleLanguageChange} className="sbdn-select sbdn-focus">
        <option value="en">English</option>
        <option value="am">አማርኛ</option>
        <option value="om">Afaan Oromoo</option>
      </select>
      <svg className="sbdn-lang-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  );

  return (
    <div className="sbdn-page min-h-screen flex flex-col justify-between">
      <style>{SBDN_CSS}</style>

      <div className="sbdn-progress" aria-hidden="true" />

      <div className={`sbdn-header-shell${isScrolled ? ' is-scrolled' : ''}`}>
        <header className={`sbdn-header relative${isScrolled ? ' is-scrolled' : ''}`}>
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <Link to="/" className="sbdn-focus rounded-full flex items-center gap-2.5 sm:gap-3 min-w-0 pr-1">
              <span className="sbdn-drop w-9 h-9 sm:w-10 sm:h-10"><span aria-hidden="true">+</span></span>
              <span className="min-w-0">
                <span className="sbdn-serif block font-semibold text-base sm:text-lg leading-tight truncate">
                  <span className="sm:hidden">{tr('sbdnShort', 'SBDN')}</span>
                  <span className="hidden sm:inline">{t('sbdnEnterprise')}</span>
                </span>
                <span className="sbdn-brand-sub hidden sm:block text-[10px] tracking-[.17em] uppercase truncate">
                  {tr('navSubtitle', 'Ethiopian National Health Grid')}
                </span>
              </span>
            </Link>

            <nav aria-label="Main Navigation" className="sbdn-nav-pill hidden xl:flex items-center gap-1 text-[13.5px]">
              {navLinks.map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  aria-current={activeSection === href ? 'true' : undefined}
                  className={`sbdn-navlink sbdn-focus${activeSection === href ? ' is-active' : ''}`}
                >
                  {label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <div className="hidden md:block">{languageSelect}</div>
              <Link to="/login" className="sbdn-signin sbdn-focus hidden md:inline-flex">{t('signIn')}</Link>
              <Link to="/register" className="sbdn-btn sbdn-btn-primary sbdn-header-cta inline-flex px-4 sm:px-5">
                <span className="sm:hidden">{tr('registerShort', 'Register')}</span>
                <span className="hidden sm:inline">{tr('becomeDonor', 'Become a donor')}</span>
                <span aria-hidden="true" className="hidden sm:inline text-xs opacity-90">→</span>
              </Link>
              <button
                type="button"
                aria-label={mobileMenuOpen ? t('close') : 'Open menu'}
                aria-expanded={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                className="sbdn-menu-btn sbdn-focus xl:hidden"
              >
                {mobileMenuOpen ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M18 6 6 18M6 6l12 12" />
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <path d="M4 7h16M4 12h16M4 17h11" />
                  </svg>
                )}
              </button>
            </div>
          </div>
        </header>

        {mobileMenuOpen && (
          <div className={`sbdn-drawer xl:hidden px-5 py-4${isScrolled ? ' is-scrolled' : ''}`}>
            <nav aria-label="Mobile Navigation" className="flex flex-col">
              {navLinks.map(([href, label]) => (
                <a
                  key={href}
                  href={href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="sbdn-serif text-lg py-3 flex items-center justify-between transition-opacity hover:opacity-80"
                  style={{ borderBottom: isScrolled ? '1px solid rgba(42,7,13,.1)' : '1px solid rgba(255,248,238,.12)' }}
                >
                  <span>{label}</span>
                  <span aria-hidden="true" className="text-sm opacity-60">→</span>
                </a>
              ))}
            </nav>
            <div className="pt-4 flex flex-wrap items-center justify-between gap-3">
              {languageSelect}
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="font-semibold text-sm px-4 py-2 rounded-full transition-opacity hover:opacity-85"
                style={{
                  color: isScrolled ? 'var(--sb-crimson)' : '#FFF8EE',
                  background: isScrolled ? 'rgba(163,18,42,.08)' : 'rgba(255,248,238,.12)',
                }}
              >
                {t('signIn')} →
              </Link>
            </div>
          </div>
        )}
      </div>

      <main>
        {/* HERO */}
        <section id="about" className="sbdn-hero sbdn-pad" style={{ paddingTop: 'clamp(112px,11.5vw,144px)', minHeight: 'min(92vh, 860px)', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          <div className="sbdn-hero-bg" aria-hidden="true">
            <img src="/hero-bg.jpg" alt="" loading="eager" decoding="async" fetchPriority="high" />
          </div>
          <div className="sbdn-hero-scrim" aria-hidden="true" />
          <div className="sbdn-hero-grain" aria-hidden="true" />

          <div className="sbdn-wrap relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 sbdn-in">
              <p className="sbdn-eyebrow" style={{ color: 'var(--sb-gold-soft)' }}><span className="sbdn-live" />{tr('heroEyebrow', 'National blood and emergency coordination grid')}</p>
              <h1 className="sbdn-h1" style={{ textShadow: '0 8px 32px rgba(18,3,6,.45)' }}>{tr('heroTitle', 'When a hospital runs short, a verified donor nearby is already on standby.')}</h1>
              <p className="sbdn-prose" style={{ color: 'rgba(251,247,240,.88)', textShadow: '0 2px 16px rgba(18,3,6,.45)' }}>
                {tr('heroDesc', "The Smart Blood Donation Network (SBDN) connects regional hospitals with verified standby donors across Ethiopia. Requests reach the right people in moments, so surgery, trauma care and maternal emergencies don't wait on a phone tree.")}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <Link to="/register" className="sbdn-btn sbdn-btn-ivory inline-flex px-8" style={{ minHeight: 56, fontSize: 16, boxShadow: '0 16px 34px -16px rgba(0,0,0,.6)' }}>
                  {tr('registerAsDonorShort', 'Register as donor')} <span aria-hidden="true">→</span>
                </Link>
                <Link to="/login" className="sbdn-btn sbdn-btn-outline-light inline-flex px-8" style={{ minHeight: 56, fontSize: 16, backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', background: 'rgba(255,248,238,.08)' }}>
                  {tr('hospitalPortalAccess', 'Hospital portal access')}
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 relative sbdn-in min-w-0">
              <LifelineStory />
            </div>
          </div>
          <PulseLine className="relative z-10 w-full h-16 mt-10 -mb-8 opacity-65" />
        </section>

        {/* STATS */}
        <section aria-label="Live Metrics" className="sbdn-wrap" style={{ marginTop: -28, position: 'relative' }}>
          <div className="sbdn-panel grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E6DCCB]">
            {[
              [tr('statDonorsLabel', 'Active standby donors'), stats?.totalDonors, tr('statDonorsSub', 'Verified and ready to respond')],
              [tr('statHospitalsLabel', 'Partner hospitals'), stats?.totalHospitals, tr('statHospitalsSub', 'Inter-hospital blood exchange')],
              [tr('statEmergenciesLabel', 'Emergencies handled'), stats?.totalRequests, tr('statEmergenciesSub', 'Lives saved and stock replenished')],
            ].map(([label, value, sub]) => (
              <div key={label} className="p-6 md:p-8 text-center">
                <p className="text-[11px] font-bold uppercase tracking-[.14em]" style={{ color: 'var(--sb-muted)' }}>{label}</p>
                <p className="sbdn-serif font-semibold my-2 leading-none" style={{ fontSize: 'clamp(2.75rem,5vw,4rem)', color: 'var(--sb-crimson)' }}>
                  {value == null ? '—' : <><CountUp value={value} />+</>}
                </p>
                <p className="text-sm" style={{ color: 'var(--sb-muted)' }}>{sub}</p>
              </div>
            ))}
          </div>
        </section>

        {/* WHY */}
        <section id="importance" className="sbdn-pad">
          <div className="sbdn-wrap grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
            <div className="lg:order-2 space-y-5 sbdn-fade-up">
              <p className="sbdn-eyebrow">{tr('importanceEyebrow', 'National health priority')}</p>
              <h2 className="sbdn-h2">{tr('importanceTitle', 'Why blood donation matters in Ethiopia')}</h2>
              <p className="sbdn-prose">{tr('importanceP1', 'Blood is an irreplaceable medical lifeline. Across Addis Ababa and regional healthcare centers, constant blood supplies are urgently needed to treat surgical trauma, postpartum hemorrhage, childhood anemia, and chronic hematological disorders.')}</p>
              <p className="sbdn-prose">{tr('importanceP2', 'Because whole blood has a limited shelf life (typically 35 to 42 days), maintaining a steady, uninterrupted reserve requires continuous voluntary mobilization rather than relying solely on emergency replacement during crises.')}</p>
              <ul className="space-y-3 pt-2">
                {[
                  ['🚑', tr('importanceBullet1', 'Immediate availability for emergency trauma and major surgery units.')],
                  ['🤱', tr('importanceBullet2', 'Lower maternal mortality risk when childbirth complications arise.')],
                  ['🧬', tr('importanceBullet3', 'Platelets and plasma components for cancer and oncology patients.')],
                ].map(([icon, text]) => (
                  <li key={icon} className="sbdn-row flex items-center gap-4 p-4">
                    <span className="text-2xl" aria-hidden="true">{icon}</span>
                    <span className="text-[15px] font-medium">{text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <figure className="lg:order-1 space-y-4 sbdn-fade-up">
              <div className="sbdn-photo">
                <img src="https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=1000" alt="Medical staff and community blood donors during a voluntary drive" className="w-full h-[320px] sm:h-[560px] object-cover" />
              </div>
              <figcaption className="text-sm">
                <strong>{tr('importanceCaptionTitle', 'Voluntary solidarity.')}</strong>{' '}
                <span style={{ color: 'var(--sb-muted)' }}>{tr('importanceCaptionBody', 'Community blood drives are the cornerstone of a safe national health system.')}</span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* LEGACY */}
        <section id="history" className="sbdn-pad" style={{ background: 'var(--sb-cream)' }}>
          <div className="sbdn-wrap space-y-12">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sbdn-fade-up">
              <div className="lg:col-span-5">
                <p className="sbdn-eyebrow">{tr('historyEyebrow', 'Ethiopian humanitarian legacy')}</p>
                <p className="sbdn-serif sbdn-year">1969</p>
                <h2 className="sbdn-h2">{tr('historyTitle', 'Building on decades of blood banking history')}</h2>
              </div>
              <div className="lg:col-span-7 space-y-5 lg:pt-10">
                <p className="sbdn-prose">{tr('historyP1', 'Blood banking in Ethiopia traces its roots to 1969, when services were first established under the Ethiopian Red Cross Society (ERCS), and humanitarian organizations and government health bureaus have since worked side by side to widen collection and awareness.')}</p>
                <p className="sbdn-prose">{tr('historyP2', 'SBDN builds on that heritage with real-time web sockets, automated inventory synchronization and direct donor dispatch.')}</p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                ['🏛️', tr('legacy1Title', 'Institutional growth'), tr('legacy1Desc', 'Expanding from centralized clinics to nationwide regional networks.')],
                ['⚡', tr('legacy2Title', 'Digital modernization'), tr('legacy2Desc', 'Replacing manual phone trees with instant WebSocket emergency pings.')],
                ['🔬', tr('legacy3Title', 'Laboratory screening'), tr('legacy3Desc', 'Every unit goes through strict serological testing before it is used for transfusion.')],
              ].map(([icon, title, desc]) => (
                <div key={icon} className="sbdn-panel sbdn-lift sbdn-fade-up p-6">
                  <span className="text-3xl" aria-hidden="true">{icon}</span>
                  <h3 className="sbdn-h3 mt-4">{title}</h3>
                  <p className="text-[15px] mt-2" style={{ color: 'var(--sb-muted)' }}>{desc}</p>
                </div>
              ))}
            </div>
            <div className="sbdn-photo sbdn-fade-up">
              <img src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1600" alt="Clean medical laboratory with technician and blood screening analyzers" className="w-full h-[260px] sm:h-[420px] object-cover" />
            </div>
          </div>
        </section>

        {/* WELFARE */}
        <section id="donor-welfare" className="sbdn-pad">
          <div className="sbdn-wrap grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-start">
            <div className="space-y-6 sbdn-fade-up">
              <p className="sbdn-eyebrow">{tr('welfareEyebrow', 'Donor welfare & safety protocols')}</p>
              <h2 className="sbdn-h2">{tr('welfareTitle', 'Protecting donors with a scientific cooldown')}</h2>
              <p className="sbdn-prose">
                {tr('welfareP1Lead', 'Donor health and recovery come first. Donating whole blood is safe, and SBDN enforces a strict')}{' '}
                <strong style={{ color: 'var(--sb-ink)' }}>{tr('welfare56Days', '56-day recovery cooldown')}</strong>{' '}
                {tr('welfareP1End', 'automatically after each successful donation.')}
              </p>
              <div className="sbdn-panel p-5 space-y-3">
                <div className="flex justify-between gap-3 text-sm font-semibold">
                  <span>{tr('day0Donation', 'Day 0 · Donation')}</span>
                  <span className="text-right" style={{ color: 'var(--sb-crimson)' }}>{tr('day56Eligible', 'Day 56 · Eligible again')}</span>
                </div>
                <div className="sbdn-track" aria-hidden="true"><div className="sbdn-track-fill" /></div>
                <p className="text-sm" style={{ color: 'var(--sb-muted)' }}>{tr('welfareP2', 'Your body replenishes red blood cells and iron during this window. SBDN tracks it for you with a personal countdown, and your standby status reopens on its own.')}</p>
              </div>
              <div className="sbdn-photo">
                <img src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=1000" alt="Nurse with a stethoscope checking donor vitals" className="w-full h-[260px] sm:h-[340px] object-cover" />
              </div>
            </div>

            <div className="sbdn-dark rounded-[28px] p-6 sm:p-10 space-y-5 sbdn-fade-up lg:sticky lg:top-28">
              <h3 className="sbdn-h3">{tr('recognitionTitle', 'Recognition that follows your commitment')}</h3>
              <p className="sbdn-prose">{tr('recognitionDesc', 'A milestone program rewards civic dedication with points, tier badges and community recognition. Each donation earns +50 reward points and moves you up the regional impact leaderboards.')}</p>
              {[
                ['linear-gradient(135deg,#EBC3A0,#A86B42)', tr('tier1Title', 'Active Hero'), tr('tier1Sub', '+50 pts per donation')],
                ['linear-gradient(135deg,#F3DFA8,#B8924F)', tr('tier2Title', 'Gold Contributor'), tr('tier2Sub', 'Emergency fulfillment')],
                ['linear-gradient(135deg,#FFFFFF,#B9BCC8)', tr('tier3Title', 'Elite Lifesaver'), tr('tier3Sub', 'National impact tier')],
              ].map(([bg, title, sub]) => (
                <div key={title} className="sbdn-tier flex items-center gap-4 p-4">
                  <span className="w-11 h-11 rounded-full shrink-0 flex items-center justify-center" style={{ background: bg, color: '#2A070D' }} aria-hidden="true">★</span>
                  <div className="min-w-0">
                    <p className="sbdn-serif text-lg font-semibold">{title}</p>
                    <p className="text-sm" style={{ color: 'rgba(251,247,240,.72)' }}>{sub}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* OPERATIONS */}
        <section id="how-it-works" className="sbdn-pad" style={{ background: 'var(--sb-cream)' }}>
          <div className="sbdn-wrap space-y-12">
            <div className="text-center max-w-2xl mx-auto space-y-4 sbdn-fade-up">
              <p className="sbdn-eyebrow justify-center">{tr('navOperations', 'Operations')}</p>
              <h2 className="sbdn-h2">{tr('opsTitle', 'How the SBDN network works')}</h2>
              <p className="sbdn-prose mx-auto">{tr('opsDesc', 'A three-step digital bridge between hospitals and donors, running in real time.')}</p>
              <PulseLine className="w-full h-10" color="#A3122A" />
            </div>
            <ol className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                [tr('step1Title', 'Donors register'), tr('step1Desc', 'Sign up with your blood group, contact details and location coordinates. Switch your standby availability on or off whenever your situation changes.')],
                [tr('step2Title', 'Hospitals broadcast'), tr('step2Desc', 'During a critical shortage, a hospital issues a verified emergency request stating the blood group, the units needed and the urgency level.')],
                [tr('step3Title', 'Donors respond'), tr('step3Desc', 'Compatible donors nearby are notified instantly. They commit to donate, schedule a drop-off time, and help save a life.')],
              ].map(([title, desc], i) => (
                <li key={title} className="sbdn-panel sbdn-lift sbdn-fade-up p-6 sm:p-8">
                  <span className="sbdn-drop w-12 h-12"><span>{i + 1}</span></span>
                  <h3 className="sbdn-h3 mt-5">{title}</h3>
                  <p className="text-[15px] mt-2" style={{ color: 'var(--sb-muted)' }}>{desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CTA */}
        <section className="sbdn-dark sbdn-pad">
          <div className="sbdn-wrap text-center space-y-6 sbdn-fade-up">
            <h2 className="sbdn-h2 max-w-3xl mx-auto" style={{ color: '#FBF7F0' }}>{tr('ctaTitle', 'Your community needs you. Register today.')}</h2>
            <p className="sbdn-prose mx-auto">{tr('ctaDesc', "Join Ethiopia's national digital health network. Whether you want to donate blood or your hospital needs dependable inventory coordination, SBDN is here for you.")}</p>
            <div className="flex flex-col sm:flex-row justify-center gap-3">
              <Link to="/register" className="sbdn-btn sbdn-btn-ivory inline-flex px-8" style={{ minHeight: 56 }}>
                {tr('registerAsDonorShort', 'Register as donor')} <span aria-hidden="true">→</span>
              </Link>
              <Link to="/login" className="sbdn-btn sbdn-btn-outline-light inline-flex px-8" style={{ minHeight: 56 }}>
                {tr('staffSignIn', 'Staff sign in')} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer style={{ background: 'var(--sb-wine)', color: '#FBF7F0', borderTop: '1px solid rgba(231,211,168,.25)' }}>
        <div className="sbdn-wrap py-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <span className="sbdn-serif">{tr('footerBrand', 'Smart Blood Donation Network (SBDN) Enterprise Infrastructure')}</span>
          <p className="text-sm" style={{ color: 'rgba(251,247,240,.65)' }}>{tr('footerCopyright', '© 2026 SBDN Ethiopia. All rights reserved. Secure health communications enabled.')}</p>
        </div>
      </footer>
    </div>
  );
}