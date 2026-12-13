import React, { useRef, useState } from 'react';
import { toJpeg, toPng } from 'html-to-image';
import { Download, Share2 } from 'lucide-react';
import { Match, Matchday, TeamStanding, Tournament } from '../types';
import { POSTER_DIMENSIONS, PosterCanvas, PosterFormat, PosterType } from '../templates/PosterTemplates';
import { useApp } from '../context/AppContext';

interface PosterGeneratorProps {
  tournament: Tournament;
  matches: Match[];
  matchdays: Matchday[];
  standings: TeamStanding[];
  defaultType?: PosterType;
  defaultMatchday?: number;
  compactControls?: boolean;
}

export const PosterGenerator: React.FC<PosterGeneratorProps> = ({
  tournament,
  matches,
  matchdays,
  standings,
  defaultType = 'results',
  defaultMatchday = 1,
  compactControls = false,
}) => {
  const { t, showToast } = useApp();
  const [posterType, setPosterType] = useState<PosterType>(defaultType);
  const [format, setFormat] = useState<PosterFormat>('square');
  const [matchdayNumber, setMatchdayNumber] = useState<number>(defaultMatchday);
  const [exporting, setExporting] = useState(false);

  const exportRef = useRef<HTMLDivElement>(null);
  const dims = POSTER_DIMENSIONS[format];

  const previewScale = format === 'landscape' ? 0.34 : format === 'square' ? 0.44 : 0.32;

  const generateDataUrl = async (kind: 'png' | 'jpeg') => {
    if (!exportRef.current) return null;
    const opts = {
      width: dims.width,
      height: dims.height,
      pixelRatio: 1,
      cacheBust: true,
    };
    return kind === 'png' ? toPng(exportRef.current, opts) : toJpeg(exportRef.current, { ...opts, quality: 0.95 });
  };

  const handleDownload = async (kind: 'png' | 'jpeg') => {
    setExporting(true);
    try {
      const dataUrl = await generateDataUrl(kind);
      if (!dataUrl) return;
      const link = document.createElement('a');
      link.download = `atlas-league-${posterType}-md${matchdayNumber}-${format}.${kind}`;
      link.href = dataUrl;
      link.click();
      showToast(`Exported ${kind.toUpperCase()} poster`, 'success');
    } catch {
      showToast('Unable to render poster image.', 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const dataUrl = await generateDataUrl('png');
      if (!dataUrl) return;
      const res = await fetch(dataUrl);
      const blob = await res.blob();
      const file = new File([blob], `atlas-league-${posterType}.png`, { type: 'image/png' });

      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `${tournament.name} — ${posterType}`,
          files: [file],
        });
      } else {
        const link = document.createElement('a');
        link.download = `atlas-league-${posterType}-md${matchdayNumber}-${format}.png`;
        link.href = dataUrl;
        link.click();
        showToast('Web Share unavailable on this browser — downloaded PNG instead.', 'info');
      }
    } catch {
      // User cancelled share or fallback triggered
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white dark:bg-[#102A43] border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {!compactControls && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.posters.selectType}
              </label>
              <select
                value={posterType}
                onChange={(e) => setPosterType(e.target.value as PosterType)}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                <option value="results">{t.posters.matchResultsTitle}</option>
                <option value="standings">{t.posters.standingsTitle}</option>
                <option value="upcoming">{t.posters.upcomingTitle}</option>
                <option value="champion">{t.posters.championTitle}</option>
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              {t.posters.selectFormat}
            </label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as PosterFormat)}
              className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
            >
              <option value="landscape">{t.posters.formatLandscape}</option>
              <option value="square">{t.posters.formatSquare}</option>
              <option value="story">{t.posters.formatStory}</option>
            </select>
          </div>

          {(posterType === 'results' || posterType === 'upcoming') && (
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.posters.selectMatchday}
              </label>
              <select
                value={matchdayNumber}
                onChange={(e) => setMatchdayNumber(Number(e.target.value))}
                className="w-full rounded-lg bg-slate-50 dark:bg-[#0B1727] border border-slate-300 dark:border-slate-700 px-3 py-2 text-sm text-slate-900 dark:text-white"
              >
                {matchdays.map((md) => (
                  <option key={md.id} value={md.number}>
                    {t.common.matchday} {md.number}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleDownload('png')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#D4AF37] text-[#0B1727] text-xs font-bold hover:bg-[#e1be4c] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.common.downloadPng}</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={() => handleDownload('jpeg')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-200 dark:bg-[#0B1727] text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 text-xs font-semibold hover:border-[#D4AF37] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>{t.common.downloadJpeg}</span>
          </button>

          <button
            type="button"
            disabled={exporting}
            onClick={handleShare}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-500 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>{t.common.share}</span>
          </button>
        </div>
      </div>

      {/* Live Scaled Preview */}
      <div className="rounded-xl bg-slate-200/70 dark:bg-[#08121E] border border-slate-300 dark:border-slate-800 p-6 flex justify-center overflow-x-auto">
        <div
          style={{
            width: `${Math.round(dims.width * previewScale)}px`,
            height: `${Math.round(dims.height * previewScale)}px`,
            position: 'relative',
            overflow: 'hidden',
            borderRadius: '12px',
            boxShadow: '0 20px 50px rgba(0,0,0,0.45)',
          }}
        >
          <div
            style={{
              transform: `scale(${previewScale})`,
              transformOrigin: 'top left',
              width: `${dims.width}px`,
              height: `${dims.height}px`,
            }}
          >
            <PosterCanvas
              type={posterType}
              format={format}
              tournament={tournament}
              matchdayNumber={matchdayNumber}
              matches={matches}
              standings={standings}
            />
          </div>
        </div>
      </div>

      {/* Full-Resolution Hidden Export Target */}
      <div style={{ position: 'fixed', left: '-99999px', top: 0, pointerEvents: 'none' }} aria-hidden="true">
        <div ref={exportRef}>
          <PosterCanvas
            type={posterType}
            format={format}
            tournament={tournament}
            matchdayNumber={matchdayNumber}
            matches={matches}
            standings={standings}
          />
        </div>
      </div>
    </div>
  );
};
