'use client';

import dynamic from 'next/dynamic';

const RetractionMap = dynamic(() => import('./RetractionMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full bg-slate-100 rounded-xl flex items-center justify-center">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
        <p className="text-sm text-slate-500">Loading map...</p>
      </div>
    </div>
  ),
});

interface MapContainerProps {
  reason?: string;
  country?: string;
  minCount?: number;
}

export default function MapContainer({ reason, country, minCount }: MapContainerProps) {
  return <RetractionMap reason={reason} country={country} minCount={minCount} />;
}
