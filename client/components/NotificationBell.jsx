import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import API from '../services/api';
import { useLanguage } from '../context/LanguageContext';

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

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-label={tr('notificationsAriaLabel', 'Notifications')}
        aria-expanded={isOpen}
        className="relative p-2.5 rounded-[12px] transition cursor-pointer inline-flex items-center justify-center"
        style={{
          backgroundColor: '#EDE5D5',
          color: '#1F5C4D',
          border: '1px solid #DDD5C5',
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span
            className="absolute -top-1 -right-1 text-xs font-semibold w-5 h-5 rounded-full flex items-center justify-center"
            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2', border: '2px solid #F5EEE2' }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          className="absolute right-0 mt-3 w-80 p-4 z-50 space-y-3"
          style={{
            backgroundColor: '#EDE5D5',
            border: '1px solid #DDD5C5',
            borderRadius: '18px',
            color: '#1E2421',
          }}
        >
          <div className="flex justify-between items-center pb-2" style={{ borderBottom: '1px solid #DDD5C5' }}>
            <h3 className="sbdn-serif font-semibold text-sm" style={{ color: '#1E2421' }}>
              {tr('notificationsHeading', 'Notifications')}
            </h3>
            <span className="text-xs font-medium" style={{ color: '#55605B' }}>
              <span>{unreadCount}</span> {tr('unreadSuffix', 'Unread')}
            </span>
          </div>

          <div className="max-h-72 overflow-y-auto space-y-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {notifications.length === 0 ? (
              <p className="text-xs text-center py-6" style={{ color: '#55605B' }}>
                {tr('noNotificationsYet', 'No notifications yet.')}
              </p>
            ) : (
              <div>
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => !n.is_read && handleMarkAsRead(n.id)}
                    className="p-3 rounded-[14px] transition cursor-pointer mb-2"
                    style={
                      n.is_read
                        ? { backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', opacity: 0.75 }
                        : { backgroundColor: '#F5EEE2', border: '1px solid #1F5C4D' }
                    }
                  >
                    <div className="flex justify-between items-start gap-2">
                      <h4 className="font-semibold text-xs" style={{ color: '#1E2421' }}>
                        {n.title}
                      </h4>
                      {!n.is_read && (
                        <span
                          className="w-2 h-2 rounded-full shrink-0 mt-1"
                          style={{ backgroundColor: '#1F5C4D' }}
                        />
                      )}
                    </div>
                    <p className="text-xs mt-1" style={{ color: '#55605B' }}>
                      {n.message}
                    </p>
                    <p className="text-xs mt-1" style={{ color: '#55605B' }}>
                      {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}