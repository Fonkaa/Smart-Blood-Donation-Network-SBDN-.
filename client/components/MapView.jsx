import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

export default function MapView({ latitude, longitude, popupText, zoom = 13 }) {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);

  const lat = latitude && !isNaN(parseFloat(latitude)) ? parseFloat(latitude) : 9.0300;
  const lng = longitude && !isNaN(parseFloat(longitude)) ? parseFloat(longitude) : 38.7400;

  useEffect(() => {
    if (mapContainerRef.current && !mapInstanceRef.current) {
      const map = L.map(mapContainerRef.current).setView([lat, lng], zoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(map);

      if (popupText) {
        L.marker([lat, lng]).addTo(map).bindPopup(popupText).openPopup();
      } else {
        L.marker([lat, lng]).addTo(map);
      }

      mapInstanceRef.current = map;
    } else if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], zoom);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [lat, lng, zoom, popupText]);

  return (
    <div 
      ref={mapContainerRef} 
      className="w-full h-64 md:h-80 rounded-2xl overflow-hidden shadow-xs border border-slate-200 bg-white z-0" 
    />
  );
}