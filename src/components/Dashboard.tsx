'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import StatCard from '@/components/ui/StatCard';
import TimelineChart from '@/components/charts/TimelineChart';
import ReasonPieChart from '@/components/charts/ReasonPieChart';
import SearchBar from '@/components/ui/SearchBar';
import { StatCardSkeleton, ChartSkeleton } from '@/components/ui/LoadingSkeleton';
import ErrorState from '@/components/ui/ErrorState';

interface SaudiDashboardData {
  totalRetractions: number;
  totalUniversities: number;
  totalJournals: number;
  topReason: { name: string; category: string; count: number } | null;
  topUniversities: { id: number; name: string; city: string; retraction_count: number }[];
  timeline: { period: string; count: number }[];
  reasons: { name: string; count: number }[];
  recentRetractions: { id: number; title: string; journal: string; retraction_date: string; doi: string }[];
}

export default function Dashboard() {
  const [data, setData] = useState<SaudiDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/saudi');
      if (!res.ok) throw new Error('Failed to fetch data');
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, []);

  if (error) return <ErrorState message={error} retry={fetchData} />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero */}
      <div className="text-center mb-10">
        <div className="flex items-center justify-center gap-3 mb-3">
          <img
            src="https://flagcdn.com/48x36/sa.png"
            alt="Saudi Arabia"
            width={48}
            height={36}
            className="rounded shadow-sm"
          />
          <h1 className="text-4xl font-bold text-slate-900">Saudi University Retractions</h1>
        </div>
        <p className="text-lg text-slate-500 mb-6 max-w-2xl mx-auto">
          Explore paper retractions from Saudi Arabian universities and research institutions.
          Search by university name, view interactive maps, and analyze retraction patterns.
        </p>
        <div className="max-w-xl mx-auto">
          <SearchBar size="lg" />
        </div>
      </div>

      {/* Stats Grid */}
      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <StatCardSkeleton key={i} />)}
        </div>
      ) : data && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          <StatCard
            label="Retractions"
            value={data.totalRetractions}
            color="red"
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>}
          />
          <StatCard
            label="Universities"
            value={data.totalUniversities}
            color="blue"
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>}
          />
          <StatCard
            label="Journals"
            value={data.totalJournals}
            color="purple"
            icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>}
          />
          <StatCard
            label="Top Reason"
            value={data.topReason?.name?.replace('+', '') || 'N/A'}
            subtitle={data.topReason ? `${data.topReason.count.toLocaleString()} cases` : undefined}
            color="amber"
          />
        </div>
      )}

      {/* Charts */}
      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <ChartSkeleton height="h-72" />
          <ChartSkeleton height="h-72" />
        </div>
      ) : data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <TimelineChart data={data.timeline} title="Saudi Retractions Over Time" />
          <ReasonPieChart data={data.reasons} title="Retraction Reason Categories" />
        </div>
      )}

      {/* Top Saudi Universities */}
      {loading ? (
        <ChartSkeleton height="h-96" />
      ) : data && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-8">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-700">Top Saudi Universities by Retractions</h3>
            <Link href="/map" className="text-xs text-green-700 hover:underline">View on map</Link>
          </div>
          <div className="space-y-1">
            {data.topUniversities.map((uni, i) => (
              <Link
                key={uni.id}
                href={`/university/${uni.id}`}
                className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-slate-50 transition-colors"
              >
                <span className="text-xs font-bold text-slate-400 w-6">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{uni.name}</p>
                  {uni.city && <p className="text-xs text-slate-400">{uni.city}</p>}
                </div>
                <span className="text-xs font-semibold bg-red-50 text-red-600 px-2.5 py-1 rounded-full shrink-0">
                  {uni.retraction_count.toLocaleString()}
                </span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Recent Saudi Retractions */}
      {!loading && data?.recentRetractions && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm mb-8">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Recent Saudi Retractions</h3>
          <div className="divide-y divide-slate-100">
            {data.recentRetractions.map((ret) => (
              <div key={ret.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 truncate">{ret.title || 'Untitled'}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{ret.journal}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-slate-400">{ret.retraction_date}</p>
                  {ret.doi && (
                    <a
                      href={`https://doi.org/${ret.doi}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-blue-600 hover:underline"
                    >
                      DOI
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick nav to map */}
      {!loading && (
        <div className="text-center">
          <Link
            href="/map"
            className="inline-flex items-center gap-2 px-6 py-3 bg-green-700 text-white rounded-xl font-medium hover:bg-green-800 transition-colors shadow-sm"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            View Saudi Universities on Map
          </Link>
        </div>
      )}
    </div>
  );
}
