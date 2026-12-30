import { useEffect, useRef } from 'react';
import { motion, useInView } from 'motion/react';
import type { AnimationConfig, PortfolioData } from '../types/portfolio.ts';
import { SectionHeaderBanner } from './SectionHeaderBanner.tsx';

interface AboutSectionProps {
  about: PortfolioData['about'];
  animations: AnimationConfig;
}

const EASE = [0.16, 1, 0.3, 1] as const;

function AnimatedStatValue({ value, active }: { value: string; active: boolean }) {
  const spanRef = useRef<HTMLSpanElement>(null);
  const match = value.match(/^(\d+)(.*)$/);

  useEffect(() => {
    const el = spanRef.current;
    if (!el) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!active || !match || prefersReduced) {
      el.textContent = value;
      return;
    }
    const target = Number(match[1]);
    const suffix = match[2] || '';
    const duration = 700;
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = `${Math.round(target * eased)}${suffix}`;
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, value]);

  return <span ref={spanRef}>{match ? `0${match[2]}` : value}</span>;
}

export function AboutSection({ about, animations }: AboutSectionProps) {
  const statsRef = useRef<HTMLDivElement>(null);
  const statsInView = useInView(statsRef, { once: true, amount: 'some' });

  return (
    <section
      id="about"
      className="relative scroll-mt-16 border-b border-[#B8FF00]/16 bg-[#000000]"
    >
      <div className="relative z-10 max-w-[1440px] mx-auto">
        <SectionHeaderBanner
          title="About Sahal"
          subtitle="Profile & Story"
          indexLabel="02 / 06"
          animations={animations}
        />

        <div className="border-b border-[#B8FF00]/16">
          <div className="px-5 py-12 sm:p-12 lg:p-16 xl:p-20 flex flex-col justify-between gap-10 lg:gap-12 bg-[#000000]">
            <motion.p
              initial={animations.sectionAnimations ? { opacity: 0, y: 16 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.56, delay: 0.06, ease: EASE }}
              className="text-lg sm:text-xl leading-[1.7] text-[#FFFFFF]/84 max-w-3xl"
            >
              {about.description}
            </motion.p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 border-t border-[#B8FF00]/16">
              {about.infoBlocks.map((block, idx) => (
                <motion.div
                  key={block.id}
                  initial={
                    animations.sectionAnimations ? { opacity: 0, y: 14, scale: 0.99 } : false
                  }
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 'some' }}
                  transition={{ duration: 0.48, delay: 0.06 + idx * 0.06, ease: EASE }}
                  className="group py-7 border-b border-[#B8FF00]/16 flex flex-col gap-2 hover:bg-[#B8FF00]/[0.04] px-4 -mx-4 transition-colors duration-250"
                >
                  <span className="font-mono text-xs tracking-[0.14em] text-[#B8FF00]/72 group-hover:text-[#B8FF00] transition-colors">
                    {block.label}
                  </span>
                  <span
                    className={`text-[15px] leading-[1.7] ${
                      block.accent ? 'text-[#B8FF00] font-semibold' : 'text-[#FFFFFF]/80'
                    }`}
                  >
                    {block.value}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        {/* Count-Up Statistics Row */}
        <div
          ref={statsRef}
          className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#B8FF00]/16"
        >
          {about.stats.map((stat, idx) => (
            <motion.div
              key={stat.id}
              initial={
                animations.sectionAnimations ? { opacity: 0, y: 16, scale: 0.985 } : false
              }
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.5, delay: idx * 0.08, ease: EASE }}
              className="group px-5 py-9 sm:p-10 lg:p-14 flex items-baseline justify-between gap-4 hover:bg-[#B8FF00]/[0.05] transition-colors duration-250"
            >
              <span className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#B8FF00] tabular-nums">
                <AnimatedStatValue value={stat.value} active={statsInView} />
              </span>
              <span className="font-mono text-xs tracking-[0.14em] text-[#FFFFFF]/60 group-hover:text-[#FFFFFF] transition-colors">
                {stat.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
