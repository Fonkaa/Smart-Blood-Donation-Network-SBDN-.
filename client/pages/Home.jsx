import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';

export default function Home() {
  const [stats, setStats] = useState({ totalDonors: 120, totalHospitals: 15, totalRequests: 45 });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
      const res = await API.get('/admin/stats');
      setStats(res.data);
    } catch (err) {
      setStats({ totalDonors: 120, totalHospitals: 15, totalRequests: 45 });
    }
  };

  const handleLanguageChange = (e) => {
    changeLanguage(e.target.value);
  };

  return (
    <div className="sbdn-page min-h-screen flex flex-col justify-between">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');

        :root {
          --sbdn-bg: #F5EEE2;
          --sbdn-bg-alt: #EDE5D5;
          --sbdn-primary: #1F5C4D;
          --sbdn-primary-hover: #17463A;
          --sbdn-text: #1E2421;
          --sbdn-muted: #55605B;
          --sbdn-border: #DDD5C5;
          --sbdn-track: #B9C7BC;
          --sbdn-radius-btn: 12px;
          --sbdn-radius-card: 18px;
          --sbdn-radius-tile: 14px;
          --sbdn-font-serif: 'Fraunces', Georgia, serif;
          --sbdn-font-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          --sbdn-gutter: clamp(20px, 10vw, 152px);
          --sbdn-max-w: 1520px;
        }

        html {
          scroll-behavior: smooth;
        }

        body {
          top: 0px !important;
        }

        .sbdn-page {
          background-color: var(--sbdn-bg);
          color: var(--sbdn-text);
          font-family: var(--sbdn-font-sans);
          font-size: 18px;
          line-height: 1.6;
          width: 100%;
          max-width: 100%;
          overflow-x: clip;
        }

        .sbdn-serif {
          font-family: var(--sbdn-font-serif);
        }

        .sbdn-wrap {
          max-width: var(--sbdn-max-w);
          margin-left: auto;
          margin-right: auto;
          padding-left: var(--sbdn-gutter);
          padding-right: var(--sbdn-gutter);
          width: 100%;
        }

        .sbdn-section-pad {
          padding-top: 64px;
          padding-bottom: 64px;
        }

        @media (min-width: 1024px) {
          .sbdn-section-pad {
            padding-top: 104px;
            padding-bottom: 104px;
          }
        }

        .sbdn-h1 {
          font-family: var(--sbdn-font-serif);
          font-size: clamp(2.2rem, 4.4vw, 4.25rem);
          line-height: 1.1;
          font-weight: 600;
          letter-spacing: -0.02em;
          color: var(--sbdn-text);
        }

        .sbdn-h2 {
          font-family: var(--sbdn-font-serif);
          font-size: clamp(1.85rem, 3.2vw, 3rem);
          line-height: 1.16;
          font-weight: 600;
          letter-spacing: -0.015em;
          color: var(--sbdn-text);
        }

        .sbdn-h3 {
          font-family: var(--sbdn-font-serif);
          font-size: clamp(1.25rem, 1.8vw, 1.55rem);
          line-height: 1.28;
          font-weight: 600;
          color: var(--sbdn-text);
        }

        .sbdn-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-family: var(--sbdn-font-sans);
          font-size: 16px;
          font-weight: 500;
          color: var(--sbdn-primary);
        }

        .sbdn-prose {
          color: var(--sbdn-muted);
          font-size: 18px;
          line-height: 1.6;
          max-width: 65ch;
        }

        .sbdn-btn-green {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          height: 56px;
          padding: 0 28px;
          background-color: var(--sbdn-primary);
          color: var(--sbdn-bg);
          border: 1px solid var(--sbdn-primary);
          border-radius: var(--sbdn-radius-btn);
          font-weight: 600;
          font-size: 16px;
          transition: background-color 150ms ease, border-color 150ms ease;
          cursor: pointer;
          white-space: nowrap;
        }

        .sbdn-btn-green:hover {
          background-color: var(--sbdn-primary-hover);
          border-color: var(--sbdn-primary-hover);
        }

        .sbdn-btn-cream-outline {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          height: 56px;
          padding: 0 28px;
          background-color: var(--sbdn-bg);
          color: var(--sbdn-text);
          border: 1px solid var(--sbdn-border);
          border-radius: var(--sbdn-radius-btn);
          font-weight: 600;
          font-size: 16px;
          transition: background-color 150ms ease, border-color 150ms ease;
          cursor: pointer;
          white-space: nowrap;
        }

        .sbdn-btn-cream-outline:hover {
          background-color: var(--sbdn-bg-alt);
          border-color: var(--sbdn-primary);
        }

        .sbdn-tile {
          width: 44px;
          height: 44px;
          border-radius: var(--sbdn-radius-tile);
          background-color: var(--sbdn-bg-alt);
          border: 1px solid var(--sbdn-border);
          color: var(--sbdn-primary);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .sbdn-photo {
          border-radius: var(--sbdn-radius-card);
          border: 1px solid var(--sbdn-border);
          object-fit: cover;
          width: 100%;
          display: block;
        }

        .sbdn-focus:focus-visible {
          outline: 2px solid var(--sbdn-primary);
          outline-offset: 3px;
        }

        .sbdn-fade-up {
          opacity: 0;
          transform: translateY(16px);
          transition: opacity 550ms ease, transform 550ms ease;
        }

        .sbdn-fade-up.is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        @media (prefers-reduced-motion: reduce) {
          .sbdn-fade-up {
            opacity: 1;
            transform: none;
            transition: none;
          }
        }
      `}</style>

      {/* 1. STICKY HEADER */}
      <header
        className="sticky top-0 z-50"
        style={{
          backgroundColor: 'rgba(245, 238, 226, 0.96)',
          backdropFilter: 'blur(12px)',
          borderBottom: '1px solid var(--sbdn-border)',
        }}
      >
        <div className="sbdn-wrap py-4 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-3.5 min-w-0">
            <div
              className="flex items-center justify-center shrink-0"
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '14px',
                backgroundColor: 'var(--sbdn-primary)',
                color: '#FFFFFF',
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
            </div>
            <div className="min-w-0">
              <span className="sbdn-serif block font-bold text-xl leading-tight truncate" style={{ color: 'var(--sbdn-text)' }}>
                {t('sbdnEnterprise')}
              </span>
              <span className="block text-xs font-medium tracking-wide truncate" style={{ color: 'var(--sbdn-muted)' }}>
                {tr('navSubtitle', 'Ethiopian National Health Grid')}
              </span>
            </div>
          </Link>

          <nav aria-label="Main Navigation" className="hidden lg:flex items-center gap-8 text-base font-medium">
            <a href="#importance" className="sbdn-focus transition-opacity hover:opacity-75" style={{ color: 'var(--sbdn-text)' }}>
              {tr('navWhyDonate', 'Why donate')}
            </a>
            <a href="#history" className="sbdn-focus transition-opacity hover:opacity-75" style={{ color: 'var(--sbdn-text)' }}>
              {tr('navLegacy', 'Ethiopian legacy')}
            </a>
            <a href="#donor-welfare" className="sbdn-focus transition-opacity hover:opacity-75" style={{ color: 'var(--sbdn-text)' }}>
              {tr('navWelfare', 'Donor welfare')}
            </a>
            <a href="#how-it-works" className="sbdn-focus transition-opacity hover:opacity-75" style={{ color: 'var(--sbdn-text)' }}>
              {tr('navOperations', 'Operations')}
            </a>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Desktop Language Switcher */}
            <div className="relative hidden md:inline-flex items-center">
              <select
                aria-label="Select language"
                value={lang}
                onChange={handleLanguageChange}
                className="sbdn-focus appearance-none cursor-pointer text-sm font-medium pl-4 pr-9 py-2.5 rounded-full"
                style={{
                  backgroundColor: 'var(--sbdn-bg-alt)',
                  color: 'var(--sbdn-text)',
                  border: '1px solid var(--sbdn-border)',
                }}
              >
                <option value="en">English</option>
                <option value="am">አማርኛ</option>
                <option value="om">Afaan Oromoo</option>
              </select>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="pointer-events-none absolute right-3"
                style={{ color: 'var(--sbdn-primary)' }}
                aria-hidden="true"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>

            <Link
              to="/login"
              className="sbdn-focus hidden md:inline-block text-base font-medium px-3 py-2 transition-opacity hover:opacity-75"
              style={{ color: 'var(--sbdn-text)' }}
            >
              {t('signIn')}
            </Link>

            <Link
              to="/register"
              className="sbdn-btn-green sbdn-focus !h-12 sm:!h-14 !px-4 sm:!px-6 !text-sm sm:!text-base"
            >
              {tr('becomeDonor', 'Become a donor')}
            </Link>

            <button
              type="button"
              aria-label={mobileMenuOpen ? t('close') : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="sbdn-focus lg:hidden w-12 h-12 flex items-center justify-center rounded-xl cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--sbdn-bg-alt)',
                border: '1px solid var(--sbdn-border)',
                color: 'var(--sbdn-text)',
              }}
            >
              {mobileMenuOpen ? (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              ) : (
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <line x1="4" x2="20" y1="12" y2="12" />
                  <line x1="4" x2="20" y1="6" y2="6" />
                  <line x1="4" x2="20" y1="18" y2="18" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="lg:hidden px-6 py-6 space-y-5"
            style={{
              backgroundColor: 'var(--sbdn-bg)',
              borderTop: '1px solid var(--sbdn-border)',
            }}
          >
            <nav aria-label="Mobile Navigation" className="flex flex-col space-y-3 text-base font-medium">
              <a href="#importance" onClick={() => setMobileMenuOpen(false)} className="py-1" style={{ color: 'var(--sbdn-text)' }}>
                {tr('navWhyDonate', 'Why donate')}
              </a>
              <a href="#history" onClick={() => setMobileMenuOpen(false)} className="py-1" style={{ color: 'var(--sbdn-text)' }}>
                {tr('navLegacy', 'Ethiopian legacy')}
              </a>
              <a href="#donor-welfare" onClick={() => setMobileMenuOpen(false)} className="py-1" style={{ color: 'var(--sbdn-text)' }}>
                {tr('navWelfare', 'Donor welfare')}
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1" style={{ color: 'var(--sbdn-text)' }}>
                {tr('navOperations', 'Operations')}
              </a>
            </nav>

            <div className="pt-4 flex items-center justify-between gap-4" style={{ borderTop: '1px solid var(--sbdn-border)' }}>
              <div className="relative inline-flex items-center">
                <select
                  aria-label="Select language"
                  value={lang}
                  onChange={handleLanguageChange}
                  className="sbdn-focus appearance-none cursor-pointer text-sm font-medium pl-4 pr-9 py-2.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--sbdn-bg-alt)',
                    color: 'var(--sbdn-text)',
                    border: '1px solid var(--sbdn-border)',
                  }}
                >
                  <option value="en">English</option>
                  <option value="am">አማርኛ</option>
                  <option value="om">Afaan Oromoo</option>
                </select>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="pointer-events-none absolute right-3"
                  style={{ color: 'var(--sbdn-primary)' }}
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>

              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="text-base font-semibold"
                style={{ color: 'var(--sbdn-primary)' }}
              >
                {t('signIn')} →
              </Link>
            </div>
          </div>
        )}
      </header>

      <main>
        {/* 2. HERO SECTION */}
        <section id="about" className="sbdn-section-pad">
          <div className="sbdn-wrap grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-7 space-y-6 sbdn-fade-up">
              <div className="sbdn-eyebrow">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                  <path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27" />
                </svg>
                <span>{tr('heroEyebrow', 'National blood and emergency coordination grid')}</span>
              </div>

              <h1 className="sbdn-h1">
                {tr('heroTitle', 'When a hospital runs short, a verified donor nearby is already on standby.')}
              </h1>

              <p className="sbdn-prose">
                {tr(
                  'heroDesc',
                  "The Smart Blood Donation Network (SBDN) connects regional hospitals with verified standby donors across Ethiopia. Requests reach the right people in moments, so surgery, trauma care and maternal emergencies don't wait on a phone tree."
                )}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                <Link to="/register" className="sbdn-btn-green sbdn-focus">
                  <span>{tr('registerAsDonorShort', 'Register as donor')}</span>
                  <span aria-hidden="true">→</span>
                </Link>
                <Link to="/login" className="sbdn-btn-cream-outline sbdn-focus">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--sbdn-primary)' }} aria-hidden="true">
                    <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
                    <path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
                  </svg>
                  <span>{tr('hospitalPortalAccess', 'Hospital portal access')}</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 relative pb-8 sbdn-fade-up">
              <img
                src="https://images.unsplash.com/photo-1615461066841-6116e61058f4?auto=format&fit=crop&q=80&w=1000"
                alt="Gloved medical professional preparing blood donation vials and donor arm care"
                className="sbdn-photo h-[400px] sm:h-[520px]"
              />

              <div
                className="relative sm:absolute sm:bottom-0 sm:left-6 sm:right-6 -mt-8 mx-4 sm:mx-0 p-5 flex items-center justify-between gap-4"
                style={{
                  backgroundColor: 'var(--sbdn-bg)',
                  border: '1px solid var(--sbdn-border)',
                  borderRadius: '18px',
                  boxShadow: '0 14px 30px -12px rgba(30, 36, 33, 0.14)',
                }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="sbdn-tile">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider truncate" style={{ color: 'var(--sbdn-muted)' }}>
                      {tr('exampleEmergencyRequest', 'Example emergency request')}
                    </p>
                    <p className="sbdn-serif text-lg font-semibold truncate" style={{ color: 'var(--sbdn-text)' }}>
                      {tr('bloodGroupONegative', 'Blood group O-negative')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. STATS STRIP */}
        <section
          aria-label="Live Metrics"
          style={{
            borderTop: '1px solid var(--sbdn-border)',
            borderBottom: '1px solid var(--sbdn-border)',
          }}
        >
          <div className="sbdn-wrap">
            <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#DDD5C5]">
              <div className="py-10 md:py-12 md:pr-10 space-y-2 sbdn-fade-up">
                <p className="text-base font-medium" style={{ color: 'var(--sbdn-muted)' }}>
                  {tr('statDonorsLabel', 'Active standby donors')}
                </p>
                <h3
                  className="sbdn-serif font-semibold leading-none"
                  style={{ fontSize: 'clamp(2.75rem, 4vw, 3.75rem)', color: 'var(--sbdn-primary)' }}
                >
                  {stats.totalDonors || 120}+
                </h3>
                <div className="flex items-center gap-2 pt-2 text-sm font-medium" style={{ color: 'var(--sbdn-primary)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <path d="m9 12 2 2 4-4" />
                  </svg>
                  <span>{tr('statDonorsSub', 'Verified and ready to respond')}</span>
                </div>
              </div>

              <div className="py-10 md:py-12 md:px-10 space-y-2 sbdn-fade-up">
                <p className="text-base font-medium" style={{ color: 'var(--sbdn-muted)' }}>
                  {tr('statHospitalsLabel', 'Partner hospitals')}
                </p>
                <h3
                  className="sbdn-serif font-semibold leading-none"
                  style={{ fontSize: 'clamp(2.75rem, 4vw, 3.75rem)', color: 'var(--sbdn-primary)' }}
                >
                  {stats.totalHospitals || 15}+
                </h3>
                <div className="flex items-center gap-2 pt-2 text-sm font-medium" style={{ color: 'var(--sbdn-primary)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M8 3 4 7l4 4M4 7h16M16 21l4-4-4-4M20 17H4" />
                  </svg>
                  <span>{tr('statHospitalsSub', 'Inter-hospital blood exchange')}</span>
                </div>
              </div>

              <div className="py-10 md:py-12 md:pl-10 space-y-2 sbdn-fade-up">
                <p className="text-base font-medium" style={{ color: 'var(--sbdn-muted)' }}>
                  {tr('statEmergenciesLabel', 'Emergencies handled')}
                </p>
                <h3
                  className="sbdn-serif font-semibold leading-none"
                  style={{ fontSize: 'clamp(2.75rem, 4vw, 3.75rem)', color: 'var(--sbdn-primary)' }}
                >
                  {stats.totalRequests || 45}+
                </h3>
                <div className="flex items-center gap-2 pt-2 text-sm font-medium" style={{ color: 'var(--sbdn-primary)' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                    <path d="M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27" />
                  </svg>
                  <span>{tr('statEmergenciesSub', 'Lives saved and stock replenished')}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. WHY BLOOD DONATION MATTERS */}
        <section id="importance" className="sbdn-section-pad">
          <div className="sbdn-wrap grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            <div className="lg:col-span-6 lg:order-2 space-y-6 sbdn-fade-up">
              <div className="sbdn-eyebrow">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
                <span>{tr('importanceEyebrow', 'National health priority')}</span>
              </div>

              <h2 className="sbdn-h2">{tr('importanceTitle', 'Why blood donation matters in Ethiopia')}</h2>

              <p className="sbdn-prose">
                {tr(
                  'importanceP1',
                  'Blood is an irreplaceable medical lifeline. Across Addis Ababa and regional healthcare centers, constant blood supplies are urgently needed to treat surgical trauma, postpartum hemorrhage, childhood anemia, and chronic hematological disorders.'
                )}
              </p>

              <p className="sbdn-prose">
                {tr(
                  'importanceP2',
                  'Because whole blood has a limited shelf life (typically 35 to 42 days), maintaining a steady, uninterrupted reserve requires continuous voluntary mobilization rather than relying solely on emergency replacement during crises.'
                )}
              </p>

              <div className="divide-y divide-[#DDD5C5]" style={{ borderTop: '1px solid var(--sbdn-border)', borderBottom: '1px solid var(--sbdn-border)' }}>
                <div className="py-4 flex items-center gap-4">
                  <span className="sbdn-tile">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
                    </svg>
                  </span>
                  <span className="text-base font-medium" style={{ color: 'var(--sbdn-text)' }}>
                    {tr('importanceBullet1', 'Immediate availability for emergency trauma and major surgery units.')}
                  </span>
                </div>

                <div className="py-4 flex items-center gap-4">
                  <span className="sbdn-tile">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                    </svg>
                  </span>
                  <span className="text-base font-medium" style={{ color: 'var(--sbdn-text)' }}>
                    {tr('importanceBullet2', 'Lower maternal mortality risk when childbirth complications arise.')}
                  </span>
                </div>

                <div className="py-4 flex items-center gap-4">
                  <span className="sbdn-tile">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                    </svg>
                  </span>
                  <span className="text-base font-medium" style={{ color: 'var(--sbdn-text)' }}>
                    {tr('importanceBullet3', 'Platelets and plasma components for cancer and oncology patients.')}
                  </span>
                </div>
              </div>
            </div>

            <figure className="lg:col-span-6 lg:order-1 space-y-4 sbdn-fade-up">
              <img
                src="https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?auto=format&fit=crop&q=80&w=1000"
                alt="Medical staff and community blood donors during a voluntary drive"
                className="sbdn-photo h-[360px] sm:h-[460px]"
              />
              <figcaption className="text-base">
                <strong className="font-semibold" style={{ color: 'var(--sbdn-text)' }}>
                  {tr('importanceCaptionTitle', 'Voluntary solidarity.')}
                </strong>{' '}
                <span style={{ color: 'var(--sbdn-muted)' }}>
                  {tr('importanceCaptionBody', 'Community blood drives are the cornerstone of a safe national health system.')}
                </span>
              </figcaption>
            </figure>
          </div>
        </section>

        {/* 5. ETHIOPIAN LEGACY */}
        <section
          id="history"
          className="sbdn-section-pad"
          style={{
            backgroundColor: 'var(--sbdn-bg-alt)',
            borderTop: '1px solid var(--sbdn-border)',
            borderBottom: '1px solid var(--sbdn-border)',
          }}
        >
          <div className="sbdn-wrap space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 items-start sbdn-fade-up">
              <div className="lg:col-span-5 space-y-3">
                <div className="sbdn-eyebrow">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="3" x2="21" y1="22" y2="22" />
                    <line x1="6" x2="6" y1="18" y2="11" />
                    <line x1="10" x2="10" y1="18" y2="11" />
                    <line x1="14" x2="14" y1="18" y2="11" />
                    <line x1="18" x2="18" y1="18" y2="11" />
                    <polygon points="12 2 20 7 4 7" />
                  </svg>
                  <span>{tr('historyEyebrow', 'Ethiopian humanitarian legacy')}</span>
                </div>
                <p
                  className="sbdn-serif font-semibold leading-none pt-1"
                  style={{ fontSize: 'clamp(3.25rem, 6vw, 5.5rem)', color: 'var(--sbdn-primary)' }}
                >
                  1969
                </p>
                <h2 className="sbdn-h2 pt-2">{tr('historyTitle', 'Building on decades of blood banking history')}</h2>
              </div>

              <div className="lg:col-span-7 space-y-6 lg:pt-8">
                <p className="sbdn-prose">
                  {tr(
                    'historyP1',
                    'Blood banking in Ethiopia traces its roots to 1969, when services were first established under the Ethiopian Red Cross Society (ERCS), and humanitarian organizations and government health bureaus have since worked side by side to widen collection and awareness.'
                  )}
                </p>
                <p className="sbdn-prose">
                  {tr(
                    'historyP2',
                    'SBDN builds on that heritage with real-time web sockets, automated inventory synchronization and direct donor dispatch.'
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              <div className="lg:col-span-6 divide-y divide-[#DDD5C5] sbdn-fade-up" style={{ borderTop: '1px solid var(--sbdn-border)', borderBottom: '1px solid var(--sbdn-border)' }}>
                <div className="py-6 flex items-start gap-4">
                  <span className="sbdn-tile mt-0.5">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <line x1="3" x2="21" y1="22" y2="22" />
                      <line x1="6" x2="6" y1="18" y2="11" />
                      <line x1="10" x2="10" y1="18" y2="11" />
                      <line x1="14" x2="14" y1="18" y2="11" />
                      <line x1="18" x2="18" y1="18" y2="11" />
                      <polygon points="12 2 20 7 4 7" />
                    </svg>
                  </span>
                  <div className="space-y-1">
                    <h3 className="sbdn-h3">{tr('legacy1Title', 'Institutional growth')}</h3>
                    <p className="text-base" style={{ color: 'var(--sbdn-muted)' }}>
                      {tr('legacy1Desc', 'Expanding from centralized clinics to nationwide regional networks.')}
                    </p>
                  </div>
                </div>

                <div className="py-6 flex items-start gap-4">
                  <span className="sbdn-tile mt-0.5">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z" />
                    </svg>
                  </span>
                  <div className="space-y-1">
                    <h3 className="sbdn-h3">{tr('legacy2Title', 'Digital modernization')}</h3>
                    <p className="text-base" style={{ color: 'var(--sbdn-muted)' }}>
                      {tr('legacy2Desc', 'Replacing manual phone trees with instant WebSocket emergency pings.')}
                    </p>
                  </div>
                </div>

                <div className="py-6 flex items-start gap-4">
                  <span className="sbdn-tile mt-0.5">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2M8.5 2h7M7 16h10" />
                    </svg>
                  </span>
                  <div className="space-y-1">
                    <h3 className="sbdn-h3">{tr('legacy3Title', 'Laboratory screening')}</h3>
                    <p className="text-base" style={{ color: 'var(--sbdn-muted)' }}>
                      {tr('legacy3Desc', 'Every unit goes through strict serological testing before it is used for transfusion.')}
                    </p>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 sbdn-fade-up">
                <img
                  src="https://images.unsplash.com/photo-1579684385127-1ef15d508118?auto=format&fit=crop&q=80&w=1000"
                  alt="Clean medical laboratory with technician and blood screening analyzers"
                  className="sbdn-photo h-[360px] sm:h-[440px]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 6. DONOR WELFARE & COOLDOWN */}
        <section id="donor-welfare" className="sbdn-section-pad" style={{ borderBottom: '1px solid var(--sbdn-border)' }}>
          <div className="sbdn-wrap space-y-16">
            <div className="max-w-3xl space-y-6 sbdn-fade-up">
              <div className="sbdn-eyebrow">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
                </svg>
                <span>{tr('welfareEyebrow', 'Donor welfare & safety protocols')}</span>
              </div>

              <h2 className="sbdn-h2">{tr('welfareTitle', 'Protecting donors with a scientific cooldown')}</h2>

              <p className="sbdn-prose">
                {tr('welfareP1Lead', 'Donor health and recovery come first. Donating whole blood is safe, and SBDN enforces a strict')}{' '}
                <strong className="font-semibold" style={{ color: 'var(--sbdn-text)' }}>
                  {tr('welfare56Days', '56-day recovery cooldown')}
                </strong>{' '}
                {tr('welfareP1End', 'automatically after each successful donation.')}
              </p>

              <div className="pt-3 space-y-3">
                <div className="flex items-center justify-between text-sm font-semibold">
                  <span style={{ color: 'var(--sbdn-text)' }}>{tr('day0Donation', 'Day 0 · Donation')}</span>
                  <span style={{ color: 'var(--sbdn-primary)' }}>{tr('day56Eligible', 'Day 56 · Eligible again')}</span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={30}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="56-day recovery progress"
                  className="w-full h-3.5 rounded-full overflow-hidden"
                  style={{ backgroundColor: 'var(--sbdn-track)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{ width: '30%', backgroundColor: 'var(--sbdn-primary)' }}
                  />
                </div>
                <p className="text-base" style={{ color: 'var(--sbdn-muted)' }}>
                  {tr(
                    'welfareP2',
                    'Your body replenishes red blood cells and iron during this window. SBDN tracks it for you with a personal countdown, and your standby status reopens on its own.'
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
              <div className="lg:col-span-6 space-y-6 sbdn-fade-up">
                <h3 className="sbdn-h3">{tr('recognitionTitle', 'Recognition that follows your commitment')}</h3>
                <p className="sbdn-prose">
                  {tr(
                    'recognitionDesc',
                    'A milestone program rewards civic dedication with points, tier badges and community recognition. Each donation earns +50 reward points and moves you up the regional impact leaderboards.'
                  )}
                </p>

                <div className="divide-y divide-[#DDD5C5]" style={{ borderTop: '1px solid var(--sbdn-border)', borderBottom: '1px solid var(--sbdn-border)' }}>
                  <div className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="sbdn-tile">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <circle cx="12" cy="8" r="6" />
                          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                        </svg>
                      </span>
                      <span className="sbdn-serif text-lg font-semibold" style={{ color: 'var(--sbdn-text)' }}>
                        {tr('tier1Title', 'Active Hero')}
                      </span>
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'var(--sbdn-muted)' }}>
                      {tr('tier1Sub', '+50 pts per donation')}
                    </span>
                  </div>

                  <div className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="sbdn-tile">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z" />
                        </svg>
                      </span>
                      <span className="sbdn-serif text-lg font-semibold" style={{ color: 'var(--sbdn-text)' }}>
                        {tr('tier2Title', 'Gold Contributor')}
                      </span>
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'var(--sbdn-muted)' }}>
                      {tr('tier2Sub', 'Emergency fulfillment')}
                    </span>
                  </div>

                  <div className="py-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <span className="sbdn-tile">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
                        </svg>
                      </span>
                      <span className="sbdn-serif text-lg font-semibold" style={{ color: 'var(--sbdn-text)' }}>
                        {tr('tier3Title', 'Elite Lifesaver')}
                      </span>
                    </div>
                    <span className="text-sm font-medium" style={{ color: 'var(--sbdn-muted)' }}>
                      {tr('tier3Sub', 'National impact tier')}
                    </span>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-6 sbdn-fade-up">
                <img
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&q=80&w=1000"
                  alt="Nurse with a stethoscope checking donor vitals"
                  className="sbdn-photo h-[360px] sm:h-[440px]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* 7. OPERATIONS */}
        <section id="how-it-works" className="sbdn-section-pad">
          <div className="sbdn-wrap grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-5 sbdn-fade-up">
              <div className="sbdn-eyebrow">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4.8 2.3A.3.3 0 1 0 5 2H4a2 2 0 0 0-2 2v5a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6V4a2 2 0 0 0-2-2h-1a.2.2 0 1 0 .3.3" />
                  <path d="M8 15v1a6 6 0 0 0 6 6v0a6 6 0 0 0 6-6v-4" />
                  <circle cx="20" cy="10" r="2" />
                </svg>
                <span>{tr('navOperations', 'Operations')}</span>
              </div>
              <h2 className="sbdn-h2">{tr('opsTitle', 'How the SBDN network works')}</h2>
              <p className="sbdn-prose">
                {tr('opsDesc', 'A three-step digital bridge between hospitals and donors, running in real time.')}
              </p>
            </div>

            <div className="lg:col-span-7 divide-y divide-[#DDD5C5] sbdn-fade-up" style={{ borderTop: '1px solid var(--sbdn-border)', borderBottom: '1px solid var(--sbdn-border)' }}>
              <div className="py-8 flex items-start gap-6">
                <span className="sbdn-serif font-semibold leading-none shrink-0 w-10" style={{ fontSize: '40px', color: 'var(--sbdn-primary)' }}>
                  1
                </span>
                <div className="space-y-2">
                  <h3 className="sbdn-h3">{tr('step1Title', 'Donors register')}</h3>
                  <p className="text-base" style={{ color: 'var(--sbdn-muted)' }}>
                    {tr(
                      'step1Desc',
                      'Sign up with your blood group, contact details and location coordinates. Switch your standby availability on or off whenever your situation changes.'
                    )}
                  </p>
                </div>
              </div>

              <div className="py-8 flex items-start gap-6">
                <span className="sbdn-serif font-semibold leading-none shrink-0 w-10" style={{ fontSize: '40px', color: 'var(--sbdn-primary)' }}>
                  2
                </span>
                <div className="space-y-2">
                  <h3 className="sbdn-h3">{tr('step2Title', 'Hospitals broadcast')}</h3>
                  <p className="text-base" style={{ color: 'var(--sbdn-muted)' }}>
                    {tr(
                      'step2Desc',
                      'During a critical shortage, a hospital issues a verified emergency request stating the blood group, the units needed and the urgency level.'
                    )}
                  </p>
                </div>
              </div>

              <div className="py-8 flex items-start gap-6">
                <span className="sbdn-serif font-semibold leading-none shrink-0 w-10" style={{ fontSize: '40px', color: 'var(--sbdn-primary)' }}>
                  3
                </span>
                <div className="space-y-2">
                  <h3 className="sbdn-h3">{tr('step3Title', 'Donors respond')}</h3>
                  <p className="text-base" style={{ color: 'var(--sbdn-muted)' }}>
                    {tr(
                      'step3Desc',
                      'Compatible donors nearby are notified instantly. They commit to donate, schedule a drop-off time, and help save a life.'
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 8. CTA BAND */}
        <section
          className="sbdn-section-pad"
          style={{ backgroundColor: 'var(--sbdn-primary)', color: 'var(--sbdn-bg)' }}
        >
          <div className="sbdn-wrap flex flex-col lg:flex-row lg:items-center justify-between gap-10 sbdn-fade-up">
            <div className="space-y-4 max-w-2xl">
              <h2
                className="sbdn-serif font-semibold leading-tight"
                style={{ fontSize: 'clamp(1.85rem, 3.2vw, 3rem)', color: 'var(--sbdn-bg)' }}
              >
                {tr('ctaTitle', 'Your community needs you. Register today.')}
              </h2>
              <p className="text-lg leading-relaxed" style={{ color: 'rgba(245, 238, 226, 0.88)' }}>
                {tr(
                  'ctaDesc',
                  "Join Ethiopia's national digital health network. Whether you want to donate blood or your hospital needs dependable inventory coordination, SBDN is here for you."
                )}
              </p>
            </div>

            <div className="flex flex-col gap-3 shrink-0 sm:min-w-[240px]">
              <Link
                to="/register"
                className="sbdn-focus inline-flex items-center justify-center gap-2 h-14 px-7 rounded-[12px] font-semibold text-base transition-colors"
                style={{ backgroundColor: 'var(--sbdn-bg)', color: 'var(--sbdn-primary)' }}
              >
                <span>{tr('registerAsDonorShort', 'Register as donor')}</span>
                <span aria-hidden="true">→</span>
              </Link>
              <Link
                to="/login"
                className="sbdn-focus inline-flex items-center justify-center gap-2 h-14 px-7 rounded-[12px] font-semibold text-base transition-colors"
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--sbdn-bg)',
                  border: '1px solid rgba(245, 238, 226, 0.45)',
                }}
              >
                <span>{tr('staffSignIn', 'Staff sign in')}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 9. FOOTER STRIP */}
      <footer
        style={{
          backgroundColor: 'var(--sbdn-primary)',
          color: 'var(--sbdn-bg)',
          borderTop: '1px solid rgba(245, 238, 226, 0.22)',
        }}
      >
        <div className="sbdn-wrap py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className="w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0"
              style={{ backgroundColor: 'var(--sbdn-bg)', color: 'var(--sbdn-primary)' }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
            </span>
            <span className="text-sm font-medium" style={{ color: 'var(--sbdn-bg)' }}>
              {tr('footerBrand', 'Smart Blood Donation Network (SBDN) Enterprise Infrastructure')}
            </span>
          </div>

          <p className="text-sm" style={{ color: 'rgba(245, 238, 226, 0.78)' }}>
            {tr('footerCopyright', '© 2026 SBDN Ethiopia. All rights reserved. Secure health communications enabled.')}
          </p>
        </div>
      </footer>
    </div>
  );
}