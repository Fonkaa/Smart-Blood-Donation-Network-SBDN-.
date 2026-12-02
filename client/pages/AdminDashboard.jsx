import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import { socket } from '../services/socket';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COOLDOWN_DAYS_MS = 56 * 24 * 60 * 60 * 1000;

function parseValidDate(val) {
  if (!val) return null;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getDonorAvailabilityStatus(donorUser) {
  if (!donorUser) return 'Active';

  const now = new Date();

  const explicitEnd =
    parseValidDate(donorUser.next_eligible_date) ||
    parseValidDate(donorUser.cooldown_until) ||
    parseValidDate(donorUser.cooldown_end_date) ||
    parseValidDate(donorUser.eligible_date);

  if (explicitEnd && explicitEnd > now) {
    return 'In Rest';
  }

  const lastDonation =
    parseValidDate(donorUser.last_donation_date) ||
    parseValidDate(donorUser.last_donated_at) ||
    parseValidDate(donorUser.last_donation);

  if (lastDonation) {
    const day56 = new Date(lastDonation.getTime() + COOLDOWN_DAYS_MS);
    if (day56 > now) {
      return 'In Rest';
    }
  }

  const statusText = String(
    donorUser.availability_status ?? donorUser.donor_status ?? donorUser.status ?? ''
  )
    .trim()
    .toLowerCase();

  if (
    donorUser.is_available === false ||
    donorUser.on_cooldown === true ||
    statusText === 'resting' ||
    statusText === 'in rest' ||
    statusText === 'cooldown' ||
    statusText === 'unavailable'
  ) {
    return 'In Rest';
  }

  return 'Active';
}

function toDateKey(dateInput) {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDateSeries(requests, rangeDays = 7) {
  const countsByDate = {};
  (Array.isArray(requests) ? requests : []).forEach((req) => {
    const key = toDateKey(req.created_at || req.createdAt || req.date);
    if (key) {
      countsByDate[key] = (countsByDate[key] || 0) + 1;
    }
  });

  if (rangeDays === 'all') {
    const allKeys = Object.keys(countsByDate).sort();
    return allKeys.map((date) => ({
      date,
      requests: countsByDate[date] || 0,
    }));
  }

  const days = Number(rangeDays) || 7;
  const series = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = toDateKey(d);
    series.push({
      date: key,
      requests: countsByDate[key] || 0,
    });
  }

  return series;
}

function buildBloodTypeSeries(users, backendBloodStats) {
  if (Array.isArray(backendBloodStats) && backendBloodStats.length > 0) {
    const map = {};
    backendBloodStats.forEach((item) => {
      if (item.blood_group || item.group) {
        map[item.blood_group || item.group] = Number(item.count ?? item.total ?? 0);
      }
    });
    return BLOOD_GROUPS.map((group) => ({
      group,
      count: map[group] ?? 0,
    }));
  }

  const counts = {};
  BLOOD_GROUPS.forEach((bg) => {
    counts[bg] = 0;
  });

  (Array.isArray(users) ? users : []).forEach((u) => {
    if (u.role === 'donor' && u.blood_group) {
      const normalized = String(u.blood_group).trim().toUpperCase();
      if (Object.prototype.hasOwnProperty.call(counts, normalized)) {
        counts[normalized] += 1;
      }
    }
  });

  return BLOOD_GROUPS.map((group) => ({
    group,
    count: counts[group] || 0,
  }));
}

function useFullPageLanguageSync(deps = []) {
  useEffect(() => {
    const applyLang = (overrideLang) => {
      const savedLang = overrideLang || localStorage.getItem('app_lang');
      if (!savedLang || savedLang === 'en') return;

      const forceTranslate = () => {
        const googleSelect = document.querySelector('.goog-te-combo');
        if (googleSelect) {
          if (googleSelect.value !== savedLang) {
            googleSelect.value = savedLang;
            googleSelect.dispatchEvent(new Event('change'));
          }
          return true;
        }
        return false;
      };

      forceTranslate();
      const timers = [150, 400, 800, 1400].map((ms) => setTimeout(forceTranslate, ms));

      const observer = new MutationObserver(() => {
        forceTranslate();
      });

      if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
      }

      return () => {
        timers.forEach(clearTimeout);
        observer.disconnect();
      };
    };

    const cleanup = applyLang();
    const onCustomLang = (e) => applyLang(e?.detail?.lang);
    const onStorage = (e) => {
      if (e.key === 'app_lang') applyLang(e.newValue);
    };

    window.addEventListener('sbdn-language-change', onCustomLang);
    window.addEventListener('storage', onStorage);

    return () => {
      if (cleanup) cleanup();
      window.removeEventListener('sbdn-language-change', onCustomLang);
      window.removeEventListener('storage', onStorage);
    };
  }, deps);
}

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({
    totalDonors: 0,
    totalHospitals: 0,
    totalRequests: 0,
    activeRequests: 0,
    totalDonationsCompleted: 0,
  });
  const [users, setUsers] = useState([]);
  const [requests, setRequests] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [backendBloodStats, setBackendBloodStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [roleFilter, setRoleFilter] = useState('all');
  const [dateRange, setDateRange] = useState('7');
  const navigate = useNavigate();

  useFullPageLanguageSync([activeTab, roleFilter, users, leaderboard, requests]);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    if (!storedUser || storedUser.role !== 'admin') {
      navigate('/login');
      return;
    }
    setUser(storedUser);
    fetchAdminData();

    socket.on('new_emergency_broadcast', () => {
      fetchAdminData();
    });
    socket.on('donor_responded', () => {
      fetchAdminData();
    });
    socket.on('leaderboard_updated', () => {
      fetchAdminData();
    });

    return () => {
      socket.off('new_emergency_broadcast');
      socket.off('donor_responded');
      socket.off('leaderboard_updated');
    };
  }, [navigate]);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, leaderRes, requestsRes] = await Promise.allSettled([
        API.get('/admin/stats'),
        API.get('/admin/users'),
        API.get('/donor/leaderboard'),
        API.get('/blood/requests'),
      ]);

      const rawUsers =
        usersRes.status === 'fulfilled' && Array.isArray(usersRes.value.data)
          ? usersRes.value.data
          : [];
      const fetchedLeaderboard =
        leaderRes.status === 'fulfilled' && Array.isArray(leaderRes.value.data)
          ? leaderRes.value.data
          : [];

      const leaderById = new Map();
      const leaderByEmail = new Map();
      fetchedLeaderboard.forEach((entry) => {
        if (entry.id !== undefined && entry.id !== null) leaderById.set(String(entry.id), entry);
        if (entry.email) leaderByEmail.set(String(entry.email).toLowerCase(), entry);
      });

      const fetchedUsers = rawUsers.map((u) => {
        const match =
          leaderById.get(String(u.id)) ||
          (u.email ? leaderByEmail.get(String(u.email).toLowerCase()) : null);
        return match
          ? {
              ...match,
              ...u,
              next_eligible_date: u.next_eligible_date || match.next_eligible_date,
              last_donation_date: u.last_donation_date || match.last_donation_date,
            }
          : u;
      });

      setUsers(fetchedUsers);

      const fetchedRequests =
        requestsRes.status === 'fulfilled' && Array.isArray(requestsRes.value.data)
          ? requestsRes.value.data
          : [];
      setRequests(fetchedRequests);
      setLeaderboard(fetchedLeaderboard);

      const donorCount = fetchedUsers.filter((u) => u.role === 'donor').length;
      const hospitalCount = fetchedUsers.filter((u) => u.role === 'hospital').length;
      const activeReqCount = fetchedRequests.filter(
        (r) =>
          !r.status ||
          String(r.status).toLowerCase() === 'active' ||
          String(r.status).toLowerCase() === 'open'
      ).length;

      if (statsRes.status === 'fulfilled' && statsRes.value.data) {
        const s = statsRes.value.data;
        setStats({
          totalDonors: Number(s.totalDonors ?? donorCount),
          totalHospitals: Number(s.totalHospitals ?? hospitalCount),
          totalRequests: Number(s.totalRequests ?? fetchedRequests.length),
          activeRequests: Number(s.activeRequests ?? activeReqCount),
          totalDonationsCompleted: Number(s.totalDonationsCompleted ?? 0),
        });
        if (Array.isArray(s.bloodGroupCounts)) {
          setBackendBloodStats(s.bloodGroupCounts);
        } else if (Array.isArray(s.bloodDistribution)) {
          setBackendBloodStats(s.bloodDistribution);
        } else {
          setBackendBloodStats(null);
        }
      } else {
        setStats({
          totalDonors: donorCount,
          totalHospitals: hospitalCount,
          totalRequests: fetchedRequests.length,
          activeRequests: activeReqCount,
          totalDonationsCompleted: 0,
        });
        setBackendBloodStats(null);
      }
    } catch (err) {
      console.error('Failed to load admin dashboard data', err);
      toast.error('Failed to load live dashboard data from database.');
    } finally {
      setLoading(false);
    }
  };

  const dailyRequestChartData = useMemo(
    () => buildDateSeries(requests, dateRange),
    [requests, dateRange]
  );

  const registeredBloodTypeData = useMemo(
    () => buildBloodTypeSeries(users, backendBloodStats),
    [users, backendBloodStats]
  );

  const roleCounts = useMemo(() => {
    return {
      all: users.length,
      donor: users.filter((u) => u.role === 'donor').length,
      hospital: users.filter((u) => u.role === 'hospital').length,
      admin: users.filter((u) => u.role === 'admin').length,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'all') return users;
    return users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  const handleDeleteUser = async (id) => {
    if (!window.confirm('Are you sure you want to delete this user?')) return;
    try {
      await API.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      toast.success('User deleted successfully.');
    } catch (err) {
      toast.error('Failed to delete user.');
    }
  };

  const handleToggleVerification = async (id, currentStatus) => {
    try {
      await API.put(`/admin/verify-hospital/${id}`, { is_verified: !currentStatus });
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, is_verified: !currentStatus } : u))
      );
      toast.success('Hospital verification status updated successfully.');
    } catch (err) {
      toast.error('Failed to update hospital verification status.');
    }
  };

  const handlePrintPDFReport = async () => {
    try {
      let backendSummary = null;
      try {
        const res = await API.get('/reports/system-report');
        backendSummary = res.data?.summary || null;
      } catch {
        backendSummary = null;
      }

      const generatedAt = new Date().toLocaleString();
      const totalDonorsReport = backendSummary?.total_donors ?? stats.totalDonors;
      const totalHospitalsReport = backendSummary?.total_hospitals ?? stats.totalHospitals;
      const totalRequestsReport = backendSummary?.total_requests ?? stats.totalRequests;
      const totalCommitmentsReport =
        backendSummary?.total_commitments ?? stats.totalDonationsCompleted;

      const dateRowsHtml = dailyRequestChartData
        .map(
          (row) => `
          <tr>
            <td>${row.date}</td>
            <td>${row.requests}</td>
          </tr>
        `
        )
        .join('');

      const bloodRowsHtml = registeredBloodTypeData
        .map(
          (row) => `
          <tr>
            <td><b>${row.group}</b></td>
            <td>${row.count}</td>
          </tr>
        `
        )
        .join('');

      const usersRowsHtml = users
        .map((u) => {
          const donorState = getDonorAvailabilityStatus(u);
          const statusCell =
            u.role === 'hospital'
              ? u.is_verified
                ? 'Verified Active'
                : 'Pending Verification'
              : u.role === 'donor'
              ? donorState
              : 'N/A';

          return `
          <tr>
            <td>${u.hospital_name || u.name || 'N/A'}</td>
            <td style="text-transform: capitalize;">${u.role || 'N/A'}</td>
            <td>${u.email || 'N/A'}</td>
            <td>${u.role === 'donor' ? (u.blood_group || 'N/A') : `License: ${u.license_number || 'N/A'}`}</td>
            <td>${statusCell}</td>
          </tr>
        `;
        })
        .join('');

      const leaderboardRowsHtml = leaderboard
        .map(
          (d, idx) => `
          <tr>
            <td>#${d.rank ?? idx + 1}</td>
            <td>${d.name || 'N/A'}</td>
            <td>${d.blood_group || 'N/A'}</td>
            <td>${d.statusTitle || d.current_badge || 'N/A'}</td>
            <td>${d.reward_points ?? 0}</td>
            <td>${d.total_donations ?? 0}</td>
          </tr>
        `
        )
        .join('');

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Pop-up blocked. Please allow pop-ups to print the report.');
        return;
      }

      printWindow.document.write(`
        <html>
          <head>
            <title>SBDN Full System Audit Report</title>
            <style>
              body { font-family: Arial, sans-serif; color: #1E2421; padding: 28px; line-height: 1.45; }
              h1 { color: #1F5C4D; text-align: center; font-size: 22px; margin-bottom: 4px; }
              h2 { text-align: center; font-size: 13px; color: #55605B; margin-top: 0; margin-bottom: 24px; }
              .meta { font-size: 12px; color: #55605B; margin-bottom: 20px; }
              .section-title { font-size: 15px; font-weight: bold; color: #1E2421; margin-top: 24px; margin-bottom: 10px; border-bottom: 2px solid #1F5C4D; padding-bottom: 4px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 12px; }
              th, td { border: 1px solid #DDD5C5; padding: 7px 10px; text-align: left; }
              th { background-color: #EDE5D5; color: #1E2421; font-weight: bold; }
            </style>
          </head>
          <body>
            <h1>SMART BLOOD DONATION NETWORK (SBDN)</h1>
            <h2>Complete Dashboard System Audit &amp; Analytics Report</h2>
            <div class="meta"><strong>Generated On:</strong> ${generatedAt}</div>

            <div class="section-title">1. Dashboard Overview Metrics</div>
            <table>
              <tr><th>Metric</th><th>Value</th></tr>
              <tr><td>Total Registered Donors</td><td>${totalDonorsReport}</td></tr>
              <tr><td>Registered Hospitals</td><td>${totalHospitalsReport}</td></tr>
              <tr><td>Total Emergency Requests</td><td>${totalRequestsReport}</td></tr>
              <tr><td>Active Emergency Broadcasts</td><td>${stats.activeRequests}</td></tr>
              <tr><td>Total Donor Commitments / Fulfillments</td><td>${totalCommitmentsReport}</td></tr>
            </table>

            <div class="section-title">2. Emergency Requests by Date (${dateRange === 'all' ? 'All Dates' : `Last ${dateRange} Days`})</div>
            <table>
              <tr><th>Date</th><th>Emergency Requests</th></tr>
              ${dateRowsHtml || '<tr><td colspan="2">No emergency requests recorded.</td></tr>'}
            </table>

            <div class="section-title">3. Registered Blood Type Distribution</div>
            <table>
              <tr><th>Blood Group</th><th>Registered Donors</th></tr>
              ${bloodRowsHtml}
            </table>

            <div class="section-title">4. User Directory &amp; Hospital Verification (${users.length} Accounts)</div>
            <table>
              <tr><th>Name / Entity</th><th>Role</th><th>Email</th><th>Blood Group / License</th><th>Status (Active / In Rest / Verification)</th></tr>
              ${usersRowsHtml || '<tr><td colspan="5">No users found.</td></tr>'}
            </table>

            <div class="section-title">5. Donor Impact Leaderboard (${leaderboard.length} Entries)</div>
            <table>
              <tr><th>Rank</th><th>Donor Name</th><th>Blood Group</th><th>Standing / Badge</th><th>Points</th><th>Donations</th></tr>
              ${leaderboardRowsHtml || '<tr><td colspan="6">No leaderboard entries available.</td></tr>'}
            </table>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 400);
      toast.success('Full dashboard report prepared for printing!');
    } catch (err) {
      console.error('Failed to generate PDF report:', err);
      toast.error('Failed to generate full dashboard report.');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Dashboard Overview & Charts', icon: '📊' },
    { id: 'users', label: `User Directory (${users.length})`, icon: '👥' },
    { id: 'leaderboard', label: 'Donor Leaderboard', icon: '🏆' },
    { id: 'reports', label: 'System Audit Reports', icon: '📥' },
  ];

  if (!user) return null;

  return (
    <DashboardLayout
      role="admin"
      user={user}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      navItems={navItems}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
        .sbdn-dash {
          color: #1E2421;
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          min-width: 0;
          width: 100%;
        }
        .sbdn-serif { font-family: 'Fraunces', Georgia, serif; }
        .sbdn-card {
          background-color: #EDE5D5;
          border: 1px solid #DDD5C5;
          border-radius: 18px;
          min-width: 0;
        }
        .sbdn-subcard {
          background-color: #F5EEE2;
          border: 1px solid #DDD5C5;
          border-radius: 14px;
          min-width: 0;
        }
      `}</style>

      <div className="sbdn-dash">
        {activeTab === 'overview' && (
          <div className="space-y-6 min-w-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              <div className="sbdn-card p-5 sm:p-6 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#55605B' }}>
                  Total Donors
                </p>
                <p className="notranslate sbdn-serif text-2xl sm:text-3xl font-semibold" style={{ color: '#1F5C4D' }}>
                  {stats.totalDonors}
                </p>
                <p className="text-xs font-medium" style={{ color: '#55605B' }}>
                  Registered Donors in Database
                </p>
              </div>

              <div className="sbdn-card p-5 sm:p-6 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#55605B' }}>
                  Hospitals
                </p>
                <p className="notranslate sbdn-serif text-2xl sm:text-3xl font-semibold" style={{ color: '#1F5C4D' }}>
                  {stats.totalHospitals}
                </p>
                <p className="text-xs font-medium" style={{ color: '#55605B' }}>
                  Registered Hospital Nodes
                </p>
              </div>

              <div className="sbdn-card p-5 sm:p-6 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#55605B' }}>
                  Active Broadcasts
                </p>
                <p className="notranslate sbdn-serif text-2xl sm:text-3xl font-semibold" style={{ color: '#1F5C4D' }}>
                  {stats.activeRequests}
                </p>
                <p className="text-xs font-medium" style={{ color: '#55605B' }}>
                  Live Urgent Calls
                </p>
              </div>

              <div className="sbdn-card p-5 sm:p-6 space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#55605B' }}>
                  Commitments
                </p>
                <p className="notranslate sbdn-serif text-2xl sm:text-3xl font-semibold" style={{ color: '#1F5C4D' }}>
                  {stats.totalDonationsCompleted}
                </p>
                <p className="text-xs font-medium" style={{ color: '#55605B' }}>
                  Completed Donations
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="sbdn-card p-5 sm:p-6 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="sbdn-serif font-semibold text-base sm:text-lg" style={{ color: '#1E2421' }}>
                      Emergency Requests by Date
                    </h3>
                    <p className="text-xs" style={{ color: '#55605B' }}>
                      Live database counts per date (0 when no requests exist on a date).
                    </p>
                  </div>
                  <select
                    aria-label="Date range filter"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value)}
                    className="notranslate px-3 py-1.5 rounded-[10px] text-xs font-semibold cursor-pointer self-start sm:self-auto shrink-0"
                    style={{ backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }}
                  >
                    <option value="7">Last 7 Days</option>
                    <option value="14">Last 14 Days</option>
                    <option value="all">All Recorded Dates</option>
                  </select>
                </div>

                <div className="h-64 sm:h-72 w-full min-w-0 pt-3">
                  {dailyRequestChartData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs" style={{ color: '#55605B' }}>
                      No emergency request records in the database yet (0).
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={dailyRequestChartData}>
                        <defs>
                          <linearGradient id="colorReqGreen" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#1F5C4D" stopOpacity={0.32} />
                            <stop offset="95%" stopColor="#1F5C4D" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="#DDD5C5" />
                        <XAxis dataKey="date" stroke="#55605B" fontSize={11} />
                        <YAxis allowDecimals={false} stroke="#55605B" fontSize={12} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#F5EEE2',
                            borderColor: '#DDD5C5',
                            borderRadius: '12px',
                            color: '#1E2421',
                          }}
                        />
                        <Area
                          type="monotone"
                          dataKey="requests"
                          name="Requests"
                          stroke="#1F5C4D"
                          strokeWidth={3}
                          fillOpacity={1}
                          fill="url(#colorReqGreen)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              <div className="sbdn-card p-5 sm:p-6 space-y-4">
                <div className="min-w-0">
                  <h3 className="sbdn-serif font-semibold text-base sm:text-lg" style={{ color: '#1E2421' }}>
                    Registered Blood Type Counts
                  </h3>
                  <p className="text-xs" style={{ color: '#55605B' }}>
                    Live count of registered donors per blood group from the database.
                  </p>
                </div>
                <div className="h-64 sm:h-72 w-full min-w-0 pt-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={registeredBloodTypeData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#DDD5C5" />
                      <XAxis dataKey="group" stroke="#55605B" fontSize={12} />
                      <YAxis allowDecimals={false} stroke="#55605B" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#F5EEE2',
                          borderColor: '#DDD5C5',
                          borderRadius: '12px',
                          color: '#1E2421',
                        }}
                      />
                      <Bar dataKey="count" name="Registered Donors" fill="#1F5C4D" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="sbdn-card p-5 sm:p-8 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="min-w-0">
                <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                  User Directory &amp; Hospital Verification
                </h2>
                <p className="text-xs" style={{ color: '#55605B' }}>
                  Filter directory accounts by role. Donors display whether they are Active or In Rest.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: 'all', label: `All (${roleCounts.all})` },
                  { key: 'donor', label: `Donor (${roleCounts.donor})` },
                  { key: 'hospital', label: `Hospital (${roleCounts.hospital})` },
                  { key: 'admin', label: `Admin (${roleCounts.admin})` },
                ].map((tab) => {
                  const active = roleFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setRoleFilter(tab.key)}
                      className="px-3.5 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer"
                      style={
                        active
                          ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                          : { backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }
                      }
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {loading ? (
              <div className="py-8 text-center text-sm" style={{ color: '#55605B' }}>
                Loading user accounts...
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="sbdn-subcard p-8 text-center text-sm" style={{ color: '#55605B' }}>
                No {roleFilter === 'all' ? '' : `${roleFilter} `}accounts found in the database.
              </div>
            ) : (
              <div className="sbdn-scroll-x">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ borderBottom: '1px solid #DDD5C5', color: '#55605B' }}
                    >
                      <th className="py-3 px-4">Name / Entity</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Email</th>
                      <th className="py-3 px-4">Blood / Details</th>
                      <th className="py-3 px-4">Status / Verification</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm">
                    {filteredUsers.map((u) => {
                      const donorState = getDonorAvailabilityStatus(u);

                      return (
                        <tr key={u.id} style={{ borderBottom: '1px solid #DDD5C5' }}>
                          <td className="py-3.5 px-4 font-semibold" style={{ color: '#1E2421' }}>
                            {u.hospital_name || u.name}
                          </td>
                          <td className="py-3.5 px-4">
                            <span
                              className="px-2.5 py-1 rounded-full text-xs font-semibold capitalize"
                              style={{ backgroundColor: '#F5EEE2', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                            >
                              {u.role}
                            </span>
                          </td>
                          <td className="notranslate py-3.5 px-4 truncate max-w-[200px]" style={{ color: '#55605B' }}>
                            {u.email}
                          </td>
                          <td className="py-3.5 px-4" style={{ color: '#1E2421' }}>
                            {u.role === 'donor' ? (
                              <span className="notranslate font-semibold" style={{ color: '#1F5C4D' }}>
                                {u.blood_group || 'N/A'}
                              </span>
                            ) : (
                              <span className="notranslate">License: {u.license_number || 'N/A'}</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            {u.role === 'hospital' ? (
                              <span
                                className="px-2.5 py-1 rounded-full text-xs font-semibold"
                                style={
                                  u.is_verified
                                    ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                                    : { backgroundColor: '#F5EEE2', color: '#55605B', border: '1px solid #DDD5C5' }
                                }
                              >
                                {u.is_verified ? 'Verified Active' : 'Pending Verification'}
                              </span>
                            ) : u.role === 'donor' ? (
                              <span
                                className="px-2.5 py-1 rounded-full text-xs font-semibold"
                                style={
                                  donorState === 'Active'
                                    ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                                    : { backgroundColor: '#F5EEE2', color: '#55605B', border: '1px solid #DDD5C5' }
                                }
                              >
                                {donorState}
                              </span>
                            ) : (
                              <span className="text-xs" style={{ color: '#55605B' }}>
                                N/A
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                            {u.role === 'hospital' && (
                              <button
                                type="button"
                                onClick={() => handleToggleVerification(u.id, u.is_verified)}
                                className="px-3 py-1.5 rounded-[10px] text-xs font-semibold transition cursor-pointer"
                                style={
                                  u.is_verified
                                    ? { backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }
                                    : { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                                }
                              >
                                {u.is_verified ? 'Revoke' : 'Verify'}
                              </button>
                            )}
                            {u.role !== 'admin' && (
                              <button
                                type="button"
                                onClick={() => handleDeleteUser(u.id)}
                                className="px-3 py-1.5 rounded-[10px] text-xs font-semibold transition cursor-pointer"
                                style={{ backgroundColor: '#F5EEE2', color: '#17463A', border: '1px solid #DDD5C5' }}
                              >
                                Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="sbdn-card p-5 sm:p-8 space-y-6">
            <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
              Donor Impact Leaderboard
            </h2>
            {leaderboard.length === 0 ? (
              <div className="py-12 text-center text-sm" style={{ color: '#55605B' }}>
                No donor records available for leaderboard ranking.
              </div>
            ) : (
              <div className="space-y-3">
                {leaderboard.map((donor) => (
                  <div
                    key={donor.id}
                    className="sbdn-subcard p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div
                        className="notranslate sbdn-serif w-10 h-10 rounded-[12px] flex items-center justify-center font-semibold text-sm shrink-0"
                        style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                      >
                        #{donor.rank}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold text-sm" style={{ color: '#1E2421' }}>
                            {donor.name}
                          </h4>
                          <span
                            className="notranslate font-semibold text-xs px-2.5 py-0.5 rounded-full"
                            style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                          >
                            {donor.blood_group}
                          </span>
                          <span
                            className="font-semibold text-xs px-2.5 py-0.5 rounded-full"
                            style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
                          >
                            {donor.statusTitle}
                          </span>
                        </div>
                        <p className="text-xs italic mt-0.5" style={{ color: '#55605B' }}>
                          &ldquo;{donor.motivationalComment}&rdquo;
                        </p>
                      </div>
                    </div>
                    <div
                      className="text-left sm:text-right w-full sm:w-auto flex sm:flex-col justify-between pt-2 sm:pt-0 shrink-0"
                      style={{ borderTop: '1px solid #DDD5C5' }}
                    >
                      <p className="notranslate text-sm font-semibold" style={{ color: '#1F5C4D' }}>
                        {donor.reward_points} pts
                      </p>
                      <p className="notranslate text-xs font-medium" style={{ color: '#55605B' }}>
                        {donor.total_donations} Donations
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="sbdn-card p-6 sm:p-10 text-center space-y-4 max-w-2xl mx-auto">
            <div
              className="w-14 h-14 rounded-[14px] flex items-center justify-center mx-auto"
              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
            </div>
            <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
              Download Official System Audit &amp; Analytics Report
            </h2>
            <p className="text-xs max-w-md mx-auto leading-relaxed" style={{ color: '#55605B' }}>
              Prints all information found on the dashboard: overview metrics, date-based emergency requests, registered blood type counts, user directory (including donor Active / In Rest status) &amp; hospital verification status, and donor leaderboard.
            </p>
            <button
              type="button"
              onClick={handlePrintPDFReport}
              className="w-full sm:w-auto px-6 py-3 rounded-[12px] text-xs font-semibold transition cursor-pointer inline-block"
              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
            >
              Download / Print Full Dashboard Report
            </button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}