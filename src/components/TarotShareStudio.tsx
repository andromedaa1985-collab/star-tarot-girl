import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Check, Copy, Download, Eye, EyeOff, Loader2, Share2, Sparkles, X } from 'lucide-react';
import clsx from 'clsx';
import type { TarotReading } from '../store';
import {
  SHARE_POSTER_THEMES,
  renderTarotSharePoster,
  resolvePosterShareUrl,
  type SharePosterHook,
  type SharePosterLayout,
  type SharePosterThemeId,
} from '../lib/tarotSharePoster';
import { shareImageWithNativeSheet } from '../lib/nativeShare';
import { copyTextToClipboard } from '../lib/clipboard';
import { MOTION_EASE } from '../lib/uiMotion';

interface TarotShareStudioProps {
  open: boolean;
  reading: TarotReading | null;
  hook: SharePosterHook | null;
  serialNumber?: number;
  defaultTheme?: SharePosterThemeId;
  onClose: () => void;
}

export default function TarotShareStudio({
  open,
  reading,
  hook,
  serialNumber,
  defaultTheme = 'cobalt',
  onClose,
}: TarotShareStudioProps) {
  const reducedMotion = useReducedMotion();
  const [posterTheme, setPosterTheme] = useState<SharePosterThemeId>(defaultTheme);
  const [layout, setLayout] = useState<SharePosterLayout>('card');
  const [hideQuestion, setHideQuestion] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [posterBlob, setPosterBlob] = useState<Blob | null>(null);
  const [rendering, setRendering] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState('');
  const latestBlobUrlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPosterTheme(defaultTheme);
    setSaveFeedback('');
    setCopiedLink(false);
  }, [open, defaultTheme]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || !reading || !hook) return;
    let cancelled = false;
    setRendering(true);
    setErrorText('');

    renderTarotSharePoster({
      reading,
      hook,
      theme: posterTheme,
      layout,
      hideQuestion,
      serialNumber,
    })
      .then((blob) => {
        if (cancelled) return;
        const nextUrl = URL.createObjectURL(blob);
        if (latestBlobUrlRef.current) {
          URL.revokeObjectURL(latestBlobUrlRef.current);
        }
        latestBlobUrlRef.current = nextUrl;
        setPosterBlob(blob);
        setPreviewUrl(nextUrl);
      })
      .catch((error) => {
        if (cancelled) return;
        console.error('Poster render failed:', error);
        setErrorText('海报生成失败，请重试一次。');
      })
      .finally(() => {
        if (!cancelled) setRendering(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, reading, hook, posterTheme, layout, hideQuestion, serialNumber]);

  useEffect(() => {
    return () => {
      if (latestBlobUrlRef.current) {
        URL.revokeObjectURL(latestBlobUrlRef.current);
        latestBlobUrlRef.current = null;
      }
    };
  }, []);

  if (typeof document === 'undefined') return null;

  const handleSaveOrShare = async () => {
    if (!posterBlob || !hook || saving) return;
    setSaving(true);
    setSaveFeedback('');
    const fileName = `tarot-girl-${posterTheme}-${Date.now()}.png`;
    try {
      const sharedNatively = await shareImageWithNativeSheet({
        blob: posterBlob,
        fileName,
        title: hook.headline,
        text: `${hook.state}｜${hook.subtitle} · 来抽一张你的今日 3D 塔罗牌`,
        dialogTitle: '分享塔罗少女海报',
      });
      if (sharedNatively) {
        setSaveFeedback('已唤起系统分享');
        return;
      }

      const file = new File([posterBlob], fileName, { type: 'image/png' });
      if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({
            title: hook.headline,
            text: `${hook.state}｜${hook.subtitle}`,
            files: [file],
          });
          setSaveFeedback('已调起系统分享');
          return;
        } catch (err: any) {
          if (err?.name === 'AbortError') return;
        }
      }

      const url = URL.createObjectURL(posterBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setSaveFeedback('海报已开始下载 · 微信内也可直接长按图片保存');
    } catch (error) {
      console.error('Save poster failed:', error);
      setSaveFeedback('请直接长按上方海报保存到相册');
    } finally {
      setSaving(false);
    }
  };

  const handleCopyInvite = async () => {
    const url = resolvePosterShareUrl();
    const copy = hook
      ? `刚在「塔罗少女」抽了一张 3D 塔罗牌：${hook.headline}（${hook.state}）✨ 免费来抽你的今日指引：${url}`
      : `来「塔罗少女」免费抽一张你的今日 3D 塔罗牌：${url}`;
    try {
      await copyTextToClipboard(copy);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      setSaveFeedback(`邀请链接：${url}`);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && reading && hook && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="share-studio-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.2 }}
          onClick={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
          className="fixed inset-0 z-[180] flex items-end justify-center bg-black/68 p-0 backdrop-blur-md sm:items-center sm:p-5"
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 28, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 20, scale: 0.98 }}
            transition={{ duration: reducedMotion ? 0 : 0.28, ease: MOTION_EASE }}
            className="flex max-h-[94dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[30px] border border-apple-border bg-apple-surface text-apple-text shadow-[0_40px_100px_rgba(4,6,18,0.65)] sm:rounded-[30px]"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-apple-border px-5 py-3">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--lusion-cobalt)]">
                  SHARE STUDIO // 获客典藏海报
                </p>
                <h2 id="share-studio-title" className="mt-0.5 text-base font-bold tracking-[-0.02em]">
                  牌迹分享海报工坊
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭海报工坊"
                className="lusion-circle-btn shrink-0"
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable Preview + Customization Body */}
            <div className="flex-1 overflow-y-auto px-5 py-3">
              {/* Live Poster Preview Frame */}
              <div className="relative mx-auto flex min-h-[260px] w-full max-w-[276px] items-center justify-center overflow-hidden rounded-[20px] border border-apple-border bg-apple-bg/80 p-1.5 shadow-[var(--lusion-card-shadow)] sm:max-w-[320px]">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={`${hook.headline} 塔罗分享海报`}
                    className={clsx(
                      'w-full rounded-[16px] object-contain transition-opacity duration-300',
                      rendering ? 'opacity-65' : 'opacity-100',
                    )}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-3 py-24 text-xs text-apple-text-muted">
                    <Loader2 size={22} className="animate-spin text-[var(--lusion-cobalt)]" />
                    <span>正在渲染 1080P 典藏海报…</span>
                  </div>
                )}

                {rendering && previewUrl && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-[2px]">
                    <span className="inline-flex items-center gap-2 rounded-full bg-black/75 px-3.5 py-1.5 text-xs font-medium text-white">
                      <Loader2 size={14} className="animate-spin" />
                      切换风格中…
                    </span>
                  </div>
                )}
              </div>

              {errorText ? (
                <p role="alert" className="mt-3 text-center text-xs font-medium text-rose-500">
                  {errorText}
                </p>
              ) : (
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-center text-xs text-apple-text-muted">
                  <Sparkles size={13} className="text-[var(--lusion-cobalt)]" aria-hidden="true" />
                  <span>微信 / 手机端可直接长按海报保存或转发朋友圈</span>
                </p>
              )}

              {/* Style Switcher */}
              <div className="mt-3.5">
                <p className="mb-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-apple-text-muted">
                  POSTER THEME · 选择海报视觉风格
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {SHARE_POSTER_THEMES.map((item) => {
                    const active = posterTheme === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setPosterTheme(item.id)}
                        className={clsx(
                          'flex items-center gap-2.5 rounded-2xl border px-3 py-2.5 text-left transition-all',
                          active
                            ? 'border-[var(--lusion-cobalt)] bg-[var(--lusion-cobalt-soft)] shadow-[0_8px_20px_-10px_rgba(26,47,251,0.45)]'
                            : 'border-apple-border bg-apple-bg/70 hover:border-[var(--lusion-cobalt)]/50',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className="relative h-6 w-6 shrink-0 rounded-full border border-white/25 shadow-inner"
                          style={{ background: item.swatch }}
                        >
                          <span
                            className="absolute right-0.5 bottom-0.5 h-2.5 w-2.5 rounded-full"
                            style={{ background: item.accent }}
                          />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate text-xs font-bold text-apple-text">{item.label}</span>
                          <span className="block truncate text-[10px] text-apple-text-muted">{item.caption}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format & Privacy Options */}
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pb-1">
                <div className="inline-flex rounded-full border border-apple-border bg-apple-bg p-1">
                  <button
                    type="button"
                    onClick={() => setLayout('card')}
                    className={clsx(
                      'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                      layout === 'card'
                        ? 'bg-[var(--lusion-cobalt)] text-white'
                        : 'text-apple-text-muted hover:text-apple-text',
                    )}
                  >
                    3:4 精选海报
                  </button>
                  <button
                    type="button"
                    onClick={() => setLayout('full')}
                    className={clsx(
                      'rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors',
                      layout === 'full'
                        ? 'bg-[var(--lusion-cobalt)] text-white'
                        : 'text-apple-text-muted hover:text-apple-text',
                    )}
                  >
                    完整解读长图
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setHideQuestion((v) => !v)}
                  className={clsx(
                    'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    hideQuestion
                      ? 'border-[var(--lusion-cobalt)] bg-[var(--lusion-cobalt-soft)] text-[var(--lusion-cobalt)]'
                      : 'border-apple-border bg-apple-bg text-apple-text-muted hover:text-apple-text',
                  )}
                >
                  {hideQuestion ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
                  <span>{hideQuestion ? '已隐藏提问' : '隐藏我的提问'}</span>
                </button>
              </div>

              {saveFeedback && (
                <p role="status" className="mt-3 text-center text-xs font-medium text-[var(--lusion-cobalt)]">
                  {saveFeedback}
                </p>
              )}
            </div>

            {/* Bottom Action Bar */}
            <div className="flex items-center gap-2.5 border-t border-apple-border bg-apple-surface px-5 py-3.5 pb-[max(14px,var(--app-safe-bottom))]">
              <button
                type="button"
                onClick={handleCopyInvite}
                className="rail-button-secondary min-h-11 shrink-0 gap-1.5 px-4 text-xs font-semibold"
              >
                {copiedLink ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copiedLink ? '已复制' : '复制文案'}</span>
              </button>

              <button
                type="button"
                disabled={!posterBlob || rendering || saving}
                onClick={handleSaveOrShare}
                className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[var(--lusion-cobalt)] px-5 text-sm font-semibold text-white shadow-[0_14px_30px_-10px_rgba(26,47,251,0.55)] transition-transform active:scale-[0.98] disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                ) : typeof navigator !== 'undefined' && 'share' in navigator ? (
                  <Share2 size={15} aria-hidden="true" />
                ) : (
                  <Download size={15} aria-hidden="true" />
                )}
                <span>保存 / 分享海报</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
