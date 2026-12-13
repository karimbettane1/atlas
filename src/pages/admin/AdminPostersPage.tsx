import React, { useEffect, useState } from 'react';
import { api } from '../../services/api';
import { useApp } from '../../context/AppContext';
import { Match, Matchday, TeamStanding } from '../../types';
import { PosterGenerator } from '../../components/PosterGenerator';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export const AdminPostersPage: React.FC = () => {
  const { t, tournament } = useApp();
  const [matches, setMatches] = useState<Match[]>([]);
  const [matchdays, setMatchdays] = useState<Matchday[]>([]);
  const [standings, setStandings] = useState<TeamStanding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!tournament) return;
    setLoading(true);
    Promise.all([
      api.get<Match[]>(`/tournaments/${tournament.id}/matches`),
      api.get<Matchday[]>(`/tournaments/${tournament.id}/matchdays`),
      api.get<{ standings: TeamStanding[] }>(`/tournaments/${tournament.id}/standings`),
    ])
      .then(([mRes, mdRes, sRes]) => {
        setMatches(mRes.data);
        setMatchdays(mdRes.data);
        setStandings(sRes.data.standings);
      })
      .finally(() => setLoading(false));
  }, [tournament]);

  if (!tournament || loading) {
    return <LoadingSpinner rows={6} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-extrabold text-slate-900 dark:text-white">{t.posters.title}</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{t.posters.subtitle}</p>
      </div>

      <PosterGenerator
        tournament={tournament}
        matches={matches}
        matchdays={matchdays}
        standings={standings}
        defaultType="results"
        defaultMatchday={1}
      />
    </div>
  );
};
