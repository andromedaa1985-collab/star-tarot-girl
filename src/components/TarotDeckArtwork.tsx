import { useId } from 'react';
import { TAROT_CARDS, TAROT_CARD_BACK, resolveTarotArtwork } from '../lib/tarotDeck';

const DEGREE_ANGLES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330] as const;

/** Precision astrolabe geometry framing the actual mecha-v1 tarot deck. */
export default function TarotDeckArtwork({ className }: { className?: string }) {
  const id = `tarot-atmosphere-${useId().replace(/:/g, '')}`;
  const paint = (name: string) => `url(#${id}-${name})`;

  return (
    <svg aria-hidden="true" focusable="false" className={className} viewBox="0 0 500 300" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id={`${id}-edge`} x1="0" y1="0" x2="152" y2="228" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F5E4C2" stopOpacity=".86" />
          <stop offset=".48" stopColor="#9C8052" stopOpacity=".28" />
          <stop offset="1" stopColor="#DEC089" stopOpacity=".72" />
        </linearGradient>
        <linearGradient id={`${id}-reflection`} x1="0" y1="0" x2="152" y2="228" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFF7E6" stopOpacity=".14" />
          <stop offset=".52" stopColor="#FFF7E6" stopOpacity="0" />
        </linearGradient>
        <radialGradient id={`${id}-ground`}>
          <stop stopColor="#04060A" stopOpacity=".76" />
          <stop offset="1" stopColor="#04060A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-meridian`} x1="36" y1="146" x2="464" y2="146" gradientUnits="userSpaceOnUse">
          <stop stopColor="#D6B274" stopOpacity="0" />
          <stop offset=".22" stopColor="#D6B274" stopOpacity=".34" />
          <stop offset=".78" stopColor="#D6B274" stopOpacity=".34" />
          <stop offset="1" stopColor="#D6B274" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}-shadow`} x="-40%" y="-30%" width="180%" height="180%">
          <feDropShadow dx="3" dy="14" stdDeviation="10" floodColor="#020408" floodOpacity=".58" />
        </filter>
        <clipPath id={`${id}-back-clip`}><rect width="136" height="206" rx="12" /></clipPath>
        <clipPath id={`${id}-front-clip`}><rect width="150" height="226" rx="13" /></clipPath>
      </defs>

      {/* Astrolabe geometric rings, degree ticks & cardinal star nodes */}
      <g opacity=".92">
        <line x1="36" y1="146" x2="464" y2="146" stroke={paint('meridian')} strokeWidth="1" />
        <circle cx="250" cy="146" r="134" stroke="#D6B274" strokeOpacity=".16" strokeWidth="1" strokeDasharray="3 5" />
        <circle cx="250" cy="146" r="112" stroke="#D6B274" strokeOpacity=".24" strokeWidth="1" />
        {DEGREE_ANGLES.map((deg) => (
          <line
            key={deg}
            x1="250"
            y1="28"
            x2="250"
            y2={deg % 90 === 0 ? '38' : '33'}
            stroke="#D6B274"
            strokeOpacity={deg % 90 === 0 ? '.48' : '.24'}
            strokeWidth="1"
            transform={`rotate(${deg} 250 146)`}
          />
        ))}
        <path d="M58 140L59.4 144.6L64 146L59.4 147.4L58 152L56.6 147.4L52 146L56.6 144.6L58 140Z" fill="#D6B274" fillOpacity=".62" />
        <path d="M442 140L443.4 144.6L448 146L443.4 147.4L442 152L440.6 147.4L436 146L440.6 144.6L442 140Z" fill="#D6B274" fillOpacity=".62" />
        <path d="M250 4L251.5 9.5L257 11L251.5 12.5L250 18L248.5 12.5L243 11L248.5 9.5L250 4Z" fill="#D6B274" fillOpacity=".72" />
      </g>

      <ellipse cx="250" cy="270" rx="176" ry="25" fill={paint('ground')} />

      <g transform="translate(104 58) rotate(-19 68 103)" filter={paint('shadow')}>
        <image href={resolveTarotArtwork(TAROT_CARD_BACK, 640)} width="136" height="206" preserveAspectRatio="xMidYMid slice" clipPath={paint('back-clip')} />
        <rect x=".5" y=".5" width="135" height="205" rx="12" stroke={paint('edge')} />
      </g>

      <g transform="translate(260 52) rotate(16 68 103)" filter={paint('shadow')}>
        <image href={resolveTarotArtwork(TAROT_CARDS[8].image, 640)} width="136" height="206" preserveAspectRatio="xMidYMid slice" clipPath={paint('back-clip')} />
        <rect x=".5" y=".5" width="135" height="205" rx="12" stroke={paint('edge')} />
      </g>

      <g transform="translate(175 24) rotate(-4 75 113)" filter={paint('shadow')}>
        <image href={resolveTarotArtwork(TAROT_CARDS[17].image, 640)} width="150" height="226" preserveAspectRatio="xMidYMid slice" clipPath={paint('front-clip')} />
        <rect width="150" height="226" rx="13" fill={paint('reflection')} />
        <rect x=".5" y=".5" width="149" height="225" rx="13" stroke={paint('edge')} />
      </g>
    </svg>
  );
}
