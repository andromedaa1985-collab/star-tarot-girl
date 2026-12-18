import React, { Suspense, useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Sparkles, User, Compass, Book, Layers, Moon, Sun, Settings, X, ArrowUpRight } from 'lucide-react';
import clsx from 'clsx';
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from 'motion/react';
import { useAppContext } from '../store';
import { CloudSyncNotice } from './CloudSyncNotice';
import { WorkspaceStorageNotice } from './WorkspaceStorageNotice';
import RouteTransition from './ui/RouteTransition';
import LusionCursor from './LusionCursor';
import LusionIntroCurtain from './LusionIntroCurtain';
import LusionRollingText from './LusionRollingText';
import {
  LusionStageProvider,
  PRESET_LABELS,
  resolvePresetForPath,
  useLusionStage,
} from './LusionStageContext';
import { MOTION_DURATION, MOTION_EASE } from '../lib/uiMotion';

const LusionWebGLStage = React.lazy(() => import('./LusionWebGLStage'));

interface NavRoute {
  to: string;
  label: string;
  shortLabel: string;
  code: string;
  icon: React.ReactNode;
  end?: boolean;
  activePaths?: readonly string[];
}

const PRIMARY_NAV: readonly NavRoute[] = [
  { to: '/app', label: '今日抽牌', shortLabel: '今日', code: '01', icon: <Sparkles size={18} />, end: true },
  { to: '/app/deck', label: '二十二牌库', shortLabel: '牌库', code: '02', icon: <Layers size={18} /> },
  {
    to: '/app/explore',
    label: '主题探索',
    shortLabel: '探索',
    code: '03',
    icon: <Compass size={18} />,
    activePaths: ['/app/bazi', '/app/simulator', '/app/guardian', '/app/collection'],
  },
  { to: '/app/diary', label: '占卜日记', shortLabel: '日记', code: '04', icon: <Book size={18} /> },
  {
    to: '/app/profile',
    label: '我的档案',
    shortLabel: '我的',
    code: '05',
    icon: <User size={18} />,
    activePaths: ['/app/settings', '/app/about', '/app/analytics', '/app/admin'],
  },
];

const DRAWER_LINKS = [
  { to: '/app', label: '今日抽牌', code: '01 · 钴蓝神谕', end: true },
  { to: '/app/deck', label: '二十二牌库', code: '02 · 铂银画廊' },
  { to: '/app/explore', label: '主题探索', code: '03 · 紫靛星涡' },
  { to: '/app/diary', label: '占卜日记', code: '04 · 松青地平' },
  { to: '/app/collection', label: '收藏图鉴', code: '05 · 棱镜穹顶' },
  { to: '/app/profile', label: '我的档案', code: '06 · 石墨静域' },
  { to: '/app/settings', label: '设置与存档', code: '07 · SETTINGS' },
] as const;

function isRouteActive(pathname: string, item: { to: string; end?: boolean; activePaths?: readonly string[] }) {
  if (pathname === item.to) return true;
  if (!item.end && pathname.startsWith(`${item.to}/`)) return true;
  return Boolean(item.activePaths?.some((p) => pathname === p || pathname.startsWith(`${p}/`)));
}

export default function Layout() {
  return (
    <LusionStageProvider>
      <LayoutShell />
    </LusionStageProvider>
  );
}

function LayoutShell() {
  const { pathname } = useLocation();
  const { theme, setTheme } = useAppContext();
  const [menuOpen, setMenuOpen] = useState(false);
  const reducedMotion = useReducedMotion();

  const {
    activeSlot,
    setActiveSlot,
    flipSignal,
    burstSignal,
    conversationOpen,
  } = useLusionStage();

  const activePreset = resolvePresetForPath(pathname, conversationOpen);
  const sceneMeta = PRESET_LABELS[activePreset];

  return (
    <div className="rail-app font-sans">
      <LusionIntroCurtain />
      <LusionCursor />

      {/* ONE persistent WebGL 3D world that smoothly morphs palette, formation, lighting & camera across every route */}
      <Suspense fallback={null}>
        <LusionWebGLStage
          preset={activePreset}
          activeSlot={activeSlot}
          onSlotChange={setActiveSlot}
          flipSignal={flipSignal}
          burstSignal={burstSignal}
          desktopArcOffsetX={2.28}
        />
      </Suspense>

      {/* Floating Lusion Top Frame Navigation */}
      <header className="lusion-topbar">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <Link to="/app" className="lusion-brand shrink-0" data-cursor="HOME">
            <span className="lusion-brand-dot" aria-hidden="true" />
            <span className="lusion-brand-name">塔罗少女</span>
            <span className="lusion-brand-sub">TAROT GIRL · 3D</span>
          </Link>

          <AnimatePresence mode="wait">
            <motion.span
              key={activePreset}
              initial={reducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.24, ease: MOTION_EASE }}
              className="lusion-scene-chip"
            >
              <span className="lusion-eyebrow-pill-dot" aria-hidden="true" />
              <span className="hidden xl:inline">{sceneMeta.code} · {sceneMeta.name}</span>
              <span className="xl:hidden">{sceneMeta.code.replace('SCENE ', '')} · {sceneMeta.name}</span>
            </motion.span>
          </AnimatePresence>
        </div>

        <nav className="lusion-desktop-nav" aria-label="主导航">
          {PRIMARY_NAV.map((item) => {
            const active = isRouteActive(pathname, item);
            return (
              <Link
                key={item.to}
                to={item.to}
                data-cursor="OPEN"
                aria-current={active ? 'page' : undefined}
                className={clsx('lusion-desktop-link', active && 'active')}
              >
                <LusionRollingText text={item.label} />
              </Link>
            );
          })}
        </nav>

        <div className="lusion-top-actions">
          <button
            type="button"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={theme === 'dark' ? '切换浅色画廊' : '切换深色暗场'}
            className="lusion-icon-pill"
          >
            {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-label="打开全站导航目录"
            className="lusion-menu-pill"
          >
            <LusionRollingText text="目录" />
            <span className="lusion-menu-dots" aria-hidden="true">
              <span />
              <span />
            </span>
          </button>
        </div>
      </header>

      <main className="rail-main" id="app-main">
        <WorkspaceStorageNotice />
        <CloudSyncNotice />
        <RouteTransition>
          <Outlet />
        </RouteTransition>
      </main>

      {/* Lusion Floating Curved Navigation Drawer */}
      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.button
              type="button"
              aria-label="关闭导航目录"
              className="lusion-drawer-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.18 }}
              onClick={() => setMenuOpen(false)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="全站导航目录"
              className="lusion-drawer"
              initial={reducedMotion ? false : { opacity: 0, x: 36, scale: 0.98 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 36, scale: 0.98 }}
              transition={{ duration: reducedMotion ? 0 : 0.26, ease: MOTION_EASE }}
            >
              <div>
                <div className="mb-6 flex items-center justify-between border-b border-apple-border pb-4">
                  <span className="font-mono text-xs font-semibold tracking-[0.16em] text-apple-text-muted">
                    NAVIGATION // 场景目录
                  </span>
                  <button
                    type="button"
                    onClick={() => setMenuOpen(false)}
                    aria-label="关闭目录"
                    className="lusion-circle-btn"
                  >
                    <X size={16} aria-hidden="true" />
                  </button>
                </div>

                <nav className="flex flex-col gap-1" aria-label="扩展目录">
                  {DRAWER_LINKS.map((link) => {
                    const active = isRouteActive(pathname, link);
                    return (
                      <Link
                        key={link.to}
                        to={link.to}
                        data-cursor="OPEN"
                        onClick={() => setMenuOpen(false)}
                        className={clsx('lusion-drawer-link', active && 'active')}
                      >
                        <LusionRollingText text={link.label} />
                        <span className="inline-flex items-center gap-2">
                          <span className="lusion-drawer-link-code">{link.code}</span>
                          <ArrowUpRight size={17} aria-hidden="true" />
                        </span>
                      </Link>
                    );
                  })}
                </nav>
              </div>

              <div className="mt-8 flex items-center justify-between gap-3 border-t border-apple-border pt-5">
                <Link
                  to="/app/settings"
                  onClick={() => setMenuOpen(false)}
                  className="inline-flex items-center gap-2 text-xs font-medium text-apple-text-muted hover:text-apple-text"
                >
                  <Settings size={15} aria-hidden="true" />
                  <span>存档与同步设置</span>
                </Link>
                <button
                  type="button"
                  onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                  className="rail-button-secondary min-h-9 px-3.5 py-1.5 text-xs"
                >
                  {theme === 'dark' ? '切至浅色' : '切至暗场'}
                </button>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Mobile Floating Capsule Dock (<1024px) */}
      <LayoutGroup id="rail-mobile-navigation">
        <motion.nav layoutRoot className="rail-mobile-nav" aria-label="主导航">
          {PRIMARY_NAV.map((item) => {
            const active = isRouteActive(pathname, item);
            return (
              <Link
                key={item.to}
                to={item.to}
                data-animated-nav="true"
                aria-current={active ? 'page' : undefined}
                className={clsx('rail-nav-item', active && 'active')}
              >
                {active && (
                  <motion.span
                    aria-hidden="true"
                    className="rail-nav-indicator"
                    layoutId="selected-navigation"
                    layoutDependency={pathname}
                    initial={false}
                    transition={{ duration: reducedMotion ? 0 : MOTION_DURATION.standard, ease: MOTION_EASE }}
                  />
                )}
                <span className="rail-nav-icon" aria-hidden="true">{item.icon}</span>
                <span className="rail-nav-label">{item.shortLabel}</span>
              </Link>
            );
          })}
        </motion.nav>
      </LayoutGroup>
    </div>
  );
}
