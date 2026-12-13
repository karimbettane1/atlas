import React from 'react';

interface StatisticsCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  accent?: boolean;
}

export const StatisticsCard: React.FC<StatisticsCardProps> = ({ label, value, subtext, accent = false }) => {
  return (
    <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-5">
      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
      <div
        className={`mt-2 text-2xl sm:text-3xl font-display font-extrabold tabular-nums ${
          accent ? 'text-[#b58f1a] dark:text-[#D4AF37]' : 'text-slate-900 dark:text-white'
        }`}
      >
        {value}
      </div>
      {subtext && <div className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{subtext}</div>}
    </div>
  );
};
