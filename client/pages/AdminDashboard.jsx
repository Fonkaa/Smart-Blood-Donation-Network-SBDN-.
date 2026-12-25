import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import { socket } from '../services/socket';
import { useLanguage } from '../context/LanguageContext';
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
  if (typeof val === 'number') {
    const d = new Date(val < 1e12 ? val * 1000 : val);
    return Number.isNaN(d.getTime()) ? null : d;
  }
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

function extractRequestsArray(payload) {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== 'object') return [];
  const candidateKeys = [
    'requests',
    'data',
    'emergencies',
    'items',
    'results',
    'bloodRequests',
    'blood_requests',
  ];
  for (const key of candidateKeys) {
    if (Array.isArray(payload[key])) {
      return payload[key];
    }
  }
  return [];
}

function getRequestDateValue(req) {
  if (!req || typeof req !== 'object') return null;
  const nested = req.request || req.emergency || req.data || null;
  return (
    req.created_at ||
    req.createdAt ||
    req.requested_at ||
    req.requestedAt ||
    req.date ||
    req.timestamp ||
    req.updated_at ||
    req.updatedAt ||
    req.submitted_at ||
    req.posted_at ||
    req.created ||
    nested?.created_at ||
    nested?.createdAt ||
    nested?.requested_at ||
    nested?.date ||
    null
  );
}

function toDateKey(dateInput) {
  const d = parseValidDate(dateInput);
  if (!d) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildDateSeries(requests, rangeDays = 7) {
  const countsByDate = {};
  (Array.isArray(requests) ? requests : []).forEach((req) => {
    const key = toDateKey(getRequestDateValue(req));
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

const SBDN_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
:root {
  --sb-ivory: #FBF7F0; --sb-cream: #F3ECE0; --sb-paper: #FFFDF9;
  --sb-crimson: #A3122A; --sb-crimson-2: #7C0D1F; --sb-wine: #2A070D;
  --sb-gold: #B8924F; --sb-gold-soft: #E7D3A8;
  --sb-ink: #1F1A19; --sb-muted: #6B605C; --sb-line: #E6DCCB;
  --sb-serif: 'Fraunces', Georgia, serif;
  --sb-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --sb-shadow: 0 1px 2px rgba(42,7,13,.04), 0 12px 32px -18px rgba(42,7,13,.22);
  --sb-shadow-lg: 0 2px 4px rgba(42,7,13,.05), 0 30px 60px -28px rgba(42,7,13,.38);
}
.sbdn-serif { font-family: var(--sb-serif); }
.sbdn-btn {
  align-items: center; justify-content: center; gap: 8px; min-height: 46px;
  border-radius: 999px; border: 1px solid transparent; font-weight: 600; font-size: 14px;
  cursor: pointer; position: relative; overflow: hidden; isolation: isolate; text-align: center;
  transition: transform .2s ease, box-shadow .2s ease, background-color .2s ease, border-color .2s ease;
}
.sbdn-btn:hover:not(:disabled) { transform: translateY(-1px); }
.sbdn-btn:active:not(:disabled) { transform: translateY(0) scale(.98); }
.sbdn-btn:disabled { cursor: not-allowed; }
.sbdn-btn-primary { background: linear-gradient(135deg, #B8172F, #7C0D1F); color: #FFF8EE; box-shadow: 0 10px 22px -12px rgba(124,13,31,.75); }
.sbdn-btn-primary::after {
  content: ''; position: absolute; inset: 0; z-index: -1;
  background: linear-gradient(110deg, transparent 35%, rgba(255,236,200,.28) 50%, transparent 65%);
  transform: translateX(-110%); transition: transform .7s ease;
}
.sbdn-btn-primary:hover:not(:disabled)::after { transform: translateX(110%); }
.sbdn-btn-ghost { background: var(--sb-paper); color: var(--sb-ink); border-color: var(--sb-line); }
.sbdn-btn-ghost:hover:not(:disabled) { border-color: var(--sb-gold); }
.sbdn-btn-ivory { background: #FBF7F0; color: var(--sb-crimson-2); }
.sbdn-btn-outline-light { background: transparent; color: #FBF7F0; border-color: rgba(251,247,240,.4); }
.sbdn-btn-outline-light:hover { background: rgba(251,247,240,.08); }
.sbdn-btn-muted { background: #EBE3D5; color: var(--sb-muted); }
.sbdn-btn:focus-visible, .sbdn-focus:focus-visible, .sbdn-field:focus-visible { outline: 2px solid var(--sb-gold); outline-offset: 3px; }
.sbdn-pulse path { stroke-dasharray: 100; animation: sbdn-beat 3.6s linear infinite; }
@keyframes sbdn-beat { 0% { stroke-dashoffset: 100; } 55%, 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
.sbdn-live { width: 8px; height: 8px; border-radius: 99px; background: currentColor; display: inline-block; flex-shrink: 0; animation: sbdn-ring 1.8s ease-out infinite; }
@keyframes sbdn-ring { 0% { box-shadow: 0 0 0 0 rgba(184,23,47,.45); } 100% { box-shadow: 0 0 0 10px rgba(184,23,47,0); } }
@keyframes sbdn-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
@media (prefers-reduced-motion: reduce) {
  .sbdn-pulse path, .sbdn-live, .sbdn-in, .sbdn-in > *, .sbdn-float { animation: none !important; }
  .sbdn-btn, .sbdn-lift { transition: none !important; }
}
.sbdn-dash { color: var(--sb-ink); font-family: var(--sb-sans); min-width: 0; width: 100%; }
.sbdn-in > * { animation: sbdn-rise .5s ease both; }
.sbdn-in > *:nth-child(2) { animation-delay: .07s; }
.sbdn-in > *:nth-child(3) { animation-delay: .14s; }
.sbdn-in > *:nth-child(4) { animation-delay: .21s; }
.sbdn-hero { background: radial-gradient(120% 160% at 100% 0%, #B8172F 0%, #7C0D1F 45%, #2A070D 100%); color: #FBF7F0; border-radius: 24px; box-shadow: var(--sb-shadow-lg); border: 1px solid rgba(231,211,168,.22); }
.sbdn-card { background: var(--sb-paper); border: 1px solid var(--sb-line); border-radius: 22px; box-shadow: var(--sb-shadow); min-width: 0; }
.sbdn-subcard { background: var(--sb-ivory); border: 1px solid var(--sb-line); border-radius: 16px; min-width: 0; }
.sbdn-lift { transition: transform .25s ease, box-shadow .25s ease, border-color .25s ease; }
.sbdn-lift:hover { transform: translateY(-3px); box-shadow: var(--sb-shadow-lg); border-color: var(--sb-gold-soft); }
.sbdn-label { display: block; font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--sb-muted); }
.sbdn-field { width: 100%; min-width: 0; min-height: 46px; padding: 10px 14px; background: var(--sb-paper); border: 1px solid var(--sb-line); border-radius: 12px; font-weight: 500; color: var(--sb-ink); font-size: 16px; }
.sbdn-field:focus { border-color: var(--sb-gold); }
.sbdn-chip { display: inline-flex; align-items: center; gap: 6px; padding: 3px 11px; border-radius: 999px; font-size: 11px; font-weight: 700; letter-spacing: .04em; border: 1px solid var(--sb-line); background: var(--sb-paper); color: var(--sb-ink); }
.sbdn-chip-solid { background: var(--sb-crimson); border-color: var(--sb-crimson); color: #FFF8EE; }
.sbdn-chip-soft { background: #F8E9E9; border-color: #EFD0D0; color: var(--sb-crimson-2); }
.sbdn-empty { border: 1px dashed var(--sb-gold-soft); border-radius: 16px; background: var(--sb-ivory); color: var(--sb-muted); text-align: center; }
.sbdn-drop { width: 42px; height: 42px; flex-shrink: 0; border-radius: 50% 0 50% 50%; transform: rotate(-45deg); display: flex; align-items: center; justify-content: center; background: linear-gradient(135deg, #C21F38, #6E0A1A); color: #FFF8EE; box-shadow: 0 8px 18px -10px rgba(124,13,31,.8); }
.sbdn-drop > span { transform: rotate(45deg); font-family: var(--sb-serif); font-weight: 700; font-size: 13px; }
.sbdn-modal-bg { position: fixed; inset: 0; z-index: 100; background: rgba(42,7,13,.55); backdrop-filter: blur(6px); display: flex; align-items: flex-end; justify-content: center; padding: 16px; }
@media (min-width: 640px) { .sbdn-modal-bg { align-items: center; } }
`;

function PulseLine({ className = '', color = '#E7D3A8' }) {
  return (
    <svg className={`sbdn-pulse ${className}`} viewBox="0 0 400 40" preserveAspectRatio="none" fill="none" aria-hidden="true">
      <path pathLength="100" d="M0 22H120l10-6 8 6h18l8-18 12 34 10-22 8 6h40l10-8 10 8H400" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ConfirmModal({ title, message, confirmLabel, cancelLabel, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="sbdn-modal-bg" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="sbdn-card sbdn-in w-full max-w-md p-6"
      >
        <div className="space-y-4">
          <h3 className="sbdn-serif text-xl font-semibold">{title}</h3>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--sb-muted)' }}>{message}</p>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
            <button type="button" onClick={onCancel} className="sbdn-btn sbdn-btn-ghost inline-flex px-5">{cancelLabel}</button>
            <button type="button" autoFocus onClick={onConfirm} className="sbdn-btn sbdn-btn-primary inline-flex px-5">{confirmLabel}</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function LeaderboardList({ leaderboard, tr, highlightId }) {
  const medals = {
    1: 'linear-gradient(135deg,#F3DFA8,#B8924F)',
    2: 'linear-gradient(135deg,#F1F1F1,#A9A9B0)',
    3: 'linear-gradient(135deg,#EBC3A0,#A86B42)',
  };
  return (
    <ol className="space-y-3">
      {leaderboard.map((donor) => (
        <li
          key={donor.id}
          className="sbdn-subcard sbdn-lift p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
          style={String(donor.id) === String(highlightId) ? { borderColor: '#A3122A', background: '#FDF3F2' } : undefined}
        >
          <div className="flex items-center gap-4 min-w-0">
            <div
              className="sbdn-serif w-11 h-11 rounded-full flex items-center justify-center font-semibold text-sm shrink-0"
              style={{ background: medals[donor.rank] || '#FFFDF9', border: '1px solid #E6DCCB' }}
            >
              #{donor.rank}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h4 className="font-semibold text-sm break-words">{donor.name}</h4>
                <span className="sbdn-chip sbdn-chip-solid">{donor.blood_group}</span>
                <span className="sbdn-chip">{donor.statusTitle}</span>
              </div>
              <p className="text-xs italic mt-1 break-words" style={{ color: 'var(--sb-muted)' }}>
                &ldquo;{donor.motivationalComment}&rdquo;
              </p>
            </div>
          </div>
          <div className="w-full sm:w-auto flex sm:flex-col justify-between sm:text-right shrink-0">
            <p className="sbdn-serif text-base font-semibold" style={{ color: 'var(--sb-crimson)' }}>
              {donor.reward_points} {tr('ptsSuffix', 'pts')}
            </p>
            <p className="text-xs font-medium" style={{ color: 'var(--sb-muted)' }}>
              {donor.total_donations} {tr('donationsSuffix', 'Donations')}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

// Text from the database must never be read as HTML inside the printed report.
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
  );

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
  const [search, setSearch] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const { t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    if (!storedUser || storedUser.role !== 'admin') {
      navigate('/login');
      return;
    }
    setUser(storedUser);
    fetchAdminData();

    socket.on('new_emergency_broadcast', () => {
      fetchAdminData(true);
    });
    socket.on('donor_responded', () => {
      fetchAdminData(true);
    });
    socket.on('leaderboard_updated', () => {
      fetchAdminData(true);
    });

    return () => {
      socket.off('new_emergency_broadcast');
      socket.off('donor_responded');
      socket.off('leaderboard_updated');
    };
  }, [navigate]);

  const fetchAdminData = async (silent = false) => {
    if (!silent) setLoading(true);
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
        requestsRes.status === 'fulfilled'
          ? extractRequestsArray(requestsRes.value.data)
          : [];

      if (fetchedRequests.length === 0) {
        console.warn('[AdminDashboard] /blood/requests returned 0 items:', requestsRes);
      }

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
      toast.error(tr('adminLoadErrorToast', 'Failed to load live dashboard data from database.'));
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
    try {
      await API.delete(`/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
      toast.success(tr('userDeletedToast', 'User deleted successfully.'));
    } catch (err) {
      toast.error(tr('userDeleteErrorToast', 'Failed to delete user.'));
    }
  };

  const handleToggleVerification = async (id, currentStatus) => {
    try {
      await API.put(`/admin/verify-hospital/${id}`, { is_verified: !currentStatus });
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, is_verified: !currentStatus } : u))
      );
      toast.success(tr('hospitalVerificationUpdatedToast', 'Hospital verification status updated successfully.'));
    } catch (err) {
      toast.error(tr('hospitalVerificationErrorToast', 'Failed to update hospital verification status.'));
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
            <td>${escapeHtml(row.date)}</td>
            <td>${escapeHtml(row.requests)}</td>
          </tr>
        `
        )
        .join('');

      const bloodRowsHtml = registeredBloodTypeData
        .map(
          (row) => `
          <tr>
            <td><b>${escapeHtml(row.group)}</b></td>
            <td>${escapeHtml(row.count)}</td>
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
                ? tr('verifiedActive', 'Verified Active')
                : t('pendingVerification')
              : u.role === 'donor'
              ? donorState === 'Active'
                ? tr('statusActiveShort', 'Active')
                : tr('statusInRestShort', 'In Rest')
              : tr('notApplicableShort', 'N/A');

          return `
          <tr>
            <td>${escapeHtml(u.hospital_name || u.name || tr('notApplicableShort', 'N/A'))}</td>
            <td style="text-transform: capitalize;">${escapeHtml(u.role || tr('notApplicableShort', 'N/A'))}</td>
            <td>${escapeHtml(u.email || tr('notApplicableShort', 'N/A'))}</td>
            <td>${u.role === 'donor' ? escapeHtml(u.blood_group || tr('notApplicableShort', 'N/A')) : `${tr('licensePrefix', 'License')}: ${escapeHtml(u.license_number || tr('notApplicableShort', 'N/A'))}`}</td>
            <td>${statusCell}</td>
          </tr>
        `;
        })
        .join('');

      const leaderboardRowsHtml = leaderboard
        .map(
          (d, idx) => `
          <tr>
            <td>#${escapeHtml(d.rank ?? idx + 1)}</td>
            <td>${escapeHtml(d.name || tr('notApplicableShort', 'N/A'))}</td>
            <td>${escapeHtml(d.blood_group || tr('notApplicableShort', 'N/A'))}</td>
            <td>${escapeHtml(d.statusTitle || d.current_badge || tr('notApplicableShort', 'N/A'))}</td>
            <td>${escapeHtml(d.reward_points ?? 0)}</td>
            <td>${escapeHtml(d.total_donations ?? 0)}</td>
          </tr>
        `
        )
        .join('');

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error(tr('popupBlockedToast', 'Pop-up blocked. Please allow pop-ups to print the report.'));
        return;
      }

      const rangeLabel =
        dateRange === 'all'
          ? tr('allRecordedDates', 'All Dates')
          : tr('lastNDaysLabel', 'Last {days} Days').replace('{days}', dateRange);

      printWindow.document.write(`
        <html>
          <head>
            <title>${tr('pdfReportTitle', 'SBDN Full System Audit Report')}</title>
            <style>
              body { font-family: Arial, sans-serif; color: #1E2421; padding: 28px; line-height: 1.45; }
              h1 { color: #B91C1C; text-align: center; font-size: 22px; margin-bottom: 4px; }
              h2 { text-align: center; font-size: 13px; color: #55605B; margin-top: 0; margin-bottom: 24px; }
              .meta { font-size: 12px; color: #55605B; margin-bottom: 20px; }
              .section-title { font-size: 15px; font-weight: bold; color: #1E2421; margin-top: 24px; margin-bottom: 10px; border-bottom: 2px solid #B91C1C; padding-bottom: 4px; }
              table { width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 12px; }
              th, td { border: 1px solid #DDD5C5; padding: 7px 10px; text-align: left; }
              th { background-color: #EDE5D5; color: #1E2421; font-weight: bold; }
            </style>
          </head>
          <body>
            <h1>${t('appName').toUpperCase()}</h1>
            <h2>${tr('pdfReportSubtitle', 'Complete Dashboard System Audit & Analytics Report')}</h2>
            <div class="meta"><strong>${tr('pdfGeneratedOn', 'Generated On')}:</strong> ${generatedAt}</div>

            <div class="section-title">1. ${tr('pdfSection1', 'Dashboard Overview Metrics')}</div>
            <table>
              <tr><th>${tr('pdfMetricCol', 'Metric')}</th><th>${tr('pdfValueCol', 'Value')}</th></tr>
              <tr><td>${tr('pdfTotalDonors', 'Total Registered Donors')}</td><td>${totalDonorsReport}</td></tr>
              <tr><td>${tr('pdfTotalHospitals', 'Registered Hospitals')}</td><td>${totalHospitalsReport}</td></tr>
              <tr><td>${tr('pdfTotalRequests', 'Total Emergency Requests')}</td><td>${totalRequestsReport}</td></tr>
              <tr><td>${tr('pdfActiveBroadcasts', 'Active Emergency Broadcasts')}</td><td>${stats.activeRequests}</td></tr>
              <tr><td>${tr('pdfTotalCommitments', 'Total Donor Commitments / Fulfillments')}</td><td>${totalCommitmentsReport}</td></tr>
            </table>

            <div class="section-title">2. ${tr('pdfSection2', 'Emergency Requests by Date')} (${rangeLabel})</div>
            <table>
              <tr><th>${tr('pdfDateCol', 'Date')}</th><th>${tr('pdfRequestsCol', 'Emergency Requests')}</th></tr>
              ${dateRowsHtml || `<tr><td colspan="2">${tr('pdfNoRequests', 'No emergency requests recorded.')}</td></tr>`}
            </table>

            <div class="section-title">3. ${tr('pdfSection3', 'Registered Blood Type Distribution')}</div>
            <table>
              <tr><th>${t('bloodGroup')}</th><th>${tr('pdfRegisteredDonorsCol', 'Registered Donors')}</th></tr>
              ${bloodRowsHtml}
            </table>

            <div class="section-title">4. ${tr('pdfSection4', 'User Directory & Hospital Verification')} (${users.length} ${tr('pdfAccountsSuffix', 'Accounts')})</div>
            <table>
              <tr><th>${tr('pdfNameEntityCol', 'Name / Entity')}</th><th>${t('role')}</th><th>${t('email')}</th><th>${tr('pdfBloodLicenseCol', 'Blood Group / License')}</th><th>${tr('pdfStatusCol', 'Status (Active / In Rest / Verification)')}</th></tr>
              ${usersRowsHtml || `<tr><td colspan="5">${tr('pdfNoUsers', 'No users found.')}</td></tr>`}
            </table>

            <div class="section-title">5. ${tr('pdfSection5', 'Donor Impact Leaderboard')} (${leaderboard.length} ${tr('pdfEntriesSuffix', 'Entries')})</div>
            <table>
              <tr><th>${tr('pdfRankCol', 'Rank')}</th><th>${tr('pdfDonorNameCol', 'Donor Name')}</th><th>${t('bloodGroup')}</th><th>${tr('pdfStandingBadgeCol', 'Standing / Badge')}</th><th>${tr('pdfPointsCol', 'Points')}</th><th>${t('totalDonations')}</th></tr>
              ${leaderboardRowsHtml || `<tr><td colspan="6">${tr('pdfNoLeaderboard', 'No leaderboard entries available.')}</td></tr>`}
            </table>
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      setTimeout(() => printWindow.print(), 400);
      toast.success(tr('reportPreparedToast', 'Full dashboard report prepared for printing!'));
    } catch (err) {
      console.error('Failed to generate PDF report:', err);
      toast.error(tr('reportErrorToast', 'Failed to generate full dashboard report.'));
    }
  };

  const navItems = [
    { id: 'overview', label: tr('adminNavOverview', 'Dashboard Overview & Charts'), icon: '📊' },
    { id: 'users', label: `${t('userDirectory')} (${users.length})`, icon: '👥' },
    { id: 'leaderboard', label: t('donorLeaderboard'), icon: '🏆' },
    { id: 'reports', label: t('systemAuditReports'), icon: '📥' },
  ];

  if (!user) return null;

  const query = search.trim().toLowerCase();
  const visibleUsers = query
    ? filteredUsers.filter((u) => `${u.hospital_name || ''} ${u.name || ''} ${u.email || ''}`.toLowerCase().includes(query))
    : filteredUsers;
  const pendingHospitals = users.filter((u) => u.role === 'hospital' && !u.is_verified).length;

  const statusBadge = (u) => {
    if (u.role === 'hospital') {
      return (
        <span className={`sbdn-chip ${u.is_verified ? 'sbdn-chip-solid' : ''}`}>
          {u.is_verified ? tr('verifiedActive', 'Verified Active') : t('pendingVerification')}
        </span>
      );
    }
    if (u.role === 'donor') {
      const active = getDonorAvailabilityStatus(u) === 'Active';
      return (
        <span className={`sbdn-chip ${active ? 'sbdn-chip-soft' : ''}`}>
          {active ? tr('statusActiveShort', 'Active') : tr('statusInRestShort', 'In Rest')}
        </span>
      );
    }
    return <span className="text-xs" style={{ color: 'var(--sb-muted)' }}>{tr('notApplicableShort', 'N/A')}</span>;
  };

  const detailsOf = (u) =>
    u.role === 'donor' ? (
      <strong style={{ color: 'var(--sb-crimson)' }}>{u.blood_group || tr('notApplicableShort', 'N/A')}</strong>
    ) : (
      <span>{tr('licensePrefix', 'License')}: {u.license_number || tr('notApplicableShort', 'N/A')}</span>
    );

  const actionsOf = (u) => (
    <>
      {u.role === 'hospital' && (
        <button
          type="button"
          onClick={() => handleToggleVerification(u.id, u.is_verified)}
          className={`sbdn-btn inline-flex px-4 ${u.is_verified ? 'sbdn-btn-ghost' : 'sbdn-btn-primary'}`}
          style={{ minHeight: 38, fontSize: 12 }}
        >
          {u.is_verified ? tr('revokeAction', 'Revoke') : t('verify')}
        </button>
      )}
      {u.role !== 'admin' && (
        <button
          type="button"
          onClick={() => setPendingDelete(u)}
          className="sbdn-btn sbdn-btn-ghost inline-flex px-4"
          style={{ minHeight: 38, fontSize: 12, color: 'var(--sb-crimson)' }}
        >
          {t('delete')}
        </button>
      )}
    </>
  );

  const tooltipStyle = { background: '#FFFDF9', borderColor: '#E6DCCB', borderRadius: 12 };

  return (
    <DashboardLayout
      role="admin"
      user={user}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      navItems={navItems}
    >
      <style>{SBDN_CSS}</style>

      <div className="sbdn-dash space-y-6">
        <section className="sbdn-hero sbdn-in p-5 sm:p-8">
          <p className="sbdn-label flex items-center gap-2" style={{ color: 'var(--sb-gold-soft)' }}>
            <span className="sbdn-live" /> {t('appName')}
          </p>
          <h1 className="sbdn-serif text-2xl sm:text-4xl font-semibold mt-2">
            {tr('adminNavOverview', 'Dashboard Overview & Charts')}
          </h1>
          <PulseLine className="w-full h-8 my-3 opacity-70" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-6">
            {[
              [tr('statTotalDonors', 'Total Donors'), stats.totalDonors, tr('statTotalDonorsSub', 'Registered Donors in Database')],
              [tr('statHospitalsTitle', 'Hospitals'), stats.totalHospitals, tr('statHospitalsNodeSub', 'Registered Hospital Nodes')],
              [t('activeBroadcasts'), stats.activeRequests, tr('statActiveBroadcastsSub', 'Live Urgent Calls')],
              [tr('statCommitmentsTitle', 'Commitments'), stats.totalDonationsCompleted, tr('statCommitmentsSub', 'Completed Donations')],
            ].map(([label, value, sub]) => (
              <div key={label} className="min-w-0">
                <p className="sbdn-label" style={{ color: 'var(--sb-gold-soft)' }}>{label}</p>
                <p className="sbdn-serif text-3xl sm:text-5xl font-semibold mt-1">{value}</p>
                <p className="text-xs mt-1" style={{ color: 'rgba(251,247,240,.7)' }}>{sub}</p>
              </div>
            ))}
          </div>
        </section>

        {pendingHospitals > 0 && activeTab !== 'users' && (
          <button
            type="button"
            onClick={() => { setRoleFilter('hospital'); setActiveTab('users'); }}
            className="sbdn-card sbdn-lift sbdn-focus w-full p-4 flex items-center justify-between gap-3 text-left cursor-pointer"
            style={{ borderColor: 'var(--sb-gold)' }}
          >
            <span className="text-sm font-semibold">🏥 {t('pendingVerification')}: {pendingHospitals}</span>
            <span aria-hidden="true" style={{ color: 'var(--sb-crimson)' }}>→</span>
          </button>
        )}

        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 sbdn-in">
            <div className="sbdn-card p-5 sm:p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="sbdn-serif font-semibold text-lg">{tr('requestsByDateTitle', 'Emergency Requests by Date')}</h3>
                  <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                    {tr('requestsByDateSub', 'Live database counts per date (0 when no requests exist on a date).')}
                  </p>
                </div>
                <select
                  aria-label="Date range filter"
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="sbdn-field cursor-pointer shrink-0"
                  style={{ width: 'auto', fontSize: 13 }}
                >
                  <option value="7">{tr('rangeLast7Days', 'Last 7 Days')}</option>
                  <option value="14">{tr('rangeLast14Days', 'Last 14 Days')}</option>
                  <option value="all">{tr('rangeAllDates', 'All Recorded Dates')}</option>
                </select>
              </div>
              <div className="h-64 sm:h-72 w-full min-w-0">
                {dailyRequestChartData.length === 0 ? (
                  <div className="sbdn-empty h-full flex items-center justify-center p-4 text-xs">
                    {tr('noRequestsChartEmpty', 'No emergency request records in the database yet (0).')}
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={dailyRequestChartData} margin={{ left: -24, right: 8, top: 8 }}>
                      <defs>
                        <linearGradient id="sbdnArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#A3122A" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#A3122A" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 6" stroke="#E6DCCB" vertical={false} />
                      <XAxis dataKey="date" stroke="#6B605C" fontSize={11} tickLine={false} tickFormatter={(d) => String(d).slice(5)} />
                      <YAxis allowDecimals={false} stroke="#6B605C" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area type="monotone" dataKey="requests" name={tr('chartRequestsSeries', 'Requests')} stroke="#A3122A" strokeWidth={3} fill="url(#sbdnArea)" />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            <div className="sbdn-card p-5 sm:p-6 space-y-4">
              <div className="min-w-0">
                <h3 className="sbdn-serif font-semibold text-lg">{tr('bloodTypeCountsTitle', 'Registered Blood Type Counts')}</h3>
                <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                  {tr('bloodTypeCountsSub', 'Live count of registered donors per blood group from the database.')}
                </p>
              </div>
              <div className="h-64 sm:h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={registeredBloodTypeData} margin={{ left: -24, right: 8, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 6" stroke="#E6DCCB" vertical={false} />
                    <XAxis dataKey="group" stroke="#6B605C" fontSize={11} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#6B605C" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(184,146,79,.12)' }} />
                    <Bar dataKey="count" name={tr('chartRegisteredDonorsSeries', 'Registered Donors')} fill="#A3122A" radius={[10, 10, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-5">
            <div>
              <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold">{tr('userDirectoryHeading', 'User Directory & Hospital Verification')}</h2>
              <p className="text-sm mt-1" style={{ color: 'var(--sb-muted)' }}>
                {tr('userDirectorySub', 'Filter directory accounts by role. Donors display whether they are Active or In Rest.')}
              </p>
            </div>

            <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
              <div className="flex flex-wrap gap-2">
                {[
                  { key: 'all', label: `${tr('filterAll', 'All')} (${roleCounts.all})` },
                  { key: 'donor', label: `${tr('roleDonor', 'Donor')} (${roleCounts.donor})` },
                  { key: 'hospital', label: `${tr('roleHospital', 'Hospital')} (${roleCounts.hospital})` },
                  { key: 'admin', label: `${tr('roleAdmin', 'Admin')} (${roleCounts.admin})` },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    aria-pressed={roleFilter === tab.key}
                    onClick={() => setRoleFilter(tab.key)}
                    className={`sbdn-btn inline-flex px-4 ${roleFilter === tab.key ? 'sbdn-btn-primary' : 'sbdn-btn-ghost'}`}
                    style={{ minHeight: 40, fontSize: 12 }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('searchUsersPlaceholder', 'Search name or email')}
                aria-label={tr('searchUsersPlaceholder', 'Search name or email')}
                className="sbdn-field lg:max-w-xs"
              />
            </div>

            {loading ? (
              <div className="py-8 text-center text-sm" style={{ color: 'var(--sb-muted)' }}>
                <PulseLine className="w-40 h-8 mx-auto mb-2" color="#A3122A" />
                {tr('loadingUserAccounts', 'Loading user accounts...')}
              </div>
            ) : visibleUsers.length === 0 ? (
              <div className="sbdn-empty p-8 text-sm">{tr('noFilteredAccountsFound', 'No matching accounts found in the database.')}</div>
            ) : (
              <>
                <div className="md:hidden space-y-3">
                  {visibleUsers.map((u) => (
                    <div key={u.id} className="sbdn-subcard p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-semibold break-words">{u.hospital_name || u.name}</p>
                          <p className="text-xs break-all" style={{ color: 'var(--sb-muted)' }}>{u.email}</p>
                        </div>
                        <span className="sbdn-chip sbdn-chip-soft capitalize shrink-0">{u.role}</span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        {detailsOf(u)}
                        {statusBadge(u)}
                      </div>
                      {u.role !== 'admin' && (
                        <div className="flex gap-2 [&>button]:flex-1 pt-3" style={{ borderTop: '1px solid var(--sb-line)' }}>{actionsOf(u)}</div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="hidden md:block sbdn-scroll-x overflow-x-auto rounded-2xl" style={{ border: '1px solid var(--sb-line)' }}>
                  <table className="w-full text-left border-collapse min-w-[700px]">
                    <thead style={{ background: 'var(--sb-cream)' }}>
                      <tr className="sbdn-label" style={{ display: 'table-row' }}>
                        <th className="py-3 px-4">{tr('colNameEntity', 'Name / Entity')}</th>
                        <th className="py-3 px-4">{t('role')}</th>
                        <th className="py-3 px-4">{t('email')}</th>
                        <th className="py-3 px-4">{tr('colBloodDetails', 'Blood / Details')}</th>
                        <th className="py-3 px-4">{tr('colStatusVerification', 'Status / Verification')}</th>
                        <th className="py-3 px-4 text-right">{t('actions')}</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm">
                      {visibleUsers.map((u) => (
                        <tr key={u.id} className="transition-colors hover:bg-[#FBF7F0]" style={{ borderTop: '1px solid var(--sb-line)' }}>
                          <td className="py-3.5 px-4 font-semibold">{u.hospital_name || u.name}</td>
                          <td className="py-3.5 px-4"><span className="sbdn-chip sbdn-chip-soft capitalize">{u.role}</span></td>
                          <td className="py-3.5 px-4 truncate max-w-[200px]" style={{ color: 'var(--sb-muted)' }}>{u.email}</td>
                          <td className="py-3.5 px-4">{detailsOf(u)}</td>
                          <td className="py-3.5 px-4">{statusBadge(u)}</td>
                          <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">{actionsOf(u)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6">
            <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold">{tr('donorImpactLeaderboardHeading', 'Donor Impact Leaderboard')}</h2>
            {leaderboard.length === 0 ? (
              <div className="sbdn-empty py-12 text-sm">{tr('noLeaderboardRecords', 'No donor records available for leaderboard ranking.')}</div>
            ) : (
              <LeaderboardList leaderboard={leaderboard} tr={tr} />
            )}
          </div>
        )}

        {activeTab === 'reports' && (
          <div className="sbdn-card sbdn-in p-6 sm:p-12 text-center space-y-5 max-w-2xl mx-auto">
            <div className="flex justify-center">
              <div className="sbdn-drop" style={{ width: 64, height: 64 }}>
                <span style={{ fontSize: 24 }} aria-hidden="true">↓</span>
              </div>
            </div>
            <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold">{tr('downloadReportHeading', 'Download Official System Audit & Analytics Report')}</h2>
            <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: 'var(--sb-muted)' }}>
              {tr('downloadReportDesc', 'Prints all information found on the dashboard: overview metrics, date-based emergency requests, registered blood type counts, user directory (including donor Active / In Rest status) & hospital verification status, and donor leaderboard.')}
            </p>
            <button type="button" onClick={handlePrintPDFReport} className="sbdn-btn sbdn-btn-primary inline-flex px-7 w-full sm:w-auto">
              {tr('downloadPrintReportBtn', 'Download / Print Full Dashboard Report')}
            </button>
          </div>
        )}
      </div>

      {pendingDelete && (
        <ConfirmModal
          title={`${t('delete')}: ${pendingDelete.hospital_name || pendingDelete.name}`}
          message={tr('confirmDeleteUser', 'Are you sure you want to delete this user?')}
          confirmLabel={t('delete')}
          cancelLabel={tr('cancelBtn', 'Cancel')}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            const id = pendingDelete.id;
            setPendingDelete(null);
            handleDeleteUser(id);
          }}
        />
      )}
    </DashboardLayout>
  );
}