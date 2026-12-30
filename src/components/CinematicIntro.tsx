import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface CinematicIntroProps {
  fullName: string;
  onComplete: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function CinematicIntro({ fullName, onComplete }: CinematicIntroProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const holdMs = prefersReduced ? 120 : 1220;
    const exitMs = prefersReduced ? 160 : 460;

    const tExit = window.setTimeout(() => setExiting(true), holdMs);
    const tDone = window.setTimeout(onComplete, holdMs + exitMs);

    return () => {
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
    };
  }, [onComplete]);

  const displayName = (fullName || 'SAHAL').trim();
  const letters = Array.from(displayName);

  return (
    <motion.div
      aria-label="Opening portfolio"
      initial={{ opacity: 1, y: '0%' }}
      animate={exiting ? { opacity: 0, y: '-100%' } : { opacity: 1, y: '0%' }}
      transition={{ duration: 0.44, ease: EASE }}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center px-6 select-none pointer-events-none bg-[#000000]"
    >
      {/* Subtle Electric Lime atmospheric pulse */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(560px circle at 50% 48%, rgba(184, 255, 0, 0.08), transparent 65%)',
        }}
      />

      <div className="relative flex flex-col items-center text-center">
        {/* Thin Electric Lime loading line */}
        <div className="mb-8 h-px w-28 overflow-hidden bg-[#B8FF00]/20">
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '100%' }}
            transition={{ duration: 0.9, ease: EASE }}
            className="h-full w-full bg-[#B8FF00]"
          />
        </div>

        {/* Brand name letter-by-letter reveal + lime light sweep */}
        <div className="relative overflow-hidden py-2 px-4">
          <div className="font-display text-5xl sm:text-7xl md:text-8xl font-extrabold tracking-[0.2em] pl-[0.2em] text-[#FFFFFF] flex items-center justify-center">
            {letters.map((char, idx) => (
              <motion.span
                key={`${char}-${idx}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.46,
                  delay: 0.06 + idx * 0.045,
                  ease: EASE,
                }}
                className={char === ' ' ? 'w-5 inline-block' : 'inline-block'}
              >
                {char === ' ' ? '\u00A0' : char}
              </motion.span>
            ))}
          </div>

          {/* Subtle Electric Lime light sweep */}
          <motion.div
            aria-hidden="true"
            initial={{ x: '-130%', opacity: 0 }}
            animate={{ x: '150%', opacity: [0, 0.4, 0] }}
            transition={{ duration: 0.62, delay: 0.38, ease: EASE }}
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-[#B8FF00] to-transparent"
          />
        </div>

        {/* Thin Electric Lime underline rule */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 1 }}
          transition={{ duration: 0.44, delay: 0.28, ease: EASE }}
          className="mt-5 h-px w-24 origin-center bg-[#B8FF00]"
        />

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.4, ease: EASE }}
          className="mt-4 font-mono text-[11px] tracking-[0.22em] text-[#B8FF00] uppercase"
        >
          Creative Digital Studio
        </motion.p>
      </div>
    </motion.div>
  );
}
