import React, { useState, useEffect, useRef } from 'react';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';

const BELL_STYLES = `
  .sbn-btn { position: relative; width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; cursor: pointer; border: 1px solid #E6DCCB; background: #FFFDF9; color: #A3122A; transition: border-color .2s, background-color .2s; }
  .sbn-btn:hover { border-color: #B8924F; }
  .sbn-btn[aria-expanded='true'] { background: #A3122A; border-color: #A3122A; color: #FFF8EE; }
  .sbn-btn.unread svg { transform-origin: 50% 0; animation: sbn-ring 3.5s ease-in-out infinite; }
  .sbn-badge { position: absolute; top: -4px; right: -4px; min-width: 19px; height: 19px; padding: 0 5px; border-radius: 999px; display: grid; place-items: center; font-size: 10px; font-weight: 700; background: #A3122A; color: #FFF8EE; border: 2px solid #FBF7F0; }
  .sbn-panel { position: fixed; left: 12px; right: 12px; top: 66px; z-index: 50; overflow: hidden; border-radius: 20px; border: 1px solid #E6DCCB; background: #FFFDF9; color: #1F1A19; box-shadow: 0 32px 60px -24px rgba(42,7,13,.5); animation: sbn-pop .22s ease both; }
  @media (min-width: 640px) { .sbn-panel { position: absolute; left: auto; right: 0; top: calc(100% + 12px); width: 22rem; } }
  .sbn-item { display: block; width: 100%; text-align: left; padding: 12px 14px; border: 0; border-radius: 14px; background: transparent; color: inherit; font: inherit; }
  .sbn-item.unread { background: #FCF1F0; box-shadow: inset 3px 0 0 #A3122A; cursor: pointer; }
  .sbn-item.unread:hover { background: #F9E6E5; }
  .sbn-btn:focus-visible, .sbn-item:focus-visible { outline: 2px solid #B8924F; outline-offset: 2px; }
  @keyframes sbn-ring { 0%, 80%, 100% { transform: rotate(0); } 84% { transform: rotate(14deg); } 88% { transform: rotate(-12deg); } 92% { transform: rotate(7deg); } 96% { transform: rotate(-4deg); } }
  @keyframes sbn-pop { from { opacity: 0; transform: translateY(-6px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .sbn-btn.unread svg, .sbn-panel { animation: none; } }
`;

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const { t } = useLanguage();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await API.get('/notifications');
      setNotifications(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    } catch (err) {
      toast.error(tr('markNotificationReadErrorToast', 'Failed to mark notification read.'));
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const rootRef = useRef(null);

  // UI only: close the panel on an outside click or the Escape key.
  useEffect(() => {
    if (!isOpen) return undefined;
    const onPointer = (e) => rootRef.current && !rootRef.current.contains(e.target) && setIsOpen(false);
    const onKey = (e) => e.key === 'Escape' && setIsOpen(false);
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  return (
    <div ref={rootRef} className="sm:relative shrink-0">
      <style>{BELL_STYLES}</style>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={tr('notificationsAriaLabel', 'Notifications')}
        aria-expanded={isOpen}
        className={`sbn-btn ${unreadCount > 0 ? 'unread' : ''}`}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && <span className="sbn-badge">{unreadCount}</span>}
      </button>

      {isOpen && (
        <div className="sbn-panel">
          <div className="flex justify-between items-center gap-3 px-4 py-3.5" style={{ borderBottom: '1px solid #E6DCCB' }}>
            <h3 className="sbdn-serif font-semibold text-base" style={{ fontFamily: "'Fraunces', Georgia, serif" }}>
              {tr('notificationsHeading', 'Notifications')}
            </h3>
            <span className="text-[11px] font-bold px-2.5 py-1 rounded-full" style={{ background: '#F3ECE0', color: '#7C0D1F' }}>
              <span>{unreadCount}</span> {tr('unreadSuffix', 'Unread')}
            </span>
          </div>

          <div className="max-h-[55vh] sm:max-h-80 overflow-y-auto p-2 space-y-1.5">
            {notifications.length === 0 ? (
              <p className="text-xs text-center py-10" style={{ color: '#6B605C' }}>
                {tr('noNotificationsYet', 'No notifications yet.')}
              </p>
            ) : (
              notifications.map((n) => (
                <button
                  type="button"
                  key={n.id}
                  onClick={() => !n.is_read && handleMarkAsRead(n.id)}
                  className={`sbn-item ${n.is_read ? '' : 'unread'}`}
                >
                  <span className="block font-semibold text-[13px]">{n.title}</span>
                  <span className="block text-xs mt-1 leading-relaxed" style={{ color: '#6B605C' }}>
                    {n.message}
                  </span>
                  <span className="block text-[11px] mt-1.5" style={{ color: '#8D7F79' }}>
                    {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}