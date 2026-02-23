'use client';

import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const CATEGORY_COLORS: Record<string, string> = {
  'Plagiarism': '#ef4444',
  'Fabrication': '#dc2626',
  'Duplication': '#f97316',
  'Data Issues': '#f59e0b',
  'Image Issues': '#eab308',
  'Authorship/Ethics': '#8b5cf6',
  'Peer Review': '#6366f1',
  'Misconduct': '#e11d48',
  'Publishing/Editorial': '#06b6d4',
  'Legal': '#64748b',
  'Corrections': '#10b981',
  'Other': '#94a3b8',
};

interface ReasonBarChartProps {
  data: { name: string; category?: string; count: number }[];
  title?: string;
  height?: number;
}

export default function ReasonBarChart({ data, title = 'Retraction Reasons', height = 300 }: ReasonBarChartProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={data.slice(0, 15)} margin={{ left: 10, right: 20, top: 5, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 10, fill: '#64748b' }}
            tickLine={false}
            angle={-45}
            textAnchor="end"
            height={80}
            interval={0}
          />
          <YAxis tick={{ fontSize: 12, fill: '#64748b' }} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '0.5rem',
              fontSize: '0.75rem',
            }}
            formatter={(value: any) => [Number(value).toLocaleString(), 'Count']}
          />
          <Bar dataKey="count" radius={[4, 4, 0, 0]} barSize={24}>
            {data.slice(0, 15).map((entry, index) => (
              <Cell key={index} fill={CATEGORY_COLORS[entry.category || 'Other'] || '#2563eb'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
