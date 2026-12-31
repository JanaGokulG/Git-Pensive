import React, { useEffect, useState } from 'react';
import { PensiveLogo } from './Icons';
import { AmbientMotes } from './AmbientMotes';
import { MarauderFootprints } from './MagicEffects';

const TAGLINES = [
  'I solemnly swear to track every branch...',
  'Casting Revelio on your commit history...',
  'Aligning Time-Turners across environments...',
  'Unfolding the Marauder’s Map of your repository...',
];

interface SplashScreenProps {
  ready: boolean;
  onFinish: () => void;
}

export function SplashScreen({ ready, onFinish }: SplashScreenProps) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [tagline] = useState(() => TAGLINES[Math.floor(Math.random() * TAGLINES.length)]);

  useEffect(() => {
    const timer = setTimeout(() => setMinElapsed(true), 1150);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (ready && minElapsed && !exiting) {
      setExiting(true);
      const fadeTimer = setTimeout(onFinish, 420);
      return () => clearTimeout(fadeTimer);
    }
  }, [ready, minElapsed, exiting, onFinish]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center transition-all duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{ backgroundColor: '#081119', color: '#EEF4F8' }}
    >
      <AmbientMotes count={10} />
      <div className="relative z-10 flex flex-col items-center gap-5">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div
            className="animate-slow-orbit absolute inset-0 rounded-full border border-dashed"
            style={{ borderColor: 'rgba(229, 192, 123, 0.35)' }}
          />
          <PensiveLogo className="h-12 w-12 text-[#EEF4F8]" />
        </div>

        <div className="text-center space-y-1">
          <h1 className="font-serif-display text-3xl tracking-tight">
            Git <span style={{ color: '#E5C07B' }}>Pensive</span>
          </h1>
          <p className="text-xs tracking-wide" style={{ color: '#9BB2C5' }}>
            {tagline}
          </p>
        </div>

        <div className="mt-1 h-[1.5px] w-44 overflow-hidden bg-[#1E3448]">
          <div className="animate-hairline-grow h-full w-full bg-[#E5C07B]" />
        </div>

        <MarauderFootprints steps={6} className="mt-2 opacity-80" />
      </div>
    </div>
  );
}
