import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, Compass, GitBranch, Moon, BookOpen, Layers } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { useAppContext } from '../store';
import { hasFeatureAccess } from '../lib/membership';
import { MOTION_EASE } from '../lib/uiMotion';

const exploreItems = [
  { num: '01', code: '22 PLATES', to: '/app/deck', title: '二十二张雕塑牌册', description: '沉浸翻阅全部 22 张 MECHA-V1 白瓷黑钛大阿卡纳雕塑牌面与牌意。', icon: BookOpen },
  { num: '02', code: 'ASTRO ARCHIVE', to: '/app/bazi', title: '八字命理档案', description: '从出生时间与空间坐标出发，了解自己的五行节奏与性格脉络。', icon: Compass },
  { num: '03', code: 'SIMULATOR', to: '/app/simulator', title: '选择推演沙盘', description: '把两个纠结选项摊开在理性矩阵里，看清每一步的真实代价与收益。', icon: GitBranch },
  { num: '04', code: 'GUARDIAN', to: '/app/guardian', title: '少女守护来信', description: '结合最近留下的牌迹与日记，收到一封安静真诚的回访长信。', icon: Moon },
  { num: '05', code: 'COLLECTION', to: '/app/collection', title: '珍藏闪卡图鉴', description: '在日常占卜与对话中收集不同稀有度与工艺光泽的限定图鉴。', icon: Layers },
];

export default function Explore() {
  const { membership } = useAppContext();
  const reducedMotion = useReducedMotion();

  return (
    <div className="rail-page">
      <div className="rail-page-content max-w-[860px]">
        <PageHeader
          eyebrow="SCENE 03 // 紫靛星涡 · 探索空间"
          title="主题探索"
          description="从雕塑牌库到理性沙盘，挑选此刻最适合你的自我对话工具。"
        />
        <nav aria-label="探索工具">
          <ul className="rail-explore-list">
            {exploreItems.map(({ num, code, to, title, description, icon: Icon }, idx) => (
              <motion.li
                key={to}
                initial={reducedMotion ? false : { opacity: 0, y: 24, filter: 'blur(5px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ duration: reducedMotion ? 0 : 0.48, delay: idx * 0.07, ease: MOTION_EASE }}
              >
                <Link to={to} data-cursor="OPEN" className="rail-explore-card group">
                  <span className="hidden w-8 shrink-0 font-mono text-xs font-bold tracking-[0.14em] text-[var(--lusion-cobalt)] sm:inline-block">
                    {num}
                  </span>
                  <span className="rail-explore-icon">
                    <Icon size={21} strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-lg font-bold tracking-[-0.02em] text-apple-text">{title}</span>
                      <span className="font-mono text-[11px] tracking-[0.12em] text-apple-text-muted">{code}</span>
                      {to === '/app/guardian' && !hasFeatureAccess(membership, 'guardian') && (
                        <span className="rounded-full bg-[var(--lusion-cobalt-soft)] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[var(--lusion-cobalt)]">
                          PLUS
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-apple-text-muted">{description}</span>
                  </span>
                  <span className="lusion-circle-btn shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                    <ArrowUpRight size={17} aria-hidden="true" />
                  </span>
                </Link>
              </motion.li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
