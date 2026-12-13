import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Match, Matchday, TeamStanding } from '../../types';
import { MatchdaySelector } from '../../components/MatchdaySelector';
import { ScoreBoard } from '../../components/ScoreBoard';
import { PosterGenerator } from '../../components/PosterGenerator';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export const ResultsPage: React.FC = () => {
  const { t, tournament } = useApp();
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [selectedMatchday, setSelectedMatchday] = useState<number>(1);
  const [results, setResults] = useState<Match[]>([]);
  const [standings, setStandings] = useState<TeamStanding[]>([]);
  const [showPosterStudio, setShowPosterStudio] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    Promise.all([
      api.get<Matchday[]>(`/tournaments/${tournament.id}/matchdays`),
      api.get<{ standings: TeamStanding[] }>(`/tournaments/${tournament.id}/standings`),
    ]).then(([mdRes, stdRes]) => {
      setMatchdays(mdRes.data);
      setStandings(stdRes.data.standings);
      const latestCompleted = [...mdRes.data].reverse().find((md) => (md.completed_matches ?? 0) > 0);
      if (latestCompleted) {
        setSelectedMatchday(latestCompleted.number);
      }
    });
  }, [tournament]);

  useEffect(() => {
    if (!tournament) return;
    let active = true;
    setLoading(true);
    api
      .get<Match[]>(`/tournaments/${tournament.id}/results?matchday=${selectedMatchday}`)
      .then((res) => {
        if (active) setResults(res.data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tournament, selectedMatchday]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-extrabold text-slate-900 dark:text-white">{t.results.title}</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{t.results.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setShowPosterStudio((prev) => !prev)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold hover:bg-[#e1be4c] transition-colors cursor-pointer self-start sm:self-auto"
        >
          <ImageIcon className="w-4 h-4" />
          <span>{t.results.downloadPoster}</span>
        </button>
      </div>

      <MatchdaySelector
        matchdays={matchdays}
        selected={selectedMatchday}
        onChange={(v) => {
          if (typeof v === 'number') setSelectedMatchday(v);
        }}
      />

      {showPosterStudio && tournament && (
        <PosterGenerator
          tournament={tournament}
          matches={results}
          matchdays={matchdays}
          standings={standings}
          defaultType="results"
          defaultMatchday={selectedMatchday}
          compactControls
        />
      )}

      {loading ? (
        <LoadingSpinner rows={4} />
      ) : results.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
          {t.results.noResults}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {results.map((m) => (
            <ScoreBoard key={m.id} match={m} />
          ))}
        </div>
      )}
    </div>
  );
};
