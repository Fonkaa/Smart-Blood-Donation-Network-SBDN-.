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
import { useLanguage } from '../hooks/useLanguage';
import enLocale from '../locales/en';
import amLocale from '../locales/am';
import omLocale from '../locales/om';
const LOCAL_DICTS = {
  en: enLocale || {},
  am: amLocale || {},
  om: omLocale || {},
};

const EXTRA_TRANSLATIONS = {
  am: {
    liveFeed: 'ቀጥታ የድንገተኛ ጊዜ መግቢያ',
    commitmentLog: 'የቁርጠኝነት ሎግ',
    appointments: 'ቀጠሮዎች',
    leaderboard: 'የመሪ ሰሌዳ',
    healthProfile: 'የጤና መገለጫ እና AI ረዳት',
    standbyStatus: 'የመጠባበቂያ ሁኔታ',
    standbyDesc: 'የድንገተኛ ጊዜ ጥሪ ማሳወቂያዎችን ለመቀበል ዝግጁ መሆንዎን ይቀያይሩ።',
    statusAvailable: 'ሁኔታ፡ ዝግጁ ነኝ',
    statusResting: 'ሁኔታ፡ በእረፍት ላይ',
    rewardsProgram: 'የሽልማት ፕሮግራም',
    currentStanding: 'የአሁኑ አቋም',
    rewardsDesc: 'ሆስፒታሉ ልገሳዎን ሲያጠናቅቅ እና ሰርተፍኬት ሲሰጥ +50 የሽልማት ነጥቦችን እና የጀግና ባጅ ያገኛሉ።',
    rewardPoints: 'የሽልማት ነጥቦች',
    totalDonations: 'ጠቅላላ ልገሳዎች',
    activeBroadcasts: 'ንቁ የድንገተኛ ጊዜ ጥሪዎች',
    broadcastSyncDesc: 'ከኔትወርኩ ዳታቤዝ ጋር በቀጥታ የሚመሳሰሉ ቀጥታ ማሳወቂያዎች።',
    loadingBroadcasts: 'ቀጥታ የድንገተኛ ጊዜ ጥሪዎች በመጫን ላይ ናቸው...',
    noActiveRequests: 'በአሁኑ ጊዜ ንቁ የድንገተኛ ጊዜ ጥያቄ የለም።',
    activeSubDesc: 'ዝግጁነትዎ በርቷል። ሆስፒታል ሲጠይቅ ወዲያውኑ ማሳወቂያ ይደርስዎታል።',
    bloodGroupRequired: 'የሚፈለገው የደም ዓይነት',
    unitsNeeded: 'የሚያስፈልጉ ዩኒቶች',
    locationWard: 'ቦታ / ክፍል',
    iCanDonate: 'መለገስ እችላለሁ',
    switchAvailable: 'ሁኔታን ወደ ዝግጁ ይቀይሩ',
    cooldownActive: 'የጤና ማገገሚያ እረፍት ጊዜ ንቁ ነው',
    cooldownDesc: 'ከቅርብ ጊዜ ልገሳዎ በኋላ በማገገም ላይ ነዎት። እንደገና ለመለገስ ብቁ የሚሆኑት በ',
    cooldownActiveBtn: 'የእረፍት ጊዜ ንቁ ነው',
    commitmentLogTitle: 'የድንገተኛ ጊዜ ቁርጠኝነት ሎግዎ',
    commitmentLogDesc: 'ምላሽ የሰጡባቸው የሆስፒታል የድንገተኛ ጊዜ ጥሪዎች ታሪክ።',
    noCommitmentsYet: 'እስካሁን ለምንም ጥሪ ምላሽ አልሰጡም።',
    scheduledAppointments: 'የተያዙ የደም ልገሳ ቀጠሮዎችዎ',
    appointmentsDesc: 'ቀጠሮዎችን ይገምግሙ እና በሆስፒታሉ ሲጠናቀቁ ሰርተፍኬት ያውርዱ።',
    noAppointmentsYet: 'እስካሁን የተያዘ የደም ልገሳ ቀጠሮ የለም።',
    downloadCertificate: 'ሰርተፍኬት አውርድ',
    waitForCompletion: 'መጠናቀቁን ይጠብቁ',
    leaderboardTitle: 'የለጋሾች ተጽዕኖ መሪ ሰሌዳ',
    loadingRankings: 'የለጋሾች ደረጃ በመጫን ላይ ነው...',
    healthProfileTitle: 'የለጋሽ የጤና መገለጫ እና ብቁነት',
    fullName: 'ሙሉ ስም',
    emailAddress: 'የኢሜይል አድራሻ',
    registeredBloodGroup: 'የተመዘገበ የደም ዓይነት',
    currentStandbyStatus: 'የአሁኑ የመጠባበቂያ ሁኔታ',
    nextEligibleDate: 'ቀጣይ ብቁ የሚሆኑበት ቀን',
  },
  om: {
    liveFeed: 'Soora Yeroo Tasaa Kallattiin',
    commitmentLog: 'Galmee Waadaa',
    appointments: 'Beellamawwan',
    leaderboard: 'Gabatee Dursitootaa',
    healthProfile: 'Piroofaayilii Fayyaa fi Gargaaraa AI',
    standbyStatus: 'Haala Qophii Eeggannoo',
    standbyDesc: 'Beeksisa waamicha yeroo tasaa fudhachuuf qophii ta’uu keessan jijjiiraa.',
    statusAvailable: 'Haala: Qophii dha',
    statusResting: 'Haala: Boqonnaa irra',
    rewardsProgram: 'Sagantaa Badhaasaa',
    currentStanding: 'Sadarkaa Ammaa',
    rewardsDesc: 'Hospitaalli arjooma keessan erga xumuree fi waraqaa ragaa kennee booda qabxii badhaasaa +50 fi badhaajaa gootaa argattu.',
    rewardPoints: 'Qabxii Badhaasaa',
    totalDonations: 'Waliigala Arjoomawwan',
    activeBroadcasts: 'Waamicha Yeroo Tasaa Hojiirra Jiran',
    broadcastSyncDesc: 'Beeksisa kallattiin kuusaa deetaa neetworkii wajjin wal-simatan.',
    loadingBroadcasts: 'Waamicha yeroo tasaa kallattiin fe’amaa jira...',
    noActiveRequests: 'Yeroo ammaa gaaffiin yeroo tasaa hojiirra jiru hin jiru.',
    activeSubDesc: 'Qophiin keessan hojiirra jira. Hospitaalli yeroo gaafatu battalumatti beeksifamtu.',
    bloodGroupRequired: 'Gosa Dhiigaa Barbaadamu',
    unitsNeeded: 'Yuunitii Barbaadamu',
    locationWard: 'Bakka / Kutaa',
    iCanDonate: 'Arjoomuu Nan Danda’a',
    switchAvailable: 'Haala gara Qophiitti Jijjiiri',
    cooldownActive: 'Yeroon Boqonnaa Fayyaa Hojiirra Jira',
    cooldownDesc: 'Arjooma dhihoo keessanii booda fayyaa deebi’aa jirtu. Irra deebitanii arjoomuuf kan dandeessan guyyaa',
    cooldownActiveBtn: 'Yeroon Boqonnaa Hojiirra Jira',
    commitmentLogTitle: 'Galmee Waadaa Yeroo Tasaa Keessanii',
    commitmentLogDesc: 'Seenaa waamicha yeroo tasaa hospitaalaa kan deebii kennitaniif.',
    noCommitmentsYet: 'Hanga ammaatti waamicha tokkollee hin deebisne.',
    scheduledAppointments: 'Beellama Arjooma Dhiigaa Qabaman',
    appointmentsDesc: 'Beellamawwan ilaalaa fi yeroo hospitaali xumuru waraqaa ragaa buufadhaa.',
    noAppointmentsYet: 'Hanga ammaatti beellamni arjooma dhiigaa qabame hin jiru.',
    downloadCertificate: 'Waraqaa Ragaa Buufadhu',
    waitForCompletion: 'Xumuramuu Eegaa',
    leaderboardTitle: 'Gabatee Dursitoota Arjoomtootaa',
    loadingRankings: 'Sadarkaan arjoomtootaa fe’amaa jira...',
    healthProfileTitle: 'Piroofaayilii Fayyaa fi Ulaagaa Arjoomtootaa',
    fullName: 'Maqaa Guutuu',
    emailAddress: 'Teessoo Iimeelii',
    registeredBloodGroup: 'Gosa Dhiigaa Galmaa’e',
    currentStandbyStatus: 'Haala Qophii Ammaa',
    nextEligibleDate: 'Guyyaa Itti Aanee Arjoomuu Dandeessan',
  },
};

const geocodeCache = new Map();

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
  const langCtx = useLanguage() || {};
  const activeLang =
    langCtx.locale ||
    localStorage.getItem('sbdn_lang') ||
    localStorage.getItem('app_lang') ||
    'en';

  const tr = useCallback(
    (key, fallbackText) => {
      if (LOCAL_DICTS[activeLang]?.[key]) return LOCAL_DICTS[activeLang][key];
      if (EXTRA_TRANSLATIONS[activeLang]?.[key]) return EXTRA_TRANSLATIONS[activeLang][key];
      if (typeof langCtx.t === 'function') {
        const ctxVal = langCtx.t(key);
        if (ctxVal && ctxVal !== key) return ctxVal;
      }
      if (LOCAL_DICTS.en?.[key]) return LOCAL_DICTS.en[key];
      return fallbackText;
    },
    [activeLang, langCtx]
  );

  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [myResponses, setMyResponses] = useState([]);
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
  const navigate = useNavigate();

  // Trigger Google Translate once when switching tabs or language (no loop)
  useEffect(() => {
    const lang = localStorage.getItem('sbdn_lang') || localStorage.getItem('app_lang') || activeLang;
    if (!lang || lang === 'en') return;

    const timer = setTimeout(() => {
      const googleSelect = document.querySelector('.goog-te-combo');
      if (googleSelect && googleSelect.value !== lang) {
        googleSelect.value = lang;
        googleSelect.dispatchEvent(new Event('change'));
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [activeTab, activeLang]);

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    if (!storedUser || storedUser.role !== 'donor') {
      navigate('/login');
      return;
    }
    setUser(storedUser);
    setIsAvailable(storedUser.is_available ?? true);

    fetchDonorStats();
    fetchEmergencyRequests();
    fetchAppointments();
    fetchLeaderboard();

    const handleFulfilledEvent = (payload) => {
      if (payload?.requestId) {
        setRequests((prev) =>
          prev.filter((r) => String(r.id) !== String(payload.requestId))
        );
      }
      fetchEmergencyRequests();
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
            badge: payload.donor.current_badge || 'Active Contributor',
          });
        } else if (payload?.pointsAwarded) {
          setRewardData((prev) => ({
            ...prev,
            points: (Number(prev.points) || 0) + Number(payload.pointsAwarded),
            donations: (Number(prev.donations) || 0) + 1,
          }));
        }
        fetchDonorStats();
      }

      fetchEmergencyRequests();
      fetchLeaderboard();
      fetchAppointments();
    };

    socket.on('new_emergency_broadcast', () => {
      fetchEmergencyRequests();
    });
    socket.on('donor_responded', () => {
      fetchLeaderboard();
    });
    socket.on('leaderboard_updated', () => {
      fetchLeaderboard();
      fetchDonorStats();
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
      fetchDonorStats();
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

  const fetchDonorStats = async () => {
    try {
      const res = await API.get('/donor/profile-stats');
      if (res.data.profile) {
        const p = res.data.profile;
        setRewardData({
          points: p.reward_points || 0,
          donations: p.total_donations || 0,
          badge: p.current_badge || 'Newcomer',
        });
        setUser((prev) => ({ ...prev, ...p }));
        setIsAvailable(p.is_available ?? true);
      }
      if (res.data.donationHistory) {
        setMyResponses(res.data.donationHistory);
      }
    } catch (err) {
      console.error('Failed to load donor profile stats', err);
    }
  };

  const fetchEmergencyRequests = async () => {
    try {
      const res = await API.get('/blood/requests');
      const list = Array.isArray(res.data) ? res.data : [];
      const activeOnly = list.filter((req) => !isRequestClosedOrCompleted(req));
      setRequests(activeOnly);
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
        `You are in your 56-day health recovery cooldown period until ${new Date(user.next_eligible_date).toLocaleDateString()}.`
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

      toast.success(`Status updated to: ${newStatus ? 'Available to Donate' : 'Resting / Unavailable'}`);
    } catch (err) {
      toast.error('Failed to update availability status.');
    }
  };

  const respondToEmergency = async (req) => {
    if (user?.next_eligible_date && new Date() < new Date(user.next_eligible_date)) {
      toast.error(`Cooldown active. Eligible again on ${new Date(user.next_eligible_date).toLocaleDateString()}.`);
      return;
    }

    const loadingToast = toast.loading('Sending response to hospital...');
    try {
      await API.post(`/blood/respond/${req.id}`);
      toast.dismiss(loadingToast);
      toast.success('Commitment recorded! +50 reward points will be awarded once the hospital completes your donation.');
      fetchDonorStats();
      fetchEmergencyRequests();
      fetchLeaderboard();
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || 'Failed to record response.');
    }
  };

  const navItems = [
    { id: 'live', label: `${tr('liveFeed', 'Live Emergency Feed')} (${requests.length})`, icon: '🚨' },
    { id: 'history', label: `${tr('commitmentLog', 'Commitment Log')} (${myResponses.length})`, icon: '📜' },
    { id: 'appointments', label: `${tr('appointments', 'Appointments')} (${appointments.length})`, icon: '📅' },
    { id: 'leaderboard', label: tr('leaderboard', 'Impact Leaderboard'), icon: '🏆' },
    { id: 'profile', label: tr('healthProfile', 'Health Profile & AI Assistant'), icon: '👤' },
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
        .goog-te-banner-frame.skiptranslate, body > .skiptranslate { display: none !important; }
        body { top: 0px !important; }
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
                {tr('cooldownActive', 'Health Recovery Cooldown Active')}
              </h4>
              <p className="text-xs break-words" style={{ color: '#55605B' }}>
                {tr(
                  'cooldownDesc',
                  'You are recovering from your recent donation. Your account is resting and will become eligible to donate again on'
                )}{' '}
                <strong className="notranslate" style={{ color: '#1E2421' }}>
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
              {tr('standbyStatus', 'Standby Availability Status')}
            </h3>
            <p className="text-xs" style={{ color: '#55605B' }}>
              {tr('standbyDesc', 'Toggle whether you are currently ready to receive emergency broadcast alerts.')}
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
              ? tr('statusAvailable', 'Status: Available')
              : tr('statusResting', 'Status: Resting')}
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
                  {tr('rewardsProgram', 'Donor Rewards & Milestone Program')}
                </span>
                <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold break-words">
                  {tr('currentStanding', 'Current Standing')}: {rewardData.badge}
                </h2>
                <p className="text-xs sm:text-sm max-w-lg leading-relaxed" style={{ color: 'rgba(245, 238, 226, 0.88)' }}>
                  {tr(
                    'rewardsDesc',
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
                    {tr('rewardPoints', 'Reward Points')}
                  </p>
                  <p className="notranslate sbdn-serif text-2xl sm:text-3xl font-semibold mt-1">{rewardData.points}</p>
                </div>
                <div className="pl-6" style={{ borderLeft: '1px solid rgba(245, 238, 226, 0.25)' }}>
                  <p className="text-xs font-semibold uppercase" style={{ color: 'rgba(245, 238, 226, 0.78)' }}>
                    {tr('totalDonations', 'Total Donations')}
                  </p>
                  <p className="notranslate sbdn-serif text-2xl sm:text-3xl font-semibold mt-1">{rewardData.donations}</p>
                </div>
              </div>
            </div>

            <div className="sbdn-card p-5 sm:p-8">
              <div className="flex justify-between items-center gap-3 mb-6">
                <div className="min-w-0">
                  <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                    {tr('activeBroadcasts', 'Active Hospital Emergency Broadcasts')}
                  </h2>
                  <p className="text-xs" style={{ color: '#55605B' }}>
                    {tr('broadcastSyncDesc', 'Real-time alerts syncing directly with the network database.')}
                  </p>
                </div>
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: '#1F5C4D' }}
                />
              </div>

              {loading ? (
                <div className="py-12 text-center text-sm" style={{ color: '#55605B' }}>
                  {tr('loadingBroadcasts', 'Loading live emergency broadcasts...')}
                </div>
              ) : requests.length === 0 ? (
                <div className="sbdn-subcard border-dashed p-8 sm:p-10 text-center">
                  <p className="font-semibold text-base sm:text-lg" style={{ color: '#1E2421' }}>
                    {tr('noActiveRequests', 'No active emergency requests right now.')}
                  </p>
                  <p className="text-xs mt-1" style={{ color: '#55605B' }}>
                    {tr('activeSubDesc', 'Your availability is active. You will be instantly notified when a hospital broadcasts.')}
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {requests.map((req) => {
                    const distanceKm = calculateDistance(user.latitude, user.longitude, req.latitude, req.longitude);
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
                              {req.urgency_level || 'Urgent'}
                            </span>
                            <h3 className="font-semibold text-base break-words" style={{ color: '#1E2421' }}>
                              {req.hospital_name || 'Network Hospital'}
                            </h3>
                          </div>
                          <p className="text-sm break-words" style={{ color: '#1E2421' }}>
                            {tr('bloodGroupRequired', 'Blood Group Required')}:{' '}
                            <span className="notranslate font-semibold" style={{ color: '#1F5C4D' }}>
                              {req.blood_group}
                            </span>
                            <span className="mx-2">•</span>
                            {tr('unitsNeeded', 'Units Needed')}:{' '}
                            <span className="notranslate font-semibold">{req.units_needed} Unit(s)</span>
                          </p>
                          <p className="text-xs break-words" style={{ color: '#55605B' }}>
                            {tr('locationWard', 'Location / Ward')}:{' '}
                            <strong style={{ color: '#1E2421' }}>{req.location || 'Emergency Ward'}</strong>
                          </p>
                          {distanceKm && (
                            <p className="text-xs font-semibold mt-1" style={{ color: '#1F5C4D' }}>
                              Approx. <span className="notranslate">{distanceKm}</span> km away
                            </p>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => respondToEmergency(req)}
                          disabled={!isAvailable || isOnCooldown}
                          className="w-full lg:w-auto px-6 py-3 rounded-[12px] font-semibold text-sm transition cursor-pointer shrink-0"
                          style={
                            isAvailable && !isOnCooldown
                              ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                              : { backgroundColor: '#DDD5C5', color: '#55605B', cursor: 'not-allowed' }
                          }
                        >
                          {isOnCooldown
                            ? tr('cooldownActiveBtn', 'Cooldown Active')
                            : isAvailable
                            ? tr('iCanDonate', 'I Can Donate')
                            : tr('switchAvailable', 'Switch Status to Available')}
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
              {tr('commitmentLogTitle', 'Your Emergency Commitment Log')}
            </h2>
            <p className="text-xs" style={{ color: '#55605B' }}>
              {tr('commitmentLogDesc', 'History of hospital emergencies you have responded to.')}
            </p>

            {myResponses.length === 0 ? (
              <div className="sbdn-subcard border-dashed p-8 text-center text-sm" style={{ color: '#55605B' }}>
                {tr('noCommitmentsYet', "You haven't responded to any broadcasts yet.")}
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
                        {item.location || 'Hospital Emergency Ward'}
                      </h4>
                      <p className="text-xs" style={{ color: '#55605B' }}>
                        Blood Group: <span className="notranslate font-semibold">{item.blood_group}</span> | Urgency:{' '}
                        {item.urgency_level}
                      </p>
                      <p className="notranslate text-[11px] mt-0.5" style={{ color: '#55605B' }}>
                        Committed On: {new Date(item.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span
                      className="font-semibold text-xs px-3 py-1 rounded-full shrink-0"
                      style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                    >
                      Confirmed Commitment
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
                {tr('scheduledAppointments', 'Your Scheduled Donation Appointments')}
              </h2>
              <p className="text-xs" style={{ color: '#55605B' }}>
                {tr('appointmentsDesc', 'Review appointments and download certificates once completed by the hospital.')}
              </p>
            </div>

            {appointments.length === 0 ? (
              <div className="sbdn-subcard border-dashed p-8 text-center text-sm" style={{ color: '#55605B' }}>
                {tr('noAppointmentsYet', 'No active donation appointments scheduled yet.')}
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
                            Status: {appt.status || 'Scheduled'}
                          </span>
                          <h4 className="font-semibold text-base mt-1 break-words" style={{ color: '#1E2421' }}>
                            {appt.hospital_name}
                          </h4>
                          <p className="text-xs break-words" style={{ color: '#55605B' }}>
                            Address: {appt.hospital_address || appt.location || 'Main Hospital Ward'}
                          </p>
                          <p className="text-xs" style={{ color: '#55605B' }}>
                            Contact: <span className="notranslate">{appt.hospital_phone || 'Available via portal'}</span>
                          </p>
                          <p className="text-xs font-semibold mt-2" style={{ color: '#1F5C4D' }}>
                            Scheduled Time:{' '}
                            <span className="notranslate">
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
                                  toast.success('Appointment confirmed successfully!');
                                  fetchAppointments();
                                } catch (err) {
                                  toast.error('Failed to confirm appointment.');
                                }
                              }}
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                            >
                              Accept Appointment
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
                                toast.success('Official Certificate downloaded successfully!');
                              }}
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                            >
                              {tr('downloadCertificate', 'Download Certificate')}
                            </button>
                          ) : (
                            <div
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold text-center"
                              style={{ backgroundColor: '#EDE5D5', color: '#55605B', border: '1px solid #DDD5C5' }}
                            >
                              {tr('waitForCompletion', 'Wait for completion')}
                            </div>
                          )}

                          {appt.status !== 'Cancelled' && !isCompleted && (
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await API.put(`/hospital/appointment/${appt.id}`, { status: 'Cancelled' });
                                  toast.error('Appointment cancelled.');
                                  fetchAppointments();
                                } catch (err) {
                                  toast.error('Failed to cancel appointment.');
                                }
                              }}
                              className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                              style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
                            >
                              Decline
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-2 pt-3 space-y-2 min-w-0" style={{ borderTop: '1px solid #DDD5C5' }}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-semibold break-words" style={{ color: '#1E2421' }}>
                              Hospital Navigation Map
                              {locationKeyword ? (
                                <>
                                  {' '}
                                  — searched keyword:{' '}
                                  <span style={{ color: '#1F5C4D' }}>&ldquo;{locationKeyword}&rdquo;</span>
                                </>
                              ) : null}
                            </p>
                            {lookupState === 'searching' && (
                              <p className="text-xs" style={{ color: '#55605B' }}>
                                Searching map coordinates for &ldquo;{locationKeyword}&rdquo;...
                              </p>
                            )}
                            {resolved?.displayName && lookupState === 'found' && (
                              <p className="text-xs truncate max-w-2xl" style={{ color: '#55605B' }}>
                                Located: {resolved.displayName}
                              </p>
                            )}
                            {lookupState === 'not_found' && (
                              <p className="text-xs" style={{ color: '#55605B' }}>
                                Exact match not found for &ldquo;{locationKeyword}&rdquo;; showing default/saved coordinates.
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
                              {lookupState === 'searching' ? 'Searching...' : 'Re-search Location'}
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
              {tr('leaderboardTitle', 'Donor Impact Leaderboard')}
            </h2>
            {leaderboard.length === 0 ? (
              <div className="py-12 text-center text-sm" style={{ color: '#55605B' }}>
                {tr('loadingRankings', 'Loading donor rankings...')}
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
                          <h4 className="font-semibold text-sm break-words" style={{ color: '#1E2421' }}>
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
                        <p className="text-xs italic mt-0.5 break-words" style={{ color: '#55605B' }}>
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

        {activeTab === 'profile' && (
          <div className="space-y-6 min-w-0">
            <div className="sbdn-card p-5 sm:p-8 space-y-6">
              <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                {tr('healthProfileTitle', 'Donor Health Profile & Eligibility')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {tr('fullName', 'Full Name')}
                  </p>
                  <p className="text-base font-semibold mt-1 truncate" style={{ color: '#1E2421' }}>
                    {user.name}
                  </p>
                </div>
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {tr('emailAddress', 'Email Address')}
                  </p>
                  <p className="text-base font-semibold mt-1 truncate" style={{ color: '#1E2421' }}>
                    {user.email}
                  </p>
                </div>
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {tr('registeredBloodGroup', 'Registered Blood Group')}
                  </p>
                  <p className="notranslate text-base font-semibold mt-1" style={{ color: '#1F5C4D' }}>
                    {user.blood_group || 'Not Specified'}
                  </p>
                </div>
                <div className="sbdn-subcard p-4">
                  <p className="text-xs font-semibold uppercase" style={{ color: '#55605B' }}>
                    {tr('currentStandbyStatus', 'Current Standby Status')}
                  </p>
                  <p className="text-base font-semibold mt-1" style={{ color: '#1F5C4D' }}>
                    {isAvailable ? 'Active & Available' : 'Resting / Unavailable'}
                  </p>
                </div>
                {user.next_eligible_date && (
                  <div className="sm:col-span-2 sbdn-subcard p-4" style={{ borderColor: '#1F5C4D' }}>
                    <p className="text-xs font-semibold uppercase" style={{ color: '#1F5C4D' }}>
                      {tr('nextEligibleDate', 'Next Eligible Donation Date')}
                    </p>
                    <p className="notranslate text-base font-semibold mt-1" style={{ color: '#1E2421' }}>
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