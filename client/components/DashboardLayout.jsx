import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import NotificationBell from './NotificationBell';


export default function DashboardLayout({ role, user, children, activeTab, setActiveTab, navItems }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState(() => localStorage.getItem('app_lang') || 'en');
  const navigate = useNavigate();

  // Real-time WebSocket listener for geo-fenced emergency alerts
  useEffect(() => {
    if (!user || !user.id) return;

    const socketUrl = import.meta.env.DEV ? 'http://localhost:5000' : 'https://blood-donation-ztka.onrender.com';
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
            border: '1px solid #1F5C4D',
            color: '#1E2421',
          },
        }
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  // Google Translate persistence engine across tabs, clicks, and dynamic content updates
  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang');
    if (!savedLang || savedLang === 'en') return;

    const forceGoogleTranslate = () => {
      document.cookie = `googtrans=/en/${savedLang}; path=/; domain=` + document.domain;
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect && googleSelect.value !== savedLang) {
        googleSelect.value = savedLang;
        googleSelect.dispatchEvent(new Event('change'));
      }
    };

    forceGoogleTranslate();
    const t1 = setTimeout(forceGoogleTranslate, 200);
    const t2 = setTimeout(forceGoogleTranslate, 800);

    const handleTouchOrClick = () => {
      setTimeout(forceGoogleTranslate, 50);
    };

    const observer = new MutationObserver(() => {
      forceGoogleTranslate();
    });

    if (document.body) {
      observer.observe(document.body, { childList: true, subtree: true });
    }

    window.addEventListener('touchend', handleTouchOrClick, { passive: true });
    window.addEventListener('click', handleTouchOrClick, { passive: true });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      observer.disconnect();
      window.removeEventListener('touchend', handleTouchOrClick);
      window.removeEventListener('click', handleTouchOrClick);
    };
  }, [activeTab, currentLang]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const handleLanguageChange = (e) => {
    const selectedLang = e.target.value;
    localStorage.setItem('app_lang', selectedLang);
    setCurrentLang(selectedLang);

    if (selectedLang === 'en') {
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
      document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=' + document.domain + '; path=/;';
      window.location.reload();
      return;
    }

    document.cookie = `googtrans=/en/${selectedLang}; path=/; domain=` + document.domain;
    const applyGoogleTranslate = () => {
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect) {
        googleSelect.value = selectedLang;
        googleSelect.dispatchEvent(new Event('change'));
        return true;
      }
      return false;
    };

    if (!applyGoogleTranslate()) {
      const interval = setInterval(() => {
        if (applyGoogleTranslate()) {
          clearInterval(interval);
        }
      }, 30);
    }
  };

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
        .goog-te-banner-frame.skiptranslate, body > .skiptranslate { display: none !important; }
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
              className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
              </svg>
            </div>
            <div className="min-w-0">
              <h2 className="sbdn-serif font-semibold text-base leading-tight truncate" style={{ color: '#1E2421' }}>
                SBDN Network
              </h2>
              <p className="text-xs font-medium uppercase tracking-wider truncate" style={{ color: '#55605B' }}>
                {role} Portal
              </p>
            </div>
          </div>

          {user && (
            <div
              className="p-3.5 rounded-[14px] space-y-1 min-w-0"
              style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5' }}
            >
              <p className="text-xs font-semibold truncate" style={{ color: '#1E2421' }}>
                {user.hospital_name || user.name}
              </p>
              <p className="notranslate text-xs truncate" style={{ color: '#55605B' }}>
                {user.email}
              </p>
              {user.blood_group && role !== 'hospital' && (
                <div className="pt-1">
                  <span
                    className="font-semibold text-xs px-2.5 py-0.5 rounded-full inline-block"
                    style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                  >
                    Blood Type: <span className="notranslate">{user.blood_group}</span>
                  </span>
                </div>
              )}
            </div>
          )}

          <nav aria-label="Dashboard Navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-[12px] font-semibold text-xs transition cursor-pointer text-left"
                  style={
                    isActive
                      ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                      : { backgroundColor: 'transparent', color: '#1E2421' }
                  }
                >
                  <span className="text-base shrink-0" aria-hidden="true">{item.icon}</span>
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
            <span>Logout Session</span>
          </button>
        </div>
      </aside>

      {/* 2. MOBILE SIDEBAR DRAWER OVERLAY */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 lg:hidden"
          style={{ backgroundColor: 'rgba(30, 36, 33, 0.35)' }}
        />
      )}

      {/* MOBILE SLIDE-OVER DRAWER */}
      <div
        className={`fixed inset-y-0 left-0 w-72 p-6 z-50 flex flex-col justify-between transform transition-transform duration-300 ease-in-out lg:hidden ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{ backgroundColor: '#EDE5D5', borderRight: '1px solid #DDD5C5' }}
      >
        <div className="space-y-6 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="flex items-center justify-between pb-4" style={{ borderBottom: '1px solid #DDD5C5' }}>
            <div className="flex items-center gap-3">
              <div
                className="w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0"
                style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                </svg>
              </div>
              <div>
                <h2 className="sbdn-serif font-semibold text-sm" style={{ color: '#1E2421' }}>
                  SBDN Network
                </h2>
                <p className="text-xs font-medium uppercase tracking-wider" style={{ color: '#55605B' }}>
                  {role} Portal
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
              className="p-2 rounded-[10px] text-xs font-semibold cursor-pointer"
              style={{ backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }}
            >
              ✕
            </button>
          </div>

          <nav aria-label="Mobile Dashboard Navigation" className="space-y-1.5">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-[12px] font-semibold text-xs transition cursor-pointer text-left"
                  style={
                    isActive
                      ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                      : { backgroundColor: 'transparent', color: '#1E2421' }
                  }
                >
                  <span className="text-base shrink-0" aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 shrink-0" style={{ borderTop: '1px solid #DDD5C5' }}>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full py-3 rounded-[12px] text-xs font-semibold transition cursor-pointer flex items-center justify-center gap-2"
            style={{ backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }}
          >
            <span>Logout Session</span>
          </button>
        </div>
      </div>

      {/* 3. MAIN CONTENT VIEWPORT */}
      <main
        className="flex-1 min-w-0 lg:ml-72 flex flex-col min-h-screen"
        style={{ backgroundColor: '#F5EEE2' }}
      >
        <header
          className="sticky top-0 h-20 px-4 sm:px-6 lg:px-10 flex justify-between items-center z-20 shrink-0 min-w-0"
          style={{
            backgroundColor: 'rgba(245, 238, 226, 0.96)',
            backdropFilter: 'blur(12px)',
            borderBottom: '1px solid #DDD5C5',
          }}
        >
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2.5 rounded-[12px] cursor-pointer transition shrink-0"
              style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
              aria-label="Open Navigation Menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="sbdn-serif text-sm sm:text-base lg:text-lg font-semibold capitalize tracking-tight truncate" style={{ color: '#1E2421' }}>
                {activeTab.replace('-', ' ')} Control Center
              </h1>
              <p className="text-xs truncate" style={{ color: '#55605B' }}>
                Live operational sync with network infrastructure.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <select
              aria-label="Select language"
              onChange={handleLanguageChange}
              value={currentLang}
              className="notranslate px-3 py-2 rounded-full text-xs font-semibold cursor-pointer focus:outline-none"
              style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
            >
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
              <option value="om">Afaan Oromoo</option>
            </select>

            <div
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold"
              style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#1F5C4D' }} />
              <span>Online</span>
            </div>
            <NotificationBell />
          </div>
        </header>

        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto w-full space-y-6">
          {children}
        </div>
      </main>
    </div>
  );
}