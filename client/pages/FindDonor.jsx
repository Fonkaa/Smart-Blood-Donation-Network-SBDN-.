import React, { useState, useEffect } from 'react';
import API from '../services/api';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { useLanguage } from '../context/LanguageContext';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const DROP_ICON = L.divIcon({
  className: 'sbf-pin',
  html: '<span></span>',
  iconSize: [30, 30],
  iconAnchor: [15, 36],
  popupAnchor: [0, -34],
});

const FIND_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&display=swap');
  .sbf { background: #FBF7F0; color: #1F1A19; font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
  .sbf-serif { font-family: 'Fraunces', Georgia, serif; }
  .sbf-hero { position: relative; overflow: hidden; border-radius: 28px; padding: clamp(22px, 4vw, 44px); color: #FBF7F0; background: radial-gradient(520px 320px at 100% 0%, rgba(184,23,47,.8), transparent 70%), #2A070D; box-shadow: 0 34px 60px -38px rgba(42,7,13,.7); }
  .sbf-ecg { display: block; width: 100%; height: 30px; margin-top: 16px; color: #B8924F; }
  .sbf-ecg path { stroke-dasharray: 100; animation: sbf-beat 3.6s linear infinite; }
  .sbf-card { background: #FFFDF9; border: 1px solid #E6DCCB; border-radius: 24px; box-shadow: 0 22px 46px -34px rgba(42,7,13,.4); }
  .sbf-label { display: block; margin-bottom: 8px; font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: #6B605C; }
  .sbf-chip { min-height: 42px; min-width: 52px; padding: 0 14px; border-radius: 999px; border: 1px solid #E6DCCB; background: #FBF7F0; font-size: 13px; font-weight: 700; cursor: pointer; transition: all .2s; }
  .sbf-chip:hover { border-color: #B8924F; }
  .sbf-chip[aria-pressed='true'] { background: linear-gradient(135deg, #B8172F, #7C0D1F); border-color: transparent; color: #FFF8EE; }
  .sbf-switch { display: inline-flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 600; cursor: pointer; }
  .sbf-switch input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .sbf-switch i { position: relative; width: 46px; height: 26px; border-radius: 99px; background: #D8CDBA; flex-shrink: 0; transition: background .25s; }
  .sbf-switch i::after { content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #fff; box-shadow: 0 2px 5px rgba(0,0,0,.2); transition: transform .25s; }
  .sbf-switch input:checked + i { background: #A3122A; }
  .sbf-switch input:checked + i::after { transform: translateX(20px); }
  .sbf-switch input:focus-visible + i { outline: 2px solid #B8924F; outline-offset: 2px; }
  .sbf-map { height: 20rem; border-radius: 18px; overflow: hidden; position: relative; z-index: 0; }
  .sbf-pin span { display: block; width: 30px; height: 30px; border-radius: 50% 0 50% 50%; transform: rotate(-45deg); background: linear-gradient(135deg, #C11D36, #6E0B1A); border: 2px solid #FFF8EE; box-shadow: 0 6px 14px rgba(42,7,13,.4); }
  .sbf .leaflet-popup-content-wrapper { border-radius: 16px; }
  .sbf-donor { display: flex; flex-wrap: wrap; align-items: center; gap: 14px; padding: 16px; border-radius: 20px; border: 1px solid #E6DCCB; background: #FBF7F0; transition: transform .2s, box-shadow .2s, border-color .2s; animation: sbf-in .45s ease both; }
  .sbf-donor:hover { transform: translateY(-3px); border-color: #E7D3A8; box-shadow: 0 18px 30px -22px rgba(42,7,13,.45); }
  .sbf-drop { width: 46px; height: 46px; margin: 4px; flex-shrink: 0; display: grid; place-items: center; border-radius: 50% 0 50% 50%; transform: rotate(-45deg); background: linear-gradient(135deg, #B8172F, #6E0B1A); color: #FFF8EE; }
  .sbf-drop b { transform: rotate(45deg); font-size: 13px; }
  .sbf-call { display: inline-flex; align-items: center; justify-content: center; min-height: 42px; padding: 0 18px; border-radius: 999px; font-size: 12.5px; font-weight: 600; text-decoration: none; color: #FFF8EE; background: linear-gradient(135deg, #B8172F, #7C0D1F); }
  .sbf-skeleton { height: 112px; border-radius: 20px; background: linear-gradient(90deg, #F3ECE0 25%, #FBF7F0 50%, #F3ECE0 75%); background-size: 200% 100%; animation: sbf-shimmer 1.3s linear infinite; }
  .sbf button:focus-visible, .sbf a:focus-visible { outline: 2px solid #B8924F; outline-offset: 2px; }
  @keyframes sbf-beat { 0% { stroke-dashoffset: 100; } 55%, 80% { stroke-dashoffset: 0; } 100% { stroke-dashoffset: -100; } }
  @keyframes sbf-in { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  @keyframes sbf-shimmer { to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) { .sbf-ecg path, .sbf-donor, .sbf-skeleton { animation: none; } .sbf-donor { transition: none; } }
`;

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
      const res = await API.get(`/blood/search-donors?blood_group=${encodeURIComponent(bloodGroup)}&is_available=${onlyAvailable}`);
      setDonors(res.data);
    } catch (err) {
      console.error('Failed to search donors', err);
    } finally {
      setLoading(false);
    }
  };

  const { t } = useLanguage();
  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  return (
    <div className="sbf min-h-screen p-4 md:p-8">
      <style>{FIND_STYLES}</style>
      <div className="max-w-6xl mx-auto space-y-5">
        <header className="sbf-hero">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.2em]" style={{ color: '#E7D3A8' }}>
            {tr('findDonorEyebrow', 'Smart Blood Donation Network')}
          </p>
          <h1 className="sbf-serif text-2xl md:text-4xl font-semibold mt-3">{tr('findDonorTitle', 'Smart Donor Search & Live Map')}</h1>
          <p className="text-sm mt-2 max-w-xl leading-relaxed" style={{ color: 'rgba(251,247,240,.75)' }}>
            {tr('findDonorSubtitle', 'Locate active donors nearby filtered by blood group and real-time standby availability.')}
          </p>
          <svg className="sbf-ecg" viewBox="0 0 600 32" preserveAspectRatio="none" fill="none" aria-hidden="true">
            <path pathLength="100" d="M0 16H240l10-6 10 6h18l9 11 12-25 12 23 8-9h26l12-7 12 7H600" stroke="currentColor" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          </svg>
        </header>

        <section className="sbf-card p-5 md:p-6 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5">
          <div>
            <span className="sbf-label">{tr('filterBloodGroup', 'Filter Blood Group')}</span>
            <div className="flex flex-wrap gap-2">
              {['', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                <button type="button" key={bg || 'all'} aria-pressed={bloodGroup === bg} onClick={() => setBloodGroup(bg)} className="sbf-chip">
                  {bg ? <span className="notranslate">{bg}</span> : tr('allBloodTypes', 'All Blood Types')}
                </button>
              ))}
            </div>
          </div>
          <label className="sbf-switch shrink-0 lg:pb-2">
            <input type="checkbox" checked={onlyAvailable} onChange={(e) => setOnlyAvailable(e.target.checked)} />
            <i aria-hidden="true" />
            {tr('showAvailableOnly', 'Show Available Donors Only')}
          </label>
        </section>

        <section className="sbf-card p-2.5">
          <div className="sbf-map">
            <MapContainer center={[9.03, 38.74]} zoom={12} style={{ height: '100%', width: '100%' }}>
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              />
              {donors.map(
                (donor) =>
                  donor.latitude &&
                  donor.longitude && (
                    <Marker key={donor.id} icon={DROP_ICON} position={[parseFloat(donor.latitude), parseFloat(donor.longitude)]}>
                      <Popup>
                        <div className="text-center">
                          <p className="font-bold">{donor.name}</p>
                          <p className="text-xs font-bold" style={{ color: '#A3122A' }}>
                            {t('bloodGroup')}: {donor.blood_group}
                          </p>
                          <p className="text-xs">{donor.phone}</p>
                        </div>
                      </Popup>
                    </Marker>
                  )
              )}
            </MapContainer>
          </div>
        </section>

        <section className="sbf-card p-5 md:p-6">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="sbf-serif text-xl font-semibold">{tr('matchingDonors', 'Matching Donors')}</h2>
            <span className="text-xs font-bold px-3 py-1 rounded-full" style={{ background: '#F3ECE0', color: '#7C0D1F' }} aria-live="polite">
              {donors.length}
            </span>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4" role="status" aria-label={tr('searchingDirectory', 'Searching directory...')}>
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="sbf-skeleton" />
              ))}
            </div>
          ) : donors.length === 0 ? (
            <div className="py-12 text-center text-sm rounded-2xl" style={{ background: '#FBF7F0', color: '#6B605C', border: '1px dashed #D8CDBA' }}>
              {tr('noMatchingDonors', 'No donors match your search filters right now.')}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {donors.map((d) => (
                <article key={d.id} className="sbf-donor">
                  <span className="sbf-drop notranslate">
                    <b>{d.blood_group}</b>
                  </span>
                  <div className="flex-1 min-w-0" style={{ flexBasis: 160 }}>
                    <h4 className="font-semibold truncate">{d.name}</h4>
                    <p className="text-xs mt-1" style={{ color: '#6B605C' }}>
                      {d.current_badge || tr('newcomerBadge', 'Newcomer')} • {d.total_donations || 0} {tr('donationsWord', 'Donations')}
                    </p>
                    <p className="text-xs mt-0.5" style={{ color: '#6B605C' }}>
                      📍 {d.address || tr('localRegion', 'Local Region')}
                    </p>
                  </div>
                  <a href={`tel:${d.phone}`} className="sbf-call w-full sm:w-auto">
                    📞 {tr('callWord', 'Call')} {d.phone}
                  </a>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}