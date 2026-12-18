import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useReducedMotion } from 'motion/react';
import { TAROT_CARDS, resolveTarotArtwork } from '../lib/tarotDeck';

const SHOWCASE_INDICES = [17, 0, 2, 19, 18, 10, 1, 21] as const;

const ROMAN_NUMERALS = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
] as const;

interface LusionCardStageProps {
  activeSlot?: number;
  onSlotChange?: (nextSlot: number) => void;
  compact?: boolean;
  captionNote?: string;
}

/**
 * Lusion-grade 3D sculptural interactive tarot exhibition stage.
 * Uses real Mecha-V1 porcelain-titanium sculptures with spring-damped pointer tilt,
 * multi-depth flanking parallax cards, and studio satin light reflection (zero tacky neon).
 */
export default function LusionCardStage({
  activeSlot: controlledSlot,
  onSlotChange,
  compact = false,
  captionNote,
}: LusionCardStageProps) {
  const [internalSlot, setInternalSlot] = useState(0);
  const slot = controlledSlot ?? internalSlot;
  const setSlot = (next: number) => {
    const normalized = ((next % SHOWCASE_INDICES.length) + SHOWCASE_INDICES.length) % SHOWCASE_INDICES.length;
    if (onSlotChange) onSlotChange(normalized);
    else setInternalSlot(normalized);
  };

  const reducedMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const dragStartX = useRef<number | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 50, sy: 35, hovering: false });

  const centerIndex = SHOWCASE_INDICES[slot % SHOWCASE_INDICES.length];
  const prevIndex = SHOWCASE_INDICES[(slot - 1 + SHOWCASE_INDICES.length) % SHOWCASE_INDICES.length];
  const nextIndex = SHOWCASE_INDICES[(slot + 1) % SHOWCASE_INDICES.length];

  const centerCard = TAROT_CARDS[centerIndex] ?? TAROT_CARDS[17];
  const prevCard = TAROT_CARDS[prevIndex] ?? TAROT_CARDS[0];
  const nextCard = TAROT_CARDS[nextIndex] ?? TAROT_CARDS[2];
  const roman = ROMAN_NUMERALS[centerCard.index] ?? 'XVII';

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || event.pointerType === 'touch') return;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const nx = Math.max(0, Math.min(1, x));
    const ny = Math.max(0, Math.min(1, y));
    setTilt({
      rx: (0.5 - ny) * 14,
      ry: (nx - 0.5) * 18,
      sx: nx * 100,
      sy: ny * 100,
      hovering: true,
    });
  };

  const handlePointerLeave = () => {
    dragStartX.current = null;
    setTilt({ rx: 0, ry: 0, sx: 50, sy: 35, hovering: false });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = event.clientX;
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const delta = event.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(delta) > 36) {
      setSlot(delta < 0 ? slot + 1 : slot - 1);
    }
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`lusion-stage ${compact ? 'lusion-stage--compact' : ''}`}
      aria-label="三维雕塑塔罗展台，可左右滑动或点击切换牌面"
    >
      {/* Background Sculptural Roman Watermark */}
      <div
        aria-hidden="true"
        className="lusion-stage-watermark"
        style={
          reducedMotion
            ? undefined
            : { transform: `translate3d(${-tilt.ry * 1.1}px, ${tilt.rx * 0.9}px, 0)` }
        }
      >
        {roman}
      </div>

      {/* 3D Depth Stack: Prev, Next, and Primary Sculptural Plate */}
      <div className="lusion-deck-scene">
        {/* Left flanking depth card */}
        <button
          type="button"
          onClick={() => setSlot(slot - 1)}
          aria-label={`切换到上一张：${prevCard.name}`}
          className="lusion-card-flank lusion-card-flank--left"
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `translate3d(${-tilt.ry * 0.7}px, ${tilt.rx * 0.5}px, -70px) rotateY(${18 + tilt.ry * 0.35}deg) rotateZ(-9deg)`,
                }
          }
        >
          <img
            src={resolveTarotArtwork(prevCard.image, 320)}
            alt=""
            width="320"
            height="480"
            decoding="async"
          />
        </button>

        {/* Right flanking depth card */}
        <button
          type="button"
          onClick={() => setSlot(slot + 1)}
          aria-label={`切换到下一张：${nextCard.name}`}
          className="lusion-card-flank lusion-card-flank--right"
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `translate3d(${-tilt.ry * 0.7}px, ${tilt.rx * 0.5}px, -70px) rotateY(${-18 + tilt.ry * 0.35}deg) rotateZ(9deg)`,
                }
          }
        >
          <img
            src={resolveTarotArtwork(nextCard.image, 320)}
            alt=""
            width="320"
            height="480"
            decoding="async"
          />
        </button>

        {/* Hero Center 3D Sculptural Card */}
        <div
          className="lusion-card-hero"
          onClick={() => setSlot(slot + 1)}
          role="button"
          tabIndex={0}
          aria-label={`当前展示 ${roman} ${centerCard.name}，点击查看下一张`}
          onKeyDown={(event) => {
            if (event.key === 'ArrowRight' || event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              setSlot(slot + 1);
            } else if (event.key === 'ArrowLeft') {
              event.preventDefault();
              setSlot(slot - 1);
            }
          }}
          style={
            reducedMotion
              ? undefined
              : {
                  transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(12px)`,
                }
          }
        >
          <img
            key={centerCard.index}
            src={resolveTarotArtwork(centerCard.image, 640)}
            alt={`${centerCard.name} · 雕塑塔罗牌`}
            width="640"
            height="960"
            fetchPriority="high"
            decoding="async"
            className="lusion-card-hero-img"
          />
          {/* Photographic studio satin specular sweep (subtle, zero cheap rainbow glow) */}
          <span
            aria-hidden="true"
            className="lusion-card-sheen"
            style={{
              opacity: tilt.hovering ? 0.65 : 0.24,
              background: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,255,255,0.42) 0%, rgba(240,241,250,0.12) 34%, transparent 66%)`,
            }}
          />
          <div className="lusion-card-overlay-badge">
            <span className="lusion-card-badge-dot" aria-hidden="true" />
            <span className="font-mono text-[11px] tracking-[0.14em]">{roman}</span>
            <span className="font-serif text-sm font-semibold">{centerCard.name}</span>
          </div>
        </div>
      </div>

      {/* Tactile Lusion Stage Controls */}
      <div className="lusion-stage-bar">
        <div className="min-w-0">
          <p className="font-mono text-[11px] tracking-[0.14em] text-apple-text-muted">
            ARCANA {String(centerCard.index).padStart(2, '0')} / 22 · MECHA-V1
          </p>
          <p className="mt-0.5 truncate text-sm font-medium text-apple-text">
            {captionNote || centerCard.keywords}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSlot(slot - 1)}
            aria-label="上一张牌"
            className="lusion-circle-btn"
          >
            <ChevronLeft size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setSlot(slot + 1)}
            aria-label="下一张牌"
            className="lusion-circle-btn"
          >
            <ChevronRight size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
