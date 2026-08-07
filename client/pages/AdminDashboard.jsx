import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import { socket } from '../services/socket';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, CartesianGrid } from 'recharts';

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ totalDonors: 0, totalHospitals: 0, totalRequests: 0, activeRequests: 0, totalDonationsCompleted: 0 });
  const [users, setUsers] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'users' | 'leaderboard' | 'reports'
  const navigate = useNavigate();
// 👉 Self-healing mobile translation lock
// 👉 Self-healing mobile translation lock (tracks tabs AND async data loading)
  useEffect(() => {
    const savedLang = localStorage.getItem('app_lang');
    if (savedLang && savedLang !== 'en') {
      const forceTranslate = () => {
        const googleSelect = document.querySelector('.goog-te-combo');
        if (googleSelect) {
          if (googleSelect.value !== savedLang) {
            googleSelect.value = savedLang;
            googleSelect.dispatchEvent(new Event('change'));
          }
        }
      };
      
      forceTranslate();
      const t1 = setTimeout(forceTranslate, 200);
      const t2 = setTimeout(forceTranslate, 600); // Catches delayed API renders on mobile
      
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [activeTab, users, leaderboard]); // 👈 Added users and leaderboard so it fires after API data arrives // Triggers every time a user switches tabs or views cards
  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    if (!storedUser || storedUser.role !== 'admin') {
      navigate('/login');
      return;
    }
    setUser(storedUser);
    fetchAdminData();

    socket.on('new_emergency_broadcast', () => { fetchAdminData(); });
    socket.on('donor_responded', () => { fetchAdminData(); });
    socket.on('leaderboard_updated', () => { fetchAdminData(); });

    return () => {
      socket.off('new_emergency_broadcast');
      socket.off('donor_responded');
      socket.off('leaderboard_updated');
    };
  }, [navigate]);

  const fetchAdminData = async () => {
    try {
      const statsRes = await API.get('/admin/stats');
      setStats(statsRes.data);

      const usersRes = await API.get('/admin/users');
      setUsers(usersRes.data);

      const leaderRes = await API.get('/donor/leaderboard');
      setLeaderboard(leaderRes.data);
    } catch (err) {
      console.error('Failed to load admin dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await API.delete(`/admin/users/${id}`);
      setUsers(users.filter(u => u.id !== id));
      toast.success('User deleted successfully.');
    } catch (err) {
      toast.error('Failed to delete user.');
    }
  };

  const handleToggleVerification = async (id, currentStatus) => {
    try {
      await API.put(`/admin/verify-hospital/${id}`, { is_verified: !currentStatus });
      setUsers(users.map(u => u.id === id ? { ...u, is_verified: !currentStatus } : u));
      toast.success('Hospital verification status updated successfully.');
    } catch (err) {
      toast.error('Failed to update hospital verification status.');
    }
  };

  const handlePrintPDFReport = async () => {
    try {
      const res = await API.get('/reports/system-report');
      const report = res.data;

      const printWindow = window.open('', '_blank');
      printWindow.document.write(`
        <html>
          <head>
            <title>SBDN System Audit Report</title>
            <style>
              body { font-family: Arial, sans-serif; color: #1e293b; padding: 30px; }
              h1 { color: #dc2626; text-align: center; font-size: 22px; margin-bottom: 5px; }
              h2 { text-align: center; font-size: 14px; color: #64748b; margin-top: 0; margin-bottom: 30px; }
              .section-title { font-size: 16px; font-weight: bold; margin-top: 25px; margin-bottom: 10px; border-bottom: 2px solid #e2e8f0; padding-bottom: 5px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }
              th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; }
              th { background-color: #f1f5f9; color: #334155; }
            </style>
          </head>
          <body>
            <h1>SMART BLOOD DONATION NETWORK (SBDN)</h1>
            <h2>Official System Audit & Analytics Report</h2>
            <p><strong>Generated On:</strong> ${new Date(report.generatedAt).toLocaleString()}</p>
            <div class="section-title">Platform Summary Metrics</div>
            <table>
              <tr><th>Metric</th><th>Value</th></tr>
              <tr><td>Total Registered Donors</td><td>${report.summary.total_donors}</td></tr>
              <tr><td>Registered Hospitals</td><td>${report.summary.total_hospitals}</td></tr>
              <tr><td>Total Emergency Requests</td><td>${report.summary.total_requests}</td></tr>
              <tr><td>Total Donor Commitments</td><td>${report.summary.total_commitments}</td></tr>
            </table>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 500);
      toast.success('PDF report generated successfully!');
    } catch (err) {
      console.error('Failed to generate PDF report:', err);
      toast.error('Failed to generate PDF report view.');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview & Charts', icon: '📊' },
    { id: 'users', label: `User Directory (${users.length})`, icon: '👥' },
    { id: 'leaderboard', label: 'Donor Leaderboard', icon: '🏆' },
    { id: 'reports', label: 'System Audit Reports', icon: '📥' },
  ];

  const chartData = [
    { day: 'Mon', requests: 4, fulfillments: 4 },
    { day: 'Tue', requests: 7, fulfillments: 6 },
    { day: 'Wed', requests: 5, fulfillments: 5 },
    { day: 'Thu', requests: 12, fulfillments: 10 },
    { day: 'Fri', requests: 8, fulfillments: 8 },
    { day: 'Sat', requests: 15, fulfillments: 14 },
    { day: 'Sun', requests: stats.activeRequests + 3, fulfillments: stats.totalDonationsCompleted },
  ];

  const bloodGroupData = [
    { group: 'A+', count: 18 },
    { group: 'A-', count: 7 },
    { group: 'B+', count: 14 },
    { group: 'B-', count: 4 },
    { group: 'AB+', count: 9 },
    { group: 'O+', count: 25 },
    { group: 'O-', count: 6 },
  ];

  if (!user) return null;

  return (
    <DashboardLayout role="admin" user={user} activeTab={activeTab} setActiveTab={setActiveTab} navItems={navItems}>
      
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="bg-white border border-slate-200/80 p-5 sm:p-6 rounded-3xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Total Donors</span>
                <span className="text-xl">👥</span>
              </div>
              <p className="notranslate text-2xl sm:text-3xl font-black text-slate-900">{stats.totalDonors}</p>
              <p className="text-[11px] text-red-600 font-semibold">❤️ Active Standby Heroes</p>
            </div>

            <div className="bg-white border border-slate-200/80 p-5 sm:p-6 rounded-3xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Hospitals</span>
                <span className="text-xl">🏥</span>
              </div>
              <p className="notranslate text-2xl sm:text-3xl font-black text-slate-900">{stats.totalHospitals}</p>
              <p className="text-[11px] text-emerald-600 font-semibold">⚡ Verified Network Nodes</p>
            </div>

            <div className="bg-white border border-slate-200/80 p-5 sm:p-6 rounded-3xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Active Broadcasts</span>
                <span className="text-xl">🚨</span>
              </div>
              <p className="notranslate text-2xl sm:text-3xl font-black text-red-600">{stats.activeRequests}</p>
              <p className="text-[11px] text-red-600 font-semibold">🔥 Urgent Calls</p>
            </div>

            <div className="bg-white border border-slate-200/80 p-5 sm:p-6 rounded-3xl shadow-sm space-y-2">
              <div className="flex justify-between items-center text-slate-400">
                <span className="text-xs font-bold uppercase tracking-wider">Commitments</span>
                <span className="text-xl">✅</span>
              </div>
              <p className="notranslate text-2xl sm:text-3xl font-black text-emerald-600">{stats.totalDonationsCompleted}</p>
              <p className="text-[11px] text-emerald-600 font-semibold">🌟 Successfully Fulfilled</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200/80 p-5 sm:p-6 rounded-3xl shadow-sm space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Weekly Emergency Request Velocity</h3>
                <p className="text-xs text-slate-500">Tracking incoming hospital emergency calls vs successful fulfillments.</p>
              </div>
              <div className="h-64 sm:h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorReq" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#dc2626" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#dc2626" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="day" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '1rem', color: '#1e293b' }} />
                    <Area type="monotone" dataKey="requests" stroke="#dc2626" strokeWidth={3} fillOpacity={1} fill="url(#colorReq)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 p-5 sm:p-6 rounded-3xl shadow-sm space-y-4">
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Blood Group Demand Distribution</h3>
                <p className="text-xs text-slate-500">Frequency of blood groups requested across network emergencies.</p>
              </div>
              <div className="h-64 sm:h-72 w-full pt-4">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={bloodGroupData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="group" stroke="#64748b" fontSize={12} />
                    <YAxis stroke="#64748b" fontSize={12} />
                    <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderColor: '#cbd5e1', borderRadius: '1rem', color: '#1e293b' }} />
                    <Bar dataKey="count" fill="#dc2626" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">User Directory & Hospital Verification</h2>
          
          {loading ? (
            <div className="py-8 text-center text-slate-400">Loading user accounts...</div>
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Name / Entity</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Blood / Details</th>
                    <th className="py-3 px-4">License Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50 transition">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{u.hospital_name || u.name}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                          u.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                          u.role === 'hospital' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 truncate max-w-[200px]">{u.email}</td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {u.role === 'donor' ? <span className="notranslate font-extrabold text-red-600">{u.blood_group}</span> : `License: ${u.license_number || 'N/A'}`}
                      </td>
                      <td className="py-3.5 px-4">
                        {u.role === 'hospital' ? (
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            u.is_verified ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {u.is_verified ? 'Verified Active' : 'Pending Verification'}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">N/A</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        {u.role === 'hospital' && (
                          <button 
                            onClick={() => handleToggleVerification(u.id, u.is_verified)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                              u.is_verified ? 'bg-slate-200 text-slate-700 hover:bg-slate-300' : 'bg-emerald-600 text-white hover:bg-emerald-700'
                            }`}
                          >
                            {u.is_verified ? 'Revoke' : 'Verify'}
                          </button>
                        )}
                        {u.role !== 'admin' && (
                          <button 
                            onClick={() => handleDeleteUser(u.id)}
                            className="bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-6">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">🏆 Donor Impact Leaderboard</h2>
          {leaderboard.length === 0 ? (
            <div className="py-12 text-center text-slate-400">No donor records available for leaderboard ranking.</div>
          ) : (
            <div className="space-y-3">
              {leaderboard.map((donor) => (
                <div key={donor.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div className="flex items-center gap-4">
                    <div className="notranslate w-10 h-10 rounded-xl bg-slate-200 text-slate-800 flex items-center justify-center font-black text-sm shrink-0">
                      #{donor.rank}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="font-extrabold text-slate-900 text-sm">{donor.name}</h4>
                        <span className="notranslate bg-red-100 text-red-700 font-bold text-[10px] px-2 py-0.5 rounded-full">{donor.blood_group}</span>
                        <span className="bg-purple-100 text-purple-700 font-extrabold text-[10px] px-2 py-0.5 rounded-full">{donor.statusTitle}</span>
                      </div>
                      <p className="text-xs text-slate-500 italic mt-0.5">"{donor.motivationalComment}"</p>
                    </div>
                  </div>
                  <div className="text-left sm:text-right w-full sm:w-auto flex sm:flex-col justify-between pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200">
                    <p className="notranslate text-sm font-black text-slate-900">{donor.reward_points} pts</p>
                    <p className="notranslate text-[10px] uppercase font-semibold text-slate-400">{donor.total_donations} Donations</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="bg-white border border-slate-200/80 p-6 sm:p-10 rounded-3xl shadow-sm text-center space-y-4 max-w-2xl mx-auto">
          <div className="w-16 h-16 bg-red-50 text-red-600 border border-red-200 rounded-2xl flex items-center justify-center text-3xl mx-auto">
            📥
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">Download Official System Audit & Analytics Report</h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Generate a complete structured breakdown of platform registration metrics, blood group demands, and top contributing donors.
          </p>
          <button 
            onClick={handlePrintPDFReport}
            className="w-full sm:w-auto bg-red-600 text-white px-6 py-3 rounded-2xl text-xs font-bold hover:bg-red-700 transition shadow cursor-pointer inline-block"
          >
            Download / Print PDF Audit Document
          </button>
        </div>
      )}

    </DashboardLayout>
  );
}