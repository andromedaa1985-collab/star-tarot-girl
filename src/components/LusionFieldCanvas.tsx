import React, { useEffect, useRef } from 'react';
import { useAppContext } from '../store';

interface RibbonSpec {
  baseYRatio: number;
  amplitude: number;
  frequency: number;
  speed: number;
  phase: number;
  lineWidth: number;
  opacity: number;
  cobalt?: boolean;
}

const RIBBONS: readonly RibbonSpec[] = [
  { baseYRatio: 0.28, amplitude: 56, frequency: 0.0022, speed: 0.00055, phase: 0.2, lineWidth: 1.4, opacity: 0.24, cobalt: true },
  { baseYRatio: 0.36, amplitude: 74, frequency: 0.0018, speed: 0.00042, phase: 1.5, lineWidth: 1.0, opacity: 0.16 },
  { baseYRatio: 0.52, amplitude: 86, frequency: 0.0016, speed: 0.00038, phase: 2.9, lineWidth: 1.6, opacity: 0.22, cobalt: true },
  { baseYRatio: 0.64, amplitude: 62, frequency: 0.0021, speed: 0.00048, phase: 4.1, lineWidth: 1.0, opacity: 0.14 },
  { baseYRatio: 0.78, amplitude: 48, frequency: 0.0024, speed: 0.00034, phase: 5.2, lineWidth: 1.2, opacity: 0.18 },
];

/**
 * Lusion-inspired real-time kinetic sculptural ribbon & soft volumetric field canvas.
 * Bends smoothly toward pointer momentum using spring-damped inertia; renders a clean
 * architectural still frame when prefers-reduced-motion is active.
 */
export default function LusionFieldCanvas({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useAppContext();
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;

    const pointer = {
      targetX: 0.66,
      targetY: 0.48,
      x: 0.66,
      y: 0.48,
      vx: 0,
      vy: 0,
      active: false,
    };

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent ? parent.clientWidth : window.innerWidth;
      height = parent ? parent.clientHeight : window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!width || !height) return;
      const rect = canvas.getBoundingClientRect();
      const nx = (event.clientX - rect.left) / width;
      const ny = (event.clientY - rect.top) / height;
      pointer.targetX = Math.max(0, Math.min(1, nx));
      pointer.targetY = Math.max(0, Math.min(1, ny));
      pointer.active = true;
    };

    const onPointerLeave = () => {
      pointer.active = false;
      pointer.targetX = 0.66;
      pointer.targetY = 0.48;
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    if (ro && canvas.parentElement) ro.observe(canvas.parentElement);
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const drawFrame = (time: number) => {
      const isDark = themeRef.current === 'dark';

      // Smooth damped spring interpolation toward pointer
      const dx = pointer.targetX - pointer.x;
      const dy = pointer.targetY - pointer.y;
      pointer.vx = pointer.vx * 0.84 + dx * 0.08;
      pointer.vy = pointer.vy * 0.84 + dy * 0.08;
      pointer.x += pointer.vx;
      pointer.y += pointer.vy;

      ctx.clearRect(0, 0, width, height);

      const px = pointer.x * width;
      const py = pointer.y * height;

      // Soft sculptural studio orb behind interactive focal zone (subtle, zero cheap neon)
      const orbRadius = Math.max(width, height) * 0.44;
      const orb = ctx.createRadialGradient(px, py, 0, px, py, orbRadius);
      if (isDark) {
        orb.addColorStop(0, 'rgba(46, 68, 255, 0.16)');
        orb.addColorStop(0.45, 'rgba(26, 47, 251, 0.06)');
        orb.addColorStop(1, 'rgba(7, 8, 14, 0)');
      } else {
        orb.addColorStop(0, 'rgba(26, 47, 251, 0.10)');
        orb.addColorStop(0.45, 'rgba(130, 145, 255, 0.05)');
        orb.addColorStop(1, 'rgba(240, 241, 250, 0)');
      }
      ctx.fillStyle = orb;
      ctx.fillRect(0, 0, width, height);

      // Architectural sculptural orbital rings reacting gently to pointer parallax
      const cx = width * 0.68 + (pointer.x - 0.5) * -28;
      const cy = height * 0.5 + (pointer.y - 0.5) * -22;
      const ringScale = Math.min(width, height) * 0.36;

      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(238, 240, 251, 0.07)' : 'rgba(11, 13, 20, 0.065)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, ringScale * 1.18, ringScale * 0.72, -0.22 + (pointer.x - 0.5) * 0.12, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = isDark ? 'rgba(66, 88, 255, 0.18)' : 'rgba(26, 47, 251, 0.14)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, ringScale * 0.88, ringScale * 0.52, 0.18 + (pointer.y - 0.5) * 0.12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Kinetic silk ribbons deformed smoothly by pointer gravitational field
      const step = Math.max(24, Math.floor(width / 46));
      for (const ribbon of RIBBONS) {
        const baseY = height * ribbon.baseYRatio;
        ctx.beginPath();
        for (let x = -step; x <= width + step; x += step) {
          const wave =
            Math.sin(x * ribbon.frequency + time * ribbon.speed + ribbon.phase) * ribbon.amplitude +
            Math.cos(x * ribbon.frequency * 0.52 - time * ribbon.speed * 0.7) * (ribbon.amplitude * 0.35);

          const distX = x - px;
          const distY = baseY + wave - py;
          const dist = Math.hypot(distX, distY);
          const radius = Math.min(width, height) * 0.42;
          const influence = Math.max(0, 1 - dist / radius);
          const pull = influence * influence * 54 * (distY >= 0 ? 1 : -1);
          const y = baseY + wave + pull;

          if (x === -step) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.lineWidth = ribbon.lineWidth;
        if (ribbon.cobalt) {
          ctx.strokeStyle = isDark
            ? `rgba(74, 96, 255, ${ribbon.opacity * 1.2})`
            : `rgba(26, 47, 251, ${ribbon.opacity})`;
        } else {
          ctx.strokeStyle = isDark
            ? `rgba(220, 224, 248, ${ribbon.opacity * 0.75})`
            : `rgba(11, 13, 20, ${ribbon.opacity * 0.6})`;
        }
        ctx.stroke();
      }
    };

    if (prefersReduced) {
      drawFrame(1400);
    } else {
      const loop = (now: number) => {
        drawFrame(now);
        rafId = window.requestAnimationFrame(loop);
      };
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 h-full w-full ${className}`}
    />
  );
}
