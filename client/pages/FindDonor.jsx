import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

export default function FindDonor() {
  const [donors, setDonors] = useState([]);
  const [bloodGroup, setBloodGroup] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchDonors();
  }, [bloodGroup, onlyAvailable]);

  const fetchDonors = async () => {
    setLoading(true);
    try {
      const res = await API.get(`/blood/search-donors?blood_group=${bloodGroup}&is_available=${onlyAvailable}`);
      setDonors(res.data);
    } catch (err) {
      console.error('Failed to search donors', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-8 font-sans">
      <div className="max-w-6xl mx-auto space-y-6">
        
        <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-200/80 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-900">🔍 Smart Donor Search & Live Map</h1>
            <p className="text-xs text-slate-500 mt-1">Locate active donors nearby filtered by blood group and real-time standby availability.</p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-200/80 flex flex-col md:flex-row items-center gap-4">
          <div className="w-full md:w-1/3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">Filter Blood Group</label>
            <select 
              value={bloodGroup} 
              onChange={(e) => setBloodGroup(e.target.value)}
              className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:border-red-500"
            >
              <option value="">All Blood Types</option>
              {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bg => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 pt-5">
            <input 
              type="checkbox" 
              id="avail" 
              checked={onlyAvailable} 
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="w-5 h-5 text-red-600 rounded border-slate-300 focus:ring-red-500 cursor-pointer"
            />
            <label htmlFor="avail" className="text-sm font-bold text-slate-700 cursor-pointer">
              Show Available Donors Only
            </label>
          </div>
        </div>

        <div className="bg-white p-4 rounded-3xl shadow-xs border border-slate-200/80 overflow-hidden h-80">
          <MapContainer center={[9.0300, 38.7400]} zoom={12} style={{ height: '100%', width: '100%', borderRadius: '1rem' }}>
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
            {donors.map((donor) => (
              donor.latitude && donor.longitude && (
                <Marker key={donor.id} position={[parseFloat(donor.latitude), parseFloat(donor.longitude)]}>
                  <Popup>
                    <div className="text-center font-sans">
                      <p className="font-extrabold text-slate-900">{donor.name}</p>
                      <p className="text-xs text-red-600 font-bold">Blood Group: {donor.blood_group}</p>
                      <p className="text-xs text-slate-500">📞 {donor.phone}</p>
                    </div>
                  </Popup>
                </Marker>
              )
            ))}
          </MapContainer>
        </div>

        <div className="bg-white p-6 rounded-3xl shadow-xs border border-slate-200/80">
          <h2 className="text-xl font-extrabold text-slate-900 mb-4">Matching Donors ({donors.length})</h2>

          {loading ? (
            <div className="py-8 text-center text-slate-400">Searching directory...</div>
          ) : donors.length === 0 ? (
            <div className="py-8 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-100">No donors match your search filters right now.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {donors.map((d) => (
                <div key={d.id} className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/60 flex justify-between items-center shadow-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="bg-red-600 text-white font-black text-xs px-2.5 py-0.5 rounded-full">{d.blood_group}</span>
                      <h4 className="font-bold text-slate-900">{d.name}</h4>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">Standing: {d.current_badge || 'Newcomer'} • {d.total_donations || 0} Donations</p>
                    <p className="text-xs text-slate-400 mt-0.5">📍 Location: {d.address || 'Local Region'}</p>
                  </div>
                  <a 
                    href={`tel:${d.phone}`} 
                    className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-3 py-2 rounded-xl text-xs font-bold border border-emerald-200 transition shrink-0"
                  >
                    📞 Call {d.phone}
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}