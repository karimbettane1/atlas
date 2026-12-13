import React from 'react';
import { Match, TeamStanding, Tournament } from '../types';
import { formatMatchDate, formatMatchTime } from '../utils/formatters';
import { useApp } from '../context/AppContext';

export type PosterType = 'results' | 'standings' | 'upcoming' | 'champion';
export type PosterFormat = 'landscape' | 'square' | 'story';

export const POSTER_DIMENSIONS: Record<PosterFormat, { width: number; height: number }> = {
  landscape: { width: 1920, height: 1080 },
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

interface PosterCanvasProps {
  type: PosterType;
  format: PosterFormat;
  tournament: Tournament;
  matchdayNumber: number;
  matches: Match[];
  standings: TeamStanding[];
}

const STADIUM_BG = '/src/assets/images/poster_stadium_backdrop_1797168176084.jpg';
const TROPHY_IMG = '/src/assets/images/trophy_atlas_gold_1797168174633.jpg';

export const PosterCanvas: React.FC<PosterCanvasProps> = ({
  type,
  format,
  tournament,
  matchdayNumber,
  matches,
  standings,
}) => {
  const { t, language } = useApp();
  const { width, height } = POSTER_DIMENSIONS[format];
  const isStory = format === 'story';
  const isLandscape = format === 'landscape';

  const dayMatches = matches.filter((m) => m.matchday_number === matchdayNumber).slice(0, 8);
  const sampleDate = dayMatches[0]?.match_datetime;
  const champion = standings[0];

  const titleText =
    type === 'results'
      ? t.posters.matchResultsTitle
      : type === 'standings'
      ? t.posters.standingsTitle
      : type === 'upcoming'
      ? t.posters.upcomingTitle
      : t.posters.championTitle;

  return (
    <div
      style={{
        width: `${width}px`,
        height: `${height}px`,
        backgroundColor: '#0B1727',
        color: '#FFFFFF',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: isLandscape ? '48px 64px' : isStory ? '68px 52px' : '44px 48px',
        fontFamily: language === 'ar' ? 'Cairo, Outfit, sans-serif' : 'Outfit, Plus Jakarta Sans, sans-serif',
      }}
    >
      {/* Stadium Background Image + Deep Navy Scrim */}
      <img
        src={STADIUM_BG}
        alt=""
        referrerPolicy="no-referrer"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          opacity: 0.34,
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(160deg, rgba(11,23,39,0.92) 0%, rgba(16,42,67,0.78) 50%, rgba(11,23,39,0.96) 100%)',
        }}
      />

      {/* Moroccan Zellige Geometric Outer Frame */}
      <div
        style={{
          position: 'absolute',
          inset: '20px',
          border: '3px solid rgba(212, 175, 55, 0.55)',
          borderRadius: '18px',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: '30px',
          border: '1px solid rgba(212, 175, 55, 0.28)',
          borderRadius: '12px',
          pointerEvents: 'none',
        }}
      />

      {/* Header */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottom: '2px solid rgba(212,175,55,0.35)',
          paddingBottom: isLandscape ? '22px' : '18px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <img
            src={tournament.logo || '/icon.svg'}
            alt={tournament.name}
            referrerPolicy="no-referrer"
            style={{ width: isLandscape ? '72px' : '60px', height: isLandscape ? '72px' : '60px', objectFit: 'contain' }}
          />
          <div>
            <div style={{ fontSize: isLandscape ? '22px' : '18px', fontWeight: 700, color: '#D4AF37', letterSpacing: '0.08em' }}>
              {tournament.name} · {tournament.season}
            </div>
            <div style={{ fontSize: isLandscape ? '44px' : isStory ? '40px' : '34px', fontWeight: 800, lineHeight: 1.1, marginTop: '4px' }}>
              {titleText}
            </div>
          </div>
        </div>

        {(type === 'results' || type === 'upcoming') && (
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: isLandscape ? '30px' : '24px', fontWeight: 800, color: '#D4AF37' }}>
              {t.common.matchday} {matchdayNumber}
            </div>
            <div style={{ fontSize: '18px', color: '#CBD5E1', marginTop: '4px' }}>
              {formatMatchDate(sampleDate, language)}
            </div>
          </div>
        )}
      </div>

      {/* Main Content */}
      <div style={{ position: 'relative', zIndex: 2, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '24px 0' }}>
        {(type === 'results' || type === 'upcoming') && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isLandscape ? '1fr 1fr' : '1fr',
              gap: isLandscape ? '18px 28px' : isStory ? '22px' : '12px',
            }}
          >
            {dayMatches.map((m) => (
              <div
                key={m.id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  alignItems: 'center',
                  gap: '16px',
                  backgroundColor: 'rgba(16, 42, 67, 0.85)',
                  border: '1px solid rgba(212, 175, 55, 0.3)',
                  borderRadius: '14px',
                  padding: isStory ? '20px 22px' : isLandscape ? '16px 22px' : '11px 18px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '14px', minWidth: 0 }}>
                  <span style={{ fontSize: isLandscape ? '24px' : isStory ? '26px' : '20px', fontWeight: 700, textAlign: 'right', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.home_team_name}
                  </span>
                  <img src={m.home_logo} alt={m.home_team_name} referrerPolicy="no-referrer" style={{ width: isLandscape ? '48px' : '40px', height: isLandscape ? '48px' : '40px', objectFit: 'contain' }} />
                </div>

                <div
                  style={{
                    minWidth: isLandscape ? '118px' : '100px',
                    textAlign: 'center',
                    padding: '8px 14px',
                    borderRadius: '10px',
                    backgroundColor: '#0B1727',
                    border: '1px solid rgba(212, 175, 55, 0.5)',
                    fontFamily: 'JetBrains Mono, monospace',
                    fontSize: isLandscape ? '28px' : '24px',
                    fontWeight: 700,
                    color: '#D4AF37',
                  }}
                >
                  {type === 'results' && m.home_score !== null && m.away_score !== null
                    ? `${m.home_score} - ${m.away_score}`
                    : formatMatchTime(m.match_datetime, language)}
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', gap: '14px', minWidth: 0 }}>
                  <img src={m.away_logo} alt={m.away_team_name} referrerPolicy="no-referrer" style={{ width: isLandscape ? '48px' : '40px', height: isLandscape ? '48px' : '40px', objectFit: 'contain' }} />
                  <span style={{ fontSize: isLandscape ? '24px' : isStory ? '26px' : '20px', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {m.away_team_name}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {type === 'standings' && (
          <div
            style={{
              backgroundColor: 'rgba(16, 42, 67, 0.88)',
              border: '1px solid rgba(212, 175, 55, 0.35)',
              borderRadius: '16px',
              padding: isLandscape ? '18px 28px' : '16px 20px',
              display: 'grid',
              gridTemplateColumns: isLandscape ? '1fr 1fr' : '1fr',
              gap: isLandscape ? '8px 36px' : isStory ? '12px' : '6px',
            }}
          >
            {standings.slice(0, 16).map((row) => (
              <div
                key={row.team_id}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '42px 1fr 48px 48px 48px 48px 64px 66px',
                  alignItems: 'center',
                  padding: isStory ? '14px 12px' : isLandscape ? '10px 10px' : '6px 8px',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                  backgroundColor: row.position === 1 ? 'rgba(212,175,55,0.14)' : 'transparent',
                  borderRadius: row.position === 1 ? '8px' : '0',
                  fontSize: isLandscape ? '20px' : isStory ? '22px' : '17px',
                }}
              >
                <span style={{ fontWeight: 800, color: row.position === 1 ? '#D4AF37' : '#94A3B8', fontFamily: 'JetBrains Mono, monospace' }}>
                  {row.position}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                  <img src={row.logo} alt={row.name} referrerPolicy="no-referrer" style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
                  <span style={{ fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.name}</span>
                </div>
                <span style={{ textAlign: 'center', color: '#CBD5E1', fontFamily: 'JetBrains Mono, monospace' }}>{row.played}</span>
                <span style={{ textAlign: 'center', color: '#22C55E', fontFamily: 'JetBrains Mono, monospace' }}>{row.wins}</span>
                <span style={{ textAlign: 'center', color: '#94A3B8', fontFamily: 'JetBrains Mono, monospace' }}>{row.draws}</span>
                <span style={{ textAlign: 'center', color: '#EF4444', fontFamily: 'JetBrains Mono, monospace' }}>{row.losses}</span>
                <span style={{ textAlign: 'center', color: '#E2E8F0', fontFamily: 'JetBrains Mono, monospace' }}>
                  {row.goal_difference > 0 ? `+${row.goal_difference}` : row.goal_difference}
                </span>
                <span style={{ textAlign: 'right', fontWeight: 800, color: '#D4AF37', fontFamily: 'JetBrains Mono, monospace' }}>
                  {row.points}
                </span>
              </div>
            ))}
          </div>
        )}

        {type === 'champion' && champion && (
          <div
            style={{
              display: 'flex',
              flexDirection: isLandscape ? 'row' : 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: isLandscape ? '72px' : '38px',
              textAlign: isLandscape ? 'left' : 'center',
              position: 'relative',
            }}
          >
            {/* Subtle Gold Confetti Geometric Accents */}
            <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.45 }}>
              <circle cx="12%" cy="18%" r="6" fill="#D4AF37" />
              <rect x="82%" y="15%" width="14" height="8" rx="2" transform="rotate(28 82 15)" fill="#22C55E" />
              <circle cx="88%" cy="76%" r="7" fill="#D4AF37" />
              <rect x="15%" y="78%" width="14" height="8" rx="2" transform="rotate(-24 15 78)" fill="#D4AF37" />
              <circle cx="48%" cy="10%" r="5" fill="#FFFFFF" />
            </svg>

            <img
              src={TROPHY_IMG}
              alt="Atlas League Trophy"
              referrerPolicy="no-referrer"
              style={{
                width: isLandscape ? '360px' : isStory ? '420px' : '300px',
                height: isLandscape ? '360px' : isStory ? '420px' : '300px',
                objectFit: 'cover',
                borderRadius: '24px',
                border: '3px solid rgba(212, 175, 55, 0.7)',
              }}
            />

            <div style={{ display: 'flex', flexDirection: 'column', alignItems: isLandscape ? 'flex-start' : 'center', gap: '18px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                <img
                  src={champion.logo}
                  alt={champion.name}
                  referrerPolicy="no-referrer"
                  style={{ width: '96px', height: '96px', objectFit: 'contain' }}
                />
                <div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#D4AF37', letterSpacing: '0.1em' }}>
                    {tournament.season}
                  </div>
                  <div style={{ fontSize: isLandscape ? '56px' : '46px', fontWeight: 800, lineHeight: 1.08 }}>
                    {champion.name}
                  </div>
                  <div style={{ fontSize: '24px', color: '#CBD5E1', marginTop: '4px' }}>
                    {champion.gamer_name}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '28px', marginTop: '14px' }}>
                <div style={{ backgroundColor: 'rgba(16,42,67,0.9)', border: '1px solid rgba(212,175,55,0.45)', borderRadius: '14px', padding: '18px 28px', textAlign: 'center' }}>
                  <div style={{ fontSize: '42px', fontWeight: 800, color: '#D4AF37', fontFamily: 'JetBrains Mono, monospace' }}>{champion.points}</div>
                  <div style={{ fontSize: '16px', color: '#CBD5E1' }}>{t.common.points}</div>
                </div>
                <div style={{ backgroundColor: 'rgba(16,42,67,0.9)', border: '1px solid rgba(212,175,55,0.45)', borderRadius: '14px', padding: '18px 28px', textAlign: 'center' }}>
                  <div style={{ fontSize: '42px', fontWeight: 800, color: '#22C55E', fontFamily: 'JetBrains Mono, monospace' }}>{champion.wins}</div>
                  <div style={{ fontSize: '16px', color: '#CBD5E1' }}>{t.teams.wins}</div>
                </div>
                <div style={{ backgroundColor: 'rgba(16,42,67,0.9)', border: '1px solid rgba(212,175,55,0.45)', borderRadius: '14px', padding: '18px 28px', textAlign: 'center' }}>
                  <div style={{ fontSize: '42px', fontWeight: 800, color: '#FFFFFF', fontFamily: 'JetBrains Mono, monospace' }}>{champion.goals_for}</div>
                  <div style={{ fontSize: '16px', color: '#CBD5E1' }}>{t.teams.goalsFor}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid rgba(212,175,55,0.3)',
          paddingTop: '16px',
          fontSize: '18px',
          color: '#CBD5E1',
        }}
      >
        <span>{tournament.name} · Official Championship Graphics</span>
        <span style={{ color: '#D4AF37', fontWeight: 700 }}>#AtlasLeague</span>
      </div>
    </div>
  );
};
