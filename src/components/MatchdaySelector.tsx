import React from 'react';
import { Matchday } from '../types';
import { useApp } from '../context/AppContext';

interface MatchdaySelectorProps {
  matchdays: Matchday[];
  selected: number | 'all';
  onChange: (value: number | 'all') => void;
  includeAll?: boolean;
}

export const MatchdaySelector: React.FC<MatchdaySelectorProps> = ({
  matchdays,
  selected,
  onChange,
  includeAll = false,
}) => {
  const { t } = useApp();

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {includeAll && (
        <button
          type="button"
          onClick={() => onChange('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selected === 'all'
              ? 'bg-[#D4AF37] text-[#0B1727]'
              : 'bg-white dark:bg-[#102A43] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]/60'
          }`}
        >
          {t.matches.allMatchdays}
        </button>
      )}
      {matchdays.map((md) => (
        <button
          key={md.id}
          type="button"
          onClick={() => onChange(md.number)}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
            selected === md.number
              ? 'bg-[#D4AF37] text-[#0B1727]'
              : 'bg-white dark:bg-[#102A43] text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:border-[#D4AF37]/60'
          }`}
        >
          {t.common.matchday} {md.number}
        </button>
      ))}
    </div>
  );
};
