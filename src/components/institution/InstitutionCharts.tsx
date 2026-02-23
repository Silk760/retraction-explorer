'use client';

import TimelineChart from '@/components/charts/TimelineChart';
import ReasonBarChart from '@/components/charts/ReasonBarChart';

interface InstitutionData {
  reasons: { name: string; category: string; count: number }[];
  timeline: { year: string; count: number }[];
  subjects: { subject: string; count: number }[];
  top_journals: { journal: string; count: number }[];
}

export default function InstitutionCharts({ institution }: { institution: InstitutionData }) {
  const timelineData = institution.timeline.map((t) => ({ period: t.year, count: t.count }));

  return (
    <div className="space-y-6 mb-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <TimelineChart data={timelineData} title="Retractions Over Time" />
        <ReasonBarChart data={institution.reasons} title="Retraction Reasons" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Subjects */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Top Subjects</h3>
          <div className="space-y-2">
            {institution.subjects.slice(0, 10).map((s) => (
              <div key={s.subject} className="flex items-center justify-between">
                <span className="text-sm text-slate-700 truncate flex-1 mr-2">
                  {s.subject.split(';').map(sub => sub.trim()).join(', ')}
                </span>
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
                  {s.count}
                </span>
              </div>
            ))}
            {institution.subjects.length === 0 && (
              <p className="text-sm text-slate-400">No subject data available</p>
            )}
          </div>
        </div>

        {/* Top Journals */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <h3 className="text-sm font-semibold text-slate-700 mb-4">Top Journals</h3>
          <div className="space-y-2">
            {institution.top_journals.slice(0, 10).map((j) => (
              <div key={j.journal} className="flex items-center justify-between">
                <span className="text-sm text-slate-700 truncate flex-1 mr-2">{j.journal}</span>
                <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
                  {j.count}
                </span>
              </div>
            ))}
            {institution.top_journals.length === 0 && (
              <p className="text-sm text-slate-400">No journal data available</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
