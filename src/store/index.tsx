import type { TarotPosition } from '../lib/tarotRandom';
import { ENTITLEMENT_UPDATED_EVENT } from '../lib/aiClient';
import React, { createContext, useContext, useState, ReactNode } from 'react';
import {
  defaultMembership,
  normalizeMembership,
  type MembershipState,
} from '../lib/membership';
import {
  activateToday,
  defaultEngagement,
  normalizeEngagement,
  recordAppEvent,
  type AppEvent,
  type EngagementState,
} from '../lib/engagement';
import { saveAutoRecoveryPoint } from '../lib/appBackup';
import { normalizeGeneratedStorageValue, type GenerationKind } from '../lib/generationTrace';
import { trackAnalyticsEvent } from '../lib/analyticsClient';
import { applyEntitlementSnapshot, fetchCurrentEntitlements } from '../lib/entitlementClient';
import { getStoredAccountSession } from '../lib/accountClient';
import { canPersistWorkspace, writeWorkspaceStorage } from '../lib/workspacePersistence';
import { appendConversationCardDrop, normalizeCollectionDrops, type CollectionDropEvent, type ConversationCardCompletion, type NewCollectionCardDrop } from '../lib/collectionCards';

// --- Constants & Data ---
export const LEVEL_THRESHOLDS = [0, 100, 300, 600, 1000, 1500, 2500, 4000];
export const LEVEL_TITLES = ["萍水相逢", "星光交汇", "灵魂共振", "命运羁绊", "星辰之主", "时空旅者", "造物之音", "永恒守护"];

export const FRAGMENTS_POOL = [
  { id: 'f1', name: '破碎的星光', rarity: 'N', icon: '✨', desc: '微弱的星光，似乎在诉说着什么。' },
  { id: 'f2', name: '占星者的草稿', rarity: 'N', icon: '📜', desc: '写满神秘符号的羊皮纸。' },
  { id: 'n3', name: '褪色的塔罗', rarity: 'N', icon: '🃏', desc: '边缘泛黄的普通纸牌，失去了魔力。' },
  { id: 'n4', name: '干枯的迷迭香', rarity: 'N', icon: '🌿', desc: '常用于占卜仪式的香草，已经失去了香气。' },
  { id: 'n5', name: '黯淡的水晶', rarity: 'N', icon: '💎', desc: '不再发光的廉价水晶碎块。' },
  { id: 'n6', name: '断裂的钟摆', rarity: 'N', icon: '🪀', desc: '曾经用来寻找失物的灵摆。' },
  { id: 'f3', name: '流泪的玫瑰', rarity: 'R', icon: '🌹', desc: '永不凋零，却永远在滴落露水。' },
  { id: 'f4', name: '破晓的提灯', rarity: 'R', icon: '🏮', desc: '能照亮迷途者前行的道路。' },
  { id: 'r3', name: '银月之镜', rarity: 'R', icon: '🪞', desc: '能在镜面中看到短暂的未来残影。' },
  { id: 'r4', name: '低语的海螺', rarity: 'R', icon: '🐚', desc: '贴在耳边能听到星海的潮汐声。' },
  { id: 'f5', name: '深渊的星屑', rarity: 'SR', icon: '🌌', desc: '来自宇宙深处的神秘物质。' },
  { id: 'f6', name: '逆流的沙漏', rarity: 'SR', icon: '⏳', desc: '据说能让时间短暂倒流。' },
  { id: 'sr3', name: '命运之轮的辐条', rarity: 'SR', icon: '🎡', desc: '命运之轮上脱落的碎片，蕴含改变运势的力量。' },
  { id: 'f7', name: '命运的纺锤', rarity: 'SSR', icon: '🧵', desc: '编织命运之线的神器。' },
  { id: 'f8', name: '愚者的王冠', rarity: 'SSR', icon: '👑', desc: '只有看破虚妄之人才能戴上。' },
];

export interface Message {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: number;
  replyToMessageId?: string;
  sourceQuestion?: string;
  readingId?: string;
  cardImage?: string;
  cardImages?: string[];
  cardPositions?: TarotPosition[];
  generationId?: string;
  generationKind?: GenerationKind;
  generatedAt?: string;
  model?: string;
  usedFallback?: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  gender: 'male' | 'female';
  birthDate: string;
  birthTime: string;
  birthLocation: string;
  currentLocation: string;
}

export interface SimulatorState {
  precisionMode?: boolean;
  dilemma: string;
  choiceA: string;
  choiceB: string;
  result: any | null;
  decisionCriteria?: Array<{ id: string; label: string; weight: number; scoreA: number; scoreB: number }>;
}

export interface TarotReading {
  id: string;
  date: string;
  question: string;
  cards: string;
  summary: string;
  cardImage?: string;
  cardImages?: string[];
  cardPositions?: TarotPosition[];
  generationId?: string;
  generationKind?: GenerationKind;
  generatedAt?: string;
  model?: string;
  usedFallback?: boolean;
}

export interface SimulationHistoryEntry {
  id: string;
  date: string;
  dilemma: string;
  choiceA: string;
  choiceB: string;
  advice: string;
  result: any;
  analysisKind?: 'comparison' | 'ai';
  decisionCriteria?: Array<{ id: string; label: string; weight: number; scoreA: number; scoreB: number }>;
  generationId?: string;
  generationKind?: GenerationKind;
  generatedAt?: string;
  model?: string;
  usedFallback?: boolean;
}

export interface DiaryEntry {
  id: string;
  date: string;
  mood: 'great' | 'good' | 'neutral' | 'bad' | 'awful';
  content: string;
  tags: string[];
  aiReview?: string;
  updatedAt?: string;
}

export interface ReviewEntry {
  id: string;
  date: string;
  content: string;
  rangeLabel?: string;
  startDate?: string;
  endDate?: string;
  entryCount?: number;
  entryIds?: string[];
  sourceSignature?: string;
  generationId?: string;
  generationKind?: GenerationKind;
  generatedAt?: string;
  model?: string;
  usedFallback?: boolean;
}

export interface CompanionMessage {
  id: string;
  role: 'user' | 'ai';
  text: string;
  timestamp: number;
  generationId?: string;
  generationKind?: GenerationKind;
  generatedAt?: string;
  model?: string;
  usedFallback?: boolean;
}

export interface AppSettings {
  hapticsEnabled: boolean;
  darkMode: boolean;
  bgmEnabled: boolean;
  notificationPreferences?: { daily: boolean; energy: boolean; updates: boolean };
  guardianLetterStatus?: { date: string; usedFallback: boolean; generatedAt: string };
  baziEditor?: { profileId: string | null; activeProfileId: string | null };
}

interface AppState {
  bondExp: number;
  setBondExp: React.Dispatch<React.SetStateAction<number>>;
  bondLevel: number;
  setBondLevel: React.Dispatch<React.SetStateAction<number>>;
  energy: number;
  setEnergy: React.Dispatch<React.SetStateAction<number>>;
  fragments: any[];
  setFragments: React.Dispatch<React.SetStateAction<any[]>>;
  collectionDrops: CollectionDropEvent[];
  awardConversationCard: (input: ConversationCardCompletion & { ownerId: string | null }) => void;
  latestCardDrop: NewCollectionCardDrop | null;
  dismissCardDrop: () => void;
  messages: Message[];
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  cardImage: string;
  setCardImage: React.Dispatch<React.SetStateAction<string>>;
  communityPosts: any[];
  setCommunityPosts: React.Dispatch<React.SetStateAction<any[]>>;
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  userName: string;
  setUserName: React.Dispatch<React.SetStateAction<string>>;
  preferredAddress: string;
  setPreferredAddress: React.Dispatch<React.SetStateAction<string>>;
  preferredAddressPromptDismissed: boolean;
  setPreferredAddressPromptDismissed: React.Dispatch<React.SetStateAction<boolean>>;
  userAvatar: string | null;
  setUserAvatar: React.Dispatch<React.SetStateAction<string | null>>;
  companionOutfit: string;
  setCompanionOutfit: React.Dispatch<React.SetStateAction<string>>;
  theme: 'light' | 'dark';
  setTheme: React.Dispatch<React.SetStateAction<'light' | 'dark'>>;
  baziResult: any | null;
  setBaziResult: React.Dispatch<React.SetStateAction<any | null>>;
  baziFormData: any;
  setBaziFormData: React.Dispatch<React.SetStateAction<any>>;
  baziMessages: Message[];
  setBaziMessages: React.Dispatch<React.SetStateAction<Message[]>>;
  profiles: UserProfile[];
  setProfiles: React.Dispatch<React.SetStateAction<UserProfile[]>>;
  activeProfileId: string | null;
  setActiveProfileId: React.Dispatch<React.SetStateAction<string | null>>;
  simulatorState: SimulatorState;
  setSimulatorState: React.Dispatch<React.SetStateAction<SimulatorState>>;
  tarotReadings: TarotReading[];
  setTarotReadings: React.Dispatch<React.SetStateAction<TarotReading[]>>;
  simulationHistory: SimulationHistoryEntry[];
  setSimulationHistory: React.Dispatch<React.SetStateAction<SimulationHistoryEntry[]>>;
  diaryEntries: DiaryEntry[];
  setDiaryEntries: React.Dispatch<React.SetStateAction<DiaryEntry[]>>;
  reviewHistory: ReviewEntry[];
  setReviewHistory: React.Dispatch<React.SetStateAction<ReviewEntry[]>>;
  guardianMessages: CompanionMessage[];
  setGuardianMessages: React.Dispatch<React.SetStateAction<CompanionMessage[]>>;
  dailyLetter: string | null;
  setDailyLetter: React.Dispatch<React.SetStateAction<string | null>>;
  dailyLetterDate: string | null;
  setDailyLetterDate: React.Dispatch<React.SetStateAction<string | null>>;
  dailyRewardDate: string | null;
  setDailyRewardDate: React.Dispatch<React.SetStateAction<string | null>>;
  checkInStreak: number;
  setCheckInStreak: React.Dispatch<React.SetStateAction<number>>;
  lastCheckInDate: string | null;
  setLastCheckInDate: React.Dispatch<React.SetStateAction<string | null>>;
  membership: MembershipState;
  setMembership: React.Dispatch<React.SetStateAction<MembershipState>>;
  engagement: EngagementState;
  setEngagement: React.Dispatch<React.SetStateAction<EngagementState>>;
  appEvents: AppEvent[];
  setAppEvents: React.Dispatch<React.SetStateAction<AppEvent[]>>;
}

const AppContext = createContext<AppState | undefined>(undefined);

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const saved = localStorage.getItem(key);
    if (saved === null) return fallback;
    return normalizeGeneratedStorageValue(key, JSON.parse(saved)) as T;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const workspaceOwner = React.useRef(getStoredAccountSession()?.user.id || null);
  const persistWorkspaceValue = (key: string, value: string) => {
    void writeWorkspaceStorage(workspaceOwner.current, key, value).catch(() => undefined);
  };
  const [bondExp, setBondExp] = useState(() => readStoredJson('bondExp', 0));
  const [bondLevel, setBondLevel] = useState(() => readStoredJson('bondLevel', 1));
  const [energy, setEnergy] = useState(() => readStoredJson('energy', 5));
  const [fragments, setFragments] = useState<any[]>(() => readStoredJson('fragments', []));
  const [collectionDrops, setCollectionDrops] = useState<CollectionDropEvent[]>(() => normalizeCollectionDrops(readStoredJson('collectionDrops', [])));
  const collectionDropsRef = React.useRef(collectionDrops);
  const [latestCardDrop, setLatestCardDrop] = useState<NewCollectionCardDrop | null>(null);
  const mountedRef = React.useRef(true);
  const persistenceReadyRef = React.useRef(false);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);
  const awardConversationCard = React.useCallback((input: ConversationCardCompletion & { ownerId: string | null }) => {
    if (!mountedRef.current || input.ownerId !== workspaceOwner.current || !canPersistWorkspace(workspaceOwner.current)) return;
    // Calculate once outside a React state updater: Strict Mode may repeat updaters.
    const award = appendConversationCardDrop(collectionDropsRef.current, input);
    if (!award.event) return;
    collectionDropsRef.current = award.events;
    setCollectionDrops(award.events);
    if (award.event.cardId) setLatestCardDrop(award.event as NewCollectionCardDrop);
  }, []);
  const dismissCardDrop = React.useCallback(() => setLatestCardDrop(null), []);
  const [messages, setMessages] = useState<Message[]>(() => {
    return readStoredJson<Message[]>('messages', [
      {
        id: 'init',
        role: 'ai',
        text: '你好呀，我是塔罗少女。初次见面，让我为你指引前方的道路吧。✨\n\n在这里，你可以向我倾诉任何烦恼，我会为你抽取塔罗牌进行占卜。目前我掌握了以下几种占卜模式：\n1. **单张指引**：快速解答你当下的疑惑或提供今日运势。\n2. **圣三角**：通过三张牌分别解读你的过去、现在和未来。\n3. **爱情十字**：专门为你解析感情状况与发展趋势。\n4. **事业岔路**：当你面临选择时，帮你分析不同选择的走向。\n\n你可以直接点击下方的快捷按钮，或者在输入框告诉我你想占卜什么内容哦~',
        timestamp: Date.now()
      }
    ]);
  });
  const [cardImage, setCardImage] = useState(() => readStoredJson('cardImage', '/default-card.png'));
  const [communityPosts, setCommunityPosts] = useState<any[]>(() => readStoredJson('communityPosts', []));
  const [settings, setSettings] = useState<AppSettings>(() => {
    return readStoredJson<AppSettings>('settings', {
      hapticsEnabled: true,
      darkMode: false,
      bgmEnabled: false
    });
  });
  const [userName, setUserName] = useState(() => readStoredJson('userName', '塔罗旅人'));
  const [preferredAddress, setPreferredAddress] = useState(() => readStoredJson('preferredAddress', ''));
  const [preferredAddressPromptDismissed, setPreferredAddressPromptDismissed] = useState(() => {
    const saved = localStorage.getItem('preferredAddressPromptDismissed');
    if (saved !== null) return readStoredJson('preferredAddressPromptDismissed', false);
    return Boolean(readStoredJson('preferredAddress', ''));
  });
  const [userAvatar, setUserAvatar] = useState<string | null>(() => readStoredJson<string | null>('userAvatar', null));
  const [companionOutfit, setCompanionOutfit] = useState<string>(() => {
    const saved = localStorage.getItem('companionOutfit');
    if (!saved) return 'auto';
    try {
      return JSON.parse(saved);
    } catch {
      return saved;
    }
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'light';
  });
  const [baziResult, setBaziResult] = useState<any | null>(() => readStoredJson('baziResult', null));
  const [baziFormData, setBaziFormData] = useState<any>(() => {
    const parsed = readStoredJson<any | null>('baziFormData', null);
    return {
      name: parsed?.name || '',
      gender: parsed?.gender || 'male',
      birthDate: parsed?.birthDate || '',
      birthTime: parsed?.birthTime || '',
      birthLocation: parsed?.birthLocation || parsed?.location || '',
      currentLocation: parsed?.currentLocation || ''
    };
  });
  const [baziMessages, setBaziMessages] = useState<Message[]>(() => readStoredJson('baziMessages', []));
  const [profiles, setProfiles] = useState<UserProfile[]>(() => readStoredJson('profiles', []));
  const [activeProfileId, setActiveProfileId] = useState<string | null>(() => readStoredJson<string | null>('activeProfileId', null));
  const [simulatorState, setSimulatorState] = useState<SimulatorState>(() => readStoredJson('simulatorState', { dilemma: '', choiceA: '', choiceB: '', result: null }));
  const [tarotReadings, setTarotReadings] = useState<TarotReading[]>(() => readStoredJson('tarotReadings', []));
  const [simulationHistory, setSimulationHistory] = useState<SimulationHistoryEntry[]>(() => readStoredJson('simulationHistory', []));
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>(() => readStoredJson('diaryEntries', []));
  const [reviewHistory, setReviewHistory] = useState<ReviewEntry[]>(() => readStoredJson('reviewHistory', []));
  const [guardianMessages, setGuardianMessages] = useState<CompanionMessage[]>(() => readStoredJson('guardianMessages', []));
  const [dailyLetter, setDailyLetter] = useState<string | null>(() => readStoredJson<string | null>('dailyLetter', null));
  const [dailyLetterDate, setDailyLetterDate] = useState<string | null>(() => readStoredJson<string | null>('dailyLetterDate', null));
  const [dailyRewardDate, setDailyRewardDate] = useState<string | null>(() => readStoredJson<string | null>('dailyRewardDate', null));
  const [checkInStreak, setCheckInStreak] = useState<number>(() => readStoredJson('checkInStreak', 0));
  const [lastCheckInDate, setLastCheckInDate] = useState<string | null>(() => readStoredJson<string | null>('lastCheckInDate', null));
  const [membership, setMembership] = useState<MembershipState>(() => {
    const saved = localStorage.getItem('membership');
    if (!saved) return normalizeMembership(defaultMembership);
    try {
      return normalizeMembership(JSON.parse(saved));
    } catch {
      return normalizeMembership(defaultMembership);
    }
  });
  React.useEffect(() => {
    // Refresh every gated view at expiry, even when the current page stays open.
    const now = Date.now();
    const deadlines = [membership.expiresAt, membership.testerExpiresAt, ...Object.values(membership.featureExpiresAt)]
      .map(value => Date.parse(value || '')).filter(value => Number.isFinite(value) && value > now);
    if (!deadlines.length) return;
    const nextDeadline = Math.min(...deadlines);
    const refreshIfExpired = () => {
      if (Date.now() >= nextDeadline) setMembership(current => ({ ...current }));
    };
    const timer = window.setTimeout(refreshIfExpired, Math.min(nextDeadline - now + 25, 2_147_483_647));
    window.addEventListener('focus', refreshIfExpired);
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', refreshIfExpired); };
  }, [membership]);
  const [engagement, setEngagement] = useState<EngagementState>(() => {
    const saved = localStorage.getItem('engagement');
    if (!saved) return defaultEngagement;
    try {
      return activateToday(normalizeEngagement(JSON.parse(saved)));
    } catch {
      return defaultEngagement;
    }
  });
  const [appEvents, setAppEvents] = useState<AppEvent[]>(() => {
    return readStoredJson('appEvents', []);
  });

  React.useEffect(() => {
    setAppEvents((events) => recordAppEvent(events, 'session_start', { activeDays: engagement.activeDays }));
  }, []);

  React.useEffect(() => {
    const update = (event: Event) => {
      const { userId, snapshot } = (event as CustomEvent).detail || {};
      if (userId !== getStoredAccountSession()?.user.id || !canPersistWorkspace(workspaceOwner.current)) return;
      applyEntitlementSnapshot(snapshot, { setMembership, setEnergy });
    };
    window.addEventListener(ENTITLEMENT_UPDATED_EVENT, update);
    return () => window.removeEventListener(ENTITLEMENT_UPDATED_EVENT, update);
  }, []);

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Trial/order return owns the next entitlement snapshot. An older initial
    // GET must not arrive afterwards and overwrite its newly granted rights.
    if (params.get('trial') === '1' || (params.get('payment') && params.get('order'))) return;
    fetchCurrentEntitlements()
      .then((snapshot) => {
        if (!canPersistWorkspace(workspaceOwner.current)) return;
        applyEntitlementSnapshot(snapshot, { setMembership, setEnergy });
        if (snapshot.rewards?.checkin) setLastCheckInDate(snapshot.rewards.checkin);
        if (snapshot.rewards?.mission) setDailyRewardDate(snapshot.rewards.mission);
        if (snapshot.rewards?.checkInStreak) setCheckInStreak(snapshot.rewards.checkInStreak);
        if (snapshot.rewards?.return) setEngagement(value => ({ ...value, returnRewardDate: snapshot.rewards.return }));
      })
      .catch(() => undefined);
  }, []);

  React.useEffect(() => {
    const latestEvent = appEvents[0];
    if (!latestEvent) return;
    void trackAnalyticsEvent(latestEvent);
  }, [appEvents]);

  const persistIfHydrated = (key: string, value: string) => {
    if (!persistenceReadyRef.current) return;
    persistWorkspaceValue(key, value);
  };

  React.useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    persistIfHydrated('theme', theme);
  }, [theme]);

  React.useEffect(() => {
    persistIfHydrated('bondExp', JSON.stringify(bondExp));
  }, [bondExp]);

  React.useEffect(() => {
    persistIfHydrated('bondLevel', JSON.stringify(bondLevel));
  }, [bondLevel]);

  React.useEffect(() => {
    persistIfHydrated('energy', JSON.stringify(energy));
  }, [energy]);

  React.useEffect(() => {
    persistIfHydrated('fragments', JSON.stringify(fragments));
  }, [fragments]);

  React.useEffect(() => {
    persistIfHydrated('collectionDrops', JSON.stringify(collectionDrops));
  }, [collectionDrops]);

  React.useEffect(() => {
    persistIfHydrated('messages', JSON.stringify(messages));
  }, [messages]);

  React.useEffect(() => {
    persistIfHydrated('cardImage', JSON.stringify(cardImage));
  }, [cardImage]);

  React.useEffect(() => {
    persistIfHydrated('communityPosts', JSON.stringify(communityPosts));
  }, [communityPosts]);

  React.useEffect(() => {
    persistIfHydrated('settings', JSON.stringify(settings));
  }, [settings]);

  React.useEffect(() => {
    persistIfHydrated('userName', JSON.stringify(userName));
  }, [userName]);

  React.useEffect(() => {
    persistIfHydrated('preferredAddress', JSON.stringify(preferredAddress));
  }, [preferredAddress]);

  React.useEffect(() => {
    persistIfHydrated('preferredAddressPromptDismissed', JSON.stringify(preferredAddressPromptDismissed));
  }, [preferredAddressPromptDismissed]);

  React.useEffect(() => {
    persistIfHydrated('userAvatar', JSON.stringify(userAvatar));
  }, [userAvatar]);

  React.useEffect(() => {
    persistIfHydrated('companionOutfit', JSON.stringify(companionOutfit));
  }, [companionOutfit]);

  React.useEffect(() => {
    persistIfHydrated('baziResult', JSON.stringify(baziResult));
  }, [baziResult]);

  React.useEffect(() => {
    persistIfHydrated('baziFormData', JSON.stringify(baziFormData));
  }, [baziFormData]);

  React.useEffect(() => {
    persistIfHydrated('baziMessages', JSON.stringify(baziMessages));
  }, [baziMessages]);

  React.useEffect(() => {
    persistIfHydrated('profiles', JSON.stringify(profiles));
  }, [profiles]);

  React.useEffect(() => {
    persistIfHydrated('activeProfileId', JSON.stringify(activeProfileId));
  }, [activeProfileId]);

  React.useEffect(() => {
    persistIfHydrated('simulatorState', JSON.stringify(simulatorState));
  }, [simulatorState]);

  React.useEffect(() => {
    persistIfHydrated('tarotReadings', JSON.stringify(tarotReadings));
  }, [tarotReadings]);

  React.useEffect(() => {
    persistIfHydrated('simulationHistory', JSON.stringify(simulationHistory));
  }, [simulationHistory]);

  React.useEffect(() => {
    persistIfHydrated('diaryEntries', JSON.stringify(diaryEntries));
  }, [diaryEntries]);

  React.useEffect(() => {
    persistIfHydrated('reviewHistory', JSON.stringify(reviewHistory));
  }, [reviewHistory]);

  React.useEffect(() => {
    persistIfHydrated('guardianMessages', JSON.stringify(guardianMessages));
  }, [guardianMessages]);

  React.useEffect(() => {
    persistIfHydrated('dailyLetter', JSON.stringify(dailyLetter));
  }, [dailyLetter]);

  React.useEffect(() => {
    persistIfHydrated('dailyLetterDate', JSON.stringify(dailyLetterDate));
  }, [dailyLetterDate]);

  React.useEffect(() => {
    persistIfHydrated('dailyRewardDate', JSON.stringify(dailyRewardDate));
  }, [dailyRewardDate]);

  React.useEffect(() => {
    persistIfHydrated('checkInStreak', JSON.stringify(checkInStreak));
  }, [checkInStreak]);

  React.useEffect(() => {
    persistIfHydrated('lastCheckInDate', JSON.stringify(lastCheckInDate));
  }, [lastCheckInDate]);

  React.useEffect(() => {
    persistIfHydrated('membership', JSON.stringify(membership));
  }, [membership]);

  React.useEffect(() => {
    persistIfHydrated('engagement', JSON.stringify(engagement));
  }, [engagement]);

  React.useEffect(() => {
    persistIfHydrated('appEvents', JSON.stringify(appEvents));
  }, [appEvents]);

  React.useEffect(() => {
    persistenceReadyRef.current = true;
    return () => { persistenceReadyRef.current = false; };
  }, []);

  React.useEffect(() => {
    const handle = window.setTimeout(() => {
      if (canPersistWorkspace(workspaceOwner.current)) saveAutoRecoveryPoint('auto').catch(() => undefined);
    }, 2600);

    return () => window.clearTimeout(handle);
  }, [
    messages,
    collectionDrops,
    baziResult,
    baziMessages,
    profiles,
    tarotReadings,
    simulationHistory,
    diaryEntries,
    reviewHistory,
    guardianMessages,
    membership,
    energy,
  ]);

  const contextValue = React.useMemo<AppState>(() => ({
    bondExp, setBondExp,
    bondLevel, setBondLevel,
    energy, setEnergy,
    fragments, setFragments,
    collectionDrops, awardConversationCard, latestCardDrop, dismissCardDrop,
    messages, setMessages,
    cardImage, setCardImage,
    communityPosts, setCommunityPosts,
    settings, setSettings,
    userName, setUserName,
    preferredAddress, setPreferredAddress,
    preferredAddressPromptDismissed, setPreferredAddressPromptDismissed,
    userAvatar, setUserAvatar,
    companionOutfit, setCompanionOutfit,
    theme, setTheme,
    baziResult, setBaziResult,
    baziFormData, setBaziFormData,
    baziMessages, setBaziMessages,
    profiles, setProfiles,
    activeProfileId, setActiveProfileId,
    simulatorState, setSimulatorState,
    tarotReadings, setTarotReadings,
    simulationHistory, setSimulationHistory,
    diaryEntries, setDiaryEntries,
    reviewHistory, setReviewHistory,
    guardianMessages, setGuardianMessages,
    dailyLetter, setDailyLetter,
    dailyLetterDate, setDailyLetterDate,
    dailyRewardDate, setDailyRewardDate,
    checkInStreak, setCheckInStreak,
    lastCheckInDate, setLastCheckInDate,
    membership, setMembership,
    engagement, setEngagement,
    appEvents, setAppEvents,
  }), [
    bondExp, bondLevel, energy, fragments, collectionDrops, awardConversationCard, latestCardDrop, dismissCardDrop,
    messages, cardImage, communityPosts, settings, userName, preferredAddress, preferredAddressPromptDismissed,
    userAvatar, companionOutfit, theme, baziResult, baziFormData, baziMessages, profiles, activeProfileId,
    simulatorState, tarotReadings, simulationHistory, diaryEntries, reviewHistory, guardianMessages,
    dailyLetter, dailyLetterDate, dailyRewardDate, checkInStreak, lastCheckInDate, membership, engagement, appEvents,
  ]);

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useAppContext must be used within an AppProvider');
  return context;
};
