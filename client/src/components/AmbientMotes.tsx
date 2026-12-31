import React from 'react';
import { motion } from 'motion/react';

const MOTES = [
  { id: 1, x: '12%', y: '18%', size: 3, delay: 0, duration: 7.5 },
  { id: 2, x: '26%', y: '72%', size: 2.5, delay: 1.2, duration: 8.8 },
  { id: 3, x: '41%', y: '28%', size: 2, delay: 2.1, duration: 6.9 },
  { id: 4, x: '58%', y: '80%', size: 3.5, delay: 0.6, duration: 9.2 },
  { id: 5, x: '73%', y: '22%', size: 2.5, delay: 1.8, duration: 7.8 },
  { id: 6, x: '86%', y: '62%', size: 3, delay: 2.8, duration: 8.4 },
  { id: 7, x: '18%', y: '48%', size: 2, delay: 3.4, duration: 7.2 },
  { id: 8, x: '66%', y: '45%', size: 2.5, delay: 0.9, duration: 8.1 },
  { id: 9, x: '91%', y: '26%', size: 2, delay: 2.4, duration: 6.6 },
  { id: 10, x: '34%', y: '88%', size: 2.5, delay: 1.5, duration: 9.0 },
];

export function AmbientMotes({ count = 10 }: { count?: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {MOTES.slice(0, count).map((m) => (
        <motion.span
          key={m.id}
          className="absolute rounded-full"
          style={{
            left: m.x,
            top: m.y,
            width: m.size,
            height: m.size,
            backgroundColor: '#E5C07B',
            boxShadow: '0 0 10px rgba(229, 192, 123, 0.7)',
          }}
          initial={{ opacity: 0.08, y: 0, scale: 0.9 }}
          animate={{
            opacity: [0.1, 0.55, 0.14],
            y: [-10, 12, -10],
            x: [-5, 6, -5],
            scale: [0.9, 1.25, 0.9],
          }}
          transition={{
            duration: m.duration,
            delay: m.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

export const WIZARD_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 32,
  mass: 0.85,
};

export const INK_TRANSITION = {
  duration: 0.28,
  ease: [0.22, 1, 0.36, 1] as const,
};

