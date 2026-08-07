import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import API from '../services/api';
import DashboardLayout from '../components/DashboardLayout';
import { socket } from '../services/socket';

export default function HospitalDashboard() {
  const [user, setUser] = useState(null);
  const [formData, setFormData] = useState({
    blood_group: 'A+',
    units_needed: 1,
    urgency_level: 'High',
    location: ''
  });
  const [myRequests, setMyRequests] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [networkInventory, setNetworkInventory] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [inventoryForm, setInventoryForm] = useState({ blood_group: 'A+', component_type: 'Whole Blood', units_available: 0 });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('inventory'); // 'inventory' | 'broadcast' | 'tracker' | 'transfers'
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
    if (!storedUser || storedUser.role !== 'hospital') {
      navigate('/login');
      return;
    }
    setUser(storedUser);
    
    fetchHospitalData();
    fetchTransfers();
    fetchNetworkInventory();

    socket.on('donor_responded', () => { fetchHospitalData(); });
    socket.on('inventory_updated', () => { fetchHospitalData(); fetchNetworkInventory(); });
    socket.on('transfer_requested', () => { fetchTransfers(); });
    socket.on('transfer_updated', () => { fetchTransfers(); fetchHospitalData(); });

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
      setMyRequests(reqRes.data);

      const invRes = await API.get('/hospital/inventory');
      setInventory(invRes.data);
    } catch (err) {
      console.error('Failed to fetch hospital portal data', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchNetworkInventory = async () => {
    try {
      const res = await API.get('/transfers/network-inventory');
      setNetworkInventory(res.data);
    } catch (err) {
      console.error('Failed to fetch network inventory', err);
    }
  };

  const fetchTransfers = async () => {
    try {
      const res = await API.get('/transfers');
      setTransfers(res.data);
    } catch (err) {
      console.error('Failed to fetch transfers', err);
    }
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading('Broadcasting emergency request...');
    try {
      await API.post('/blood/request', formData);
      toast.dismiss(loadingToast);
      toast.success('📢 Emergency blood request successfully broadcasted to nearby donors!');
      fetchHospitalData();
      setFormData({ blood_group: 'A+', units_needed: 1, urgency_level: 'High', location: '' });
      setActiveTab('tracker');
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || 'Failed to broadcast request.');
    }
  };

  const handleUpdateInventory = async (e) => {
    e.preventDefault();
    const loadingToast = toast.loading('Updating inventory...');
    try {
      await API.post('/hospital/inventory', inventoryForm);
      toast.dismiss(loadingToast);
      toast.success('🩸 Blood inventory stock updated successfully!');
      fetchHospitalData();
      fetchNetworkInventory();
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error('Failed to update inventory stock.');
    }
  };

  const handleCompleteDonation = async (appointmentId) => {
    if (!appointmentId) {
      toast.error("⚠️ No active appointment found. Please schedule first.");
      return;
    }

    if (!window.confirm('Mark this donation as successfully completed? This will add 1 unit to your blood inventory, close the emergency request, and reward the donor.')) return;
    
    const loadingToast = toast.loading('Completing donation record...');
    try {
      const res = await API.put(`/hospital/appointment/${appointmentId}/complete`);
      toast.dismiss(loadingToast);
      toast.success(res.data.message || 'Donation completed successfully!');
      await fetchHospitalData();
    } catch (err) {
      toast.dismiss(loadingToast);
      toast.error(err.response?.data?.error || 'Failed to complete donation process.');
    }
  };

  const handlePrintInventoryReport = () => {
    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
        <head>
          <title>Hospital Blood Bank Inventory Report</title>
          <style>
            body { font-family: Arial, sans-serif; color: #1e293b; padding: 30px; }
            h1 { color: #dc2626; text-align: center; font-size: 20px; }
            h2 { text-align: center; font-size: 14px; color: #64748b; margin-bottom: 30px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
            th, td { border: 1px solid #cbd5e1; padding: 10px; text-align: left; }
            th { background-color: #f1f5f9; }
            .low { color: #dc2626; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>HOSPITAL INVENTORY STOCK REPORT</h1>
          <h2>Generated On: ${new Date().toLocaleString()}</h2>
          <table>
            <tr><th>Blood Group</th><th>Component Type</th><th>Units Available</th><th>Status</th></tr>
            ${inventory.map(i => `
              <tr>
                <td><b>${i.blood_group}</b></td>
                <td>${i.component_type}</td>
                <td>${i.units_available}</td>
                <td class="${i.units_available <= 2 ? 'low' : ''}">${i.units_available <= 2 ? '⚠️ Low Stock' : 'Stable'}</td>
              </tr>
            `).join('')}
          </table>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 500);
  };

  const navItems = [
    { id: 'inventory', label: 'Blood Bank Inventory', icon: '🩸' },
    { id: 'broadcast', label: 'Broadcast Emergency', icon: '📢' },
    { id: 'tracker', label: `Active Tracker (${myRequests.length})`, icon: '📋' },
    { id: 'transfers', label: `Blood Exchange (${transfers.length})`, icon: '🔄' },
  ];

  if (!user) return null;

  return (
    <DashboardLayout role="hospital" user={user} activeTab={activeTab} setActiveTab={setActiveTab} navItems={navItems}>
      
      {activeTab === 'inventory' && (
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🩸</span>
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">Hospital Blood Bank Inventory & Stock</h2>
                <p className="text-xs text-slate-500">Manage available blood bags by group and component type.</p>
              </div>
            </div>
            <button 
              onClick={handlePrintInventoryReport}
              className="w-full sm:w-auto bg-red-600 text-white px-4 py-2.5 rounded-2xl text-xs font-bold hover:bg-red-700 transition shadow cursor-pointer text-center"
            >
              📥 Export Inventory Report
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <form onSubmit={handleUpdateInventory} className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-4">
              <h3 className="font-bold text-slate-800 text-sm">Update Stock Units</h3>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Blood Group</label>
                <select 
                  value={inventoryForm.blood_group}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, blood_group: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 text-sm"
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Component Type</label>
                <select 
                  value={inventoryForm.component_type}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, component_type: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 text-sm"
                >
                  <option value="Whole Blood">Whole Blood</option>
                  <option value="Red Blood Cells">Red Blood Cells</option>
                  <option value="Plasma">Plasma</option>
                  <option value="Platelets">Platelets</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Units Available</label>
                <input 
                  type="number"
                  min="0"
                  value={inventoryForm.units_available}
                  onChange={(e) => setInventoryForm({ ...inventoryForm, units_available: parseInt(e.target.value) || 0 })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 text-sm"
                  required
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-slate-900 text-white py-2.5 rounded-xl font-bold text-xs hover:bg-slate-800 transition cursor-pointer"
              >
                Save Stock Level
              </button>
            </form>

            <div className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3">
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => {
                const stockItem = inventory.find(i => i.blood_group === group);
                const count = stockItem ? stockItem.units_available : 0;
                return (
                  <div key={group} className={`p-4 rounded-2xl border flex flex-col justify-between ${count <= 2 ? 'bg-red-50 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex justify-between items-center">
                      <span className="notranslate font-black text-lg text-slate-900">{group}</span>
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${count <= 2 ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                        {count <= 2 ? 'Low Stock' : 'Stable'}
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="notranslate text-2xl font-black text-slate-900">{count}</p>
                      <p className="text-[11px] text-slate-500 uppercase font-semibold">Units Available</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'broadcast' && (
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm">
          <div className="flex items-center gap-2 mb-6">
            <span className="text-2xl">📢</span>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">Broadcast Emergency Blood Request</h2>
          </div>
          
          <form onSubmit={handleCreateRequest} className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Blood Group Needed</label>
              <select 
                name="blood_group" 
                value={formData.blood_group} 
                onChange={handleChange} 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:border-red-500 text-sm"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => <option key={bg} value={bg}>{bg}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Units Needed</label>
              <input 
                name="units_needed" 
                type="number" 
                min="1" 
                value={formData.units_needed} 
                onChange={handleChange} 
                required 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:border-red-500 text-sm" 
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Urgency Level</label>
              <select 
                name="urgency_level" 
                value={formData.urgency_level} 
                onChange={handleChange} 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:border-red-500 text-sm"
              >
                <option value="Critical">🚨 Critical</option>
                <option value="High">⚡ High</option>
                <option value="Medium">⚠️ Medium</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Ward / Location</label>
              <input 
                name="location" 
                type="text" 
                value={formData.location} 
                onChange={handleChange} 
                placeholder="e.g., Emergency Ward 3" 
                required 
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-semibold text-slate-800 focus:outline-none focus:border-red-500 text-sm" 
              />
            </div>

            <div className="md:col-span-2 pt-2">
              <button 
                type="submit" 
                className="w-full bg-red-600 text-white py-3.5 px-6 rounded-2xl font-bold text-sm shadow-lg shadow-red-200 hover:bg-red-700 transition cursor-pointer"
              >
                🚀 Broadcast to Nearby Donors Now
              </button>
            </div>
          </form>
        </div>
      )}

      {activeTab === 'tracker' && (
        <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">📋 Active Broadcasts & Donor Responses</h2>
              <p className="text-xs text-slate-500">Live tracker showing heroes who have accepted your emergency calls.</p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-slate-400">Loading broadcasts...</div>
          ) : myRequests.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-xs">
              No emergency requests broadcasted yet. Use the broadcast tab to send an alert.
            </div>
          ) : (
            <div className="space-y-4">
              {myRequests.map((req) => (
                <div key={req.id} className="border border-slate-200 bg-slate-50 p-4 sm:p-5 rounded-2xl space-y-4">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="bg-red-600 text-white text-xs font-black px-2.5 py-0.5 rounded-full uppercase">
                          {req.urgency_level}
                        </span>
                        <h3 className="font-extrabold text-slate-900 text-base">
                          Target: <span className="notranslate text-red-600">{req.blood_group}</span> (<span className="notranslate">{req.units_needed}</span> Units)
                        </h3>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        📍 Location: {req.location || 'Main Ward'} • Status: <span className="text-emerald-600 font-bold">{req.status}</span>
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Responding Donors (<span className="notranslate">{req.responses?.length || 0}</span>)
                    </h4>
                    
                    {!req.responses || req.responses.length === 0 ? (
                      <p className="text-xs text-slate-500 italic bg-white p-3 rounded-xl border border-slate-200">
                        Waiting for donors to respond... Donors in your area are being notified.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        {req.responses.map((donor, idx) => (
                          <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3 shadow-sm">
                            <div>
                              <p className="font-extrabold text-slate-800 text-sm">{donor.name}</p>
                              <p className="text-xs text-slate-500">Blood Group: <span className="notranslate font-bold text-red-600">{donor.blood_group}</span></p>
                              {donor.appointment_status && (
                                <p className="text-[10px] font-bold text-purple-600 mt-0.5">
                                  Appt Status: {donor.appointment_status}
                                </p>
                              )}
                            </div>
                            
                            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                              <a 
                                href={`tel:${donor.phone}`} 
                                className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3 py-2 rounded-xl text-xs font-bold border border-emerald-200 transition flex items-center gap-1 cursor-pointer"
                              >
                                📞 <span className="notranslate">{donor.phone || 'Call'}</span>
                              </a>

                              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-1.5 w-full sm:w-auto mt-2 sm:mt-0">
                                <input 
                                  type="datetime-local" 
                                  id={`appt-input-${donor.id}`}
                                  className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 w-full sm:w-auto"
                                />
                                <div className="flex items-center gap-1.5">
                                  <button 
                                    onClick={async () => {
                                      const dateVal = document.getElementById(`appt-input-${donor.id}`).value;
                                      if (!dateVal) {
                                        toast.error('Please select a valid date and time.');
                                        return;
                                      }
                                      try {
                                        await API.post('/hospital/appointment', {
                                          request_id: req.id,
                                          donor_id: donor.id,
                                          appointment_date: dateVal
                                        });
                                        toast.success('📅 Appointment successfully scheduled and sent to donor!');
                                        fetchHospitalData();
                                      } catch (err) {
                                        toast.error('Failed to schedule appointment.');
                                      }
                                    }}
                                    className="flex-1 sm:flex-none bg-purple-600 text-white hover:bg-purple-700 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm"
                                  >
                                    📅 Schedule
                                  </button>

                                  <button 
                                    onClick={() => {
                                      if (!donor.appointment_id) {
                                        toast.error("⚠️ Error: No appointment record linked yet. Click 'Schedule' first.");
                                        return;
                                      }
                                      handleCompleteDonation(donor.appointment_id);
                                    }}
                                    className={`flex-1 sm:flex-none px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm ${
                                      donor.appointment_id 
                                        ? 'bg-emerald-600 hover:bg-emerald-700 text-white' 
                                        : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                                    }`}
                                  >
                                    ✓ Complete
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'transfers' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-6">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">🏥 Network Surplus Inventory (Inter-Hospital Exchange)</h2>
              <p className="text-xs text-slate-500">Browse surplus blood units available across verified network hospitals and request transfers before broadcasting emergencies.</p>
            </div>

            {networkInventory.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-xs">
                No surplus inventory currently available across other network hospitals.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {networkInventory.map((item) => (
                  <div key={item.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex justify-between items-center">
                        <span className="bg-red-100 text-red-700 font-extrabold text-xs px-2.5 py-1 rounded-full">
                          <span className="notranslate">{item.blood_group}</span> (<span className="notranslate">{item.component_type}</span>)
                        </span>
                        <span className="font-black text-emerald-600 text-sm"><span className="notranslate">{item.units_available}</span> Units</span>
                      </div>
                      <h4 className="font-bold text-slate-900 mt-2">{item.hospital_name}</h4>
                      <p className="text-xs text-slate-500">📍 {item.address || 'Network Location'}</p>
                      <p className="text-xs text-slate-500">📞 <span className="notranslate">{item.phone || 'Contact via network'}</span></p>
                    </div>
                    <button
                      onClick={async () => {
                        const units = prompt(`Enter number of units to request from ${item.hospital_name}:`, "1");
                        if (!units || isNaN(units)) return;
                        try {
                          await API.post('/transfers/request', {
                            provider_hospital_id: item.hospital_id,
                            blood_group: item.blood_group,
                            units_requested: parseInt(units, 10)
                          });
                          toast.success('✅ Transfer request submitted successfully!');
                          fetchTransfers();
                        } catch (err) {
                          toast.error(err.response?.data?.error || 'Failed to submit request.');
                        }
                      }}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-xl text-xs font-bold transition cursor-pointer shadow-sm"
                    >
                      Request Transfer
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200/80 p-5 sm:p-8 rounded-3xl shadow-sm space-y-4">
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">📦 Transfer Requests Activity</h2>
            <p className="text-xs text-slate-500">Incoming requests from other hospitals and outgoing requests you have made.</p>

            {transfers.length === 0 ? (
              <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-8 text-center text-slate-500 text-xs">
                No transfer requests recorded yet.
              </div>
            ) : (
              <div className="space-y-3">
                {transfers.map((t) => {
                  const isProvider = t.provider_hospital_id === user.id;
                  return (
                    <div key={t.id} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                            t.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                            t.status === 'Rejected' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                          }`}>
                            {t.status}
                          </span>
                          <span className="font-bold text-slate-900 text-sm">
                            <span className="notranslate">{t.units_requested}</span> Unit(s) of <span className="notranslate text-red-600">{t.blood_group}</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">
                          {isProvider ? `Requested BY: ${t.requester_name}` : `Requested FROM: ${t.provider_name}`}
                        </p>
                        <p className="text-[10px] text-slate-400">Date: {new Date(t.created_at).toLocaleString()}</p>
                      </div>

                      {isProvider && t.status === 'Pending' && (
                        <div className="flex items-center gap-2 w-full md:w-auto">
                          <button
                            onClick={async () => {
                              try {
                                await API.put(`/transfers/${t.id}`, { status: 'Approved' });
                                toast.success('✅ Transfer approved! Stock deducted and transferred.');
                                fetchTransfers();
                                fetchHospitalData();
                              } catch (err) {
                                toast.error(err.response?.data?.error || 'Failed to approve transfer.');
                              }
                            }}
                            className="flex-1 md:flex-none bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer text-center"
                          >
                            Approve & Send
                          </button>
                          <button
                            onClick={async () => {
                              try {
                                await API.put(`/transfers/${t.id}`, { status: 'Rejected' });
                                toast.error('❌ Transfer rejected.');
                                fetchTransfers();
                              } catch (err) {
                                toast.error('Failed to reject transfer.');
                              }
                            }}
                            className="flex-1 md:flex-none bg-slate-200 hover:bg-slate-300 text-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer text-center"
                          >
                            Reject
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

    </DashboardLayout>
  );
}