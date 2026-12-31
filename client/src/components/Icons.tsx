import React from 'react';

export function PensiveLogo({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <circle
        cx="32"
        cy="32"
        r="26"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeOpacity="0.22"
      />
      <path
        d="M15 38C19.5 46 26.5 50 32 50C37.5 50 44.5 46 49 38"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <path
        d="M22 23C22 30.5 28 33 32 39"
        stroke="#7B9EC4"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M42 21C42 29.5 36 33 32 39"
        stroke="#A594C8"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M32 14V39"
        stroke="#C8A25A"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <circle cx="22" cy="21" r="3" fill="#7B9EC4" />
      <circle cx="32" cy="13.5" r="3" fill="#C8A25A" />
      <circle cx="42" cy="19" r="3" fill="#A594C8" />
      <circle cx="32" cy="39" r="3.6" fill="currentColor" />
    </svg>
  );
}

export function WandSparkIcon({ className = 'w-3.5 h-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M15 4V2" />
      <path d="M15 16v-2" />
      <path d="M8 9h2" />
      <path d="M20 9h2" />
      <path d="M17.8 11.8 19 13" />
      <path d="M15 9h.01" />
      <path d="M17.8 6.2 19 5" />
      <path d="m3 21 9-9" />
      <path d="M12.2 6.2 11 5" />
    </svg>
  );
}

export function FootstepsIcon({
  className = 'w-3.5 h-3.5',
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path d="M7 13.5c-1.5 0-2.5-1.3-2.5-3.2C4.5 8 5.8 6 7.5 6s2.5 1.7 2.5 3.8c0 2.1-1.3 3.7-3 3.7Z" />
      <circle cx="6.5" cy="16.5" r="1.2" />
      <path d="M16.5 18c-1.5 0-2.5-1.3-2.5-3.2 0-2.3 1.3-4.3 3-4.3s2.5 1.7 2.5 3.8c0 2.1-1.3 3.7-3 3.7Z" />
      <circle cx="16" cy="21" r="1.2" />
    </svg>
  );
}

export function CurseBoltIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M13 2 4 14h7l-2 8 11-12h-7l0-8Z" />
    </svg>
  );
}
