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

function formatCompactMobileLabel(label, index) {
  if (!label || typeof label !== 'string') return `Tab ${index + 1}`;
  const cleaned = label.replace(/\(.*?\)/g, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length === 0) return `Tab ${index + 1}`;

  const firstWord = words[0];
  if (firstWord.length <= 7) {
    return firstWord;
  }
  const mid = Math.ceil(firstWord.length / 2);
  return `${firstWord.slice(0, mid)} ${firstWord.slice(mid)}`;
}

function renderNavIcon(item) {
  const id = String(item?.id || '').toLowerCase();
  const label = String(item?.label || '').toLowerCase();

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
            background: '#F5EEE2',
            border: '1px solid #B91C1C',
            color: '#1E2421',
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

  const formattedTabTitle = activeTab
    ? activeTab
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    : t('dashboard');

  const safeNavItems = Array.isArray(navItems) ? navItems : [];
  const portalLabel = `${role} ${t('portal') === 'portal' ? 'Portal' : t('portal')}`;
  const displayName = user?.hospital_name || user?.name || '';
  const displayEmail = user?.email || '';
  const showBloodGroup = Boolean(user?.blood_group && role !== 'hospital');
  const totalBottomSlots = Math.max(safeNavItems.length, 1);

  return (
    <div
      className="min-h-screen flex w-full max-w-full"
      style={{
        backgroundColor: '#F5EEE2',
        color: '#1E2421',
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
        .sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
        body { top: 0px !important; }
      `}</style>

      {/* 1. DESKTOP FIXED SIDEBAR */}
      <aside
        className="hidden lg:flex w-72 p-6 flex-col justify-between fixed inset-y-0 left-0 z-30"
        style={{
          backgroundColor: '#EDE5D5',
          borderRight: '1px solid #DDD5C5',
        }}
      >
        <div className="space-y-8 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="flex items-center gap-3 px-1">
            <div
              className="w-[52px] h-[52px] rounded-[14px] flex items-center justify-center shrink-0"
              style={{
                backgroundColor: '#FAF6EF',
                color: '#B91C1C',
              }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#B91C1C" stroke="#B91C1C" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2 className="sbdn-serif font-semibold text-base leading-tight truncate" style={{ color: '#1E2421' }}>
                {t('sbdnNetwork')}
              </h2>
              <p className="text-xs font-medium uppercase tracking-wider truncate" style={{ color: '#55605B' }}>
                {portalLabel}
              </p>
            </div>
          </div>

          {user && (
            <div
              className="p-3.5 rounded-[14px] space-y-1 min-w-0"
              style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5' }}
            >
              <p className="text-xs font-semibold truncate" style={{ color: '#1E2421' }}>
                {displayName}
              </p>
              <p className="text-xs truncate" style={{ color: '#55605B' }}>
                {displayEmail}
              </p>
              {showBloodGroup && (
                <div className="pt-1">
                  <span
                    className="font-semibold text-xs px-2.5 py-0.5 rounded-full inline-block"
                    style={{ backgroundColor: '#B91C1C', color: '#F5EEE2' }}
                  >
                    {t('bloodGroup')}: <span>{user.blood_group}</span>
                  </span>
                </div>
              )}
            </div>
          )}

          <nav aria-label="Dashboard Navigation" className="space-y-1.5">
            {safeNavItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-[12px] font-semibold text-xs transition cursor-pointer text-left"
                  style={
                    isActive
                      ? { backgroundColor: '#B91C1C', color: '#F5EEE2' }
                      : { backgroundColor: 'transparent', color: '#1E2421' }
                  }
                >
                  <span className="shrink-0 flex items-center justify-center" aria-hidden="true">
                    {renderNavIcon(item)}
                  </span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 shrink-0" style={{ borderTop: '1px solid #DDD5C5' }}>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-3 rounded-[12px] text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
            style={{ backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }}
          >
            <span>{t('logoutSession')}</span>
          </button>
        </div>
      </aside>

      {/* 2. MAIN CONTENT VIEWPORT */}
      <main
        className="flex-1 min-w-0 lg:ml-72 flex flex-col min-h-screen pb-20 lg:pb-0"
        style={{ backgroundColor: '#F5EEE2' }}
      >
        <header
          className="sticky top-0 min-h-20 px-4 sm:px-6 lg:px-10 py-2.5 flex justify-between items-center z-20 shrink-0 min-w-0 gap-2"
          style={{
            backgroundColor: 'rgba(245, 238, 226, 0.96)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid #DDD5C5',
          }}
        >
          <div className="flex flex-col min-w-0">
            <h1 className="sbdn-serif text-sm sm:text-base lg:text-lg font-semibold tracking-tight truncate" style={{ color: '#1E2421' }}>
              {formattedTabTitle}
            </h1>
            <p className="text-xs truncate" style={{ color: '#55605B' }}>
              {t('appName')}
            </p>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <div className="inline-flex items-center w-fit shrink-0">
              <select
                aria-label="Select language"
                onChange={handleLanguageChange}
                value={lang}
                className="notranslate w-auto max-w-[4.5rem] sm:max-w-none px-2 py-1.5 sm:px-3 sm:py-2 rounded-full text-[11px] sm:text-xs font-semibold cursor-pointer focus:outline-none"
                style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isMobile ? opt.short : opt.full}
                  </option>
                ))}
              </select>
            </div>

            <div
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{ backgroundColor: '#EDE5D5', color: '#B91C1C', border: '1px solid #DDD5C5' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#B91C1C' }} />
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
                  className="w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer"
                  style={
                    mobileProfileOpen
                      ? { backgroundColor: '#B91C1C', color: '#F5EEE2', border: '1px solid #B91C1C' }
                      : { backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }
                  }
                >
                  <ProfileIcon />
                </button>

                {mobileProfileOpen && (
                  <div
                    role="dialog"
                    aria-label="Profile details"
                    className="absolute right-0 mt-2 w-64 rounded-[14px] p-3.5 space-y-3 z-50 shadow-lg"
                    style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5' }}
                  >
                    <div className="space-y-1 min-w-0">
                      {displayName && (
                        <p className="text-xs font-semibold truncate" style={{ color: '#1E2421' }}>
                          {displayName}
                        </p>
                      )}
                      {displayEmail && (
                        <p className="text-xs truncate" style={{ color: '#55605B' }}>
                          {displayEmail}
                        </p>
                      )}
                      {showBloodGroup && (
                        <div className="pt-1">
                          <span
                            className="font-semibold text-xs px-2.5 py-0.5 rounded-full inline-block"
                            style={{ backgroundColor: '#B91C1C', color: '#F5EEE2' }}
                          >
                            {t('bloodGroup')}: <span>{user.blood_group}</span>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5" style={{ borderTop: '1px solid #DDD5C5' }}>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full py-2 px-3 rounded-[10px] text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
                        style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
                      >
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

        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto w-full space-y-6">
          {children}
        </div>
      </main>

      {/* 3. FIXED HORIZONTAL BOTTOM BAR (MOBILE ONLY, NO HORIZONTAL SCROLL) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 px-1.5 py-1.5"
        style={{
          backgroundColor: '#EDE5D5',
          borderTop: '1px solid #DDD5C5',
        }}
      >
        <div
          className="grid gap-1 w-full"
          style={{
            gridTemplateColumns: `repeat(${totalBottomSlots}, minmax(0, 1fr))`,
          }}
        >
          {safeNavItems.map((item, idx) => {
            const isActive = activeTab === item.id;
            const compactLabel = formatCompactMobileLabel(item.label, idx);

            return (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                  setMobileProfileOpen(false);
                }}
                aria-label={item.label}
                className="flex flex-col items-center justify-center gap-0.5 px-1 py-1.5 rounded-[10px] text-[10px] font-semibold transition cursor-pointer min-w-0"
                style={
                  isActive
                    ? { backgroundColor: '#B91C1C', color: '#F5EEE2', border: '1px solid #B91C1C' }
                    : { backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }
                }
              >
                {renderNavIcon(item)}
                <span className="truncate max-w-full leading-tight">{compactLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}