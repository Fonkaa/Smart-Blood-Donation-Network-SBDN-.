import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import NotificationBell from './NotificationBell';
import { useLanguage } from '../context/LanguageContext';

const LANGUAGE_OPTIONS = [
  { value: 'en', full: 'English', short: 'EN' },
  { value: 'am', full: 'አማርኛ', short: 'አማ' },
  { value: 'om', full: 'Afaan Oromoo', short: 'AF' },
];

// First word of the tab name; CSS adds an ellipsis if it does not fit.
function formatCompactMobileLabel(label, index) {
  if (!label || typeof label !== 'string') return `Tab ${index + 1}`;
  return label.replace(/\(.*?\)/g, '').trim().split(/\s+/)[0] || `Tab ${index + 1}`;
}

const SHORT_LABELS = {
  inventory: 'Stock',
  broadcast: 'Alert',
  tracker: 'Tracker',
  transfers: 'Exchange',
  live: 'Live',
  history: 'Log',
  appointments: 'Visits',
  leaderboard: 'Ranks',
  profile: 'Profile',
  overview: 'Overview',
  users: 'Users',
  reports: 'Reports',
};

const TAB_ICON_PATHS = {
  inventory: 'M9 3h6M10 3v4l-4 3v9a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2v-9l-4-3V3M6 14h12',
  broadcast: 'M12 12h.01M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.6 18.4a9 9 0 0 1 0-12.8M18.4 5.6a9 9 0 0 1 0 12.8',
  tracker: 'M3 12h4l3-8 4 16 3-8h4',
  transfers: 'M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7',
  history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',
};

function renderNavIcon(item) {
  const id = String(item?.id || '').toLowerCase();
  const label = String(item?.label || '').toLowerCase();

  if (TAB_ICON_PATHS[id]) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={TAB_ICON_PATHS[id]} />
      </svg>
    );
  }

  if (id.includes('overview') || id.includes('dash') || label.includes('overview') || label.includes('chart')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 3v18h18" />
        <path d="M18 17V9" />
        <path d="M13 17V5" />
        <path d="M8 17v-3" />
      </svg>
    );
  }

  if (id.includes('user') || label.includes('user') || label.includes('directory')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }

  if (id.includes('leader') || id.includes('award') || id.includes('commit') || id.includes('log') || label.includes('leader') || label.includes('trophy') || label.includes('commit') || label.includes('log')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
        <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
        <path d="M4 22h16" />
        <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
        <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
        <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
      </svg>
    );
  }

  if (id.includes('appoint') || id.includes('sched') || id.includes('cal') || label.includes('appoint') || label.includes('sched')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
        <line x1="16" x2="16" y1="2" y2="6" />
        <line x1="8" x2="8" y1="2" y2="6" />
        <line x1="3" x2="21" y1="10" y2="10" />
      </svg>
    );
  }

  if (id.includes('report') || label.includes('report') || label.includes('audit')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z" />
        <path d="M14 2v4a2 2 0 0 0 2 2h4" />
        <path d="M10 9H8" />
        <path d="M16 13H8" />
        <path d="M16 17H8" />
      </svg>
    );
  }

  if (id.includes('request') || id.includes('alert') || id.includes('emerg') || id.includes('feed') || label.includes('request') || label.includes('alert') || label.includes('feed')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
      </svg>
    );
  }

  if (id.includes('profile') || id.includes('account') || id.includes('health') || id.includes('assistant') || label.includes('profile') || label.includes('account') || label.includes('health')) {
    return (
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="8" r="5" />
        <path d="M20 21a8 8 0 0 0-16 0" />
      </svg>
    );
  }

  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect width="7" height="7" x="3" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="3" rx="1" />
      <rect width="7" height="7" x="14" y="14" rx="1" />
      <rect width="7" height="7" x="3" y="14" rx="1" />
    </svg>
  );
}

function ProfileIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8" r="4" />
      <path d="M20 21a8 8 0 0 0-16 0" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  );
}

const LAYOUT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
  .sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
  body { top: 0px !important; }
  .sbl-root { color: #1F1A19; background: #FBF7F0; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
  .sbl-side { background: radial-gradient(420px 320px at 0% 0%, rgba(184,23,47,.45), transparent 70%), #2A070D; color: #FBF7F0; border-right: 1px solid rgba(231,211,168,.2); }
  .sbl-mark { width: 46px; height: 46px; border-radius: 15px; display: grid; place-items: center; flex-shrink: 0; background: linear-gradient(145deg, #C11D36, #6E0B1A); border: 1px solid rgba(231,211,168,.45); }
  .sbl-ecg { width: 100%; height: 22px; color: #B8924F; }
  .sbl-ecg path { stroke-dasharray: 100; animation: sbl-beat 3.6s linear infinite; }
  .sbl-user { border-radius: 18px; padding: 14px; background: rgba(251,247,240,.06); border: 1px solid rgba(231,211,168,.2); }
  .sbl-avatar { width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; flex-shrink: 0; font: 600 17px 'Fraunces', Georgia, serif; background: #E7D3A8; color: #2A070D; }
  .sbl-blood { display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 999px; background: #A3122A; color: #FFF8EE; }
  .sbl-link { position: relative; width: 100%; display: flex; align-items: center; gap: 12px; padding: 13px 16px; border: 0; border-radius: 14px; background: transparent; color: rgba(251,247,240,.74); font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; transition: background-color .2s, color .2s, transform .2s; }
  .sbl-link:hover { background: rgba(251,247,240,.07); color: #FBF7F0; transform: translateX(2px); }
  .sbl-link[aria-current='page'] { background: #FBF7F0; color: #7C0D1F; box-shadow: 0 14px 24px -16px rgba(0,0,0,.8); transform: none; }
  .sbl-link[aria-current='page']::after { content: ''; margin-left: auto; width: 6px; height: 6px; border-radius: 50%; background: #A3122A; flex-shrink: 0; }
  .sbl-logout { width: 100%; min-height: 44px; display: flex; align-items: center; justify-content: center; gap: 9px; border-radius: 999px; border: 1px solid rgba(231,211,168,.35); background: transparent; color: #FBF7F0; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: background-color .2s; }
  .sbl-logout:hover { background: rgba(251,247,240,.09); }
  .sbl-header { background: rgba(251,247,240,.9); backdrop-filter: blur(14px); border-bottom: 1px solid #E6DCCB; }
  .sbl-pill { border: 1px solid #E6DCCB; background: #FFFDF9; border-radius: 999px; min-height: 38px; font-size: 12px; font-weight: 600; color: #1F1A19; }
  .sbl-live { width: 8px; height: 8px; border-radius: 50%; background: #A3122A; animation: sbl-ring 1.8s ease-out infinite; }
  .sbl-profile-btn { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; cursor: pointer; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; }
  .sbl-profile-btn[aria-expanded='true'] { background: #A3122A; border-color: #A3122A; color: #FFF8EE; }
  .sbl-pop { background: #FFFDF9; border: 1px solid #E6DCCB; border-radius: 18px; box-shadow: 0 28px 56px -24px rgba(42,7,13,.45); animation: sbl-pop .2s ease both; }
  .sbl-bottom { background: rgba(255,253,249,.96); backdrop-filter: blur(14px); border-top: 1px solid #E6DCCB; box-shadow: 0 -14px 30px -22px rgba(42,7,13,.4); padding: 6px 6px calc(6px + env(safe-area-inset-bottom)); }
  .sbl-tab { min-width: 0; min-height: 50px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; padding: 6px 2px; border: 0; border-radius: 14px; background: transparent; color: #6B605C; font-size: 10px; font-weight: 600; cursor: pointer; transition: background-color .2s, color .2s, transform .15s; }
  .sbl-tab:active { transform: scale(.94); }
  .sbl-tab[aria-current='page'] { background: linear-gradient(135deg, #B8172F, #7C0D1F); color: #FFF8EE; }
  .sbl-root button:focus-visible, .sbl-root select:focus-visible { outline: 2px solid #B8924F; outline-offset: 2px; }
  @media (min-width: 640px) { .sbl-tab { font-size: 11px; } }
  @keyframes sbl-beat { 0% { stroke-dashoffset: 100; } 55%, 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
  @keyframes sbl-ring { 0% { box-shadow: 0 0 0 0 rgba(163,18,42,.45); } 100% { box-shadow: 0 0 0 8px rgba(163,18,42,0); } }
  @keyframes sbl-pop { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .sbl-ecg path, .sbl-live, .sbl-pop { animation: none; } .sbl-link, .sbl-tab { transition: none; } }
`;

export default function DashboardLayout({ role, user, children, activeTab, setActiveTab, navItems }) {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false
  );
  const [mobileProfileOpen, setMobileProfileOpen] = useState(false);
  const mobileProfileRef = useRef(null);
  const { lang, changeLanguage, t } = useLanguage();
  const navigate = useNavigate();

  // Real-time WebSocket listener for geo-fenced emergency alerts
  useEffect(() => {
    if (!user || !user.id) return;

    const socketUrl =
      import.meta.env.VITE_SOCKET_URL ||
      (import.meta.env.DEV ? 'http://localhost:5000' : 'https://blood-donation-ztka.onrender.com');

    const socket = io(socketUrl, {
      reconnectionAttempts: 5,
      timeout: 10000,
    });

    socket.emit('join_room', user.id);

    socket.on('emergency_alert', (data) => {
      toast.error(
        <div className="space-y-1">
          <p className="font-semibold text-sm">{data.title}</p>
          <p className="text-xs font-medium">{data.message}</p>
        </div>,
        {
          duration: 12000,
          position: 'top-right',
          style: {
            background: '#FFFDF9',
            border: '1px solid #E6DCCB',
            borderLeft: '4px solid #A3122A',
            borderRadius: '16px',
            boxShadow: '0 24px 48px -24px rgba(42,7,13,.45)',
            color: '#1F1A19',
          },
        }
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mediaQuery = window.matchMedia('(max-width: 639px)');
    const handleMediaChange = (e) => setIsMobile(e.matches);
    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, []);

  useEffect(() => {
    if (!mobileProfileOpen) return;

    const handleOutsideClick = (e) => {
      if (mobileProfileRef.current && !mobileProfileRef.current.contains(e.target)) {
        setMobileProfileOpen(false);
      }
    };

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        setMobileProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [mobileProfileOpen]);

  const handleLogout = () => {
    setMobileProfileOpen(false);
    localStorage.clear();
    navigate('/login');
  };

  const handleLanguageChange = (e) => {
    changeLanguage(e.target.value);
  };

  const safeNavItems = Array.isArray(navItems) ? navItems : [];
  // The page title uses the translated menu label of the open tab.
  const formattedTabTitle =
    safeNavItems.find((item) => item.id === activeTab)?.label || t('dashboard');
  const roleKey = { donor: 'roleDonor', hospital: 'roleHospital', admin: 'roleAdmin' }[role];
  const portalLabel = `${roleKey ? t(roleKey) : role || ''} ${t('portal')}`;
  const displayName = user?.hospital_name || user?.name || '';
  const displayEmail = user?.email || '';
  const showBloodGroup = Boolean(user?.blood_group && role !== 'hospital');
  const totalBottomSlots = Math.max(safeNavItems.length, 1);

  // Tab names for the bottom bar. Add navShort_<id> translation keys to override.
  const shortLabel = (item, idx) => {
    const key = `navShort_${item.id}`;
    const value = t(key);
    if (value !== key) return value;
    return (lang === 'en' && SHORT_LABELS[item.id]) || formatCompactMobileLabel(item.label, idx);
  };

  const initial = (displayName.trim().charAt(0) || 'S').toUpperCase();

  return (
    <div className="sbl-root min-h-screen flex w-full max-w-full">
      <style>{LAYOUT_STYLES}</style>

      {/* 1. DESKTOP FIXED SIDEBAR */}
      <aside className="sbl-side hidden lg:flex w-72 p-5 flex-col justify-between fixed inset-y-0 left-0 z-30">
        <div className="space-y-5 overflow-y-auto min-h-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="flex items-center gap-3 px-1">
            <div className="sbl-mark">
              <svg width="21" height="21" viewBox="0 0 24 24" fill="#FFF8EE" aria-hidden="true">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2 className="sbdn-serif font-semibold text-base leading-tight truncate">{t('sbdnNetwork')}</h2>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] truncate mt-1" style={{ color: '#E7D3A8' }}>
                {portalLabel}
              </p>
            </div>
          </div>

          <svg className="sbl-ecg" viewBox="0 0 240 24" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path pathLength="100" d="M0 12H86l6-5 6 5h8l5 8 7-18 7 17 5-7h16l7-5 7 5h80" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
          </svg>

          {user && (
            <div className="sbl-user min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="sbl-avatar" aria-hidden="true">
                  {initial}
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold truncate">{displayName}</p>
                  <p className="text-xs truncate" style={{ color: 'rgba(251,247,240,.62)' }}>
                    {displayEmail}
                  </p>
                </div>
              </div>
              {showBloodGroup && (
                <div className="pt-3">
                  <span className="sbl-blood">
                    {t('bloodGroup')}: <span className="notranslate">{user.blood_group}</span>
                  </span>
                </div>
              )}
            </div>
          )}

          <nav aria-label="Dashboard Navigation" className="space-y-1.5">
            {safeNavItems.map((item) => (
              <button
                type="button"
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                aria-current={activeTab === item.id ? 'page' : undefined}
                className="sbl-link"
              >
                <span className="shrink-0 flex items-center justify-center" aria-hidden="true">
                  {renderNavIcon(item)}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-4 shrink-0">
          <button type="button" onClick={handleLogout} className="sbl-logout">
            <LogoutIcon />
            <span>{t('logoutSession')}</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT VIEWPORT */}
      <main className="flex-1 min-w-0 lg:ml-72 flex flex-col min-h-screen pb-24 lg:pb-0">
        <header className="sbl-header sticky top-0 min-h-[72px] px-4 sm:px-6 lg:px-10 py-2.5 flex justify-between items-center z-20 shrink-0 min-w-0 gap-2">
          <div className="flex flex-col min-w-0">
            <h1 className="sbdn-serif text-base lg:text-xl font-semibold tracking-tight truncate">{formattedTabTitle}</h1>
            <p className="text-[11px] sm:text-xs truncate" style={{ color: '#6B605C' }}>
              {t('appName')}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <select
              aria-label="Select language"
              onChange={handleLanguageChange}
              value={lang}
              className="sbl-pill notranslate w-auto max-w-[4.5rem] sm:max-w-none px-2 sm:px-3 cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isMobile ? opt.short : opt.full}
                </option>
              ))}
            </select>

            <div className="sbl-pill hidden sm:flex items-center gap-2.5 px-4">
              <span className="sbl-live" />
              <span>{t('statusAvailable')}</span>
            </div>
            <NotificationBell />

            {/* MOBILE ONLY: PROFILE BUTTON & DROPDOWN AT NAVBAR RIGHT SIDE */}
            {user && (
              <div ref={mobileProfileRef} className="relative lg:hidden shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileProfileOpen((prev) => !prev)}
                  aria-expanded={mobileProfileOpen}
                  aria-label="User profile and account actions"
                  className="sbl-profile-btn"
                >
                  <ProfileIcon />
                </button>

                {mobileProfileOpen && (
                  <div role="dialog" aria-label="Profile details" className="sbl-pop absolute right-0 mt-2 w-64 p-4 space-y-3 z-50">
                    <div className="space-y-1 min-w-0">
                      {displayName && <p className="text-sm font-semibold truncate">{displayName}</p>}
                      {displayEmail && (
                        <p className="text-xs truncate" style={{ color: '#6B605C' }}>
                          {displayEmail}
                        </p>
                      )}
                      {showBloodGroup && (
                        <div className="pt-1.5">
                          <span className="sbl-blood">
                            {t('bloodGroup')}: <span className="notranslate">{user.blood_group}</span>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-3" style={{ borderTop: '1px solid #E6DCCB' }}>
                      <button type="button" onClick={handleLogout} className="sbl-pill w-full flex items-center justify-center gap-2 cursor-pointer">
                        <LogoutIcon />
                        <span>{t('logoutSession')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto w-full space-y-6">{children}</div>
      </main>

      {/* 3. FIXED BOTTOM BAR (PHONE AND TABLET) */}
      <nav aria-label="Mobile Bottom Navigation" className="sbl-bottom lg:hidden fixed bottom-0 inset-x-0 z-40">
        <div className="grid gap-1 w-full max-w-2xl mx-auto" style={{ gridTemplateColumns: `repeat(${totalBottomSlots}, minmax(0, 1fr))` }}>
          {safeNavItems.map((item, idx) => (
            <button
              type="button"
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setMobileProfileOpen(false);
              }}
              aria-label={item.label}
              aria-current={activeTab === item.id ? 'page' : undefined}
              className="sbl-tab"
            >
              {renderNavIcon(item)}
              <span className="truncate max-w-full leading-tight">{shortLabel(item, idx)}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}