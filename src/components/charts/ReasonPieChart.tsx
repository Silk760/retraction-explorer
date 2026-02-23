'use client';

import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = [
  '#2563eb', '#f59e0b', '#ef4444', '#10b981', '#8b5cf6',
  '#ec4899', '#06b6d4', '#f97316', '#6366f1', '#14b8a6',
  '#e11d48', '#84cc16',
];

interface ReasonPieChartProps {
  data: { name: string; count: number }[];
  title?: string;
  height?: number;
}

export default function ReasonPieChart({ data, title = 'Top Retraction Reasons', height = 300 }: ReasonPieChartProps) {
  const top10 = data.slice(0, 10);

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">{title}</h3>
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={top10}
            cx="50%"
            cy="50%"
            innerRadius={60}
            outerRadius={100}
            paddingAngle={2}
            dataKey="count"
            nameKey="name"
            label={false}
          >
            {top10.map((_, index) => (
              <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #e2e8f0',
              borderRadius: '0.5rem',
              fontSize: '0.75rem',
            }}
            formatter={(value: any) => [Number(value).toLocaleString(), 'Count']}
          />
          <Legend
            layout="vertical"
            align="right"
            verticalAlign="middle"
            iconType="circle"
            iconSize={8}
            formatter={(value: string) => (
              <span className="text-xs text-slate-600">{value.length > 25 ? value.slice(0, 25) + '...' : value}</span>
            )}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
