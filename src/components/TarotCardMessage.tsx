import { clsx } from 'clsx';
import type { Message, TarotReading } from '../store';
import { getTarotArtworkSrcSet, resolveTarotArtwork } from '../lib/tarotDeck';
import { getCardPositions, tarotImageRotation } from '../lib/tarotPresentation';

/** Sculptural tarot plates displayed cleanly inside the reading stream. */
export default function TarotCardMessage({ message, reading }: { message: Message; reading?: TarotReading }) {
  const positions = getCardPositions(message);
  const legacyPositions = getCardPositions(reading);
  const names = [...(reading?.cards || '').matchAll(/([^，,]+)[（(]\s*(?:正位|逆位)\s*[）)]/g)].map(match => match[1].trim());
  const cards = (message.cardImages?.length ? message.cardImages : message.cardImage ? [message.cardImage] : [])
    .map((image, index) => ({ image, name: names[index], position: positions[index] || legacyPositions[index] }))
    .filter(card => card.image.startsWith('/tarot/'))
    .slice(0, 5);
  if (!cards.length) return null;

  return (
    <div
      aria-label="塔罗牌图片消息"
      className={clsx(
        'rail-card-message grid w-full self-start gap-4 rounded-[24px] border border-apple-border bg-apple-surface p-3.5 shadow-[var(--lusion-surface-shadow)]',
        cards.length === 1 ? 'max-w-[264px] grid-cols-1' : cards.length === 2 ? 'max-w-[500px] grid-cols-2' : 'max-w-[680px] grid-cols-2 sm:grid-cols-3',
      )}
    >
      {cards.map((card, index) => (
        <figure key={`${card.image}-${index}`} className="min-w-0">
          <div className="overflow-hidden rounded-[16px] border border-apple-border bg-[#cfccc6] shadow-[0_14px_30px_-14px_rgba(11,13,20,0.28)]">
            <img
              src={resolveTarotArtwork(card.image, 640)}
              srcSet={getTarotArtworkSrcSet(card.image)}
              sizes={cards.length === 1 ? '230px' : '(max-width: 640px) 42vw, 220px'}
              loading="lazy"
              decoding="async"
              width={640}
              height={960}
              alt={`${card.name || `塔罗牌 ${index + 1}`}${card.position ? ` · ${card.position}` : ''}`}
              style={{ transform: `rotate(${tarotImageRotation(card.position)}deg)` }}
              className="aspect-[2/3] w-full object-cover"
            />
          </div>
          <figcaption className="mt-2.5 flex items-center justify-between gap-2 px-1 text-xs text-apple-text">
            <span className="truncate font-semibold">{card.name || `牌面 ${index + 1}`}</span>
            {card.position && (
              <span
                className={clsx(
                  'shrink-0 font-mono text-[11px] font-semibold',
                  card.position === '逆位' ? 'text-[var(--lusion-cobalt)]' : 'text-apple-text-muted',
                )}
              >
                {card.position}
              </span>
            )}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
