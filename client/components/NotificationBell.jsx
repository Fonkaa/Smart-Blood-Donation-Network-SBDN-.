import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import API from '../services/api';

export default function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000); // Poll every 10s
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await API.get('/notifications');
      setNotifications(res.data);
    } catch (err) {
      console.error('Failed to load notifications', err);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await API.put(`/notifications/${id}/read`);
      setNotifications(notifications.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      toast.error('Failed to mark notification read.');
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="relative">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="relative bg-slate-100 p-2.5 rounded-2xl hover:bg-slate-200 transition cursor-pointer border border-slate-200/60"
      >
        🔔
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-600 text-white text-[10px] font-black w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-xs">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 bg-white rounded-3xl shadow-xl border border-slate-200 p-4 z-50 space-y-3">
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <h3 className="font-extrabold text-slate-900 text-sm">Notifications</h3>
            <span className="text-[11px] font-bold text-slate-400">{unreadCount} Unread</span>
          </div>

          {/* Hidden scrollbar container */}
          <div className="max-h-72 overflow-y-auto space-y-2 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No notifications yet.</p>
            ) : (
              <div>
                {notifications.map((n) => (
                  <div 
                    key={n.id} 
                    onClick={() => !n.is_read && handleMarkAsRead(n.id)}
                    className={`p-3 rounded-2xl border transition cursor-pointer mb-2 ${n.is_read ? 'bg-slate-50 border-slate-100 opacity-75' : 'bg-red-50/50 border-red-100'}`}
                  >
                    <div className="flex justify-between items-start">
                      <h4 className="font-bold text-slate-800 text-xs">{n.title}</h4>
                      {!n.is_read && <span className="w-2 h-2 bg-red-600 rounded-full shrink-0"></span>}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">{n.message}</p>
                    <p className="text-[10px] text-slate-400 mt-1">{new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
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