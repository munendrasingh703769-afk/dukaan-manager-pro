'use client';

import { useEffect, useRef } from 'react';

declare global {
  interface Window {
    L: any;
  }
}

export default function RapidoMap({
  pickup,
  drop,
  routeCoords,
}: {
  pickup: { lat: number; lng: number } | null;
  drop: { lat: number; lng: number } | null;
  routeCoords: [number, number][];
}) {
  const mapBoxRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  const layerGroupRef = useRef<any>(null);

  useEffect(() => {
    if (!document.getElementById('leaflet-css')) {
      const link = document.createElement('link');
      link.id = 'leaflet-css';
      link.rel = 'stylesheet';
      link.href = 'https://unpkg.com';
      document.head.appendChild(link);
    }

    const drawLayers = () => {
      if (!mapInstance.current || !window.L) return;
      const L = window.L;
      const map = mapInstance.current;

      if (layerGroupRef.current) {
        layerGroupRef.current.clearLayers();
      } else {
        layerGroupRef.current = L.layerGroup().addTo(map);
      }

      const group = layerGroupRef.current;

      const greenPin = L.divIcon({
        html: '<div style="width:18px;height:18px;background:#16a34a;border:4px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></div>',
        className: '',
      });

      const redPin = L.divIcon({
        html: '<div style="width:18px;height:18px;background:#dc2626;border:4px solid #fff;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.45);"></div>',
        className: '',
      });

      const bounds: [number, number][] = [];

      if (pickup) {
        L.marker([pickup.lat, pickup.lng], { icon: greenPin }).addTo(group).bindPopup('Pickup');
        bounds.push([pickup.lat, pickup.lng]);
      }

      if (drop) {
        L.marker([drop.lat, drop.lng], { icon: redPin }).addTo(group).bindPopup('Drop');
        bounds.push([drop.lat, drop.lng]);
      }

      if (routeCoords.length > 1) {
        L.polyline(routeCoords, { color: '#111827', weight: 5, opacity: 0.9 }).addTo(group);
        map.fitBounds(routeCoords);
      } else if (bounds.length === 2) {
        L.polyline(bounds, { color: '#111827', weight: 4, dashArray: '6,6' }).addTo(group);
        map.fitBounds(bounds);
      } else if (bounds.length === 1) {
        map.setView(bounds.at(0)!, 14);
      }

      setTimeout(() => map.invalidateSize(), 200);
    };

    const bootMap = () => {
      if (!mapBoxRef.current || !window.L) return;
      const L = window.L;
      if (!mapInstance.current) {
        const start = pickup || drop || { lat: 28.367, lng: 79.4304 };
        const map = L.map(mapBoxRef.current, { zoomControl: false }).setView([start.lat, start.lng], 13);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap',
        }).addTo(map);
        mapInstance.current = map;
      }
      drawLayers();
    };

    if (window.L) {
      bootMap();
    } else {
      const script = document.createElement('script');
      script.src = 'https://unpkg.com';
      script.onload = bootMap;
      document.body.appendChild(script);
    }
  }, [pickup, drop, routeCoords]);

  return <div ref={mapBoxRef} style={{ height: '300px', width: '100%', backgroundColor: '#e2e8f0' }} className="z-0" />;
}