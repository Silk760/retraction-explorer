'use client';

import { useState, useEffect } from 'react';

interface MapFiltersProps {
  onFiltersChange: (filters: { reason?: string; country?: string; minCount: number }) => void;
}

export default function MapFilters({ onFiltersChange }: MapFiltersProps) {
  const [reason, setReason] = useState('');
  const [minCount, setMinCount] = useState(1);
  const [reasons, setReasons] = useState<{ name: string; count: number }[]>([]);

  useEffect(() => {
    fetch('/api/stats/reasons?group_by=category')
      .then((r) => r.json())
      .then((data) => setReasons(data.reasons || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    onFiltersChange({
      reason: reason || undefined,
      country: 'SA',
      minCount,
    });
  }, [reason, minCount, onFiltersChange]);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-700 mb-3">Filters</h3>
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center gap-2 text-sm text-slate-600 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
          <img src="https://flagcdn.com/16x12/sa.png" alt="SA" width={16} height={12} className="rounded-sm" />
          Saudi Arabia
        </div>

        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="text-sm border border-slate-300 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
        >
          <option value="">All Reason Categories</option>
          {reasons.map((r) => (
            <option key={r.name} value={r.name}>{r.name} ({r.count.toLocaleString()})</option>
          ))}
        </select>

        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-600">Min retractions:</label>
          <input
            type="number"
            min={1}
            max={1000}
            value={minCount}
            onChange={(e) => setMinCount(Math.max(1, parseInt(e.target.value) || 1))}
            className="w-20 text-sm border border-slate-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-green-500"
          />
        </div>

        {(reason || minCount > 1) && (
          <button
            onClick={() => { setReason(''); setMinCount(1); }}
            className="text-sm text-green-700 hover:text-green-900 font-medium"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  );
}
