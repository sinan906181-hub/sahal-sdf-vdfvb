import { useCallback, useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { DEFAULT_PORTFOLIO_DATA } from './data/defaultPortfolio.ts';
import type { PortfolioData, SectionKey } from './types/portfolio.ts';
import { useGlobalMouseVars } from './hooks/useMouseEngine.ts';
import { CinematicIntro } from './components/CinematicIntro.tsx';
import { Navbar } from './components/Navbar.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { AboutSection } from './components/AboutSection.tsx';
import { SkillsSection } from './components/SkillsSection.tsx';
import { ServicesSection } from './components/ServicesSection.tsx';
import { WorkSection } from './components/WorkSection.tsx';
import { ContactSection } from './components/ContactSection.tsx';
import { EditorialCursor } from './components/EditorialCursor.tsx';
import { InteractiveMouseBackdrop } from './components/InteractiveMouseBackdrop.tsx';
import { ScrollProgressRail } from './components/ScrollProgressRail.tsx';
import { AdminPortal } from './components/AdminPortal.tsx';
import { apiUrl, parseJsonSafe } from './lib/api.ts';

export default function App() {
  const [portfolio, setPortfolio] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [previewDraft, setPreviewDraft] = useState<PortfolioData | null>(null);
  const [activeSection, setActiveSection] = useState<SectionKey>('home');
  const [cursorLabel, setCursorLabel] = useState<string | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [introDone, setIntroDone] = useState(false);

  const activeData = previewDraft || portfolio;
  const showIntro = activeData.animations.introEnabled && !introDone;

  useGlobalMouseVars(activeData.animations.hoverEffects);

  // Load persisted portfolio from backend
  useEffect(() => {
    fetch(apiUrl('/api/portfolio'), { cache: 'no-store' })
      .then((res) => (res.ok ? parseJsonSafe<PortfolioData>(res) : null))
      .then((data: PortfolioData | null) => {
        if (data && data.hero && Array.isArray(data.projects)) {
          setPortfolio(data);
        }
      })
      .catch(() => {
        // Keep initial default data if backend is temporarily unreachable
      });
  }, []);

  // Sync Website Settings (Title, SEO meta, Favicon)
  useEffect(() => {
    const { settings } = activeData;
    if (settings?.websiteTitle) {
      document.title = settings.websiteTitle;
    }

    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector(selector);
      if (el && content) {
        el.setAttribute('content', content);
      }
    };

    setMeta('meta[name="description"]', settings.seoDescription);
    setMeta('meta[property="og:title"]', settings.seoTitle);
    setMeta('meta[property="og:description"]', settings.seoDescription);

    if (settings.socialPreviewImage) {
      let ogImg = document.querySelector('meta[property="og:image"]');
      if (!ogImg) {
        ogImg = document.createElement('meta');
        ogImg.setAttribute('property', 'og:image');
        document.head.appendChild(ogImg);
      }
      ogImg.setAttribute('content', settings.socialPreviewImage);
    }

    if (settings.faviconUrl) {
      let link = document.querySelector('link[rel="icon"]');
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', 'icon');
        document.head.appendChild(link);
      }
      link.setAttribute('href', settings.faviconUrl);
    }
  }, [activeData]);

  // Keyboard shortcut: CTRL + SHIFT + E (or CMD + SHIFT + E) opens separate Admin Portal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isToggleShortcut =
        (e.ctrlKey || e.metaKey) &&
        e.shiftKey &&
        !e.altKey &&
        !e.repeat &&
        (e.code === 'KeyE' || e.key.toLowerCase() === 'e');

      if (isToggleShortcut) {
        e.preventDefault();
        e.stopPropagation();
        setAdminOpen((prev) => !prev);
      } else if (e.key === 'Escape' && adminOpen) {
        e.preventDefault();
        setAdminOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [adminOpen]);

  // Scroll spy across enabled sections via IntersectionObserver (zero layout thrash)
  useEffect(() => {
    const enabledIds = activeData.navigation.filter((n) => n.enabled).map((n) => n.id);
    if (enabledIds.length === 0) return;

    const visibleRatios = new Map<string, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          visibleRatios.set(entry.target.id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }
        let bestId: SectionKey | null = null;
        let bestRatio = 0;
        for (const id of enabledIds) {
          const ratio = visibleRatios.get(id) ?? 0;
          if (ratio > bestRatio) {
            bestRatio = ratio;
            bestId = id;
          }
        }
        if (bestId) {
          setActiveSection((prev) => (prev === bestId ? prev : bestId));
        }
      },
      {
        rootMargin: '-18% 0px -45% 0px',
        threshold: [0, 0.15, 0.35, 0.6, 0.85],
      }
    );

    for (const id of enabledIds) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [activeData.navigation]);

  const handleNavigate = useCallback((sectionId: string) => {
    const target = document.getElementById(sectionId);
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const themeVars: React.CSSProperties = {
    ['--accent' as string]: activeData.theme.accentColor,
    ['--bg-base' as string]: activeData.theme.backgroundColor,
    ['--bg-surface' as string]: activeData.theme.surfaceColor,
    ['--text-primary' as string]: activeData.theme.textColor,
    ['--glow-alpha' as string]: (activeData.theme.glowIntensity / 100) * 0.22,
    backgroundColor: activeData.theme.backgroundColor,
    color: activeData.theme.textColor,
  };

  const renderSection = (key: SectionKey) => {
    switch (key) {
      case 'home':
        return (
          <HeroSection
            key="home"
            hero={activeData.hero}
            theme={activeData.theme}
            animations={activeData.animations}
            introActive={showIntro}
            onNavigateSection={handleNavigate}
          />
        );
      case 'about':
        return (
          <AboutSection
            key="about"
            about={activeData.about}
            animations={activeData.animations}
          />
        );
      case 'skills':
        return (
          <SkillsSection
            key="skills"
            skills={activeData.skills}
            animations={activeData.animations}
          />
        );
      case 'services':
        return (
          <ServicesSection
            key="services"
            services={activeData.services}
            animations={activeData.animations}
            onInquire={() => handleNavigate('contact')}
          />
        );
      case 'work':
        if (activeData.projects.length === 0) {
          return null;
        }
        return (
          <WorkSection
            key="work"
            projects={activeData.projects}
            animations={activeData.animations}
            onHoverProject={setCursorLabel}
          />
        );
      case 'contact':
        return (
          <ContactSection
            key="contact"
            brandName={activeData.brandName}
            contact={activeData.contact}
            navigation={activeData.navigation}
            footerText={activeData.settings.footerText}
            animations={activeData.animations}
            onNavigate={handleNavigate}
          />
        );
      default:
        return null;
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen relative" style={themeVars}>
        {showIntro && (
          <CinematicIntro
            fullName={activeData.brandName}
            onComplete={() => setIntroDone(true)}
          />
        )}

        <ScrollProgressRail />
        <InteractiveMouseBackdrop enabled={activeData.animations.hoverEffects} />
        <EditorialCursor
          overrideLabel={cursorLabel}
          enabled={activeData.animations.hoverEffects}
        />
        <Navbar
          brandName={activeData.brandName}
          navigation={activeData.navigation}
          activeSection={activeSection}
          hoverEffects={activeData.animations.hoverEffects}
          introActive={showIntro}
          onNavigate={handleNavigate}
        />
        <main className="relative z-10 overflow-x-clip">
          {activeData.navigation
            .filter((item) => item.enabled)
            .map((item) => renderSection(item.id))}
        </main>

        {previewDraft && !adminOpen && (
          <div className="fixed bottom-5 right-5 z-40 flex items-center gap-3 border border-[#B8FF00]/45 bg-[#000000] px-4 py-2.5 shadow-[0_0_24px_-10px_rgba(184,255,0,0.45)]">
            <span className="font-mono text-xs tracking-[0.12em] text-[#B8FF00]">
              Live Draft Preview
            </span>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="lime-btn-primary font-mono text-xs font-semibold px-3 py-1.5 cursor-pointer"
            >
              Return to Admin
            </button>
          </div>
        )}

        <AdminPortal
          isOpen={adminOpen}
          data={previewDraft || portfolio}
          onClose={() => {
            setAdminOpen(false);
            setPreviewDraft(null);
          }}
          onDataUpdated={(updated) => {
            setPortfolio(updated);
            setPreviewDraft(null);
          }}
          onPreviewLive={(draft) => {
            setPreviewDraft(draft);
            setAdminOpen(false);
          }}
        />
      </div>
    </MotionConfig>
  );
}
