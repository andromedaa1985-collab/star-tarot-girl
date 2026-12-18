import React, { useEffect, useRef, useState } from 'react';

/**
 * Lusion-style spring-damped reactive cursor reticle (desktop fine pointer only).
 * Reads [data-cursor="LABEL"] attributes and custom 'lusion-cursor-label' events
 * from the WebGL raycaster to morph cleanly into a cobalt pill badge.
 */
export default function LusionCursor() {
  const ringRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState<string>('');
  const [visible, setVisible] = useState(false);
  const [pressed, setPressed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const finePointer = window.matchMedia?.('(hover: hover) and (pointer: fine)').matches;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!finePointer || reduced) return;

    const target = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.5 };
    const ring = { x: target.x, y: target.y };
    let rafId = 0;
    let webglLabel = '';
    let domLabel = '';

    const syncLabel = () => setLabel(domLabel || webglLabel);

    const onMove = (event: PointerEvent) => {
      target.x = event.clientX;
      target.y = event.clientY;
      setVisible(true);

      const el = document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null;
      const cursorHost = el?.closest?.('[data-cursor]') as HTMLElement | null;
      domLabel = cursorHost?.getAttribute('data-cursor') || '';
      syncLabel();
    };

    const onLeave = () => setVisible(false);
    const onDown = () => setPressed(true);
    const onUp = () => setPressed(false);
    const onWebglLabel = (event: Event) => {
      const custom = event as CustomEvent<string>;
      webglLabel = custom.detail || '';
      syncLabel();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('lusion-cursor-label', onWebglLabel);

    const tick = () => {
      ring.x += (target.x - ring.x) * 0.18;
      ring.y += (target.y - ring.y) * 0.18;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${target.x}px, ${target.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ring.x}px, ${ring.y}px, 0) translate(-50%, -50%)`;
      }
      rafId = window.requestAnimationFrame(tick);
    };
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('lusion-cursor-label', onWebglLabel);
    };
  }, []);

  if (!visible) return null;

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`lusion-cursor-ring ${label ? 'lusion-cursor-ring--pill' : ''} ${pressed ? 'lusion-cursor-ring--pressed' : ''}`}
      >
        {label ? <span className="lusion-cursor-label">{label}</span> : null}
      </div>
      <div
        ref={dotRef}
        aria-hidden="true"
        className={`lusion-cursor-dot ${label ? 'opacity-0' : 'opacity-100'}`}
      />
    </>
  );
}
