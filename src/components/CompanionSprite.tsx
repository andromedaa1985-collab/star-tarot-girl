import type { CSSProperties } from 'react';
import clsx from 'clsx';
import './CompanionSprite.css';

export type CompanionOutfitId = 'auto' | 'moon' | 'moon-oracle' | 'star-cloak' | 'academy-tarot' | 'glass-robe';
export type CompanionExpression = 'idle' | 'thinking' | 'drawing' | 'happy' | 'memory';
export type CompanionAction = 'float' | 'wave' | 'read' | 'draw' | 'remember' | 'celebrate';

type OutfitAsset = {
  src: string;
  accent: string;
  glow: string;
};

const OUTFIT_ASSETS: Record<Exclude<CompanionOutfitId, 'auto'>, OutfitAsset> = {
  moon: {
    src: '/outfits/chibi/moon-chibi.webp',
    accent: '#8db7ff',
    glow: 'rgba(141,183,255,0.34)',
  },
  'moon-oracle': {
    src: '/outfits/chibi/moon-oracle-chibi.webp',
    accent: '#f4cf83',
    glow: 'rgba(244,207,131,0.36)',
  },
  'star-cloak': {
    src: '/outfits/chibi/star-cloak-chibi.webp',
    accent: '#88a8ff',
    glow: 'rgba(136,168,255,0.34)',
  },
  'academy-tarot': {
    src: '/outfits/chibi/academy-tarot-chibi.webp',
    accent: '#c28a3b',
    glow: 'rgba(194,138,59,0.32)',
  },
  'glass-robe': {
    src: '/outfits/chibi/glass-robe-chibi.webp',
    accent: '#b7a8ff',
    glow: 'rgba(183,168,255,0.34)',
  },
};

const EXPRESSION_LABELS: Record<CompanionExpression, string> = {
  idle: '陪伴中',
  thinking: '解读中',
  drawing: '抽牌中',
  happy: '开心',
  memory: '记得你',
};

const ACTION_LABELS: Record<CompanionAction, string> = {
  float: '轻轻漂浮',
  wave: '抬手回应',
  read: '读牌思考',
  draw: '星牌闪动',
  remember: '翻看线索',
  celebrate: '撒星星',
};

function resolveOutfit(outfit: CompanionOutfitId): Exclude<CompanionOutfitId, 'auto'> {
  return outfit === 'auto' ? 'moon' : outfit;
}

function outfitAsset(outfit: CompanionOutfitId) {
  return OUTFIT_ASSETS[resolveOutfit(outfit)] || OUTFIT_ASSETS.moon;
}

export function getDefaultCompanionAction(expression: CompanionExpression): CompanionAction {
  if (expression === 'thinking') return 'read';
  if (expression === 'drawing') return 'draw';
  if (expression === 'happy') return 'celebrate';
  if (expression === 'memory') return 'remember';
  return 'float';
}

export function CompanionExpressionBadge({
  expression,
  className,
}: {
  expression: CompanionExpression;
  className?: string;
}) {
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-black tracking-wide', className)}>
      {EXPRESSION_LABELS[expression]}
    </span>
  );
}

export function CompanionActionBadge({
  action,
  className,
}: {
  action: CompanionAction;
  className?: string;
}) {
  return (
    <span className={clsx('inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-black tracking-wide', className)}>
      {ACTION_LABELS[action]}
    </span>
  );
}

export default function CompanionSprite({
  outfit,
  expression = 'idle',
  action,
  className,
  label,
}: {
  outfit: CompanionOutfitId;
  expression?: CompanionExpression;
  action?: CompanionAction;
  className?: string;
  label?: string;
}) {
  const asset = outfitAsset(outfit);
  const resolvedAction = action || getDefaultCompanionAction(expression);

  return (
    <div
      role="img"
      aria-label={label || '塔罗少女 Q 版桌宠'}
      data-expression={expression}
      data-action={resolvedAction}
      style={{ '--companion-glow': asset.glow } as CSSProperties}
      className={clsx('companion-sprite block h-full w-full overflow-visible', `companion-action-${resolvedAction}`, className)}
    >
      <img className="companion-image" src={asset.src} alt="" aria-hidden="true" draggable={false} decoding="async" />
    </div>
  );
}
