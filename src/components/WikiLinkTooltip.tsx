import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, BookOpen, FilePlus2, FolderTree, Sprout, Star } from 'lucide-react';
import { AccentTone, WikiPortal } from '../types/encyclopedia';
import { shouldHandleClientNavigation } from '../utils/routes';
import { useLanguage } from '../i18n/LanguageContext';
import { t3, translatePortalLabel } from '../i18n/translations';
import {
  DEFAULT_SOCIAL_PREVIEW_IMAGE,
  resolvePreviewThumbnail
} from '../utils/previewThumbnails';

export interface WikiLinkPreview {
  kind: 'article' | 'category' | 'subcategory' | 'missing';
  title: string;
  subtitle?: string;
  portal?: string;
  summary: string;
  articleId?: string;
  imageUrl?: string;
  initials?: string;
  accentTone?: AccentTone;
  count?: number;
  relatedTitles?: string[];
  isStub?: boolean;
  isFeatured?: boolean;
}

interface WikiLinkWithPreviewProps {
  target: string;
  label: string;
  hasDedicatedArticle: boolean;
  href: string | null;
  preview: WikiLinkPreview | null;
  onWikiLinkClick?: (targetTitle: string) => void;
}

interface TooltipCoords {
  top: number;
  left: number;
  arrowLeft: number;
  placement: 'above' | 'below';
}

const CARD_WIDTH = 340;
const VIEWPORT_MARGIN = 12;
const GAP = 10;
const ESTIMATED_CARD_HEIGHT = 215;

export function WikiLinkWithPreview({
  target,
  label,
  hasDedicatedArticle,
  href,
  preview,
  onWikiLinkClick
}: WikiLinkWithPreviewProps) {
  const { lang, isEn, dir } = useLanguage();
  const PreviewArrow = isEn ? ArrowRight : ArrowLeft;
  const tooltipId = useId();
  const anchorRef = useRef<HTMLAnchorElement | HTMLButtonElement | HTMLSpanElement | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const [isOpen, setIsOpen] = useState(false);
  const [coords, setCoords] = useState<TooltipCoords | null>(null);
  const [thumbFailed, setThumbFailed] = useState(false);

  const clearTimers = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const computeCoords = useCallback((): TooltipCoords | null => {
    const el = anchorRef.current;
    if (!el || typeof window === 'undefined') return null;

    const rect = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(CARD_WIDTH, vw - VIEWPORT_MARGIN * 2);

    const anchorCenterX = rect.left + rect.width / 2;
    let left = anchorCenterX - cardW / 2;
    left = Math.max(VIEWPORT_MARGIN, Math.min(left, vw - cardW - VIEWPORT_MARGIN));

    const arrowLeft = Math.max(18, Math.min(cardW - 18, anchorCenterX - left));

    const spaceAbove = rect.top;
    const spaceBelow = vh - rect.bottom;
    const preferAbove = spaceAbove >= ESTIMATED_CARD_HEIGHT || spaceAbove > spaceBelow;

    if (preferAbove) {
      return {
        top: rect.top - GAP,
        left,
        arrowLeft,
        placement: 'above'
      };
    }

    return {
      top: rect.bottom + GAP,
      left,
      arrowLeft,
      placement: 'below'
    };
  }, []);

  const scheduleOpen = useCallback(
    (immediate = false) => {
      if (!preview) return;
      clearTimers();
      const openNow = () => {
        const nextCoords = computeCoords();
        if (nextCoords) {
          setThumbFailed(false);
          setCoords(nextCoords);
          setIsOpen(true);
        }
      };
      if (immediate) {
        openNow();
      } else {
        openTimerRef.current = window.setTimeout(openNow, 170);
      }
    },
    [preview, clearTimers, computeCoords]
  );

  const scheduleClose = useCallback(() => {
    clearTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
    }, 150);
  }, [clearTimers]);

  const closeImmediately = useCallback(() => {
    clearTimers();
    setIsOpen(false);
  }, [clearTimers]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeImmediately();
      }
    };
    const handleScrollOrResize = () => {
      closeImmediately();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [isOpen, closeImmediately]);

  const handleNavigate = (e: React.MouseEvent<HTMLAnchorElement | HTMLButtonElement>) => {
    closeImmediately();
    if (onWikiLinkClick) {
      if (e.currentTarget.tagName === 'A') {
        if (shouldHandleClientNavigation(e as React.MouseEvent<HTMLAnchorElement>)) {
          e.preventDefault();
          onWikiLinkClick(target);
        }
      } else {
        onWikiLinkClick(target);
      }
    }
  };

  const isMissingLink =
    preview?.kind === 'missing' || (!hasDedicatedArticle && !href);

  const linkClassName = isMissingLink
    ? 'wiki-redlink text-[#ba0000] hover:text-[#8f0000] underline decoration-[#ba0000]/45 decoration-dotted hover:decoration-solid underline-offset-2 cursor-pointer text-start inline transition-colors'
    : `hover:underline decoration-[#3366cc]/70 underline-offset-2 cursor-pointer text-start inline transition-colors ${
        hasDedicatedArticle
          ? 'text-[#3366cc] font-medium'
          : 'text-[#3366cc]'
      }`;

  const fallbackTitle = !preview
    ? isMissingLink
      ? t3(
          lang,
          `صفحة «${target}» غير موجودة بعد — انقر لكتابتها`,
          `پەڕەی «${target}» هێشتا نەنووسراوە — کرتە بکە ئەڕا نووسینی`,
          `Page "${target}" does not exist yet — click to create`
        )
      : hasDedicatedArticle
        ? t3(lang, `فتح مقالة: ${target}`, `کردنەوەی وتار: ${target}`, `Open article: ${target}`)
        : t3(lang, `استكشاف تصنيف: ${target}`, `گەڕان لە پۆلێن: ${target}`, `Explore category: ${target}`)
    : undefined;

  const triggerNode = href ? (
    <a
      ref={(node) => {
        anchorRef.current = node;
      }}
      href={href}
      data-wiki-preview="true"
      onClick={handleNavigate}
      onMouseEnter={() => scheduleOpen(false)}
      onMouseLeave={scheduleClose}
      onFocus={() => scheduleOpen(true)}
      onBlur={scheduleClose}
      aria-describedby={isOpen ? tooltipId : undefined}
      title={fallbackTitle}
      className={linkClassName}
    >
      {label}
    </a>
  ) : onWikiLinkClick ? (
    <button
      ref={(node) => {
        anchorRef.current = node;
      }}
      type="button"
      onClick={handleNavigate}
      onMouseEnter={() => scheduleOpen(false)}
      onMouseLeave={scheduleClose}
      onFocus={() => scheduleOpen(true)}
      onBlur={scheduleClose}
      aria-describedby={isOpen ? tooltipId : undefined}
      title={fallbackTitle}
      className={linkClassName}
    >
      {label}
    </button>
  ) : (
    <span
      ref={(node) => {
        anchorRef.current = node;
      }}
      onMouseEnter={() => scheduleOpen(false)}
      onMouseLeave={scheduleClose}
      className={isMissingLink ? 'wiki-redlink text-[#ba0000]' : 'text-[#3366cc]'}
    >
      {label}
    </span>
  );

  const renderCard = () => {
    if (!isOpen || !coords || !preview || typeof document === 'undefined') return null;

    const cardWidthPx = Math.min(CARD_WIDTH, window.innerWidth - VIEWPORT_MARGIN * 2);
    const resolvedThumb = thumbFailed
      ? DEFAULT_SOCIAL_PREVIEW_IMAGE
      : resolvePreviewThumbnail(preview.imageUrl, preview.portal);

    const card = (
      <div
        id={tooltipId}
        role="tooltip"
        dir={dir}
        onMouseEnter={clearTimers}
        onMouseLeave={scheduleClose}
        style={{
          position: 'fixed',
          top: `${coords.top}px`,
          left: `${coords.left}px`,
          width: `${cardWidthPx}px`,
          transform: coords.placement === 'above' ? 'translateY(-100%)' : 'none',
          zIndex: 70
        }}
        className="wiki-preview-card bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded shadow-xl text-start select-text"
      >
        {/* السهم المؤشر إلى الرابط */}
        <span
          aria-hidden="true"
          style={{
            left: `${coords.arrowLeft}px`,
            transform: 'translateX(-50%) rotate(45deg)'
          }}
          className={`wiki-preview-arrow absolute w-2.5 h-2.5 bg-white dark:bg-slate-900 border-[#a2a9b1] dark:border-slate-700 pointer-events-none ${
            coords.placement === 'above'
              ? '-bottom-[6px] border-r border-b'
              : '-top-[6px] border-l border-t'
          }`}
        />

        {/* محتوى البطاقة */}
        <div className="p-3.5 space-y-2 relative z-10">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              {/* سطر التصنيف أو البوابة */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#54595d]">
                {preview.kind === 'article' && (
                  <>
                    <BookOpen className="w-3 h-3 text-[#3366cc] shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-[#3366cc]">
                      {preview.portal
                        ? translatePortalLabel(preview.portal as WikiPortal, lang)
                        : t3(lang, 'مقالة موسوعية', 'وتاری زانستنامە', 'Encyclopedia Article')}
                    </span>
                    {preview.isFeatured && (
                      <span className="inline-flex items-center gap-0.5 text-[#0e6b57] font-semibold">
                        <span>·</span>
                        <Star className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
                        <span>{t3(lang, 'متميزة', 'هەڵبژاردە', 'Featured')}</span>
                      </span>
                    )}
                    {preview.isStub && (
                      <span className="inline-flex items-center gap-0.5 text-[#9a5b00] font-semibold">
                        <span>·</span>
                        <Sprout className="w-2.5 h-2.5" aria-hidden="true" />
                        <span>{t3(lang, 'بذرة', 'تۆو', 'Stub')}</span>
                      </span>
                    )}
                  </>
                )}
                {preview.kind === 'category' && (
                  <>
                    <FolderTree className="w-3 h-3 text-[#3366cc] shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-[#3366cc]">
                      {t3(
                        lang,
                        `تصنيف موسوعي · ${preview.count ?? 0} مقالة`,
                        `پۆلێنی زانستنامە · ${preview.count ?? 0} وتار`,
                        `Category · ${preview.count ?? 0} articles`
                      )}
                    </span>
                  </>
                )}
                {preview.kind === 'subcategory' && (
                  <>
                    <FolderTree className="w-3 h-3 text-[#14866d] shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-[#14866d]">
                      {t3(
                        lang,
                        `تصنيف فرعي · ${preview.count ?? 0} مقالة`,
                        `پۆلێنی لاوەکی · ${preview.count ?? 0} وتار`,
                        `Subcategory · ${preview.count ?? 0} articles`
                      )}
                    </span>
                  </>
                )}
                {preview.kind === 'missing' && (
                  <>
                    <FilePlus2 className="w-3 h-3 text-[#ba0000] shrink-0" aria-hidden="true" />
                    <span className="font-semibold text-[#ba0000]">
                      {t3(
                        lang,
                        'صفحة غير موجودة بعد (رابط أحمر)',
                        'پەڕە هێشتا نەنووسراوە (لینکی سوور)',
                        'Page not yet created (Red link)'
                      )}
                    </span>
                  </>
                )}
              </div>

              {/* عنوان المقالة الهدف */}
              <div
                className={`wiki-title text-[16px] leading-[1.3] font-bold ${
                  preview.kind === 'missing'
                    ? 'text-[#ba0000] dark:text-red-400'
                    : 'text-[#202122] dark:text-slate-100'
                }`}
              >
                {preview.title}
              </div>

              {preview.subtitle && (
                <div className="text-[11px] text-[#54595d] dark:text-slate-400 leading-snug line-clamp-1">
                  {preview.subtitle}
                </div>
              )}
            </div>

            {/* Guaranteed preview thumbnail for every link card even when no custom image exists */}
            <div className="shrink-0 pt-0.5">
              <div className="relative w-16 h-16 rounded-xs overflow-hidden border border-[#c8ccd1] dark:border-slate-700 bg-[#f8f9fa] dark:bg-slate-800">
                <img
                  src={resolvedThumb}
                  alt={preview.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => {
                    if (!thumbFailed && resolvedThumb !== DEFAULT_SOCIAL_PREVIEW_IMAGE) {
                      setThumbFailed(true);
                    }
                  }}
                  className={`w-full h-full object-cover ${
                    preview.kind === 'missing' ? 'opacity-75 grayscale-[30%]' : ''
                  }`}
                />
                {preview.kind === 'missing' && (
                  <span className="absolute inset-0 bg-[#ba0000]/15 flex items-center justify-center">
                    <FilePlus2 className="w-5 h-5 text-white drop-shadow" aria-hidden="true" />
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ملخص المقالة الهدف */}
          <p className="text-[12.5px] leading-[1.68] text-[#202122] dark:text-slate-200 line-clamp-4">
            {preview.summary}
          </p>

          {preview.relatedTitles && preview.relatedTitles.length > 0 && (
            <div className="text-[11px] text-[#54595d] dark:text-slate-400 line-clamp-2 pt-0.5">
              <span className="font-semibold text-[#202122] dark:text-slate-200">
                {t3(lang, 'أبرز المقالات: ', 'وتارەیل دیار: ', 'Featured articles: ')}
              </span>
              {preview.relatedTitles.join(' · ')}
            </div>
          )}
        </div>

        {/* الشريط السفلي للانتقال السريع أو إنشاء الصفحة الحمراء */}
        {(href || onWikiLinkClick) && (
          <div className="wiki-preview-footer bg-[#f8f9fa] dark:bg-slate-800/80 border-t border-[#eaecf0] dark:border-slate-700 px-3.5 py-2 flex items-center justify-between text-[11px] rounded-b">
            <span className="text-[#54595d] dark:text-slate-400">
              {preview.kind === 'missing'
                ? t3(lang, 'بانتظار التوثيق', 'چاوەڕوانی نووسین', 'Awaiting documentation')
                : t3(lang, 'معاينة سريعة', 'پێشبینینی خێرا', 'Quick preview')}
            </span>
            {preview.kind === 'missing' && onWikiLinkClick ? (
              <button
                type="button"
                onClick={handleNavigate}
                className="wiki-redlink font-bold text-[#ba0000] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>
                  {t3(lang, 'كتابة هذه المقالة الآن', 'ئەم وتارە ئێستا بنووسە', 'Create this article now')}
                </span>
                <PreviewArrow className="w-3 h-3" aria-hidden="true" />
              </button>
            ) : href ? (
              <a
                href={href}
                data-no-link-preview="true"
                onClick={handleNavigate}
                className="font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1"
              >
                <span>
                  {preview.kind === 'article'
                    ? t3(lang, 'قراءة المقالة كاملة', 'خوێندنەوەی تەواوی وتار', 'Read full article')
                    : t3(lang, 'تصفح مقالات التصنيف', 'بینینی وتارەیل پۆلێن', 'Browse category')}
                </span>
                <PreviewArrow className="w-3 h-3" aria-hidden="true" />
              </a>
            ) : (
              <button
                type="button"
                onClick={handleNavigate}
                className="font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>
                  {preview.kind === 'article'
                    ? t3(lang, 'قراءة المقالة كاملة', 'خوێندنەوەی تەواوی وتار', 'Read full article')
                    : t3(lang, 'تصفح مقالات التصنيف', 'بینینی وتارەیل پۆلێن', 'Browse category')}
                </span>
                <PreviewArrow className="w-3 h-3" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>
    );

    return createPortal(card, document.body);
  };

  return (
    <>
      {triggerNode}
      {renderCard()}
    </>
  );
}
