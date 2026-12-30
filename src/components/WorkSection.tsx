import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, ArrowUpRight, Play, X } from 'lucide-react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import type { AnimationConfig, ProjectItem } from '../types/portfolio.ts';
import { SafeImage } from './SafeImage.tsx';
import { TiltSurface } from './TiltSurface.tsx';
import { MagneticButton } from './MagneticButton.tsx';
import { SectionHeaderBanner } from './SectionHeaderBanner.tsx';

interface WorkSectionProps {
  projects: ProjectItem[];
  animations: AnimationConfig;
  onHoverProject: (label: string | null) => void;
}

type WorkFilter = 'All' | 'Video' | 'Design' | 'Posters' | 'Thumbnails' | 'Web';
const WORK_FILTERS: WorkFilter[] = ['All', 'Video', 'Design', 'Posters', 'Thumbnails', 'Web'];
const EASE = [0.16, 1, 0.3, 1] as const;

function getSafeHref(url: string): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

interface ProjectSceneProps {
  project: ProjectItem;
  index: number;
  animations: AnimationConfig;
  modalOpen: boolean;
  onSelect: (project: ProjectItem) => void;
  onHoverProject: (label: string | null) => void;
}

function ProjectScene({
  project,
  index,
  animations,
  modalOpen,
  onSelect,
  onHoverProject,
}: ProjectSceneProps) {
  const articleRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const isNearViewport = useInView(articleRef, { margin: '0px 0px 0px 0px', amount: 0.25 });

  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (isNearViewport && !modalOpen) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [isNearViewport, modalOpen]);

  return (
    <motion.article
      ref={articleRef}
      initial={animations.sectionAnimations ? { opacity: 0, y: 18, scale: 0.985 } : false}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.48, delay: Math.min(index * 0.06, 0.24), ease: EASE }}
      onMouseEnter={() => onHoverProject(project.videoUrl ? 'Watch' : 'View')}
      onMouseLeave={() => onHoverProject(null)}
      onClick={() => {
        onHoverProject(null);
        onSelect(project);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(project);
        }
      }}
      className="group relative flex flex-col border border-[#B8FF00]/18 bg-[#000000] transition-[border-color,box-shadow,transform,background-color] duration-250 hover:border-[#B8FF00] hover:shadow-[0_0_26px_-14px_rgba(184,255,0,0.42)] hover:-translate-y-1 cursor-pointer focus-visible:outline-none overflow-hidden"
    >
      <div className="flex flex-col h-full">
        {/* Compact Visual Media Stage */}
        <TiltSurface
          maxTilt={2}
          magneticShift={4}
          enabled={animations.hoverEffects}
          cursorType="project"
          className="relative overflow-hidden bg-[#000000] h-[220px] sm:h-[250px] flex items-center justify-center p-3.5 sm:p-4 border-b border-[#B8FF00]/16"
        >
          {project.videoUrl ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'radial-gradient(300px circle at 50% 50%, rgba(184, 255, 0, 0.1), transparent 68%)',
                }}
              />
              <video
                ref={videoRef}
                src={project.videoUrl}
                poster={project.imageUrl || undefined}
                loop
                muted
                playsInline
                preload="metadata"
                className="relative z-10 max-h-[192px] sm:max-h-[218px] w-auto max-w-full object-contain border border-[#B8FF00]/26 transition-[transform,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03] group-hover:border-[#B8FF00]"
              />
            </>
          ) : (
            <SafeImage
              src={project.imageUrl}
              alt={project.title}
              className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
              fallbackLabel={project.title}
              fallbackIndex={project.number}
            />
          )}

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#000000]/60 via-transparent to-transparent z-10"
          />

          <div className="absolute top-3 left-3 z-20 flex items-center gap-2 font-mono text-[10px] tracking-[0.14em]">
            <span className="bg-[#000000] border border-[#B8FF00]/50 group-hover:bg-[#B8FF00] group-hover:text-[#000000] group-hover:border-[#B8FF00] px-2 py-0.5 text-[#B8FF00] transition-colors tabular-nums">
              {project.number}
            </span>
            {project.featured && (
              <span className="text-[10px] font-mono text-[#FFFFFF]/80">Featured</span>
            )}
          </div>

          {project.videoUrl && (
            <div className="absolute bottom-3 right-3 z-20 inline-flex items-center gap-1.5 bg-[#000000] border border-[#B8FF00]/50 group-hover:bg-[#B8FF00] group-hover:text-[#000000] group-hover:border-[#B8FF00] px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.08em] text-[#B8FF00] transition-colors">
              <Play className="w-2.5 h-2.5" />
              <span>Play</span>
            </div>
          )}
        </TiltSurface>

        {/* Compact Card Metadata */}
        <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-[#000000]">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3 font-mono text-[10px] tracking-[0.12em] text-[#B8FF00]/70">
              <span className="truncate">{project.category}</span>
              <span className="tabular-nums shrink-0 text-[#FFFFFF]/50">{project.year}</span>
            </div>

            <h3 className="font-display text-lg sm:text-xl font-bold tracking-[-0.02em] leading-[1.2] text-[#FFFFFF] group-hover:text-[#B8FF00] transition-colors duration-250">
              {project.title}
            </h3>

            <p className="text-sm leading-[1.6] text-[#FFFFFF]/70 line-clamp-2">
              {project.description}
            </p>
          </div>

          <div className="pt-4 border-t border-[#B8FF00]/14 flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] tracking-[0.08em] text-[#FFFFFF]/50 truncate">
              {project.role}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold tracking-[0.1em] text-[#B8FF00] whitespace-nowrap shrink-0">
              <span>View</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </div>
    </motion.article>
  );
}

export function WorkSection({ projects, animations, onHoverProject }: WorkSectionProps) {
  const [selectedProject, setSelectedProject] = useState<ProjectItem | null>(null);
  const [filter, setFilter] = useState<WorkFilter>('All');

  useEffect(() => {
    if (!selectedProject) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedProject(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [selectedProject]);

  const filteredProjects = useMemo(() => {
    if (filter === 'All') return projects;
    if (filter === 'Video') {
      return projects.filter(
        (p) => Boolean(p.videoUrl) || /video|cinema|animation|reel|film/i.test(p.category)
      );
    }
    const pattern = new RegExp(filter.replace(/s$/i, ''), 'i');
    return projects.filter((p) => pattern.test(p.category));
  }, [projects, filter]);

  return (
    <section
      id="work"
      className="scroll-mt-16 border-b border-[#B8FF00]/16 bg-[#000000]"
    >
      <div className="max-w-[1440px] mx-auto">
        <SectionHeaderBanner
          title="Projects"
          subtitle="Selected Works"
          indexLabel="05 / 06"
          animations={animations}
        />

        <div className="px-5 sm:px-10 lg:px-16 py-10 sm:py-14 border-b border-[#B8FF00]/16 flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div>
            <motion.h3
              initial={animations.sectionAnimations ? { opacity: 0, y: 14 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.5, ease: EASE }}
              className="font-display text-lg sm:text-xl lg:text-2xl font-bold tracking-[-0.02em] leading-[1.18] text-[#FFFFFF]"
            >
              Selected creative works &amp; digital builds
            </motion.h3>
            <motion.p
              initial={animations.sectionAnimations ? { opacity: 0 } : false}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.45, delay: 0.08, ease: EASE }}
              className="mt-3 font-mono text-[11px] tracking-[0.14em] text-[#B8FF00]/75 tabular-nums"
            >
              {String(filteredProjects.length).padStart(2, '0')} Works in Archive
            </motion.p>
          </div>

          {/* Electric Lime Filter Tabs */}
          <div
            role="tablist"
            aria-label="Filter projects"
            className="flex flex-wrap items-center gap-1 border border-[#B8FF00]/28 bg-[#000000] p-1 self-start lg:self-auto"
          >
            {WORK_FILTERS.map((tab) => {
              const isSelected = filter === tab;
              return (
                <MagneticButton
                  key={tab}
                  strength={3}
                  enabled={animations.hoverEffects}
                  onClick={() => setFilter(tab)}
                  className={`relative font-mono text-xs tracking-[0.08em] px-3.5 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] ${
                    isSelected
                      ? 'text-[#000000] font-semibold'
                      : 'text-[#FFFFFF]/68 hover:text-[#B8FF00]'
                  }`}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="work-tab-pill"
                      transition={{ duration: 0.3, ease: EASE }}
                      aria-hidden="true"
                      className="absolute inset-0 -z-0 bg-[#B8FF00] shadow-[0_0_18px_-6px_rgba(184,255,0,0.65)]"
                    />
                  )}
                  <span className="relative z-10">{tab}</span>
                </MagneticButton>
              );
            })}
          </div>
        </div>

        {/* Compact Responsive Project Cards Grid */}
        <AnimatePresence mode="wait">
          <motion.div
            key={filter}
            initial={animations.sectionAnimations ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: EASE }}
            className="p-5 sm:p-10 lg:p-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {filteredProjects.length > 0 ? (
              filteredProjects.map((project, idx) => (
                <ProjectScene
                  key={project.id}
                  project={project}
                  index={idx}
                  animations={animations}
                  modalOpen={Boolean(selectedProject)}
                  onSelect={setSelectedProject}
                  onHoverProject={onHoverProject}
                />
              ))
            ) : (
              <div className="col-span-full py-16 text-center border border-[#B8FF00]/16">
                <p className="font-display text-xl font-semibold text-[#FFFFFF]">
                  No {filter} projects published yet.
                </p>
                <p className="mt-2 text-sm text-[#FFFFFF]/62">
                  Switch to All or Video to browse available works, or add builds via the Admin Portal.
                </p>
                <button
                  type="button"
                  onClick={() => setFilter('All')}
                  className="mt-6 inline-flex items-center gap-2 lime-btn-primary px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.1em] cursor-pointer"
                >
                  Show All Projects
                </button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Electric Lime Screening Lightbox Modal */}
      <AnimatePresence>
        {selectedProject && (
          <motion.div
            key="project-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 z-50 bg-[#000000]/96 flex items-center justify-center p-4 sm:p-8"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-project-title"
            onClick={() => setSelectedProject(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.24, ease: EASE }}
              className="w-full max-w-4xl border border-[#B8FF00]/40 overflow-hidden max-h-[90vh] flex flex-col bg-[#000000]"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="px-6 py-4 border-b border-[#B8FF00]/20 flex items-center justify-between">
                <div className="flex items-center gap-3 font-mono text-xs tracking-[0.14em]">
                  <span className="tabular-nums text-[#B8FF00]">{selectedProject.number}</span>
                  <span className="text-[#B8FF00]/40">·</span>
                  <span className="text-[#FFFFFF]/65">{selectedProject.year}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedProject(null)}
                  aria-label="Close project preview"
                  className="p-2 text-[#B8FF00] hover:bg-[#B8FF00] hover:text-[#000000] border border-[#B8FF00]/45 transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="overflow-y-auto">
                <div className="bg-[#000000] border-b border-[#B8FF00]/20 flex items-center justify-center max-h-[60vh] p-4">
                  {selectedProject.videoUrl ? (
                    <video
                      src={selectedProject.videoUrl}
                      poster={selectedProject.imageUrl || undefined}
                      controls
                      autoPlay
                      loop
                      playsInline
                      className="max-h-[56vh] w-auto max-w-full object-contain border border-[#B8FF00]/22"
                    />
                  ) : (
                    <SafeImage
                      src={selectedProject.imageUrl}
                      alt={selectedProject.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={selectedProject.title}
                      fallbackIndex={selectedProject.number}
                    />
                  )}
                </div>

                <div className="p-6 sm:p-10 space-y-6">
                  <div>
                    <p className="font-mono text-xs tracking-[0.14em] text-[#B8FF00]">
                      {selectedProject.category}
                    </p>
                    <h3
                      id="modal-project-title"
                      className="mt-2 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFFFFF]"
                    >
                      {selectedProject.title}
                    </h3>
                  </div>

                  <p className="text-base text-[#FFFFFF]/76 leading-[1.7]">
                    {selectedProject.description}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#B8FF00]/16">
                    <div>
                      <span className="block font-mono text-[11px] tracking-[0.14em] text-[#B8FF00]/70">
                        Studio
                      </span>
                      <span className="mt-1 block text-sm text-[#FFFFFF]">
                        {selectedProject.role}
                      </span>
                    </div>
                    <div>
                      <span className="block font-mono text-[11px] tracking-[0.14em] text-[#B8FF00]/70">
                        Format
                      </span>
                      <span className="mt-1 block text-sm text-[#FFFFFF]">
                        {selectedProject.stack}
                      </span>
                    </div>
                  </div>

                  {getSafeHref(selectedProject.projectUrl) && (
                    <div className="pt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#B8FF00]/16">
                      <span className="font-mono text-xs text-[#FFFFFF]/55 truncate max-w-md">
                        {selectedProject.projectUrl}
                      </span>

                      <MagneticButton
                        href={getSafeHref(selectedProject.projectUrl)}
                        target="_blank"
                        rel="noopener noreferrer"
                        enabled={animations.hoverEffects}
                        className="inline-flex items-center gap-2 lime-btn-primary font-mono text-xs font-semibold tracking-[0.1em] px-5 py-3 whitespace-nowrap"
                      >
                        <span>Visit Live Project</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </MagneticButton>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
