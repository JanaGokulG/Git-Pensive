import React from 'react';
import { AnimatePresence, motion } from 'motion/react';

/**
 * Stepping Marauder's Map footprints — iconic alternating left/right footsteps
 * that step into view and softly fade like magical ink on parchment.
 */
export function MarauderFootprints({
  steps = 6,
  className = '',
}: {
  steps?: number;
  className?: string;
}) {
  return (
    <div
      className={`pointer-events-none flex items-center justify-center gap-3 ${className}`}
      aria-hidden="true"
    >
      {Array.from({ length: steps }).map((_, idx) => {
        const isLeft = idx % 2 === 0;
        return (
          <motion.svg
            key={idx}
            viewBox="0 0 20 32"
            className="h-5 w-3.5"
            style={{
              color: '#E5C07B',
              transform: `translateY(${isLeft ? '-5px' : '5px'}) rotate(${isLeft ? '72deg' : '102deg'})`,
            }}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 0.85, 0.85, 0], scale: [0.8, 1, 1, 0.9] }}
            transition={{
              duration: 2.6,
              delay: idx * 0.28,
              repeat: Infinity,
              repeatDelay: 0.6,
              ease: 'easeInOut',
            }}
          >
            {/* Sole */}
            <ellipse cx="10" cy="11" rx="4.5" ry="7.5" fill="currentColor" />
            {/* Heel */}
            <circle cx="10" cy="24.5" r="3.4" fill="currentColor" />
          </motion.svg>
        );
      })}
    </div>
  );
}

/**
 * Golden Lumos wand-spark burst emitted at (x, y) when clicking a commit node.
 */
export interface SparkBurst {
  id: number;
  x: number;
  y: number;
}

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

export function LumosSparkOverlay({ bursts }: { bursts: SparkBurst[] }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden" aria-hidden="true">
      <AnimatePresence>
        {bursts.map((burst) => (
          <div
            key={burst.id}
            className="absolute"
            style={{ left: burst.x, top: burst.y }}
          >
            {/* Central golden flash ring */}
            <motion.span
              className="absolute -left-5 -top-5 h-10 w-10 rounded-full border-2"
              style={{ borderColor: '#E5C07B' }}
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{ scale: 1.9, opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            />
            {/* 8 radiating wand sparks */}
            {SPARK_ANGLES.map((deg, idx) => {
              const rad = (deg * Math.PI) / 180;
              const dist = idx % 2 === 0 ? 34 : 24;
              const tx = Math.cos(rad) * dist;
              const ty = Math.sin(rad) * dist;
              return (
                <motion.span
                  key={deg}
                  className="absolute -left-1 -top-1 rounded-full"
                  style={{
                    width: idx % 2 === 0 ? 4 : 3,
                    height: idx % 2 === 0 ? 4 : 3,
                    backgroundColor: idx % 2 === 0 ? '#E5C07B' : '#64C5EB',
                    boxShadow: '0 0 8px rgba(229, 192, 123, 0.9)',
                  }}
                  initial={{ x: 0, y: 0, scale: 1, opacity: 1 }}
                  animate={{ x: tx, y: ty, scale: 0.1, opacity: 0 }}
                  transition={{ duration: 0.52, ease: [0.16, 1, 0.3, 1] }}
                />
              );
            })}
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/**
 * Swirling Pensieve silver-gold liquid vortex icon for the Pensieve Memory drawer.
 */
export function PensieveVortex({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <motion.svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      animate={{ rotate: 360 }}
      transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="13" stroke="#E5C07B" strokeWidth="1.4" strokeOpacity="0.35" strokeDasharray="5 4" />
      <path
        d="M16 5C22 5 26 9.5 26 15.5C26 21 21.5 25 16 25C11.5 25 8 21.8 8 17.5C8 14 10.8 11.5 14 11.5C16.8 11.5 19 13.5 19 16C19 18 17.5 19.5 15.8 19.5"
        stroke="#64C5EB"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="16" cy="16" r="2.2" fill="#E5C07B" />
    </motion.svg>
  );
}

/**
 * Lumos / Nox radial shimmer wave triggered when toggling Light Parchment <-> Dark Ink.
 */
export function LumosThemeWave({
  pulseKey,
  isLight,
}: {
  pulseKey: number;
  isLight: boolean;
}) {
  if (pulseKey === 0) return null;
  return (
    <AnimatePresence>
      <motion.div
        key={pulseKey}
        className="pointer-events-none fixed inset-0 z-50"
        style={{
          background: isLight
            ? 'radial-gradient(circle at 220px 28px, rgba(229, 192, 123, 0.42), rgba(244, 239, 228, 0.12) 50%, transparent 75%)'
            : 'radial-gradient(circle at 220px 28px, rgba(100, 197, 235, 0.28), rgba(8, 17, 25, 0.35) 50%, transparent 75%)',
        }}
        initial={{ opacity: 0.9, scale: 0.4 }}
        animate={{ opacity: 0, scale: 2.2 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      />
    </AnimatePresence>
  );
}

