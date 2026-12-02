import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Compass,
  ExternalLink,
  FolderTree,
  Globe,
  Loader2,
  Star
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import {
  getSiteBrand,
  t3,
  translateCategory,
  translatePortalDescription,
  translatePortalLabel,
  translateSubcategory
} from '../i18n/translations';
import {
  Article,
  SystemSettings,
  WIKI_PORTALS
} from '../types/encyclopedia';
import {
  DEFAULT_SOCIAL_PREVIEW_IMAGE,
  resolvePreviewThumbnail
} from '../utils/previewThumbnails';
import { decodeCategorySlug, resolvePortalFromSlug } from '../utils/routes';
import { stripWikitext } from './CitationText';

interface GlobalLinkPreviewProps {
  articles: Article[];
  settings: SystemSettings;
}

interface PreviewCardData {
  kind: 'article' | 'portal' | 'category' | 'page' | 'external';
  href: string;
  displayUrl: string;
  badge: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl?: string;
  faviconUrl?: string;
  isFeatured?: boolean;
  isLoading?: boolean;
  isExternal?: boolean;
}

interface CardPosition {
  top: number;
  left: number;
  width: number;
  placement: 'above' | 'below';
}

interface ExternalPreviewApiResponse {
  url: string;
  hostname: string;
  siteName: string;
  title: string;
  description: string;
  image: string;
  favicon: string;
}

const CARD_WIDTH = 336;
const VIEWPORT_MARGIN = 12;
const GAP = 12;
const ESTIMATED_HEIGHT = 275;

const externalPreviewClientCache = new Map<string, ExternalPreviewApiResponse>();

function truncateText(text: string, maxLen = 180): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function getSafeDisplayPath(url: URL, isExternal: boolean): string {
  if (isExternal) {
    const cleanHost = url.hostname.replace(/^www\./, '');
    const cleanPath = url.pathname === '/' ? '' : url.pathname;
    const raw = `${cleanHost}${cleanPath}`;
    return raw.length > 52 ? `${raw.slice(0, 51)}…` : raw;
  }
  const host = url.hostname.replace(/^www\./, '');
  let decodedPath = url.pathname;
  try {
    decodedPath = decodeURIComponent(url.pathname);
  } catch {
    decodedPath = url.pathname;
  }
  const combined = `${host}${decodedPath === '/' ? '' : decodedPath}`;
  return combined.length > 52 ? `${combined.slice(0, 51)}…` : combined;
}

function getElementPreviewHref(el: HTMLElement): string {
  return (el.getAttribute('data-preview-href') || el.getAttribute('href') || '').trim();
}

export function GlobalLinkPreview({ articles, settings }: GlobalLinkPreviewProps) {
  const { lang, isEn, dir } = useLanguage();
  const FlowArrow = isEn ? ArrowRight : ArrowLeft;
  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);

  const [activeCard, setActiveCard] = useState<PreviewCardData | null>(null);
  const [position, setPosition] = useState<CardPosition | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const activeTargetRef = useRef<HTMLElement | null>(null);
  const pendingTargetRef = useRef<HTMLElement | null>(null);
  const activeCardRef = useRef<PreviewCardData | null>(null);
  activeCardRef.current = activeCard;

  const pointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const fetchAbortRef = useRef<AbortController | null>(null);

  const articlesRef = useRef(articles);
  articlesRef.current = articles;

  const langRef = useRef(lang);
  langRef.current = lang;

  const brandRef = useRef(brand);
  brandRef.current = brand;

  const clearOpenTimer = useCallback(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    pendingTargetRef.current = null;
  }, []);

  const clearCloseTimer = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const clearAllTimers = useCallback(() => {
    clearOpenTimer();
    clearCloseTimer();
  }, [clearOpenTimer, clearCloseTimer]);

  const hideImmediately = useCallback(() => {
    clearAllTimers();
    if (fetchAbortRef.current) {
      fetchAbortRef.current.abort();
      fetchAbortRef.current = null;
    }
    activeTargetRef.current = null;
    setActiveCard(null);
    setPosition(null);
  }, [clearAllTimers]);

  const scheduleClose = useCallback(() => {
    clearOpenTimer();
    clearCloseTimer();
    closeTimerRef.current = window.setTimeout(() => {
      hideImmediately();
    }, 180);
  }, [clearOpenTimer, clearCloseTimer, hideImmediately]);

  const computeCardPosition = useCallback(
    (targetEl: HTMLElement, pointer?: { x: number; y: number } | null): CardPosition | null => {
      const rect = targetEl.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return null;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const width = Math.min(CARD_WIDTH, vw - VIEWPORT_MARGIN * 2);

      // For tall/large card links, anchor near the mouse pointer so the card never hides behind edges or covers the cursor
      const isLargeBlock = rect.height > 110 || rect.width > vw * 0.55;
      const refX = isLargeBlock && pointer ? pointer.x : rect.left + rect.width / 2;
      const refTop = isLargeBlock && pointer ? pointer.y - 14 : rect.top;
      const refBottom = isLargeBlock && pointer ? pointer.y + 18 : rect.bottom;

      let left = refX - width / 2;
      left = Math.max(VIEWPORT_MARGIN, Math.min(left, vw - width - VIEWPORT_MARGIN));

      const spaceAbove = refTop - VIEWPORT_MARGIN;
      const spaceBelow = vh - refBottom - VIEWPORT_MARGIN;

      if (spaceAbove >= ESTIMATED_HEIGHT || spaceAbove > spaceBelow) {
        const clampedBottomAnchor = Math.max(
          VIEWPORT_MARGIN + ESTIMATED_HEIGHT,
          Math.min(refTop - GAP, vh - VIEWPORT_MARGIN)
        );
        return {
          top: clampedBottomAnchor,
          left,
          width,
          placement: 'above'
        };
      }

      const clampedTopAnchor = Math.max(
        VIEWPORT_MARGIN,
        Math.min(refBottom + GAP, vh - ESTIMATED_HEIGHT - VIEWPORT_MARGIN)
      );
      return {
        top: clampedTopAnchor,
        left,
        width,
        placement: 'below'
      };
    },
    []
  );

  const resolveInternalPreview = useCallback(
    (url: URL, targetEl: HTMLElement): PreviewCardData | null => {
      const currentLang = langRef.current;
      const currentBrand = brandRef.current;
      const allArticles = articlesRef.current;
      const displayUrl = getSafeDisplayPath(url, false);

      const segments = url.pathname.split('/').filter(Boolean);
      const first = (segments[0] || '').toLowerCase();

      if (segments.length === 0) {
        return {
          kind: 'page',
          href: url.pathname,
          displayUrl,
          badge: currentBrand.name,
          title: t3(
            currentLang,
            `${currentBrand.name} — الصفحة الرئيسية`,
            `${currentBrand.name} — پەڕەی سەرەکی`,
            `${currentBrand.name} — Home`
          ),
          description: t3(
            currentLang,
            `الموسوعة التوثيقية الحرة للأكراد الفيليين — تصفح ${allArticles.length} مقالة موثقة في ${WIKI_PORTALS.length} بوابات معرفية.`,
            `زانستنامەی ئازادی کوردەیل فیلی — ${allArticles.length} وتاری بەڵگەدار لە ${WIKI_PORTALS.length} دەروازەدا بخوێنەوە.`,
            `The free trilingual encyclopedia of Feyli Kurds — explore ${allArticles.length} documented articles across ${WIKI_PORTALS.length} portals.`
          ),
          imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
        };
      }

      if (first === 'article' && segments[1]) {
        let articleId = segments[1];
        try {
          articleId = decodeURIComponent(segments[1]);
        } catch {
          articleId = segments[1];
        }
        const art = allArticles.find((a) => a.id === articleId);
        if (art) {
          const loc = getLocalizedArticle(art, currentLang);
          return {
            kind: 'article',
            href: url.pathname + url.search,
            displayUrl,
            badge: loc.portalLabel,
            title: loc.name,
            subtitle: loc.subtitle || undefined,
            description: truncateText(stripWikitext(loc.summary), 185),
            imageUrl: resolvePreviewThumbnail(art.imageUrl, art.portal),
            isFeatured: art.isFeatured
          };
        }
      }

      if (first === 'portal' && segments[1]) {
        const portalId = resolvePortalFromSlug(segments[1]);
        if (portalId) {
          const portalMeta = WIKI_PORTALS.find((p) => p.id === portalId);
          const count = allArticles.filter((a) => a.portal === portalId).length;
          if (segments[2]?.toLowerCase() === 'subcategory' && segments[3]) {
            const sub = decodeCategorySlug(segments[3]);
            return {
              kind: 'category',
              href: url.pathname,
              displayUrl,
              badge: translatePortalLabel(portalId, currentLang),
              title: translateSubcategory(sub, currentLang),
              description: t3(
                currentLang,
                `تصفح المقالات الموثقة ضمن التصنيف الفرعي «${sub}» في ${translatePortalLabel(portalId, currentLang)}.`,
                `وتارەیل بەڵگەدار لە پۆلێنی لاوەکی «${sub}» لە ${translatePortalLabel(portalId, currentLang)} ببینە.`,
                `Browse documented articles in "${translateSubcategory(sub, currentLang)}" under ${translatePortalLabel(portalId, currentLang)}.`
              ),
              imageUrl: resolvePreviewThumbnail(null, portalId)
            };
          }
          if (segments[2]?.toLowerCase() === 'category' && segments[3]) {
            const cat = decodeCategorySlug(segments[3]);
            return {
              kind: 'category',
              href: url.pathname,
              displayUrl,
              badge: translatePortalLabel(portalId, currentLang),
              title: translateCategory(cat, currentLang),
              description: t3(
                currentLang,
                `مقالات تصنيف «${cat}» ضمن ${translatePortalLabel(portalId, currentLang)}.`,
                `وتارەیل پۆلێنی «${cat}» لە ${translatePortalLabel(portalId, currentLang)}.`,
                `Articles in "${translateCategory(cat, currentLang)}" under ${translatePortalLabel(portalId, currentLang)}.`
              ),
              imageUrl: resolvePreviewThumbnail(null, portalId)
            };
          }
          return {
            kind: 'portal',
            href: url.pathname,
            displayUrl,
            badge: t3(
              currentLang,
              `بوابة موسوعية · ${count} مقالة`,
              `دەروازەی زانستنامە · ${count} وتار`,
              `Portal · ${count} entries`
            ),
            title: translatePortalLabel(portalId, currentLang),
            description: portalMeta
              ? translatePortalDescription(portalId, currentLang, portalMeta.description)
              : '',
            imageUrl: resolvePreviewThumbnail(null, portalId)
          };
        }
      }

      if (first === 'category' && segments[1]) {
        const cat = decodeCategorySlug(segments[1]);
        const matching = allArticles.filter((a) => a.categories.includes(cat));
        return {
          kind: 'category',
          href: url.pathname,
          displayUrl,
          badge: t3(
            currentLang,
            `تصنيف · ${matching.length} مقالة`,
            `پۆلێن · ${matching.length} وتار`,
            `Category · ${matching.length} articles`
          ),
          title: translateCategory(cat, currentLang),
          description: t3(
            currentLang,
            `جميع المقالات والتراجم الموثقة في تصنيف «${cat}» ضمن موسوعة ${currentBrand.name}.`,
            `گشت وتارەیل بەڵگەدار لە پۆلێنی «${cat}» لە زانستنامەی ${currentBrand.name}.`,
            `All documented entries in category "${translateCategory(cat, currentLang)}" on ${currentBrand.name}.`
          ),
          imageUrl: resolvePreviewThumbnail(matching[0]?.imageUrl, matching[0]?.portal)
        };
      }

      if (first === 'subcategory' && segments[1]) {
        const sub = decodeCategorySlug(segments[1]);
        return {
          kind: 'category',
          href: url.pathname,
          displayUrl,
          badge: t3(currentLang, 'تصنيف فرعي', 'پۆلێنی لاوەکی', 'Subcategory'),
          title: translateSubcategory(sub, currentLang),
          description: t3(
            currentLang,
            `استعرض المقالات الموثقة في التصنيف الفرعي «${sub}».`,
            `وتارەیل بەڵگەدار لە پۆلێنی لاوەکی «${sub}» ببینە.`,
            `Browse documented entries in "${translateSubcategory(sub, currentLang)}".`
          ),
          imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
        };
      }

      if (first === 'directory' || first === 'portals' || first === 'categories') {
        return {
          kind: 'page',
          href: url.pathname,
          displayUrl,
          badge: currentBrand.name,
          title: t3(
            currentLang,
            'دليل المقالات والبوابات',
            'پێڕستی وتارەیل و دەروازەیل',
            'Directory & Portals'
          ),
          description: t3(
            currentLang,
            `تصفح الفهرس الشامل الذي يضم ${allArticles.length} مقالة موثقة موزعة على ${WIKI_PORTALS.length} بوابات رئيسية.`,
            `پێڕستی گشتی کە ${allArticles.length} وتاری بەڵگەدار لە ${WIKI_PORTALS.length} دەروازەدا لەخۆدەگرێت ببینە.`,
            `Browse the full encyclopedia index with ${allArticles.length} documented articles across ${WIKI_PORTALS.length} portals.`
          ),
          imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
        };
      }

      if (first === 'about') {
        return {
          kind: 'page',
          href: url.pathname,
          displayUrl,
          badge: currentBrand.name,
          title: t3(
            currentLang,
            `عن ${currentBrand.name} ومنهجية التوثيق`,
            `دەربارەی ${currentBrand.name} و ڕێبازی بەڵگەنامەیی`,
            `About ${currentBrand.name}`
          ),
          description: t3(
            currentLang,
            'تعرّف على رسالة الموسوعة ومنهجية التحقق من المصادر والبوابات التسع لحفظ تراث الأكراد الفيليين.',
            'ئاشنابە بە پەیامی زانستنامە و پێوەرەیل بەڵگەنامەیی و نۆ دەروازەی تایبەت.',
            'Learn about our trilingual mission, verification charter, and nine specialized portals.'
          ),
          imageUrl: '/assets/og/crafts.jpg'
        };
      }

      if (first === 'search') {
        const q = url.searchParams.get('q')?.trim();
        return {
          kind: 'page',
          href: url.pathname + url.search,
          displayUrl,
          badge: currentBrand.name,
          title: q
            ? t3(currentLang, `نتائج البحث: «${q}»`, `ئەنجامی گەڕیان: «${q}»`, `Search: "${q}"`)
            : t3(currentLang, 'البحث الذكي المتقدم', 'گەڕیانی پێشکەوتووی زیرەک', 'Smart Advanced Search'),
          description: t3(
            currentLang,
            'ابحث بذكاء في الشخصيات والمدن والعشائر والوثائق والقاموس الفيلي مع اقتراحات ذكية للمقالات القريبة.',
            'بە زیرەکی لە کەسایەتییەیل و شارەیل و عەشیرەتەیل و فەرهەنگی فیلی بگەڕێ.',
            'Search across biographies, historic cities, tribes, decrees, and the Feyli dictionary with fuzzy suggestions.'
          ),
          imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
        };
      }

      if (first === 'legal' || first === 'privacy' || first === 'terms' || first === 'license') {
        return {
          kind: 'page',
          href: url.pathname,
          displayUrl,
          badge: currentBrand.name,
          title: t3(
            currentLang,
            'الخصوصية والشروط ورخصة CC BY-SA 4.0',
            'نهێنی و مەرجەیل و مۆڵەتی CC BY-SA 4.0',
            'Privacy, Terms & CC BY-SA 4.0 License'
          ),
          description: t3(
            currentLang,
            'اطلع على سياسة الخصوصية وشروط الاستخدام ورخصة المشاع الإبداعي المفتوحة لمحتوى الموسوعة.',
            'سیاسەتی پاراستنی نهێنی و مەرجەیل بەکارهێنان و مۆڵەتی کراوەی ناوەڕۆک بخوێنەوە.',
            'Read the privacy policy, terms of use, and CC BY-SA 4.0 open content license.'
          ),
          imageUrl: '/assets/og/ilam.jpg'
        };
      }

      if (first === 'contributions' || first === 'my-contributions') {
        return {
          kind: 'page',
          href: url.pathname,
          displayUrl,
          badge: currentBrand.name,
          title: t3(currentLang, 'سجل مساهماتي', 'تۆماری بەشدارییەکانم', 'My Contributions'),
          description: t3(
            currentLang,
            'تابع حالة التعديلات والمقالات التي اقترحتها للمراجعة في موسوعة ويكي فيلي.',
            'بەدواداچوونی دۆخی دەستکاری و پێشنیارەیل نووسینت بکە.',
            'Track your submitted edits and new article proposals in Wiki Feyli.'
          ),
          imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
        };
      }

      if (first === 'sitemap' || first === 'site-map') {
        return {
          kind: 'page',
          href: url.pathname,
          displayUrl,
          badge: currentBrand.name,
          title: t3(currentLang, 'خريطة الموقع', 'نەخشەی ماڵپەڕ', 'Site Map'),
          description: t3(
            currentLang,
            `فهرس الأرشفة الديناميكي لجميع صفحات ومقالات الموسوعة (${allArticles.length} مقالة).`,
            `پێڕستی گشتی گشت پەڕە و وتارەیل زانستنامە (${allArticles.length} وتار).`,
            `Dynamic archive index of all encyclopedia pages and ${allArticles.length} documented articles.`
          ),
          imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
        };
      }

      const fallbackText = targetEl.textContent?.trim();
      if (!fallbackText) return null;

      return {
        kind: 'page',
        href: url.pathname + url.search,
        displayUrl,
        badge: currentBrand.name,
        title: fallbackText,
        description: currentBrand.subtitle,
        imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
      };
    },
    []
  );

  const openForTarget = useCallback(
    (targetEl: HTMLElement) => {
      pendingTargetRef.current = null;
      const rawHref = getElementPreviewHref(targetEl);
      if (
        !rawHref ||
        rawHref.startsWith('#') ||
        rawHref.startsWith('mailto:') ||
        rawHref.startsWith('tel:') ||
        rawHref.startsWith('javascript:')
      ) {
        return;
      }

      let parsedUrl: URL;
      try {
        parsedUrl = new URL(rawHref, window.location.origin);
      } catch {
        return;
      }
      if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') return;

      const coords = computeCardPosition(targetEl, pointerPosRef.current);
      if (!coords) return;

      const isExternal = parsedUrl.origin !== window.location.origin;

      if (!isExternal) {
        const internalData = resolveInternalPreview(parsedUrl, targetEl);
        if (!internalData) return;
        activeTargetRef.current = targetEl;
        setImageFailed(false);
        setPosition(coords);
        setActiveCard(internalData);
        return;
      }

      // External URL: display immediately and enrich with live title, description, and thumbnail from /api/link-preview
      const cleanUrl = parsedUrl.toString();
      const hostname = parsedUrl.hostname.replace(/^www\./, '');
      const contextFallback = targetEl.getAttribute('data-preview-context')?.trim() || '';
      const anchorText = targetEl.textContent?.trim() || hostname;
      const displayUrl = getSafeDisplayPath(parsedUrl, true);

      const cached = externalPreviewClientCache.get(cleanUrl);
      if (cached) {
        activeTargetRef.current = targetEl;
        setImageFailed(false);
        setPosition(coords);
        setActiveCard({
          kind: 'external',
          href: cleanUrl,
          displayUrl,
          badge: cached.siteName || cached.hostname || hostname,
          title: cached.title || anchorText,
          description: cached.description || contextFallback || cleanUrl,
          imageUrl: cached.image || undefined,
          faviconUrl: cached.favicon || undefined,
          isExternal: true,
          isLoading: false
        });
        return;
      }

      activeTargetRef.current = targetEl;
      setImageFailed(false);
      setPosition(coords);
      setActiveCard({
        kind: 'external',
        href: cleanUrl,
        displayUrl,
        badge: hostname,
        title: anchorText === cleanUrl ? hostname : anchorText,
        description:
          contextFallback ||
          t3(
            langRef.current,
            'جارٍ جلب معاينة الصفحة الخارجية...',
            'خەریکی هێنانی پێشبینینی پەڕەی دەرەکییە...',
            'Loading external link preview...'
          ),
        faviconUrl: `${parsedUrl.origin}/favicon.ico`,
        isExternal: true,
        isLoading: true
      });

      if (fetchAbortRef.current) {
        fetchAbortRef.current.abort();
      }
      const controller = new AbortController();
      fetchAbortRef.current = controller;

      fetch(`/api/link-preview?url=${encodeURIComponent(cleanUrl)}`, {
        signal: controller.signal
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: ExternalPreviewApiResponse | null) => {
          if (controller.signal.aborted || activeTargetRef.current !== targetEl) return;
          if (!data) {
            setActiveCard((prev) =>
              prev ? { ...prev, isLoading: false, description: contextFallback || cleanUrl } : null
            );
            return;
          }
          externalPreviewClientCache.set(cleanUrl, data);
          setImageFailed(false);
          setActiveCard({
            kind: 'external',
            href: cleanUrl,
            displayUrl,
            badge: data.siteName || data.hostname || hostname,
            title: data.title || anchorText || hostname,
            description: data.description || contextFallback || cleanUrl,
            imageUrl: data.image || undefined,
            faviconUrl: data.favicon || undefined,
            isExternal: true,
            isLoading: false
          });
        })
        .catch(() => {
          if (controller.signal.aborted || activeTargetRef.current !== targetEl) return;
          setActiveCard((prev) =>
            prev ? { ...prev, isLoading: false, description: contextFallback || cleanUrl } : null
          );
        });
    },
    [computeCardPosition, resolveInternalPreview]
  );

  useEffect(() => {
    const findEligibleTarget = (target: EventTarget | null): HTMLElement | null => {
      if (!(target instanceof Element)) return null;
      if (target.closest('[data-global-link-preview-card="true"]')) return null;
      const el = target.closest('a[href], [data-preview-href]') as HTMLElement | null;
      if (!el) return null;
      if (
        el.hasAttribute('data-wiki-preview') ||
        el.hasAttribute('data-no-link-preview') ||
        el.closest('[data-no-link-preview="true"]')
      ) {
        return null;
      }
      return el;
    };

    const handlePointerMove = (e: MouseEvent) => {
      pointerPosRef.current = { x: e.clientX, y: e.clientY };
    };

    const handleMouseOver = (e: MouseEvent) => {
      pointerPosRef.current = { x: e.clientX, y: e.clientY };

      const targetEl = e.target instanceof Element ? e.target : null;
      if (targetEl?.closest('[data-global-link-preview-card="true"]')) {
        clearCloseTimer();
        return;
      }

      const candidate = findEligibleTarget(e.target);
      if (!candidate) return;

      // Already open for this exact link -> keep open
      if (candidate === activeTargetRef.current && activeCardRef.current) {
        clearCloseTimer();
        return;
      }

      // Already counting down to open this exact link -> DO NOT reset timer on child hover!
      if (candidate === pendingTargetRef.current && openTimerRef.current !== null) {
        clearCloseTimer();
        return;
      }

      clearAllTimers();
      pendingTargetRef.current = candidate;
      openTimerRef.current = window.setTimeout(() => {
        openForTarget(candidate);
      }, 110);
    };

    const handleMouseOut = (e: MouseEvent) => {
      const leavingTarget = findEligibleTarget(e.target);
      const leavingCard =
        e.target instanceof Element &&
        Boolean(e.target.closest('[data-global-link-preview-card="true"]'));

      if (!leavingTarget && !leavingCard) return;

      const related = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (related) {
        if (related.closest('[data-global-link-preview-card="true"]')) return;
        if (leavingTarget && leavingTarget.contains(related)) return;
      }

      if (leavingTarget && leavingTarget === pendingTargetRef.current) {
        clearOpenTimer();
      }
      scheduleClose();
    };

    const handleFocusIn = (e: FocusEvent) => {
      const candidate = findEligibleTarget(e.target);
      if (!candidate) return;
      if (candidate === activeTargetRef.current && activeCardRef.current) return;
      pointerPosRef.current = null;
      clearAllTimers();
      pendingTargetRef.current = candidate;
      openTimerRef.current = window.setTimeout(() => {
        openForTarget(candidate);
      }, 180);
    };

    const handleFocusOut = (e: FocusEvent) => {
      const leavingTarget = findEligibleTarget(e.target);
      if (!leavingTarget) return;
      const related = e.relatedTarget instanceof Element ? e.relatedTarget : null;
      if (related?.closest('[data-global-link-preview-card="true"]')) return;
      scheduleClose();
    };

    const handleClick = (e: MouseEvent) => {
      const targetEl = e.target instanceof Element ? e.target : null;
      if (targetEl?.closest('[data-global-link-preview-card="true"]')) return;
      hideImmediately();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hideImmediately();
    };

    const handleWindowScroll = () => {
      if (activeCardRef.current || pendingTargetRef.current) {
        hideImmediately();
      }
    };

    document.addEventListener('mousemove', handlePointerMove, { passive: true });
    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('click', handleClick, true);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleWindowScroll, { passive: true });
    window.addEventListener('resize', handleWindowScroll);

    return () => {
      clearAllTimers();
      document.removeEventListener('mousemove', handlePointerMove);
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleWindowScroll);
      window.removeEventListener('resize', handleWindowScroll);
    };
  }, [clearAllTimers, clearCloseTimer, clearOpenTimer, hideImmediately, openForTarget, scheduleClose]);

  if (!activeCard || !position || typeof document === 'undefined') {
    return null;
  }

  const effectiveThumb =
    !imageFailed && activeCard.imageUrl
      ? activeCard.imageUrl
      : activeCard.isExternal
        ? null
        : DEFAULT_SOCIAL_PREVIEW_IMAGE;

  const cardNode = (
    <div
      role="tooltip"
      dir={dir}
      data-global-link-preview-card="true"
      onMouseEnter={clearCloseTimer}
      onMouseLeave={scheduleClose}
      style={{
        position: 'fixed',
        top: `${position.top}px`,
        left: `${position.left}px`,
        width: `${position.width}px`,
        transform: position.placement === 'above' ? 'translateY(-100%)' : 'none',
        zIndex: 9999
      }}
      className="wiki-preview-card bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded-sm shadow-2xl overflow-hidden text-start pointer-events-auto"
    >
      {/* Thumbnail Preview Header */}
      {effectiveThumb ? (
        <div className="relative h-32 w-full bg-[#f8f9fa] dark:bg-slate-800 border-b border-[#eaecf0] dark:border-slate-700 overflow-hidden">
          <img
            src={effectiveThumb}
            alt={activeCard.title}
            loading="eager"
            referrerPolicy="no-referrer"
            onError={() => setImageFailed(true)}
            className="w-full h-full object-cover"
          />
          {activeCard.isExternal && (
            <span className="absolute top-2 end-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-black/70 text-white text-[10px] font-semibold backdrop-blur-xs">
              <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
              <span>{t3(lang, 'رابط خارجي', 'بەستەری دەرەکی', 'External')}</span>
            </span>
          )}
        </div>
      ) : (
        <div className="h-14 w-full bg-gradient-to-l from-[#eaf3ff] to-[#f8f9fa] dark:from-slate-800 dark:to-slate-900 border-b border-[#eaecf0] dark:border-slate-700 px-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-7 h-7 rounded-xs bg-white dark:bg-slate-900 border border-[#c8ccd1] dark:border-slate-700 flex items-center justify-center shrink-0 overflow-hidden">
              {activeCard.faviconUrl ? (
                <img
                  src={activeCard.faviconUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                  className="w-4 h-4 object-contain"
                />
              ) : (
                <Globe className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
              )}
            </span>
            <span dir="ltr" className="text-xs font-bold text-[#3366cc] truncate">
              {activeCard.badge}
            </span>
          </div>
          {activeCard.isLoading ? (
            <Loader2 className="w-3.5 h-3.5 text-[#3366cc] animate-spin shrink-0" aria-hidden="true" />
          ) : (
            <ExternalLink className="w-3.5 h-3.5 text-[#54595d] shrink-0" aria-hidden="true" />
          )}
        </div>
      )}

      {/* Body: Badge, Title, Description */}
      <div className="p-3.5 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#3366cc] dark:text-sky-400">
          {activeCard.kind === 'article' && <BookOpen className="w-3 h-3 shrink-0" aria-hidden="true" />}
          {activeCard.kind === 'portal' && <Compass className="w-3 h-3 shrink-0" aria-hidden="true" />}
          {activeCard.kind === 'category' && <FolderTree className="w-3 h-3 shrink-0" aria-hidden="true" />}
          {activeCard.kind === 'page' && <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />}
          {activeCard.kind === 'external' && <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />}
          <span className="truncate">{activeCard.badge}</span>
          {activeCard.isFeatured && (
            <span className="inline-flex items-center gap-0.5 text-[#14866d] shrink-0">
              <span>·</span>
              <Star className="w-2.5 h-2.5 fill-current" aria-hidden="true" />
              <span>{t3(lang, 'متميزة', 'هەڵبژاردە', 'Featured')}</span>
            </span>
          )}
        </div>

        <div className="wiki-title text-[15.5px] leading-[1.3] font-bold text-[#202122] dark:text-slate-100 line-clamp-2">
          {activeCard.title}
        </div>

        {activeCard.subtitle && (
          <div className="text-[11px] text-[#54595d] dark:text-slate-400 line-clamp-1">
            {activeCard.subtitle}
          </div>
        )}

        {activeCard.description && (
          <p className="text-[12px] leading-[1.6] text-[#54595d] dark:text-slate-300 line-clamp-3">
            {activeCard.description}
          </p>
        )}
      </div>

      {/* Footer: URL & Preview label */}
      <div className="wiki-preview-footer px-3.5 py-2 bg-[#f8f9fa] dark:bg-slate-800/80 border-t border-[#eaecf0] dark:border-slate-700 flex items-center justify-between gap-2 text-[10.5px]">
        <span
          dir="ltr"
          className="font-mono-tabular text-[#54595d] dark:text-slate-400 truncate max-w-[68%]"
        >
          {activeCard.displayUrl}
        </span>
        <span className="inline-flex items-center gap-1 font-bold text-[#3366cc] dark:text-sky-400 shrink-0">
          <span>
            {activeCard.isExternal
              ? t3(lang, 'فتح الرابط', 'کردنەوەی بەستەر', 'Visit link')
              : t3(lang, 'معاينة الرابط', 'پێشبینینی بەستەر', 'Link preview')}
          </span>
          <FlowArrow className="w-3 h-3" aria-hidden="true" />
        </span>
      </div>
    </div>
  );

  return createPortal(cardNode, document.body);
}
