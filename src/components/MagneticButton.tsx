import { useRef, type ReactNode } from 'react';

interface MagneticButtonProps {
  children: ReactNode;
  className?: string;
  strength?: number;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  href?: string;
  target?: string;
  rel?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  ariaLabel?: string;
  enabled?: boolean;
}

export function MagneticButton({
  children,
  className = '',
  strength = 4,
  onClick,
  href,
  target,
  rel,
  type = 'button',
  disabled = false,
  ariaLabel,
  enabled = true,
}: MagneticButtonProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number>(0);

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      !enabled ||
      disabled ||
      !window.matchMedia('(pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches
    ) {
      rectRef.current = null;
      return;
    }
    rectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = rectRef.current;
    const el = elRef.current;
    if (!enabled || disabled || !rect || !el) return;

    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    const capped = Math.min(strength, 5);

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      el.style.transform = `translate3d(${(relX * capped * 1.5).toFixed(2)}px, ${(
        relY *
        capped *
        1.5
      ).toFixed(2)}px, 0)`;
    });
  };

  const handleMouseLeave = () => {
    rectRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (elRef.current) {
      elRef.current.style.transform = 'translate3d(0px, 0px, 0)';
    }
  };

  return (
    <div
      ref={elRef}
      data-magnetic
      data-cursor="button"
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="inline-block transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
    >
      {href ? (
        <a
          href={href}
          target={target}
          rel={rel}
          aria-label={ariaLabel}
          onClick={onClick}
          className={`relative overflow-hidden transition-[transform,background-color,border-color,color] duration-180 ease-out active:scale-[0.98] ${className}`}
        >
          <span className="relative z-10 inline-flex items-center gap-2.5">{children}</span>
        </a>
      ) : (
        <button
          type={type}
          disabled={disabled}
          aria-label={ariaLabel}
          onClick={onClick}
          className={`relative overflow-hidden transition-[transform,background-color,border-color,color] duration-180 ease-out active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed ${className}`}
        >
          <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
        </button>
      )}
    </div>
  );
}
