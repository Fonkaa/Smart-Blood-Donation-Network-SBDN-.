import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import NotificationBell from './NotificationBell';

export default function DashboardLayout({ role, user, children, activeTab, setActiveTab, navItems }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState(() => localStorage.getItem('app_lang') || 'en');
  const navigate = useNavigate();
// 🔍 DIAGNOSTIC TRANSLATION LOGGER
  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang');
    console.log("🔍 Diagnostic: savedLang =", savedLang);
    if (!savedLang || savedLang === 'en') return;

    const googleSelect = document.querySelector('.goog-te-combo');
    console.log("🔍 Diagnostic: .goog-te-combo found?", !!googleSelect);

    if (googleSelect) {
      console.log("🔍 Diagnostic: current select value =", googleSelect.value);
      googleSelect.value = savedLang;
      googleSelect.dispatchEvent(new Event('change'));
      console.log("🔍 Diagnostic: Triggered change event to", savedLang);
    } else {
      console.warn("⚠️ Diagnostic: Google Translate select element NOT found in DOM!");
    }
  }, [activeTab]);
  // 👉 REAL-TIME WEBSOCKET LISTENER FOR GEO-FENCED EMERGENCY ALERTS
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
          <p className="font-black text-sm">{data.title}</p>
          <p className="text-xs font-medium">{data.message}</p>
        </div>,
        { 
          duration: 12000,
          position: 'top-right',
          style: { background: '#fef2f2', border: '1px solid #fca5a5', color: '#991b1b' }
        }
      );
    });

    return () => {
      socket.disconnect();
    };
  }, [user]);

  // 👉 BULLETPROOF GOOGLE TRANSLATE MOBILE PERSISTENCE ENGINE
  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang');
    if (!savedLang || savedLang === 'en') return;

    // Force Google Translate cookie & combo selection
    const forceGoogleTranslate = () => {
      document.cookie = `googtrans=/en/${savedLang}; path=/; domain=` + document.domain;
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect) {
        if (googleSelect.value !== savedLang) {
          googleSelect.value = savedLang;
          googleSelect.dispatchEvent(new Event('change'));
        }
      }
    };

    // Trigger on mount, tab changes, and UI updates
    forceGoogleTranslate();
    const t1 = setTimeout(forceGoogleTranslate, 200);
    const t2 = setTimeout(forceGoogleTranslate, 800);

    // 📱 MOBILE TOUCH FIX: Whenever a user taps a card or button on mobile, force re-translation
    const handleTouchOrClick = () => {
      setTimeout(forceGoogleTranslate, 50);
    };

    window.addEventListener('touchend', handleTouchOrClick, { passive: true });
    window.addEventListener('click', handleTouchOrClick, { passive: true });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('touchend', handleTouchOrClick);
      window.removeEventListener('click', handleTouchOrClick);
    };
  }, [activeTab]);

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const handleLanguageChange = (e) => {
    const selectedLang = e.target.value;
    localStorage.setItem('app_lang', selectedLang);
    setCurrentLang(selectedLang);
    
    if (selectedLang === 'en') {
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
      document.cookie = "googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; domain=" + document.domain + "; path=/;";
      window.location.reload();
      return;
    }

    // Set cookie and trigger translate combo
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
    <div className="min-h-screen bg-slate-50 text-slate-900 flex overflow-hidden font-sans">
      
      {/* 1. DESKTOP FIXED SIDEBAR */}
      <aside className="hidden lg:flex w-72 bg-white border-r border-slate-200/80 p-6 flex-col justify-between fixed inset-y-0 left-0 z-30 shadow-sm">
        <div className="space-y-8 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          
          <div className="flex items-center gap-3 px-2">
            <div className="w-10 h-10 bg-red-600 text-white rounded-2xl flex items-center justify-center text-xl font-black shadow-lg shadow-red-200">
              🩸
            </div>
            <div>
              <h2 className="font-black text-slate-900 text-base leading-tight">SBDN Network</h2>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{role} Portal</p>
            </div>
          </div>

          {user && (
            <div className="bg-slate-50 border border-slate-100 p-3.5 rounded-2xl space-y-1 shadow-inner">
              <p className="text-xs font-extrabold text-slate-900 truncate">{user.hospital_name || user.name}</p>
              <p className="text-[11px] text-slate-500 font-mono truncate">{user.email}</p>
              {user.blood_group && role !== 'hospital' && (
                <div className="pt-1">
                  <span className="bg-red-50 text-red-700 font-extrabold text-[10px] px-2.5 py-0.5 rounded-full border border-red-100">
                    Blood Type: <span className="notranslate">{user.blood_group}</span>
                  </span>
                </div>
              )}
            </div>
          )}

          <nav className="space-y-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-3.5 rounded-2xl font-bold text-xs transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'bg-red-600 text-white shadow-lg shadow-red-200 scale-[1.02]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-6 border-t border-slate-100 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-600 border border-slate-200 py-3 rounded-2xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2"
          >
            <span>🔒</span>
            <span>Logout Session</span>
          </button>
        </div>
      </aside>

      {/* 2. MOBILE SIDEBAR DRAWER OVERLAY */}
      {mobileMenuOpen && (
        <div 
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden transition-opacity"
        />
      )}

      {/* MOBILE SLIDE-OVER DRAWER */}
      <div className={`fixed inset-y-0 left-0 w-72 bg-white border-r border-slate-200 p-6 z-50 flex flex-col justify-between transform transition-transform duration-300 ease-in-out lg:hidden shadow-2xl ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="space-y-6 overflow-y-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-red-600 text-white rounded-xl flex items-center justify-center text-base font-black shadow-md shadow-red-200">
                🩸
              </div>
              <div>
                <h2 className="font-black text-slate-900 text-sm">SBDN Network</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{role} Portal</p>
              </div>
            </div>
            <button 
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 text-slate-500 hover:text-slate-900 rounded-xl bg-slate-100 border border-slate-200 cursor-pointer transition"
            >
              ✕
            </button>
          </div>

          <nav className="space-y-2">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-xl font-bold text-xs transition cursor-pointer ${
                    isActive
                      ? 'bg-red-600 text-white shadow-md shadow-red-200'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-base">{item.icon}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-slate-100 shrink-0">
          <button
            onClick={handleLogout}
            className="w-full bg-slate-100 text-slate-700 hover:bg-red-50 hover:text-red-600 border border-slate-200 py-3 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-2"
          >
            <span>🔒</span>
            <span>Logout Session</span>
          </button>
        </div>
      </div>

      {/* 3. MAIN CONTENT VIEWPORT */}
      <main className="flex-1 lg:ml-72 flex flex-col min-h-screen overflow-y-auto bg-slate-50 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
        
        <header className="sticky top-0 h-20 bg-white/80 backdrop-blur-xl border-b border-slate-200/80 px-4 sm:px-6 lg:px-10 flex justify-between items-center z-20 shrink-0 shadow-xs">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0 overflow-hidden">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden p-2.5 rounded-2xl bg-white text-slate-700 hover:bg-slate-100 border border-slate-200 cursor-pointer transition shadow-xs shrink-0"
              aria-label="Open Navigation Menu"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm lg:text-base font-black text-slate-900 capitalize tracking-tight truncate">
                {activeTab.replace('-', ' ')} Control Center
              </h1>
              <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                Live operational sync with network infrastructure.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* 👉 Integrated Google Translate Navbar Dropdown with Persistent Value */}
            <select
              onChange={handleLanguageChange}
              value={currentLang}
              className="px-2 sm:px-3 py-1.5 sm:py-2 bg-slate-100 border border-slate-200 rounded-xl text-[11px] sm:text-xs font-bold text-slate-700 cursor-pointer focus:outline-none"
            >
              <option value="en">English</option>
              <option value="am">አማርኛ</option>
              <option value="om">Afaan Oromoo</option>
            </select>

            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Online</span>
            </div>
            <NotificationBell />
          </div>
        </header>

        <div className="flex-1 p-4 sm:p-6 lg:p-10 max-w-7xl mx-auto w-full space-y-6">
          {children}
        </div>
      </main>

    </div>
  );
}