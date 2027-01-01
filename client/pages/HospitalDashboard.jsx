import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import { socket } from '../services/socket';
import { useLanguage } from '../context/LanguageContext';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const COMPONENT_TYPES = ['Whole Blood', 'Red Blood Cells', 'Plasma', 'Platelets'];
const COMPONENT_SHELF_LIFE_DAYS = {
  'Whole Blood': 35,
  'Red Blood Cells': 42,
  Plasma: 365,
  Platelets: 5,
};
const PROXIMITY_RADIUS_METERS = 100;

function suggestExpiryDate(collectedAt, componentType) {
  if (!collectedAt) return '';
  const dt = new Date(collectedAt);
  if (Number.isNaN(dt.getTime())) return '';
  dt.setDate(dt.getDate() + (COMPONENT_SHELF_LIFE_DAYS[componentType] ?? 35));
  return dt.toISOString().slice(0, 10);
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function resolveLocationCoords(keyword, fallbackLat, fallbackLng, fallbackLabel = 'Hospital Coordinates') {
  const latNum = parseFloat(fallbackLat);
  const lngNum = parseFloat(fallbackLng);
  const hasFallback = !Number.isNaN(latNum) && !Number.isNaN(lngNum);

  const cleaned = (keyword || '').trim();
  if (!cleaned) {
    return hasFallback ? { lat: latNum, lng: lngNum, displayName: fallbackLabel } : null;
  }

  try {
    const query = /ethiopia/i.test(cleaned) ? cleaned : `${cleaned}, Ethiopia`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=et&q=${encodeURIComponent(query)}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        return {
          lat: parseFloat(data[0].lat),
          lng: parseFloat(data[0].lon),
          displayName: data[0].display_name || cleaned,
        };
      }
    }
  } catch {
    // Fallback to provided coordinates if network geocoding fails
  }

  return hasFallback ? { lat: latNum, lng: lngNum, displayName: cleaned } : null;
}

// One completed donation counts as one unit.
function getRequiredUnits(req) {
  return Math.max(parseInt(req?.units_needed, 10) || 1, 1);
}

function getDonatedUnits(req) {
  const responses = Array.isArray(req?.responses) ? req.responses : [];
  const completed = responses.filter(
    (d) => String(d?.appointment_status || '').toLowerCase() === 'completed'
  );
  // Count each donor once, the same way the server does.
  return new Set(completed.map((d) => String(d.id))).size;
}

function isRequestFulfilledOrCompleted(req) {
  const status = String(req?.status || '').toLowerCase();
  if (status === 'fulfilled' || status === 'completed' || status === 'closed') {
    return true;
  }
  return getDonatedUnits(req) >= getRequiredUnits(req);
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

// Text from the database must never be read as HTML inside the printed report.
const escapeHtml = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]
  );

export default function HospitalDashboard() {
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    blood_group: 'A+',
    units_needed: 1,
    urgency_level: 'High',
    location: '',
  });
  const [myRequests, setMyRequests] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [networkInventory, setNetworkInventory] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [inventoryForm, setInventoryForm] = useState({
    blood_group: 'A+',
    component_type: 'Whole Blood',
    units_available: 0,
    batch_number: '',
    collected_at: '',
    expiry_date: '',
    low_stock_threshold: 2,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory');
  const [pendingComplete, setPendingComplete] = useState(null);
  const { t } = useLanguage();
  const navigate = useNavigate();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  useEffect(() => {
    const storedUser = JSON.parse(localStorage.getItem('user'));
    if (!storedUser || storedUser.role !== 'hospital') {
      navigate('/login');
      return;
    }
    setUser(storedUser);

    API.get('/auth/me')
      .then((res) => {
        if (res.data?.id) {
          const merged = { ...storedUser, ...res.data };
          setUser(merged);
          localStorage.setItem('user', JSON.stringify(merged));
        }
      })
      .catch(() => {
        // Keep cached user state if profile refresh is unavailable
      });

    fetchHospitalData();
    fetchTransfers();
    fetchNetworkInventory();

    socket.on('donor_responded', () => {
      fetchHospitalData();
    });
    socket.on('inventory_updated', () => {
      fetchHospitalData();
      fetchNetworkInventory();
    });
    socket.on('transfer_requested', () => {
      fetchTransfers();
    });
    socket.on('transfer_updated', () => {
      fetchTransfers();
      fetchHospitalData();
    });

    return () => {
      socket.off('donor_responded');
      socket.off('inventory_updated');
      socket.off('transfer_requested');
      socket.off('transfer_updated');
    };
  }, [navigate]);

  const fetchHospitalData = async () => {
    try {
      const reqRes = await API.get('/blood/hospital-requests');
      setMyRequests(Array.isArray(reqRes.data) ? reqRes.data : []);

      const invRes = await API.get('/hospital/inventory');
      setInventory(Array.isArray(invRes.data) ? invRes.data : []);
    } catch (err) {
      console.error('Failed to fetch hospital portal data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchNetworkInventory = async () => {
    try {
      const res = await API.get('/transfers/network-inventory');
      setNetworkInventory(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch network inventory', err);
    }
  };

  const fetchTransfers = async () => {
    try {
      const res = await API.get('/transfers');
      setTransfers(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      console.error('Failed to fetch transfers', err);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const notifyNearbyDonorsWithin100m = (createdRequest, backendNearbyCount = 0) => {
    const reqBg = createdRequest?.blood_group || formData.blood_group;
    const reqUnits = createdRequest?.units_needed || formData.units_needed;
    const reqLoc = createdRequest?.location || formData.location;
    const hospName = user?.hospital_name || user?.name || tr('hospitalFallbackName', 'Hospital');

    const alertPayload = {
      requestId: createdRequest?.id,
      blood_group: reqBg,
      units_needed: reqUnits,
      urgency_level: createdRequest?.urgency_level || formData.urgency_level,
      location: reqLoc,
      radiusMeters: PROXIMITY_RADIUS_METERS,
      title: tr('alertTitle100m', 'Urgent {bg} Request Within 100m').replace('{bg}', reqBg),
      message: tr('alertMessage100m', '{hospital} needs {units} unit(s) of {bg} at {location}.')
        .replace('{hospital}', hospName)
        .replace('{units}', reqUnits)
        .replace('{bg}', reqBg)
        .replace('{location}', reqLoc),
    };

    // Backend POST /blood/request already persists in-app notifications, emits emergency_alert
    // via Socket.io, and dispatches Email + SMS to matching donors.
    socket.emit('new_emergency_broadcast', alertPayload);

    return Number(backendNearbyCount) || 0;
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading(tr('locatingBroadcastingToast', 'Locating area & broadcasting 100m alert...'));
    try {
      const coords = await resolveLocationCoords(
        formData.location,
        user?.latitude,
        user?.longitude,
        tr('hospitalCoordsFallback', 'Hospital Coordinates')
      );
      const payload = {
        ...formData,
        ...(coords ? { latitude: coords.lat, longitude: coords.lng } : {}),
      };

      const res = await API.post('/blood/request', payload);
      const createdReq = res.data?.request || res.data || payload;
      const nearbyCount = notifyNearbyDonorsWithin100m(createdReq, res.data?.nearbyCount);

      toast.dismiss(loadingToast);
      toast.success(
        nearbyCount > 0
          ? tr('broadcastNotifiedCountToast', 'Emergency broadcasted! Notified {count} matching donor(s) within 100m.').replace(
              '{count}',
              nearbyCount
            )
          : tr('broadcastDefaultSuccessToast', 'Emergency blood request broadcasted to donors within 100m of the location!')
      );

      await fetchHospitalData();
      setFormData({ blood_group: 'A+', units_needed: 1, urgency_level: 'High', location: '' });
      setActiveTab('tracker');
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || tr('broadcastErrorToast', 'Failed to broadcast request.'));
    }
  };

  const handleUpdateInventory = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading(tr('updatingInventoryToast', 'Updating inventory...'));
    try {
      await API.post('/hospital/inventory', inventoryForm);
      toast.dismiss(loadingToast);
      toast.success(tr('inventoryUpdatedToast', 'Blood inventory stock updated successfully!'));
      fetchHospitalData();
      fetchNetworkInventory();
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || tr('inventoryUpdateErrorToast', 'Failed to update inventory stock.'));
    }
  };

  const loadInventoryItemIntoForm = (item) => {
    setInventoryForm({
      blood_group: item.blood_group,
      component_type: item.component_type || 'Whole Blood',
      units_available: Number(item.units_available) || 0,
      batch_number: item.batch_number || '',
      collected_at: item.collected_at ? String(item.collected_at).slice(0, 10) : '',
      expiry_date: item.expiry_date ? String(item.expiry_date).slice(0, 10) : '',
      low_stock_threshold: Number.isFinite(Number(item.low_stock_threshold)) ? Number(item.low_stock_threshold) : 2,
    });
  };

  const markBroadcastFulfilledForOtherDonors = async (appointmentId) => {
    const matchedRequest = myRequests.find((req) =>
      Array.isArray(req.responses) &&
      req.responses.some((d) => String(d.appointment_id) === String(appointmentId))
    );

    if (matchedRequest) {
      const responses = (matchedRequest.responses || []).map((d) =>
        String(d.appointment_id) === String(appointmentId)
          ? { ...d, appointment_status: 'Completed' }
          : d
      );
      const allUnitsDonated = isRequestFulfilledOrCompleted({ ...matchedRequest, responses });

      setMyRequests((prev) =>
        prev.map((req) => {
          if (String(req.id) !== String(matchedRequest.id)) return req;
          return {
            ...req,
            ...(allUnitsDonated ? { status: 'Fulfilled', is_fulfilled: true } : {}),
            responses,
          };
        })
      );

      // More units still needed: the broadcast stays on donor dashboards.
      if (!allUnitsDonated) return false;

      try {
        await API.put(`/blood/request/${matchedRequest.id}/fulfill`, {
          status: 'Fulfilled',
          hideFromOtherDonors: true,
          blood_group: matchedRequest.blood_group,
        });
      } catch {
        // Handled if backend already marks request fulfilled on completion
      }

      socket.emit('request_fulfilled', {
        requestId: matchedRequest.id,
        bloodGroup: matchedRequest.blood_group,
        status: 'Fulfilled',
        hideFromOtherDonors: true,
      });
      socket.emit('donation_completed', {
        requestId: matchedRequest.id,
        bloodGroup: matchedRequest.blood_group,
        status: 'Fulfilled',
        pointsAwarded: 50,
      });
      socket.emit('reward_updated', {
        requestId: matchedRequest.id,
        bloodGroup: matchedRequest.blood_group,
        pointsAwarded: 50,
      });
    }
    return true;
  };

  const handleCompleteDonation = async (appointmentId) => {
    if (!appointmentId) {
      toast.error(tr('noActiveApptToCompleteToast', 'No active appointment found. Please schedule first.'));
      return;
    }

    const matchedRequest = myRequests.find(
      (req) =>
        Array.isArray(req.responses) &&
        req.responses.some((d) => String(d.appointment_id) === String(appointmentId))
    );
    const matchedDonor = matchedRequest?.responses?.find(
      (d) => String(d.appointment_id) === String(appointmentId)
    );

    const loadingToast = toast.loading(tr('completingDonationToast', 'Completing donation & awarding +50 points...'));
    try {
      let res;
      try {
        res = await API.put(`/blood/complete/${appointmentId}`);
      } catch {
        res = await API.put(`/hospital/appointment/${appointmentId}/complete`);
      }

      const requestClosed = await markBroadcastFulfilledForOtherDonors(appointmentId);

      const resolvedDonorId = res?.data?.donorId || res?.data?.donor?.id || matchedDonor?.id || null;
      socket.emit('donation_completed', {
        appointmentId,
        // Donor dashboards remove a request when they get its id, so send it only once it is closed.
        requestId: requestClosed ? matchedRequest?.id || null : null,
        donorId: resolvedDonorId,
        bloodGroup: matchedRequest?.blood_group || matchedDonor?.blood_group || null,
        pointsAwarded: 50,
        donor: res?.data?.donor || null,
      });

      toast.dismiss(loadingToast);
      toast.custom(
        (toastObj) => (
          <div
            style={{
              backgroundColor: '#121212',
              color: '#FFFFFF',
              border: '1px solid #282828',
              borderLeft: '4px solid #1DB954',
              borderRadius: '12px',
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 10px 25px rgba(0, 0, 0, 0.45)',
              opacity: toastObj.visible ? 1 : 0,
              transition: 'opacity 150ms ease',
            }}
          >
            <span
              style={{
                width: '10px',
                height: '10px',
                borderRadius: '9999px',
                backgroundColor: '#1DB954',
                flexShrink: 0,
              }}
            />
            <span style={{ fontSize: '13px', fontWeight: 600 }}>
              {tr('donationSuccessfulBanner', 'Donation is successful')}
            </span>
          </div>
        ),
        { duration: 4000 }
      );
      await fetchHospitalData();
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || tr('completeDonationErrorToast', 'Failed to complete donation process.'));
    }
  };

  const transferSummaryByBloodGroup = useMemo(() => {
    const map = {};
    BLOOD_GROUPS.forEach((bg) => {
      map[bg] = {
        bloodGroup: bg,
        acceptedTransferredUnits: 0,
        requestedUnits: 0,
        pendingUnits: 0,
      };
    });

    (Array.isArray(transfers) ? transfers : []).forEach((trItem) => {
      const bg = String(trItem.blood_group || '').trim().toUpperCase();
      const units = Number(trItem.units_requested ?? trItem.units ?? 0) || 0;
      const status = String(trItem.status || '').toLowerCase();

      if (!map[bg]) {
        map[bg] = {
          bloodGroup: bg || tr('otherGroupLabel', 'Other'),
          acceptedTransferredUnits: 0,
          requestedUnits: 0,
          pendingUnits: 0,
        };
      }

      map[bg].requestedUnits += units;
      if (status === 'approved' || status === 'accepted' || status === 'completed' || status === 'transferred') {
        map[bg].acceptedTransferredUnits += units;
      } else if (status === 'pending') {
        map[bg].pendingUnits += units;
      }
    });

    return Object.values(map);
  }, [transfers]);

  const totalAcceptedAndTransferredUnits = useMemo(
    () =>
      transferSummaryByBloodGroup.reduce(
        (sum, item) => sum + (Number(item.acceptedTransferredUnits) || 0),
        0
      ),
    [transferSummaryByBloodGroup]
  );

  const handlePrintPDFReport = () => {
    const generatedAt = new Date().toLocaleString();
    const hospitalLabel = user?.hospital_name || user?.name || tr('networkHospitalDefault', 'Network Hospital');
    const naText = tr('notApplicableShort', 'N/A');

    const inventoryRows = inventory
      .map(
        (i) => `
        <tr>
          <td><b>${escapeHtml(i.blood_group)}</b></td>
          <td>${escapeHtml(i.component_type || tr('compWholeBlood', 'Whole Blood'))}</td>
          <td>${escapeHtml(i.units_available ?? 0)}</td>
          <td>${(i.units_available ?? 0) <= 2 ? tr('stockLow', 'Low Stock') : tr('stockStable', 'Stable')}</td>
        </tr>
      `
      )
      .join('');

    const broadcastRows = myRequests
      .map((req) => {
        const fulfilled = isRequestFulfilledOrCompleted(req);
        const donorsList = Array.isArray(req.responses) ? req.responses : [];
        const donorsSummary =
          donorsList.length === 0
            ? tr('pdfNoRespondingDonors', 'No responding donors')
            : donorsList
                .map(
                  (d) =>
                    escapeHtml(
                      `${d.name || tr('donorDefaultLabel', 'Donor')} (${d.blood_group || req.blood_group}) - ${
                      d.appointment_status || tr('statusRespondedDefault', 'Responded')
                    } - ${d.phone || naText}`
                    )
                )
                .join('<br/>');

        return `
          <tr>
            <td><b>${escapeHtml(req.blood_group)}</b> (${escapeHtml(req.units_needed)} ${tr('unitSingularSuffix', 'Unit(s)')})</td>
            <td>${escapeHtml(req.urgency_level || tr('urgencyHighDefault', 'High'))}</td>
            <td>${escapeHtml(req.location || tr('mainWardDefault', 'Main Ward'))}</td>
            <td>${
              fulfilled
                ? tr('pdfFulfilledHiddenStatus', 'Fulfilled (Hidden from other donors)')
                : escapeHtml(req.status || tr('statusActiveDefault', 'Active'))
            }</td>
            <td>${donorsSummary}</td>
          </tr>
        `;
      })
      .join('');

    const transferRows = transfers
      .map((trItem) => {
        const isProvider = trItem.provider_hospital_id === user?.id;
        const statusLower = String(trItem.status || '').toLowerCase();
        const isAcceptedTransferred =
          statusLower === 'approved' ||
          statusLower === 'accepted' ||
          statusLower === 'completed' ||
          statusLower === 'transferred';

        return `
          <tr>
            <td><b>${escapeHtml(trItem.blood_group)}</b></td>
            <td>${escapeHtml(trItem.units_requested ?? 0)}</td>
            <td>${escapeHtml(isAcceptedTransferred ? trItem.units_requested ?? 0 : 0)}</td>
            <td>${escapeHtml(trItem.status || tr('statusPendingDefault', 'Pending'))}</td>
            <td>${
              isProvider
                ? `${tr('requestedByPrefix', 'Requested BY')}: ${escapeHtml(trItem.requester_name)}`
                : `${tr('requestedFromPrefix', 'Requested FROM')}: ${escapeHtml(trItem.provider_name)}`
            }</td>
            <td>${trItem.created_at ? new Date(trItem.created_at).toLocaleString() : naText}</td>
          </tr>
        `;
      })
      .join('');

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error(tr('pdfPopupBlockedToast', 'Pop-up blocked. Please allow pop-ups to export the PDF report.'));
      return;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>${tr('hospPdfTitle', 'Hospital Blood Bank & Exchange PDF Report')}</title>
          <style>
            body { font-family: Arial, sans-serif; color: #1E2421; padding: 28px; line-height: 1.45; }
            h1 { color: #B91C1C; text-align: center; font-size: 21px; margin-bottom: 4px; }
            h2 { text-align: center; font-size: 13px; color: #55605B; margin-top: 0; margin-bottom: 20px; }
            .meta { font-size: 12px; color: #55605B; margin-bottom: 18px; }
            .section-title { font-size: 14px; font-weight: bold; color: #1E2421; margin-top: 22px; margin-bottom: 8px; border-bottom: 2px solid #B91C1C; padding-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; }
            th, td { border: 1px solid #DDD5C5; padding: 7px 10px; text-align: left; vertical-align: top; }
            th { background-color: #EDE5D5; color: #1E2421; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>${tr('hospPdfHeading', 'HOSPITAL BLOOD BANK & EXCHANGE REPORT (PDF)')}</h1>
          <h2>${escapeHtml(hospitalLabel)} — ${t('appName')}</h2>
          <div class="meta">
            <strong>${tr('pdfGeneratedOn', 'Generated On')}:</strong> ${generatedAt} &nbsp;|&nbsp;
            <strong>${tr('pdfProximityRadiusLabel', 'Proximity Radius')}:</strong> ${PROXIMITY_RADIUS_METERS}m &nbsp;|&nbsp;
            <strong>${tr('pdfTotalAcceptedTransferredLabel', 'Total Units Accepted & Transferred')}:</strong> ${totalAcceptedAndTransferredUnits}
          </div>

          <div class="section-title">1. ${tr('hospPdfSec1', 'Hospital Blood Bank Inventory & Component Stock')}</div>
          <table>
            <tr><th>${t('bloodGroup')}</th><th>${tr('componentTypeLabel', 'Component Type')}</th><th>${tr('unitsAvailableLabel', 'Units Available')}</th><th>${t('status')}</th></tr>
            ${inventoryRows || `<tr><td colspan="4">${tr('hospPdfNoInventory', 'No inventory records available.')}</td></tr>`}
          </table>

          <div class="section-title">2. ${tr('hospPdfSec2', 'Emergency Broadcasts & Donor Responses')}</div>
          <table>
            <tr><th>${tr('hospPdfTargetCol', 'Target')}</th><th>${tr('urgencyLabelPrefix', 'Urgency')}</th><th>${tr('locationLabel', 'Location')}</th><th>${tr('hospPdfReqStatusCol', 'Request Status')}</th><th>${tr('hospPdfRespondingDonorsCol', 'Responding Donors')}</th></tr>
            ${broadcastRows || `<tr><td colspan="5">${tr('hospPdfNoBroadcasts', 'No broadcasts recorded.')}</td></tr>`}
          </table>

          <div class="section-title">3. ${tr('hospPdfSec3', 'Inter-Hospital Blood Exchange & Transferred Units')}</div>
          <table>
            <tr><th>${t('bloodGroup')}</th><th>${tr('hospPdfUnitsReqCol', 'Units Requested')}</th><th>${tr('hospPdfUnitsAccCol', 'Units Accepted & Transferred')}</th><th>${t('status')}</th><th>${tr('hospPdfCounterpartyCol', 'Counterparty')}</th><th>${tr('hospPdfDateCol', 'Date')}</th></tr>
            ${transferRows || `<tr><td colspan="6">${tr('hospPdfNoTransfers', 'No transfer records available.')}</td></tr>`}
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 400);
    toast.success(tr('pdfViewOpenedToast', 'PDF report view opened—choose "Save as PDF" in the print dialog.'));
  };

  const navItems = [
    { id: 'inventory', label: tr('hospNavInventory', 'Blood Bank Inventory'), icon: '🩸' },
    { id: 'broadcast', label: tr('hospNavBroadcast', 'Broadcast Emergency'), icon: '📢' },
    { id: 'tracker', label: `${tr('hospNavTracker', 'Active Tracker')} (${myRequests.length})`, icon: '📋' },
    { id: 'transfers', label: `${tr('hospNavTransfers', 'Blood Exchange')} (${transfers.length})`, icon: '🔄' },
  ];

  if (!user) return null;

  const compLabelOf = (comp) =>
    comp === 'Whole Blood'
      ? tr('compWholeBlood', 'Whole Blood')
      : comp === 'Red Blood Cells'
      ? tr('compRbc', 'Red Blood Cells')
      : comp === 'Plasma'
      ? tr('compPlasma', 'Plasma')
      : tr('compPlatelets', 'Platelets');

  const groupTotals = BLOOD_GROUPS.map((group) => {
    const items = inventory.filter((i) => i.blood_group === group);
    const total = items.reduce((s, i) => s + (Number(i.units_available) || 0), 0);
    const threshold = items.length
      ? Math.max(...items.map((i) => (Number.isFinite(Number(i.low_stock_threshold)) ? Number(i.low_stock_threshold) : 2)))
      : 2;
    const hasExpired = items.some((i) => i.expiry_status === 'expired' && (Number(i.units_available) || 0) > 0);
    const hasExpiringSoon = items.some((i) => i.expiry_status === 'expiring_soon' && (Number(i.units_available) || 0) > 0);
    return { group, items, total, low: total <= threshold, hasExpired, hasExpiringSoon };
  });
  const totalStock = groupTotals.reduce((s, g) => s + g.total, 0);
  const lowGroups = groupTotals.filter((g) => g.low).length;
  const expiredUnits = inventory
    .filter((i) => i.expiry_status === 'expired' && (Number(i.units_available) || 0) > 0)
    .reduce((s, i) => s + (Number(i.units_available) || 0), 0);
  const expiringSoonUnits = inventory
    .filter((i) => i.expiry_status === 'expiring_soon' && (Number(i.units_available) || 0) > 0)
    .reduce((s, i) => s + (Number(i.units_available) || 0), 0);
  const isHospitalVerified = user.is_verified !== false;
  const openRequests = myRequests.filter((r) => !isRequestFulfilledOrCompleted(r)).length;
  const responderCount = myRequests.reduce((s, r) => s + (r.responses?.length || 0), 0);

  const exportButton = (
    <button type="button" onClick={handlePrintPDFReport} className="sbdn-btn sbdn-btn-ghost inline-flex px-5 w-full sm:w-auto shrink-0">
      {tr('exportPdfReportBtn', 'Export PDF Report')}
    </button>
  );

  const sectionHead = (title, sub, action) => (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div className="min-w-0">
        <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold">{title}</h2>
        {sub && <p className="text-sm mt-1" style={{ color: 'var(--sb-muted)' }}>{sub}</p>}
      </div>
      {action}
    </div>
  );

  return (
    <DashboardLayout
      role="hospital"
      user={user}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      navItems={navItems}
    >
      <style>{SBDN_CSS}</style>

      <div className="sbdn-dash space-y-6">
        <section className="sbdn-hero sbdn-in p-5 sm:p-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="min-w-0">
              <p className="sbdn-label flex items-center gap-2" style={{ color: 'var(--sb-gold-soft)' }}>
                <span className="sbdn-live" /> {tr('hospNavInventory', 'Blood Bank Inventory')}
              </p>
              <h1 className="sbdn-serif text-2xl sm:text-4xl font-semibold mt-2 break-words">
                {user.hospital_name || user.name}
              </h1>
            </div>
            <button type="button" onClick={() => setActiveTab('broadcast')} className="sbdn-btn sbdn-btn-ivory inline-flex px-6 shrink-0">
              📢 {tr('hospNavBroadcast', 'Broadcast Emergency')}
            </button>
          </div>

          <PulseLine className="w-full h-8 my-3 opacity-70" />

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-4 gap-y-5">
            {[
              [tr('totalUnitsLabel', 'Total Units'), totalStock],
              [tr('stockLow', 'Low Stock'), lowGroups],
              [tr('statusActiveDefault', 'Active'), openRequests],
              [tr('respondingDonorsHeading', 'Responding Donors'), responderCount],
            ].map(([label, value]) => (
              <div key={label} className="min-w-0">
                <p className="sbdn-serif text-3xl sm:text-4xl font-semibold">{value}</p>
                <p className="sbdn-label mt-1" style={{ color: 'rgba(251,247,240,.72)' }}>{label}</p>
              </div>
            ))}
          </div>
        </section>

        {!isHospitalVerified && (
          <div
            role="alert"
            className="sbdn-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ borderColor: '#D98A93', background: '#FDF3F2', color: '#7C0D1F' }}
          >
            <div className="space-y-0.5">
              <p className="font-semibold text-sm">
                ⚠️ {tr('hospPendingVerifyTitle', 'Hospital License Pending Administrator Verification')}
              </p>
              <p className="text-xs opacity-90">
                {tr(
                  'hospPendingVerifyBody',
                  'You can manage your blood bank inventory now. Emergency broadcasts and inter-hospital stock transfers unlock once an administrator verifies your license.'
                )}
              </p>
            </div>
            <span className="sbdn-chip sbdn-chip-solid shrink-0 self-start sm:self-center">
              {tr('hospPendingVerifyBadge', 'Pending Review')}
            </span>
          </div>
        )}

        {activeTab === 'inventory' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6">
            {sectionHead(
              tr('hospInventoryHeading', 'Hospital Blood Bank Inventory & Stock'),
              tr('hospInventorySub', 'Units available per blood group and component type, with batch & expiry tracking (FEFO).'),
              exportButton
            )}

            {(expiredUnits > 0 || expiringSoonUnits > 0 || lowGroups > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div
                  className="sbdn-subcard px-4 py-3 flex items-center justify-between gap-2"
                  style={expiredUnits > 0 ? { borderColor: '#B8172F', background: '#FCEEEE' } : undefined}
                >
                  <span className="text-xs font-semibold">{tr('expiredUnitsLabel', 'Expired Units')}</span>
                  <span className="sbdn-serif text-xl font-bold" style={{ color: expiredUnits > 0 ? '#A3122A' : 'var(--sb-muted)' }}>
                    {expiredUnits}
                  </span>
                </div>
                <div
                  className="sbdn-subcard px-4 py-3 flex items-center justify-between gap-2"
                  style={expiringSoonUnits > 0 ? { borderColor: '#B8924F', background: '#FBF3E2' } : undefined}
                >
                  <span className="text-xs font-semibold">{tr('expiringSoonLabel', 'Expiring ≤ 7 Days')}</span>
                  <span className="sbdn-serif text-xl font-bold" style={{ color: expiringSoonUnits > 0 ? '#8C6621' : 'var(--sb-muted)' }}>
                    {expiringSoonUnits}
                  </span>
                </div>
                <div
                  className="sbdn-subcard px-4 py-3 flex items-center justify-between gap-2"
                  style={lowGroups > 0 ? { borderColor: '#D98A93', background: '#FDF3F2' } : undefined}
                >
                  <span className="text-xs font-semibold">{tr('lowStockGroupsLabel', 'Low Stock Groups')}</span>
                  <span className="sbdn-serif text-xl font-bold" style={{ color: lowGroups > 0 ? '#A3122A' : 'var(--sb-muted)' }}>
                    {lowGroups}
                  </span>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
              <form onSubmit={handleUpdateInventory} className="sbdn-subcard p-5 space-y-4 self-start">
                <h3 className="sbdn-serif font-semibold text-lg">{tr('updateStockUnitsTitle', 'Update Stock Units')}</h3>
                <label className="block">
                  <span className="sbdn-label mb-1.5">{t('bloodGroup')}</span>
                  <select
                    value={inventoryForm.blood_group}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, blood_group: e.target.value })}
                    className="sbdn-field cursor-pointer"
                  >
                    {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="sbdn-label mb-1.5">{tr('componentTypeLabel', 'Component Type')}</span>
                  <select
                    value={inventoryForm.component_type}
                    onChange={(e) => {
                      const nextComp = e.target.value;
                      setInventoryForm((prev) => ({
                        ...prev,
                        component_type: nextComp,
                        expiry_date: prev.collected_at ? suggestExpiryDate(prev.collected_at, nextComp) : prev.expiry_date,
                      }));
                    }}
                    className="sbdn-field cursor-pointer"
                  >
                    {COMPONENT_TYPES.map((comp) => <option key={comp} value={comp}>{compLabelOf(comp)}</option>)}
                  </select>
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="sbdn-label mb-1.5">{tr('unitsAvailableLabel', 'Units Available')}</span>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={inventoryForm.units_available}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, units_available: parseInt(e.target.value, 10) || 0 })}
                      className="sbdn-field"
                      required
                    />
                  </label>
                  <label className="block">
                    <span className="sbdn-label mb-1.5">{tr('lowStockThresholdLabel', 'Alert Min Units')}</span>
                    <input
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={inventoryForm.low_stock_threshold}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, low_stock_threshold: parseInt(e.target.value, 10) || 0 })}
                      className="sbdn-field"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="sbdn-label mb-1.5">{tr('batchNumberLabel', 'Batch / Bag ID (Optional)')}</span>
                  <input
                    type="text"
                    placeholder="BAG-2026-001"
                    value={inventoryForm.batch_number}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, batch_number: e.target.value })}
                    className="sbdn-field"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="sbdn-label mb-1.5">{tr('collectedDateLabel', 'Collected Date')}</span>
                    <input
                      type="date"
                      value={inventoryForm.collected_at}
                      onChange={(e) => {
                        const nextDate = e.target.value;
                        setInventoryForm((prev) => ({
                          ...prev,
                          collected_at: nextDate,
                          expiry_date: suggestExpiryDate(nextDate, prev.component_type) || prev.expiry_date,
                        }));
                      }}
                      className="sbdn-field"
                    />
                  </label>
                  <label className="block">
                    <span className="sbdn-label mb-1.5">{tr('expiryDateLabel', 'Expiry Date')}</span>
                    <input
                      type="date"
                      value={inventoryForm.expiry_date}
                      onChange={(e) => setInventoryForm({ ...inventoryForm, expiry_date: e.target.value })}
                      className="sbdn-field"
                    />
                  </label>
                </div>
                <p className="text-[11px]" style={{ color: 'var(--sb-muted)' }}>
                  {tr(
                    'shelfLifeHint',
                    'Default shelf life auto-fills from collection date (Whole Blood: 35d, RBC: 42d, Platelets: 5d, Plasma: 365d).'
                  )}
                </p>
                <button type="submit" className="sbdn-btn sbdn-btn-primary flex w-full">
                  {tr('saveStockLevelBtn', 'Save Stock Level')}
                </button>
              </form>

              <div className="xl:col-span-2 grid grid-cols-2 md:grid-cols-4 gap-3 min-w-0 self-start">
                {groupTotals.map(({ group, items, total, low, hasExpired, hasExpiringSoon }) => {
                  const fill = total === 0 ? 0 : Math.min(100, Math.max(12, total * 5));
                  return (
                    <div
                      key={group}
                      className="sbdn-subcard sbdn-lift p-3 sm:p-4 space-y-3"
                      style={
                        hasExpired || low
                          ? { borderColor: '#D98A93', background: '#FDF3F2' }
                          : hasExpiringSoon
                          ? { borderColor: '#D6B676', background: '#FCF6E8' }
                          : undefined
                      }
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="sbdn-drop"><span>{group}</span></div>
                        <span className={`sbdn-chip ${hasExpired || low ? 'sbdn-chip-solid' : 'sbdn-chip-soft'}`}>
                          {hasExpired
                            ? tr('stockExpired', 'Expired')
                            : hasExpiringSoon
                            ? tr('stockExpiring', 'Expiring')
                            : low
                            ? tr('stockLow', 'Low Stock')
                            : tr('stockStable', 'Stable')}
                        </span>
                      </div>
                      <div>
                        <p className="sbdn-serif text-3xl font-semibold" style={{ color: 'var(--sb-crimson)' }}>{total}</p>
                        <p className="sbdn-label">{tr('totalUnitsLabel', 'Total Units')}</p>
                        <div className="h-1.5 mt-2 rounded-full overflow-hidden" style={{ background: '#EADFCE' }} aria-hidden="true">
                          <div className="h-full rounded-full transition-all duration-700" style={{ width: `${fill}%`, background: 'linear-gradient(90deg,#7C0D1F,#C21F38)' }} />
                        </div>
                      </div>
                      <div className="pt-2 space-y-1.5 text-xs" style={{ borderTop: '1px solid var(--sb-line)' }}>
                        {COMPONENT_TYPES.map((comp) => {
                          const found = items.find((i) => i.component_type === comp);
                          const count = found ? Number(found.units_available) || 0 : 0;
                          return (
                            <div key={comp} className="space-y-0.5">
                              <div className="flex justify-between gap-2 items-center">
                                {found ? (
                                  <button
                                    type="button"
                                    onClick={() => loadInventoryItemIntoForm(found)}
                                    className="text-left underline-offset-2 hover:underline truncate"
                                    style={{ color: 'var(--sb-muted)' }}
                                    title={tr('clickToEditStock', 'Click to edit stock & expiry details')}
                                  >
                                    {compLabelOf(comp)}
                                  </button>
                                ) : (
                                  <span style={{ color: 'var(--sb-muted)' }}>{compLabelOf(comp)}</span>
                                )}
                                <span className="font-semibold shrink-0">{count}</span>
                              </div>
                              {found && count > 0 && found.expiry_status === 'expired' && (
                                <p className="text-[10px] font-semibold" style={{ color: '#A3122A' }}>
                                  Expired{found.batch_number ? ` · ${found.batch_number}` : ''}
                                </p>
                              )}
                              {found && count > 0 && found.expiry_status === 'expiring_soon' && (
                                <p className="text-[10px] font-semibold" style={{ color: '#8C6621' }}>
                                  {found.days_until_expiry === 0 ? 'Expires today' : `Expires in ${found.days_until_expiry}d`}
                                  {found.batch_number ? ` · ${found.batch_number}` : ''}
                                </p>
                              )}
                              {found && count > 0 && found.expiry_status === 'fresh' && found.batch_number && (
                                <p className="text-[10px]" style={{ color: 'var(--sb-muted)' }}>
                                  {found.batch_number} · {found.days_until_expiry}d left
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'broadcast' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6 max-w-3xl mx-auto">
            <div>
              <h2 className="sbdn-serif text-xl sm:text-2xl font-semibold">
                {tr('broadcastHeading', 'Broadcast Emergency Blood Request')}
              </h2>
              <p className="text-sm mt-1" style={{ color: 'var(--sb-muted)' }}>
                {tr('broadcastSubPrefix', 'Targets donors with the selected blood group within')}{' '}
                <span>{PROXIMITY_RADIUS_METERS}</span>{' '}
                {tr('broadcastSubSuffix', 'meters of the specified location and sends an alert notification.')}
              </p>
            </div>

            <form onSubmit={handleCreateRequest} className="space-y-5">
              <fieldset>
                <legend className="sbdn-label mb-2">{tr('bloodGroupNeededLabel', 'Blood Group Needed')}</legend>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      aria-pressed={formData.blood_group === bg}
                      onClick={() => setFormData({ ...formData, blood_group: bg })}
                      className={`sbdn-btn flex sbdn-serif ${formData.blood_group === bg ? 'sbdn-btn-primary' : 'sbdn-btn-ghost'}`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset>
                <legend className="sbdn-label mb-2">{tr('urgencyLevelLabel', 'Urgency Level')}</legend>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ['Critical', tr('urgencyCritical', 'Critical')],
                    ['High', tr('urgencyHigh', 'High')],
                    ['Medium', tr('urgencyMedium', 'Medium')],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={formData.urgency_level === value}
                      onClick={() => setFormData({ ...formData, urgency_level: value })}
                      className={`sbdn-btn flex px-2 ${formData.urgency_level === value ? 'sbdn-btn-primary' : 'sbdn-btn-ghost'}`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block min-w-0">
                  <span className="sbdn-label mb-1.5">{tr('unitsNeededLabel', 'Units Needed')}</span>
                  <input name="units_needed" type="number" min="1" inputMode="numeric" value={formData.units_needed} onChange={handleChange} required className="sbdn-field" />
                </label>
                <label className="block min-w-0 sm:col-span-2">
                  <span className="sbdn-label mb-1.5">
                    {tr('locationRadiusLabelPrefix', 'Location')} (<span>100m</span> {tr('radiusTargetSuffix', 'Radius Target')})
                  </span>
                  <input
                    name="location"
                    type="text"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder={tr('locationPlaceholderExample', 'e.g., Addis Ababa or Emergency Ward 3')}
                    required
                    className="sbdn-field"
                  />
                </label>
              </div>

              <button type="submit" className="sbdn-btn sbdn-btn-primary flex w-full px-4 py-3" style={{ minHeight: 56, fontSize: 15 }}>
                <span className="sbdn-live" />
                <span>
                  {tr('broadcastBtnPrefix', 'Broadcast')} <span>100m</span> {tr('broadcastBtnSuffix', 'Alert to Nearby Donors Now →')}
                </span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'tracker' && (
          <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6">
            {sectionHead(
              tr('activeTrackerHeading', 'Active Broadcasts & Donor Responses'),
              tr('activeTrackerSubUnits', 'Each completed donation awards +50 reward points. The request stays visible to donors until all requested units are donated.'),
              exportButton
            )}

            {loading ? (
              <div className="py-12 text-center text-sm" style={{ color: 'var(--sb-muted)' }}>
                <PulseLine className="w-40 h-8 mx-auto mb-2" color="#A3122A" />
                {tr('loadingBroadcasts', 'Loading broadcasts...')}
              </div>
            ) : myRequests.length === 0 ? (
              <div className="sbdn-empty p-10 text-sm">
                {tr('noBroadcastsYet', 'No emergency requests broadcasted yet. Use the broadcast tab to send an alert.')}
              </div>
            ) : (
              <div className="space-y-4">
                {myRequests.map((req) => {
                  const fulfilled = isRequestFulfilledOrCompleted(req);
                  const displayStatus = fulfilled
                    ? tr('statusFulfilledLabel', 'Fulfilled')
                    : req.status || tr('statusActiveDefault', 'Active');

                  return (
                    <article key={req.id} className="sbdn-subcard p-4 sm:p-5 space-y-4">
                      <div className="flex items-start gap-4 pb-4" style={{ borderBottom: '1px solid var(--sb-line)' }}>
                        <div className="sbdn-drop mt-1"><span>{req.blood_group}</span></div>
                        <div className="min-w-0 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="sbdn-chip sbdn-chip-solid uppercase">{req.urgency_level}</span>
                            <span className="sbdn-chip">
                              {!fulfilled && <span className="sbdn-live" style={{ color: 'var(--sb-crimson)' }} />}
                              {displayStatus}
                            </span>
                          </div>
                          <h3 className="font-semibold text-base break-words">
                            {tr('targetPrefix', 'Target')}: <span style={{ color: 'var(--sb-crimson)' }}>{req.blood_group}</span>{' '}
                            (<span>{req.units_needed}</span> {tr('unitsCapSuffix', 'Units')})
                          </h3>
                          <p className="text-xs font-semibold" style={{ color: 'var(--sb-crimson)' }}>
                            {tr('unitsDonatedLabel', 'Units donated')}: {getDonatedUnits(req)} / {getRequiredUnits(req)}
                          </p>
                          <p className="text-xs break-words" style={{ color: 'var(--sb-muted)' }}>
                            📍 {tr('locationLabel', 'Location')}: {req.location || tr('mainWardDefault', 'Main Ward')}
                          </p>
                          {fulfilled && (
                            <p className="text-xs font-semibold">
                              ✓ {tr('hiddenFromOtherDonorsPrefix', 'Hidden from other')} <span>{req.blood_group}</span>{' '}
                              {tr('donorsLowerSuffix', 'donors')}
                            </p>
                          )}
                        </div>
                      </div>

                      <div>
                        <h4 className="sbdn-label mb-2">
                          {tr('respondingDonorsHeading', 'Responding Donors')} (<span>{req.responses?.length || 0}</span>)
                        </h4>

                        {!req.responses || req.responses.length === 0 ? (
                          <div className="sbdn-empty text-xs p-4">
                            {tr('waitingForDonorsPrefix', 'Waiting for donors to respond... Donors within')} <span>100m</span>{' '}
                            {tr('waitingForDonorsSuffix', 'are being notified.')}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                            {req.responses.map((donor, idx) => {
                              const isDonorCompleted = String(donor?.appointment_status || '').toLowerCase() === 'completed';
                              // Unique per request, so one donor on two requests never shares a date field
                              const inputId = `appt-input-${req.id}-${donor.id}`;

                              return (
                                <div key={idx} className="sbdn-card p-4 flex flex-col justify-between gap-3" style={{ borderRadius: 16 }}>
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                      <p className="font-semibold text-sm break-words">{donor.name}</p>
                                      <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                                        {t('bloodGroup')}: <span className="font-semibold" style={{ color: 'var(--sb-crimson)' }}>{donor.blood_group}</span>
                                      </p>
                                      {donor.appointment_status && (
                                        <p className="text-xs font-semibold mt-0.5" style={{ color: 'var(--sb-crimson)' }}>
                                          {tr('apptStatusPrefix', 'Appt Status')}: {donor.appointment_status}
                                        </p>
                                      )}
                                    </div>
                                    <a href={`tel:${donor.phone}`} className="sbdn-btn sbdn-btn-ghost inline-flex px-4 shrink-0" style={{ minHeight: 38, fontSize: 12 }}>
                                      📞 {donor.phone || tr('callBtnDefault', 'Call')}
                                    </a>
                                  </div>

                                  <div className="pt-3" style={{ borderTop: '1px solid var(--sb-line)' }}>
                                    {isDonorCompleted ? (
                                      <span className="sbdn-chip sbdn-chip-solid">✓ {tr('donationSuccessfulBanner', 'Donation is successful')}</span>
                                    ) : (
                                      <div className="flex flex-col sm:flex-row gap-2">
                                        <input type="datetime-local" id={inputId} className="sbdn-field sm:flex-1" />
                                        <div className="flex gap-2">
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              const dateVal = document.getElementById(inputId).value;
                                              if (!dateVal) {
                                                toast.error(tr('selectValidDateTimeToast', 'Please select a valid date and time.'));
                                                return;
                                              }
                                              try {
                                                await API.post('/hospital/appointment', {
                                                  request_id: req.id,
                                                  donor_id: donor.id,
                                                  appointment_date: dateVal,
                                                });
                                                toast.success(tr('apptScheduledSuccessToast', 'Appointment successfully scheduled and sent to donor!'));
                                                fetchHospitalData();
                                              } catch (err) {
                                                toast.error(tr('apptScheduleErrorToast', 'Failed to schedule appointment.'));
                                              }
                                            }}
                                            className="sbdn-btn sbdn-btn-ghost inline-flex flex-1 px-4"
                                          >
                                            {tr('scheduleBtn', 'Schedule')}
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (!donor.appointment_id) {
                                                toast.error(tr('noApptLinkedErrorToast', "Error: No appointment record linked yet. Click 'Schedule' first."));
                                                return;
                                              }
                                              setPendingComplete(donor.appointment_id);
                                            }}
                                            className={`sbdn-btn inline-flex flex-1 px-4 ${donor.appointment_id ? 'sbdn-btn-primary' : 'sbdn-btn-muted'}`}
                                          >
                                            {tr('completeBtn', 'Complete')}
                                          </button>
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'transfers' && (
          <div className="space-y-6 min-w-0">
            <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-5">
              {sectionHead(
                tr('exchangeChartHeading', 'Inter-Hospital Exchange & Transferred Units Chart'),
                tr('exchangeChartSub', 'Compares units accepted & transferred across hospitals against total requested units by blood group.'),
                exportButton
              )}
              <span className="sbdn-chip sbdn-chip-soft">
                {tr('unitsAcceptedTransferredBadgePrefix', 'Units Accepted & Transferred')}: {totalAcceptedAndTransferredUnits}
              </span>
              <div className="sbdn-subcard p-2 sm:p-4 h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={transferSummaryByBloodGroup} margin={{ left: -24, right: 4, top: 8 }}>
                    <CartesianGrid strokeDasharray="3 6" stroke="#E6DCCB" vertical={false} />
                    <XAxis dataKey="bloodGroup" stroke="#6B605C" fontSize={11} tickLine={false} />
                    <YAxis allowDecimals={false} stroke="#6B605C" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip cursor={{ fill: 'rgba(184,146,79,.12)' }} contentStyle={{ background: '#FFFDF9', borderColor: '#E6DCCB', borderRadius: 12 }} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar dataKey="acceptedTransferredUnits" name={tr('chartSeriesAcceptedTransferred', 'Units Accepted & Transferred')} fill="#A3122A" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="requestedUnits" name={tr('chartSeriesTotalRequested', 'Total Units Requested')} fill="#C9A76A" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-6">
              {sectionHead(
                tr('networkSurplusHeading', 'Network Surplus Inventory (Inter-Hospital Exchange)'),
                tr('networkSurplusSub', 'Browse surplus blood units available across verified network hospitals and request transfers before broadcasting emergencies.')
              )}
              {networkInventory.length === 0 ? (
                <div className="sbdn-empty p-8 text-sm">
                  {tr('noNetworkSurplus', 'No surplus inventory currently available across other network hospitals.')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {networkInventory.map((item) => (
                    <div key={item.id} className="sbdn-subcard sbdn-lift p-4 flex flex-col justify-between gap-4">
                      <div className="min-w-0 space-y-2">
                        <div className="flex items-center gap-3">
                          <div className="sbdn-drop"><span>{item.blood_group}</span></div>
                          <div className="min-w-0">
                            <h4 className="font-semibold break-words">{item.hospital_name}</h4>
                            <p className="text-xs font-semibold" style={{ color: 'var(--sb-crimson)' }}>
                              {item.units_available} {tr('unitsCapSuffix', 'Units')} · {compLabelOf(item.component_type)}
                            </p>
                          </div>
                        </div>
                        <p className="text-xs break-words" style={{ color: 'var(--sb-muted)' }}>
                          {tr('addressPrefix', 'Address')}: {item.address || tr('networkLocationDefault', 'Network Location')}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                          {tr('phonePrefix', 'Phone')}: {item.phone || tr('contactViaNetworkDefault', 'Contact via network')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const units = prompt(
                            tr('requestUnitsPrompt', 'Enter number of units to request from {hospital}:').replace('{hospital}', item.hospital_name),
                            '1'
                          );
                          if (!units || isNaN(units)) return;
                          try {
                            await API.post('/transfers/request', {
                              provider_hospital_id: item.hospital_id,
                              blood_group: item.blood_group,
                              units_requested: parseInt(units, 10),
                            });
                            toast.success(tr('transferRequestSubmittedToast', 'Transfer request submitted successfully!'));
                            fetchTransfers();
                          } catch (err) {
                            toast.error(err.response?.data?.error || tr('transferRequestErrorToast', 'Failed to submit request.'));
                          }
                        }}
                        className="sbdn-btn sbdn-btn-primary flex w-full"
                      >
                        {tr('requestTransferBtn', 'Request Transfer')}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="sbdn-card sbdn-in p-5 sm:p-8 space-y-4">
              {sectionHead(
                tr('transferActivityHeading', 'Transfer Requests Activity'),
                tr('transferActivitySub', 'Incoming requests from other hospitals and outgoing requests you have made, including accepted & transferred unit counts.')
              )}
              {transfers.length === 0 ? (
                <div className="sbdn-empty p-8 text-sm">{tr('noTransfersRecorded', 'No transfer requests recorded yet.')}</div>
              ) : (
                <div className="space-y-3">
                  {transfers.map((trItem) => {
                    const isProvider = trItem.provider_hospital_id === user.id;
                    const statusLower = String(trItem.status || '').toLowerCase();
                    const isAcceptedTransferred = ['approved', 'accepted', 'completed', 'transferred'].includes(statusLower);

                    return (
                      <div key={trItem.id} className="sbdn-subcard p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                        <div className="flex items-start gap-4 min-w-0">
                          <div className="sbdn-drop"><span>{trItem.blood_group}</span></div>
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-sm">
                                {trItem.units_requested} {tr('unitSingularSuffix', 'Unit(s)')} {tr('ofPreposition', 'of')} {trItem.blood_group}
                              </span>
                              <span className="sbdn-chip uppercase">{trItem.status}</span>
                              <span className="sbdn-chip sbdn-chip-soft">
                                {tr('acceptedTransferredShort', 'Accepted & Transferred')}: {isAcceptedTransferred ? trItem.units_requested : 0}
                              </span>
                            </div>
                            <p className="text-xs break-words" style={{ color: 'var(--sb-muted)' }}>
                              {isProvider
                                ? `${tr('requestedByPrefix', 'Requested BY')}: ${trItem.requester_name}`
                                : `${tr('requestedFromPrefix', 'Requested FROM')}: ${trItem.provider_name}`}
                            </p>
                            <p className="text-xs" style={{ color: 'var(--sb-muted)' }}>
                              {tr('dateLabelPrefix', 'Date')}: {new Date(trItem.created_at).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        {isProvider && trItem.status === 'Pending' && (
                          <div className="flex gap-2 w-full md:w-auto shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await API.put(`/transfers/${trItem.id}`, { status: 'Approved' });
                                  toast.success(tr('transferApprovedToast', 'Transfer approved! Stock deducted and transferred.'));
                                  fetchTransfers();
                                  fetchHospitalData();
                                } catch (err) {
                                  toast.error(err.response?.data?.error || tr('transferApproveErrorToast', 'Failed to approve transfer.'));
                                }
                              }}
                              className="sbdn-btn sbdn-btn-primary inline-flex flex-1 md:flex-none px-4"
                            >
                              {tr('approveAndSendBtn', 'Approve & Send')}
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await API.put(`/transfers/${trItem.id}`, { status: 'Rejected' });
                                  toast.error(tr('transferRejectedToast', 'Transfer rejected.'));
                                  fetchTransfers();
                                } catch (err) {
                                  toast.error(tr('transferRejectErrorToast', 'Failed to reject transfer.'));
                                }
                              }}
                              className="sbdn-btn sbdn-btn-ghost inline-flex flex-1 md:flex-none px-4"
                            >
                              {tr('rejectBtn', 'Reject')}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {pendingComplete && (
        <ConfirmModal
          title={tr('completeBtn', 'Complete')}
          message={tr(
            'confirmCompleteUnitMsg',
            'Mark this donation as successfully completed? This will award +50 reward points. The request closes once all requested units are donated.'
          )}
          confirmLabel={tr('completeBtn', 'Complete')}
          cancelLabel={tr('cancelBtn', 'Cancel')}
          onCancel={() => setPendingComplete(null)}
          onConfirm={() => {
            const id = pendingComplete;
            setPendingComplete(null);
            handleCompleteDonation(id);
          }}
        />
      )}
    </DashboardLayout>
  );
}