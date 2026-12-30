import { motion } from 'motion/react';

interface BrandMarkProps {
  size?: 'sm' | 'md' | 'lg';
  animateReveal?: boolean;
  revealDelay?: number;
  hoverGlow?: boolean;
  className?: string;
}

const EASE = [0.16, 1, 0.3, 1] as const;

const SIZE_CLASSES: Record<NonNullable<BrandMarkProps['size']>, string> = {
  sm: 'w-10 h-10 p-2',
  md: 'w-11 h-11 p-2.5',
  lg: 'w-20 h-20 sm:w-24 sm:h-24 p-4 sm:p-5',
};

export function BrandMark({
  size = 'sm',
  animateReveal = false,
  revealDelay = 0.08,
  hoverGlow = true,
  className = '',
}: BrandMarkProps) {
  return (
    <div
      className={`group relative inline-flex items-center justify-center bg-[#000000] border border-[#B8FF00]/65 select-none transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        hoverGlow
          ? 'hover:bg-[#B8FF00] hover:border-[#B8FF00] hover:shadow-[0_0_22px_-6px_rgba(184,255,0,0.65)] hover:scale-[1.04]'
          : ''
      } ${SIZE_CLASSES[size]} ${className}`}
    >
      <motion.svg
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        initial={animateReveal ? { opacity: 0, scale: 0.95 } : false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{
          duration: 0.42,
          delay: animateReveal ? revealDelay : 0,
          ease: EASE,
        }}
        className="w-full h-full block"
      >
        <polygon
          points="14,25 26.5,25 34.1,54.2 44,25 56,25 65.9,54.2 73.5,25 86,25 73,75 61,75 50,42.7 39,75 27,75"
          className="fill-[#B8FF00] transition-colors duration-200 group-hover:fill-[#000000]"
        />
      </motion.svg>
    </div>
  );
}
