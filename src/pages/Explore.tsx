import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, GitBranch, Moon, BookOpen, Layers } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import { useAppContext } from '../store';
import { hasFeatureAccess } from '../lib/membership';

const exploreItems = [
  { roman: 'I', to: '/app/deck', title: '塔罗牌册', description: '翻阅 22 张未来暗黑风格牌面。', icon: BookOpen },
  { roman: 'II', to: '/app/bazi', title: '八字档案', description: '从出生信息出发，了解自己的性格与节奏。', icon: Compass },
  { roman: 'III', to: '/app/simulator', title: '选择沙盘', description: '把两个选择摆在一起，理清利弊。', icon: GitBranch },
  { roman: 'IV', to: '/app/guardian', title: '少女守护', description: '结合最近的记录，聊聊你的心事。', icon: Moon },
  { roman: 'V', to: '/app/collection', title: '收藏图鉴', description: '对话中收集卡片，发现不同稀有度与闪卡。', icon: Layers },
];

export default function Explore() {
  const { membership } = useAppContext();

  return (
    <div className="rail-page">
      <div className="rail-page-content max-w-[740px]">
        <PageHeader title="探索" description="想多了解一点自己时，来这里看看。" />
        <nav aria-label="探索工具">
          <ul className="rail-explore-list">
            {exploreItems.map(({ roman, to, title, description, icon: Icon }) => (
              <li key={to}>
                <Link to={to} className="group flex min-h-24 items-center gap-4 px-5 py-6 transition-colors hover:bg-apple-surface-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-apple-accent sm:px-7">
                  <span aria-hidden="true" className="hidden w-7 shrink-0 font-serif text-sm text-apple-accent sm:inline-block">{roman}</span>
                  <span className="rail-explore-icon"><Icon size={21} strokeWidth={1.6} aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-serif text-lg font-semibold">
                      {title}
                      {to === '/app/guardian' && !hasFeatureAccess(membership, 'guardian') && <span className="rounded-full border border-apple-border px-2 py-0.5 font-sans text-xs font-normal text-apple-text-muted">需 Plus</span>}
                    </span>
                    <span className="mt-1 block text-sm leading-6 text-apple-text-muted">{description}</span>
                  </span>
                  <ArrowRight size={17} className="text-apple-text-muted transition-transform duration-150 group-hover:translate-x-1 group-hover:text-apple-accent" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
