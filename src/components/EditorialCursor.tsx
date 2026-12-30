import { useEffect, useRef, useState } from 'react';

export type CursorState =
  | 'default'
  | 'link'
  | 'button'
  | 'image'
  | 'project'
  | 'explore'
  | 'drag'
  | 'text';

interface EditorialCursorProps {
  overrideLabel: string | null;
  enabled: boolean;
}

export function EditorialCursor({ overrideLabel, enabled }: EditorialCursorProps) {
  const [activeDevice, setActiveDevice] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const overrideRef = useRef<string | null>(overrideLabel);

  useEffect(() => {
    overrideRef.current = overrideLabel;
  }, [overrideLabel]);

  useEffect(() => {
    const mqPointer = window.matchMedia('(pointer: fine)');
    const mqMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const mqDesktop = window.matchMedia('(min-width: 1024px)');

    const check = () =>
      setActiveDevice(enabled && mqPointer.matches && mqDesktop.matches && !mqMotion.matches);

    check();
    mqPointer.addEventListener('change', check);
    mqMotion.addEventListener('change', check);
    mqDesktop.addEventListener('change', check);
    return () => {
      mqPointer.removeEventListener('change', check);
      mqMotion.removeEventListener('change', check);
      mqDesktop.removeEventListener('change', check);
    };
  }, [enabled]);

  useEffect(() => {
    if (!activeDevice) {
      document.documentElement.classList.remove('custom-cursor-active');
      return;
    }

    document.documentElement.classList.add('custom-cursor-active');

    let mouseX = window.innerWidth / 2;
    let mouseY = window.innerHeight / 2;
    let dotX = mouseX;
    let dotY = mouseY;
    let ringX = mouseX;
    let ringY = mouseY;
    let pointerVisible = false;
    let currentState: CursorState = 'default';
    let lastAppearanceKey = '';
    let currentScale = 0.46;
    let targetScale = 0.46;
    let rafId = 0;

    const detectCursorState = (target: EventTarget | null): CursorState => {
      if (!(target instanceof Element)) return 'default';
      const customEl = target.closest('[data-cursor]');
      if (customEl) {
        const attr = customEl.getAttribute('data-cursor') as CursorState | null;
        if (attr) return attr;
      }
      if (target.closest('input, textarea, select, [contenteditable="true"]')) {
        return 'text';
      }
      if (target.closest('button, [data-magnetic]')) {
        return 'button';
      }
      if (target.closest('a')) {
        return 'link';
      }
      if (target.closest('img, video')) {
        return 'image';
      }
      return 'default';
    };

    const applyRingAppearance = (state: CursorState, labelText: string | null) => {
      const ring = ringRef.current;
      const dot = dotRef.current;
      const labelEl = labelRef.current;
      if (!ring || !dot || !labelEl) return;

      const resolvedState: CursorState = labelText ? 'project' : state;
      const key = `${pointerVisible ? 1 : 0}:${resolvedState}:${labelText || ''}`;
      if (key === lastAppearanceKey) return;
      lastAppearanceKey = key;

      if (!pointerVisible || (resolvedState === 'text' && !labelText)) {
        dot.style.opacity = '0';
        ring.style.opacity = '0';
        return;
      }

      dot.style.opacity = '1';
      ring.style.opacity = '1';

      if (resolvedState === 'project' || resolvedState === 'drag' || resolvedState === 'image') {
        const text = resolvedState === 'drag' ? 'Drag' : labelText || 'View';
        labelEl.textContent = text;
        labelEl.style.opacity = '1';
        targetScale = 1.04;
        ring.style.backgroundColor = '#B8FF00';
        ring.style.borderColor = '#B8FF00';
        dot.style.opacity = '0';
      } else if (resolvedState === 'button' || resolvedState === 'link') {
        labelEl.style.opacity = '0';
        targetScale = 0.8;
        ring.style.backgroundColor = 'rgba(184, 255, 0, 0.1)';
        ring.style.borderColor = '#B8FF00';
      } else {
        labelEl.style.opacity = '0';
        targetScale = 0.46;
        ring.style.backgroundColor = 'transparent';
        ring.style.borderColor = 'rgba(184, 255, 0, 0.58)';
      }
    };

    const tick = () => {
      rafId = 0;
      dotX += (mouseX - dotX) * 0.42;
      dotY += (mouseY - dotY) * 0.42;
      ringX += (mouseX - ringX) * 0.15;
      ringY += (mouseY - ringY) * 0.15;
      currentScale += (targetScale - currentScale) * 0.18;

      applyRingAppearance(currentState, overrideRef.current);

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${dotX.toFixed(1)}px, ${dotY.toFixed(
          1
        )}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(
          1
        )}px, 0) translate(-50%, -50%) scale(${currentScale.toFixed(3)})`;
      }

      const settling =
        Math.abs(mouseX - ringX) > 0.2 ||
        Math.abs(mouseY - ringY) > 0.2 ||
        Math.abs(mouseX - dotX) > 0.15 ||
        Math.abs(mouseY - dotY) > 0.15 ||
        Math.abs(targetScale - currentScale) > 0.004;

      if (settling && pointerVisible && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId && !document.hidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      pointerVisible = true;
      currentState = detectCursorState(e.target);
      schedule();
    };

    const onPointerLeave = () => {
      pointerVisible = false;
      applyRingAppearance('default', null);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave);

    return () => {
      document.documentElement.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [activeDevice]);

  if (!activeDevice) {
    return null;
  }

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[57] flex items-center justify-center rounded-full border will-change-transform transition-[background-color,border-color,opacity] duration-200 ease-out opacity-0"
        style={{
          width: '56px',
          height: '56px',
        }}
      >
        <span
          ref={labelRef}
          className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#000000] opacity-0 transition-opacity duration-150 select-none"
        />
      </div>

      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 z-[58] w-1.5 h-1.5 rounded-full bg-[#B8FF00] will-change-transform opacity-0 transition-opacity duration-150"
      />
    </>
  );
}
