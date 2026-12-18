import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import '../deck.css';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import PageHeader from '../components/ui/PageHeader';
import { TAROT_CARDS, getTarotArtworkSrcSet, resolveTarotArtwork } from '../lib/tarotDeck';
import { useDialogFocus } from '../lib/useDialogFocus';
import { MOTION_DURATION, MOTION_EASE } from '../lib/uiMotion';

const ROMAN_NUMERALS = [
  '0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X',
  'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI',
] as const;

export default function Deck() {
  const [selected, setSelected] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  useDialogFocus(dialogRef, selected !== null, () => setSelected(null));
  const card = selected === null ? null : TAROT_CARDS[selected];

  return (
    <div className="rail-page">
      <div className="rail-page-content">
        <PageHeader
          eyebrow="MECHA-V1 GALLERY // 22 MAJOR ARCANA"
          title="二十二张雕塑牌册"
          description="点击任意牌面进入高清单卡检视，细看每一尊白瓷黑钛雕塑与牌意。"
          action={<Link to="/app" className="rail-button-secondary">返回抽牌</Link>}
        />
        <div className="rail-deck-grid">
          {TAROT_CARDS.map((item, idx) => (
            <motion.button
              key={item.index}
              type="button"
              data-cursor="VIEW"
              className="rail-deck-card group"
              initial={reduceMotion ? false : { opacity: 0, y: 24, filter: 'blur(5px)' }}
              whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: reduceMotion ? 0 : 0.48, delay: (idx % 4) * 0.06, ease: MOTION_EASE }}
              onClick={() => setSelected(item.index)}
              aria-label={`查看${item.name}牌面`}
            >
              <span className="rail-deck-frame">
                <img
                  src={resolveTarotArtwork(item.image, 320)}
                  srcSet={getTarotArtworkSrcSet(item.image)}
                  sizes="(min-width: 1200px) 240px, (min-width: 1024px) calc((100vw - 140px) / 3), (min-width: 640px) calc((100vw - 88px) / 3), calc((100vw - 56px) / 2)"
                  alt=""
                  width="1024"
                  height="1536"
                  loading="lazy"
                  decoding="async"
                />
                <span className="rail-deck-pill" aria-hidden="true">VIEW →</span>
              </span>
              <span className="rail-deck-caption">
                <span className="font-semibold tracking-[-0.01em] text-apple-text">{item.name}</span>
                <span className="font-mono text-xs text-[var(--lusion-cobalt)]">{ROMAN_NUMERALS[item.index]}</span>
              </span>
            </motion.button>
          ))}
        </div>

        {createPortal(
          <AnimatePresence>
            {card && (
              <motion.div
                className="rail-deck-overlay"
                initial={reduceMotion ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : MOTION_DURATION.exit }}
                onClick={(event) => {
                  if (event.target === event.currentTarget) setSelected(null);
                }}
              >
                <motion.div
                  ref={dialogRef}
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="deck-card-title"
                  tabIndex={-1}
                  className="rail-deck-detail"
                  initial={reduceMotion ? false : { y: 18, scale: 0.97 }}
                  animate={{ y: 0, scale: 1 }}
                  transition={{ duration: reduceMotion ? 0 : MOTION_DURATION.standard, ease: MOTION_EASE }}
                >
                  <div className="rail-deck-toolbar">
                    <div>
                      <p className="font-mono text-[11px] tracking-[0.14em] text-[var(--lusion-cobalt)]">
                        ARCANA {String(card.index).padStart(2, '0')} / 22 · MECHA-V1
                      </p>
                      <h2 id="deck-card-title" className="mt-1 text-2xl font-bold tracking-[-0.02em]" aria-live="polite" aria-atomic="true">
                        {ROMAN_NUMERALS[card.index]} · {card.name}
                        <span className="sr-only">，第 {card.index + 1} 张，共 22 张</span>
                      </h2>
                    </div>
                    <button type="button" className="rail-button-secondary min-h-10 px-4 py-1.5 text-sm" onClick={() => setSelected(null)}>
                      关闭
                    </button>
                  </div>
                  <img
                    key={card.index}
                    src={resolveTarotArtwork(card.image, 640)}
                    srcSet={getTarotArtworkSrcSet(card.image)}
                    sizes="(max-width: 430px) calc(100vw - 72px), 398px"
                    alt={`${card.name}：白瓷黑钛雕塑塔罗牌`}
                    width="1024"
                    height="1536"
                    decoding="async"
                    className="rail-deck-detail-image"
                  />
                  <p className="py-4 text-center text-sm leading-relaxed text-apple-text-muted">{card.keywords}</p>
                  <div className="flex items-center justify-between gap-3">
                    <button type="button" className="rail-button-secondary min-h-11 px-4 text-sm" onClick={() => setSelected((card.index + 21) % 22)}>
                      ← 上一张
                    </button>
                    <span className="font-mono text-xs tabular-nums tracking-[0.14em] text-apple-text-muted">
                      {String(card.index + 1).padStart(2, '0')} / 22
                    </span>
                    <button type="button" className="rail-button-secondary min-h-11 px-4 text-sm" onClick={() => setSelected((card.index + 1) % 22)}>
                      下一张 →
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
      </div>
    </div>
  );
}
