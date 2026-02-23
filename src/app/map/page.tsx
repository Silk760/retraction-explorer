'use client';

import { useState, useCallback } from 'react';
import MapContainer from '@/components/map/MapContainer';
import MapFilters from '@/components/map/MapFilters';

export default function MapPage() {
  const [filters, setFilters] = useState<{
    reason?: string;
    country?: string;
    minCount: number;
  }>({ country: 'SA', minCount: 1 });

  const handleFiltersChange = useCallback((newFilters: { reason?: string; country?: string; minCount: number }) => {
    setFilters(newFilters);
  }, []);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem-3.5rem)]">
      <div className="px-4 sm:px-6 lg:px-8 pt-4">
        <MapFilters onFiltersChange={handleFiltersChange} />
      </div>
      <div className="flex-1 px-4 sm:px-6 lg:px-8 py-4">
        <MapContainer
          reason={filters.reason}
          country={filters.country}
          minCount={filters.minCount}
        />
      </div>
    </div>
  );
}
