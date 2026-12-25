import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '../context/LanguageContext';

const DefaultIcon = L.divIcon({
  className: 'sbm-pin',
  html: '<i></i><span></span>',
  iconSize: [32, 32],
  iconAnchor: [16, 39],
  popupAnchor: [0, -38],
});

L.Marker.prototype.options.icon = DefaultIcon;

const MAP_STYLES = `
  .sbm-pin span { position: absolute; inset: 0; border-radius: 50% 0 50% 50%; transform: rotate(-45deg); background: linear-gradient(135deg, #C11D36, #6E0B1A); border: 2px solid #FFF8EE; box-shadow: 0 8px 16px rgba(42,7,13,.4); }
  .sbm-pin span::after { content: ''; position: absolute; inset: 9px; border-radius: 50%; background: #FFF8EE; }
  .sbm-pin i { position: absolute; left: 6px; bottom: -12px; width: 20px; height: 8px; border-radius: 50%; background: rgba(163,18,42,.35); animation: sbm-pulse 1.8s ease-out infinite; }
  .sbm .leaflet-popup-content-wrapper { border-radius: 16px; background: #FFFDF9; color: #1F1A19; box-shadow: 0 18px 36px -16px rgba(42,7,13,.5); font: 600 12.5px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif; }
  .sbm .leaflet-popup-tip { background: #FFFDF9; }
  .sbm .leaflet-bar { border: 1px solid #E6DCCB; border-radius: 12px; overflow: hidden; box-shadow: 0 8px 18px -12px rgba(42,7,13,.5); }
  .sbm .leaflet-bar a { background: #FFFDF9; color: #7C0D1F; }
  @keyframes sbm-pulse { from { transform: scale(.6); opacity: 1; } to { transform: scale(2.2); opacity: 0; } }
  @media (prefers-reduced-motion: reduce) { .sbm-pin i { animation: none; } }
`;

// Leaflet treats a popup string as HTML. A text node shows names and addresses as plain text.
function toPopupContent(text) {
  const node = document.createElement('span');
  node.textContent = String(text);
  return node;
}

export default function MapView({ latitude, longitude, popupText, zoom = 14 }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const { t } = useLanguage();

  const tr = (key, fallback) => {
    const val = t(key);
    return val === key ? fallback : val;
  };

  const lat =
    latitude !== undefined && latitude !== null && !isNaN(parseFloat(latitude))
      ? parseFloat(latitude)
      : 9.03;
  const lng =
    longitude !== undefined && longitude !== null && !isNaN(parseFloat(longitude))
      ? parseFloat(longitude)
      : 38.74;

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const osmAttribution =
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> ' +
      tr('osmContributorsSuffix', 'contributors');

    if (!mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([lat, lng], zoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: osmAttribution,
      }).addTo(map);

      const marker = L.marker([lat, lng]).addTo(map);
      if (popupText) {
        marker.bindPopup(toPopupContent(popupText)).openPopup();
      }

      mapInstanceRef.current = map;
      markerRef.current = marker;
    } else {
      mapInstanceRef.current.setView([lat, lng], zoom);
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        if (popupText) {
          markerRef.current.bindPopup(toPopupContent(popupText)).openPopup();
        }
      }
    }
  }, [lat, lng, zoom, popupText, t]);

  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, []);

  return (
    <>
      <style>{MAP_STYLES}</style>
      <div
        ref={mapContainerRef}
        aria-label={tr('interactiveMapAriaLabel', 'Interactive location map')}
        className="sbm w-full h-64 md:h-80 overflow-hidden z-0 relative"
        style={{ backgroundColor: '#F3ECE0', border: '1px solid #E6DCCB', borderRadius: '18px' }}
      />
    </>
  );
}