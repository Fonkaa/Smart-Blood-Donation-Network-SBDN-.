import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useLanguage } from '../context/LanguageContext';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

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
        marker.bindPopup(popupText).openPopup();
      }

      mapInstanceRef.current = map;
      markerRef.current = marker;
    } else {
      mapInstanceRef.current.setView([lat, lng], zoom);
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
        if (popupText) {
          markerRef.current.bindPopup(popupText).openPopup();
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
    <div
      ref={mapContainerRef}
      aria-label={tr('interactiveMapAriaLabel', 'Interactive location map')}
      className="w-full h-64 md:h-80 overflow-hidden z-0"
      style={{
        backgroundColor: '#EDE5D5',
        border: '1px solid #DDD5C5',
        borderRadius: '14px',
      }}
    />
  );
}