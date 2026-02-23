'use client';

import { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Link from 'next/link';

// Fix Leaflet default icon issue
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface MapMarker {
  id: number;
  name: string;
  lat: number;
  lng: number;
  city: string;
  country: string;
  country_code: string;
  retraction_count: number;
}

interface RetractionMapProps {
  reason?: string;
  country?: string;
  minCount?: number;
}

function getMarkerSize(count: number): number {
  if (count >= 100) return 40;
  if (count >= 50) return 34;
  if (count >= 20) return 28;
  if (count >= 10) return 24;
  return 20;
}

function getMarkerClass(count: number): string {
  if (count >= 100) return 'marker-xlarge';
  if (count >= 50) return 'marker-large';
  if (count >= 20) return 'marker-medium';
  return 'marker-small';
}

function createClusterIcon(cluster: any) {
  const count = cluster.getChildCount();
  const totalRetractions = cluster.getAllChildMarkers().reduce((sum: number, m: any) => {
    return sum + (m.options.retractionCount || 0);
  }, 0);
  const size = getMarkerSize(totalRetractions / count);
  const cls = getMarkerClass(totalRetractions / count);

  return L.divIcon({
    html: `<div class="cluster-marker ${cls}" style="width:${size + 10}px;height:${size + 10}px;font-size:${Math.max(10, size / 3)}px">${count}</div>`,
    className: '',
    iconSize: L.point(size + 10, size + 10),
  });
}

function MapLegend() {
  return (
    <div className="absolute bottom-4 right-4 z-[1000] bg-white rounded-lg shadow-md p-3 text-xs">
      <p className="font-semibold text-slate-700 mb-2">Retraction Count</p>
      <div className="space-y-1.5">
        {[
          { cls: 'bg-blue-500', label: '1-9' },
          { cls: 'bg-amber-500', label: '10-49' },
          { cls: 'bg-red-500', label: '50-99' },
          { cls: 'bg-purple-600', label: '100+' },
        ].map((item) => (
          <div key={item.label} className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${item.cls}`} />
            <span className="text-slate-600">{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RetractionMap({ reason, country, minCount = 1 }: RetractionMapProps) {
  const [markers, setMarkers] = useState<MapMarker[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (reason) params.set('reason', reason);
    if (country) params.set('country', country);
    if (minCount > 1) params.set('min_count', String(minCount));

    setLoading(true);
    fetch(`/api/map-data?${params}`)
      .then((res) => res.json())
      .then((data) => {
        setMarkers(data.markers || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [reason, country, minCount]);

  const markerElements = useMemo(() => {
    return markers.map((m) => {
      const size = getMarkerSize(m.retraction_count);
      const cls = getMarkerClass(m.retraction_count);

      const icon = L.divIcon({
        html: `<div class="cluster-marker ${cls}" style="width:${size}px;height:${size}px;font-size:${Math.max(10, size / 3)}px">${m.retraction_count}</div>`,
        className: '',
        iconSize: L.point(size, size),
      });

      return (
        <Marker
          key={m.id}
          position={[m.lat, m.lng]}
          icon={icon}
          // @ts-ignore
          retractionCount={m.retraction_count}
        >
          <Popup>
            <div className="min-w-[200px]">
              <h3 className="font-semibold text-sm text-slate-900 mb-1">{m.name}</h3>
              <p className="text-xs text-slate-500 mb-2">{m.city || m.country || 'Saudi Arabia'}</p>
              <p className="text-lg font-bold text-red-600 mb-2">{m.retraction_count.toLocaleString()} retractions</p>
              <Link
                href={`/university/${m.id}`}
                className="text-xs text-blue-600 hover:underline font-medium"
              >
                View Details &rarr;
              </Link>
            </div>
          </Popup>
        </Marker>
      );
    });
  }, [markers]);

  return (
    <div className="relative w-full h-full">
      {loading && (
        <div className="absolute inset-0 z-[1000] bg-white/60 flex items-center justify-center rounded-xl">
          <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
      <MapContainer
        center={[24, 45]}
        zoom={6}
        minZoom={2}
        maxZoom={18}
        className="rounded-xl"
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MarkerClusterGroup
          chunkedLoading
          iconCreateFunction={createClusterIcon}
          maxClusterRadius={50}
          spiderfyOnMaxZoom
          showCoverageOnHover={false}
        >
          {markerElements}
        </MarkerClusterGroup>
      </MapContainer>
      <MapLegend />
    </div>
  );
}
