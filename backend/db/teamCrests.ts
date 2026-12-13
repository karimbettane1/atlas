interface CrestPalette {
  primary: string;
  secondary: string;
  accent: string;
  pattern: 'stripes' | 'halves' | 'sash' | 'star' | 'chevron';
}

const OFFICIAL_LOGOS_BY_CODE: Record<string, string> = {
  PSG: '/team-logos/psg.svg',
  INT: '/team-logos/inter-milan.svg',
  OUB: '/team-logos/inter-milan.svg',
  NAP: '/team-logos/napoli.svg',
  ROM: '/team-logos/as-roma.svg',
  SAK: '/team-logos/as-roma.svg',
  MIL: '/team-logos/milan.svg',
  MCI: '/team-logos/man-city.svg',
  ATM: '/team-logos/atletico-madrid.svg',
  BEN: '/team-logos/benfica.svg',
  RMA: '/team-logos/real-madrid.svg',
  FCB: '/team-logos/barcelona.svg',
  BVB: '/team-logos/dortmund.svg',
  JUV: '/team-logos/juventus.svg',
  JEV: '/team-logos/juventus.svg',
  BAY: '/team-logos/bayern.svg',
  MUN: '/team-logos/man-united.svg',
  ARS: '/team-logos/arsenal.svg',
  B04: '/team-logos/bayer-leverkusen.svg',
};

const OFFICIAL_LOGOS_BY_NAME: Record<string, string> = {
  psg: '/team-logos/psg.svg',
  'paris saint-germain': '/team-logos/psg.svg',
  'inter milan': '/team-logos/inter-milan.svg',
  inter: '/team-logos/inter-milan.svg',
  oublhaj: '/team-logos/inter-milan.svg',
  napoli: '/team-logos/napoli.svg',
  'ssc napoli': '/team-logos/napoli.svg',
  'as roma': '/team-logos/as-roma.svg',
  roma: '/team-logos/as-roma.svg',
  'saka med': '/team-logos/as-roma.svg',
  'ac milan': '/team-logos/milan.svg',
  milan: '/team-logos/milan.svg',
  'manchester city': '/team-logos/man-city.svg',
  'atletico madrid': '/team-logos/atletico-madrid.svg',
  'atlético madrid': '/team-logos/atletico-madrid.svg',
  benfica: '/team-logos/benfica.svg',
  'sl benfica': '/team-logos/benfica.svg',
  'real madrid': '/team-logos/real-madrid.svg',
  'fc barcelona': '/team-logos/barcelona.svg',
  barcelona: '/team-logos/barcelona.svg',
  'borussia dortmund': '/team-logos/dortmund.svg',
  juventus: '/team-logos/juventus.svg',
  jevantece: '/team-logos/juventus.svg',
  'bayern munich': '/team-logos/bayern.svg',
  'fc bayern munich': '/team-logos/bayern.svg',
  bayer: '/team-logos/bayern.svg',
  'manchester united': '/team-logos/man-united.svg',
  arsenal: '/team-logos/arsenal.svg',
  'bayer leverkusen': '/team-logos/bayer-leverkusen.svg',
  'bayer 04 leverkusen': '/team-logos/bayer-leverkusen.svg',
};

const CLUB_PALETTES: Record<string, CrestPalette> = {
  PSG: { primary: '#004170', secondary: '#DA291C', accent: '#FFFFFF', pattern: 'stripes' },
  INT: { primary: '#0068A8', secondary: '#111827', accent: '#D4AF37', pattern: 'stripes' },
  NAP: { primary: '#0082CA', secondary: '#0A2E5C', accent: '#FFFFFF', pattern: 'chevron' },
  ROM: { primary: '#8E1F2F', secondary: '#F0BC42', accent: '#FFFFFF', pattern: 'halves' },
  MIL: { primary: '#A50021', secondary: '#111827', accent: '#FFFFFF', pattern: 'stripes' },
  MCI: { primary: '#6CABDD', secondary: '#1C2C5B', accent: '#D4AF37', pattern: 'sash' },
  ATM: { primary: '#CB3524', secondary: '#FFFFFF', accent: '#272E61', pattern: 'stripes' },
  BEN: { primary: '#D71920', secondary: '#8E1116', accent: '#D4AF37', pattern: 'chevron' },
  RMA: { primary: '#F8FAFC', secondary: '#0F172A', accent: '#D4AF37', pattern: 'sash' },
  FCB: { primary: '#004D98', secondary: '#A50044', accent: '#EDBB00', pattern: 'halves' },
  BVB: { primary: '#FDE100', secondary: '#111827', accent: '#FFFFFF', pattern: 'halves' },
  JUV: { primary: '#111827', secondary: '#F8FAFC', accent: '#D4AF37', pattern: 'stripes' },
  BAY: { primary: '#DC052D', secondary: '#0066B2', accent: '#FFFFFF', pattern: 'star' },
  MUN: { primary: '#DA291C', secondary: '#111827', accent: '#FBE122', pattern: 'chevron' },
  ARS: { primary: '#EF0107', secondary: '#9C824A', accent: '#FFFFFF', pattern: 'sash' },
  B04: { primary: '#E32221', secondary: '#111827', accent: '#D4AF37', pattern: 'sash' },
};

export function getOfficialTeamLogo(shortName: string, name: string): string | null {
  const normalizedName = name.trim().toLowerCase();
  if (OFFICIAL_LOGOS_BY_NAME[normalizedName]) {
    return OFFICIAL_LOGOS_BY_NAME[normalizedName];
  }
  const code = shortName.trim().toUpperCase().slice(0, 3);
  if (OFFICIAL_LOGOS_BY_CODE[code]) {
    return OFFICIAL_LOGOS_BY_CODE[code];
  }
  return null;
}

export function createTeamCrestDataUri(shortName: string, name: string): string {
  const officialLogo = getOfficialTeamLogo(shortName, name);
  if (officialLogo) {
    return officialLogo;
  }

  const code = shortName.toUpperCase().slice(0, 3);
  const palette = CLUB_PALETTES[code] ?? {
    primary: '#102A43',
    secondary: '#D4AF37',
    accent: '#FFFFFF',
    pattern: 'star',
  };

  let patternMarkup = '';
  if (palette.pattern === 'stripes') {
    patternMarkup = `
      <rect x="26" y="14" width="14" height="92" fill="${palette.secondary}" opacity="0.88"/>
      <rect x="60" y="14" width="14" height="92" fill="${palette.secondary}" opacity="0.88"/>
    `;
  } else if (palette.pattern === 'halves') {
    patternMarkup = `<rect x="50" y="10" width="45" height="100" fill="${palette.secondary}" opacity="0.92"/>`;
  } else if (palette.pattern === 'sash') {
    patternMarkup = `<polygon points="10,85 82,12 96,24 24,98" fill="${palette.secondary}" opacity="0.9"/>`;
  } else if (palette.pattern === 'chevron') {
    patternMarkup = `<polygon points="10,44 50,68 90,44 90,62 50,86 10,62" fill="${palette.secondary}" opacity="0.9"/>`;
  } else {
    patternMarkup = `
      <polygon points="50,18 60,40 84,42 66,58 72,82 50,69 28,82 34,58 16,42 40,40" fill="${palette.secondary}" opacity="0.28"/>
    `;
  }

  const safeName = name.replace(/[<>&"']/g, '');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 112" aria-label="${safeName}">
    <defs>
      <clipPath id="shield-${code}">
        <path d="M50 6 L90 20 L86 64 C84 86 66 100 50 106 C34 100 16 86 14 64 L10 20 Z"/>
      </clipPath>
    </defs>
    <path d="M50 6 L90 20 L86 64 C84 86 66 100 50 106 C34 100 16 86 14 64 L10 20 Z" fill="${palette.primary}"/>
    <g clip-path="url(#shield-${code})">
      ${patternMarkup}
      <rect x="8" y="42" width="84" height="28" fill="#0B1727" fill-opacity="0.72"/>
    </g>
    <path d="M50 6 L90 20 L86 64 C84 86 66 100 50 106 C34 100 16 86 14 64 L10 20 Z" fill="none" stroke="${palette.accent}" stroke-width="3.5"/>
    <path d="M50 12 L84 24 L80 62 C78 81 63 93 50 99 C37 93 22 81 20 62 L16 24 Z" fill="none" stroke="#D4AF37" stroke-width="1.4" stroke-opacity="0.75"/>
    <text x="50" y="62" text-anchor="middle" font-family="Outfit, Arial, sans-serif" font-weight="800" font-size="19" letter-spacing="1" fill="#FFFFFF">${code}</text>
    <circle cx="50" cy="24" r="3.5" fill="#D4AF37"/>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
