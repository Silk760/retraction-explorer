'use client';

import { useEffect, useState, useCallback } from 'react';

interface Reason {
  name: string;
  category: string;
}

interface Retraction {
  id: number;
  title: string;
  journal: string;
  retraction_date: string;
  doi: string;
  retraction_nature: string;
  author: string;
  subject: string;
  reasons: Reason[];
  departments: string[];
}

export default function UniversityRetractionTable({ universityId }: { universityId: number }) {
  const [retractions, setRetractions] = useState<Retraction[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [reasonFilter, setReasonFilter] = useState('');
  const [sortField, setSortField] = useState('date_desc');
  const [expanded, setExpanded] = useState<number | null>(null);
  const limit = 15;

  const fetchRetractions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      sort: sortField,
    });
    if (reasonFilter) params.set('reason', reasonFilter);

    try {
      const res = await fetch(`/api/universities/${universityId}/retractions?${params}`);
      const data = await res.json();
      setRetractions(data.retractions || []);
      setTotal(data.total || 0);
    } catch {
      setRetractions([]);
    } finally {
      setLoading(false);
    }
  }, [universityId, page, reasonFilter, sortField]);

  useEffect(() => { fetchRetractions(); }, [fetchRetractions]);

  const totalPages = Math.ceil(total / limit);

  function formatAuthors(authorStr: string): string[] {
    if (!authorStr) return [];
    return authorStr.split(';').map(a => a.trim()).filter(Boolean);
  }

  function extractDeptShort(fullName: string): string {
    // Extract just the department/faculty part (first meaningful segment)
    const parts = fullName.split(',').map(p => p.trim());
    if (parts.length >= 2) return parts[0];
    return fullName.length > 60 ? fullName.substring(0, 57) + '...' : fullName;
  }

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
              className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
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
              className="text-xs border border-slate-300 rounded-lg px-2 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <option value="date_desc">Newest First</option>
              <option value="date_asc">Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center">
          <div className="w-6 h-6 border-2 border-green-600 border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      ) : retractions.length === 0 ? (
        <div className="p-8 text-center text-sm text-slate-500">No retractions found</div>
      ) : (
        <>
          <div className="divide-y divide-slate-100">
            {retractions.map((ret, idx) => {
              const authors = formatAuthors(ret.author);
              const isExpanded = expanded === ret.id;
              return (
                <div
                  key={ret.id}
                  className="px-4 py-4 hover:bg-slate-50/50 transition-colors cursor-pointer"
                  onClick={() => setExpanded(isExpanded ? null : ret.id)}
                >
                  {/* Row number + title */}
                  <div className="flex items-start gap-3">
                    <span className="text-xs font-bold text-slate-400 mt-0.5 shrink-0 w-6 text-right">
                      {(page - 1) * limit + idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900 leading-snug">
                        {ret.title || 'Untitled'}
                      </p>

                      {/* Authors */}
                      <div className="mt-1.5">
                        <p className="text-xs text-slate-600">
                          {authors.slice(0, isExpanded ? authors.length : 3).join(', ')}
                          {!isExpanded && authors.length > 3 && (
                            <span className="text-slate-400"> +{authors.length - 3} more</span>
                          )}
                        </p>
                      </div>

                      {/* Department badges */}
                      {ret.departments && ret.departments.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {ret.departments.map((dept, i) => (
                            <span
                              key={i}
                              className="text-[10px] px-2 py-0.5 rounded-full bg-green-50 text-green-700 border border-green-200"
                              title={dept}
                            >
                              {extractDeptShort(dept)}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Meta row: journal, date, reasons */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-slate-500">
                        <span>{ret.journal}</span>
                        <span>{ret.retraction_date || 'N/A'}</span>
                        {ret.doi && (
                          <a
                            href={`https://doi.org/${ret.doi}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 hover:underline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            DOI
                          </a>
                        )}
                      </div>

                      {/* Reason badges */}
                      <div className="flex flex-wrap gap-1 mt-1.5">
                        {ret.reasons.slice(0, isExpanded ? ret.reasons.length : 3).map((r, i) => {
                          const label = (r.name || r.category || '').replace('+', '');
                          return (
                            <span
                              key={i}
                              className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-100"
                              title={label}
                            >
                              {label.length > 30 ? label.slice(0, 28) + '...' : label}
                            </span>
                          );
                        })}
                        {!isExpanded && ret.reasons.length > 3 && (
                          <span className="text-[10px] text-slate-400">+{ret.reasons.length - 3}</span>
                        )}
                      </div>

                      {/* Expanded view: full details */}
                      {isExpanded && (
                        <div className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                          {ret.subject && <p><span className="font-medium text-slate-600">Subject:</span> {ret.subject}</p>}
                          {ret.retraction_nature && <p><span className="font-medium text-slate-600">Nature:</span> {ret.retraction_nature}</p>}
                          {ret.departments && ret.departments.length > 0 && (
                            <div>
                              <span className="font-medium text-slate-600">Full affiliations:</span>
                              <ul className="mt-1 space-y-0.5">
                                {ret.departments.map((d, i) => (
                                  <li key={i} className="text-slate-500">{d}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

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
