import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

export type LusionScenePreset =
  | 'oracle'
  | 'reading'
  | 'deck'
  | 'explore'
  | 'diary'
  | 'collection'
  | 'profile'
  | 'landing';

export function resolvePresetForPath(pathname: string, conversationOpen: boolean): LusionScenePreset {
  if (pathname === '/' || pathname === '') return 'landing';
  if (pathname === '/app' || pathname === '/app/') {
    return conversationOpen ? 'reading' : 'oracle';
  }
  if (pathname.startsWith('/app/deck')) return 'deck';
  if (pathname.startsWith('/app/diary')) return 'diary';
  if (pathname.startsWith('/app/collection')) return 'collection';
  if (
    pathname.startsWith('/app/explore') ||
    pathname.startsWith('/app/bazi') ||
    pathname.startsWith('/app/simulator') ||
    pathname.startsWith('/app/guardian')
  ) {
    return 'explore';
  }
  return 'profile';
}

export const PRESET_LABELS: Record<LusionScenePreset, { code: string; name: string }> = {
  landing: { code: 'SCENE 00', name: '星光序章' },
  oracle: { code: 'SCENE 01', name: '钴蓝神谕' },
  reading: { code: 'SCENE 01B', name: '静谧深读' },
  deck: { code: 'SCENE 02', name: '铂银画廊' },
  explore: { code: 'SCENE 03', name: '紫靛星涡' },
  diary: { code: 'SCENE 04', name: '松青地平' },
  collection: { code: 'SCENE 05', name: '棱镜穹顶' },
  profile: { code: 'SCENE 06', name: '石墨静域' },
};

interface LusionStageContextValue {
  activeSlot: number;
  setActiveSlot: React.Dispatch<React.SetStateAction<number>>;
  flipSignal: number;
  triggerFlip: () => void;
  burstSignal: number;
  triggerBurst: () => void;
  conversationOpen: boolean;
  setConversationOpen: (open: boolean) => void;
  scrollProgress: number;
  setScrollProgress: (progress: number) => void;
}

const LusionStageContext = createContext<LusionStageContextValue | null>(null);

export function LusionStageProvider({ children }: { children: React.ReactNode }) {
  const [activeSlot, setActiveSlot] = useState(0);
  const [flipSignal, setFlipSignal] = useState(0);
  const [burstSignal, setBurstSignal] = useState(0);
  const [conversationOpen, setConversationOpen] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const triggerFlip = useCallback(() => setFlipSignal((n) => n + 1), []);
  const triggerBurst = useCallback(() => setBurstSignal((n) => n + 1), []);

  const value = useMemo<LusionStageContextValue>(
    () => ({
      activeSlot,
      setActiveSlot,
      flipSignal,
      triggerFlip,
      burstSignal,
      triggerBurst,
      conversationOpen,
      setConversationOpen,
      scrollProgress,
      setScrollProgress,
    }),
    [activeSlot, flipSignal, triggerFlip, burstSignal, triggerBurst, conversationOpen, scrollProgress],
  );

  return <LusionStageContext.Provider value={value}>{children}</LusionStageContext.Provider>;
}

export function useLusionStage() {
  const ctx = useContext(LusionStageContext);
  if (!ctx) {
    throw new Error('useLusionStage must be used inside LusionStageProvider');
  }
  return ctx;
}
