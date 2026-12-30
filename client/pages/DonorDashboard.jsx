import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import { calculateDistance } from '../utils/distance';
import MapView from '../components/MapView';
import { socket } from '../services/socket';
import { generateCertificate } from '../utils/generateCertificate';
import EligibilityChatbot from '../components/EligibilityChatbot';
import { useLanguage } from '../context/LanguageContext';

const geocodeCache = new Map();
const COMMITTED_STORAGE_PREFIX = 'sbdn_committed_requests_';

function loadStoredCommittedIds(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`${COMMITTED_STORAGE_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function saveStoredCommittedIds(userId, idsArray) {
  if (!userId) return;
  try {
    const unique = [...new Set(idsArray.map(String))];
    localStorage.setItem(`${COMMITTED_STORAGE_PREFIX}${userId}`, JSON.stringify(unique));
  } catch {
    // Ignore storage quota errors
  }
}

function persistUserAvailability(nextAvailable) {
  try {
    const raw = localStorage.getItem('user');
    if (!raw) return;
    const parsed = JSON.parse(raw);
    localStorage.setItem('user', JSON.stringify({ ...parsed, is_available: nextAvailable }));
  } catch {
    // Ignore storage quota errors
  }
}

async function queryNominatim(q) {
  const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=1&countrycodes=et&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) return null;
  const data = await res.json();
  if (Array.isArray(data) && data.length > 0) {
    return {
      lat: parseFloat(data[0].lat),
      lng: parseFloat(data[0].lon),
      displayName: data[0].display_name || q,
    };
  }
  return null;
}

async function geocodeKeyword(queryText, hospitalName = '') {
  const raw = (queryText || '').trim();
  const hosp = (hospitalName || '').trim();
  const cacheKey = `${raw.toLowerCase()}|${hosp.toLowerCase()}`;

  if (!raw && !hosp) return null;
  if (geocodeCache.has(cacheKey)) {
    return geocodeCache.get(cacheKey);
  }

  const normalized = raw.replace(/\s*,\s*/g, ', ');
  const parts = normalized
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const candidates = [];
  if (normalized) {
    candidates.push(`${normalized}, Ethiopia`);
    if (parts.length > 1) {
      candidates.push(`${[...parts].reverse().join(', ')}, Ethiopia`);
    }
  }
  if (hosp && parts[0]) {
    candidates.push(`${hosp}, ${parts[0]}, Ethiopia`);
  }
  for (const part of parts) {
    candidates.push(`${part}, Ethiopia`);
  }
  if (hosp) {
    candidates.push(`${hosp}, Ethiopia`);
  }

  const uniqueCandidates = [...new Set(candidates)];

  for (const candidate of uniqueCandidates) {
    const hit = await queryNominatim(candidate);
    if (hit && !Number.isNaN(hit.lat) && !Number.isNaN(hit.lng)) {
      geocodeCache.set(cacheKey, hit);
      return hit;
    }
  }

  return null;
}

function isRequestClosedOrCompleted(req) {
  const st = String(req?.status || '').toLowerCase();
  const apptSt = String(req?.appointment_status || '').toLowerCase();
  return (
    Boolean(req?.is_fulfilled) ||
    st === 'fulfilled' ||
    st === 'completed' ||
    st === 'closed' ||
    apptSt === 'completed'
  );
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

export default function DonorDashboard() {
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [myResponses, setMyResponses] = useState([]);
  const [committedRequestIds, setCommittedRequestIds] = useState([]);
  const [submittingRequestId, setSubmittingRequestId] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [activeTab, setActiveTab] = useState('live');
  const [resolvedLocations, setResolvedLocations] = useState({});
  const [geocodingStatus, setGeocodingStatus] = useState({});
  const [rewardData, setRewardData] = useState({
    points: 0,
    donations: 0,
    badge: 'Newcomer',
  });
  const availabilityToggleSeqRef = useRef(0);
  const { t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const markRequestCommitted = useCallback((requestId, donorId) => {
    if (!requestId) return;
    const idStr = String(requestId);
    setCommittedRequestIds((prev) => {
      if (prev.includes(idStr)) return prev;
      const next = [...prev, idStr];
      if (donorId) {
        saveStoredCommittedIds(donorId, next);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    if (!storedUser || storedUser.role !== 'donor') {
      navigate('/login');
      return;
    }
    setUser(storedUser);
    setIsAvailable(storedUser.is_available ?? true);
    setCommittedRequestIds(loadStoredCommittedIds(storedUser.id));

    fetchDonorStats(storedUser.id);
    fetchEmergencyRequests(storedUser.id);
    fetchAppointments();
    fetchLeaderboard();

    const handleFulfilledEvent = (payload) => {
      if (payload?.requestId) {
        setRequests((prev) =>
          prev.filter((r) => String(r.id) !== String(payload.requestId))
        );
      }
      fetchEmergencyRequests(storedUser.id);
      fetchAppointments();
    };

    const handleDonationCompletedEvent = (payload) => {
      if (payload?.requestId) {
        setRequests((prev) =>
          prev.filter((r) => String(r.id) !== String(payload.requestId))
        );
      }

      const isThisDonor =
        (payload?.donorId && String(payload.donorId) === String(storedUser.id)) ||
        (payload?.donor?.id && String(payload.donor.id) === String(storedUser.id));

      if (isThisDonor) {
        if (payload?.donor) {
          setRewardData({
            points: payload.donor.reward_points ?? 0,
            donations: payload.donor.total_donations ?? 0,
            badge: payload.donor.current_badge || tr('badgeActiveContributor', 'Active Contributor'),
          });
        } else if (payload?.pointsAwarded) {
          setRewardData((prev) => ({
            ...prev,
            points: (Number(prev.points) || 0) + Number(payload.pointsAwarded),
            donations: (Number(prev.donations) || 0) + 1,
          }));
        }
        fetchDonorStats(storedUser.id);
      }

      fetchEmergencyRequests(storedUser.id);
      fetchLeaderboard();
      fetchAppointments();
    };

    socket.on('new_emergency_broadcast', () => {
      fetchEmergencyRequests(storedUser.id);
    });
    socket.on('donor_responded', () => {
      fetchLeaderboard();
    });
    socket.on('leaderboard_updated', () => {
      fetchLeaderboard();
      fetchDonorStats(storedUser.id);
    });
    socket.on('request_fulfilled', handleFulfilledEvent);
    socket.on('donation_completed', handleDonationCompletedEvent);

    return () => {
      socket.off('new_emergency_broadcast');
      socket.off('donor_responded');
      socket.off('leaderboard_updated');
      socket.off('request_fulfilled', handleFulfilledEvent);
      socket.off('donation_completed', handleDonationCompletedEvent);
    };
  }, [navigate]);

  useEffect(() => {
    if (user?.id) {
      fetchDonorStats(user.id);
      fetchLeaderboard();
    }
  }, [activeTab, user?.id]);

  const locateAppointmentKeyword = useCallback(async (apptKey, keyword, hospitalName, fallbackLat, fallbackLng) => {
    if ((!keyword || !keyword.trim()) && (!hospitalName || !hospitalName.trim())) return;

    setGeocodingStatus((prev) => ({ ...prev, [apptKey]: 'searching' }));
    try {
      const found = await geocodeKeyword(keyword, hospitalName);
      if (found && !Number.isNaN(found.lat) && !Number.isNaN(found.lng)) {
        setResolvedLocations((prev) => ({
          ...prev,
          [apptKey]: found,
        }));
        setGeocodingStatus((prev) => ({ ...prev, [apptKey]: 'found' }));
      } else if (fallbackLat && fallbackLng) {
        setResolvedLocations((prev) => ({
          ...prev,
          [apptKey]: {
            lat: parseFloat(fallbackLat),
            lng: parseFloat(fallbackLng),
            displayName: keyword || hospitalName,
          },
        }));
        setGeocodingStatus((prev) => ({ ...prev, [apptKey]: 'fallback' }));
      } else {
        setGeocodingStatus((prev) => ({ ...prev, [apptKey]: 'not_found' }));
      }
    } catch {
      if (fallbackLat && fallbackLng) {
        setResolvedLocations((prev) => ({
          ...prev,
          [apptKey]: {
            lat: parseFloat(fallbackLat),
            lng: parseFloat(fallbackLng),
            displayName: keyword || hospitalName,
          },
        }));
        setGeocodingStatus((prev) => ({ ...prev, [apptKey]: 'fallback' }));
      } else {
        setGeocodingStatus((prev) => ({ ...prev, [apptKey]: 'error' }));
      }
    }
  }, []);

  useEffect(() => {
    if (activeTab !== 'appointments' || !Array.isArray(appointments) || appointments.length === 0) {
      return;
    }

    appointments.forEach((appt, index) => {
      const apptKey = appt.id ?? `appt-${index}`;
      const keyword = appt.hospital_address || appt.location || appt.hospital_name || '';
      if (!resolvedLocations[apptKey] && (keyword || appt.hospital_name)) {
        locateAppointmentKeyword(apptKey, keyword, appt.hospital_name, appt.latitude, appt.longitude);
      }
    });
  }, [activeTab, appointments, resolvedLocations, locateAppointmentKeyword]);

  const fetchDonorStats = async (donorIdParam) => {
    const seqAtStart = availabilityToggleSeqRef.current;
    try {
      const res = await API.get('/donor/profile-stats');
      if (res.data.profile) {
        const p = res.data.profile;
        setRewardData({
          points: p.reward_points || 0,
          donations: p.total_donations || 0,
          badge: p.current_badge || tr('badgeNewcomer', 'Newcomer'),
        });
        setUser((prev) => ({ ...prev, ...p }));
        if (seqAtStart === availabilityToggleSeqRef.current && typeof p.is_available === 'boolean') {
          setIsAvailable(p.is_available);
          persistUserAvailability(p.is_available);
        }
      }
      if (res.data.donationHistory) {
        const historyList = Array.isArray(res.data.donationHistory) ? res.data.donationHistory : [];
        setMyResponses(historyList);

        const activeDonorId = donorIdParam || user?.id;
        const historyIds = historyList
          .map((item) => item?.request_id ?? item?.id)
          .filter(Boolean)
          .map(String);

        if (historyIds.length > 0) {
          setCommittedRequestIds((prev) => {
            const merged = [...new Set([...prev, ...historyIds])];
            if (activeDonorId) saveStoredCommittedIds(activeDonorId, merged);
            return merged;
          });
        }
      }
    } catch (err) {
      console.error('Failed to load donor profile stats', err);
    }
  };

  const fetchEmergencyRequests = async (donorIdParam) => {
    try {
      const res = await API.get('/blood/requests');
      const list = Array.isArray(res.data) ? res.data : [];
      const activeOnly = list.filter((req) => !isRequestClosedOrCompleted(req));
      setRequests(activeOnly);

      const backendRespondedIds = activeOnly
        .filter((r) => Boolean(r.has_responded))
        .map((r) => String(r.id));

      if (backendRespondedIds.length > 0) {
        const activeDonorId = donorIdParam || user?.id;
        setCommittedRequestIds((prev) => {
          const merged = [...new Set([...prev, ...backendRespondedIds])];
          if (activeDonorId) saveStoredCommittedIds(activeDonorId, merged);
          return merged;
        });
      }
    } catch (err) {
      console.error('Failed to fetch emergency requests', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointments = async () => {
    try {
      const res = await API.get('/hospital/appointments');
      setAppointments(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load appointments', err);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await API.get('/donor/leaderboard');
      setLeaderboard(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to load leaderboard', err);
    }
  };

  const toggleAvailability = async () => {
    if (togglingAvailability) return;

    if (user?.next_eligible_date && new Date() < new Date(user.next_eligible_date)) {
      toast.error(
        tr(
          'cooldownToggleError',
          'You are in your 56-day health recovery cooldown period until {date}.'
        ).replace('{date}', new Date(user.next_eligible_date).toLocaleDateString())
      );
      return;
    }

    const previousStatus = isAvailable;
    const nextStatus = !previousStatus;

    availabilityToggleSeqRef.current += 1;
    setTogglingAvailability(true);
    setIsAvailable(nextStatus);
    setUser((prev) => (prev ? { ...prev, is_available: nextStatus } : prev));
    persistUserAvailability(nextStatus);

    const statusText = nextStatus
      ? tr('availabilityAvailableToast', 'Available to Donate')
      : tr('availabilityRestingToast', 'Resting / Unavailable');
    toast.success(`${tr('statusUpdatedPrefix', 'Status updated to:')} ${statusText}`);

    try {
      await API.put('/auth/availability', { is_available: nextStatus });
    } catch (err) {
      setIsAvailable(previousStatus);
      setUser((prev) => (prev ? { ...prev, is_available: previousStatus } : prev));
      persistUserAvailability(previousStatus);
      toast.error(tr('statusUpdateErrorToast', 'Failed to update availability status.'));
    } finally {
      setTogglingAvailability(false);
    }
  };

  const respondToEmergency = async (req) => {
    const reqIdStr = String(req.id);
    if (committedRequestIds.includes(reqIdStr) || submittingRequestId === reqIdStr) {
      return;
    }

    if (user?.next_eligible_date && new Date() < new Date(user.next_eligible_date)) {
      toast.error(
        tr('cooldownRespondError', 'Cooldown active. Eligible again on {date}.').replace(
          '{date}',
          new Date(user.next_eligible_date).toLocaleDateString()
        )
      );
      return;
    }

    setSubmittingRequestId(reqIdStr);
    markRequestCommitted(req.id, user?.id);

    const loadingToast = toast.loading(tr('sendingResponseToast', 'Sending response to hospital...'));
    try {
      await API.post(`/blood/respond/${req.id}`);
      toast.dismiss(loadingToast);
      toast.success(
        tr(
          'commitmentRecordedToast',
          'Commitment recorded! Waiting for hospital confirmation and completion.'
        )
      );
      fetchDonorStats(user?.id);
      fetchEmergencyRequests(user?.id);
      fetchLeaderboard();
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || tr('respondErrorToast', 'Failed to record response.'));
    } finally {
      setSubmittingRequestId(null);
    }
  };

  const navItems = [
    { id: 'live', label: `${tr('donorNavLiveFeed', 'Live Emergency Feed')} (${requests.length})`, icon: '🚨' },
    { id: 'history', label: `${tr('donorNavCommitmentLog', 'Commitment Log')} (${myResponses.length})`, icon: '📜' },
    { id: 'appointments', label: `${tr('donorNavAppointments', 'Appointments')} (${appointments.length})`, icon: '📅' },
    { id: 'leaderboard', label: tr('donorNavLeaderboard', 'Impact Leaderboard'), icon: '🏆' },
    { id: 'profile', label: tr('donorNavProfile', 'Health Profile & AI Assistant'), icon: '👤' },
  ];

  const isOnCooldown = user?.next_eligible_date && new Date() < new Date(user.next_eligible_date);

  if (!user) return null;

  const daysLeft = isOnCooldown
    ? Math.max(1, Math.ceil((new Date(user.next_eligible_date) - new Date()) / 86400000))
    : 0;
  const recovered = isOnCooldown ? Math.max(0, Math.min(1, (56 - daysLeft) / 56)) : 1;

  const heading = (title, sub) => (
    <div>
      <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold">{title}</h2>
      {sub && <p className="text-sm mt-1" style={{ color: 'var(--sb-muted)' }}>{sub}</p>}
    </div>
  );

  return (
    <DashboardLayout role="donor" user={user} activeTab={activeTab} setActiveTab={setActiveTab} navItems={navItems}>
      <style>{SBDN_CSS}</style>

      <div className="sbdn-dash space-y-6">
        <section className="sbdn-hero sbdn-in p-5 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-6 min-w-0">
              <div
                className="relative w-24 h-24 sm:w-32 sm:h-32 shrink-0 rounded-full flex items-center justify-center"
                style={{ background: `conic-gradient(#E7D3A8 ${recovered * 360}deg, rgba(251,247,240,.16) 0deg)` }}
                role="img"
                aria-label={isOnCooldown ? tr('cooldownActiveTitle', 'Health Recovery Cooldown Active') : tr('statusAvailableShort', 'Available')}
              >
                <div className="absolute inset-1.5 rounded-full flex flex-col items-center justify-center" style={{ background: '#5C0A17' }}>
                  <span className="sbdn-serif text-2xl sm:text-3xl font-semibold">{user.blood_group || '—'}</span>
                  {isOnCooldown && <span className="text-[11px] font-semibold" style={{ color: '#E7D3A8' }}>{daysLeft} / 56</span>}
                </div>
              </div>
              <div className="min-w-0">
                <p className="sbdn-label" style={{ color: 'var(--sb-gold-soft)' }}>
                  {tr('currentStandingPrefix', 'Current Standing')}: {rewardData.badge}
                </p>
                <h1 className="sbdn-serif text-2xl sm:text-4xl font-semibold mt-1 break-words">{user.name}</h1>
                <p className="text-xs sm:text-sm mt-2 max-w-md leading-relaxed" style={{ color: 'rgba(251,247,240,.82)' }}>
                  {tr('donorRewardsDesc', 'You earn +50 reward points and unlock lifesaver badges once the hospital completes your donation and issues your certificate.')}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 shrink-0 rounded-2xl p-4 sm:px-8 text-center" style={{ background: 'rgba(251,247,240,.08)', border: '1px solid rgba(231,211,168,.3)' }}>
              <div>
                <p className="sbdn-serif text-3xl sm:text-4xl font-semibold">{rewardData.points}</p>
                <p className="sbdn-label mt-1" style={{ color: 'var(--sb-gold-soft)' }}>{t('rewardPoints')}</p>
              </div>
              <div>
                <p className="sbdn-serif text-3xl sm:text-4xl font-semibold">{rewardData.donations}</p>
                <p className="sbdn-label mt-1" style={{ color: 'var(--sb-gold-soft)' }}>{t('totalDonations')}</p>
              </div>
            </div>
          </div>
          <PulseLine className="w-full h-8 mt-4 opacity-70" />
        </section>

        {isOnCooldown && (
          <div className="sbdn-card p-4 sm:px-6 flex items-start gap-3" style={{ borderColor: 'var(--sb-gold)' }}>
            <span className="text-xl shrink-0" aria-hidden="true">⏳</span>
            <div className="min-w-0">
              <h4 className="font-semibold text-sm" style={{ color: 'var(--sb-crimson)' }}>
                {tr('cooldownActiveTitle', 'Health Recovery Cooldown Active')}
              </h4>
              <p className="text-xs break-words mt-0.5" style={{ color: 'var(--sb-muted)' }}>
                {tr('cooldownActivePrefix', 'You are recovering from your recent donation. Your account is resting and will become eligible to donate again on')}{' '}
                <strong style={{ color: 'var(--sb-ink)' }}>{new Date(user.next_eligible_date).toLocaleDateString()}</strong>.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'live' && (
          <div className="space-y-6 min-w-0 sbdn-in">
            <div className="sbdn-card p-4 sm:px-6 flex justify-between items-center gap-4">
              <div className="min-w-0">
                <h3 className="font-semibold text-sm sm:text-base">{tr('standbyAvailabilityTitle', 'Standby Availability Status')}</h3>
                <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                  {tr('standbyAvailabilitySub', 'Toggle whether you are currently ready to receive emergency broadcast alerts.')}
                </p>
              </div>
              <button
                type="button"
                onClick={toggleAvailability}
                disabled={togglingAvailability}
                aria-pressed={isAvailable}
                className="sbdn-focus flex flex-col items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
              >
                <span className="block w-16 h-9 rounded-full p-1 transition-colors duration-300" style={{ background: isAvailable ? 'var(--sb-crimson)' : '#CFC4B2' }}>
                  <span className="block w-7 h-7 rounded-full bg-white shadow transition-transform duration-300" style={{ transform: isAvailable ? 'translateX(28px)' : 'none' }} />
                </span>
                <span className="text-xs font-semibold">
                  {isAvailable ? tr('statusAvailableShort', 'Available') : tr('statusRestingShort', 'Resting')}
                </span>
              </button>
            </div>

            <div className="sbdn-card p-5 sm:p-8 space-y-6">
              <div className="flex justify-between items-start gap-3">
                {heading(
                  tr('activeHospitalBroadcastsTitle', 'Active Hospital Emergency Broadcasts'),
                  tr('activeHospitalBroadcastsSub', 'Real-time alerts syncing directly with the network database.')
                )}
                <span className="sbdn-live mt-2" style={{ color: 'var(--sb-crimson)' }} />
              </div>

              {loading ? (
                <div className="py-12 text-center text-sm" style={{ color: 'var(--sb-muted)' }}>
                  <PulseLine className="w-40 h-8 mx-auto mb-2" color="#A3122A" />
                  {tr('loadingEmergencyBroadcasts', 'Loading live emergency broadcasts...')}
                </div>
              ) : requests.length === 0 ? (
                <div className="sbdn-empty p-8 sm:p-12">
                  <PulseLine className="w-48 h-10 mx-auto mb-3" color="#B8924F" />
                  <p className="sbdn-serif font-semibold text-lg" style={{ color: 'var(--sb-ink)' }}>
                    {tr('noActiveEmergencyRequests', 'No active emergency requests right now.')}
                  </p>
                  <p className="text-xs mt-1">
                    {tr('noActiveEmergencySub', 'Your availability is active. You will be instantly notified when a hospital broadcasts.')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((req) => {
                    const reqIdStr = String(req.id);
                    const isCommitted = committedRequestIds.includes(reqIdStr) || Boolean(req.has_responded);
                    const isSubmitting = submittingRequestId === reqIdStr;
                    const isDisabled = isCommitted || isSubmitting || !isAvailable || isOnCooldown;
                    const distanceKm = calculateDistance(user.latitude, user.longitude, req.latitude, req.longitude);

                    let buttonLabel = t('iCanDonate');
                    if (isCommitted || isSubmitting) {
                      buttonLabel = tr('waitingForHospitalBtn', 'Waiting...');
                    } else if (isOnCooldown) {
                      buttonLabel = tr('cooldownActiveBtn', 'Cooldown Active');
                    } else if (!isAvailable) {
                      buttonLabel = tr('switchStatusToAvailableBtn', 'Switch Status to Available');
                    }

                    return (
                      <article key={req.id} className="sbdn-subcard sbdn-lift p-4 sm:p-5 flex flex-col lg:flex-row justify-between lg:items-center gap-4">
                        <div className="flex items-start gap-4 min-w-0 flex-1">
                          <div className="sbdn-drop mt-1"><span>{req.blood_group}</span></div>
                          <div className="space-y-1.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="sbdn-chip sbdn-chip-solid uppercase">{req.urgency_level || tr('urgencyUrgentDefault', 'Urgent')}</span>
                              <h3 className="font-semibold text-base break-words">{req.hospital_name || tr('networkHospitalDefault', 'Network Hospital')}</h3>
                            </div>
                            <p className="text-sm break-words">
                              {tr('bloodGroupRequiredLabel', 'Blood Group Required')}: <strong style={{ color: 'var(--sb-crimson)' }}>{req.blood_group}</strong>
                              <span className="mx-2">•</span>
                              {tr('unitsNeededLabel', 'Units Needed')}: <strong>{req.units_needed} {tr('unitSingularSuffix', 'Unit(s)')}</strong>
                            </p>
                            <p className="text-xs break-words" style={{ color: 'var(--sb-muted)' }}>
                              📍 {tr('locationWardLabel', 'Location / Ward')}: <strong>{req.location || tr('emergencyWardDefault', 'Emergency Ward')}</strong>
                            </p>
                            {distanceKm && (
                              <span className="sbdn-chip sbdn-chip-soft">
                                {tr('approxPrefix', 'Approx.')} {distanceKm} {tr('kmAwaySuffix', 'km away')}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => respondToEmergency(req)}
                          disabled={isDisabled}
                          className={`sbdn-btn inline-flex px-7 w-full lg:w-auto shrink-0 ${
                            isCommitted || isSubmitting ? 'sbdn-btn-ghost' : isAvailable && !isOnCooldown ? 'sbdn-btn-primary' : 'sbdn-btn-muted'
                          }`}
                        >
                          {buttonLabel}
                        </button>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6">
            {heading(tr('commitmentLogHeading', 'Your Emergency Commitment Log'), tr('commitmentLogSub', 'History of hospital emergencies you have responded to.'))}
            {myResponses.length === 0 ? (
              <div className="sbdn-empty p-8 text-sm">{tr('noCommitmentResponses', "You haven't responded to any broadcasts yet.")}</div>
            ) : (
              <ol className="ml-2 space-y-4" style={{ borderLeft: '2px solid var(--sb-gold-soft)' }}>
                {myResponses.map((item, index) => (
                  <li key={index} className="relative pl-5 sm:pl-7">
                    <span className="absolute top-5 w-3 h-3 rounded-full" style={{ left: -7, background: 'var(--sb-crimson)', boxShadow: '0 0 0 4px #FFFDF9' }} />
                    <div className="sbdn-subcard p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                      <div className="min-w-0">
                        <h4 className="font-semibold break-words">{item.location || tr('hospitalEmergencyWardDefault', 'Hospital Emergency Ward')}</h4>
                        <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                          {t('bloodGroup')}: <strong>{item.blood_group}</strong> | {tr('urgencyLabelPrefix', 'Urgency')}: {item.urgency_level}
                        </p>
                        <p className="text-[11px] mt-0.5" style={{ color: 'var(--sb-muted)' }}>
                          {tr('committedOnPrefix', 'Committed On')}: {new Date(item.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="sbdn-chip sbdn-chip-soft shrink-0">✓ {tr('confirmedCommitmentBadge', 'Confirmed Commitment')}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6">
            {heading(
              tr('scheduledAppointmentsHeading', 'Your Scheduled Donation Appointments'),
              tr('scheduledAppointmentsSub', 'Review appointments and download certificates once completed by the hospital.')
            )}

            {appointments.length === 0 ? (
              <div className="sbdn-empty p-8 text-sm">{tr('noScheduledAppointments', 'No active donation appointments scheduled yet.')}</div>
            ) : (
              <div className="space-y-5">
                {appointments.map((appt, index) => {
                  const isCompleted = appt.status === 'Completed';
                  const apptKey = appt.id ?? `appt-${index}`;
                  const locationKeyword = appt.hospital_address || appt.location || appt.hospital_name || '';
                  const resolved = resolvedLocations[apptKey];
                  const lookupState = geocodingStatus[apptKey];
                  const mapLat = resolved?.lat ?? appt.latitude;
                  const mapLng = resolved?.lng ?? appt.longitude;
                  const date = new Date(appt.appointment_date);

                  return (
                    <article key={apptKey} className="sbdn-subcard p-4 sm:p-5 flex flex-col gap-4">
                      <div className="flex flex-col lg:flex-row justify-between lg:items-center gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="sbdn-hero w-16 h-16 shrink-0 flex flex-col items-center justify-center" style={{ borderRadius: 16 }}>
                            <span className="sbdn-serif text-xl font-semibold leading-none">{date.getDate() || '—'}</span>
                            <span className="text-[11px] uppercase mt-1" style={{ color: 'var(--sb-gold-soft)' }}>
                              {Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString([], { month: 'short' })}
                            </span>
                          </div>
                          <div className="space-y-1 min-w-0">
                            <span className="sbdn-chip sbdn-chip-soft">
                              {tr('statusLabelPrefix', 'Status')}: {appt.status || tr('statusScheduledDefault', 'Scheduled')}
                            </span>
                            <h4 className="font-semibold text-base break-words">{appt.hospital_name}</h4>
                            <p className="text-xs break-words" style={{ color: 'var(--sb-muted)' }}>
                              {tr('addressPrefix', 'Address')}: {appt.hospital_address || appt.location || tr('mainHospitalWardDefault', 'Main Hospital Ward')}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                              {tr('contactPrefix', 'Contact')}: {appt.hospital_phone || tr('availableViaPortalDefault', 'Available via portal')}
                            </p>
                            <p className="text-xs font-semibold" style={{ color: 'var(--sb-crimson)' }}>
                              {tr('scheduledTimePrefix', 'Scheduled Time')}: {date.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto shrink-0">
                          {appt.status !== 'Confirmed' && !isCompleted && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await API.put(`/hospital/appointment/${appt.id}`, { status: 'Confirmed' });
                                  toast.success(tr('appointmentConfirmedToast', 'Appointment confirmed successfully!'));
                                  fetchAppointments();
                                } catch (err) {
                                  toast.error(tr('appointmentConfirmErrorToast', 'Failed to confirm appointment.'));
                                }
                              }}
                              className="sbdn-btn sbdn-btn-primary inline-flex px-5"
                            >
                              {tr('acceptAppointmentBtn', 'Accept Appointment')}
                            </button>
                          )}

                          {isCompleted ? (
                            <button
                              type="button"
                              onClick={() => {
                                generateCertificate(
                                  {
                                    ...user,
                                    total_donations: rewardData.donations,
                                    reward_points: rewardData.points,
                                    current_badge: rewardData.badge,
                                  },
                                  appt.hospital_name
                                );
                                fetchDonorStats();
                                fetchLeaderboard();
                                toast.success(tr('certificateDownloadedToast', 'Official Certificate downloaded successfully!'));
                              }}
                              className="sbdn-btn sbdn-btn-primary inline-flex px-5"
                            >
                              🏅 {t('downloadCertificate')}
                            </button>
                          ) : (
                            <span className="sbdn-btn sbdn-btn-muted inline-flex px-5" style={{ cursor: 'default', transform: 'none' }}>
                              {tr('waitForCompletionLabel', 'Wait for completion')}
                            </span>
                          )}

                          {appt.status !== 'Cancelled' && !isCompleted && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await API.put(`/hospital/appointment/${appt.id}`, { status: 'Cancelled' });
                                  toast.error(tr('appointmentCancelledToast', 'Appointment cancelled.'));
                                  fetchAppointments();
                                } catch (err) {
                                  toast.error(tr('appointmentCancelErrorToast', 'Failed to cancel appointment.'));
                                }
                              }}
                              className="sbdn-btn sbdn-btn-ghost inline-flex px-5"
                            >
                              {tr('declineBtn', 'Decline')}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 space-y-2 min-w-0" style={{ borderTop: '1px solid var(--sb-line)' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold break-words">
                              {tr('hospitalNavMapTitle', 'Hospital Navigation Map')}
                              {locationKeyword ? (
                                <> — {tr('searchedKeywordPrefix', 'searched keyword')}: <span style={{ color: 'var(--sb-crimson)' }}>&ldquo;{locationKeyword}&rdquo;</span></>
                              ) : null}
                            </p>
                            {lookupState === 'searching' && (
                              <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                                {tr('searchingCoordsPrefix', 'Searching map coordinates for')} &ldquo;{locationKeyword}&rdquo;...
                              </p>
                            )}
                            {resolved?.displayName && lookupState === 'found' && (
                              <p className="text-xs line-clamp-2" style={{ color: 'var(--sb-muted)' }}>
                                {tr('locatedPrefix', 'Located')}: {resolved.displayName}
                              </p>
                            )}
                            {lookupState === 'not_found' && (
                              <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                                {tr('exactMatchNotFoundPrefix', 'Exact match not found for')} &ldquo;{locationKeyword}&rdquo;;{' '}
                                {tr('showingDefaultCoordsSuffix', 'showing default/saved coordinates.')}
                              </p>
                            )}
                          </div>
                          {(locationKeyword || appt.hospital_name) && (
                            <button
                              type="button"
                              onClick={() => {
                                geocodeCache.delete(`${locationKeyword.trim().toLowerCase()}|${(appt.hospital_name || '').trim().toLowerCase()}`);
                                locateAppointmentKeyword(apptKey, locationKeyword, appt.hospital_name, appt.latitude, appt.longitude);
                              }}
                              className="sbdn-btn sbdn-btn-ghost inline-flex px-4 shrink-0"
                              style={{ minHeight: 38, fontSize: 12 }}
                            >
                              {lookupState === 'searching' ? tr('searchingBtn', 'Searching...') : tr('reSearchLocationBtn', 'Re-search Location')}
                            </button>
                          )}
                        </div>
                        <div className="sbdn-scroll-x rounded-2xl overflow-hidden">
                          <MapView latitude={mapLat} longitude={mapLng} popupText={resolved?.displayName || appt.hospital_name} />
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6">
            {heading(tr('donorImpactLeaderboardHeading', 'Donor Impact Leaderboard'))}
            {leaderboard.length === 0 ? (
              <div className="sbdn-empty py-12 text-sm">{tr('loadingDonorRankings', 'Loading donor rankings...')}</div>
            ) : (
              <LeaderboardList leaderboard={leaderboard} tr={tr} highlightId={user.id} />
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-6 min-w-0 sbdn-in">
            <div className="sbdn-card p-5 sm:p-8 space-y-6">
              {heading(tr('donorHealthProfileHeading', 'Donor Health Profile & Eligibility'))}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  [t('fullName'), user.name],
                  [t('emailAddress'), user.email],
                  [tr('registeredBloodGroupLabel', 'Registered Blood Group'), user.blood_group || tr('notSpecifiedDefault', 'Not Specified')],
                  [
                    tr('currentStandbyStatusLabel', 'Current Standby Status'),
                    isAvailable ? tr('activeAndAvailableText', 'Active & Available') : tr('restingUnavailableText', 'Resting / Unavailable'),
                  ],
                ].map(([label, value]) => (
                  <div key={label} className="sbdn-subcard p-4">
                    <p className="sbdn-label">{label}</p>
                    <p className="text-base font-semibold mt-1 break-words">{value}</p>
                  </div>
                ))}
                {user.next_eligible_date && (
                  <div className="sm:col-span-2 sbdn-subcard p-4" style={{ borderColor: 'var(--sb-gold)' }}>
                    <p className="sbdn-label">{tr('nextEligibleDateLabel', 'Next Eligible Donation Date')}</p>
                    <p className="text-base font-semibold mt-1">
                      {new Date(user.next_eligible_date).toLocaleDateString([], { dateStyle: 'full' })}
                    </p>
                  </div>
                )}
              </div>
            </div>
            <EligibilityChatbot />
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}