import { useRef, type ReactNode } from 'react';

interface TiltSurfaceProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  magneticShift?: number;
  enabled?: boolean;
  cursorType?: 'image' | 'project' | 'button' | 'default';
}

export function TiltSurface({
  children,
  className = '',
  maxTilt = 2.2,
  magneticShift = 5,
  enabled = true,
  cursorType = 'image',
}: TiltSurfaceProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const rafRef = useRef<number>(0);

  const handleMouseEnter = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      !enabled ||
      !window.matchMedia('(pointer: fine) and (min-width: 1024px) and (prefers-reduced-motion: no-preference)').matches
    ) {
      rectRef.current = null;
      return;
    }
    rectRef.current = e.currentTarget.getBoundingClientRect();
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = rectRef.current;
    const card = cardRef.current;
    if (!enabled || !rect || !card) return;

    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    const cappedTilt = Math.min(maxTilt, 2.5);
    const rotateY = nx * cappedTilt * 2;
    const rotateX = -ny * cappedTilt * 2;
    const shiftX = nx * magneticShift;
    const shiftY = ny * magneticShift - 2;
    const sx = ((e.clientX - rect.left) / rect.width) * 100;
    const sy = ((e.clientY - rect.top) / rect.height) * 100;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = 0;
      card.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(
        2
      )}deg) rotateY(${rotateY.toFixed(2)}deg) translate3d(${shiftX.toFixed(2)}px, ${shiftY.toFixed(
        2
      )}px, 0)`;

      if (sheenRef.current) {
        sheenRef.current.style.opacity = '1';
        sheenRef.current.style.background = `radial-gradient(320px circle at ${sx}% ${sy}%, rgba(184, 255, 0, 0.08), transparent 65%)`;
      }
    });
  };

  const handleMouseLeave = () => {
    rectRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (cardRef.current) {
      cardRef.current.style.transform =
        'perspective(1200px) rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
    }
    if (sheenRef.current) {
      sheenRef.current.style.opacity = '0';
    }
  };

  return (
    <div
      ref={cardRef}
      data-cursor={cursorType}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative transition-transform duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] ${className}`}
    >
      {children}
      <div
        ref={sheenRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 opacity-0 transition-opacity duration-250"
      />
    </div>
  );
}
