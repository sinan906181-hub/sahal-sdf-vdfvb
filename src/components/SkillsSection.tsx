import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import type { AnimationConfig, SkillItem } from '../types/portfolio.ts';
import { MagneticButton } from './MagneticButton.tsx';
import { SectionHeaderBanner } from './SectionHeaderBanner.tsx';

interface SkillsSectionProps {
  skills: SkillItem[];
  animations: AnimationConfig;
}

type SkillFilterKey = 'All' | 'Video & Motion' | 'Design & Web';
const SKILL_FILTERS: SkillFilterKey[] = ['All', 'Video & Motion', 'Design & Web'];
const EASE = [0.16, 1, 0.3, 1] as const;

function AnimatedPercent({ target, active }: { target: number; active: boolean }) {
  const spanRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || !active) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      el.textContent = `${target}%`;
      return;
    }
    el.textContent = '0%';
    const start = performance.now();
    const duration = 620;
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(target * eased)}%`;
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);

  return <span ref={spanRef}>0%</span>;
}

function CircularGauge({
  proficiency,
  active,
  delay,
}: {
  proficiency: number;
  active: boolean;
  delay: number;
}) {
  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (proficiency / 100) * circumference;

  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 38 38"
      aria-hidden="true"
      className="shrink-0 -rotate-90"
    >
      <circle
        cx="19"
        cy="19"
        r={radius}
        fill="none"
        stroke="rgba(184, 255, 0, 0.18)"
        strokeWidth="2"
      />
      <motion.circle
        cx="19"
        cy="19"
        r={radius}
        fill="none"
        stroke="#B8FF00"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={circumference}
        initial={{ strokeDashoffset: circumference }}
        animate={{ strokeDashoffset: active ? targetOffset : circumference }}
        transition={{ duration: 0.9, delay, ease: EASE }}
      />
    </svg>
  );
}

export function SkillsSection({ skills, animations }: SkillsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<SkillFilterKey>('All');
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { once: true, amount: 'some' });

  const filtered =
    activeFilter === 'All'
      ? skills
      : activeFilter === 'Video & Motion'
      ? skills.filter((item) => item.category === 'MOTION')
      : skills.filter((item) => item.category === 'DESIGN' || item.category === 'CODE');

  return (
    <section
      ref={sectionRef}
      id="skills"
      className="relative scroll-mt-16 border-b border-[#B8FF00]/16 bg-[#000000]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid-backdrop opacity-35"
      />

      <div className="relative z-10 max-w-[1440px] mx-auto">
        <SectionHeaderBanner
          title="Skills & Craft"
          subtitle="Digital Disciplines"
          indexLabel="03 / 06"
          animations={animations}
        />

        <div className="px-5 sm:px-10 lg:px-16 py-10 sm:py-14 border-b border-[#B8FF00]/16 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <motion.h3
              initial={animations.sectionAnimations ? { opacity: 0, y: 14 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.5, ease: EASE }}
              className="font-display text-lg sm:text-xl lg:text-2xl font-bold tracking-[-0.02em] leading-[1.18] text-[#FFFFFF] max-w-2xl"
            >
              Digital disciplines built for modern impact
            </motion.h3>
            <motion.p
              initial={animations.sectionAnimations ? { opacity: 0, y: 10 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.48, delay: 0.08, ease: EASE }}
              className="mt-3.5 text-[15px] sm:text-base text-[#FFFFFF]/68 max-w-2xl leading-[1.68]"
            >
              Every skill combines creative storytelling with technical discipline across motion, visual identity, and web design.
            </motion.p>
          </div>

          {/* Electric Lime Segmented Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter skills by discipline"
            className="flex flex-wrap items-center gap-1 border border-[#B8FF00]/28 bg-[#000000] p-1 shrink-0 self-start lg:self-auto"
          >
            {SKILL_FILTERS.map((filterLabel) => {
              const isSelected = activeFilter === filterLabel;
              return (
                <MagneticButton
                  key={filterLabel}
                  strength={3}
                  enabled={animations.hoverEffects}
                  onClick={() => setActiveFilter(filterLabel)}
                  className={`relative inline-flex items-center gap-2 font-mono text-xs tracking-[0.08em] px-4 py-2 transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] ${
                    isSelected
                      ? 'text-[#000000] font-semibold'
                      : 'text-[#FFFFFF]/68 hover:text-[#B8FF00]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="skills-tab-pill"
                      transition={{ duration: 0.3, ease: EASE }}
                      aria-hidden="true"
                      className="absolute inset-0 -z-0 bg-[#B8FF00] shadow-[0_0_18px_-6px_rgba(184,255,0,0.65)]"
                    />
                  )}
                  <span className="relative z-10">{filterLabel}</span>
                </MagneticButton>
              );
            })}
          </div>
        </div>

        {/* Staggered Skill Rows */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeFilter}
            initial={animations.sectionAnimations ? { opacity: 0, y: 8 } : false}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="divide-y divide-[#B8FF00]/14"
          >
            {filtered.map((skill, idx) => (
              <motion.div
                key={skill.id}
                initial={animations.sectionAnimations ? { opacity: 0, y: 12 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.44,
                  delay: Math.min(idx * 0.045, 0.28),
                  ease: EASE,
                }}
                className="group relative px-5 sm:px-10 lg:px-16 py-7 sm:py-8 bg-[#000000] hover:bg-[#B8FF00]/[0.04] transition-colors duration-250"
              >
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 items-start md:items-center gap-4 md:gap-6">
                  <div className="md:col-span-4 flex items-center gap-4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1">
                    <span className="font-mono text-xs text-[#B8FF00]/65 group-hover:text-[#B8FF00] transition-colors tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span
                      aria-hidden="true"
                      className="hidden sm:inline-block w-3 h-px bg-[#B8FF00]/40 group-hover:w-6 group-hover:bg-[#B8FF00] transition-[width,background-color] duration-250"
                    />
                    <h4 className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#FFFFFF] group-hover:text-[#B8FF00] transition-colors">
                      {skill.name}
                    </h4>
                  </div>

                  <p className="md:col-span-4 text-[15px] text-[#FFFFFF]/68 group-hover:text-[#FFFFFF]/90 transition-colors leading-[1.65]">
                    {skill.detail}
                  </p>

                  {/* Horizontal Lime Progress Bar */}
                  <div className="md:col-span-2 hidden sm:block">
                    <div className="h-[2px] w-full bg-[#B8FF00]/16 overflow-hidden">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: inView ? skill.proficiency / 100 : 0 }}
                        transition={{
                          duration: 0.85,
                          delay: 0.1 + Math.min(idx * 0.04, 0.25),
                          ease: EASE,
                        }}
                        className="h-full bg-[#B8FF00]/75 group-hover:bg-[#B8FF00] transition-colors duration-250 origin-left"
                      />
                    </div>
                  </div>

                  {/* Circular Gauge + Percentage */}
                  <div className="md:col-span-2 flex md:justify-end items-center gap-3">
                    <CircularGauge
                      proficiency={skill.proficiency}
                      active={inView}
                      delay={0.08 + Math.min(idx * 0.04, 0.25)}
                    />
                    <span className="font-mono text-base sm:text-lg font-medium text-[#B8FF00] tabular-nums">
                      <AnimatedPercent target={skill.proficiency} active={inView} />
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
