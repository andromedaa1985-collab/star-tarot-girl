import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

const INTRO_SESSION_KEY = 'lusion:intro-played:v1';

/**
 * Brief Lusion-style curved kinetic entrance shutter (runs once per tab session, ~0.78s).
 * Skipped automatically when prefers-reduced-motion is enabled.
 */
export default function LusionIntroCurtain() {
  const reducedMotion = useReducedMotion();
  const [active, setActive] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!active || reducedMotion) {
      setActive(false);
      return;
    }

    const start = performance.now();
    const duration = 640;
    let rafId = 0;

    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      // Fast ease-out count 00 -> 100
      const eased = 1 - Math.pow(1 - p, 3);
      setProgress(Math.round(eased * 100));
      if (p < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        try {
          sessionStorage.setItem(INTRO_SESSION_KEY, '1');
        } catch {
          // ignore storage quota errors
        }
        window.setTimeout(() => setActive(false), 120);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          aria-hidden="true"
          className="lusion-intro-curtain"
          initial={{ y: '0%', borderBottomLeftRadius: '0%', borderBottomRightRadius: '0%' }}
          exit={{
            y: '-105%',
            borderBottomLeftRadius: '36%',
            borderBottomRightRadius: '36%',
          }}
          transition={{ duration: 0.72, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="lusion-intro-inner">
            <div className="flex items-center gap-3">
              <span className="lusion-brand-dot" />
              <span className="font-mono text-xs tracking-[0.26em] text-[#8f98c7]">
                TAROT GIRL // REAL-TIME 3D STUDIO
              </span>
            </div>
            <div className="lusion-intro-counter font-mono tabular-nums">
              {String(progress).padStart(2, '0')}
              <span className="text-[var(--lusion-cobalt)]">%</span>
            </div>
            <div className="lusion-intro-bar">
              <span style={{ transform: `scaleX(${progress / 100})` }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
