import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Moon, Sun } from 'lucide-react';
import { markLandingIntroSeen } from '../lib/landingIntro';
import { useAppContext } from '../store';
import LusionFieldCanvas from '../components/LusionFieldCanvas';
import LusionCardStage from '../components/LusionCardStage';

const ritualChapters = [
  {
    index: '01',
    tag: 'INTUITION',
    title: '把今天放在心上',
    copy: '从一个具体问题、一种模糊心情，或一张今日牌开始。不必先把所有事想明白，让三维牌面陪你打开第一个切口。',
  },
  {
    index: '02',
    tag: 'INTERPRETATION',
    title: '慢慢读懂一张牌',
    copy: '先看清晰克制的今日指引。想进一步聊时，再顺着当前牌面继续追问你的感情、工作与两难抉择。',
  },
  {
    index: '03',
    tag: 'ARCHIVE',
    title: '留下自己的答案',
    copy: '把每次抽牌与此刻心情装订进长期牌迹和日记。回头翻看时，你会看见那些微小却真实的变化轨迹。',
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const { theme, setTheme } = useAppContext();

  const enterRoute = React.useCallback((target = '/app') => {
    markLandingIntroSeen();
    navigate(target);
  }, [navigate]);

  return (
    <main className="relative h-full overflow-y-auto bg-apple-bg font-sans text-apple-text">
      <LusionFieldCanvas />

      <div className="relative z-10 mx-auto flex min-h-full w-full max-w-[1320px] flex-col px-5 pt-[var(--app-safe-top)] pb-[var(--app-safe-bottom)] sm:px-9 lg:px-12">
        {/* Lusion Floating Header */}
        <header className="flex h-[78px] items-center justify-between gap-4 sm:h-[88px]">
          <a href="#top" aria-label="塔罗少女首页" className="lusion-brand">
            <span className="lusion-brand-dot" aria-hidden="true" />
            <span className="lusion-brand-name">塔罗少女</span>
            <span className="lusion-brand-sub">TAROT GIRL · 22 ARCANA</span>
          </a>

          <nav aria-label="首页导航" className="flex items-center gap-2 sm:gap-3">
            <a
              href="#ritual"
              className="hidden min-h-10 items-center px-3 text-sm font-medium text-apple-text-muted transition-colors hover:text-apple-text md:inline-flex"
            >
              如何体验
            </a>
            <button
              type="button"
              onClick={() => enterRoute('/app/deck')}
              className="hidden min-h-10 items-center px-3 text-sm font-medium text-apple-text-muted transition-colors hover:text-apple-text md:inline-flex"
            >
              二十二牌库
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
              <span>登录</span>
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </nav>
        </header>

        {/* Full-Viewport Kinetic Hero: Left Monumental Copy + Right Interactive 3D Card Stage */}
        <section
          id="top"
          aria-labelledby="landing-title"
          className="grid flex-1 items-center gap-10 py-6 sm:py-10 lg:grid-cols-[1fr_1.06fr] lg:gap-14 lg:py-8"
        >
          <div className="flex flex-col gap-6">
            <div className="lusion-eyebrow-pill">
              <span className="lusion-eyebrow-pill-dot" aria-hidden="true" />
              <span>INTERACTIVE TAROT STUDIO · MECHA-V1</span>
            </div>

            <h1
              id="landing-title"
              className="text-balance text-[44px] font-bold leading-[1.06] tracking-[-0.04em] sm:text-[60px] lg:text-[72px]"
            >
              给今天，<br />
              留一点<span className="text-[var(--lusion-cobalt)]">星光</span>。
            </h1>

            <p className="max-w-[40ch] text-pretty text-base leading-[1.85] text-apple-text-muted sm:text-[17px]">
              用可交互的三维雕塑塔罗与清醒克制的对话，陪你梳理此刻情绪。左右轻划右侧牌面可即时翻阅大阿卡纳雕塑。
            </p>

            <div className="mt-2 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => enterRoute('/app')}
                className="lusion-pill-cta w-full sm:w-auto sm:min-w-[260px]"
              >
                <span className="inline-flex items-center gap-3">
                  <span className="lusion-pill-cta-dot" aria-hidden="true" />
                  <span>抽一张今日牌</span>
                </span>
                <span className="lusion-pill-cta-arrow" aria-hidden="true">
                  <ArrowRight size={16} />
                </span>
              </button>

              <button
                type="button"
                onClick={() => enterRoute('/app/deck')}
                className="rail-button-secondary min-h-[56px] px-6"
              >
                浏览 22 张雕塑图鉴
              </button>
            </div>

            <p className="font-mono text-xs tracking-[0.08em] text-apple-text-muted">
              FREE DAILY DRAW · 无需先登录 · 随时云端同步存档
            </p>
          </div>

          <div className="w-full">
            <LusionCardStage captionNote="移动鼠标或左右滑动，探索 MECHA-V1 雕塑塔罗牌" />
          </div>
        </section>

        {/* Sculptural Numbered Showcase Blocks */}
        <section id="ritual" aria-labelledby="ritual-title" className="py-16 sm:py-24">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="rail-eyebrow">EXPERIENCE // 交互仪式</p>
              <h2 id="ritual-title" className="text-balance text-3xl font-bold tracking-[-0.03em] sm:text-5xl">
                一张牌的时间，听听自己的声音。
              </h2>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-apple-text-muted">
              去除了浮夸玄学与视觉噪点，只保留雕塑牌面、真实物理交互与安静清晰的对话空间。
            </p>
          </div>

          <ol className="grid gap-5 md:grid-cols-3">
            {ritualChapters.map((step) => (
              <li
                key={step.index}
                className="group flex flex-col justify-between rounded-[26px] border border-apple-border bg-apple-surface p-7 shadow-[var(--lusion-surface-shadow)] transition-all duration-300 hover:-translate-y-1 hover:border-[var(--lusion-cobalt)]"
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
              </li>
            ))}
          </ol>

          {/* Bold Lusion Electric Cobalt / Sculptural Obsidian Closing Portal */}
          <div className="mt-8 grid gap-6 rounded-[30px] bg-[var(--lusion-ink)] p-8 text-[#f4f5fc] shadow-[var(--lusion-card-shadow)] sm:p-12 md:grid-cols-[1fr_auto] md:items-center dark:border dark:border-[rgb(74_96_255/30%)] dark:bg-[#111424]">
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
              onClick={() => enterRoute('/app')}
              className="inline-flex min-h-[56px] items-center justify-center gap-3 rounded-full bg-[#1a2ffb] px-8 py-3.5 text-base font-semibold text-white shadow-[0_18px_40px_-10px_rgba(26,47,251,0.65)] transition-transform duration-200 hover:-translate-y-0.5 hover:bg-[#3145ff]"
            >
              <span>开始今日抽牌</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </div>
        </section>

        <footer className="mt-auto flex flex-col gap-3 border-t border-apple-border py-7 text-xs text-apple-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p className="font-mono tracking-[0.12em]">塔罗少女 TAROT GIRL · SCULPTURAL TAROT STUDIO</p>
          <p>塔罗是整理思绪的参考。相信你的判断，也允许自己慢慢来。</p>
        </footer>
      </div>
    </main>
  );
}
