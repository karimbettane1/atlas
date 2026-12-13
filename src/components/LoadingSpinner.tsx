import React from 'react';

export const LoadingSpinner: React.FC<{ rows?: number }> = ({ rows = 4 }) => {
  return (
    <div className="space-y-3 animate-pulse" aria-label="Loading">
      <div className="h-7 w-48 rounded-lg bg-slate-200 dark:bg-[#102A43]" />
      {Array.from({ length: rows }).map((_, idx) => (
        <div key={idx} className="h-14 w-full rounded-xl bg-slate-200/80 dark:bg-[#102A43]/70 border border-slate-300/40 dark:border-slate-700/40" />
      ))}
    </div>
  );
};
