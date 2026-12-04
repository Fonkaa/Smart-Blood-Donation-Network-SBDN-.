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
const PROXIMITY_RADIUS_METERS = 100;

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

function isRequestFulfilledOrCompleted(req) {
  const status = String(req?.status || '').toLowerCase();
  if (status === 'fulfilled' || status === 'completed' || status === 'closed') {
    return true;
  }
  const responses = Array.isArray(req?.responses) ? req.responses : [];
  return responses.some(
    (d) => String(d?.appointment_status || '').toLowerCase() === 'completed'
  );
}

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
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory');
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

  const notifyNearbyDonorsWithin100m = async (createdRequest, coords) => {
    let nearbyDonorIds = [];

    try {
      const usersRes = await API.get('/admin/users');
      const allUsers = Array.isArray(usersRes.data) ? usersRes.data : [];

      if (coords && !Number.isNaN(coords.lat) && !Number.isNaN(coords.lng)) {
        nearbyDonorIds = allUsers
          .filter((u) => {
            if (u.role !== 'donor') return false;
            if (u.blood_group && createdRequest.blood_group && u.blood_group !== createdRequest.blood_group) {
              return false;
            }
            const dLat = parseFloat(u.latitude);
            const dLng = parseFloat(u.longitude);
            if (Number.isNaN(dLat) || Number.isNaN(dLng)) return false;
            const distanceM = haversineMeters(coords.lat, coords.lng, dLat, dLng);
            return distanceM <= PROXIMITY_RADIUS_METERS;
          })
          .map((u) => u.id);
      }
    } catch {
      // Fallback to socket broadcast if directory lookup is restricted
    }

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
      targetDonorIds: nearbyDonorIds,
      title: tr('alertTitle100m', 'Urgent {bg} Request Within 100m').replace('{bg}', reqBg),
      message: tr('alertMessage100m', '{hospital} needs {units} unit(s) of {bg} at {location}.')
        .replace('{hospital}', hospName)
        .replace('{units}', reqUnits)
        .replace('{bg}', reqBg)
        .replace('{location}', reqLoc),
    };

    socket.emit('broadcast_100m_alert', alertPayload);
    socket.emit('new_emergency_broadcast', alertPayload);

    try {
      await API.post('/notifications/broadcast-100m', alertPayload);
    } catch {
      // Optional endpoint if backend handles notifications automatically on /blood/request
    }

    return nearbyDonorIds.length;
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
      const nearbyCount = await notifyNearbyDonorsWithin100m(createdReq, coords);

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
      toast.error(tr('inventoryUpdateErrorToast', 'Failed to update inventory stock.'));
    }
  };

  const markBroadcastFulfilledForOtherDonors = async (appointmentId) => {
    const matchedRequest = myRequests.find((req) =>
      Array.isArray(req.responses) &&
      req.responses.some((d) => String(d.appointment_id) === String(appointmentId))
    );

    if (matchedRequest) {
      setMyRequests((prev) =>
        prev.map((req) => {
          if (String(req.id) !== String(matchedRequest.id)) return req;
          return {
            ...req,
            status: 'Fulfilled',
            is_fulfilled: true,
            responses: (req.responses || []).map((d) =>
              String(d.appointment_id) === String(appointmentId)
                ? { ...d, appointment_status: 'Completed' }
                : d
            ),
          };
        })
      );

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
  };

  const handleCompleteDonation = async (appointmentId) => {
    if (!appointmentId) {
      toast.error(tr('noActiveApptToCompleteToast', 'No active appointment found. Please schedule first.'));
      return;
    }

    if (
      !window.confirm(
        tr(
          'confirmCompleteDonationMsg',
          'Mark this donation as successfully completed? This will award +50 reward points, mark the request Fulfilled, and hide it from other donors with this blood type.'
        )
      )
    )
      return;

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

      await markBroadcastFulfilledForOtherDonors(appointmentId);

      const resolvedDonorId = res?.data?.donorId || res?.data?.donor?.id || matchedDonor?.id || null;
      socket.emit('donation_completed', {
        appointmentId,
        requestId: matchedRequest?.id || null,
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
          <td><b>${i.blood_group}</b></td>
          <td>${i.component_type || tr('compWholeBlood', 'Whole Blood')}</td>
          <td>${i.units_available ?? 0}</td>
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
                    `${d.name || tr('donorDefaultLabel', 'Donor')} (${d.blood_group || req.blood_group}) - ${
                      d.appointment_status || tr('statusRespondedDefault', 'Responded')
                    } - ${d.phone || naText}`
                )
                .join('<br/>');

        return `
          <tr>
            <td><b>${req.blood_group}</b> (${req.units_needed} ${tr('unitSingularSuffix', 'Unit(s)')})</td>
            <td>${req.urgency_level || tr('urgencyHighDefault', 'High')}</td>
            <td>${req.location || tr('mainWardDefault', 'Main Ward')}</td>
            <td>${
              fulfilled
                ? tr('pdfFulfilledHiddenStatus', 'Fulfilled (Hidden from other donors)')
                : req.status || tr('statusActiveDefault', 'Active')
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
            <td><b>${trItem.blood_group}</b></td>
            <td>${trItem.units_requested ?? 0}</td>
            <td>${isAcceptedTransferred ? trItem.units_requested ?? 0 : 0}</td>
            <td>${trItem.status || tr('statusPendingDefault', 'Pending')}</td>
            <td>${
              isProvider
                ? `${tr('requestedByPrefix', 'Requested BY')}: ${trItem.requester_name}`
                : `${tr('requestedFromPrefix', 'Requested FROM')}: ${trItem.provider_name}`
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
            h1 { color: #1F5C4D; text-align: center; font-size: 21px; margin-bottom: 4px; }
            h2 { text-align: center; font-size: 13px; color: #55605B; margin-top: 0; margin-bottom: 20px; }
            .meta { font-size: 12px; color: #55605B; margin-bottom: 18px; }
            .section-title { font-size: 14px; font-weight: bold; color: #1E2421; margin-top: 22px; margin-bottom: 8px; border-bottom: 2px solid #1F5C4D; padding-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; font-size: 12px; }
            th, td { border: 1px solid #DDD5C5; padding: 7px 10px; text-align: left; vertical-align: top; }
            th { background-color: #EDE5D5; color: #1E2421; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>${tr('hospPdfHeading', 'HOSPITAL BLOOD BANK & EXCHANGE REPORT (PDF)')}</h1>
          <h2>${hospitalLabel} — ${t('appName')}</h2>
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

  return (
    <DashboardLayout
      role="hospital"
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
        .sbdn-field {
          width: 100%;
          min-width: 0;
          padding: 10px 14px;
          background-color: #F5EEE2;
          border: 1px solid #DDD5C5;
          border-radius: 12px;
          font-weight: 500;
          color: #1E2421;
          font-size: 14px;
        }
      `}</style>

      <div className="sbdn-dash">
        {activeTab === 'inventory' && (
          <div className="sbdn-card p-5 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="min-w-0">
                <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                  {tr('hospInventoryHeading', 'Hospital Blood Bank Inventory & Stock')}
                </h2>
                <p className="text-xs" style={{ color: '#55605B' }}>
                  {tr('hospInventorySub', 'Units available per blood group and component type.')}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrintPDFReport}
                className="w-full sm:w-auto px-4 py-2.5 rounded-[12px] text-xs font-semibold transition cursor-pointer text-center shrink-0"
                style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
              >
                {tr('exportPdfReportBtn', 'Export PDF Report')}
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form onSubmit={handleUpdateInventory} className="sbdn-subcard p-5 space-y-4">
                <h3 className="sbdn-serif font-semibold text-base" style={{ color: '#1E2421' }}>
                  {tr('updateStockUnitsTitle', 'Update Stock Units')}
                </h3>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#55605B' }}>
                    {t('bloodGroup')}
                  </label>
                  <select
                    value={inventoryForm.blood_group}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, blood_group: e.target.value })}
                    className="sbdn-field cursor-pointer"
                  >
                    {BLOOD_GROUPS.map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#55605B' }}>
                    {tr('componentTypeLabel', 'Component Type')}
                  </label>
                  <select
                    value={inventoryForm.component_type}
                    onChange={(e) => setInventoryForm({ ...inventoryForm, component_type: e.target.value })}
                    className="sbdn-field cursor-pointer"
                  >
                    {COMPONENT_TYPES.map((comp) => (
                      <option key={comp} value={comp}>
                        {comp === 'Whole Blood'
                          ? tr('compWholeBlood', 'Whole Blood')
                          : comp === 'Red Blood Cells'
                          ? tr('compRbc', 'Red Blood Cells')
                          : comp === 'Plasma'
                          ? tr('compPlasma', 'Plasma')
                          : tr('compPlatelets', 'Platelets')}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1" style={{ color: '#55605B' }}>
                    {tr('unitsAvailableLabel', 'Units Available')}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={inventoryForm.units_available}
                    onChange={(e) =>
                      setInventoryForm({ ...inventoryForm, units_available: parseInt(e.target.value, 10) || 0 })
                    }
                    className="sbdn-field"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 rounded-[12px] font-semibold text-xs transition cursor-pointer"
                  style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                >
                  {tr('saveStockLevelBtn', 'Save Stock Level')}
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 min-w-0">
                {BLOOD_GROUPS.map((group) => {
                  const groupItems = inventory.filter((i) => i.blood_group === group);
                  const totalUnits = groupItems.reduce(
                    (sum, item) => sum + (Number(item.units_available) || 0),
                    0
                  );

                  return (
                    <div
                      key={group}
                      className="sbdn-subcard p-4 flex flex-col justify-between gap-3"
                      style={totalUnits <= 2 ? { borderColor: '#1F5C4D' } : undefined}
                    >
                      <div>
                        <div className="flex justify-between items-center gap-1">
                          <span className="sbdn-serif font-semibold text-lg" style={{ color: '#1E2421' }}>
                            {group}
                          </span>
                          <span
                            className="text-xs font-semibold px-2 py-0.5 rounded-full"
                            style={
                              totalUnits <= 2
                                ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                                : { backgroundColor: '#EDE5D5', color: '#1F5C4D' }
                            }
                          >
                            {totalUnits <= 2 ? tr('stockLow', 'Low Stock') : tr('stockStable', 'Stable')}
                          </span>
                        </div>

                        <div className="mt-2">
                          <p className="sbdn-serif text-2xl font-semibold" style={{ color: '#1F5C4D' }}>
                            {totalUnits}
                          </p>
                          <p className="text-xs uppercase font-medium" style={{ color: '#55605B' }}>
                            {tr('totalUnitsLabel', 'Total Units')}
                          </p>
                        </div>
                      </div>

                      <div className="pt-2 space-y-1 text-xs" style={{ borderTop: '1px solid #DDD5C5' }}>
                        {COMPONENT_TYPES.map((comp) => {
                          const found = groupItems.find((i) => i.component_type === comp);
                          const compUnits = found ? Number(found.units_available) || 0 : 0;
                          const compLabel =
                            comp === 'Whole Blood'
                              ? tr('compWholeBlood', 'Whole Blood')
                              : comp === 'Red Blood Cells'
                              ? tr('compRbc', 'Red Blood Cells')
                              : comp === 'Plasma'
                              ? tr('compPlasma', 'Plasma')
                              : tr('compPlatelets', 'Platelets');
                          return (
                            <div key={comp} className="flex justify-between items-center gap-1">
                              <span style={{ color: '#55605B' }}>{compLabel}</span>
                              <span className="font-semibold" style={{ color: '#1E2421' }}>
                                {compUnits} {tr('unitsLowerSuffix', 'units')}
                              </span>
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
          <div className="sbdn-card p-5 sm:p-8 space-y-4">
            <div>
              <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                {tr('broadcastHeading', 'Broadcast Emergency Blood Request')}
              </h2>
              <p className="text-xs" style={{ color: '#55605B' }}>
                {tr(
                  'broadcastSubPrefix',
                  'Targets donors with the selected blood group within'
                )}{' '}
                <span>{PROXIMITY_RADIUS_METERS}</span>{' '}
                {tr('broadcastSubSuffix', 'meters of the specified location and sends an alert notification.')}
              </p>
            </div>

            <form onSubmit={handleCreateRequest} className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="min-w-0">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                  {tr('bloodGroupNeededLabel', 'Blood Group Needed')}
                </label>
                <select
                  name="blood_group"
                  value={formData.blood_group}
                  onChange={handleChange}
                  className="sbdn-field cursor-pointer"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>
                      {bg}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                  {tr('unitsNeededLabel', 'Units Needed')}
                </label>
                <input
                  name="units_needed"
                  type="number"
                  min="1"
                  value={formData.units_needed}
                  onChange={handleChange}
                  required
                  className="sbdn-field"
                />
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                  {tr('urgencyLevelLabel', 'Urgency Level')}
                </label>
                <select
                  name="urgency_level"
                  value={formData.urgency_level}
                  onChange={handleChange}
                  className="sbdn-field cursor-pointer"
                >
                  <option value="Critical">{tr('urgencyCritical', 'Critical')}</option>
                  <option value="High">{tr('urgencyHigh', 'High')}</option>
                  <option value="Medium">{tr('urgencyMedium', 'Medium')}</option>
                </select>
              </div>

              <div className="min-w-0">
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#55605B' }}>
                  {tr('locationRadiusLabelPrefix', 'Location')} (<span>100m</span>{' '}
                  {tr('radiusTargetSuffix', 'Radius Target')})
                </label>
                <input
                  name="location"
                  type="text"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder={tr('locationPlaceholderExample', 'e.g., Addis Ababa or Emergency Ward 3')}
                  required
                  className="sbdn-field"
                />
              </div>

              <div className="md:col-span-2 pt-2">
                <button
                  type="submit"
                  className="w-full h-12 px-6 rounded-[12px] font-semibold text-sm transition cursor-pointer"
                  style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                >
                  {tr('broadcastBtnPrefix', 'Broadcast')} <span>100m</span>{' '}
                  {tr('broadcastBtnSuffix', 'Alert to Nearby Donors Now →')}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === 'tracker' && (
          <div className="sbdn-card p-5 sm:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
              <div className="min-w-0">
                <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                  {tr('activeTrackerHeading', 'Active Broadcasts & Donor Responses')}
                </h2>
                <p className="text-xs" style={{ color: '#55605B' }}>
                  {tr(
                    'activeTrackerSub',
                    'Once a donation is completed, +50 reward points are awarded and the request is marked Fulfilled and hidden from other donors with that blood type.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrintPDFReport}
                className="px-4 py-2 rounded-[12px] text-xs font-semibold transition cursor-pointer shrink-0"
                style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
              >
                {tr('exportPdfReportBtn', 'Export PDF Report')}
              </button>
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm" style={{ color: '#55605B' }}>
                {tr('loadingBroadcasts', 'Loading broadcasts...')}
              </div>
            ) : myRequests.length === 0 ? (
              <div className="sbdn-subcard border-dashed p-10 text-center text-sm" style={{ color: '#55605B' }}>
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
                    <div key={req.id} className="sbdn-subcard p-4 sm:p-5 space-y-4">
                      <div
                        className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3"
                        style={{ borderBottom: '1px solid #DDD5C5' }}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="text-xs font-semibold px-2.5 py-0.5 rounded-full uppercase"
                              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                            >
                              {req.urgency_level}
                            </span>
                            <h3 className="font-semibold text-base break-words" style={{ color: '#1E2421' }}>
                              {tr('targetPrefix', 'Target')}:{' '}
                              <span className="font-bold" style={{ color: '#1F5C4D' }}>
                                {req.blood_group}
                              </span>{' '}
                              (<span>{req.units_needed}</span> {tr('unitsCapSuffix', 'Units')})
                            </h3>
                          </div>
                          <p className="text-xs mt-1 break-words" style={{ color: '#55605B' }}>
                            {tr('locationLabel', 'Location')}: {req.location || tr('mainWardDefault', 'Main Ward')} •{' '}
                            {t('status')}:{' '}
                            <span className="font-semibold" style={{ color: '#1F5C4D' }}>
                              {displayStatus}
                            </span>
                            {fulfilled && (
                              <span className="ml-2 font-semibold" style={{ color: '#1E2421' }}>
                                — {tr('hiddenFromOtherDonorsPrefix', 'Hidden from other')}{' '}
                                <span>{req.blood_group}</span> {tr('donorsLowerSuffix', 'donors')}
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#55605B' }}>
                          {tr('respondingDonorsHeading', 'Responding Donors')} (<span>{req.responses?.length || 0}</span>)
                        </h4>

                        {!req.responses || req.responses.length === 0 ? (
                          <p className="text-xs italic p-3 rounded-[12px]" style={{ backgroundColor: '#EDE5D5', color: '#55605B' }}>
                            {tr('waitingForDonorsPrefix', 'Waiting for donors to respond... Donors within')}{' '}
                            <span>100m</span> {tr('waitingForDonorsSuffix', 'are being notified.')}
                          </p>
                        ) : (
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                            {req.responses.map((donor, idx) => {
                              const isDonorCompleted =
                                String(donor?.appointment_status || '').toLowerCase() === 'completed';

                              return (
                                <div
                                  key={idx}
                                  className="p-4 rounded-[12px] flex flex-col justify-between gap-3 min-w-0"
                                  style={{ backgroundColor: '#EDE5D5', border: '1px solid #DDD5C5' }}
                                >
                                  <div className="min-w-0">
                                    <p className="font-semibold text-sm break-words" style={{ color: '#1E2421' }}>
                                      {donor.name}
                                    </p>
                                    <p className="text-xs" style={{ color: '#55605B' }}>
                                      {t('bloodGroup')}:{' '}
                                      <span className="font-semibold" style={{ color: '#1F5C4D' }}>
                                        {donor.blood_group}
                                      </span>
                                    </p>
                                    {donor.appointment_status && (
                                      <p className="text-xs font-semibold mt-0.5" style={{ color: '#1F5C4D' }}>
                                        {tr('apptStatusPrefix', 'Appt Status')}: {donor.appointment_status}
                                      </p>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2" style={{ borderTop: '1px solid #DDD5C5' }}>
                                    <a
                                      href={`tel:${donor.phone}`}
                                      className="px-3 py-2 rounded-[10px] text-xs font-semibold transition"
                                      style={{ backgroundColor: '#F5EEE2', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                                    >
                                      <span>{donor.phone || tr('callBtnDefault', 'Call')}</span>
                                    </a>

                                    {isDonorCompleted ? (
                                      <span
                                        className="px-3.5 py-2 rounded-[10px] text-xs font-semibold"
                                        style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                                      >
                                        {tr('donationSuccessfulBanner', 'Donation is successful')}
                                      </span>
                                    ) : (
                                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 w-full sm:w-auto mt-2 sm:mt-0 min-w-0">
                                        <input
                                          type="datetime-local"
                                          id={`appt-input-${donor.id}`}
                                          className="px-2.5 py-1.5 rounded-[10px] text-xs font-medium w-full sm:w-auto min-w-0"
                                          style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', color: '#1E2421' }}
                                        />
                                        <div className="flex items-center gap-1.5">
                                          <button
                                            type="button"
                                            onClick={async () => {
                                              const dateVal = document.getElementById(`appt-input-${donor.id}`).value;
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
                                                toast.success(
                                                  tr('apptScheduledSuccessToast', 'Appointment successfully scheduled and sent to donor!')
                                                );
                                                fetchHospitalData();
                                              } catch (err) {
                                                toast.error(tr('apptScheduleErrorToast', 'Failed to schedule appointment.'));
                                              }
                                            }}
                                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer"
                                            style={{ backgroundColor: '#F5EEE2', color: '#1E2421', border: '1px solid #DDD5C5' }}
                                          >
                                            {tr('scheduleBtn', 'Schedule')}
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (!donor.appointment_id) {
                                                toast.error(
                                                  tr(
                                                    'noApptLinkedErrorToast',
                                                    "Error: No appointment record linked yet. Click 'Schedule' first."
                                                  )
                                                );
                                                return;
                                              }
                                              handleCompleteDonation(donor.appointment_id);
                                            }}
                                            className="flex-1 sm:flex-none px-3.5 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer"
                                            style={
                                              donor.appointment_id
                                                ? { backgroundColor: '#1F5C4D', color: '#F5EEE2' }
                                                : { backgroundColor: '#DDD5C5', color: '#55605B', cursor: 'not-allowed' }
                                            }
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
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'transfers' && (
          <div className="space-y-6 min-w-0">
            <div className="sbdn-card p-5 sm:p-8 space-y-5">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div className="min-w-0">
                  <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                    {tr('exchangeChartHeading', 'Inter-Hospital Exchange & Transferred Units Chart')}
                  </h2>
                  <p className="text-xs" style={{ color: '#55605B' }}>
                    {tr(
                      'exchangeChartSub',
                      'Compares units accepted & transferred across hospitals against total requested units by blood group.'
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <div
                    className="px-4 py-2 rounded-[12px] text-xs font-semibold"
                    style={{ backgroundColor: '#F5EEE2', border: '1px solid #DDD5C5', color: '#1F5C4D' }}
                  >
                    {tr('unitsAcceptedTransferredBadgePrefix', 'Units Accepted & Transferred')}:{' '}
                    <span className="font-bold">{totalAcceptedAndTransferredUnits}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handlePrintPDFReport}
                    className="px-4 py-2 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                    style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                  >
                    {tr('exportPdfReportBtn', 'Export PDF Report')}
                  </button>
                </div>
              </div>

              <div className="sbdn-subcard p-4 h-64 sm:h-72 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={transferSummaryByBloodGroup}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#DDD5C5" />
                    <XAxis dataKey="bloodGroup" stroke="#55605B" fontSize={12} />
                    <YAxis allowDecimals={false} stroke="#55605B" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#EDE5D5',
                        borderColor: '#DDD5C5',
                        borderRadius: '12px',
                        color: '#1E2421',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Bar
                      dataKey="acceptedTransferredUnits"
                      name={tr('chartSeriesAcceptedTransferred', 'Units Accepted & Transferred')}
                      fill="#1F5C4D"
                      radius={[6, 6, 0, 0]}
                    />
                    <Bar
                      dataKey="requestedUnits"
                      name={tr('chartSeriesTotalRequested', 'Total Units Requested')}
                      fill="#9CA89E"
                      radius={[6, 6, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="sbdn-card p-5 sm:p-8 space-y-6">
              <div>
                <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                  {tr('networkSurplusHeading', 'Network Surplus Inventory (Inter-Hospital Exchange)')}
                </h2>
                <p className="text-xs" style={{ color: '#55605B' }}>
                  {tr(
                    'networkSurplusSub',
                    'Browse surplus blood units available across verified network hospitals and request transfers before broadcasting emergencies.'
                  )}
                </p>
              </div>

              {networkInventory.length === 0 ? (
                <div className="sbdn-subcard border-dashed p-8 text-center text-sm" style={{ color: '#55605B' }}>
                  {tr('noNetworkSurplus', 'No surplus inventory currently available across other network hospitals.')}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {networkInventory.map((item) => (
                    <div key={item.id} className="sbdn-subcard p-4 flex flex-col justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex justify-between items-center gap-2">
                          <span
                            className="font-semibold text-xs px-2.5 py-1 rounded-full"
                            style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                          >
                            {item.blood_group} ({item.component_type})
                          </span>
                          <span className="font-semibold text-sm shrink-0" style={{ color: '#1F5C4D' }}>
                            {item.units_available} {tr('unitsCapSuffix', 'Units')}
                          </span>
                        </div>
                        <h4 className="font-semibold mt-2 break-words" style={{ color: '#1E2421' }}>
                          {item.hospital_name}
                        </h4>
                        <p className="text-xs break-words" style={{ color: '#55605B' }}>
                          {tr('addressPrefix', 'Address')}: {item.address || tr('networkLocationDefault', 'Network Location')}
                        </p>
                        <p className="text-xs" style={{ color: '#55605B' }}>
                          {tr('phonePrefix', 'Phone')}: {item.phone || tr('contactViaNetworkDefault', 'Contact via network')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          const units = prompt(
                            tr('requestUnitsPrompt', 'Enter number of units to request from {hospital}:').replace(
                              '{hospital}',
                              item.hospital_name
                            ),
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
                            toast.error(
                              err.response?.data?.error || tr('transferRequestErrorToast', 'Failed to submit request.')
                            );
                          }
                        }}
                        className="w-full py-2 rounded-[12px] text-xs font-semibold transition cursor-pointer"
                        style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
                      >
                        {tr('requestTransferBtn', 'Request Transfer')}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="sbdn-card p-5 sm:p-8 space-y-4">
              <h2 className="sbdn-serif text-lg sm:text-xl font-semibold" style={{ color: '#1E2421' }}>
                {tr('transferActivityHeading', 'Transfer Requests Activity')}
              </h2>
              <p className="text-xs" style={{ color: '#55605B' }}>
                {tr(
                  'transferActivitySub',
                  'Incoming requests from other hospitals and outgoing requests you have made, including accepted & transferred unit counts.'
                )}
              </p>

              {transfers.length === 0 ? (
                <div className="sbdn-subcard border-dashed p-8 text-center text-sm" style={{ color: '#55605B' }}>
                  {tr('noTransfersRecorded', 'No transfer requests recorded yet.')}
                </div>
              ) : (
                <div className="space-y-3">
                  {transfers.map((trItem) => {
                    const isProvider = trItem.provider_hospital_id === user.id;
                    const statusLower = String(trItem.status || '').toLowerCase();
                    const isAcceptedTransferred =
                      statusLower === 'approved' ||
                      statusLower === 'accepted' ||
                      statusLower === 'completed' ||
                      statusLower === 'transferred';

                    return (
                      <div
                        key={trItem.id}
                        className="sbdn-subcard p-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="text-xs font-semibold px-2.5 py-0.5 rounded-full uppercase"
                              style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D', border: '1px solid #DDD5C5' }}
                            >
                              {trItem.status}
                            </span>
                            <span className="font-semibold text-sm" style={{ color: '#1E2421' }}>
                              <span>{trItem.units_requested}</span> {tr('unitSingularSuffix', 'Unit(s)')}{' '}
                              {tr('ofPreposition', 'of')}{' '}
                              <span className="font-bold" style={{ color: '#1F5C4D' }}>
                                {trItem.blood_group}
                              </span>
                            </span>
                            <span
                              className="text-xs font-semibold px-2.5 py-0.5 rounded-full"
                              style={{ backgroundColor: '#EDE5D5', color: '#1F5C4D' }}
                            >
                              {tr('acceptedTransferredShort', 'Accepted & Transferred')}:{' '}
                              <span>{isAcceptedTransferred ? trItem.units_requested : 0}</span>{' '}
                              {tr('unitSingularSuffix', 'Unit(s)')}
                            </span>
                          </div>
                          <p className="text-xs mt-1 break-words" style={{ color: '#55605B' }}>
                            {isProvider
                              ? `${tr('requestedByPrefix', 'Requested BY')}: ${trItem.requester_name}`
                              : `${tr('requestedFromPrefix', 'Requested FROM')}: ${trItem.provider_name}`}
                          </p>
                          <p className="text-xs" style={{ color: '#55605B' }}>
                            {tr('dateLabelPrefix', 'Date')}: {new Date(trItem.created_at).toLocaleString()}
                          </p>
                        </div>

                        {isProvider && trItem.status === 'Pending' && (
                          <div className="flex items-center gap-2 w-full md:w-auto shrink-0">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await API.put(`/transfers/${trItem.id}`, { status: 'Approved' });
                                  toast.success(tr('transferApprovedToast', 'Transfer approved! Stock deducted and transferred.'));
                                  fetchTransfers();
                                  fetchHospitalData();
                                } catch (err) {
                                  toast.error(
                                    err.response?.data?.error || tr('transferApproveErrorToast', 'Failed to approve transfer.')
                                  );
                                }
                              }}
                              className="flex-1 md:flex-none px-3 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer text-center"
                              style={{ backgroundColor: '#1F5C4D', color: '#F5EEE2' }}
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
                              className="flex-1 md:flex-none px-3 py-2 rounded-[10px] text-xs font-semibold transition cursor-pointer text-center"
                              style={{ backgroundColor: '#EDE5D5', color: '#1E2421', border: '1px solid #DDD5C5' }}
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
    </DashboardLayout>
  );
}