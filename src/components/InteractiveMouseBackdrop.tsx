import { useEffect, useRef } from 'react';

interface InteractiveMouseBackdropProps {
  enabled: boolean;
}

export function InteractiveMouseBackdrop({ enabled }: InteractiveMouseBackdropProps) {
  const spotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = spotRef.current;
    if (!enabled || !el) return;

    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reducedMotion) return;

    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.35;
    let currentX = targetX;
    let currentY = targetY;
    let active = false;
    let rafId = 0;

    const tick = () => {
      rafId = 0;
      currentX += (targetX - currentX) * 0.1;
      currentY += (targetY - currentY) * 0.1;

      el.style.transform = `translate3d(${(currentX - 280).toFixed(1)}px, ${(
        currentY - 280
      ).toFixed(1)}px, 0)`;

      const settling =
        Math.abs(targetX - currentX) > 0.4 || Math.abs(targetY - currentY) > 0.4;

      if (settling && active && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!active) {
        active = true;
        currentX = targetX;
        currentY = targetY;
        el.style.opacity = '1';
      }
      schedule();
    };

    const onPointerLeave = () => {
      active = false;
      el.style.opacity = '0';
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [enabled]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#000000]"
      style={{ contain: 'strict' }}
    >
      {/* Subtle Electric Lime micro-dot grain */}
      <div
        className="absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage: 'radial-gradient(#B8FF00 0.5px, transparent 0.5px)',
          backgroundSize: '32px 32px',
        }}
      />

      {/* Minimal cursor-reactive Electric Lime glow (desktop only) */}
      {enabled && (
        <div
          ref={spotRef}
          className="hidden md:block absolute top-0 left-0 w-[560px] h-[560px] rounded-full opacity-0 transition-opacity duration-500 will-change-transform"
          style={{
            background:
              'radial-gradient(circle, rgba(184, 255, 0, 0.065), transparent 68%)',
          }}
        />
      )}
    </div>
  );
}
