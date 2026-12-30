import { useEffect } from 'react';

/**
 * Lightweight mouse-engine placeholder kept for API compatibility.
 * Pointer-reactive glow now animates directly on its own GPU compositor layer
 * inside InteractiveMouseBackdrop to avoid document-wide CSS variable reflows.
 */
export function useGlobalMouseVars(_enabled: boolean): void {
  useEffect(() => {
    // Intentionally empty — prevents full-DOM style recalculations per mouse frame.
  }, [_enabled]);
}
