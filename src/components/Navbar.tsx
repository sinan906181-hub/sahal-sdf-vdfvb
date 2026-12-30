import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { NavSectionItem } from '../types/portfolio.ts';
import { MagneticButton } from './MagneticButton.tsx';

interface NavbarProps {
  brandName: string;
  navigation: NavSectionItem[];
  activeSection: string;
  hoverEffects: boolean;
  introActive?: boolean;
  onNavigate: (sectionId: string) => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

export function Navbar({
  brandName,
  navigation,
  activeSection,
  hoverEffects,
  introActive = false,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const visibleItems = navigation.filter((item) => item.enabled);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        const next = window.scrollY > 24;
        setScrolled((prev) => (prev === next ? prev : next));
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={introActive ? { opacity: 0, y: -8 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.48, ease: EASE }}
        className={`sticky top-0 z-40 w-full border-b bg-[#000000] transition-[border-color] duration-200 ${
          scrolled
            ? 'border-[#B8FF00]/30'
            : 'border-[#B8FF00]/14'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-5 sm:px-10 lg:px-14 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Circular Brand Portrait Avatar */}
          <a
            href="#home"
            aria-label={`${brandName} — Back to top`}
            onClick={(e) => {
              e.preventDefault();
              handleLinkClick('home');
            }}
            className="inline-flex items-center shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#B8FF00]"
          >
            <div
              className={`relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#000000] border border-[#B8FF00]/55 overflow-hidden select-none transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                hoverEffects
                  ? 'hover:scale-[1.06] hover:border-[#B8FF00]'
                  : ''
              }`}
            >
              <img
                src="/assets/aistudio/image__1__bbe1b593.png"
                alt={brandName}
                className="w-full h-full object-cover object-[51%_40%] origin-[51%_40%] scale-[1.9] block"
              />
            </div>
          </a>

          {/* Zone 2: Minimal Nav Links with animated Electric Lime underline */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-7 lg:gap-10">
            {visibleItems.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  className={`group relative font-mono text-xs tracking-[0.14em] transition-colors duration-200 whitespace-nowrap shrink-0 py-2 ${
                    isActive
                      ? 'text-[#B8FF00]'
                      : 'text-[#FFFFFF]/65 hover:text-[#B8FF00]'
                  }`}
                >
                  <span>{item.label}</span>
                  {!isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0.5 h-px bg-[#B8FF00] origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    />
                  )}
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ duration: 0.34, ease: EASE }}
                      aria-hidden="true"
                      className="absolute left-0 right-0 bottom-0.5 h-[1.5px] bg-[#B8FF00] shadow-[0_0_8px_rgba(184,255,0,0.75)]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action & Mobile Drawer Trigger */}
          <div className="flex items-center gap-3 shrink-0">
            <MagneticButton
              href="#contact"
              strength={4}
              enabled={hoverEffects}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick('contact');
              }}
              className="hidden md:inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.1em] px-5 py-2.5 lime-btn-primary whitespace-nowrap shrink-0"
            >
              <span>Let&apos;s Talk</span>
            </MagneticButton>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center gap-2 font-mono text-xs tracking-[0.12em] px-4 py-2 lime-btn-secondary whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <span>{mobileOpen ? 'Close' : 'Menu'}</span>
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </motion.header>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="fixed inset-x-0 top-16 h-[calc(100dvh-4rem)] z-30 border-t border-[#B8FF00]/24 bg-[#000000] md:hidden flex flex-col justify-between p-6 overflow-y-auto"
          >
            <nav
              aria-label="Mobile"
              className="flex flex-col divide-y divide-[#B8FF00]/16 border-y border-[#B8FF00]/16"
            >
              {visibleItems.map((item, idx) => {
                const isActive = activeSection === item.id;
                return (
                  <motion.a
                    key={item.id}
                    href={`#${item.id}`}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.04, duration: 0.32, ease: EASE }}
                    onClick={(e) => {
                      e.preventDefault();
                      handleLinkClick(item.id);
                    }}
                    className="flex items-center justify-between py-4 min-h-[54px] group"
                  >
                    <span
                      className={`font-display text-2xl font-bold tracking-tight transition-transform duration-200 group-hover:translate-x-1 ${
                        isActive ? 'text-[#B8FF00]' : 'text-[#FFFFFF]/75 group-hover:text-[#B8FF00]'
                      }`}
                    >
                      {item.label}
                    </span>
                    <span className="font-mono text-xs text-[#B8FF00]/65 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                  </motion.a>
                );
              })}
            </nav>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-6 font-mono text-xs tracking-[0.1em] text-[#FFFFFF]/55">
              <span>Remote Studio</span>
              <span className="text-[#B8FF00]">Available Worldwide · 2026</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
