'use client';

import { useEffect, useState, useCallback } from 'react';

interface Retraction {
  id: number;
  title: string;
  journal: string;
  retraction_date: string;
  doi: string;
  retraction_nature: string;
  author: string;
  subject: string;
  reasons: string[];
}

interface RetractionTableProps {
  institutionId: number;
}


export default function RetractionTable({ institutionId }: RetractionTableProps) {
  const [retractions, setRetractions] = useState<Retraction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reasonFilter, setReasonFilter] = useState('');
  const [sortField, setSortField] = useState('retraction_date');
  const limit = 15;

  const fetchRetractions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      institution_id: String(institutionId),
      page: String(page),
      limit: String(limit),
      sort: sortField,
    });
    if (reasonFilter) params.set('reason', reasonFilter);

    try {
      const res = await fetch(`/api/retractions?${params}`);
      const data = await res.json();
      setRetractions(data.retractions || []);
      setTotal(data.total || 0);
    } catch {
      setRetractions([]);
    } finally {
      setLoading(false);
    }
  }, [institutionId, page, reasonFilter, sortField]);

  useEffect(() => { fetchRetractions(); }, [fetchRetractions]);

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <div className="p-5 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-700">
            Retractions ({total.toLocaleString()})
          </h3>
          <div className="flex gap-2">
            <select
              value={reasonFilter}
              onChange={(e) => { setReasonFilter(e.target.value); setPage(1); }}
              className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Reasons</option>
              {['Plagiarism', 'Fabrication', 'Duplication', 'Data Issues', 'Image Issues',
                'Authorship/Ethics', 'Peer Review', 'Misconduct', 'Publishing/Editorial',
                'Legal', 'Corrections', 'Other'].map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <select
              value={sortField}
              onChange={(e) => setSortField(e.target.value)}
              className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="retraction_date">Newest First</option>
              <option value="title">Title A-Z</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : retractions.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">No retractions found</div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Title</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600 hidden md:table-cell">Journal</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">Date</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600 hidden lg:table-cell">Reasons</th>
                  <th className="text-left px-4 py-3 font-medium text-slate-600">DOI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {retractions.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 max-w-xs">
                      <p className="truncate text-slate-900 font-medium" title={ret.title}>
                        {ret.title || 'Untitled'}
                      </p>
                      <p className="text-xs text-slate-400 truncate md:hidden">{ret.journal}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 hidden md:table-cell max-w-[200px] truncate">
                      {ret.journal}
                    </td>
                    <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                      {ret.retraction_date || 'N/A'}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="flex flex-wrap gap-1">
                        {ret.reasons.slice(0, 3).map((r, i) => {
                          const clean = r.replace('+', '');
                          return (
                            <span
                              key={i}
                              className="text-[10px] px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-600"
                              title={clean}
                            >
                              {clean.length > 20 ? clean.slice(0, 20) + '...' : clean}
                            </span>
                          );
                        })}
                        {ret.reasons.length > 3 && (
                          <span className="text-[10px] text-slate-400">+{ret.reasons.length - 3}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      {ret.doi ? (
                        <a
                          href={`https://doi.org/${ret.doi}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-xs"
                        >
                          Link
                        </a>
                      ) : (
                        <span className="text-slate-300 text-xs">--</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200">
              <p className="text-xs text-slate-500">
                Page {page} of {totalPages} ({total.toLocaleString()} total)
              </p>
              <div className="flex gap-1">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg disabled:opacity-50 hover:bg-slate-50 transition-colors"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg disabled:opacity-50 hover:bg-slate-50 transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
