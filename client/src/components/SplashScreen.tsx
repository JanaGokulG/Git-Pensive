import React, { useEffect, useState } from 'react';
import { PensiveLogo } from './Icons';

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
      style={{ backgroundColor: '#0E0D0C', color: '#F2EFE9' }}
    >
      <div className="flex flex-col items-center gap-5">
        <div className="relative flex h-20 w-20 items-center justify-center">
          <div
            className="animate-slow-orbit absolute inset-0 rounded-full border border-dashed"
            style={{ borderColor: 'rgba(200, 162, 90, 0.32)' }}
          />
          <PensiveLogo className="h-12 w-12 text-[#F2EFE9]" />
        </div>

        <div className="text-center space-y-1">
          <h1 className="font-serif-display text-3xl tracking-tight">
            Git <span style={{ color: '#C8A25A' }}>Pensive</span>
          </h1>
          <p className="text-xs tracking-wide" style={{ color: '#8A8277' }}>
            {tagline}
          </p>
        </div>

        <div className="mt-1 h-[1.5px] w-44 overflow-hidden bg-[#292521]">
          <div className="animate-hairline-grow h-full w-full bg-[#C8A25A]" />
        </div>
      </div>
    </div>
  );
}
