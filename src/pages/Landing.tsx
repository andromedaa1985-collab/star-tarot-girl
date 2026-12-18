import React, { Suspense, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight, Moon, Rotate3d, Sparkles, Sun } from 'lucide-react';
import { markLandingIntroSeen } from '../lib/landingIntro';
import { TAROT_CARDS } from '../lib/tarotDeck';
import { useAppContext } from '../store';
import { MOTION_EASE } from '../lib/uiMotion';
import LusionCursor from '../components/LusionCursor';
import LusionIntroCurtain from '../components/LusionIntroCurtain';
import LusionRollingText from '../components/LusionRollingText';
import { LUSION_ROMAN_NUMERALS, LUSION_SHOWCASE_INDICES } from '../components/LusionWebGLStage';

const LusionWebGLStage = React.lazy(() => import('../components/LusionWebGLStage'));

const ritualChapters = [
  {
    index: '01',
    tag: 'REAL-TIME 3D',
    title: '把今天放在心上',
    copy: '拖拽旋转三维雕塑牌阵，轻点空间触发物理波纹。从一个问题、一种情绪，或一张今日牌开始。',
  },
  {
    index: '02',
    tag: 'INTERPRETATION',
    title: '慢慢读懂一张牌',
    copy: '先读清醒克制的今日指引。还想深聊时，沿着当前牌面继续追问感情、工作与当下选择。',
  },
  {
    index: '03',
    tag: 'ARCHIVE',
    title: '留下自己的答案',
    copy: '把每次牌迹与心情写进长期档案。隔几天回看，你会看见那些微小却真实的变化轨迹。',
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const { theme, setTheme } = useAppContext();
  const reducedMotion = useReducedMotion();
  const [stageSlot, setStageSlot] = useState(0);
  const [flipSignal, setFlipSignal] = useState(0);
  const [burstSignal, setBurstSignal] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  const enterRoute = React.useCallback((target = '/app') => {
    markLandingIntroSeen();
    navigate(target);
  }, [navigate]);

  const handleScroll = (event: React.UIEvent<HTMLElement>) => {
    const el = event.currentTarget;
    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const next = Math.max(0, Math.min(1, el.scrollTop / maxScroll));
    setScrollProgress(next);
  };

  const totalSlots = LUSION_SHOWCASE_INDICES.length;
  const cardIndex = LUSION_SHOWCASE_INDICES[stageSlot % totalSlots];
  const activeCard = TAROT_CARDS[cardIndex] ?? TAROT_CARDS[17];
  const activeRoman = LUSION_ROMAN_NUMERALS[activeCard.index] ?? 'XVII';

  const scrollStageLabel =
    scrollProgress < 0.32 ? '01 · 钴蓝神谕' : scrollProgress < 0.72 ? '02 · 紫靛星涡' : '03 · 终章绽放';

  return (
    <main onScroll={handleScroll} className="relative h-full overflow-y-auto bg-transparent font-sans text-apple-text">
      <LusionIntroCurtain />
      <LusionCursor />
      <Suspense fallback={null}>
        <LusionWebGLStage
          preset="landing"
          activeSlot={stageSlot}
          onSlotChange={setStageSlot}
          flipSignal={flipSignal}
          burstSignal={burstSignal}
          scrollProgress={scrollProgress}
          desktopArcOffsetX={2.28}
        />
      </Suspense>

      {/* Lusion Right-Edge Scroll Progress Rail (Desktop >=1024px) */}
      <aside aria-hidden="true" className="lusion-scroll-rail">
        <span className="font-mono text-[10px] tracking-[0.14em] text-apple-text-muted">
          {String(Math.round(scrollProgress * 100)).padStart(2, '0')}%
        </span>
        <div className="lusion-scroll-track">
          <div className="lusion-scroll-fill" style={{ transform: `scaleY(${Math.max(0.08, scrollProgress)})` }} />
        </div>
        <span className="font-mono text-[10px] tracking-[0.12em] text-[var(--lusion-cobalt)] [writing-mode:vertical-rl]">
          {scrollStageLabel}
        </span>
      </aside>

      {/* Mobile Bottom Floating Scroll-Scene Telemetry Pill (<1024px, glides in once scrolling) */}
      <div
        aria-hidden="true"
        data-visible={scrollProgress > 0.04 ? 'true' : 'false'}
        className="lusion-mobile-scroll-pill"
      >
        <span className="lusion-eyebrow-pill-dot" />
        <span className="font-mono text-[10px] font-semibold tracking-[0.12em] text-apple-text">
          {scrollStageLabel}
        </span>
        <span className="lusion-mobile-scroll-track">
          <span
            className="lusion-mobile-scroll-fill"
            style={{ transform: `scaleX(${Math.max(0.08, scrollProgress)})` }}
          />
        </span>
        <span className="font-mono text-[10px] tracking-[0.1em] text-apple-text-muted">
          {String(Math.round(scrollProgress * 100)).padStart(2, '0')}%
        </span>
      </div>

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[1360px] flex-col px-5 pt-[var(--app-safe-top)] pb-[var(--app-safe-bottom)] sm:px-9 lg:px-12">
        {/* Lusion Floating Header */}
        <header className="flex h-[78px] items-center justify-between gap-4 sm:h-[88px]">
          <a href="#top" aria-label="塔罗少女首页" className="lusion-brand" data-cursor="HOME">
            <span className="lusion-brand-dot" aria-hidden="true" />
            <span className="lusion-brand-name">塔罗少女</span>
            <span className="lusion-brand-sub">REAL-TIME 3D · 22 ARCANA</span>
          </a>

          <nav aria-label="首页导航" className="flex items-center gap-2 sm:gap-3">
            <a
              href="#ritual"
              data-cursor="SCROLL"
              className="hidden min-h-10 items-center px-3 text-sm font-medium text-apple-text-muted transition-colors hover:text-apple-text md:inline-flex"
            >
              <LusionRollingText text="如何体验" />
            </a>
            <button
              type="button"
              data-cursor="GALLERY"
              onClick={() => enterRoute('/app/deck')}
              className="hidden min-h-10 items-center px-3 text-sm font-medium text-apple-text-muted transition-colors hover:text-apple-text md:inline-flex"
            >
              <LusionRollingText text="二十二牌库" />
            </button>
            <button
              type="button"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={`切换至${theme === 'dark' ? '浅色画廊' : '深色暗场'}`}
              className="lusion-icon-pill"
            >
              {theme === 'dark' ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={() => enterRoute('/auth?next=/app')}
              className="lusion-menu-pill"
            >
              <LusionRollingText text="登录" />
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </nav>
        </header>

        {/* Full-Bleed Open 3D Spatial Hero */}
        <section id="top" aria-labelledby="landing-title" className="lusion-spatial-hud py-6 lg:py-8">
          <div className="lusion-spatial-hud-left">
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.5, delay: 0.06, ease: MOTION_EASE }}
              className="lusion-eyebrow-pill"
            >
              <span className="lusion-eyebrow-pill-dot" aria-hidden="true" />
              <span>WEBGL 3D SCULPTURAL TAROT STUDIO</span>
            </motion.div>

            <motion.h1
              id="landing-title"
              initial={reducedMotion ? false : { opacity: 0, y: 24, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: reducedMotion ? 0 : 0.64, delay: 0.14, ease: MOTION_EASE }}
              className="text-balance text-[44px] font-bold leading-[1.06] tracking-[-0.04em] sm:text-[60px] lg:text-[74px]"
            >
              给今天，<br />
              留一点<span className="text-[var(--lusion-cobalt)]">星光</span>。
            </motion.h1>

            <motion.p
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.56, delay: 0.22, ease: MOTION_EASE }}
              className="max-w-[38ch] text-pretty text-base leading-[1.85] text-apple-text-muted sm:text-[17px]"
            >
              全屏实时 3D 物理雕塑与二十二张白瓷机甲塔罗。向下滚动可观看背景 3D 空间随章节实时蜕变，拖拽画面旋转牌阵。
            </motion.p>

            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reducedMotion ? 0 : 0.56, delay: 0.3, ease: MOTION_EASE }}
              className="mt-2 flex flex-wrap items-center gap-3.5"
            >
              <button
                type="button"
                data-cursor="ENTER"
                onClick={() => enterRoute('/app')}
                className="lusion-pill-cta w-full sm:w-auto sm:min-w-[260px]"
              >
                <span className="inline-flex items-center gap-3">
                  <span className="lusion-pill-cta-dot" aria-hidden="true" />
                  <LusionRollingText text="进入今日抽牌" />
                </span>
                <span className="lusion-pill-cta-arrow" aria-hidden="true">
                  <ArrowRight size={16} />
                </span>
              </button>

              <button
                type="button"
                data-cursor="DECK"
                onClick={() => enterRoute('/app/deck')}
                className="rail-button-secondary min-h-[56px] px-6 backdrop-blur-xl"
              >
                <LusionRollingText text="浏览 22 张图鉴" />
              </button>
            </motion.div>

            <p className="font-mono text-xs tracking-[0.08em] text-apple-text-muted">
              SCROLL TO MORPH 3D WORLD · DRAG TO ORBIT · CLICK CARD TO FLIP
            </p>
          </div>

          <div className="lusion-3d-spacer" aria-hidden="true" />

          {/* Bottom-Right Live 3D Stage Controls */}
          <div className="lusion-spatial-hud-right">
            <div className="lusion-spatial-dock">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--lusion-cobalt)]">
                  ARCANA {String(activeCard.index).padStart(2, '0')} / 22 · {activeRoman} {activeCard.name}
                </p>
                <p className="mt-0.5 truncate text-xs text-apple-text-muted">{activeCard.keywords}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  data-cursor="FLIP"
                  onClick={() => setFlipSignal((n) => n + 1)}
                  className="lusion-chip-action"
                >
                  <Rotate3d size={14} aria-hidden="true" />
                  <span>翻转</span>
                </button>
                <button
                  type="button"
                  data-cursor="BURST"
                  onClick={() => setBurstSignal((n) => n + 1)}
                  className="lusion-chip-action"
                >
                  <Sparkles size={13} aria-hidden="true" />
                  <span>脉冲</span>
                </button>
                <button
                  type="button"
                  data-cursor="PREV"
                  aria-label="上一张牌"
                  onClick={() => setStageSlot((s) => (s - 1 + totalSlots) % totalSlots)}
                  className="lusion-circle-btn"
                >
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  data-cursor="NEXT"
                  aria-label="下一张牌"
                  onClick={() => setStageSlot((s) => (s + 1) % totalSlots)}
                  className="lusion-circle-btn"
                >
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Scroll-Revealed Glass Showcase Chapters (3D background morphs to Violet Vortex here!) */}
        <section id="ritual" aria-labelledby="ritual-title" className="py-16 sm:py-28">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 28, filter: 'blur(6px)' }}
            whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: reducedMotion ? 0 : 0.62, ease: MOTION_EASE }}
            className="mb-8 flex flex-col justify-between gap-4 rounded-[26px] border border-apple-border bg-[var(--rail-glass-bg)] p-6 shadow-[var(--lusion-surface-shadow)] backdrop-blur-2xl sm:mb-10 sm:flex-row sm:items-end sm:p-8"
          >
            <div>
              <p className="rail-eyebrow">EXPERIENCE // 交互体验</p>
              <h2 id="ritual-title" className="text-balance text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
                一张牌的时间，听听自己的声音。
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-apple-text-muted">
              每个功能空间都有独立的三维氛围与物理编队，从抽牌、牌库到日记，转场连续渐变无割裂感。
            </p>
          </motion.div>

          <ol className="grid gap-5 md:grid-cols-3">
            {ritualChapters.map((step, idx) => (
              <motion.li
                key={step.index}
                initial={reducedMotion ? false : { opacity: 0, y: 32, filter: 'blur(6px)' }}
                whileInView={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: reducedMotion ? 0 : 0.56, delay: idx * 0.09, ease: MOTION_EASE }}
                className="group flex flex-col justify-between rounded-[26px] border border-apple-border bg-[var(--rail-glass-bg)] p-7 shadow-[var(--lusion-surface-shadow)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-1 hover:border-[var(--lusion-cobalt)]"
              >
                <div>
                  <div className="flex items-center justify-between font-mono text-xs tracking-[0.16em]">
                    <span className="font-bold text-[var(--lusion-cobalt)]">{step.index}</span>
                    <span className="text-apple-text-muted">{step.tag}</span>
                  </div>
                  <h3 className="mt-6 text-2xl font-bold tracking-[-0.02em]">{step.title}</h3>
                  <p className="mt-3 text-sm leading-[1.85] text-apple-text-muted">{step.copy}</p>
                </div>
                <div className="mt-8 h-px w-full bg-apple-border transition-colors group-hover:bg-[var(--lusion-cobalt)]" />
              </motion.li>
            ))}
          </ol>

          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 32, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: reducedMotion ? 0 : 0.64, ease: MOTION_EASE }}
            className="mt-10 grid gap-6 rounded-[30px] border border-[rgb(74_96_255/32%)] bg-[#0c0e1c]/90 p-8 text-[#f4f5fc] shadow-[var(--lusion-card-shadow)] backdrop-blur-2xl sm:p-12 md:grid-cols-[1fr_auto] md:items-center"
          >
            <div>
              <p className="font-mono text-xs tracking-[0.18em] text-[#7a8cff]">START NOW // 进入塔罗空间</p>
              <h2 className="mt-3 text-balance text-3xl font-bold tracking-[-0.03em] sm:text-4xl">
                今天的感受，值得被认真记录。
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#b2b8d4] sm:text-base">
                保留完整牌迹与心情日记，支持账号云端同步与随时导出备份，换一台设备也能无缝接着聊。
              </p>
            </div>
            <button
              type="button"
              data-cursor="DRAW"
              onClick={() => enterRoute('/app')}
              className="inline-flex min-h-[56px] items-center justify-center gap-3 rounded-full bg-[#1a2ffb] px-8 py-3.5 text-base font-semibold text-white shadow-[0_18px_40px_-10px_rgba(26,47,251,0.65)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#3145ff]"
            >
              <LusionRollingText text="开始今日抽牌" />
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </motion.div>
        </section>

        <footer className="mt-auto mb-16 flex flex-col gap-2 rounded-[22px] border border-apple-border bg-[var(--rail-glass-bg)] px-5 py-4 text-xs text-apple-text-muted shadow-[var(--lusion-surface-shadow)] backdrop-blur-2xl sm:flex-row sm:items-center sm:justify-between lg:mb-6">
          <p className="font-mono tracking-[0.12em] text-apple-text">塔罗少女 TAROT GIRL · REAL-TIME 3D TAROT STUDIO</p>
          <p>塔罗是整理思绪的参考。相信你的判断，也允许自己慢慢来。</p>
        </footer>
      </div>
    </main>
  );
}
