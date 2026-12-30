import { motion } from 'motion/react';

export const LETTER_EASE = [0.16, 1, 0.3, 1] as const;

interface LetterRevealProps {
  text: string;
  className?: string;
  enabled?: boolean;
  /** Play immediately on mount (Hero) or once scrolled into view (section headers) */
  mode?: 'mount' | 'inView';
  /** Controls hero mount gating while intro overlay is active */
  ready?: boolean;
  delay?: number;
  stagger?: number;
  duration?: number;
  /** Subtle blur-to-sharp settle on reveal */
  blur?: boolean;
  accent?: boolean;
  as?: 'span' | 'div';
}

/**
 * Masked letter-by-letter upward reveal with subtle blur-to-sharp settle.
 * Preserves natural word wrapping and full screen-reader accessibility.
 */
export function LetterReveal({
  text,
  className = '',
  enabled = true,
  mode = 'inView',
  ready = true,
  delay = 0,
  stagger = 0.036,
  duration = 0.56,
  blur = true,
  accent = false,
  as = 'span',
}: LetterRevealProps) {
  const safeText = text || '';
  if (!enabled || !safeText.trim()) {
    const Plain = as;
    return (
      <Plain
        className={className}
        style={accent ? { color: 'var(--accent)' } : undefined}
      >
        {safeText}
      </Plain>
    );
  }

  const words = safeText.split(/(\s+)/);
  let runningCharIdx = 0;

  const Wrapper = as;
  const hiddenState = { opacity: 0, y: '65%' };
  const visibleState = { opacity: 1, y: '0%' };

  return (
    <Wrapper
      className={className}
      aria-label={safeText}
      style={accent ? { color: 'var(--accent)' } : undefined}
    >
      {words.map((segment, wIdx) => {
        if (/^\s+$/.test(segment)) {
          runningCharIdx += segment.length;
          return (
            <span key={`sp-${wIdx}`} aria-hidden="true" className="inline-block whitespace-pre">
              {' '}
            </span>
          );
        }

        const chars = Array.from(segment);
        return (
          <span
            key={`w-${wIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap align-bottom overflow-hidden py-[0.08em] -my-[0.08em]"
          >
            {chars.map((char, cIdx) => {
              const charDelay = delay + runningCharIdx * stagger;
              runningCharIdx += 1;

              return (
                <motion.span
                  key={`c-${wIdx}-${cIdx}`}
                  initial={hiddenState}
                  animate={
                    mode === 'mount'
                      ? ready
                        ? visibleState
                        : hiddenState
                      : undefined
                  }
                  whileInView={mode === 'inView' ? visibleState : undefined}
                  viewport={mode === 'inView' ? { once: true, amount: 'some' } : undefined}
                  transition={{
                    duration,
                    delay: charDelay,
                    ease: LETTER_EASE,
                  }}
                  className="inline-block"
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        );
      })}
    </Wrapper>
  );
}

interface WordStaggerRevealProps {
  text: string;
  className?: string;
  enabled?: boolean;
  mode?: 'mount' | 'inView';
  ready?: boolean;
  delay?: number;
  stagger?: number;
  duration?: number;
  style?: React.CSSProperties;
}

/**
 * Word-by-word masked stagger reveal for subtitles and short editorial phrases.
 */
export function WordStaggerReveal({
  text,
  className = '',
  enabled = true,
  mode = 'mount',
  ready = true,
  delay = 0.2,
  stagger = 0.075,
  duration = 0.44,
  style,
}: WordStaggerRevealProps) {
  const safeText = text || '';
  if (!enabled || !safeText.trim()) {
    return (
      <span className={className} style={style}>
        {safeText}
      </span>
    );
  }

  const words = safeText.split(/\s+/).filter(Boolean);

  return (
    <span className={className} aria-label={safeText} style={style}>
      {words.map((word, idx) => (
        <span
          key={`ws-${idx}-${word}`}
          aria-hidden="true"
          className="inline-block overflow-hidden align-bottom mr-[0.3em] last:mr-0 py-[0.06em] -my-[0.06em]"
        >
          <motion.span
            initial={{ opacity: 0, y: 12 }}
            animate={
              mode === 'mount'
                ? ready
                  ? { opacity: 1, y: 0 }
                  : { opacity: 0, y: 12 }
                : undefined
            }
            whileInView={mode === 'inView' ? { opacity: 1, y: 0 } : undefined}
            viewport={mode === 'inView' ? { once: true, amount: 'some' } : undefined}
            transition={{
              duration,
              delay: delay + idx * stagger,
              ease: LETTER_EASE,
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

interface LabelRevealProps {
  text: string;
  className?: string;
  enabled?: boolean;
  mode?: 'mount' | 'inView';
  ready?: boolean;
  delay?: number;
  style?: React.CSSProperties;
}

/**
 * Distinct, restrained reveal for small editorial labels and kickers.
 */
export function LabelReveal({
  text,
  className = '',
  enabled = true,
  mode = 'inView',
  ready = true,
  delay = 0.08,
  style,
}: LabelRevealProps) {
  if (!enabled) {
    return (
      <span className={className} style={style}>
        {text}
      </span>
    );
  }

  return (
    <motion.span
      initial={{ opacity: 0, y: 6 }}
      animate={
        mode === 'mount'
          ? ready
            ? { opacity: 1, y: 0 }
            : { opacity: 0, y: 6 }
          : undefined
      }
      whileInView={mode === 'inView' ? { opacity: 1, y: 0 } : undefined}
      viewport={mode === 'inView' ? { once: true, amount: 'some' } : undefined}
      transition={{ duration: 0.44, delay, ease: LETTER_EASE }}
      className={`inline-block tracking-[0.14em] ${className}`}
      style={style}
    >
      {text}
    </motion.span>
  );
}

export function ScrambleText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
  triggerKey?: string | number;
}) {
  return <span className={className}>{text}</span>;
}

export function TypewriterText({
  text,
  className = '',
  enabled = true,
}: {
  text: string;
  className?: string;
  enabled?: boolean;
}) {
  return <WordStaggerReveal text={text} className={className} enabled={enabled} />;
}

export function SplitWordReveal({
  text,
  className = '',
  enabled = true,
}: {
  text: string;
  className?: string;
  enabled?: boolean;
}) {
  return (
    <LetterReveal
      text={text}
      className={`block ${className}`}
      enabled={enabled}
      mode="inView"
    />
  );
}

export function KineticWord({
  text,
  className = '',
  nowrap = false,
}: {
  text: string;
  className?: string;
  enabled?: boolean;
  nowrap?: boolean;
}) {
  return (
    <span className={`${nowrap ? 'whitespace-nowrap' : ''} ${className}`}>
      {text}
    </span>
  );
}
