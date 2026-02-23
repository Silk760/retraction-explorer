'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import InstitutionHeader from '@/components/institution/InstitutionHeader';
import InstitutionCharts from '@/components/institution/InstitutionCharts';
import RetractionTable from '@/components/institution/RetractionTable';
import { Skeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

interface InstitutionData {
  id: number;
  name: string;
  country: string;
  country_code: string;
  lat: number;
  lng: number;
  city: string;
  openalex_id: string;
  ror_id: string;
  retraction_count: number;
  reasons: { name: string; category: string; count: number }[];
  timeline: { year: string; count: number }[];
  subjects: { subject: string; count: number }[];
  top_journals: { journal: string; count: number }[];
}

export default function InstitutionPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<InstitutionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/institutions/${id}`);
      if (!res.ok) throw new Error(res.status === 404 ? 'Institution not found' : 'Failed to load');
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
        <ErrorState message={error || 'Institution not found'} retry={fetchData} />
        <div className="text-center mt-4">
          <Link href="/search" className="text-blue-600 hover:underline text-sm">Back to Search</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <InstitutionHeader institution={data} />
      <InstitutionCharts institution={data} />
      <RetractionTable institutionId={data.id} />
    </div>
  );
}
