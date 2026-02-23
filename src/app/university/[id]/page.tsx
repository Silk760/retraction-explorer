'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import InstitutionCharts from '@/components/institution/InstitutionCharts';
import UniversityRetractionTable from '@/components/university/UniversityRetractionTable';
import { Skeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

interface UniversityData {
  id: number;
  name: string;
  city: string;
  lat: number;
  lng: number;
  country: string;
  country_code: string;
  retraction_count: number;
  reasons: { name: string; category: string; count: number }[];
  timeline: { year: string; count: number }[];
  subjects: { subject: string; count: number }[];
  top_journals: { journal: string; count: number }[];
}

export default function UniversityPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<UniversityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/universities/${id}`);
      if (!res.ok) throw new Error(res.status === 404 ? 'University not found' : 'Failed to load');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Skeleton className="h-8 w-96 mb-4" />
        <Skeleton className="h-4 w-48 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <ErrorState message={error || 'University not found'} retry={fetchData} />
        <div className="text-center mt-4">
          <Link href="/search" className="text-green-700 hover:underline text-sm">Back to Search</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <Link href="/search" className="text-sm text-green-700 hover:underline">
          &larr; Back to Search
        </Link>
        <div className="flex items-center gap-3 mt-2">
          <img
            src="https://flagcdn.com/24x18/sa.png"
            alt="SA"
            width={24}
            height={18}
            className="rounded-sm"
          />
          <h1 className="text-3xl font-bold text-slate-900">{data.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-slate-500">
          {data.city && <span>{data.city}, Saudi Arabia</span>}
          <span className="font-semibold text-red-600">
            {data.retraction_count.toLocaleString()} retractions
          </span>
        </div>
      </div>

      {/* Charts — reuse the existing InstitutionCharts component */}
      <InstitutionCharts institution={data as any} />

      {/* Retraction Table */}
      <UniversityRetractionTable universityId={data.id} />
    </div>
  );
}
