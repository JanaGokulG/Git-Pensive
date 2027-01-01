import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  GitBranch,
  Globe,
  Hand,
  KeyRound,
  Sparkles,
  X,
} from 'lucide-react';
import { AmbientMotes, WIZARD_SPRING } from './AmbientMotes';
import { FootstepsIcon, WandSparkIcon } from './Icons';
import tourPensieveImg from '../assets/tour/tour-pensieve.jpg';
import tourMaraudersMapImg from '../assets/tour/tour-marauders-map.jpg';
import tourPortkeysImg from '../assets/tour/tour-portkeys.jpg';
import tourDivinationImg from '../assets/tour/tour-divination.jpg';

export const TOUR_STORAGE_KEY = 'gitPensive.tourCompleted.v1';

interface WizardingTourModalProps {
  open: boolean;
  onClose: () => void;
}

interface TourChapter {
  roman: string;
  incantation: string;
  title: string;
  subtitle: string;
  image: string;
  imageAlt: string;
  highlights: Array<{
    icon: React.ReactNode;
    label: string;
    detail: string;
  }>;
}

const CHAPTERS: TourChapter[] = [
  {
    roman: 'Chapter I',
    incantation: 'Alohomora — Unlock the Pensieve',
    title: 'Welcome to Git Pensive',
    subtitle:
      'Pour your GitHub repositories into one quiet astral observatory. Every branch, merge, CI check, and live release is preserved in silvery clarity.',
    image: tourPensieveImg,
    imageAlt: 'Glowing carved stone Pensieve basin with swirling silvery-blue Git branch memories',
    highlights: [
      {
        icon: <KeyRound className="h-3.5 w-3.5" />,
        label: 'Encrypted Token Vault',
        detail: 'Connect your GitHub Personal Access Token once — stored locally and encrypted.',
      },
      {
        icon: <GitBranch className="h-3.5 w-3.5" />,
        label: 'Your Repositories Only',
        detail: 'Summon any public or private repository you own directly from the sidebar.',
      },
    ],
  },
  {
    roman: 'Chapter II',
    incantation: 'Wingardium Leviosa — Interactive Marauder’s Map',
    title: 'Drag, Explore & Inspect Every Commit',
    subtitle:
      'Switch between the serpentine Marauder’s Map and the compact Rail view. Every commit orb is now alive and interactive.',
    image: tourMaraudersMapImg,
    imageAlt: 'Enchanted Marauder’s parchment map with glowing gold and teal commit paths',
    highlights: [
      {
        icon: <Hand className="h-3.5 w-3.5" />,
        label: 'Drag Commit Nodes Freely',
        detail:
          'Grab any commit node to rearrange the map — arrows re-route live! Use “Reparo” anytime to restore the original layout.',
      },
      {
        icon: <Sparkles className="h-3.5 w-3.5" />,
        label: 'Legilimens Commit Inspector',
        detail:
          'Click any node to inspect its SHA, author, PRs, CI status, and branch lineage in the slide-over drawer.',
      },
    ],
  },
  {
    roman: 'Chapter III',
    incantation: 'Portus — Link Commits to Live Realms',
    title: 'Portkeys & Live Environments',
    subtitle:
      'Never wonder which commit is actually running in Production or Staging. Git Pensive binds deployments directly onto your commit graph.',
    image: tourPortkeysImg,
    imageAlt: 'Antique brass Portkey compass floating over a glowing emerald-teal portal ring',
    highlights: [
      {
        icon: <Globe className="h-3.5 w-3.5" />,
        label: 'Auto-Synced & Custom Portkeys',
        detail:
          'Reads GitHub Deployments automatically, and lets you link custom URLs (Vercel, Render, Netlify, or internal hosts).',
      },
      {
        icon: <Compass className="h-3.5 w-3.5" />,
        label: 'Stale Environment Detection',
        detail:
          'Spots when Production or Staging falls behind a branch tip so you can deploy with confidence.',
      },
    ],
  },
  {
    roman: 'Chapter IV',
    incantation: 'I Solemnly Swear That I Am Up To No Good',
    title: 'Footsteps, Divination & Owl Post',
    subtitle:
      'Trace divergence between branches, check repository health, and keep your desktop spellbook updated with a single click.',
    image: tourDivinationImg,
    imageAlt: 'Celestial brass astrolabe, glowing divination orb, snowy owl, and golden footsteps',
    highlights: [
      {
        icon: <FootstepsIcon className="h-3.5 w-3.5" />,
        label: 'Compare & Insights',
        detail:
          'Highlight the exact Marauder’s Path between any two branches or environments, and spot stale or unmerged work.',
      },
      {
        icon: <WandSparkIcon className="h-3.5 w-3.5" />,
        label: 'Accio Sync, Lumos & Owl Post',
        detail:
          'Use “Accio Sync” to pull fresh GitHub data, toggle Dark Observatory / Light Parchment, and check the top bar for new updates.',
      },
    ],
  },
];

export function WizardingTourModal({ open, onClose }: WizardingTourModalProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (open) {
      setStep(0);
    }
  }, [open]);

  const finishTour = () => {
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    onClose();
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishTour();
      } else if (e.key === 'ArrowRight') {
        setStep((s) => (s < CHAPTERS.length - 1 ? s + 1 : s));
      } else if (e.key === 'ArrowLeft') {
        setStep((s) => (s > 0 ? s - 1 : s));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const chapter = CHAPTERS[step];
  const isFirst = step === 0;
  const isLast = step === CHAPTERS.length - 1;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={finishTour}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={WIZARD_SPRING}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl border shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-elevated)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <AmbientMotes count={6} />

            {/* Close button */}
            <button
              onClick={finishTour}
              className="absolute right-3.5 top-3.5 z-30 flex h-8 w-8 items-center justify-center rounded-full border bg-black/50 text-white/85 backdrop-blur-md transition-colors hover:bg-black/75 cursor-pointer"
              style={{ borderColor: 'rgba(229, 192, 123, 0.35)' }}
              title="Close Tour (Mischief Managed)"
              aria-label="Close tour"
            >
              <X className="h-4 w-4" />
            </button>

            {/* Illustrated Banner */}
            <div className="relative h-56 w-full overflow-hidden bg-[#081119]">
              <AnimatePresence mode="wait">
                <motion.img
                  key={chapter.roman}
                  src={chapter.image}
                  alt={chapter.imageAlt}
                  initial={{ opacity: 0, scale: 1.04 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  className="h-full w-full object-cover"
                />
              </AnimatePresence>

              {/* Soft vignette fading into card */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(to top, var(--bg-elevated) 0%, rgba(8,17,25,0.35) 55%, rgba(8,17,25,0.18) 100%)',
                }}
              />

              {/* Chapter Badge */}
              <div className="absolute left-5 top-4 z-20 flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide uppercase backdrop-blur-md"
                  style={{
                    backgroundColor: 'rgba(8, 17, 25, 0.72)',
                    borderColor: 'rgba(229, 192, 123, 0.5)',
                    color: '#E5C07B',
                  }}
                >
                  <Sparkles className="h-3 w-3" />
                  {chapter.roman} of IV
                </span>
              </div>
            </div>

            {/* Content Area */}
            <div className="relative z-10 px-6 pb-6 pt-2">
              <AnimatePresence mode="wait">
                <motion.div
                  key={chapter.roman}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-4"
                >
                  <div>
                    <p
                      className="font-mono text-[11px] italic tracking-wide"
                      style={{ color: 'var(--accent)' }}
                    >
                      “{chapter.incantation}”
                    </p>
                    <h2 className="mt-1 font-serif-display text-2xl tracking-tight">
                      {chapter.title}
                    </h2>
                    <p
                      className="mt-1.5 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      {chapter.subtitle}
                    </p>
                  </div>

                  {/* Highlights Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {chapter.highlights.map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl border p-3.5"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-hairline)',
                        }}
                      >
                        <div
                          className="flex items-center gap-1.5 text-xs font-semibold"
                          style={{ color: 'var(--accent)' }}
                        >
                          {item.icon}
                          <span style={{ color: 'var(--text-primary)' }}>{item.label}</span>
                        </div>
                        <p
                          className="mt-1 text-[11px] leading-relaxed"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Footer Controls + Chapter Wax-Seal Dots */}
              <div
                className="mt-6 flex items-center justify-between border-t pt-4"
                style={{ borderColor: 'var(--border-hairline)' }}
              >
                <div className="flex items-center gap-2">
                  {CHAPTERS.map((c, idx) => {
                    const active = idx === step;
                    return (
                      <button
                        key={c.roman}
                        onClick={() => setStep(idx)}
                        className="h-2.5 rounded-full transition-all cursor-pointer"
                        style={{
                          width: active ? 24 : 10,
                          backgroundColor: active
                            ? 'var(--accent)'
                            : idx < step
                              ? 'var(--sage)'
                              : 'var(--border-strong)',
                        }}
                        title={`${c.roman}: ${c.title}`}
                        aria-label={`Go to ${c.roman}`}
                      />
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  {!isLast && (
                    <button
                      onClick={finishTour}
                      className="rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Skip
                    </button>
                  )}

                  {!isFirst && (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setStep((s) => Math.max(0, s - 1))}
                      className="inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-hairline)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Back
                    </motion.button>
                  )}

                  {isLast ? (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={finishTour}
                      className="lumos-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      <WandSparkIcon className="h-3.5 w-3.5" />
                      Mischief Managed
                    </motion.button>
                  ) : (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setStep((s) => Math.min(CHAPTERS.length - 1, s + 1))}
                      className="lumos-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold cursor-pointer"
                      style={{
                        backgroundColor: 'var(--accent)',
                        color: 'var(--accent-ink)',
                      }}
                    >
                      Next Chapter
                      <ArrowRight className="h-3.5 w-3.5" />
                    </motion.button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

