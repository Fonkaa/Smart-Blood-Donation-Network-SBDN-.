import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import toast from 'react-hot-toast';
import API from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import { calculateDistance } from '../utils/distance';
import MapView from '../components/MapView';
import { socket } from '../services/socket';
import { generateCertificate } from '../utils/generateCertificate';
import EligibilityChatbot from '../components/EligibilityChatbot';

export default function DonorDashboard() {
  const { t } = useTranslation();
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [myResponses, setMyResponses] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(true);
  const [activeTab, setActiveTab] = useState('live'); // 'live' | 'history' | 'appointments' | 'leaderboard' | 'profile'
  const [rewardData, setRewardData] = useState({
    points: 0,
    donations: 0,
    badge: 'Newcomer'
  });
  const navigate = useNavigate();
// 👉 Self-healing mobile translation lock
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
      const timer = setTimeout(forceTranslate, 200);
      return () => clearTimeout(timer);
    }
  }, [activeTab]); // Triggers every time a user switches tabs or views cards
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

    socket.on('new_emergency_broadcast', () => { fetchEmergencyRequests(); });
    socket.on('donor_responded', () => { fetchDonorStats(); fetchLeaderboard(); });
    socket.on('leaderboard_updated', () => { fetchLeaderboard(); });

    return () => {
      socket.off('new_emergency_broadcast');
      socket.off('donor_responded');
      socket.off('leaderboard_updated');
    };
  }, [navigate]);

  const fetchDonorStats = async () => {
    try {
      const res = await API.get('/donor/profile-stats');
      if (res.data.profile) {
        const p = res.data.profile;
        setRewardData({
          points: p.reward_points || 0,
          donations: p.total_donations || 0,
          badge: p.current_badge || 'Newcomer'
        });
        setUser(prev => ({ ...prev, ...p }));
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
      setRequests(res.data);
    } catch (err) {
      console.error('Failed to fetch emergency requests', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointments = async () => {
    try {
      const res = await API.get('/hospital/appointments');
      setAppointments(res.data);
    } catch (err) {
      console.error('Failed to load appointments', err);
    }
  };

  const fetchLeaderboard = async () => {
    try {
      const res = await API.get('/donor/leaderboard');
      setLeaderboard(res.data);
    } catch (err) {
      console.error('Failed to load leaderboard', err);
    }
  };

  const toggleAvailability = async () => {
    if (user?.next_eligible_date && new Date() < new Date(user.next_eligible_date)) {
      toast.error(`⏳ You are in your 56-day health recovery cooldown period until ${new Date(user.next_eligible_date).toLocaleDateString()}.`);
      return;
    }

    try {
      const newStatus = !isAvailable;
      await API.put('/auth/availability', { is_available: newStatus });
      setIsAvailable(newStatus);
      
      const updatedUser = { ...user, is_available: newStatus };
      setUser(updatedUser);
      localStorage.setItem('user', JSON.stringify(updatedUser));
      
      toast.success(`Status updated to: ${newStatus ? 'Available to Donate 🟢' : 'Resting / Unavailable ⏸️'}`);
    } catch (err) {
      toast.error('Failed to update availability status.');
    }
  };

  const respondToEmergency = async (req) => {
    if (user?.next_eligible_date && new Date() < new Date(user.next_eligible_date)) {
      toast.error(`⏳ Cooldown active. Eligible again on ${new Date(user.next_eligible_date).toLocaleDateString()}.`);
      return;
    }

    const loadingToast = toast.loading('Sending response to hospital...');
    try {
      await API.post(`/blood/respond/${req.id}`);
      toast.dismiss(loadingToast);
      toast.success('🎉 Hospital notified! Thank you for stepping up. (+50 Reward Points)');
      fetchDonorStats();
      fetchEmergencyRequests();
      fetchLeaderboard();
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || 'Failed to record response.');
    }
  };

  const navItems = [
    { id: 'live', label: t('liveFeed') || `Live Emergency Feed (${requests.length})`, icon: '🚨' },
    { id: 'history', label: t('commitmentLog') || `Commitment Log (${myResponses.length})`, icon: '📜' },
    { id: 'appointments', label: t('appointments') || `Appointments (${appointments.length})`, icon: '📅' },
    { id: 'leaderboard', label: t('leaderboard') || 'Impact Leaderboard', icon: '🏆' },
    { id: 'profile', label: t('healthProfile') || 'Health Profile & AI Assistant', icon: '👤' },
  ];

  const isOnCooldown = user?.next_eligible_date && new Date() < new Date(user.next_eligible_date);

  if (!user) return null;

  return (
    <DashboardLayout role="donor" user={user} activeTab={activeTab} setActiveTab={setActiveTab} navItems={navItems}>
      
      {isOnCooldown && (
        <div className="bg-amber-50 border border-amber-200 p-4 px-6 rounded-2xl flex items-center gap-3 text-amber-800 shadow-sm mb-4">
          <span className="text-2xl shrink-0">⏳</span>
          <div>
            <h4 className="font-extrabold text-sm">{t('cooldownActive') || 'Health Recovery Cooldown Active'}</h4>
            <p className="text-xs text-amber-700">
              {t('cooldownDesc') || 'You are recovering from your recent donation. Your account is resting and will become eligible to donate again on'} <span className="font-bold">{new Date(user.next_eligible_date).toLocaleDateString()}</span>.
            </p>
          </div>
        </div>
      )}

      <div className="bg-white border border-slate-200/80 p-4 px-6 rounded-3xl shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="font-extrabold text-slate-900 text-sm">{t('standbyStatus') || 'Standby Availability Status'}</h3>
          <p className="text-xs text-slate-500">{t('standbyDesc') || 'Toggle whether you are currently ready to receive emergency broadcast alerts.'}</p>
        </div>
        <button 
          onClick={toggleAvailability} 
          className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm cursor-pointer ${
            isAvailable 
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100' 
              : 'bg-amber-50 text-amber-700 border border-amber-200 hover:bg-amber-100'
          }`}
        >
          {isAvailable ? (t('statusAvailable') || '🟢 Status: Available') : (t('statusResting') || '⏸️ Status: Resting')}
        </button>
      </div>

      {activeTab === 'live' && (
        <div className="space-y-6">
          <div className="bg-gradient-to-r from-red-600 to-rose-700 p-6 md:p-8 rounded-3xl text-white shadow-lg flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
            <div className="space-y-2">
              <span className="inline-block bg-white/20 text-white text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                ⭐ {t('rewardsProgram') || 'Donor Rewards & Milestone Program'}
              </span>
              <h2 className="text-xl sm:text-2xl font-black">{t('currentStanding') || 'Current Standing'}: {rewardData.badge}</h2>
              <p className="text-red-100 text-xs sm:text-sm max-w-lg leading-relaxed">
                {t('rewardsDesc') || 'Every time you respond to an emergency request and commit to donate, you earn reward points and unlock elite lifesaver badges!'}
              </p>
            </div>
            
            <div className="bg-white/10 backdrop-blur-md border border-white/20 p-4 sm:p-5 rounded-2xl flex gap-6 text-center shrink-0 w-full lg:w-auto justify-around">
              <div>
                <p className="text-xs text-red-200 font-bold uppercase">{t('rewardPoints') || 'Reward Points'}</p>
                <p className="notranslate text-2xl sm:text-3xl font-black mt-1 text-white">{rewardData.points}</p>
              </div>
              <div className="border-l border-white/20 pl-6">
                <p className="text-xs text-red-200 font-bold uppercase">{t('totalDonations') || 'Total Donations'}</p>
                <p className="notranslate text-2xl sm:text-3xl font-black mt-1">{rewardData.donations}</p>
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{t('activeBroadcasts') || 'Active Hospital Emergency Broadcasts'}</h2>
                <p className="text-xs text-slate-500">{t('broadcastSyncDesc') || 'Real-time alerts syncing directly with the network database.'}</p>
              </div>
              <span className="relative flex h-3 w-3 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
              </span>
            </div>
            
            {loading ? (
              <div className="py-12 text-center text-slate-400">{t('loadingBroadcasts') || 'Loading live emergency broadcasts...'}</div>
            ) : requests.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 sm:p-10 text-center">
                <p className="text-slate-700 font-bold text-base sm:text-lg">{t('noActiveRequests') || 'No active emergency requests right now.'}</p>
                <p className="text-xs text-slate-400 mt-1">{t('activeSubDesc') || 'Your availability is active. You will be instantly notified when a hospital broadcasts.'}</p>
              </div>
            ) : (
              <div className="space-y-4">
                {requests.map((req) => {
                  const distanceKm = calculateDistance(user.latitude, user.longitude, req.latitude, req.longitude);
                  return (
                    <div key={req.id} className="border border-red-100 bg-slate-50 p-4 sm:p-5 rounded-2xl flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 transition hover:shadow-md">
                      <div className="space-y-1.5 w-full">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="bg-red-600 text-white text-xs font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                            {req.urgency_level || 'Urgent'}
                          </span>
                          <h3 className="font-extrabold text-slate-900 text-base">{req.hospital_name || 'Network Hospital'}</h3>
                        </div>
                        <p className="text-sm text-slate-700">
                          {t('bloodGroupRequired') || 'Blood Group Required'}: <span className="notranslate font-black text-red-600 text-base">{req.blood_group}</span> 
                          <span className="mx-2">•</span> 
                          {t('unitsNeeded') || 'Units Needed'}: <span className="notranslate font-semibold text-slate-900">{req.units_needed} Unit(s)</span>
                        </p>
                        <p className="text-xs text-slate-500 flex items-center gap-1">
                          <span>📍 {t('locationWard') || 'Location / Ward'}:</span> <span className="font-medium text-slate-700">{req.location || 'Emergency Ward'}</span>
                        </p>
                        {distanceKm && (
                          <p className="text-xs text-blue-600 font-bold mt-1">
                            📍 Approx. <span className="notranslate">{distanceKm}</span> km away
                          </p>
                        )}
                      </div>
                      
                      <button 
                        onClick={() => respondToEmergency(req)}
                        disabled={!isAvailable || isOnCooldown}
                        className={`w-full lg:w-auto px-6 py-3 rounded-xl font-bold text-sm shadow transition cursor-pointer shrink-0 ${
                          isAvailable && !isOnCooldown
                            ? 'bg-red-600 text-white hover:bg-red-700 shadow-red-200' 
                            : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {isOnCooldown ? (t('cooldownActiveBtn') || '⏳ Cooldown Active') : isAvailable ? (t('iCanDonate') || '❤️ I Can Donate') : (t('switchAvailable') || '⏸️ Switch Status to Available')}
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
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{t('commitmentLogTitle') || 'Your Emergency Commitment Log'}</h2>
          <p className="text-xs text-slate-500">{t('commitmentLogDesc') || 'History of hospital emergencies you have responded to.'}</p>

          {myResponses.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-500">
              {t('noCommitmentsYet') || "You haven't responded to any broadcasts yet."}
            </div>
          ) : (
            <div className="space-y-3">
              {myResponses.map((item, index) => (
                <div key={index} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h4 className="font-bold text-slate-900">{item.location || 'Hospital Emergency Ward'}</h4>
                    <p className="text-xs text-slate-500">Blood Group: <span className="notranslate">{item.blood_group}</span> | Urgency: {item.urgency_level}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Committed On: {new Date(item.created_at).toLocaleDateString()}</p>
                  </div>
                  <span className="bg-emerald-100 text-emerald-700 font-bold text-xs px-3 py-1 rounded-full shrink-0">
                    Confirmed Commitment
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'appointments' && (
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{t('scheduledAppointments') || 'Your Scheduled Donation Appointments'}</h2>
              <p className="text-xs text-slate-500">{t('appointmentsDesc') || 'Review appointments and download certificates once completed by the hospital.'}</p>
            </div>
          </div>

          {appointments.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-500">
              {t('noAppointmentsYet') || 'No active donation appointments scheduled yet.'}
            </div>
          ) : (
            <div className="space-y-4">
              {appointments.map((appt, index) => {
                const isCompleted = appt.status === 'Completed';

                return (
                  <div key={index} className="p-4 sm:p-5 rounded-3xl border border-purple-200 bg-purple-50/40 flex flex-col gap-4">
                    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                      <div className="space-y-1">
                        <span className={`inline-block text-xs font-bold px-3 py-0.5 rounded-full ${
                          isCompleted ? 'bg-emerald-100 text-emerald-700' :
                          appt.status === 'Confirmed' ? 'bg-blue-100 text-blue-700' :
                          appt.status === 'Cancelled' ? 'bg-red-100 text-red-700' : 'bg-purple-100 text-purple-700'
                        }`}>
                          Status: {appt.status || 'Scheduled'}
                        </span>
                        <h4 className="font-extrabold text-slate-900 text-base mt-1">{appt.hospital_name}</h4>
                        <p className="text-xs text-slate-600">📍 Address: {appt.hospital_address || 'Main Hospital Ward'}</p>
                        <p className="text-xs text-slate-600">📞 Contact: {appt.hospital_phone || 'Available via portal'}</p>
                        <p className="text-xs font-bold text-red-600 mt-2">
                          🕒 Scheduled Time: {new Date(appt.appointment_date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row items-center gap-2 w-full lg:w-auto">
                        {appt.status !== 'Confirmed' && !isCompleted && (
                          <button
                            onClick={async () => {
                              try {
                                await API.put(`/hospital/appointment/${appt.id}`, { status: 'Confirmed' });
                                toast.success('✅ Appointment confirmed successfully!');
                                fetchAppointments();
                              } catch (err) {
                                toast.error('Failed to confirm appointment.');
                              }
                            }}
                            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm"
                          >
                            ✓ Accept Appointment
                          </button>
                        )}

                        {isCompleted ? (
                          <button
                            onClick={() => {
                              generateCertificate({
                                ...user,
                                total_donations: rewardData.donations,
                                reward_points: rewardData.points,
                                current_badge: rewardData.badge
                              }, appt.hospital_name);
                              toast.success('📄 Official Certificate downloaded successfully!');
                            }}
                            className="w-full sm:w-auto bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
                          >
                            <span>📄</span> {t('downloadCertificate') || 'Download Certificate'}
                          </button>
                        ) : (
                          <div className="w-full sm:w-auto bg-amber-50 border border-amber-200 text-amber-800 px-4 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs">
                            <span>⏳</span> {t('waitForCompletion') || 'Wait for completion'}
                          </div>
                        )}

                        {appt.status !== 'Cancelled' && !isCompleted && (
                          <button
                            onClick={async () => {
                              try {
                                await API.put(`/hospital/appointment/${appt.id}`, { status: 'Cancelled' });
                                toast.error('❌ Appointment cancelled.');
                                fetchAppointments();
                              } catch (err) {
                                toast.error('Failed to cancel appointment.');
                              }
                            }}
                            className="w-full sm:w-auto bg-slate-200 hover:bg-slate-300 text-slate-700 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer"
                          >
                            ✕ Decline
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="mt-2 pt-3 border-t border-purple-200">
                      <p className="text-xs font-bold text-slate-700 mb-2">📍 Hospital Navigation Map:</p>
                      <MapView latitude={appt.latitude} longitude={appt.longitude} popupText={appt.hospital_name} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'leaderboard' && (
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-6">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">🏆 {t('leaderboardTitle') || 'Donor Impact Leaderboard'}</h2>
          {leaderboard.length === 0 ? (
            <div className="py-12 text-center text-slate-400">{t('loadingRankings') || 'Loading donor rankings...'}</div>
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

      {activeTab === 'profile' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-6">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">{t('healthProfileTitle') || 'Donor Health Profile & Eligibility'}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs text-slate-400 font-bold uppercase">{t('fullName') || 'Full Name'}</p>
                <p className="text-base font-extrabold text-slate-900 mt-1 truncate">{user.name}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs text-slate-400 font-bold uppercase">{t('emailAddress') || 'Email Address'}</p>
                <p className="text-base font-extrabold text-slate-900 mt-1 truncate">{user.email}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs text-slate-400 font-bold uppercase">{t('registeredBloodGroup') || 'Registered Blood Group'}</p>
                <p className="notranslate text-base font-extrabold text-red-600 mt-1">{user.blood_group || 'Not Specified'}</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <p className="text-xs text-slate-400 font-bold uppercase">{t('currentStandbyStatus') || 'Current Standby Status'}</p>
                <p className="text-base font-extrabold text-emerald-600 mt-1">{isAvailable ? 'Active & Available' : 'Resting / Unavailable'}</p>
              </div>
              {user.next_eligible_date && (
                <div className="sm:col-span-2 p-4 bg-amber-50 rounded-2xl border border-amber-200">
                  <p className="text-xs text-amber-600 font-bold uppercase">{t('nextEligibleDate') || 'Next Eligible Donation Date'}</p>
                  <p className="text-base font-extrabold text-amber-900 mt-1">
                    {new Date(user.next_eligible_date).toLocaleDateString([], { dateStyle: 'full' })}
                  </p>
                </div>
              )}
            </div>
          </div>

          <EligibilityChatbot />
        </div>
      )}

    </DashboardLayout>
  );
}