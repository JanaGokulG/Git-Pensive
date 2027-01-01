import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  GitBranch,
  Globe,
  Hand,
  KeyRound,
  Lock,
  LockOpen,
  Moon,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AmbientMotes, WIZARD_SPRING } from './AmbientMotes';
import { FootstepsIcon, PensiveLogo, WandSparkIcon } from './Icons';
import {
  LumosSparkOverlay,
  MarauderFootprints,
  PensieveVortex,
  type SparkBurst,
} from './MagicEffects';
import {
  playChapterChime,
  playMischiefManaged,
  playSparkTwinkle,
  playUnfurlChime,
} from '../utils/wizardAudio';
import tourPensieveImg from '../assets/tour/tour-pensieve.jpg';
import tourMaraudersMapImg from '../assets/tour/tour-marauders-map.jpg';
import tourPortkeysImg from '../assets/tour/tour-portkeys.jpg';
import tourDivinationImg from '../assets/tour/tour-divination.jpg';

export const TOUR_STORAGE_KEY = 'gitPensive.tourCompleted.v1';

interface WizardingTourModalProps {
  open: boolean;
  onClose: () => void;
}

type MiniSpellType = 'alohomora' | 'leviosa' | 'portus' | 'lumos';

interface TourChapter {
  id: string;
  roman: string;
  houseTag: string;
  incantation: string;
  title: string;
  narrative: string;
  image: string;
  imageAlt: string;
  accentColor: string;
  miniSpell: MiniSpellType;
  highlights: Array<{
    icon: React.ReactNode;
    spell: string;
    label: string;
    detail: string;
  }>;
}

const CHAPTERS: TourChapter[] = [
  {
    id: 'pensieve',
    roman: 'I',
    houseTag: 'The Astral Observatory',
    incantation: 'Alohomora — Unlock the Pensieve',
    title: 'Welcome to Git Pensive',
    narrative:
      'Step inside your personal wizarding observatory for GitHub. Pour your repositories into the Pensieve to watch every branch, merge, pull request, and live release surface in silvery clarity.',
    image: tourPensieveImg,
    imageAlt: 'Glowing carved stone Pensieve basin with swirling silvery-blue Git branch memories',
    accentColor: '#E5C07B',
    miniSpell: 'alohomora',
    highlights: [
      {
        icon: <KeyRound className="h-4 w-4" />,
        spell: 'Alohomora',
        label: 'Encrypted Token Vault',
        detail:
          'Connect your GitHub Personal Access Token once — stored locally with encryption on your machine.',
      },
      {
        icon: <GitBranch className="h-4 w-4" />,
        spell: 'Accio Repos',
        label: 'Strictly Your Repositories',
        detail:
          'Summon public or private repositories owned by your GitHub account directly from the sidebar.',
      },
    ],
  },
  {
    id: 'marauders-map',
    roman: 'II',
    houseTag: 'Enchanted Cartography',
    incantation: 'Wingardium Leviosa — Interactive Commit Map',
    title: 'The Marauder’s Commit Map',
    narrative:
      'Your commit history is no longer frozen in ink. Switch between the winding Marauder’s Map and compact Rail view — then grab any commit orb and move it freely as arrows re-route live.',
    image: tourMaraudersMapImg,
    imageAlt: 'Enchanted Marauder’s parchment map with glowing gold and teal commit paths',
    accentColor: '#64C5EB',
    miniSpell: 'leviosa',
    highlights: [
      {
        icon: <Hand className="h-4 w-4" />,
        spell: 'Wingardium Leviosa',
        label: 'Drag & Rearrange Nodes',
        detail:
          'Lift and drag any commit node on the map. Cast “Reparo” anytime to snap the constellation back.',
      },
      {
        icon: <Sparkles className="h-4 w-4" />,
        spell: 'Legilimens',
        label: 'Deep Commit Inspection',
        detail:
          'Click any orb to reveal its SHA, author, CI status, linked PRs, and branch ancestry in one drawer.',
      },
    ],
  },
  {
    id: 'portkeys',
    roman: 'III',
    houseTag: 'Live Deployment Realms',
    incantation: 'Portus — Bind Commits to Live URLs',
    title: 'Portkeys & Environments',
    narrative:
      'Never guess which commit is truly live in Production or Staging. Git Pensive anchors glowing Portkey badges directly onto the exact commits running in every realm.',
    image: tourPortkeysImg,
    imageAlt: 'Antique brass Portkey compass floating over a glowing emerald-teal portal ring',
    accentColor: '#3DD6B5',
    miniSpell: 'portus',
    highlights: [
      {
        icon: <Globe className="h-4 w-4" />,
        spell: 'Portus',
        label: 'Auto-Synced & Custom Portkeys',
        detail:
          'Detects GitHub Deployments automatically and lets you link custom URLs (Vercel, Render, Netlify, or internal hosts).',
      },
      {
        icon: <Compass className="h-4 w-4" />,
        spell: 'Specialis Revelio',
        label: 'Stale Realm Detection',
        detail:
          'Instantly highlights when Production or Staging has drifted behind its target branch tip.',
      },
    ],
  },
  {
    id: 'divination',
    roman: 'IV',
    houseTag: 'Divination & Owl Post',
    incantation: 'I Solemnly Swear That I Am Up To No Good',
    title: 'Footsteps, Insights & Updates',
    narrative:
      'Trace the exact footsteps between any two branches or environments, uncover stale unmerged work, and summon the latest desktop spellbook with a single click from the top bar.',
    image: tourDivinationImg,
    imageAlt: 'Celestial brass astrolabe, glowing divination orb, snowy owl, and golden footsteps',
    accentColor: '#B392F0',
    miniSpell: 'lumos',
    highlights: [
      {
        icon: <FootstepsIcon className="h-4 w-4" />,
        spell: 'Marauder’s Path',
        label: 'Compare & Insights',
        detail:
          'Highlight ahead/behind commits directly on the graph and monitor branch health across your repo.',
      },
      {
        icon: <WandSparkIcon className="h-4 w-4" />,
        spell: 'Lumos & Owl Post',
        label: 'Sync, Themes & Updates',
        detail:
          'Use “Accio Sync” for live GitHub refreshes, toggle Dark Ink / Light Parchment, and check Updates anytime.',
      },
    ],
  },
];

function CornerFiligree({ className = '', color = '#E5C07B' }: { className?: string; color?: string }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      className={`pointer-events-none h-6 w-6 ${className}`}
      aria-hidden="true"
    >
      <path
        d="M2 26V6C2 3.8 3.8 2 6 2H26"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity="0.78"
        strokeLinecap="round"
      />
      <circle cx="6.5" cy="6.5" r="1.8" fill={color} fillOpacity="0.9" />
    </svg>
  );
}

/** Enchanted feather quill that writes out each chapter title character-by-character */
function QuillChapterTitle({
  text,
  textColor,
  quillColor,
}: {
  text: string;
  textColor: string;
  quillColor: string;
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(0);
    let intervalId: number | undefined;
    const startDelay = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        setCount((c) => {
          if (c >= text.length) {
            if (intervalId !== undefined) window.clearInterval(intervalId);
            return c;
          }
          return c + 1;
        });
      }, 42);
    }, 120);

    return () => {
      window.clearTimeout(startDelay);
      if (intervalId !== undefined) window.clearInterval(intervalId);
    };
  }, [text]);

  const done = count >= text.length;

  return (
    <h2
      className="relative mt-1.5 font-serif-display text-3xl sm:text-4xl leading-[1.15] tracking-tight"
      style={{ color: textColor }}
    >
      {/* Invisible full text to reserve exact height and prevent layout shift */}
      <span className="invisible select-none" aria-hidden="true">
        {text}
      </span>

      {/* Live ink-revealed text + animated feathered quill at the writing tip */}
      <span className="absolute inset-0">
        <span>{text.slice(0, count)}</span>
        <AnimatePresence>
          {!done && (
            <motion.span
              key="enchanted-quill"
              initial={{ opacity: 0, scale: 0.7, y: -6 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: [0, -3.5, 0.5, -2.5, 0],
                rotate: [-8, 5, -6, 3, -8],
              }}
              exit={{ opacity: 0, y: -16, x: 8, rotate: 22, scale: 0.8 }}
              transition={{
                opacity: { duration: 0.2 },
                y: { duration: 0.36, repeat: Infinity, ease: 'easeInOut' },
                rotate: { duration: 0.36, repeat: Infinity, ease: 'easeInOut' },
              }}
              className="pointer-events-none relative inline-block h-8 w-8 -ml-0.5 -mt-4 align-baseline origin-bottom-left"
              aria-hidden="true"
            >
              {/* Golden ink-tip glow at the nib */}
              <span
                className="absolute bottom-0 left-0 h-2 w-2 rounded-full"
                style={{
                  backgroundColor: quillColor,
                  boxShadow: `0 0 10px ${quillColor}, 0 0 18px ${quillColor}`,
                }}
              />
              {/* Ornate Feathered Quill SVG */}
              <svg
                viewBox="0 0 36 36"
                fill="none"
                className="h-8 w-8 drop-shadow-[0_2px_8px_rgba(229,192,123,0.5)]"
              >
                {/* Feather plume */}
                <path
                  d="M6 30C9 21 15 12 29 4C27 12 23 19 15 24C12 26 9 27.5 6 30Z"
                  fill={quillColor}
                  fillOpacity="0.28"
                  stroke={quillColor}
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Central rachis / spine down to nib */}
                <path
                  d="M3 33C9 26 17 16 29 4"
                  stroke={quillColor}
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
                {/* Feather barbs */}
                <path
                  d="M16 18L22 16M13 22L19 20.5M20 13L25 11.5"
                  stroke={quillColor}
                  strokeWidth="1.1"
                  strokeOpacity="0.7"
                  strokeLinecap="round"
                />
              </svg>
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </h2>
  );
}

/** Quill-ink typewriter reveal for each chapter's Latin incantation */
function InkTypewriter({ text, color }: { text: string; color: string }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    setCount(0);
    const interval = window.setInterval(() => {
      setCount((c) => {
        if (c >= text.length) {
          window.clearInterval(interval);
          return c;
        }
        return c + 1;
      });
    }, 24);
    return () => window.clearInterval(interval);
  }, [text]);

  const done = count >= text.length;

  return (
    <p
      className="inline-flex items-center gap-1.5 font-mono text-xs italic tracking-wide min-h-[18px]"
      style={{ color }}
    >
      <Sparkles className="h-3.5 w-3.5 shrink-0" />
      <span>
        “{text.slice(0, count)}
        {!done && (
          <motion.span
            animate={{ opacity: [1, 0.2, 1] }}
            transition={{ duration: 0.55, repeat: Infinity }}
            className="inline-block ml-0.5 h-3 w-1.5 rounded-full align-middle"
            style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
          />
        )}
        {done ? '”' : ''}
      </span>
    </p>
  );
}

/** Chapter I mini-spell: Tap the keyhole crest to cast Alohomora */
function AlohomoraDemo({
  muted,
  parchment,
  onCast,
}: {
  muted: boolean;
  parchment: boolean;
  onCast: (x: number, y: number) => void;
}) {
  const [unlocked, setUnlocked] = useState(false);

  return (
    <div
      className="flex h-16 w-full items-center justify-between rounded-xl border px-4 transition-colors"
      style={{
        backgroundColor: parchment ? 'rgba(235, 228, 212, 0.78)' : 'rgba(8, 17, 25, 0.65)',
        borderColor: unlocked
          ? 'rgba(61, 214, 181, 0.55)'
          : parchment
            ? 'rgba(160, 109, 31, 0.35)'
            : 'rgba(229, 192, 123, 0.3)',
      }}
    >
      <span
        className="text-[11px] font-medium"
        style={{ color: parchment ? '#3E5468' : '#9BB2C5' }}
      >
        {unlocked
          ? 'Alohomora! The Pensieve vault is unsealed and swirling.'
          : 'Tap the vault crest to cast Alohomora →'}
      </span>
      <motion.button
        type="button"
        whileHover={{ scale: 1.08 }}
        whileTap={{ scale: 0.92 }}
        onClick={(e) => {
          e.stopPropagation();
          setUnlocked((u) => !u);
          playSparkTwinkle(muted);
          onCast(e.clientX, e.clientY);
        }}
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 cursor-pointer transition-colors"
        style={{
          borderColor: unlocked ? '#3DD6B5' : '#E5C07B',
          backgroundColor: unlocked ? 'rgba(61, 214, 181, 0.2)' : 'rgba(229, 192, 123, 0.16)',
          color: unlocked ? '#3DD6B5' : '#E5C07B',
          boxShadow: unlocked
            ? '0 0 20px rgba(61, 214, 181, 0.45)'
            : '0 0 16px rgba(229, 192, 123, 0.35)',
        }}
        title="Cast Alohomora"
      >
        {unlocked ? <LockOpen className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
      </motion.button>
    </div>
  );
}

/** Chapter II mini-spell: Live draggable glowing commit orb */
function LeviosaDemo({
  muted,
  parchment,
}: {
  muted: boolean;
  parchment: boolean;
}) {
  const constraintsRef = useRef<HTMLDivElement>(null);
  const [dragged, setDragged] = useState(false);

  return (
    <div
      ref={constraintsRef}
      className="relative flex h-16 w-full items-center justify-between overflow-hidden rounded-xl border px-4"
      style={{
        backgroundColor: parchment ? 'rgba(235, 228, 212, 0.78)' : 'rgba(8, 17, 25, 0.65)',
        borderColor: parchment ? 'rgba(160, 109, 31, 0.35)' : 'rgba(100, 197, 235, 0.35)',
      }}
    >
      <span
        className="pointer-events-none text-[11px] font-medium"
        style={{ color: parchment ? '#3E5468' : '#9BB2C5' }}
      >
        {dragged
          ? 'Wingardium Leviosa! Every commit orb on your map levitates like this.'
          : 'Grab & drag the glowing commit orb →'}
      </span>

      <motion.div
        drag
        dragConstraints={constraintsRef}
        dragElastic={0.18}
        whileHover={{ scale: 1.12 }}
        whileDrag={{ scale: 1.18, cursor: 'grabbing' }}
        onDragStart={() => {
          setDragged(true);
          playSparkTwinkle(muted);
        }}
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex h-9 w-9 shrink-0 cursor-grab items-center justify-center rounded-full border-2 border-[#E5C07B] bg-[#64C5EB] shadow-[0_0_20px_rgba(229,192,123,0.55)]"
        title="Drag me!"
      >
        <span className="h-2.5 w-2.5 rounded-full bg-[#081119]/70" />
      </motion.div>
    </div>
  );
}

/** Chapter III mini-spell: Cast Portus to beam a commit to Production */
function PortusDemo({
  muted,
  parchment,
  onCast,
}: {
  muted: boolean;
  parchment: boolean;
  onCast: (x: number, y: number) => void;
}) {
  const [linked, setLinked] = useState(false);

  return (
    <div
      className="flex h-16 w-full items-center justify-between gap-3 rounded-xl border px-4"
      style={{
        backgroundColor: parchment ? 'rgba(235, 228, 212, 0.78)' : 'rgba(8, 17, 25, 0.65)',
        borderColor: linked
          ? 'rgba(61, 214, 181, 0.55)'
          : parchment
            ? 'rgba(160, 109, 31, 0.35)'
            : 'rgba(61, 214, 181, 0.3)',
      }}
    >
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={(e) => {
          e.stopPropagation();
          setLinked(true);
          playSparkTwinkle(muted);
          onCast(e.clientX, e.clientY);
        }}
        className="inline-flex items-center gap-1.5 rounded-full border border-[#E5C07B]/60 bg-[#E5C07B]/15 px-3 py-1 font-mono text-[11px] font-semibold text-[#E5C07B] cursor-pointer shrink-0"
      >
        <span className="h-2 w-2 rounded-full bg-[#E5C07B]" />
        a7f3c91
      </motion.button>

      <div className="relative flex-1 h-[2px] overflow-hidden rounded-full bg-[#2E4D69]/50">
        <motion.div
          initial={false}
          animate={{ scaleX: linked ? 1 : 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: 'left center' }}
          className="h-full w-full bg-gradient-to-r from-[#E5C07B] to-[#3DD6B5]"
        />
      </div>

      <span
        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all shrink-0"
        style={{
          backgroundColor: linked ? 'rgba(61, 214, 181, 0.2)' : 'transparent',
          borderColor: linked ? '#3DD6B5' : 'rgba(155, 178, 197, 0.35)',
          color: linked ? '#3DD6B5' : parchment ? '#3E5468' : '#9BB2C5',
          boxShadow: linked ? '0 0 16px rgba(61, 214, 181, 0.4)' : 'none',
        }}
      >
        <Globe className="h-3 w-3" />
        {linked ? 'Production · Live' : 'Click SHA →'}
      </span>
    </div>
  );
}

/** Chapter IV mini-spell: Cast Lumos / Nox to flip the tour between Dark Ink and Light Parchment */
function LumosDemo({
  muted,
  parchment,
  onToggleParchment,
  onCast,
}: {
  muted: boolean;
  parchment: boolean;
  onToggleParchment: () => void;
  onCast: (x: number, y: number) => void;
}) {
  return (
    <div
      className="flex h-16 w-full items-center justify-between rounded-xl border px-4 transition-colors"
      style={{
        backgroundColor: parchment ? 'rgba(235, 228, 212, 0.85)' : 'rgba(8, 17, 25, 0.65)',
        borderColor: parchment ? 'rgba(160, 109, 31, 0.45)' : 'rgba(179, 146, 240, 0.38)',
      }}
    >
      <span
        className="text-[11px] font-medium"
        style={{ color: parchment ? '#3E5468' : '#9BB2C5' }}
      >
        {parchment
          ? 'Lumos Maxima! Previewing Marauder’s Blueprint Vellum.'
          : 'Cast Lumos to preview Light Parchment right here →'}
      </span>
      <motion.button
        type="button"
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        onClick={(e) => {
          e.stopPropagation();
          onToggleParchment();
          playSparkTwinkle(muted);
          onCast(e.clientX, e.clientY);
        }}
        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold cursor-pointer shrink-0"
        style={{
          backgroundColor: parchment ? '#102436' : '#E5C07B',
          borderColor: parchment ? '#102436' : '#E5C07B',
          color: parchment ? '#F4EFE4' : '#081119',
        }}
      >
        {parchment ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
        <span>{parchment ? 'Nox' : 'Lumos'}</span>
      </motion.button>
    </div>
  );
}

export function WizardingTourModal({ open, onClose }: WizardingTourModalProps) {
  const [ritualCompleted, setRitualCompleted] = useState(false);
  const [step, setStep] = useState(0);
  const [muted, setMuted] = useState(false);
  const [parchmentPreview, setParchmentPreview] = useState(false);
  const [pointer, setPointer] = useState({ x: 50, y: 50 });
  const [bursts, setBursts] = useState<SparkBurst[]>([]);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setRitualCompleted(false);
      setStep(0);
      setParchmentPreview(false);
    }
  }, [open]);

  const finishTour = useCallback(() => {
    playMischiefManaged(muted);
    try {
      localStorage.setItem(TOUR_STORAGE_KEY, 'true');
    } catch {
      // ignore storage errors
    }
    onClose();
  }, [onClose, muted]);

  const emitSparkAt = useCallback((clientX: number, clientY: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const id = Date.now() + Math.random();
    setBursts((prev) => [...prev, { id, x: clientX - rect.left, y: clientY - rect.top }]);
    setTimeout(() => {
      setBursts((prev) => prev.filter((b) => b.id !== id));
    }, 600);
  }, []);

  const goToStep = useCallback(
    (nextIdx: number) => {
      setStep(nextIdx);
      playChapterChime(muted);
    },
    [muted]
  );

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        finishTour();
      } else if (!ritualCompleted && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        setRitualCompleted(true);
        playUnfurlChime(muted);
      } else if (ritualCompleted && e.key === 'ArrowRight') {
        setStep((s) => {
          if (s < CHAPTERS.length - 1) {
            playChapterChime(muted);
            return s + 1;
          }
          return s;
        });
      } else if (ritualCompleted && e.key === 'ArrowLeft') {
        setStep((s) => {
          if (s > 0) {
            playChapterChime(muted);
            return s - 1;
          }
          return s;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, ritualCompleted, finishTour, muted]);

  const chapter = CHAPTERS[step];
  const isFirst = step === 0;
  const isLast = step === CHAPTERS.length - 1;

  // Subtle 3D parallax tilt derived from normalized mouse position
  const tiltY = ((pointer.x - 50) / 50) * 6;
  const tiltX = -((pointer.y - 50) / 50) * 5;

  const textPrimary = parchmentPreview ? '#102436' : '#EEF4F8';
  const textSecondary = parchmentPreview ? '#3E5468' : '#9BB2C5';
  const goldAccent = parchmentPreview ? '#A06D1F' : '#E5C07B';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={stageRef}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.38 }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0) {
              setPointer({
                x: ((e.clientX - rect.left) / rect.width) * 100,
                y: ((e.clientY - rect.top) / rect.height) * 100,
              });
            }
          }}
          onClick={(e) => {
            emitSparkAt(e.clientX, e.clientY);
            playSparkTwinkle(muted);
          }}
          className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden select-none transition-colors duration-500"
          style={{
            backgroundColor: parchmentPreview ? '#F4EFE4' : '#050C12',
            color: textPrimary,
          }}
        >
          {/* Full-bleed Ken Burns Cinematic Artwork Backdrop */}
          <AnimatePresence mode="wait">
            <motion.div
              key={ritualCompleted ? chapter.id : 'ritual-backdrop'}
              initial={{ opacity: 0, scale: 1.09 }}
              animate={{
                opacity: parchmentPreview ? 0.14 : ritualCompleted ? 0.34 : 0.22,
                scale: 1.02,
              }}
              exit={{ opacity: 0, scale: 0.99 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-0"
            >
              <img
                src={ritualCompleted ? chapter.image : tourMaraudersMapImg}
                alt=""
                aria-hidden="true"
                className="h-full w-full object-cover blur-[2px]"
              />
            </motion.div>
          </AnimatePresence>

          {/* Deep Vignette + Mouse-Following Lumos Wand Glow */}
          <div
            className="pointer-events-none absolute inset-0 transition-all duration-500"
            style={{
              background: parchmentPreview
                ? 'radial-gradient(ellipse at center, rgba(244, 239, 228, 0.55) 0%, rgba(235, 228, 212, 0.92) 72%, rgba(226, 217, 197, 0.98) 100%)'
                : 'radial-gradient(ellipse at center, rgba(8, 17, 25, 0.35) 0%, rgba(5, 12, 18, 0.88) 70%, rgba(4, 9, 14, 0.98) 100%)',
            }}
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, ${
                parchmentPreview ? 'rgba(160, 109, 31, 0.14)' : 'rgba(229, 192, 123, 0.15)'
              }, transparent 65%)`,
            }}
          />

          {/* Floating Pensieve Starlight Motes + Wand Spark Bursts */}
          <AmbientMotes count={20} />
          <LumosSparkOverlay bursts={bursts} />

          {/* Top Observatory Header Bar */}
          <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 pt-6">
            <div className="flex items-center gap-3">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl border backdrop-blur-md"
                style={{
                  borderColor: parchmentPreview ? 'rgba(160,109,31,0.4)' : 'rgba(229,192,123,0.35)',
                  backgroundColor: parchmentPreview
                    ? 'rgba(252,249,242,0.8)'
                    : 'rgba(13,25,36,0.75)',
                }}
              >
                <PensiveLogo className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-serif-display text-base tracking-tight">
                    The Marauder’s Guide
                  </span>
                  {ritualCompleted && (
                    <span
                      className="hidden sm:inline-block rounded-full border px-2 py-0.5 font-mono text-[10px]"
                      style={{
                        borderColor: `${goldAccent}55`,
                        backgroundColor: `${goldAccent}18`,
                        color: goldAccent,
                      }}
                    >
                      Chapter {chapter.roman} / IV
                    </span>
                  )}
                </div>
                <p className="text-[11px]" style={{ color: textSecondary }}>
                  Click anywhere to cast Lumos sparks · Use ← → keys to navigate
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Audio Mute / Unmute Toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMuted((m) => !m);
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-md transition-colors cursor-pointer"
                style={{
                  borderColor: parchmentPreview ? 'rgba(160,109,31,0.35)' : 'rgba(229,192,123,0.3)',
                  backgroundColor: parchmentPreview
                    ? 'rgba(252,249,242,0.8)'
                    : 'rgba(13,25,36,0.75)',
                  color: muted ? textSecondary : goldAccent,
                }}
                title={muted ? 'Unmute wizarding chimes' : 'Mute wizarding chimes'}
                aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              >
                {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  finishTour();
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium backdrop-blur-md transition-colors cursor-pointer"
                style={{
                  borderColor: parchmentPreview ? 'rgba(160,109,31,0.35)' : 'rgba(229,192,123,0.3)',
                  backgroundColor: parchmentPreview
                    ? 'rgba(252,249,242,0.8)'
                    : 'rgba(13,25,36,0.75)',
                  color: textSecondary,
                }}
                title="Exit Tour (Mischief Managed)"
              >
                <span>Skip Tour</span>
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          {/* Center Stage: Opening Oath Ritual OR 2-Column Cinematic Chapters */}
          <main className="relative z-20 mx-auto flex w-full max-w-5xl flex-1 items-center justify-center px-6 sm:px-10 py-6">
            <AnimatePresence mode="wait">
              {!ritualCompleted ? (
                <motion.div
                  key="opening-ritual"
                  initial={{ opacity: 0, scale: 0.94, filter: 'blur(8px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 1.06, filter: 'blur(10px)' }}
                  transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                  className="relative flex max-w-xl flex-col items-center rounded-2xl border px-8 py-10 text-center shadow-[0_28px_80px_rgba(0,0,0,0.65)] backdrop-blur-md"
                  style={{
                    backgroundColor: 'rgba(10, 20, 30, 0.78)',
                    borderColor: 'rgba(229, 192, 123, 0.42)',
                  }}
                >
                  <CornerFiligree className="absolute left-2.5 top-2.5" />
                  <CornerFiligree className="absolute right-2.5 top-2.5 rotate-90" />
                  <CornerFiligree className="absolute bottom-2.5 right-2.5 rotate-180" />
                  <CornerFiligree className="absolute bottom-2.5 left-2.5 -rotate-90" />

                  <motion.div
                    animate={{ rotate: [0, 3, -3, 0] }}
                    transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                    className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#E5C07B]/70 bg-[#E5C07B]/12 shadow-[0_0_36px_rgba(229,192,123,0.3)]"
                  >
                    <PensiveLogo className="h-9 w-9 text-[#E5C07B]" />
                  </motion.div>

                  <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#E5C07B]">
                    Messrs. Moony, Wormtail, Padfoot &amp; Prongs
                  </p>
                  <h1 className="mt-3 font-serif-display text-3xl sm:text-4xl tracking-tight text-[#EEF4F8]">
                    Welcome to Git Pensive
                  </h1>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-[#9BB2C5]">
                    Your repositories hold memories of every branch, merge, and live deployment.
                    Speak the oath below to unfurl the Marauder’s Guide.
                  </p>

                  <MarauderFootprints steps={6} className="my-5 opacity-80" />

                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.03, boxShadow: '0 0 34px rgba(229, 192, 123, 0.45)' }}
                    whileTap={{ scale: 0.96 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      emitSparkAt(e.clientX, e.clientY);
                      playUnfurlChime(muted);
                      setRitualCompleted(true);
                    }}
                    className="lumos-btn inline-flex items-center gap-2 rounded-xl bg-[#E5C07B] px-6 py-3 text-sm font-semibold text-[#081119] shadow-[0_0_24px_rgba(229,192,123,0.32)] cursor-pointer"
                  >
                    <WandSparkIcon className="h-4 w-4" />
                    <span>I Solemnly Swear That I Am Up To No Good</span>
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div
                  key={chapter.id}
                  initial={{ opacity: 0, y: 18, filter: 'blur(6px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -14, filter: 'blur(6px)' }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="grid w-full grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-10"
                >
                  {/* Left: 3D Parallax Levitating Illustrated Portal Frame */}
                  <div className="lg:col-span-6" style={{ perspective: 1100 }}>
                    <motion.div
                      animate={{
                        y: [0, -5, 0],
                        rotateX: tiltX,
                        rotateY: tiltY,
                      }}
                      transition={{
                        y: { duration: 6, repeat: Infinity, ease: 'easeInOut' },
                        rotateX: { type: 'spring', stiffness: 120, damping: 18 },
                        rotateY: { type: 'spring', stiffness: 120, damping: 18 },
                      }}
                      className="relative rounded-2xl border p-2 shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-md"
                      style={{
                        backgroundColor: parchmentPreview
                          ? 'rgba(252, 249, 242, 0.85)'
                          : 'rgba(13, 25, 36, 0.68)',
                        borderColor: parchmentPreview
                          ? 'rgba(160, 109, 31, 0.5)'
                          : 'rgba(229, 192, 123, 0.38)',
                        transformStyle: 'preserve-3d',
                      }}
                    >
                      <CornerFiligree className="absolute -left-1.5 -top-1.5 z-20" color={goldAccent} />
                      <CornerFiligree className="absolute -right-1.5 -top-1.5 z-20 rotate-90" color={goldAccent} />
                      <CornerFiligree className="absolute -bottom-1.5 -right-1.5 z-20 rotate-180" color={goldAccent} />
                      <CornerFiligree className="absolute -bottom-1.5 -left-1.5 z-20 -rotate-90" color={goldAccent} />

                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#081119]">
                        <motion.img
                          src={chapter.image}
                          alt={chapter.imageAlt}
                          initial={{ scale: 1.07 }}
                          animate={{ scale: 1 }}
                          transition={{ duration: 5.5, ease: 'easeOut' }}
                          className="h-full w-full object-cover"
                        />
                        <div
                          className="pointer-events-none absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(to top, rgba(8,17,25,0.78) 0%, transparent 45%)',
                          }}
                        />
                        <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between">
                          <span
                            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md"
                            style={{
                              backgroundColor: 'rgba(8, 17, 25, 0.72)',
                              borderColor: 'rgba(229, 192, 123, 0.45)',
                              color: chapter.accentColor,
                            }}
                          >
                            <PensieveVortex className="h-3.5 w-3.5" />
                            {chapter.houseTag}
                          </span>
                          <span className="font-serif-display text-xs italic text-[#E5C07B]/90">
                            Chapter {chapter.roman}
                          </span>
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Right: Ink-Write Incantation, Narrative, Spell Cards & Live Mini-Spell */}
                  <div className="lg:col-span-6 space-y-4">
                    <div>
                      <InkTypewriter
                        text={chapter.incantation}
                        color={parchmentPreview ? '#A06D1F' : chapter.accentColor}
                      />
                      <QuillChapterTitle
                        text={chapter.title}
                        textColor={textPrimary}
                        quillColor={goldAccent}
                      />
                      <p
                        className="mt-2.5 text-sm leading-relaxed"
                        style={{ color: textSecondary }}
                      >
                        {chapter.narrative}
                      </p>
                    </div>

                    {/* Interactive Spell Cards */}
                    <div className="space-y-2.5">
                      {chapter.highlights.map((item) => (
                        <motion.div
                          key={item.label}
                          whileHover={{
                            x: 4,
                            borderColor: parchmentPreview
                              ? 'rgba(160, 109, 31, 0.65)'
                              : 'rgba(229, 192, 123, 0.65)',
                          }}
                          transition={WIZARD_SPRING}
                          className="rounded-xl border p-3.5 backdrop-blur-md"
                          style={{
                            backgroundColor: parchmentPreview
                              ? 'rgba(252, 249, 242, 0.84)'
                              : 'rgba(13, 25, 36, 0.72)',
                            borderColor: parchmentPreview
                              ? 'rgba(184, 170, 142, 0.8)'
                              : 'rgba(46, 77, 105, 0.7)',
                          }}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className="flex items-center gap-2 text-xs font-semibold"
                              style={{ color: textPrimary }}
                            >
                              <span style={{ color: parchmentPreview ? '#A06D1F' : chapter.accentColor }}>
                                {item.icon}
                              </span>
                              <span>{item.label}</span>
                            </div>
                            <span
                              className="rounded-full border px-2 py-0.5 font-mono text-[10px]"
                              style={{
                                borderColor: `${goldAccent}55`,
                                backgroundColor: `${goldAccent}14`,
                                color: goldAccent,
                              }}
                            >
                              {item.spell}
                            </span>
                          </div>
                          <p
                            className="mt-1.5 text-xs leading-relaxed"
                            style={{ color: textSecondary }}
                          >
                            {item.detail}
                          </p>
                        </motion.div>
                      ))}
                    </div>

                    {/* Chapter-Specific Live Interactive Mini-Spell */}
                    {chapter.miniSpell === 'alohomora' && (
                      <AlohomoraDemo
                        muted={muted}
                        parchment={parchmentPreview}
                        onCast={emitSparkAt}
                      />
                    )}
                    {chapter.miniSpell === 'leviosa' && (
                      <LeviosaDemo muted={muted} parchment={parchmentPreview} />
                    )}
                    {chapter.miniSpell === 'portus' && (
                      <PortusDemo
                        muted={muted}
                        parchment={parchmentPreview}
                        onCast={emitSparkAt}
                      />
                    )}
                    {chapter.miniSpell === 'lumos' && (
                      <LumosDemo
                        muted={muted}
                        parchment={parchmentPreview}
                        onToggleParchment={() => setParchmentPreview((p) => !p)}
                        onCast={emitSparkAt}
                      />
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          {/* Bottom Marauder's Footsteps Chapter Navigation Bar */}
          <footer
            className="relative z-20 border-t px-6 sm:px-10 py-4 backdrop-blur-md transition-colors duration-500"
            style={{
              borderColor: parchmentPreview ? 'rgba(184,170,142,0.7)' : 'rgba(30,52,72,0.8)',
              backgroundColor: parchmentPreview
                ? 'rgba(235, 228, 212, 0.88)'
                : 'rgba(8, 17, 25, 0.82)',
            }}
          >
            {ritualCompleted ? (
              <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
                <div className="flex items-center gap-2 sm:gap-3">
                  {CHAPTERS.map((c, idx) => {
                    const active = idx === step;
                    const visited = idx < step;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          emitSparkAt(e.clientX, e.clientY);
                          goToStep(idx);
                        }}
                        className="group flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition-all cursor-pointer"
                        style={{
                          backgroundColor: active
                            ? `${goldAccent}22`
                            : parchmentPreview
                              ? 'rgba(252,249,242,0.7)'
                              : 'rgba(13, 25, 36, 0.6)',
                          borderColor: active
                            ? goldAccent
                            : visited
                              ? 'rgba(61, 214, 181, 0.5)'
                              : parchmentPreview
                                ? 'rgba(184,170,142,0.8)'
                                : 'rgba(46, 77, 105, 0.6)',
                          color: active
                            ? goldAccent
                            : visited
                              ? parchmentPreview
                                ? '#187C68'
                                : '#3DD6B5'
                              : textSecondary,
                        }}
                      >
                        <span className="font-serif-display font-semibold">{c.roman}</span>
                        <span className="hidden md:inline text-[11px]">{c.houseTag}</span>
                      </button>
                    );
                  })}
                  <MarauderFootprints steps={4} className="hidden xl:flex ml-2 opacity-65" />
                </div>

                <div className="flex items-center gap-2.5">
                  {!isFirst && (
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        goToStep(Math.max(0, step - 1));
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border px-3.5 text-xs font-medium transition-colors cursor-pointer"
                      style={{
                        borderColor: parchmentPreview ? '#B8AA8E' : '#2E4D69',
                        backgroundColor: parchmentPreview ? '#FCF9F2' : '#122231',
                        color: textPrimary,
                      }}
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Previous</span>
                    </motion.button>
                  )}

                  {isLast ? (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        emitSparkAt(e.clientX, e.clientY);
                        finishTour();
                      }}
                      className="lumos-btn inline-flex h-9 items-center gap-2 rounded-lg px-5 text-xs font-semibold shadow-[0_0_24px_rgba(229,192,123,0.35)] cursor-pointer"
                      style={{
                        backgroundColor: goldAccent,
                        color: parchmentPreview ? '#FCF9F2' : '#081119',
                      }}
                    >
                      <WandSparkIcon className="h-3.5 w-3.5" />
                      <span>Mischief Managed</span>
                    </motion.button>
                  ) : (
                    <motion.button
                      type="button"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.96 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        emitSparkAt(e.clientX, e.clientY);
                        goToStep(Math.min(CHAPTERS.length - 1, step + 1));
                      }}
                      className="lumos-btn inline-flex h-9 items-center gap-2 rounded-lg px-5 text-xs font-semibold shadow-[0_0_24px_rgba(229,192,123,0.3)] cursor-pointer"
                      style={{
                        backgroundColor: goldAccent,
                        color: parchmentPreview ? '#FCF9F2' : '#081119',
                      }}
                    >
                      <span>Next Chapter</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </motion.button>
                  )}
                </div>
              </div>
            ) : (
              <div
                className="mx-auto flex w-full max-w-5xl items-center justify-center text-[11px]"
                style={{ color: textSecondary }}
              >
                Press <span className="mx-1 font-mono text-[#E5C07B]">Enter</span> or click the oath
                to begin · <span className="mx-1 font-mono text-[#E5C07B]">Esc</span> to skip
              </div>
            )}
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
