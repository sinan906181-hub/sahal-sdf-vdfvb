import { motion } from 'motion/react';
import type { AnimationConfig } from '../types/portfolio.ts';
import { LabelReveal, LetterReveal } from './TextMotion.tsx';

interface SectionHeaderBannerProps {
  title: string;
  subtitle: string;
  indexLabel: string;
  animations: AnimationConfig;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function SectionHeaderBanner({
  title,
  subtitle,
  indexLabel,
  animations,
}: SectionHeaderBannerProps) {
  return (
    <div className="px-5 sm:px-10 lg:px-16 py-10 sm:py-14 border-b border-[#B8FF00]/16 flex flex-col sm:flex-row sm:items-end justify-between gap-4 bg-[#000000]">
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-2">
        <h2 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold tracking-[-0.035em] leading-[1.02] text-[#FFFFFF]">
          <LetterReveal
            text={title}
            enabled={animations.sectionAnimations}
            mode="inView"
            stagger={0.032}
            duration={0.56}
            blur
          />
        </h2>
        <LabelReveal
          text={subtitle}
          enabled={animations.sectionAnimations}
          mode="inView"
          delay={0.16}
          className="font-mono text-xs tracking-[0.16em] uppercase text-[#B8FF00]"
        />
      </div>

      <motion.span
        initial={animations.sectionAnimations ? { opacity: 0, y: 6 } : false}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.45, delay: 0.14, ease: EASE }}
        className="font-mono text-xs tracking-[0.18em] text-[#B8FF00]/70 tabular-nums shrink-0"
      >
        {indexLabel}
      </motion.span>
    </div>
  );
}
