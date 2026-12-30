import { useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import type { AnimationConfig, PortfolioData, ThemeConfig } from '../types/portfolio.ts';
import { SafeImage } from './SafeImage.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { LabelReveal, LetterReveal, WordStaggerReveal } from './TextMotion.tsx';

interface HeroSectionProps {
  hero: PortfolioData['hero'];
  theme: ThemeConfig;
  animations: AnimationConfig;
  introActive?: boolean;
  onNavigateSection: (sectionId: string) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

function getSafeHref(url: string): string {
  const trimmed = url.trim();
  if (trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return trimmed;
    }
    return '#work';
  } catch {
    return '#work';
  }
}

export function HeroSection({
  hero,
  animations,
  introActive = false,
  onNavigateSection,
}: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const portraitParallaxRef = useRef<HTMLDivElement>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const portraitScrollY = useTransform(
    scrollYProgress,
    [0, 1],
    animations.scrollAnimations ? [0, -32] : [0, 0]
  );
  const gridScrollY = useTransform(
    scrollYProgress,
    [0, 1],
    animations.scrollAnimations ? [0, 46] : [0, 0]
  );

  const bgClass = hero.backgroundStyle === 'grid' ? 'grid-backdrop' : '';
  const safeCta = getSafeHref(hero.ctaUrl || '#work');
  const shouldAnimate = animations.sectionAnimations && !introActive;

  const handleCtaClick = (e: React.MouseEvent<HTMLElement>) => {
    if (safeCta.startsWith('#')) {
      e.preventDefault();
      onNavigateSection(safeCta.slice(1));
    }
  };

  const portraitRectRef = useRef<DOMRect | null>(null);
  const portraitRafRef = useRef<number>(0);

  const canParallax = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches;

  const handlePortraitEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!animations.hoverEffects || !canParallax()) {
      portraitRectRef.current = null;
      return;
    }
    portraitRectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const handlePortraitMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = portraitRectRef.current;
    const el = portraitParallaxRef.current;
    if (!animations.hoverEffects || !rect || !el) return;

    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    if (portraitRafRef.current) cancelAnimationFrame(portraitRafRef.current);
    portraitRafRef.current = requestAnimationFrame(() => {
      portraitRafRef.current = 0;
      el.style.transform = `translate3d(${(nx * 10).toFixed(1)}px, ${(ny * 10).toFixed(
        1
      )}px, 0) scale(1.03)`;
    });
  };

  const handlePortraitLeave = () => {
    portraitRectRef.current = null;
    if (portraitRafRef.current) {
      cancelAnimationFrame(portraitRafRef.current);
      portraitRafRef.current = 0;
    }
    if (portraitParallaxRef.current) {
      portraitParallaxRef.current.style.transform = 'translate3d(0px, 0px, 0px) scale(1)';
    }
  };

  return (
    <section
      ref={sectionRef}
      id="home"
      className="relative scroll-mt-16 border-b border-[#B8FF00]/16 overflow-x-clip bg-[#000000]"
    >
      {/* Subtle Electric Lime architectural grid parallax */}
      <motion.div
        aria-hidden="true"
        style={{ y: gridScrollY }}
        initial={animations.sectionAnimations ? { opacity: 0 } : false}
        animate={{ opacity: 0.72 }}
        transition={{ duration: 0.8, ease: EASE }}
        className={`pointer-events-none absolute inset-0 ${bgClass}`}
      />

      {/* Minimal futuristic lime glow + geometric wireframes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(600px circle at 76% 24%, rgba(184, 255, 0, 0.08), transparent 62%), radial-gradient(500px circle at 16% 74%, rgba(184, 255, 0, 0.04), transparent 64%)',
          }}
        />
        <div className="hidden lg:block absolute top-20 right-[5%] w-24 h-24 border border-[#B8FF00]/22 rotate-12" />
        <div className="hidden lg:block absolute bottom-32 left-[3%] w-16 h-16 rounded-full border border-[#B8FF00]/20" />
        <div className="hidden md:block absolute top-[46%] left-[47%] w-6 h-6 border border-[#B8FF00]/28 rotate-45" />
      </div>

      <div className="relative z-10 max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Dramatic Typography Column */}
          <div className="lg:col-span-7 flex flex-col justify-between px-5 py-10 sm:p-12 lg:p-16 xl:p-20">
            {/* Top label row */}
            <motion.div
              initial={animations.sectionAnimations ? { opacity: 0, y: 8 } : false}
              animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
              transition={{ duration: 0.48, delay: 0.04, ease: EASE }}
              className="flex flex-wrap items-center justify-between gap-3 pb-6 border-b border-[#B8FF00]/16"
            >
              <LabelReveal
                text={hero.label}
                enabled={animations.sectionAnimations}
                mode="mount"
                ready={shouldAnimate}
                delay={0.08}
                className="font-mono text-[11px] sm:text-xs text-[#B8FF00]"
              />
              <span className="font-mono text-xs tracking-[0.18em] tabular-nums text-[#B8FF00]/65">
                01 / 06
              </span>
            </motion.div>

            {/* Primary Hierarchy */}
            <div className="py-12 sm:py-16 lg:py-20">
              <h1
                className="font-display font-extrabold tracking-[-0.04em] leading-[0.92] text-[#FFFFFF] text-[clamp(3.75rem,8.6vw,7.5rem)]"
                style={{ textShadow: '0 0 36px rgba(184, 255, 0, 0.14)' }}
              >
                <LetterReveal
                  as="span"
                  text={hero.firstName}
                  enabled={animations.sectionAnimations && hero.animationStyle !== 'none'}
                  mode="mount"
                  ready={shouldAnimate}
                  delay={0.1}
                  stagger={0.048}
                  duration={0.62}
                  blur
                  className="block"
                />
                {hero.lastName.trim() && (
                  <LetterReveal
                    as="span"
                    text={hero.lastName}
                    enabled={animations.sectionAnimations && hero.animationStyle !== 'none'}
                    mode="mount"
                    ready={shouldAnimate}
                    delay={0.1 + hero.firstName.length * 0.048 + 0.06}
                    stagger={0.045}
                    duration={0.6}
                    blur
                    className="block mt-1 text-[#B8FF00]"
                  />
                )}
              </h1>

              {/* Supporting subtitle word-by-word stagger & description */}
              <div className="mt-7 sm:mt-9 max-w-xl space-y-4">
                <p className="font-display text-lg sm:text-2xl font-semibold tracking-tight text-[#B8FF00]">
                  <WordStaggerReveal
                    text={hero.supportingText}
                    enabled={animations.sectionAnimations}
                    mode="mount"
                    ready={shouldAnimate}
                    delay={0.28}
                    stagger={0.075}
                    duration={0.48}
                  />
                </p>
                <motion.p
                  initial={animations.sectionAnimations ? { opacity: 0, y: 12 } : false}
                  animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                  transition={{ duration: 0.54, delay: 0.36, ease: EASE }}
                  className="text-[15px] sm:text-base leading-[1.74] text-[#FFFFFF]/72 max-w-lg"
                >
                  {hero.description}
                </motion.p>
              </div>

              {/* Black + Electric Lime CTA Buttons */}
              <motion.div
                initial={animations.sectionAnimations ? { opacity: 0, y: 12 } : false}
                animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
                transition={{ duration: 0.5, delay: 0.44, ease: EASE }}
                className="mt-10 sm:mt-12 flex flex-wrap items-center gap-4"
              >
                <MagneticButton
                  href={safeCta}
                  target={safeCta.startsWith('http') ? '_blank' : undefined}
                  rel={safeCta.startsWith('http') ? 'noopener noreferrer' : undefined}
                  onClick={handleCtaClick}
                  strength={4}
                  enabled={animations.hoverEffects}
                  className="group inline-flex items-center gap-2.5 lime-btn-primary font-mono text-xs font-semibold tracking-[0.1em] px-7 py-3.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[46px]"
                >
                  <span>{hero.ctaLabel}</span>
                  <ArrowRight className="w-4 h-4 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1" />
                </MagneticButton>

                <MagneticButton
                  href="#contact"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigateSection('contact');
                  }}
                  strength={4}
                  enabled={animations.hoverEffects}
                  className="inline-flex items-center gap-2 lime-btn-secondary font-mono text-xs font-medium tracking-[0.1em] px-7 py-3.5 whitespace-nowrap shrink-0 cursor-pointer min-h-[46px]"
                >
                  <span>Contact Me</span>
                </MagneticButton>
              </motion.div>

              <motion.div
                initial={animations.sectionAnimations ? { opacity: 0 } : false}
                animate={shouldAnimate ? { opacity: 1 } : { opacity: 0 }}
                transition={{ duration: 0.46, delay: 0.52, ease: EASE }}
                className="mt-8 font-mono text-xs tracking-[0.1em] text-[#FFFFFF]/52"
              >
                <span>{hero.statusText}</span>
              </motion.div>
            </div>

            <motion.div
              initial={animations.sectionAnimations ? { opacity: 0 } : false}
              animate={shouldAnimate ? { opacity: 1 } : { opacity: 0 }}
              transition={{ duration: 0.46, delay: 0.56, ease: EASE }}
              className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[#B8FF00]/16 font-mono text-xs tracking-[0.14em] text-[#B8FF00]/65"
            >
              <span>Scroll to explore</span>
              <span className="tabular-nums text-[#B8FF00]">{hero.year}</span>
            </motion.div>
          </div>

          {/* Right Portrait Column with Scroll Parallax & Subtle Lime Rim */}
          <div className="lg:col-span-5 relative flex items-center justify-center px-5 pb-12 pt-2 sm:px-10 sm:pb-14 lg:p-12 lg:border-l border-[#B8FF00]/16">
            <motion.div
              initial={animations.sectionAnimations ? { opacity: 0, y: 18, scale: 0.98 } : false}
              animate={
                shouldAnimate
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 18, scale: 0.98 }
              }
              transition={{ duration: 0.62, delay: 0.24, ease: EASE }}
              data-cursor="image"
              onMouseEnter={handlePortraitEnter}
              onMouseMove={handlePortraitMove}
              onMouseLeave={handlePortraitLeave}
              className="group relative mx-auto w-[290px] sm:w-[350px] lg:w-[400px] xl:w-[430px] aspect-[3/4] overflow-hidden border border-[#B8FF00]/32 bg-[#000000] transition-[border-color] duration-250 hover:border-[#B8FF00]"
            >
              <motion.div style={{ y: portraitScrollY }} className="absolute inset-0">
                <div
                  ref={portraitParallaxRef}
                  className="w-full h-full transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                >
                  <SafeImage
                    src={hero.portraitUrl}
                    alt="SAHAL — Portrait"
                    priority
                    className="w-full h-full object-cover object-[50%_22%]"
                    fallbackLabel={hero.firstName}
                    fallbackIndex="SAHAL — Portrait"
                  />
                </div>
              </motion.div>

              <div
                aria-hidden="true"
                className="film-grain absolute inset-0 opacity-[0.07] pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#000000]/70 via-transparent to-transparent pointer-events-none"
              />
            </motion.div>
          </div>
        </div>

        {/* Full-Width 4-Column Metric Strip */}
        <motion.div
          initial={animations.sectionAnimations ? { opacity: 0, y: 14 } : false}
          animate={shouldAnimate ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }}
          transition={{ duration: 0.54, delay: 0.5, ease: EASE }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-[#B8FF00]/16 divide-y sm:divide-y-0 sm:divide-x divide-[#B8FF00]/16 bg-[#000000]"
        >
          {[
            { value: '1 Year', label: 'Digital Craft Experience' },
            { value: '140+ Projects', label: 'Creative Projects Shipped' },
            { value: '65+ Clients', label: 'Creators & Brands Served' },
            { value: 'Multi-Discipline', label: 'Video · Design · Posters · Web' },
          ].map((metric) => (
            <div
              key={metric.value}
              className="group px-6 sm:px-8 py-6 sm:py-8 flex flex-col justify-between gap-2 hover:bg-[#B8FF00]/[0.05] transition-colors duration-250"
            >
              <span className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#B8FF00] tabular-nums">
                {metric.value}
              </span>
              <span className="font-mono text-xs tracking-[0.08em] text-[#FFFFFF]/60 group-hover:text-[#FFFFFF]/85 transition-colors">
                {metric.label}
              </span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
