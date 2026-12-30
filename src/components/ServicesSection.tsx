import {
  ArrowUpRight,
  Code2,
  Cpu,
  Film,
  Globe,
  Layers,
  Layout,
  Palette,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { AnimationConfig, ServiceIconKey, ServiceItem } from '../types/portfolio.ts';
import { TiltSurface } from './TiltSurface.tsx';
import { SectionHeaderBanner } from './SectionHeaderBanner.tsx';

interface ServicesSectionProps {
  services: ServiceItem[];
  animations: AnimationConfig;
  onInquire: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const ICON_MAP: Record<ServiceIconKey, typeof Code2> = {
  code: Code2,
  layout: Layout,
  palette: Palette,
  film: Film,
  sparkles: Sparkles,
  cpu: Cpu,
  globe: Globe,
  layers: Layers,
};

export function ServicesSection({ services, animations, onInquire }: ServicesSectionProps) {
  return (
    <section
      id="services"
      className="scroll-mt-16 border-b border-[#B8FF00]/16 bg-[#000000]"
    >
      <div className="max-w-[1440px] mx-auto">
        <SectionHeaderBanner
          title="Services"
          subtitle="SAHAL Studio Environment"
          indexLabel="04 / 06"
          animations={animations}
        />

        {/* Editorial Header */}
        <div className="px-5 sm:px-10 lg:px-16 py-10 sm:py-16 border-b border-[#B8FF00]/16 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-end">
          <motion.div
            initial={animations.sectionAnimations ? { opacity: 0, y: 14 } : false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.5, ease: EASE }}
            className="lg:col-span-8"
          >
            <h3 className="font-display text-lg sm:text-xl lg:text-2xl font-bold tracking-[-0.02em] leading-[1.18] text-[#FFFFFF]">
              Tailored creative solutions from concept to launch
            </h3>
          </motion.div>
          <motion.div
            initial={animations.sectionAnimations ? { opacity: 0, y: 10 } : false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.48, delay: 0.08, ease: EASE }}
            className="lg:col-span-4 lg:text-right"
          >
            <p className="text-[15px] sm:text-base text-[#FFFFFF]/68 leading-[1.68]">
              Structured production workflows designed for creators, brands, and teams seeking reliable quality.
            </p>
          </motion.div>
        </div>

        {/* Service Cards Grid */}
        <div className="p-5 sm:p-10 lg:p-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {services.map((service, idx) => {
            const IconComponent = ICON_MAP[service.icon] || Code2;

            return (
              <motion.div
                key={service.id}
                initial={
                  animations.sectionAnimations ? { opacity: 0, y: 20, scale: 0.98 } : false
                }
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{
                  duration: 0.52,
                  delay: Math.min(idx * 0.065, 0.32),
                  ease: EASE,
                }}
                className="flex"
              >
                <TiltSurface
                  maxTilt={2}
                  magneticShift={4}
                  enabled={animations.hoverEffects}
                  cursorType="button"
                  className="group flex-1 lime-surface p-7 sm:p-9 flex flex-col justify-between min-h-[296px] hover:-translate-y-1 cursor-pointer"
                >
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={onInquire}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onInquire();
                      }
                    }}
                    className="flex flex-col justify-between h-full focus-visible:outline-none"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs tracking-[0.14em] tabular-nums text-[#B8FF00]/72 group-hover:text-[#B8FF00] transition-colors">
                          {service.number}
                        </span>
                        <IconComponent className="w-4 h-4 text-[#B8FF00]/78 group-hover:text-[#B8FF00] transition-colors duration-250" />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#B8FF00]/65 group-hover:text-[#B8FF00] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-[transform,color] duration-200" />
                    </div>

                    <div className="my-8 space-y-3">
                      <h4 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#FFFFFF] group-hover:text-[#B8FF00] transition-colors duration-250">
                        {service.title}
                      </h4>
                      <p className="text-[15px] text-[#FFFFFF]/68 group-hover:text-[#FFFFFF]/88 transition-colors leading-[1.68]">
                        {service.description}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-[#B8FF00]/16 flex items-center justify-between font-mono text-[11px] tracking-[0.08em] text-[#B8FF00]/65 group-hover:text-[#B8FF00] transition-colors">
                      <span>{service.deliverable}</span>
                    </div>
                  </div>
                </TiltSurface>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
