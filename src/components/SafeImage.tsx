import { useEffect, useState } from 'react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  fallbackIndex?: string;
  priority?: boolean;
}

export function SafeImage({
  src,
  alt,
  className = '',
  fallbackLabel = 'Studio Preview',
  fallbackIndex = '01',
  priority = false,
}: SafeImageProps) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);
    setLoaded(false);
  }, [src]);

  if (!src || hasError) {
    return (
      <div
        className={`relative flex flex-col justify-between bg-[#000000] border border-[#B8FF00]/28 p-6 overflow-hidden ${className}`}
        role="img"
        aria-label={alt}
      >
        <div
          className="absolute inset-0 opacity-50"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, rgba(184, 255, 0, 0.1), transparent 55%), linear-gradient(to right, rgba(184,255,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(184,255,0,0.06) 1px, transparent 1px)',
            backgroundSize: '100% 100%, 48px 48px, 48px 48px',
          }}
        />
        <span className="relative z-10 font-mono text-xs tracking-widest tabular-nums text-[#B8FF00]/80">
          {fallbackIndex}
        </span>
        <div className="relative z-10">
          <p className="font-display text-lg font-bold tracking-tight text-[#FFFFFF]">
            {fallbackLabel}
          </p>
          <p className="mt-1 font-mono text-[11px] tracking-wider text-[#B8FF00]/70">
            Visual Archive
          </p>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => setHasError(true)}
      className={`${className} transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        loaded || priority ? 'opacity-100' : 'opacity-0'
      }`}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
    />
  );
}
