import React, { useEffect, useState, useCallback } from 'react';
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
  const [activeTab, setActiveTab] = useState('live');
  const [resolvedLocations, setResolvedLocations] = useState({});
  const [geocodingStatus, setGeocodingStatus] = useState({});
  const [rewardData, setRewardData] = useState({
    points: 0,
    donations: 0,
    badge: 'Newcomer',
  });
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
        setIsAvailable(p.is_available ?? true);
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
    if (user?.next_eligible_date && new Date() < new Date(user.next_eligible_date)) {
      toast.error(
        tr(
          'cooldownToggleError',
          'You are in your 56-day health recovery cooldown period until {date}.'
        ).replace('{date}', new Date(user.next_eligible_date).toLocaleDateString())
      );
      return;
    }

    try {
      const newStatus = !isAvailable;
      await API.put('/auth/availability', { is_available: newStatus });
      setIsAvailable(newStatus);

      const updatedUser = { ...user, is_available: newStatus };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));

      const statusText = newStatus
        ? tr('availabilityAvailableToast', 'Available to Donate')
        : tr('availabilityRestingToast', 'Resting / Unavailable');
      toast.success(
        tr('statusUpdatedPrefix', 'Status updated to:') + ` ${statusText}`
      );
    } catch (err) {
      toast.error(tr('statusUpdateErrorToast', 'Failed to update availability status.'));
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

  return (
    <DashboardLayout role="donor" user={user} activeTab={activeTab} setActiveTab={setActiveTab} navItems={navItems}>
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

      <div className="sbdn-dash space-y-6">
        {isOnCooldown && (
          <div
            className="sbdn-card p-4 px-6 flex items-center gap-3"
            style={{ borderColor: '#1F5C4D' }}
          >
            <span className="text-xl shrink-0" aria-hidden="true">⏳</span>
            <div className="min-w-0">
              <h4 className="font-semibold text-sm" style={{ color: '#1F5C4D' }}>
                {tr('cooldownActiveTitle', 'Health Recovery Cooldown Active')}
              </h4>
              <p className="text-xs break-words" style={{ color: '#55605B' }}>
                {tr('cooldownActivePrefix', 'You are recovering from your recent donation. Your account is resting and will become eligible to donate again on')}{' '}
                <strong style={{ color: '#1E2421' }}>
                  {new Date(user.next_eligible_date).toLocaleDateString()}
                </strong>
                .
              </p>
            </div>
          </div>
        )}

        <div className="sbdn-card p-4 px-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="min-w-0">
            <h3 className="font-semibold text-base" style={{ color: '#1E2421' }}>
              {tr('standbyAvailabilityTitle', 'Standby Availability Status')}
            </h3>
            <p className="text-xs" style={{ color: '#55605B' }}>
              {tr('standbyAvailabilitySub', 'Toggle whether you are currently ready to receive emergency broadcast alerts.')}
            </p>
          </div>
          <button
            type="button"
            onClick={toggleAvailability}
            className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer shrink-0"
            style={
              isAvailable
                ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                : { backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }
            }
          >
            {isAvailable
              ? `${tr('statusLabelPrefix', 'Status')}: ${tr('statusAvailableShort', 'Available')}`
              : `${tr('statusLabelPrefix', 'Status')}: ${tr('statusRestingShort', 'Resting')}`}
          </button>
        </div>

        {activeTab === 'live' && (
          <div className="space-y-6 min-w-0">
            <div
              className="p-6 md:p-8 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 min-w-0"
              style={{
                backgroundColor: '#1F5C4D',
                color: '#F5EEE2',
                borderRadius: '18px',
              }}
            >
              <div className="space-y-2 min-w-0">
                <span
                  className="inline-block text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider"
                  style={{ backgroundColor: 'rgba(245, 238, 226, 0.16)', color: '#F5EEE2' }}
                >
                  {tr('donorRewardsBadgeTitle', 'Donor Rewards & Milestone Program')}
                </span>
                <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold break-words">
                  {tr('currentStandingPrefix', 'Current Standing')}: {rewardData.badge}
                </h2>
                <p className="text-xs sm:text-sm max-w-lg leading-relaxed" style={{ color: 'rgba(245, 238, 226, 0.88)' }}>
                  {tr(
                    'donorRewardsDesc',
                    'You earn +50 reward points and unlock lifesaver badges once the hospital completes your donation and issues your certificate.'
                  )}
                </p>
              </div>

              <div
                className="p-4 sm:p-5 rounded-[14px] flex gap-6 text-center shrink-0 w-full lg:w-auto justify-around"
                style={{ backgroundColor: 'rgba(245, 238, 226, 0.12)', border: '1px solid rgba(245, 238, 226, 0.25)' }}
              >
                <div>
                  <p className="text-xs font-semibold uppercase" style={{ color: 'rgba(245, 238, 226, 0.78)' }}>
                    {t('rewardPoints')}
                  </p>
                  <p className="sbdn-serif text-2xl sm:text-3xl font-semibold mt-1">{rewardData.points}</p>
                </div>
                <div className="pl-6" style={{ borderLeft: '1px solid rgba(245, 238, 226, 0.25)' }}>
                  <p className="text-xs font-semibold uppercase" style={{ color: 'rgba(245, 238, 226, 0.78)' }}>
                    {t('totalDonations')}
                  </p>
                  <p className="sbdn-serif text-2xl sm:text-3xl font-semibold mt-1">{rewardData.donations}</p>
                </div>
              </div>
            </div>

            <div className="sbdn-card p-5 sm:p-8">
              <div className="flex justify-between items-center gap-3 mb-6">
                <div className="min-w-0">
                  <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                    {tr('activeHospitalBroadcastsTitle', 'Active Hospital Emergency Broadcasts')}
                  </h2>
                  <p className="text-xs" style={{ color: '#55605B' }}>
                    {tr('activeHospitalBroadcastsSub', 'Real-time alerts syncing directly with the network database.')}
                  </p>
                </div>
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: '#1F5C4D' }}
                />
              </div>

              {loading ? (
                <div className="py-12 text-center text-sm" style={{ color: '#55605B' }}>
                  {tr('loadingEmergencyBroadcasts', 'Loading live emergency broadcasts...')}
                </div>
              ) : requests.length === 0 ? (
                <div className="sbdn-subcard border-dashed p-8 sm:p-10 text-center">
                  <p className="font-semibold text-base sm:text-lg" style={{ color: '#1E2421' }}>
                    {tr('noActiveEmergencyRequests', 'No active emergency requests right now.')}
                  </p>
                  <p className="text-xs mt-1" style={{ color: '#55605B' }}>
                    {tr('noActiveEmergencySub', 'Your availability is active. You will be instantly notified when a hospital broadcasts.')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((req) => {
                    const reqIdStr = String(req.id);
                    const isCommitted =
                      committedRequestIds.includes(reqIdStr) || Boolean(req.has_responded);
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
                      <div
                        key={req.id}
                        className="sbdn-subcard p-4 sm:p-5 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4"
                      >
                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wider"
                              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                            >
                              {req.urgency_level || tr('urgencyUrgentDefault', 'Urgent')}
                            </span>
                            <h3 className="font-semibold text-base break-words" style={{ color: '#1E2421' }}>
                              {req.hospital_name || tr('networkHospitalDefault', 'Network Hospital')}
                            </h3>
                          </div>
                          <p className="text-sm break-words" style={{ color: '#1E2421' }}>
                            {tr('bloodGroupRequiredLabel', 'Blood Group Required')}:{' '}
                            <span className="font-semibold" style={{ color: '#1F5C4D' }}>
                              {req.blood_group}
                            </span>
                            <span className="mx-2">•</span>
                            {tr('unitsNeededLabel', 'Units Needed')}:{' '}
                            <span className="font-semibold">
                              {req.units_needed} {tr('unitSingularSuffix', 'Unit(s)')}
                            </span>
                          </p>
                          <p className="text-xs break-words" style={{ color: '#55605B' }}>
                            {tr('locationWardLabel', 'Location / Ward')}:{' '}
                            <strong style={{ color: '#1E2421' }}>
                              {req.location || tr('emergencyWardDefault', 'Emergency Ward')}
                            </strong>
                          </p>
                          {distanceKm && (
                            <p className="text-xs font-semibold mt-1" style={{ color: '#1F5C4D' }}>
                              {tr('approxPrefix', 'Approx.')} <span>{distanceKm}</span> {tr('kmAwaySuffix', 'km away')}
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => respondToEmergency(req)}
                          disabled={isDisabled}
                          aria-disabled={isDisabled}
                          className="w-full lg:w-auto px-6 py-3 rounded-[12px] font-semibold text-sm transition cursor-pointer shrink-0"
                          style={
                            isCommitted || isSubmitting
                              ? { backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #1F5C4D', cursor: 'not-allowed' }
                              : isAvailable && !isOnCooldown
                              ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                              : { backgroundColor: '#DDD5C5', color: '#55605B', cursor: 'not-allowed' }
                          }
                        >
                          {buttonLabel}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="sbdn-card p-5 sm:p-8 space-y-4">
            <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
              {tr('commitmentLogHeading', 'Your Emergency Commitment Log')}
            </h2>
            <p className="text-xs" style={{ color: '#55605B' }}>
              {tr('commitmentLogSub', 'History of hospital emergencies you have responded to.')}
            </p>

            {myResponses.length === 0 ? (
              <div className="sbdn-subcard border-dashed p-8 text-center text-sm" style={{ color: '#55605B' }}>
                {tr('noCommitmentResponses', "You haven't responded to any broadcasts yet.")}
              </div>
            ) : (
              <div className="space-y-3">
                {myResponses.map((item, index) => (
                  <div
                    key={index}
                    className="sbdn-subcard p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                  >
                    <div className="min-w-0">
                      <h4 className="font-semibold break-words" style={{ color: '#1E2421' }}>
                        {item.location || tr('hospitalEmergencyWardDefault', 'Hospital Emergency Ward')}
                      </h4>
                      <p className="text-xs" style={{ color: '#55605B' }}>
                        {t('bloodGroup')}: <span className="font-semibold">{item.blood_group}</span> |{' '}
                        {tr('urgencyLabelPrefix', 'Urgency')}: {item.urgency_level}
                      </p>
                      <p className="text-[11px] mt-0.5" style={{ color: '#55605B' }}>
                        {tr('committedOnPrefix', 'Committed On')}: {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className="font-semibold text-xs px-3 py-1 rounded-full shrink-0"
                      style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                    >
                      {tr('confirmedCommitmentBadge', 'Confirmed Commitment')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'appointments' && (
          <div className="sbdn-card p-5 sm:p-8 space-y-4">
            <div>
              <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                {tr('scheduledAppointmentsHeading', 'Your Scheduled Donation Appointments')}
              </h2>
              <p className="text-xs" style={{ color: '#55605B' }}>
                {tr('scheduledAppointmentsSub', 'Review appointments and download certificates once completed by the hospital.')}
              </p>
            </div>

            {appointments.length === 0 ? (
              <div className="sbdn-subcard border-dashed p-8 text-center text-sm" style={{ color: '#55605B' }}>
                {tr('noScheduledAppointments', 'No active donation appointments scheduled yet.')}
              </div>
            ) : (
              <div className="space-y-4">
                {appointments.map((appt, index) => {
                  const isCompleted = appt.status === 'Completed';
                  const apptKey = appt.id ?? `appt-${index}`;
                  const locationKeyword = appt.hospital_address || appt.location || appt.hospital_name || '';
                  const resolved = resolvedLocations[apptKey];
                  const lookupState = geocodingStatus[apptKey];

                  const mapLat = resolved?.lat ?? appt.latitude;
                  const mapLng = resolved?.lng ?? appt.longitude;

                  return (
                    <div key={apptKey} className="sbdn-subcard p-4 sm:p-5 flex flex-col gap-4">
                      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                        <div className="space-y-1 min-w-0">
                          <span
                            className="inline-block text-xs font-semibold px-3 py-0.5 rounded-full"
                            style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                          >
                            {tr('statusLabelPrefix', 'Status')}: {appt.status || tr('statusScheduledDefault', 'Scheduled')}
                          </span>
                          <h4 className="font-semibold text-base mt-1 break-words" style={{ color: '#1E2421' }}>
                            {appt.hospital_name}
                          </h4>
                          <p className="text-xs break-words" style={{ color: '#55605B' }}>
                            {tr('addressPrefix', 'Address')}: {appt.hospital_address || appt.location || tr('mainHospitalWardDefault', 'Main Hospital Ward')}
                          </p>
                          <p className="text-xs" style={{ color: '#55605B' }}>
                            {tr('contactPrefix', 'Contact')}: <span>{appt.hospital_phone || tr('availableViaPortalDefault', 'Available via portal')}</span>
                          </p>
                          <p className="text-xs font-semibold mt-2" style={{ color: '#1F5C4D' }}>
                            {tr('scheduledTimePrefix', 'Scheduled Time')}:{' '}
                            <span>
                              {new Date(appt.appointment_date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                            </span>
                          </p>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center gap-2 w-full lg:w-auto shrink-0">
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
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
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
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                            >
                              {t('downloadCertificate')}
                            </button>
                          ) : (
                            <div
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold text-center"
                              style={{ backgroundColor: '#EDE5D5', color: '#55605B', border: '1px solid #DDD5C5' }}
                            >
                              {tr('waitForCompletionLabel', 'Wait for completion')}
                            </div>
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
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                              style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
                            >
                              {tr('declineBtn', 'Decline')}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 pt-3 space-y-2 min-w-0" style={{ borderTop: '1px solid #DDD5C5' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold break-words" style={{ color: '#1E2421' }}>
                              {tr('hospitalNavMapTitle', 'Hospital Navigation Map')}
                              {locationKeyword ? (
                                <>
                                  {' '}
                                  — {tr('searchedKeywordPrefix', 'searched keyword')}:{' '}
                                  <span style={{ color: '#1F5C4D' }}>&ldquo;{locationKeyword}&rdquo;</span>
                                </>
                              ) : null}
                            </p>
                            {lookupState === 'searching' && (
                              <p className="text-xs" style={{ color: '#55605B' }}>
                                {tr('searchingCoordsPrefix', 'Searching map coordinates for')} &ldquo;{locationKeyword}&rdquo;...
                              </p>
                            )}
                            {resolved?.displayName && lookupState === 'found' && (
                              <p className="text-xs truncate max-w-2xl" style={{ color: '#55605B' }}>
                                {tr('locatedPrefix', 'Located')}: {resolved.displayName}
                              </p>
                            )}
                            {lookupState === 'not_found' && (
                              <p className="text-xs" style={{ color: '#55605B' }}>
                                {tr('exactMatchNotFoundPrefix', 'Exact match not found for')} &ldquo;{locationKeyword}&rdquo;;{' '}
                                {tr('showingDefaultCoordsSuffix', 'showing default/saved coordinates.')}
                              </p>
                            )}
                          </div>

                          {(locationKeyword || appt.hospital_name) && (
                            <button
                              type="button"
                              onClick={() => {
                                geocodeCache.delete(
                                  `${locationKeyword.trim().toLowerCase()}|${(appt.hospital_name || '').trim().toLowerCase()}`
                                );
                                locateAppointmentKeyword(
                                  apptKey,
                                  locationKeyword,
                                  appt.hospital_name,
                                  appt.latitude,
                                  appt.longitude
                                );
                              }}
                              className="px-3 py-1.5 rounded-[10px] text-xs font-semibold transition cursor-pointer shrink-0"
                              style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                            >
                              {lookupState === 'searching'
                                ? tr('searchingBtn', 'Searching...')
                                : tr('reSearchLocationBtn', 'Re-search Location')}
                            </button>
                          )}
                        </div>

                        <div className="sbdn-scroll-x">
                          <MapView
                            latitude={mapLat}
                            longitude={mapLng}
                            popupText={resolved?.displayName || appt.hospital_name}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'leaderboard' && (
          <div className="sbdn-card p-5 sm:p-8 space-y-6">
            <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
              {tr('donorImpactLeaderboardHeading', 'Donor Impact Leaderboard')}
            </h2>
            {leaderboard.length === 0 ? (
              <div className="py-12 text-center text-sm" style={{ color: '#55605B' }}>
                {tr('loadingDonorRankings', 'Loading donor rankings...')}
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
                        className="sbdn-serif w-10 h-10 rounded-[12px] flex items-center justify-center font-semibold text-sm shrink-0"
                        style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                      >
                        #{donor.rank}
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold text-sm break-words" style={{ color: '#1E2421' }}>
                            {donor.name}
                          </h4>
                          <span
                            className="font-semibold text-xs px-2.5 py-0.5 rounded-full"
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
                        <p className="text-xs italic mt-0.5 break-words" style={{ color: '#55605B' }}>
                          &ldquo;{donor.motivationalComment}&rdquo;
                        </p>
                      </div>
                    </div>
                    <div
                      className="text-left sm:text-right w-full sm:w-auto flex sm:flex-col justify-between pt-2 sm:pt-0 shrink-0"
                      style={{ borderTop: '1px solid #DDD5C5' }}
                    >
                      <p className="text-sm font-semibold" style={{ color: '#1F5C4D' }}>
                        {donor.reward_points} {tr('ptsSuffix', 'pts')}
                      </p>
                      <p className="text-xs font-medium" style={{ color: '#55605B' }}>
                        {donor.total_donations} {tr('donationsSuffix', 'Donations')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'profile' && (
          <div className="space-y-6 min-w-0">
            <div className="sbdn-card p-5 sm:p-8 space-y-6">
              <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                {tr('donorHealthProfileHeading', 'Donor Health Profile & Eligibility')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {t('fullName')}
                  </p>
                  <p className="text-base font-semibold mt-1 truncate" style={{ color: '#1E2421' }}>
                    {user.name}
                  </p>
                </div>
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {t('emailAddress')}
                  </p>
                  <p className="text-base font-semibold mt-1 truncate" style={{ color: '#1E2421' }}>
                    {user.email}
                  </p>
                </div>
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {tr('registeredBloodGroupLabel', 'Registered Blood Group')}
                  </p>
                  <p className="text-base font-semibold mt-1" style={{ color: '#1F5C4D' }}>
                    {user.blood_group || tr('notSpecifiedDefault', 'Not Specified')}
                  </p>
                </div>
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {tr('currentStandbyStatusLabel', 'Current Standby Status')}
                  </p>
                  <p className="text-base font-semibold mt-1" style={{ color: '#1F5C4D' }}>
                    {isAvailable
                      ? tr('activeAndAvailableText', 'Active & Available')
                      : tr('restingUnavailableText', 'Resting / Unavailable')}
                  </p>
                </div>
                {user.next_eligible_date && (
                  <div className="sm:col-span-2 sbdn-subcard p-4" style={{ borderColor: '#1F5C4D' }}>
                    <p className="text-xs font-semibold uppercase" style={{ color: '#1F5C4D' }}>
                      {tr('nextEligibleDateLabel', 'Next Eligible Donation Date')}
                    </p>
                    <p className="text-base font-semibold mt-1" style={{ color: '#1E2421' }}>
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