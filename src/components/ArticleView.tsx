import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Bookmark,
  BookmarkCheck,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Copy,
  Edit3,
  ExternalLink,
  FileWarning,
  Flag,
  GitPullRequest,
  History,
  Image as ImageIcon,
  Info,
  Languages,
  Layers,
  Link2,
  List,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquare,
  Minimize2,
  Plus,
  Printer,
  Quote,
  Search,
  Send,
  Settings,
  Share2,
  Shield,
  ShieldCheck,
  Sparkles,
  Sprout,
  Star,
  Tags,
  Trash2,
  Type,
  User,
  X,
  XCircle
} from 'lucide-react';
import {
  ARTICLE_TYPE_OPTIONS,
  Article,
  ArticleMetricRecord,
  ArticleReference,
  ArticleSection,
  ArticleSnapshot,
  ArticleType,
  InfoboxRow,
  MemberAccount,
  PLACE_HISTORICAL_ADMIN_DIVISIONS,
  PLACE_HISTORICAL_ERAS,
  PORTAL_SUBCATEGORY_SUGGESTIONS,
  PendingRevision,
  ProtectionLevel,
  QuickEditorialTagKey,
  SystemSettings,
  WIKI_PORTALS,
  WikiPortal,
  evaluateArticleStubStatus,
  formatPersonLifespan,
  getEffectiveSubcategories,
  getPlaceLocationSummary,
  inferArticleType
} from '../types/encyclopedia';
import {
  buildDiffComparison,
  computeSnapshotByteSize,
  formatByteDelta
} from '../utils/diff';
import {
  isPlacePortalArticle,
  parseGeoCoordinates,
  resolvePlaceGeoProfile,
  suggestPlaceGeoDefaults
} from '../utils/placeGeoClassifier';
import {
  getAbsoluteUrl,
  getArticlePath,
  getCategoryPath,
  getHomePath,
  getPortalPath,
  getSubcategoryPath,
  shouldHandleClientNavigation
} from '../utils/routes';
import { sanitizeImageUrl, validateImageUrl } from '../utils/storage';
import { buildArticleToc, scrollToTocAnchor } from '../utils/toc';
import { WikiAutoLinkIndex, collectRedLinksInArticle } from '../utils/wikiAutoLinker';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import {
  getSiteBrand,
  translateAdminDivision,
  translateCategory,
  translateHistoricalEra,
  translateInfoboxLabel,
  translatePortalLabel,
  translateProtectionLevel,
  translateSubcategory
} from '../i18n/translations';
import { ArticleViewsChart } from './ArticleViewsChart';
import { CitationText } from './CitationText';
import { ImageLoadStatus, PortraitMedallion, SmartExternalImage } from './PortraitMedallion';
import { SitePlacesMap } from './SitePlacesMap';
import { WikiLinkPreview } from './WikiLinkTooltip';

function renderReferenceText(text: string): React.ReactNode {
  const urlRegex = /(https?:\/\/[^\s<>"']+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) => {
    if (part.startsWith('http://') || part.startsWith('https://')) {
      const cleaned = part.replace(/[.)،؛]+$/, '');
      const trailing = part.slice(cleaned.length);
      try {
        const parsed = new URL(cleaned);
        if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
          return (
            <React.Fragment key={idx}>
              <a
                href={parsed.toString()}
                target="_blank"
                rel="noopener noreferrer"
                dir="ltr"
                className="text-[#3366cc] hover:underline break-all inline-block"
              >
                {cleaned}
              </a>
              {trailing}
            </React.Fragment>
          );
        }
      } catch {
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      }
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export type ArticleTab = 'read' | 'sources' | 'edit' | 'history' | 'talk' | 'control';

interface ArticleViewProps {
  article: Article;
  articleMetric?: ArticleMetricRecord | null;
  pendingForArticle: PendingRevision[];
  members: MemberAccount[];
  activeMemberName: string;
  activeTab: ArticleTab;
  isAdminSession: boolean;
  showPageControlTab?: boolean;
  showViewsChart?: boolean;
  isFocusedReading?: boolean;
  onToggleFocusedReading?: (next: boolean) => void;
  isBookmarked?: boolean;
  onToggleBookmark?: () => void;
  relatedArticles?: Article[];
  onSelectArticle?: (articleId: string) => void;
  isSignedIn?: boolean;
  userDisplayName?: string | null;
  onSignIn?: () => void;
  settings: SystemSettings;
  canDeleteArticle: boolean;
  existingTitles?: string[];
  autoLinkIndex?: WikiAutoLinkIndex;
  onWikiLinkClick?: (targetTitle: string) => void;
  resolveWikiLinkHref?: (targetTitle: string) => string | null;
  resolveWikiLinkPreview?: (targetTitle: string) => WikiLinkPreview | null;
  onNavigateHome?: () => void;
  onTabChange: (tab: ArticleTab) => void;
  onSelectPortal: (portal: WikiPortal) => void;
  onSelectCategory: (category: string) => void;
  onSelectSubcategory?: (subcategory: string) => void;
  onOpenPlaceOnMap?: (articleId: string) => void;
  onSubmitEditProposal: (payload: {
    articleId: string;
    proposedData: ArticleSnapshot;
    author: string;
    summary: string;
    publishDirectly: boolean;
  }) => void;
  onApproveRevision: (revisionId: string) => void;
  onRejectRevision: (revisionId: string, reason: string) => void;
  onRollbackRevision?: (
    articleId: string,
    snapshot: ArticleSnapshot,
    revisionLabel: string
  ) => void;
  onAddTalkMessage: (payload: {
    articleId: string;
    author: string;
    topic: string;
    text: string;
  }) => void;
  onUpdatePageControls: (payload: {
    articleId: string;
    portal: WikiPortal;
    protectionLevel: ProtectionLevel;
    designatedApprovers: string[];
    imageUrl: string;
    imageCaption: string;
    categories: string[];
    subcategories?: string[];
    isStub?: boolean;
    historicalEra?: string;
    historicalAdminDivision?: string;
    coordinates?: string;
    geographicLocation?: string;
    administrativeRegion?: string;
  }) => void;
  onQuickToggleTag?: (
    articleId: string,
    tag: QuickEditorialTagKey,
    nextValue: boolean
  ) => Promise<void> | void;
  onDeleteArticle: (articleId: string) => void;
}

const PERSON_STANDARD_INFOBOX_LABELS = new Set([
  'الاسم الكامل',
  'الصفة / اللقب',
  'الميلاد والوفاة',
  'الميلاد',
  'الوفاة',
  'مكان الولادة والنشأة',
  'مكان الميلاد والنشأة',
  'المجال / التخصص',
  'سنوات النشاط',
  'العشيرة / الانتماء',
  'الانتماء العشائري',
  'أبرز الأعمال والمناصب'
]);

const PLACE_STANDARD_INFOBOX_LABELS = new Set([
  'المنطقة / المدينة',
  'الصفة الجغرافية',
  'الموقع الجغرافي',
  'الموقع الإداري',
  'المحافظة / الإقليم',
  'التقسيم الإداري التاريخي',
  'الحقبة الزمنية',
  'الحقبة الزمنية التاريخية',
  'الإحداثيات الجغرافية',
  'التقدير السكاني',
  'العمق التاريخي',
  'الامتداد الزمني',
  'الامتداد التاريخي',
  'أبرز المعالم',
  'العشائر والأعلام المرتبطة'
]);

export function ArticleView({
  article,
  articleMetric,
  pendingForArticle,
  members,
  activeMemberName,
  activeTab,
  isAdminSession,
  showPageControlTab = false,
  showViewsChart = false,
  isFocusedReading,
  onToggleFocusedReading,
  isBookmarked = false,
  onToggleBookmark,
  relatedArticles = [],
  onSelectArticle,
  isSignedIn = true,
  userDisplayName,
  onSignIn,
  settings,
  canDeleteArticle,
  existingTitles = [],
  autoLinkIndex,
  onWikiLinkClick,
  resolveWikiLinkHref,
  resolveWikiLinkPreview,
  onNavigateHome,
  onTabChange,
  onSelectPortal,
  onSelectCategory,
  onSelectSubcategory,
  onOpenPlaceOnMap,
  onSubmitEditProposal,
  onApproveRevision,
  onRejectRevision,
  onRollbackRevision,
  onAddTalkMessage,
  onUpdatePageControls,
  onQuickToggleTag,
  onDeleteArticle
}: ArticleViewProps) {
  const { lang, isEn, isRtl } = useLanguage();
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;
  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);

  const [highlightedRef, setHighlightedRef] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCitation, setCopiedCitation] = useState(false);
  const [readerFontSize, setReaderFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [internalFocusedReading, setInternalFocusedReading] = useState(false);
  const [readingProgress, setReadingProgress] = useState(0);
  const [showArabicOriginal, setShowArabicOriginal] = useState(false);
  const [isTocCollapsed, setIsTocCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1280 : false
  );
  const [activeTocId, setActiveTocId] = useState<string>('sec-intro');
  const [copiedAnchorId, setCopiedAnchorId] = useState<string | null>(null);
  const [savingQuickTag, setSavingQuickTag] = useState<QuickEditorialTagKey | null>(null);
  const [showAllRedLinks, setShowAllRedLinks] = useState(false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reportCategory, setReportCategory] = useState<string>('factual');
  const [reportDetails, setReportDetails] = useState('');
  const [reportReporterName, setReportReporterName] = useState('');
  const [reportSentSuccess, setReportSentSuccess] = useState(false);

  const isReadView =
    activeTab === 'read' ||
    (activeTab === 'control' && !(showPageControlTab && isAdminSession));
  const focusedReading =
    isReadView &&
    (isFocusedReading !== undefined ? isFocusedReading : internalFocusedReading);

  const setFocusedReading = (next: boolean) => {
    setIsShareMenuOpen(false);
    if (onToggleFocusedReading) {
      onToggleFocusedReading(next);
    } else {
      setInternalFocusedReading(next);
    }
  };

  useEffect(() => {
    if (!focusedReading) {
      setReadingProgress(0);
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isReportModalOpen) {
        setFocusedReading(false);
      }
    };

    const handleScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const scrollableHeight = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((scrollTop / scrollableHeight) * 100)));
      setReadingProgress(pct);
    };

    handleScroll();
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [focusedReading, isReportModalOpen]);

  const handlePrintArticle = () => {
    setIsShareMenuOpen(false);
    window.print();
  };

  const handleSubmitErrorReport = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedDetails = reportDetails.trim();
    if (!cleanedDetails) return;
    const categoryLabels: Record<string, string> = isEn
      ? {
          factual: 'Factual / Historical Correction',
          source: 'Missing or Broken Reference',
          translation: 'Translation / Spelling Issue',
          other: 'Other Editorial Note'
        }
      : {
          factual: 'تصويب معلومة تاريخية أو واقعية',
          source: 'نقص أو خطأ في المراجع والمصادر',
          translation: 'ملاحظة لغوية أو ترجمة',
          other: 'ملاحظة تحريرية أخرى'
        };
    const topicLabel = isEn
      ? `Error Report: ${categoryLabels[reportCategory] || 'Editorial Note'}`
      : `بلاغ خطأ توثيقي: ${categoryLabels[reportCategory] || 'ملاحظة تحريرية'}`;
    const reporter =
      reportReporterName.trim() ||
      userDisplayName?.trim() ||
      (isEn ? 'Reader Report' : 'بلاغ قارئ');

    onAddTalkMessage({
      articleId: article.id,
      author: reporter,
      topic: topicLabel,
      text: cleanedDetails
    });
    setReportDetails('');
    setReportSentSuccess(true);
    window.setTimeout(() => {
      setReportSentSuccess(false);
      setIsReportModalOpen(false);
    }, 1500);
  };

  useEffect(() => {
    setShowArabicOriginal(false);
  }, [article.id, lang]);

  const localized = useMemo(() => getLocalizedArticle(article, lang), [article, lang]);
  const useEnglishBody = isEn && !showArabicOriginal && localized.hasEnglishBody;
  const displayTitle = isEn && !showArabicOriginal ? localized.name : article.name;
  const displaySubtitle = isEn && !showArabicOriginal ? localized.subtitle : article.subtitle;
  const displayField = isEn && !showArabicOriginal ? localized.field : article.field;
  const displaySummary = isEn && !showArabicOriginal ? localized.summary : article.summary;
  const displaySections = useEnglishBody ? localized.sections : article.sections;
  const sectionsAreArabicInEnMode = isEn && !useEnglishBody;

  const readingMetrics = useMemo(() => {
    const combined = [
      displaySummary,
      ...displaySections.map((s) => `${s.title} ${s.content}`)
    ].join(' ');
    const words = combined
      .replace(/\[\[|\]\]|\[\d+\]/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(words / 185));
    return { words, minutes };
  }, [displaySummary, displaySections]);

  const articleType = inferArticleType(article);
  const placeGeoProfile = useMemo(
    () => (isPlacePortalArticle(article) ? resolvePlaceGeoProfile(article) : null),
    [article]
  );
  const portalHref = getPortalPath(article.portal);
  const articlePermalink = getAbsoluteUrl(getArticlePath(article.id, 'read'));
  const tocArticle = useMemo(
    () => ({
      ...article,
      name: displayTitle,
      summary: displaySummary,
      sections: displaySections
    }),
    [article, displayTitle, displaySummary, displaySections]
  );
  const toc = useMemo(() => buildArticleToc(tocArticle), [tocArticle]);
  const articleRedLinks = useMemo(
    () =>
      autoLinkIndex
        ? collectRedLinksInArticle(article, autoLinkIndex, new Set(existingTitles))
        : [],
    [article, autoLinkIndex, existingTitles]
  );
  const effectiveSubcategories = useMemo(() => getEffectiveSubcategories(article), [article]);
  const stubStatus = useMemo(() => evaluateArticleStubStatus(article), [article]);

  useEffect(() => {
    if (highlightedRef === null) return;
    const timer = window.setTimeout(() => setHighlightedRef(null), 2200);
    return () => window.clearTimeout(timer);
  }, [highlightedRef]);

  useEffect(() => {
    if (!copiedLink) return;
    const timer = window.setTimeout(() => setCopiedLink(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copiedLink]);

  useEffect(() => {
    if (!copiedCitation) return;
    const timer = window.setTimeout(() => setCopiedCitation(false), 2400);
    return () => window.clearTimeout(timer);
  }, [copiedCitation]);

  useEffect(() => {
    if (!copiedAnchorId) return;
    const timer = window.setTimeout(() => setCopiedAnchorId(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedAnchorId]);

  // التمرير التلقائي للقسم المحدد في رابط الـ Hash عند فتح المقال مباشرة
  useEffect(() => {
    if (activeTab !== 'read' || typeof window === 'undefined') return;
    const rawHash = window.location.hash;
    if (!rawHash || rawHash.startsWith('#/')) return;
    let decodedId = rawHash.slice(1);
    try {
      decodedId = decodeURIComponent(decodedId);
    } catch {
      // keep raw hash id
    }
    if (!decodedId) return;
    const timer = window.setTimeout(() => {
      if (scrollToTocAnchor(decodedId, false)) {
        setActiveTocId(decodedId);
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [article.id, activeTab]);

  // تتبّع القسم الظاهر حالياً أثناء التمرير لتحديث حالة فهرس المحتويات العائم بدقة
  useEffect(() => {
    if (activeTab !== 'read') return;
    const anchorIds = toc.allAnchorIds;
    const getElements = () =>
      anchorIds
        .map((id) => document.getElementById(id))
        .filter((el): el is HTMLElement => el !== null);

    const elements = getElements();
    if (elements.length === 0) return;

    const resolveActiveByScroll = () => {
      const currentEls = getElements();
      if (currentEls.length === 0) return;

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 48;
      if (nearBottom) {
        setActiveTocId(currentEls[currentEls.length - 1].id);
        return;
      }

      const offsetThreshold = 132;
      let currentId = currentEls[0].id;
      for (const el of currentEls) {
        if (el.getBoundingClientRect().top <= offsetThreshold) {
          currentId = el.id;
        } else {
          break;
        }
      }
      setActiveTocId(currentId);
    };

    let rafId = 0;
    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        resolveActiveByScroll();
      });
    };

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
          if (visible[0]?.target?.id) {
            setActiveTocId(visible[0].target.id);
          } else {
            resolveActiveByScroll();
          }
        },
        {
          rootMargin: '-92px 0px -65% 0px',
          threshold: 0
        }
      );
      elements.forEach((el) => observer?.observe(el));
    }

    resolveActiveByScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      observer?.disconnect();
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [activeTab, toc.allAnchorIds]);

  const activeTocEntryMeta = useMemo(() => {
    const introLabel = isEn ? 'Introduction' : 'المقدمة';
    const refsLabel = isEn ? 'References & Sources' : toc.referencesItem.title;
    const entries: Array<{ id: string; title: string }> = [
      { id: 'sec-intro', title: introLabel }
    ];
    for (const item of toc.items) {
      entries.push({ id: item.id, title: item.title });
      for (const sub of item.children) {
        entries.push({ id: sub.id, title: sub.title });
      }
    }
    entries.push({ id: toc.referencesItem.id, title: refsLabel });
    const activeIndex = Math.max(
      0,
      entries.findIndex((entry) => entry.id === activeTocId)
    );
    const activeTitle = entries[activeIndex]?.title ?? introLabel;
    const progressRatio =
      entries.length > 1 ? (activeIndex + 1) / entries.length : 1;
    return {
      activeTitle,
      activeIndex,
      total: entries.length,
      progressRatio
    };
  }, [toc, activeTocId, isEn]);

  const handleJumpToSection = (anchorId: string, copyLink = false) => {
    setActiveTocId(anchorId);
    scrollToTocAnchor(anchorId, true);
    if (copyLink) {
      const sectionUrl = `${articlePermalink}#${encodeURIComponent(anchorId)}`;
      navigator.clipboard?.writeText?.(sectionUrl).then(
        () => setCopiedAnchorId(anchorId),
        () => setCopiedAnchorId(null)
      );
    }
  };

  const handleCopyPermalink = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(articlePermalink);
        setCopiedLink(true);
      }
    } catch {
      setCopiedLink(false);
    }
  };

  const handleCopyCitation = async () => {
    const citationText = isEn
      ? `"${localized.name}." ${brand.name} (${brand.subtitle}). Last updated ${article.updatedAt}. ${articlePermalink}`
      : `«${article.name}». في ${brand.name} (${brand.subtitle}). آخر تحديث: ${article.updatedAt}. الرابط الدائم: ${articlePermalink}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(citationText);
        setCopiedCitation(true);
      }
    } catch {
      setCopiedCitation(false);
    }
  };

  const handleCitationClick = (refId: number) => {
    setHighlightedRef(refId);
    const el = document.getElementById(`ref-${refId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleQuickTagClick = async (tag: QuickEditorialTagKey, nextValue: boolean) => {
    if (!onQuickToggleTag || savingQuickTag) return;
    setSavingQuickTag(tag);
    try {
      await onQuickToggleTag(article.id, tag, nextValue);
    } finally {
      setSavingQuickTag(null);
    }
  };

  const latestRevision = article.history[article.history.length - 1];

  const extraPersonRows = useMemo(() => {
    if (articleType !== 'person' || !article.infoboxRows?.length) return [];
    return article.infoboxRows.filter((row) => !PERSON_STANDARD_INFOBOX_LABELS.has(row.label));
  }, [articleType, article.infoboxRows]);

  const extraPlaceRows = useMemo(() => {
    if (articleType !== 'place' || !article.infoboxRows?.length) return [];
    return article.infoboxRows.filter((row) => !PLACE_STANDARD_INFOBOX_LABELS.has(row.label));
  }, [articleType, article.infoboxRows]);

  const personLifespanFallback =
    !article.birthDate?.trim() && !article.deathDate?.trim()
      ? (article.birthDeath ?? '').trim()
      : '';

  const readerFontClass =
    readerFontSize === 'sm'
      ? 'text-[14px]'
      : readerFontSize === 'lg'
        ? 'text-[17.5px]'
        : 'text-[15.5px]';

  return (
    <div className={focusedReading ? 'space-y-4' : 'space-y-3'}>
      {/* شريط التحكم العائم والمدمج في وضع القراءة المركزة */}
      {focusedReading && (
        <div
          role="region"
          aria-label={isEn ? 'Focused reading controls' : 'شريط التحكم في القراءة المركزة'}
          className="sticky top-0 z-30 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-xs border-b border-[#eaecf0] dark:border-slate-700/80 wiki-no-print"
        >
          <div className="max-w-[74ch] mx-auto min-h-[48px] py-1.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setFocusedReading(false)}
                aria-pressed={true}
                className="min-h-[36px] px-3 py-1.5 rounded-xs border border-[#3366cc] bg-[#eaf3ff] hover:bg-[#dcebff] dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-sky-500/60 text-[#1d4ed8] dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
                title={isEn ? 'Exit Focus Mode (Esc)' : 'إنهاء وضع القراءة المركزة (Esc)'}
              >
                <Minimize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Exit Focus' : 'إنهاء التركيز'}</span>
              </button>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-[#54595d] dark:text-slate-400 font-mono-tabular truncate">
                <Clock className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  {isEn
                    ? `~${readingMetrics.minutes} min · ${readingProgress}%`
                    : `~${readingMetrics.minutes} د قراءة · ${readingProgress}%`}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onToggleBookmark && (
                <button
                  type="button"
                  aria-pressed={isBookmarked}
                  onClick={onToggleBookmark}
                  className={`min-h-[34px] px-2.5 py-1 border rounded-xs text-[11px] font-bold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap ${
                    isBookmarked
                      ? 'bg-[#eaf3ff] border-[#3366cc] text-[#1d4ed8] dark:bg-slate-800 dark:border-sky-500/60 dark:text-sky-300'
                      : 'bg-white dark:bg-slate-800 hover:bg-[#eaf3ff] dark:hover:bg-slate-700 text-[#202122] dark:text-slate-100 border-[#c8ccd1] dark:border-slate-600'
                  }`}
                  title={
                    isBookmarked
                      ? isEn
                        ? 'Remove from reading list'
                        : 'إزالة من القراءة لاحقاً'
                      : isEn
                        ? 'Save to reading list'
                        : 'حفظ للقراءة لاحقاً'
                  }
                >
                  {isBookmarked ? (
                    <BookmarkCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {isBookmarked
                      ? isEn
                        ? 'Saved'
                        : 'محفوظ'
                      : isEn
                        ? 'Save'
                        : 'حفظ'}
                  </span>
                </button>
              )}

              {isEn && localized.hasEnglishBody && (
                <button
                  type="button"
                  onClick={() => setShowArabicOriginal((prev) => !prev)}
                  className="min-h-[36px] px-2.5 py-1 bg-white dark:bg-slate-800 hover:bg-[#eaf3ff] dark:hover:bg-slate-700 text-[#202122] dark:text-slate-100 border border-[#c8ccd1] dark:border-slate-600 rounded-xs text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Languages className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                  <span className="hidden sm:inline">
                    {showArabicOriginal ? 'English' : 'العربية'}
                  </span>
                </button>
              )}

              <div
                className="inline-flex items-center border border-[#c8ccd1] dark:border-slate-600 rounded-xs bg-white dark:bg-slate-800 overflow-hidden"
                role="group"
                aria-label={isEn ? 'Reading text size' : 'حجم خط القراءة'}
              >
                {(
                  [
                    { id: 'sm', label: 'A-' },
                    { id: 'md', label: 'A' },
                    { id: 'lg', label: 'A+' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={readerFontSize === opt.id}
                    onClick={() => setReaderFontSize(opt.id)}
                    className={`min-h-[34px] min-w-[32px] px-2 py-1 text-xs font-bold cursor-pointer transition ${
                      readerFontSize === opt.id
                        ? 'bg-[#3366cc] text-white'
                        : 'text-[#202122] dark:text-slate-200 hover:bg-[#f8f9fa] dark:hover:bg-slate-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className="h-[2px] -mx-4 sm:-mx-6 lg:-mx-8 bg-[#eaecf0] dark:bg-slate-800 overflow-hidden"
          >
            <div
              className="h-full bg-[#3366cc] transition-[width] duration-150 ease-out"
              style={{ width: `${readingProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* مسار التنقل الهيكلي (SEO Breadcrumb) + رابط المقال الدائم */}
      {!focusedReading && (
      <nav
        aria-label={isEn ? 'Breadcrumb' : 'مسار التصفح'}
        className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#54595d]"
      >
        <ol className="flex flex-wrap items-center gap-1">
          <li>
            <a
              href={getHomePath()}
              onClick={(e) => {
                if (onNavigateHome && shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onNavigateHome();
                }
              }}
              className="text-[#3366cc] hover:underline"
            >
              {isEn ? 'Home' : 'الرئيسية'}
            </a>
          </li>
          <li aria-hidden="true">
            <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
          </li>
          <li>
            <a
              href={portalHref}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onSelectPortal(article.portal);
                }
              }}
              className="text-[#3366cc] hover:underline"
            >
              {isEn ? translatePortalLabel(article.portal, lang) : `بوابة ${article.portal}`}
            </a>
          </li>
          {effectiveSubcategories[0] && (
            <>
              <li aria-hidden="true">
                <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
              </li>
              <li>
                <a
                  href={getSubcategoryPath(effectiveSubcategories[0], article.portal)}
                  onClick={(e) => {
                    if (onSelectSubcategory && shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onSelectSubcategory(effectiveSubcategories[0]);
                    }
                  }}
                  className="text-[#14866d] hover:underline"
                >
                  {translateSubcategory(effectiveSubcategories[0], lang)}
                </a>
              </li>
            </>
          )}
          <li aria-hidden="true">
            <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
          </li>
          <li aria-current="page" className="text-[#202122] font-medium truncate max-w-[260px]">
            {displayTitle}
          </li>
        </ol>

        <button
          type="button"
          onClick={handleCopyPermalink}
          className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#54595d] hover:text-[#3366cc] transition cursor-pointer whitespace-nowrap"
          title={isEn ? `Copy permalink: ${articlePermalink}` : `نسخ الرابط الدائم: ${articlePermalink}`}
        >
          {copiedLink ? (
            <>
              <Check className="w-3 h-3 text-[#14866d]" aria-hidden="true" />
              <span className="text-[#14866d] font-medium">
                {isEn ? 'Article link copied' : 'تم نسخ رابط المقال'}
              </span>
            </>
          ) : (
            <>
              <Link2 className="w-3 h-3" aria-hidden="true" />
              <span>{isEn ? 'Copy permalink' : 'نسخ رابط المقال'}</span>
            </>
          )}
        </button>
      </nav>
      )}

      {/* 1. عنوان المقالة المستقل خارج الصندوق الرئيسي */}
      <header
        className={`border-b border-[#eaecf0] pb-2.5 flex flex-wrap items-baseline justify-between gap-3 ${
          focusedReading ? 'max-w-[74ch] mx-auto w-full pt-2 pb-4' : ''
        }`}
      >
        <div className="space-y-0.5 min-w-0">
          {focusedReading && (
            <div className="text-xs font-medium text-[#54595d] pb-1">
              {isEn ? translatePortalLabel(article.portal, lang) : `بوابة ${article.portal}`}
            </div>
          )}
          <h1 className="wiki-title text-[26px] sm:text-[34px] leading-[1.25] font-bold text-[#202122] tracking-tight">
            {displayTitle}
          </h1>
          {isEn && localized.hasEnglishMeta && !showArabicOriginal && (
            <div dir="rtl" className="text-xs text-[#54595d] font-medium">
              {article.name}
            </div>
          )}
        </div>

        {!focusedReading && (
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#54595d]">
          {article.isFeatured && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-[#eefaf5] border border-[#9fd5c8] text-[#0e6b57] font-bold text-[11px]"
              title={
                isEn
                  ? 'Featured verified article on Wiki Feyli'
                  : 'مقالة متميزة ومعتمدة كمرجع موثّق في ويكي فيلي'
              }
            >
              <Star className="w-3.5 h-3.5 text-[#14866d] fill-[#14866d]" aria-hidden="true" />
              <span>{isEn ? 'Featured' : 'مقالة متميزة'}</span>
            </span>
          )}
          {stubStatus.isStub && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-amber-50 border border-amber-300 text-[#8a5300] font-bold text-[11px]"
              title={
                isEn
                  ? 'Short stub article needing further documentation'
                  : stubStatus.reason === 'manual'
                    ? 'موسومة كبذرة — مقالة قصيرة تحتاج إثراءً وتطويرًا'
                    : 'مقالة قصيرة موسومة تلقائياً كبذرة وتحتاج إلى إثراء'
              }
            >
              <Sprout className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
              <span>{isEn ? 'Stub' : 'بذرة'}</span>
            </span>
          )}
          {article.needsSources && (
            <span
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-[#fef2f2] border border-[#f2c2c2] text-[#9b1c1c] font-bold text-[11px]"
              title={
                isEn
                  ? 'This article needs additional verified references'
                  : 'هذه المقالة بحاجة إلى تدعيم إضافي بالمصادر والمراجع الموثوقة'
              }
            >
              <FileWarning className="w-3.5 h-3.5 text-[#b32424]" aria-hidden="true" />
              <span>{isEn ? 'Needs sources' : 'بحاجة لمصادر'}</span>
            </span>
          )}
          <span
            className="inline-flex items-center gap-1 text-[#54595d]"
            title={
              isEn
                ? 'This page is maintained under peer-reviewed editorial supervision'
                : 'تخضع هذه الصفحة لإشراف الأعضاء المعتمدين قبل نشر التعديلات'
            }
          >
            <BadgeCheck className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
            <span>{translateProtectionLevel(article.protectionLevel, lang)}</span>
          </span>
        </div>
        )}
      </header>

      {/* 2. شريط تبويبات المقالة — صف واحد سلس وقابل للتمرير الأفقي على الجوال */}
      {!focusedReading && (
      <nav
        aria-label={isEn ? 'Article Tools' : 'أدوات المقالة'}
        className="flex items-center justify-between gap-4 border-b border-[#eaecf0] overflow-x-auto no-scrollbar"
      >
        <div className="flex items-center gap-4 sm:gap-5 shrink-0">
          <button
            type="button"
            onClick={() => onTabChange('read')}
            className={`wiki-tab flex items-center gap-1.5 min-h-[40px] cursor-pointer whitespace-nowrap ${
              activeTab === 'read' ? 'active' : ''
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Article' : 'المقالة'}</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('sources')}
            className={`wiki-tab flex items-center gap-1.5 min-h-[40px] cursor-pointer whitespace-nowrap ${
              activeTab === 'sources' ? 'active' : ''
            }`}
          >
            <BookMarked className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Sources' : 'المصادر'}</span>
            <span className="font-mono-tabular text-[11px] text-[#54595d]">
              ({article.references.length})
            </span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('talk')}
            className={`wiki-tab flex items-center gap-1.5 min-h-[40px] cursor-pointer whitespace-nowrap ${
              activeTab === 'talk' ? 'active' : ''
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Talk' : 'نقاش'}</span>
            <span className="font-mono-tabular text-[11px] text-[#54595d]">
              ({article.talkMessages.length})
            </span>
          </button>
        </div>

        <div className="flex items-center gap-4 sm:gap-5 shrink-0">
          <button
            type="button"
            onClick={() => onTabChange('edit')}
            className={`wiki-tab flex items-center gap-1.5 min-h-[40px] cursor-pointer whitespace-nowrap ${
              activeTab === 'edit' ? 'active' : ''
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Suggest Edit' : 'اقترح تعديلاً'}</span>
          </button>
          <button
            type="button"
            onClick={() => onTabChange('history')}
            className={`wiki-tab flex items-center gap-1.5 min-h-[40px] cursor-pointer whitespace-nowrap ${
              activeTab === 'history' ? 'active' : ''
            }`}
          >
            <History className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'History' : 'المراجعات'}</span>
            {pendingForArticle.length > 0 && (
              <span className="font-mono-tabular text-[11px] bg-amber-100 text-amber-900 border border-amber-300 px-1.5 rounded-xs font-bold">
                {pendingForArticle.length}
              </span>
            )}
          </button>
          {showPageControlTab && isAdminSession && (
            <button
              type="button"
              onClick={() => onTabChange('control')}
              className={`wiki-tab flex items-center gap-1.5 min-h-[40px] cursor-pointer whitespace-nowrap ${
                activeTab === 'control' ? 'active' : ''
              }`}
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Page Control' : 'تحكم'}</span>
            </button>
          )}
        </div>
      </nav>
      )}

      {/* 3. تاريخ آخر مراجعة والمساهمات المعلقة (بدون تكرار شعار الموقع) */}
      {!focusedReading && (latestRevision || pendingForArticle.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#54595d]">
          {latestRevision && (
            <span className="font-mono-tabular">
              {isEn ? 'Last reviewed: ' : 'آخر مراجعة: '}
              {latestRevision.timestamp}
              {latestRevision.approver ? ` · ${latestRevision.approver}` : ''}
            </span>
          )}

          {pendingForArticle.length > 0 && (
            <button
              type="button"
              onClick={() => onTabChange('history')}
              className="text-[#3366cc] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <GitPullRequest className="w-3 h-3" aria-hidden="true" />
              <span>
                {isEn
                  ? `${pendingForArticle.length} pending edit(s)`
                  : `${pendingForArticle.length} مساهمة بانتظار المراجعة`}
              </span>
            </button>
          )}
        </div>
      )}

      {/* 4. تبويب القراءة (Vector 2022 Body Layout) */}
      {(activeTab === 'read' ||
        (activeTab === 'control' && !(showPageControlTab && isAdminSession))) && (
        <div className="space-y-4 pt-1">
          {/* شريط الوسم السريع للمشرفين — حصرياً داخل معاينة لوحة التحكم */}
          {!focusedReading && showPageControlTab && isAdminSession && onQuickToggleTag && (
            <section
              aria-label="شريط الوسم السريع للمشرفين"
              className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2 text-xs">
                <Tags className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
                <span className="font-bold text-[#202122]">الوسم السريع للمشرف:</span>
                <span className="hidden sm:inline text-[11px] text-[#54595d]">
                  نقرة واحدة لتحديث حالة المقالة مباشرة في قاعدة البيانات
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingQuickTag !== null}
                  aria-pressed={stubStatus.isStub}
                  onClick={() => handleQuickTagClick('isStub', !stubStatus.isStub)}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold border inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                    stubStatus.isStub
                      ? 'bg-[#fef9e7] border-[#ac6600] text-[#7a4b00] shadow-xs'
                      : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#ac6600] hover:text-[#7a4b00]'
                  }`}
                  title={stubStatus.isStub ? 'انقر لإزالة وسم بذرة' : 'انقر لوسم المقالة كبذرة'}
                >
                  {savingQuickTag === 'isStub' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Sprout className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
                  )}
                  <span>{stubStatus.isStub ? '✓ بذرة' : '+ بذرة'}</span>
                </button>

                <button
                  type="button"
                  disabled={savingQuickTag !== null}
                  aria-pressed={Boolean(article.needsSources)}
                  onClick={() => handleQuickTagClick('needsSources', !article.needsSources)}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold border inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                    article.needsSources
                      ? 'bg-[#fef2f2] border-[#b32424] text-[#9b1c1c] shadow-xs'
                      : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#b32424] hover:text-[#9b1c1c]'
                  }`}
                  title={
                    article.needsSources
                      ? 'انقر لإزالة وسم بحاجة لمصادر'
                      : 'انقر لوسم المقالة بأنها بحاجة لمصادر'
                  }
                >
                  {savingQuickTag === 'needsSources' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileWarning className="w-3.5 h-3.5 text-[#b32424]" aria-hidden="true" />
                  )}
                  <span>{article.needsSources ? '✓ بحاجة لمصادر' : '+ بحاجة لمصادر'}</span>
                </button>

                <button
                  type="button"
                  disabled={savingQuickTag !== null}
                  aria-pressed={Boolean(article.isFeatured)}
                  onClick={() => handleQuickTagClick('isFeatured', !article.isFeatured)}
                  className={`px-2.5 py-1.5 rounded text-xs font-bold border inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${
                    article.isFeatured
                      ? 'bg-[#eefaf5] border-[#14866d] text-[#0e6b57] shadow-xs'
                      : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#14866d] hover:text-[#0e6b57]'
                  }`}
                  title={
                    article.isFeatured
                      ? 'انقر لإزالة وسم مقالة متميزة'
                      : 'انقر لوسم المقالة كمقالة متميزة'
                  }
                >
                  {savingQuickTag === 'isFeatured' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Star
                      className={`w-3.5 h-3.5 text-[#14866d] ${
                        article.isFeatured ? 'fill-[#14866d]' : ''
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{article.isFeatured ? '✓ مقالة متميزة' : '+ مقالة متميزة'}</span>
                </button>
              </div>
            </section>
          )}

          {/* تنبيه وسم «بحاجة لمصادر» */}
          {!focusedReading && article.needsSources && (
            <aside
              role="note"
              aria-label={isEn ? 'Needs sources notice' : 'تنبيه بحاجة لمصادر'}
              className="bg-[#fef2f2] border border-[#f2c2c2] rounded-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded bg-red-100 border border-[#f2c2c2] flex items-center justify-center shrink-0 mt-0.5">
                  <FileWarning className="w-5 h-5 text-[#b32424]" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-sm font-bold text-[#7a1616]">
                    {isEn
                      ? 'This article needs additional reliable sources'
                      : 'هذه المقالة بحاجة إلى مصادر ومراجع موثوقة'}
                  </h2>
                  <p className="text-xs leading-relaxed text-[#6b2121]">
                    {isEn ? (
                      <>
                        Information in <strong>"{displayTitle}"</strong> requires additional citations from historical, academic, or archival sources to verify encyclopedic accuracy.
                      </>
                    ) : (
                      <>
                        تحتاج المعلومات الواردة في مقالة <strong>«{article.name}»</strong> إلى مزيد من
                        الاستشهادات بمصادر تاريخية أو أكاديمية أو صحفية موثوقة للتحقق من دقتها
                        الموسوعية.
                      </>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => onTabChange('edit')}
                  className="px-3.5 py-1.5 bg-[#b32424] hover:bg-[#8f1b1b] text-white text-xs font-bold rounded inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Add Sources' : 'أضف مصادر للمقالة'}</span>
                </button>
              </div>
            </aside>
          )}

          {/* تنبيه وسم «بذرة» المرئي أعلى المقالة القصيرة لتشجيع الزوار على إثرائها */}
          {!focusedReading && stubStatus.isStub && (
            <aside
              role="note"
              aria-label={isEn ? 'Stub article notice' : 'تنبيه مقالة بذرة'}
              className="bg-[#fef9e7] border border-[#e2c98d] rounded-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded bg-amber-100 border border-[#e2c98d] flex items-center justify-center shrink-0 mt-0.5">
                  <Sprout className="w-5 h-5 text-[#9a5b00]" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-bold text-[#613900]">
                      {isEn
                        ? 'This article is a stub and needs expansion'
                        : 'هذه المقالة «بذرة» قصيرة ولم تكتمل بعد'}
                    </h2>
                    <span className="text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-xs bg-white/80 border border-[#e2c98d] text-[#7a4b00]">
                      {isEn
                        ? stubStatus.reason === 'manual'
                          ? 'Manual stub tag'
                          : `Auto · ${stubStatus.wordCount} words`
                        : stubStatus.reason === 'manual'
                          ? 'وسم بذرة يدوي'
                          : `تلقائي · ${stubStatus.wordCount} كلمة`}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-[#5c3d0e]">
                    {isEn ? (
                      <>
                        The entry <strong>"{displayTitle}"</strong> is currently brief and invites additional documented sections and references. Help preserve Feyli Kurdish heritage by contributing verified content.
                      </>
                    ) : (
                      <>
                        لا يزال محتوى مقالة <strong>«{article.name}»</strong> مختصراً ويحتاج إلى مزيد
                        من المعلومات الموثقة والأقسام التفصيلية والمراجع. يمكنك المساهمة في توثيق
                        التراث الفيلي وتطوير هذه الصفحة بإضافة مصادر أو فقرات جديدة.
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => onTabChange('edit')}
                  className="px-3.5 py-1.5 bg-[#ac6600] hover:bg-[#8a5200] text-white text-xs font-bold rounded inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Expand Article' : 'ساهم في إثراء المقالة'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange('talk')}
                  className="px-3 py-1.5 bg-white hover:bg-amber-50 text-[#7a4b00] border border-[#d6b872] text-xs font-semibold rounded inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Discuss Sources' : 'ناقش المصادر'}</span>
                </button>
              </div>
            </aside>
          )}

          {/* شريط أدوات القراءة الأكاديمية (وقت القراءة، القراءة المركزة، حجم الخط، الاستشهاد، وتبديل اللغة) */}
          {!focusedReading && (
          <div
            aria-label={isEn ? 'Reading utility bar' : 'شريط أدوات القراءة'}
            className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs px-3.5 py-2 flex flex-wrap items-center justify-between gap-2.5 text-xs"
          >
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#54595d]">
              <span className="inline-flex items-center gap-1.5 font-mono-tabular">
                <Clock className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                <span>
                  {isEn
                    ? `~${readingMetrics.minutes} min read · ${readingMetrics.words.toLocaleString('en-US')} words`
                    : `وقت القراءة: ~${readingMetrics.minutes} د · ${readingMetrics.words.toLocaleString('ar-IQ')} كلمة`}
                </span>
              </span>
              {isEn && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[#14866d] font-medium">
                  <Languages className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {useEnglishBody
                      ? 'Full English Edition'
                      : localized.hasEnglishMeta && !showArabicOriginal
                        ? 'English Overview · Archival Arabic Body'
                        : 'Original Arabic Text'}
                  </span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={focusedReading}
                onClick={() => setFocusedReading(true)}
                className="min-h-[32px] px-2.5 py-1 bg-[#eaf3ff] hover:bg-[#dcebff] dark:bg-slate-800 dark:hover:bg-slate-700 text-[#1d4ed8] dark:text-sky-300 border border-[#93b4f0] dark:border-sky-500/50 rounded-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap wiki-no-print"
                title={
                  isEn
                    ? 'Hide sidebar, table of contents, and infobox for distraction-free reading'
                    : 'إخفاء القائمة الجانبية وفهرس المحتويات وصندوق المعلومات لتوسيع مساحة القراءة'
                }
              >
                <Maximize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{isEn ? 'Focus Mode' : 'القراءة المركزة'}</span>
              </button>

              {onToggleBookmark && (
                <button
                  type="button"
                  aria-pressed={isBookmarked}
                  onClick={onToggleBookmark}
                  className={`min-h-[32px] px-2.5 py-1 border rounded-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap wiki-no-print ${
                    isBookmarked
                      ? 'bg-[#eaf3ff] border-[#3366cc] text-[#1d4ed8] dark:bg-slate-800 dark:border-sky-500/60 dark:text-sky-300'
                      : 'bg-white hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border-[#c8ccd1]'
                  }`}
                  title={
                    isBookmarked
                      ? isEn
                        ? 'Saved in your reading list (click to remove)'
                        : 'محفوظة في قائمة القراءة لاحقاً (انقر للإزالة)'
                      : isEn
                        ? 'Save article to your reading list'
                        : 'حفظ المقالة للقراءة لاحقاً'
                  }
                >
                  {isBookmarked ? (
                    <BookmarkCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  ) : (
                    <Bookmark className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
                  )}
                  <span>
                    {isBookmarked
                      ? isEn
                        ? 'Saved'
                        : 'تم الحفظ'
                      : isEn
                        ? 'Save'
                        : 'حفظ'}
                  </span>
                </button>
              )}

              {isEn && localized.hasEnglishBody && (
                <button
                  type="button"
                  onClick={() => setShowArabicOriginal((prev) => !prev)}
                  className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Languages className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                  <span>
                    {showArabicOriginal ? 'Read English Edition' : 'Show Arabic Original'}
                  </span>
                </button>
              )}

              <div
                className="inline-flex items-center border border-[#c8ccd1] rounded-xs bg-white overflow-hidden"
                role="group"
                aria-label={isEn ? 'Reading text size' : 'حجم خط القراءة'}
              >
                <span className="px-2 py-1 text-[#54595d] border-e border-[#eaecf0] inline-flex items-center">
                  <Type className="w-3 h-3" aria-hidden="true" />
                </span>
                {(
                  [
                    { id: 'sm', label: 'A-' },
                    { id: 'md', label: 'A' },
                    { id: 'lg', label: 'A+' }
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={readerFontSize === opt.id}
                    onClick={() => setReaderFontSize(opt.id)}
                    className={`px-2 py-1 text-[11px] font-bold cursor-pointer transition ${
                      readerFontSize === opt.id
                        ? 'bg-[#3366cc] text-white'
                        : 'text-[#202122] hover:bg-[#f8f9fa]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCopyCitation}
                className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={
                  isEn
                    ? 'Copy formatted academic citation to clipboard'
                    : 'نسخ صيغة الاستشهاد الأكاديمي لهذه المقالة'
                }
              >
                {copiedCitation ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                    <span className="text-[#14866d]">
                      {isEn ? 'Citation copied' : 'تم نسخ الاستشهاد'}
                    </span>
                  </>
                ) : (
                  <>
                    <Quote className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                    <span>{isEn ? 'Cite Article' : 'استشهاد بالمقالة'}</span>
                  </>
                )}
              </button>

              {/* Share Menu */}
              <div className="relative wiki-no-print">
                <button
                  type="button"
                  onClick={() => setIsShareMenuOpen((prev) => !prev)}
                  aria-expanded={isShareMenuOpen}
                  className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  title={isEn ? 'Share this article' : 'مشاركة هذه المقالة'}
                >
                  <Share2 className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                  <span>{isEn ? 'Share' : 'مشاركة'}</span>
                </button>
                {isShareMenuOpen && (
                  <div className="absolute end-0 mt-1.5 w-48 rounded border border-[#a2a9b1] bg-white dark:bg-slate-900 shadow-lg z-40 py-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        handleCopyPermalink();
                        setIsShareMenuOpen(false);
                      }}
                      className="w-full px-3 py-1.5 text-start hover:bg-[#eaf3ff] dark:hover:bg-slate-800 text-[#202122] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
                    >
                      <Link2 className="w-3.5 h-3.5 text-[#3366cc]" />
                      <span>{isEn ? 'Copy Link' : 'نسخ رابط المقال'}</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`${displayTitle} — ${articlePermalink}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsShareMenuOpen(false)}
                      className="w-full px-3 py-1.5 text-start hover:bg-[#eaf3ff] dark:hover:bg-slate-800 text-[#202122] dark:text-slate-100 flex items-center gap-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#14866d]" />
                      <span>{isEn ? 'Share on WhatsApp' : 'مشاركة عبر واتساب'}</span>
                    </a>
                    <a
                      href={`https://t.me/share/url?url=${encodeURIComponent(articlePermalink)}&text=${encodeURIComponent(displayTitle)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsShareMenuOpen(false)}
                      className="w-full px-3 py-1.5 text-start hover:bg-[#eaf3ff] dark:hover:bg-slate-800 text-[#202122] dark:text-slate-100 flex items-center gap-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#3366cc]" />
                      <span>{isEn ? 'Share on Telegram' : 'مشاركة عبر تيليغرام'}</span>
                    </a>
                    <a
                      href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(displayTitle)}&url=${encodeURIComponent(articlePermalink)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsShareMenuOpen(false)}
                      className="w-full px-3 py-1.5 text-start hover:bg-[#eaf3ff] dark:hover:bg-slate-800 text-[#202122] dark:text-slate-100 flex items-center gap-2"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#54595d]" />
                      <span>{isEn ? 'Share on X' : 'مشاركة عبر منصة X'}</span>
                    </a>
                  </div>
                )}
              </div>

              {/* Print / PDF */}
              <button
                type="button"
                onClick={handlePrintArticle}
                aria-label={isEn ? 'Print or save as PDF' : 'طباعة المقالة أو حفظها بصيغة PDF'}
                className="wiki-no-print px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={isEn ? 'Print or save as PDF' : 'طباعة المقالة أو حفظها بصيغة PDF'}
              >
                <Printer className="w-3.5 h-3.5 text-[#54595d]" aria-hidden="true" />
                <span className="hidden sm:inline">{isEn ? 'Print' : 'طباعة'}</span>
              </button>

              {/* Report Editorial Error */}
              <button
                type="button"
                onClick={() => {
                  setIsShareMenuOpen(false);
                  setReportSentSuccess(false);
                  setIsReportModalOpen(true);
                }}
                aria-label={isEn ? 'Report editorial error' : 'الإبلاغ عن خطأ توثيقي'}
                className="wiki-no-print px-2.5 py-1 bg-white hover:bg-amber-50 text-[#54595d] hover:text-[#8a5300] border border-[#c8ccd1] rounded-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                title={
                  isEn
                    ? 'Report a factual or citation error to the editorial board'
                    : 'الإبلاغ عن خطأ توثيقي أو معلومة بحاجة لمراجعة'
                }
              >
                <Flag className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
                <span className="hidden sm:inline">{isEn ? 'Report' : 'إبلاغ'}</span>
              </button>
            </div>
          </div>
          )}

          {/* Report Error Modal */}
          {isReportModalOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 wiki-no-print"
              role="dialog"
              aria-modal="true"
              onClick={() => setIsReportModalOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded border border-[#a2a9b1] dark:border-slate-700 bg-white dark:bg-slate-900 p-5 shadow-xl space-y-4"
              >
                <div className="flex items-start justify-between gap-3 border-b border-[#eaecf0] dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-[16px] font-bold text-[#202122] dark:text-slate-100">
                      {isEn ? 'Report a Documentation Error' : 'الإبلاغ عن خطأ توثيقي أو معلومة'}
                    </h3>
                    <p className="text-xs text-[#54595d] dark:text-slate-400 mt-0.5 line-clamp-1">
                      {displayTitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsReportModalOpen(false)}
                    className="p-1 text-[#54595d] hover:text-[#202122] cursor-pointer"
                    aria-label={isEn ? 'Close' : 'إغلاق'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {reportSentSuccess ? (
                  <div className="rounded border border-emerald-200 bg-emerald-50 dark:bg-emerald-950/40 p-4 text-center space-y-2">
                    <CheckCircle2 className="w-6 h-6 text-[#14866d] mx-auto" />
                    <p className="text-sm font-bold text-[#0e4e40] dark:text-emerald-200">
                      {isEn
                        ? 'Your editorial report has been logged for review.'
                        : 'تم تسجيل بلاغك التوثيقي وإرساله إلى صفحة النقاش والمراجعة.'}
                    </p>
                  </div>
                ) : !isSignedIn ? (
                  <div className="space-y-3 text-sm text-[#3b3e42] dark:text-slate-300">
                    <p>
                      {isEn
                        ? 'Please sign in with Google to submit a verified correction report to our editorial review queue.'
                        : 'يرجى تسجيل الدخول بحساب Google لإرسال بلاغ تصويب موثّق إلى هيئة التحرير.'}
                    </p>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setIsReportModalOpen(false)}
                        className="px-3 py-1.5 rounded border border-[#c8ccd1] text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'إلغاء'}
                      </button>
                      {onSignIn && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsReportModalOpen(false);
                            onSignIn();
                          }}
                          className="px-4 py-1.5 rounded bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-semibold cursor-pointer"
                        >
                          {isEn ? 'Sign in with Google' : 'تسجيل الدخول بـ Google'}
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmitErrorReport} className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-[#202122] dark:text-slate-200 mb-1">
                        {isEn ? 'Issue Type' : 'نوع الملاحظة'}
                      </label>
                      <select
                        value={reportCategory}
                        onChange={(e) => setReportCategory(e.target.value)}
                        className="w-full rounded border border-[#a2a9b1] bg-white px-2.5 py-2 text-xs"
                      >
                        <option value="factual">
                          {isEn ? 'Factual / Historical Correction' : 'تصويب معلومة تاريخية أو واقعية'}
                        </option>
                        <option value="source">
                          {isEn ? 'Missing or Broken Reference' : 'نقص أو خطأ في المراجع والمصادر'}
                        </option>
                        <option value="translation">
                          {isEn ? 'Translation / Spelling Issue' : 'ملاحظة لغوية أو ترجمة'}
                        </option>
                        <option value="other">
                          {isEn ? 'Other Editorial Note' : 'ملاحظة تحريرية أخرى'}
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block font-semibold text-[#202122] dark:text-slate-200 mb-1">
                        {isEn ? 'Your Name (Optional)' : 'الاسم (اختياري)'}
                      </label>
                      <input
                        type="text"
                        value={reportReporterName}
                        onChange={(e) => setReportReporterName(e.target.value)}
                        placeholder={userDisplayName || (isEn ? 'Your name' : 'اسمك أو صفتك')}
                        className="w-full rounded border border-[#a2a9b1] bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-[#202122] dark:text-slate-200 mb-1">
                        {isEn ? 'Details & Suggested Source *' : 'تفاصيل الخطأ والمصدر المقترح *'}
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={reportDetails}
                        onChange={(e) => setReportDetails(e.target.value)}
                        placeholder={
                          isEn
                            ? 'Describe the passage that needs correction and cite a reference if available...'
                            : 'اذكر الفقرة أو المعلومة التي تحتاج لتصويب وأرفق المصدر المرجعي إن وجد...'
                        }
                        className="w-full rounded border border-[#a2a9b1] bg-white px-2.5 py-2 text-xs leading-relaxed"
                      />
                    </div>

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setIsReportModalOpen(false)}
                        className="px-3 py-1.5 rounded border border-[#c8ccd1] text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Cancel' : 'إلغاء'}
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-1.5 rounded bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-semibold cursor-pointer"
                      >
                        {isEn ? 'Submit Report' : 'إرسال البلاغ'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col xl:flex-row gap-6 items-start">
            {/* فهرس المحتويات العائم (Sticky TOC) مع تتبع القسم الحالي وأيقونة التصغير/التكبير */}
            {!focusedReading && toc.shouldShowInlineToc && (
              <aside
                aria-label={isEn ? 'Floating table of contents' : 'فهرس المحتويات العائم'}
                className="w-full xl:w-[238px] xl:sticky xl:top-20 z-10 shrink-0"
              >
                <nav
                  aria-label={isEn ? 'Table of Contents' : 'فهرس المحتويات'}
                  className="bg-[#f8f9fa] border border-[#a2a9b1] rounded-xs text-[13px] overflow-hidden"
                >
                  <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white border-b border-[#eaecf0]">
                    <div className="flex items-center gap-2 min-w-0">
                      <List className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
                      <span className="font-bold text-[#202122] whitespace-nowrap">
                        {isEn ? 'Contents' : 'فهرس المحتويات'}
                      </span>
                      <span className="text-[11px] text-[#54595d] font-mono-tabular whitespace-nowrap shrink-0">
                        ({toc.items.length + 1})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsTocCollapsed((prev) => !prev)}
                      aria-expanded={!isTocCollapsed}
                      aria-label={
                        isEn
                          ? isTocCollapsed
                            ? 'Expand table of contents'
                            : 'Minimize table of contents'
                          : isTocCollapsed
                            ? 'تكبير فهرس المحتويات'
                            : 'تصغير فهرس المحتويات'
                      }
                      title={
                        isEn
                          ? isTocCollapsed
                            ? 'Expand table of contents'
                            : 'Minimize table of contents'
                          : isTocCollapsed
                            ? 'تكبير فهرس المحتويات'
                            : 'تصغير فهرس المحتويات'
                      }
                      className="p-1.5 rounded-xs border border-[#c8ccd1] bg-[#f8f9fa] hover:bg-[#eaf3ff] hover:border-[#3366cc] text-[#202122] hover:text-[#3366cc] transition inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {isTocCollapsed ? (
                        <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span className="text-[11px] font-semibold">
                        {isEn
                          ? isTocCollapsed
                            ? 'Expand'
                            : 'Hide'
                          : isTocCollapsed
                            ? 'تكبير'
                            : 'تصغير'}
                      </span>
                    </button>
                  </div>

                  {/* مؤشر تقدم القراءة بين أقسام المقالة */}
                  <div
                    className="h-0.5 w-full bg-[#eaecf0] overflow-hidden"
                    aria-hidden="true"
                  >
                    <div
                      className={`h-full w-full ${
                        isRtl ? 'origin-right' : 'origin-left'
                      } bg-[#3366cc] transition-transform duration-200`}
                      style={{ transform: `scaleX(${activeTocEntryMeta.progressRatio})` }}
                    />
                  </div>

                  {/* عرض القسم المتتبع حالياً عند تصغير الفهرس */}
                  {isTocCollapsed ? (
                    <button
                      type="button"
                      onClick={() => setIsTocCollapsed(false)}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs text-[#54595d] hover:bg-white transition cursor-pointer ${
                        isRtl ? 'text-right' : 'text-left'
                      }`}
                      title={isEn ? 'Click to expand table of contents' : 'انقر لتكبير فهرس المحتويات'}
                    >
                      <span className="truncate">
                        <span className="font-semibold text-[#202122]">
                          {isEn ? 'Section: ' : 'القسم الحالي: '}
                        </span>
                        <span className="text-[#3366cc] font-medium">
                          {activeTocEntryMeta.activeTitle}
                        </span>
                      </span>
                      <span className="font-mono-tabular text-[11px] text-[#54595d] shrink-0">
                        {activeTocEntryMeta.activeIndex + 1}/{activeTocEntryMeta.total}
                      </span>
                    </button>
                  ) : (
                    <ol className="px-2.5 py-2.5 space-y-1 max-h-[calc(100vh-12rem)] overflow-y-auto">
                      <li>
                        <a
                          href="#sec-intro"
                          aria-current={activeTocId === 'sec-intro' ? 'location' : undefined}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              handleJumpToSection('sec-intro');
                            }
                          }}
                          className={`flex items-baseline gap-2 px-2 py-1 rounded-xs transition-colors ${
                            activeTocId === 'sec-intro'
                              ? 'bg-[#eaf3ff] text-[#202122] font-bold'
                              : 'text-[#3366cc] hover:bg-white hover:text-[#2a4b8d]'
                          }`}
                        >
                          <span className="font-mono-tabular text-[11px] text-[#54595d] shrink-0">
                            0
                          </span>
                          <span className="leading-snug truncate">
                            {isEn ? 'Introduction' : 'المقدمة'}
                          </span>
                        </a>
                      </li>

                      {toc.items.map((item) => {
                        const isActive = activeTocId === item.id;
                        return (
                          <li key={item.id} className="space-y-0.5">
                            <a
                              href={`#${item.id}`}
                              aria-current={isActive ? 'location' : undefined}
                              onClick={(e) => {
                                if (shouldHandleClientNavigation(e)) {
                                  e.preventDefault();
                                  handleJumpToSection(item.id);
                                }
                              }}
                              className={`flex items-baseline gap-2 px-2 py-1 rounded-xs transition-colors ${
                                isActive
                                  ? 'bg-[#eaf3ff] text-[#202122] font-bold'
                                  : 'text-[#3366cc] hover:bg-white hover:text-[#2a4b8d]'
                              }`}
                            >
                              <span
                                className={`font-mono-tabular text-[11px] shrink-0 ${
                                  isActive ? 'text-[#3366cc] font-bold' : 'text-[#54595d]'
                                }`}
                              >
                                {item.number}
                              </span>
                              <span className="leading-snug">{item.title}</span>
                            </a>

                            {item.children.length > 0 && (
                              <ol className={`${isRtl ? 'pr-4' : 'pl-4'} space-y-0.5`}>
                                {item.children.map((sub) => {
                                  const isSubActive = activeTocId === sub.id;
                                  return (
                                    <li
                                      key={sub.id}
                                      className={
                                        sub.level === 4 ? (isRtl ? 'pr-3' : 'pl-3') : ''
                                      }
                                    >
                                      <a
                                        href={`#${sub.id}`}
                                        aria-current={isSubActive ? 'location' : undefined}
                                        onClick={(e) => {
                                          if (shouldHandleClientNavigation(e)) {
                                            e.preventDefault();
                                            handleJumpToSection(sub.id);
                                          }
                                        }}
                                        className={`flex items-baseline gap-2 px-2 py-0.5 text-[12px] rounded-xs transition-colors ${
                                          isSubActive
                                            ? 'bg-[#eaf3ff] text-[#202122] font-bold'
                                            : 'text-[#3366cc] hover:bg-white hover:text-[#2a4b8d]'
                                        }`}
                                      >
                                        <span
                                          className={`font-mono-tabular text-[11px] shrink-0 ${
                                            isSubActive
                                              ? 'text-[#3366cc] font-bold'
                                              : 'text-[#54595d]'
                                          }`}
                                        >
                                          {sub.number}
                                        </span>
                                        <span className="leading-snug">{sub.title}</span>
                                      </a>
                                    </li>
                                  );
                                })}
                              </ol>
                            )}
                          </li>
                        );
                      })}

                      <li className="pt-1 border-t border-[#eaecf0]">
                        <a
                          href={`#${toc.referencesItem.id}`}
                          aria-current={
                            activeTocId === toc.referencesItem.id ? 'location' : undefined
                          }
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              handleJumpToSection(toc.referencesItem.id);
                            }
                          }}
                          className={`flex items-baseline gap-2 px-2 py-1 rounded-xs transition-colors ${
                            activeTocId === toc.referencesItem.id
                              ? 'bg-[#eaf3ff] text-[#202122] font-bold'
                              : 'text-[#3366cc] hover:bg-white hover:text-[#2a4b8d]'
                          }`}
                        >
                          <span
                            className={`font-mono-tabular text-[11px] shrink-0 ${
                              activeTocId === toc.referencesItem.id
                                ? 'text-[#3366cc] font-bold'
                                : 'text-[#54595d]'
                            }`}
                          >
                            {toc.referencesItem.number}
                          </span>
                          <span className="leading-snug">
                            {isEn ? 'References & Sources' : toc.referencesItem.title}
                          </span>
                        </a>
                      </li>
                    </ol>
                  )}
                </nav>
              </aside>
            )}

            <div
              className={`flex-1 min-w-0 flex flex-col gap-6 items-start ${
                focusedReading ? 'w-full' : 'lg:flex-row-reverse lg:gap-7'
              }`}
            >
          {/* صندوق المعلومات الجانبي (Wikipedia Infobox — يتكيف ديناميكياً حسب نوع المقال) */}
          {!focusedReading && (
          <aside
            aria-label={isEn ? 'Article infobox' : 'صندوق المعلومات'}
            className="w-full lg:w-[295px] shrink-0 infobox rounded-xs overflow-hidden"
          >
            <div className="bg-[#dce6f2] text-[#202122] font-bold text-center py-1.5 px-3 text-xs border-b border-[#a2a9b1] flex items-center justify-center gap-1.5">
              {articleType === 'person' ? (
                <>
                  <User className="w-3.5 h-3.5 text-[#2a4b8d]" aria-hidden="true" />
                  <span>{isEn ? 'Biographical Infobox' : 'بطاقة بيانات الشخصية'}</span>
                </>
              ) : articleType === 'place' ? (
                <>
                  <MapPin className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                  <span>{isEn ? 'Geographic Infobox' : 'بطاقة البيانات الجغرافية'}</span>
                </>
              ) : (
                <span>{isEn ? 'Encyclopedic Infobox' : 'بطاقة البيانات الموسوعية'}</span>
              )}
            </div>

            <div className="p-3.5 bg-white flex flex-col items-center border-b border-[#eaecf0]">
              <PortraitMedallion
                articleId={article.id}
                initials={article.initials}
                name={displayTitle}
                tone={article.accentTone}
                imageUrl={article.imageUrl}
                size="lg"
              />
              <span className="text-[11px] leading-snug text-[#54595d] mt-2 text-center">
                {isEn ? displaySubtitle : article.imageCaption || article.subtitle}
              </span>
            </div>

            <table className="w-full border-collapse">
              <tbody>
                <tr>
                  <th>{isEn ? 'Portal' : 'البوابة'}</th>
                  <td>
                    <a
                      href={portalHref}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onSelectPortal(article.portal);
                        }
                      }}
                      className="text-[#3366cc] hover:underline"
                    >
                      {translatePortalLabel(article.portal, lang)}
                    </a>
                  </td>
                </tr>

                {articleType === 'person' && (
                  <>
                    <tr>
                      <th>{isEn ? 'Type' : 'نوع المقال'}</th>
                      <td>{isEn ? 'Personality & Biography' : 'شخصية وعلم'}</td>
                    </tr>
                    {displaySubtitle && (
                      <tr>
                        <th>{isEn ? 'Title / Role' : 'الصفة / اللقب'}</th>
                        <td>{displaySubtitle}</td>
                      </tr>
                    )}
                    {article.birthDate?.trim() && (
                      <tr>
                        <th>{isEn ? 'Born' : 'الميلاد'}</th>
                        <td className="font-mono-tabular">{article.birthDate}</td>
                      </tr>
                    )}
                    {article.deathDate?.trim() && (
                      <tr>
                        <th>{isEn ? 'Died' : 'الوفاة'}</th>
                        <td className="font-mono-tabular">{article.deathDate}</td>
                      </tr>
                    )}
                    {personLifespanFallback && personLifespanFallback !== 'غير محدد' && (
                      <tr>
                        <th>{isEn ? 'Lifespan' : 'الميلاد والوفاة'}</th>
                        <td className="font-mono-tabular">{personLifespanFallback}</td>
                      </tr>
                    )}
                    {(isEn ? localized.birthplace : article.birthplace)?.trim() &&
                      article.birthplace !== 'غير محدد' && (
                        <tr>
                          <th>{isEn ? 'Birthplace' : 'مكان الميلاد والنشأة'}</th>
                          <td>
                            <CitationText
                              text={isEn ? localized.birthplace : article.birthplace}
                              compact
                              existingTitles={existingTitles}
                              autoLinkIndex={autoLinkIndex}
                              currentArticleTitle={article.name}
                              onWikiLinkClick={onWikiLinkClick}
                              resolveWikiLinkHref={resolveWikiLinkHref}
                              resolveWikiLinkPreview={resolveWikiLinkPreview}
                            />
                          </td>
                        </tr>
                      )}
                    {article.clanAffiliation?.trim() && (
                      <tr>
                        <th>{isEn ? 'Tribal Affiliation' : 'الانتماء العشائري'}</th>
                        <td>
                          <CitationText
                            text={article.clanAffiliation}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    )}
                    <tr>
                      <th>{isEn ? 'Field' : 'المجال / التخصص'}</th>
                      <td>
                        <CitationText
                          text={displayField}
                          compact
                          existingTitles={existingTitles}
                          autoLinkIndex={autoLinkIndex}
                          currentArticleTitle={article.name}
                          onWikiLinkClick={onWikiLinkClick}
                          resolveWikiLinkHref={resolveWikiLinkHref}
                          resolveWikiLinkPreview={resolveWikiLinkPreview}
                        />
                      </td>
                    </tr>
                    {article.activeYears?.trim() && (
                      <tr>
                        <th>{isEn ? 'Active Years' : 'سنوات النشاط'}</th>
                        <td className="font-mono-tabular">{article.activeYears}</td>
                      </tr>
                    )}
                    {article.notableWorks?.trim() && (
                      <tr>
                        <th>{isEn ? 'Notable Works' : 'أبرز الأعمال والمناصب'}</th>
                        <td>
                          <CitationText
                            text={article.notableWorks}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    )}
                    {extraPersonRows.map((row, idx) => (
                      <tr key={`extra-person-${idx}`}>
                        <th>{translateInfoboxLabel(row.label, lang)}</th>
                        <td>
                          <CitationText
                            text={row.value}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    ))}
                  </>
                )}

                {articleType === 'place' && (
                  <>
                    <tr>
                      <th>{isEn ? 'Type' : 'نوع المقال'}</th>
                      <td>{isEn ? 'Historic Place / Region' : 'منطقة جغرافية'}</td>
                    </tr>
                    {displaySubtitle && (
                      <tr>
                        <th>{isEn ? 'Classification' : 'الصفة الجغرافية'}</th>
                        <td>{displaySubtitle}</td>
                      </tr>
                    )}
                    {(article.geographicLocation?.trim() || article.birthplace?.trim()) && (
                      <tr>
                        <th>{isEn ? 'Location' : 'الموقع الجغرافي'}</th>
                        <td>
                          <CitationText
                            text={
                              isEn && localized.birthplace
                                ? localized.birthplace
                                : article.geographicLocation?.trim() || article.birthplace
                            }
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    )}
                    {article.administrativeRegion?.trim() && (
                      <tr>
                        <th>{isEn ? 'Region / Province' : 'المحافظة / الإقليم'}</th>
                        <td>
                          <CitationText
                            text={article.administrativeRegion}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    )}
                    {placeGeoProfile?.historicalAdminDivision && (
                      <tr>
                        <th>{isEn ? 'Historical Division' : 'التقسيم الإداري التاريخي'}</th>
                        <td>
                          {translateAdminDivision(placeGeoProfile.historicalAdminDivision, lang)}
                        </td>
                      </tr>
                    )}
                    {placeGeoProfile?.historicalEra && (
                      <tr>
                        <th>{isEn ? 'Historical Era' : 'الحقبة الزمنية'}</th>
                        <td>{translateHistoricalEra(placeGeoProfile.historicalEra, lang)}</td>
                      </tr>
                    )}
                    {(article.coordinates?.trim() || placeGeoProfile?.coordinatesText) && (
                      <tr>
                        <th>{isEn ? 'Coordinates' : 'الإحداثيات الجغرافية'}</th>
                        <td>
                          <span dir="ltr" className="font-mono-tabular inline-block">
                            {article.coordinates?.trim() || placeGeoProfile?.coordinatesText}
                          </span>
                        </td>
                      </tr>
                    )}
                    {article.populationEstimate?.trim() && (
                      <tr>
                        <th>{isEn ? 'Population Est.' : 'التقدير السكاني'}</th>
                        <td>{article.populationEstimate}</td>
                      </tr>
                    )}
                    <tr>
                      <th>{isEn ? 'Category' : 'التصنيف الجغرافي'}</th>
                      <td>{displayField}</td>
                    </tr>
                    {article.activeYears?.trim() && (
                      <tr>
                        <th>{isEn ? 'Historical Span' : 'الامتداد التاريخي'}</th>
                        <td className="font-mono-tabular">{article.activeYears}</td>
                      </tr>
                    )}
                    {article.notableWorks?.trim() && (
                      <tr>
                        <th>{isEn ? 'Key Landmarks' : 'أبرز المعالم'}</th>
                        <td>
                          <CitationText
                            text={article.notableWorks}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    )}
                    {article.relatedClans?.trim() && (
                      <tr>
                        <th>{isEn ? 'Associated Clans' : 'العشائر والأعلام المرتبطة'}</th>
                        <td>
                          <CitationText
                            text={article.relatedClans}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    )}
                    {extraPlaceRows.map((row, idx) => (
                      <tr key={`extra-place-${idx}`}>
                        <th>{translateInfoboxLabel(row.label, lang)}</th>
                        <td>
                          <CitationText
                            text={row.value}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    ))}
                  </>
                )}

                {articleType === 'general' &&
                  (article.infoboxRows && article.infoboxRows.length > 0 ? (
                    article.infoboxRows.map((row, idx) => (
                      <tr key={idx}>
                        <th>{translateInfoboxLabel(row.label, lang)}</th>
                        <td>
                          <CitationText
                            text={row.value}
                            compact
                            existingTitles={existingTitles}
                            autoLinkIndex={autoLinkIndex}
                            currentArticleTitle={article.name}
                            onWikiLinkClick={onWikiLinkClick}
                            resolveWikiLinkHref={resolveWikiLinkHref}
                            resolveWikiLinkPreview={resolveWikiLinkPreview}
                          />
                        </td>
                      </tr>
                    ))
                  ) : (
                    <>
                      <tr>
                        <th>{isEn ? 'Overview' : 'الوصف / الصفة'}</th>
                        <td>{displaySubtitle}</td>
                      </tr>
                      {article.historicalEra?.trim() && (
                        <tr>
                          <th>{isEn ? 'Historical Era' : 'الحقبة التاريخية'}</th>
                          <td>{translateHistoricalEra(article.historicalEra, lang)}</td>
                        </tr>
                      )}
                      {article.historicalAdminDivision?.trim() && (
                        <tr>
                          <th>{isEn ? 'Historical Division' : 'التقسيم الإداري التاريخي'}</th>
                          <td>
                            {translateAdminDivision(article.historicalAdminDivision, lang)}
                          </td>
                        </tr>
                      )}
                      <tr>
                        <th>{isEn ? 'Field' : 'المجال'}</th>
                        <td>{displayField}</td>
                      </tr>
                      {article.activeYears?.trim() && (
                        <tr>
                          <th>{isEn ? 'Timeframe' : 'سنوات الامتداد'}</th>
                          <td className="font-mono-tabular">{article.activeYears}</td>
                        </tr>
                      )}
                      {article.notableWorks?.trim() && (
                        <tr>
                          <th>{isEn ? 'Key Highlights' : 'أبرز المعالم / الأعمال'}</th>
                          <td>{article.notableWorks}</td>
                        </tr>
                      )}
                    </>
                  ))}
              </tbody>
            </table>

            {placeGeoProfile && (
              <div className="p-2 border-t border-[#c8ccd1] bg-white">
                <SitePlacesMap
                  compact
                  places={[placeGeoProfile]}
                  selectedArticleId={article.id}
                  highlightedDivision={placeGeoProfile.historicalAdminDivision}
                  title={isEn ? 'Location on Encyclopedia Atlas' : 'موقع المكان على خريطة الموسوعة'}
                  subtitle={`${translateHistoricalEra(placeGeoProfile.historicalEra, lang)} · ${translateAdminDivision(placeGeoProfile.historicalAdminDivision, lang)}`}
                  onOpenFullAtlas={onOpenPlaceOnMap}
                />
              </div>
            )}
          </aside>
          )}

          {/* النص الموسوعي الرئيسي بتدرج خطوط وتباعد Vector 2022 */}
          <article
            className={`main-article-body flex-1 min-w-0 text-[#202122] space-y-6 ${readerFontClass} ${
              focusedReading ? 'w-full max-w-[74ch] mx-auto leading-[1.95]' : 'max-w-[80ch]'
            }`}
          >
            <section
              id="sec-intro"
              dir={isEn && showArabicOriginal ? 'rtl' : undefined}
              className="scroll-mt-20"
            >
              <CitationText
                text={displaySummary}
                onCitationClick={handleCitationClick}
                existingTitles={existingTitles}
                autoLinkIndex={autoLinkIndex}
                currentArticleTitle={article.name}
                onWikiLinkClick={onWikiLinkClick}
                resolveWikiLinkHref={resolveWikiLinkHref}
                resolveWikiLinkPreview={resolveWikiLinkPreview}
              />
            </section>

            {sectionsAreArabicInEnMode && displaySections.length > 0 && (
              <div className="px-3.5 py-2.5 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs text-xs text-[#54595d] flex items-start gap-2">
                <Languages className="w-4 h-4 text-[#3366cc] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {showArabicOriginal
                    ? 'Viewing the original Arabic archival text of this entry. Use the toolbar above to return to the English edition.'
                    : 'An English summary and infobox are provided above; the detailed archival sections below are preserved in their original Arabic text pending full bilingual translation.'}
                </span>
              </div>
            )}

            {displaySections.map((section, idx) => {
              const sectionAnchorId = toc.sectionAnchorByIndex[idx] ?? section.id;
              return (
                <section
                  key={`${sectionAnchorId}-${idx}`}
                  id={sectionAnchorId}
                  dir={sectionsAreArabicInEnMode ? 'rtl' : undefined}
                  className="scroll-mt-24 pt-1 space-y-3"
                >
                  <div className="group flex items-baseline justify-between gap-2 border-b border-[#a2a9b1]/60 pb-1">
                    <h2 className="wiki-title text-[22px] sm:text-[25px] leading-[1.35] font-bold text-[#202122] flex items-baseline gap-2">
                      <span>{section.title}</span>
                      <a
                        href={`#${sectionAnchorId}`}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            handleJumpToSection(sectionAnchorId, true);
                          }
                        }}
                        aria-label={
                          isEn
                            ? `Copy direct link to section ${section.title}`
                            : `نسخ الرابط المباشر لقسم ${section.title}`
                        }
                        title={
                          isEn ? 'Copy direct link to this section' : 'نسخ الرابط المباشر لهذا القسم'
                        }
                        className="text-sm font-mono-tabular font-normal text-[#a2a9b1] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[#3366cc] transition-opacity select-none"
                      >
                        #
                      </a>
                    </h2>
                    {copiedAnchorId === sectionAnchorId && (
                      <span className="text-[11px] text-[#14866d] font-medium shrink-0">
                        {isEn ? 'Section link copied' : 'تم نسخ رابط القسم'}
                      </span>
                    )}
                  </div>
                  <CitationText
                    text={section.content}
                    onCitationClick={handleCitationClick}
                    existingTitles={existingTitles}
                    autoLinkIndex={autoLinkIndex}
                    currentArticleTitle={article.name}
                    onWikiLinkClick={onWikiLinkClick}
                    resolveWikiLinkHref={resolveWikiLinkHref}
                    resolveWikiLinkPreview={resolveWikiLinkPreview}
                    sectionAnchorId={sectionAnchorId}
                    onSubheadingAnchorClick={(subId) => handleJumpToSection(subId, true)}
                  />
                </section>
              );
            })}

            {/* قسم المراجع والمصادر بأسلوب ويكيبيديا الاحترافي (.reflist) */}
            <section id="sec-references" className="scroll-mt-24 pt-2 space-y-3.5">
              <div className="flex items-baseline justify-between border-b border-[#a2a9b1]/60 pb-1">
                <h2 className="wiki-title text-[22px] sm:text-[25px] leading-[1.35] font-bold text-[#202122]">
                  {isEn ? 'References & Sources' : 'المراجع والمصادر'}
                </h2>
                {article.references.length > 0 && (
                  <span className="text-[11px] font-mono-tabular text-[#54595d]">
                    {article.references.length}{' '}
                    {isEn
                      ? article.references.length === 1
                        ? 'verified source'
                        : 'verified sources'
                      : article.references.length === 1
                        ? 'مصدر موثق'
                        : 'مصادر موثقة'}
                  </span>
                )}
              </div>

              {article.references.length === 0 ? (
                <p className="text-xs text-[#54595d] py-2">
                  {isEn
                    ? 'No references have been recorded for this article yet.'
                    : 'لا توجد مراجع مسجلة لهذه المقالة بعد.'}
                </p>
              ) : (
                <ol
                  className={`text-[13px] leading-[1.7] text-[#202122] space-y-2.5 ${
                    article.references.length >= 4 ? 'md:columns-2 md:gap-8' : ''
                  }`}
                >
                  {article.references.map((refItem) => (
                    <li
                      key={refItem.id}
                      id={`ref-${refItem.id}`}
                      className={`break-inside-avoid scroll-mt-24 flex items-start gap-2 px-2.5 py-1.5 rounded-xs transition-colors ${
                        highlightedRef === refItem.id
                          ? `bg-[#eaf3ff] ${isRtl ? 'border-r-2' : 'border-l-2'} border-[#3366cc]`
                          : 'hover:bg-[#f8f9fa]'
                      }`}
                    >
                      <span className="font-mono-tabular text-[11px] font-semibold text-[#3366cc] shrink-0 mt-0.5 select-none">
                        [{refItem.id}]
                      </span>
                      <span className="flex-1 text-[#202122]">{renderReferenceText(refItem.text)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            {/* شريط التصنيفات الرئيسية والفرعية أسفل المقالة (Wikipedia catlinks — روابط قابلة للفهرسة) */}
            <div className="mt-8 px-3.5 py-2.5 bg-[#f8f9fa] border border-[#a2a9b1] rounded-xs text-xs space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-[#202122]">
                  {isEn ? 'Categories:' : 'التصنيفات الرئيسية:'}
                </span>
                {article.categories.map((cat, idx) => (
                  <React.Fragment key={cat}>
                    <a
                      href={getCategoryPath(cat)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onSelectCategory(cat);
                        }
                      }}
                      className="text-[#3366cc] hover:underline"
                    >
                      {translateCategory(cat, lang)}
                    </a>
                    {idx < article.categories.length - 1 && (
                      <span className="text-[#a2a9b1]" aria-hidden="true">
                        |
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              {effectiveSubcategories.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 border-t border-[#eaecf0] pt-2">
                  <span className="font-bold text-[#14866d]">
                    {isEn ? 'Subcategories:' : 'التصنيفات الفرعية:'}
                  </span>
                  {effectiveSubcategories.map((sub, idx) => (
                    <React.Fragment key={sub}>
                      <a
                        href={getSubcategoryPath(sub)}
                        onClick={(e) => {
                          if (onSelectSubcategory && shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onSelectSubcategory(sub);
                          }
                        }}
                        className="text-[#14866d] hover:underline"
                      >
                        {translateSubcategory(sub, lang)}
                      </a>
                      {idx < effectiveSubcategories.length - 1 && (
                        <span className="text-[#a2a9b1]" aria-hidden="true">
                          |
                        </span>
                      )}
                    </React.Fragment>
                  ))}
                </div>
              )}

              {articleRedLinks.length > 0 && onWikiLinkClick && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-[#eaecf0] pt-2">
                  <span
                    className="font-bold text-[#ba0000] dark:text-[#f87171]"
                    title={
                      isEn
                        ? 'Referenced topics awaiting dedicated articles — click any red link to start drafting'
                        : 'مصطلحات وكيانات مكررة غير منشأة بعد — انقر على أي رابط أحمر لكتابة مقالته'
                    }
                  >
                    {isEn
                      ? `Requested Articles (${articleRedLinks.length}):`
                      : `صفحات مطلوبة للكتابة (${articleRedLinks.length}):`}
                  </span>
                  {(showAllRedLinks ? articleRedLinks : articleRedLinks.slice(0, 18)).map(
                    (redTitle, idx, arr) => (
                      <React.Fragment key={redTitle}>
                        <button
                          type="button"
                          onClick={() => onWikiLinkClick(redTitle)}
                          title={
                            isEn
                              ? `"${redTitle}" — page does not exist yet (click to create)`
                              : `«${redTitle}» — صفحة غير موجودة بعد (انقر لإنشائها)`
                          }
                          className="wiki-redlink text-[#ba0000] hover:text-[#8f0000] hover:underline cursor-pointer bg-transparent border-0 p-0"
                        >
                          {redTitle}
                        </button>
                        {idx < arr.length - 1 && (
                          <span className="text-[#a2a9b1]" aria-hidden="true">
                            |
                          </span>
                        )}
                      </React.Fragment>
                    )
                  )}
                  {articleRedLinks.length > 18 && (
                    <button
                      type="button"
                      onClick={() => setShowAllRedLinks((prev) => !prev)}
                      className="text-[12px] text-[#3366cc] hover:underline font-medium mx-1 cursor-pointer bg-transparent border-0 p-0"
                    >
                      {showAllRedLinks
                        ? isEn
                          ? 'Show less'
                          : 'عرض أقل'
                        : isEn
                          ? `Show all (+${articleRedLinks.length - 18})`
                          : `عرض الكل (+${articleRedLinks.length - 18})`}
                    </button>
                  )}
                </div>
              )}
            </div>

            {focusedReading && (
              <div className="pt-4 border-t border-[#eaecf0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 wiki-no-print">
                <span className="text-xs text-[#54595d] dark:text-slate-400">
                  {isEn
                    ? 'End of article · Focused Reading Mode'
                    : 'نهاية المقالة · وضع القراءة المركزة'}
                </span>
                <button
                  type="button"
                  onClick={() => setFocusedReading(false)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xs border border-[#3366cc] bg-[#eaf3ff] hover:bg-[#dcebff] dark:bg-slate-800 dark:hover:bg-slate-700 dark:border-sky-500/60 text-[#1d4ed8] dark:text-sky-300 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {isEn
                      ? 'Exit Focus Mode & Show Full Layout'
                      : 'إنهاء القراءة المركزة وإظهار القوائم'}
                  </span>
                </button>
              </div>
            )}
          </article>
          </div>
          </div>

          {/* مقالات ذات صلة (انظر أيضاً) */}
          {!focusedReading && relatedArticles.length > 0 && onSelectArticle && (
            <section
              aria-labelledby="related-articles-heading"
              className="pt-5 border-t border-[#eaecf0] space-y-3.5 wiki-no-print"
            >
              <div className="flex items-baseline justify-between gap-2">
                <h2
                  id="related-articles-heading"
                  className="wiki-title text-xl font-bold text-[#202122] flex items-center gap-2"
                >
                  <BookOpen className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'Related Articles' : 'مقالات ذات صلة (انظر أيضاً)'}</span>
                </h2>
                <button
                  type="button"
                  onClick={() => onSelectPortal(article.portal)}
                  className="text-xs font-semibold text-[#3366cc] hover:underline cursor-pointer whitespace-nowrap"
                >
                  {isEn
                    ? `More in ${translatePortalLabel(article.portal, lang)}`
                    : `المزيد في ${article.portal}`}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {relatedArticles.slice(0, 4).map((rel) => {
                  const relLoc = getLocalizedArticle(rel, lang);
                  return (
                    <a
                      key={rel.id}
                      href={getArticlePath(rel.id)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onSelectArticle(rel.id);
                        }
                      }}
                      className="group bg-[#f8f9fa] hover:bg-white border border-[#eaecf0] hover:border-[#3366cc] rounded-xs p-3.5 flex items-start gap-3 transition-colors"
                    >
                      <PortraitMedallion
                        articleId={rel.id}
                        initials={rel.initials}
                        name={relLoc.name}
                        tone={rel.accentTone}
                        imageUrl={rel.imageUrl}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[11px] font-medium text-[#14866d] truncate">
                          {relLoc.portalLabel}
                        </div>
                        <h3 className="font-bold text-xs sm:text-[13px] text-[#202122] group-hover:text-[#3366cc] leading-snug line-clamp-2">
                          {relLoc.name}
                        </h3>
                        <p className="text-[11px] text-[#54595d] line-clamp-2 leading-relaxed">
                          {relLoc.subtitle || relLoc.field}
                        </p>
                      </div>
                    </a>
                  );
                })}
              </div>
            </section>
          )}

          {/* مكون Recharts المرئي لعدد المشاهدات اليومية للمقالة خلال آخر 7 أيام — حصرياً في لوحة التحكم */}
          {!focusedReading && showViewsChart && (
            <ArticleViewsChart
              articleId={article.id}
              articleName={article.name}
              metric={articleMetric}
            />
          )}
        </div>
      )}

      {/* 1.5 تبويب المصادر والمراجع الموثقة */}
      {activeTab === 'sources' && (
        <SourcesTab
          article={article}
          onOpenEdit={() => onTabChange('edit')}
          onBackToRead={() => onTabChange('read')}
        />
      )}

      {/* 2. تبويب اقتراح التعديل */}
      {activeTab === 'edit' && (
        <ProposeEditForm
          article={article}
          isAdminSession={isAdminSession}
          isSignedIn={isSignedIn}
          userDisplayName={userDisplayName}
          onSignIn={onSignIn}
          settings={settings}
          activeMemberName={activeMemberName}
          onSubmit={onSubmitEditProposal}
          onCancel={() => onTabChange('read')}
        />
      )}

      {/* 3. تبويب تاريخ المراجعات */}
      {activeTab === 'history' && (
        <HistoryAndPendingTab
          article={article}
          pendingForArticle={pendingForArticle}
          isAdminSession={isAdminSession}
          activeMemberName={activeMemberName}
          onApproveRevision={onApproveRevision}
          onRejectRevision={onRejectRevision}
          onRollbackRevision={onRollbackRevision}
        />
      )}

      {/* 4. تبويب النقاش */}
      {activeTab === 'talk' && (
        <TalkTab
          article={article}
          isAdminSession={isAdminSession}
          isSignedIn={isSignedIn}
          userDisplayName={userDisplayName}
          onSignIn={onSignIn}
          activeMemberName={activeMemberName}
          onAddMessage={(author, topic, text) =>
            onAddTalkMessage({ articleId: article.id, author, topic, text })
          }
        />
      )}

      {/* 5. تبويب تحكم الصفحة المستقلة (متاح فقط داخل لوحة التحكم والمشرفين) */}
      {activeTab === 'control' && showPageControlTab && isAdminSession && (
        <PageControlTab
          article={article}
          members={members}
          isAdminSession={isAdminSession}
          settings={settings}
          canDeleteArticle={canDeleteArticle}
          onOpenPlaceOnMap={onOpenPlaceOnMap}
          onSaveControls={(payload) =>
            onUpdatePageControls({ articleId: article.id, ...payload })
          }
          onDeleteArticle={() => onDeleteArticle(article.id)}
        />
      )}
    </div>
  );
}

/* ---------------- تبويب المصادر والمراجع الموثقة ---------------- */
function extractFirstSafeUrl(text: string): string | null {
  const match = /(https?:\/\/[^\s<>"']+)/.exec(text);
  if (!match) return null;
  const cleaned = match[1].replace(/[.)،؛]+$/, '');
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function SourcesTab({
  article,
  onOpenEdit,
  onBackToRead
}: {
  article: Article;
  onOpenEdit: () => void;
  onBackToRead: () => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'online' | 'print'>('all');
  const [copiedRefId, setCopiedRefId] = useState<number | null>(null);

  useEffect(() => {
    if (copiedRefId === null) return;
    const timer = window.setTimeout(() => setCopiedRefId(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedRefId]);

  const citationCounts = useMemo(() => {
    const counts = new Map<number, number>();
    const fullText = [
      article.summary,
      ...article.sections.map((s) => `${s.title}\n${s.content}`)
    ].join('\n');
    const regex = /\[(\d+)\]/g;
    let m: RegExpExecArray | null;
    while ((m = regex.exec(fullText)) !== null) {
      const id = Number(m[1]);
      counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    return counts;
  }, [article.summary, article.sections]);

  const enrichedReferences = useMemo(() => {
    return article.references.map((ref) => {
      const url = extractFirstSafeUrl(ref.text);
      return {
        ...ref,
        url,
        citationsInText: citationCounts.get(ref.id) ?? 0
      };
    });
  }, [article.references, citationCounts]);

  const onlineCount = useMemo(
    () => enrichedReferences.filter((r) => Boolean(r.url)).length,
    [enrichedReferences]
  );
  const printCount = enrichedReferences.length - onlineCount;
  const totalInlineCitations = useMemo(
    () => enrichedReferences.reduce((sum, r) => sum + r.citationsInText, 0),
    [enrichedReferences]
  );

  const filteredReferences = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedReferences.filter((ref) => {
      if (sourceFilter === 'online' && !ref.url) return false;
      if (sourceFilter === 'print' && ref.url) return false;
      if (q && !ref.text.toLowerCase().includes(q) && !String(ref.id).includes(q)) {
        return false;
      }
      return true;
    });
  }, [enrichedReferences, sourceFilter, searchQuery]);

  const handleCopyRef = async (refId: number, text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(`[${refId}] ${text}`);
        setCopiedRefId(refId);
      }
    } catch {
      setCopiedRefId(null);
    }
  };

  return (
    <section aria-label="قائمة المصادر والمراجع الموثقة" className="space-y-4 pt-1">
      {/* ترويسة تبويب المصادر */}
      <div className="bg-[#f8f9fa] border border-[#a2a9b1] rounded-xs p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="wiki-title text-xl font-bold text-[#202122] flex items-center gap-2">
            <BookMarked className="w-5 h-5 text-[#3366cc]" aria-hidden="true" />
            <span>المصادر والمراجع الموثقة</span>
          </h2>
          <p className="text-xs text-[#54595d]">
            قائمة منظمة بجميع المراجع التاريخية والوثائقية والروابط المعتمدة في مقالة «{article.name}».
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onBackToRead}
            className="px-3 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded cursor-pointer"
          >
            العودة إلى المقالة
          </button>
          <button
            type="button"
            onClick={onOpenEdit}
            className="px-3 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>اقترح إضافة مصدر</span>
          </button>
        </div>
      </div>

      {/* تنبيه في حال وسم المقالة بأنها بحاجة لمصادر إضافية */}
      {article.needsSources && (
        <div
          role="note"
          className="bg-[#fef2f2] border border-[#f2c2c2] rounded-xs px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 text-xs">
            <FileWarning className="w-4 h-4 text-[#b32424] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-0.5">
              <div className="font-bold text-[#7a1616]">
                هذه المقالة بحاجة إلى تدعيم إضافي بالمصادر الموثوقة
              </div>
              <p className="text-[#6b2121] leading-relaxed">
                يمكن للباحثين والقرّاء المساهمة بإضافة كتب أو وثائق أرشيفية أو روابط أكاديمية معتمدة عبر تبويب «اقترح تعديلاً».
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenEdit}
            className="px-3 py-1.5 bg-white hover:bg-red-100 text-[#9b1c1c] border border-[#f2c2c2] text-xs font-bold rounded shrink-0 self-start sm:self-center cursor-pointer"
          >
            إضافة مصادر الآن
          </button>
        </div>
      )}

      {/* بطاقات ملخص سريعة للمصادر */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
          <div className="text-[11px] text-[#54595d]">إجمالي المصادر</div>
          <div className="font-mono-tabular text-xl font-bold text-[#202122] mt-0.5">
            {enrichedReferences.length}
          </div>
        </div>
        <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
          <div className="text-[11px] text-[#54595d]">الاستشهادات في النص</div>
          <div className="font-mono-tabular text-xl font-bold text-[#3366cc] mt-0.5">
            {totalInlineCitations}
          </div>
        </div>
        <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
          <div className="text-[11px] text-[#54595d]">مطبوعات وأرشيف</div>
          <div className="font-mono-tabular text-xl font-bold text-[#14866d] mt-0.5">
            {printCount}
          </div>
        </div>
        <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
          <div className="text-[11px] text-[#54595d]">مصادر بروابط إلكترونية</div>
          <div className="font-mono-tabular text-xl font-bold text-[#202122] mt-0.5">
            {onlineCount}
          </div>
        </div>
      </div>

      {/* شريط البحث والتصفية عند توفر مراجع */}
      {enrichedReferences.length > 0 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-white border border-[#eaecf0] rounded-xs p-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="w-3.5 h-3.5 text-[#54595d] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل المراجع والمصادر..."
              className="w-full pr-8 pl-3 py-1.5 text-xs bg-[#f8f9fa] border border-[#c8ccd1] rounded focus:outline-none focus:border-[#3366cc]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            {(
              [
                { id: 'all', label: `الكل (${enrichedReferences.length})` },
                { id: 'print', label: `مطبوعات وأرشيف (${printCount})` },
                { id: 'online', label: `روابط إلكترونية (${onlineCount})` }
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setSourceFilter(opt.id)}
                className={`px-2.5 py-1 rounded border transition cursor-pointer ${
                  sourceFilter === opt.id
                    ? 'bg-[#eaf3ff] border-[#3366cc] text-[#3366cc] font-bold'
                    : 'bg-white border-[#c8ccd1] text-[#54595d] hover:bg-[#f8f9fa]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* قائمة المصادر الموثقة */}
      {enrichedReferences.length === 0 ? (
        <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-8 text-center space-y-2.5">
          <BookMarked className="w-7 h-7 text-[#a2a9b1] mx-auto" aria-hidden="true" />
          <div className="font-bold text-sm text-[#202122]">
            لا توجد مصادر أو مراجع مسجلة لهذه المقالة بعد
          </div>
          <p className="text-xs text-[#54595d] max-w-md mx-auto leading-relaxed">
            ساهم في رفع موثوقية هذه الصفحة عبر اقتراح كتب تاريخية أو دراسات أو روابط أرشيفية موثقة.
          </p>
          <button
            type="button"
            onClick={onOpenEdit}
            className="px-4 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded cursor-pointer"
          >
            + اقترح إضافة مراجع
          </button>
        </div>
      ) : filteredReferences.length === 0 ? (
        <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-6 text-center text-xs text-[#54595d]">
          لا توجد مراجع مطابقة لعبارة البحث أو الفلتر المحدد.
        </div>
      ) : (
        <ol className="bg-white border border-[#a2a9b1] rounded-xs divide-y divide-[#eaecf0]">
          {filteredReferences.map((refItem) => (
            <li
              key={refItem.id}
              className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3 hover:bg-[#f8f9fa] transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0 flex-1">
                <span className="font-mono-tabular text-xs font-bold text-[#3366cc] bg-[#eaf3ff] border border-[#b7cff5] px-2 py-0.5 rounded-xs shrink-0 mt-0.5">
                  [{refItem.id}]
                </span>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="text-[13.5px] leading-[1.75] text-[#202122]">
                    {renderReferenceText(refItem.text)}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#54595d]">
                    <span className="font-medium">
                      {refItem.url ? 'مصدر رقمي موثق' : 'مرجع مطبوع / أرشيفي'}
                    </span>
                    <span aria-hidden="true" className="text-[#c8ccd1]">·</span>
                    <span className="font-mono-tabular">
                      {refItem.citationsInText > 0
                        ? `مُستشهد به في النص (${refItem.citationsInText})`
                        : 'مرجع عام للمقالة'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                {refItem.url && (
                  <a
                    href={refItem.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#c8ccd1] rounded text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    <span>زيارة المصدر</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => handleCopyRef(refItem.id, refItem.text)}
                  className="px-2.5 py-1 bg-white hover:bg-[#f8f9fa] text-[#202122] border border-[#c8ccd1] rounded text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                  title="نسخ نص المرجع"
                >
                  {copiedRefId === refItem.id ? (
                    <>
                      <Check className="w-3 h-3 text-[#14866d]" aria-hidden="true" />
                      <span className="text-[#14866d]">تم النسخ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3 text-[#54595d]" aria-hidden="true" />
                      <span>نسخ</span>
                    </>
                  )}
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/* ---------------- نموذج اقتراح التعديل ---------------- */

function ProposeEditForm({
  article,
  isAdminSession,
  isSignedIn = true,
  userDisplayName,
  onSignIn,
  settings,
  activeMemberName,
  onSubmit,
  onCancel
}: {
  article: Article;
  isAdminSession: boolean;
  isSignedIn?: boolean;
  userDisplayName?: string | null;
  onSignIn?: () => void;
  settings: SystemSettings;
  activeMemberName: string;
  onSubmit: (payload: {
    articleId: string;
    proposedData: ArticleSnapshot;
    author: string;
    summary: string;
    publishDirectly: boolean;
  }) => void;
  onCancel: () => void;
}) {
  const initialType = inferArticleType(article);

  const [articleType, setArticleType] = useState<ArticleType>(initialType);
  const [name, setName] = useState(article.name);
  const [subtitle, setSubtitle] = useState(article.subtitle);
  const [portal, setPortal] = useState<WikiPortal>(article.portal);
  const [field, setField] = useState(article.field);
  const [activeYears, setActiveYears] = useState(article.activeYears);
  const [notableWorks, setNotableWorks] = useState(article.notableWorks);

  // حقول خاصة بنوع «شخصية» فقط
  const [birthDate, setBirthDate] = useState(() => {
    if (article.birthDate?.trim()) return article.birthDate.trim();
    if (initialType === 'person' && article.birthDeath?.trim()) {
      const parts = article.birthDeath.split(/[–-]/);
      return parts[0]?.replace(/^مواليد\s*/, '').trim() ?? '';
    }
    return '';
  });
  const [deathDate, setDeathDate] = useState(() => {
    if (article.deathDate?.trim()) return article.deathDate.trim();
    if (initialType === 'person' && article.birthDeath?.trim()) {
      const parts = article.birthDeath.split(/[–-]/);
      return parts.length > 1 ? parts.slice(1).join('–').trim() : '';
    }
    return '';
  });
  const [birthplace, setBirthplace] = useState(
    initialType === 'person' ? article.birthplace : ''
  );
  const [clanAffiliation, setClanAffiliation] = useState(article.clanAffiliation ?? '');

  // حقول خاصة بنوع «منطقة» فقط
  const [geographicLocation, setGeographicLocation] = useState(
    article.geographicLocation?.trim() ||
      (initialType === 'place' ? article.birthplace : '')
  );
  const [administrativeRegion, setAdministrativeRegion] = useState(
    article.administrativeRegion ?? ''
  );
  const [coordinates, setCoordinates] = useState(article.coordinates ?? '');
  const [populationEstimate, setPopulationEstimate] = useState(
    article.populationEstimate ?? ''
  );
  const [relatedClans, setRelatedClans] = useState(article.relatedClans ?? '');

  // حقل الحقبة الزمنية والتقسيم الإداري التاريخي (للمواضيع العامة والأماكن)
  const [historicalEra, setHistoricalEra] = useState(article.historicalEra ?? '');
  const [historicalAdminDivision, setHistoricalAdminDivision] = useState(
    article.historicalAdminDivision ?? ''
  );
  const [infoboxRows, setInfoboxRows] = useState<InfoboxRow[]>(() =>
    (article.infoboxRows ?? []).map((row) => ({ ...row }))
  );

  const [imageUrl, setImageUrl] = useState(article.imageUrl ?? '');
  const [imageCaption, setImageCaption] = useState(article.imageCaption ?? '');
  const [categoriesText, setCategoriesText] = useState(article.categories.join('، '));
  const [subcategoriesText, setSubcategoriesText] = useState(() =>
    getEffectiveSubcategories(article).join('، ')
  );
  const [isStubFlag, setIsStubFlag] = useState<boolean>(
    () => evaluateArticleStubStatus(article).isStub
  );
  const [summary, setSummary] = useState(article.summary);
  const [sections, setSections] = useState<ArticleSection[]>(() =>
    article.sections.map((s) => ({ ...s }))
  );
  const [references, setReferences] = useState<ArticleReference[]>(() =>
    article.references.map((r) => ({ ...r }))
  );
  const [author, setAuthor] = useState(() => (!isAdminSession && userDisplayName ? userDisplayName : ''));
  const [editSummary, setEditSummary] = useState('');
  const [publishDirectly, setPublishDirectly] = useState(isAdminSession);
  const [error, setError] = useState('');
  const [imgStatus, setImgStatus] = useState<ImageLoadStatus>('idle');

  useEffect(() => {
    setPublishDirectly(isAdminSession);
  }, [isAdminSession]);

  const imageValidation = useMemo(() => validateImageUrl(imageUrl), [imageUrl]);
  const safeImgPreview = settings.allowImageUrls
    ? imageValidation.sanitized
    : sanitizeImageUrl(article.imageUrl);

  useEffect(() => {
    if (!safeImgPreview) {
      setImgStatus('idle');
    }
  }, [safeImgPreview]);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      setError('يرجى تسجيل الدخول عبر Google أولاً لإرسال مقترح التعديل.');
      return;
    }
    if (name.trim().length < 2 || field.trim().length < 2 || summary.trim().length < 5) {
      setError('الحقول الأساسية مطلوبة (العنوان والمجال بحرفين على الأقل، والمقدمة بخمسة أحرف على الأقل).');
      return;
    }
    if (settings.allowImageUrls && !imageValidation.valid) {
      setError(
        imageValidation.error ??
          'رابط الصورة غير صالح. يرجى التأكد من بدايته بـ https:// أو http://.'
      );
      return;
    }
    if (editSummary.trim().length < 2) {
      setError('يرجى كتابة ملخص التعديل وسبب الإضافة (حرفان على الأقل).');
      return;
    }

    const cleanedCats = categoriesText
      .split(/[،,]/)
      .map((c) => c.trim())
      .filter(Boolean);

    const cleanedSubcats = Array.from(
      new Set(
        subcategoriesText
          .split(/[،,]/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 20);

    const cleanedSections = sections
      .filter((s) => s.title.trim() || s.content.trim())
      .map((s, idx) => ({
        id: s.id || `sec-${Date.now()}-${idx}`,
        title: s.title.trim() || `قسم ${idx + 1}`,
        content: s.content.trim()
      }));

    const cleanedRefs = references
      .filter((r) => r.text.trim())
      .map((r, idx) => ({ id: idx + 1, text: r.text.trim() }));

    const shouldPublishDirectly =
      isAdminSession && (publishDirectly || !settings.requireMemberApproval);

    const computedBirthDeath =
      articleType === 'person'
        ? formatPersonLifespan({ birthDate: birthDate.trim(), deathDate: deathDate.trim() })
        : '';

    const computedBirthplace =
      articleType === 'person'
        ? birthplace.trim()
        : articleType === 'place'
          ? getPlaceLocationSummary({
              geographicLocation: geographicLocation.trim(),
              administrativeRegion: administrativeRegion.trim()
            })
          : '';

    const cleanedInfoboxRows = infoboxRows
      .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
      .filter((row) => row.label && row.value);

    onSubmit({
      articleId: article.id,
      author:
        author.trim() ||
        (isAdminSession ? activeMemberName : userDisplayName || 'باحث مساهم'),
      summary: editSummary.trim(),
      publishDirectly: shouldPublishDirectly,
      proposedData: {
        name: name.trim(),
        subtitle: subtitle.trim(),
        portal,
        articleType,
        field: field.trim(),
        activeYears: activeYears.trim(),
        birthDate: articleType === 'person' ? birthDate.trim() : '',
        deathDate: articleType === 'person' ? deathDate.trim() : '',
        birthDeath: computedBirthDeath,
        birthplace: computedBirthplace,
        clanAffiliation: articleType === 'person' ? clanAffiliation.trim() : '',
        geographicLocation:
          articleType === 'place' || portal === 'المدن والمعالم والأسواق'
            ? geographicLocation.trim()
            : '',
        administrativeRegion:
          articleType === 'place' || portal === 'المدن والمعالم والأسواق'
            ? administrativeRegion.trim()
            : '',
        coordinates:
          articleType === 'place' || portal === 'المدن والمعالم والأسواق'
            ? coordinates.trim()
            : '',
        populationEstimate: articleType === 'place' ? populationEstimate.trim() : '',
        relatedClans: articleType === 'place' ? relatedClans.trim() : '',
        historicalEra:
          articleType === 'general' ||
          articleType === 'place' ||
          portal === 'المدن والمعالم والأسواق'
            ? historicalEra.trim()
            : '',
        historicalAdminDivision:
          articleType === 'place' || portal === 'المدن والمعالم والأسواق'
            ? historicalAdminDivision.trim()
            : '',
        notableWorks: notableWorks.trim(),
        ...(cleanedInfoboxRows.length > 0
          ? { infoboxRows: cleanedInfoboxRows }
          : article.infoboxRows?.length
            ? { infoboxRows: [] }
            : {}),
        imageUrl: safeImgPreview,
        imageCaption: imageCaption.trim(),
        categories: cleanedCats.length > 0 ? cleanedCats : [field.trim()],
        subcategories: cleanedSubcats,
        isStub: isStubFlag,
        ...(typeof article.needsSources === 'boolean'
          ? { needsSources: article.needsSources }
          : {}),
        ...(typeof article.isFeatured === 'boolean' ? { isFeatured: article.isFeatured } : {}),
        summary: summary.trim(),
        sections: cleanedSections,
        references: cleanedRefs
      }
    });
  };

  const selectedEditSubcats = subcategoriesText
    .split(/[،,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const toggleEditSubcategory = (sub: string) => {
    const exists = selectedEditSubcats.includes(sub);
    const next = exists
      ? selectedEditSubcats.filter((item) => item !== sub)
      : [...selectedEditSubcats, sub];
    setSubcategoriesText(next.join('، '));
  };

  return (
    <div className="space-y-5">
      <div className="bg-blue-50 border border-[#a7d7f9] rounded-xs p-4 text-xs text-[#202122]">
        <div className="font-bold text-sm text-[#3366cc] mb-1 flex items-center gap-1.5">
          <Info className="w-4 h-4" aria-hidden="true" />
          <span>آلية المساهمة تحت إشراف الأعضاء المعتمدين</span>
        </div>
        <p className="leading-relaxed">
          للحفاظ على الأمانة التوثيقية في ويكي فيلي، تُرسل التعديلات إلى قائمة المراجعة ليؤكد{' '}
          <strong>الأعضاء المشرفون</strong> الموافقة عليها بعد فحص الفروقات النصية والمصادر.
        </p>
      </div>

      {!isSignedIn && onSignIn && (
        <div className="bg-amber-50 border border-amber-300 rounded p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="text-amber-950">
            <strong>مطلوب تسجيل الدخول للمساهمة:</strong> لتوثيق المساهمات وحفظها في قاعدة البيانات، يرجى تسجيل الدخول بحساب Google الموثق أولاً.
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold rounded cursor-pointer shrink-0"
          >
            تسجيل الدخول عبر Google
          </button>
        </div>
      )}

      <form onSubmit={handleFormSubmit} className="space-y-5 text-xs">
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-[#d33] rounded">
            {error}
          </div>
        )}

        <div className="border border-[#eaecf0] rounded-md p-4 bg-[#f8f9fa] space-y-4">
          <h3 className="font-bold text-sm text-[#202122] border-b border-[#eaecf0] pb-2">
            1. نوع المقال وبيانات صندوق المعلومات والبوابة والصورة
          </h3>

          {/* اختيار نوع المقال لتبديل الحقول المخصصة ديناميكياً */}
          <div className="space-y-1.5">
            <span className="block font-semibold text-[#202122]">
              نوع المقال (يحدد الحقول المخصصة في النموذج وبطاقة البيانات)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {ARTICLE_TYPE_OPTIONS.map((opt) => {
                const selected = articleType === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setArticleType(opt.id)}
                    className={`p-2.5 rounded border text-right transition cursor-pointer ${
                      selected
                        ? 'bg-[#eaf3ff] border-[#3366cc] ring-1 ring-[#3366cc] text-[#202122]'
                        : 'bg-white border-[#a2a9b1] hover:bg-gray-50 text-[#54595d]'
                    }`}
                  >
                    <div className="font-bold text-xs text-[#202122] flex items-center justify-between gap-1">
                      <span>{opt.label}</span>
                      {selected && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#3366cc] shrink-0" />
                      )}
                    </div>
                    <div className="text-[10.5px] text-[#54595d] mt-0.5 line-clamp-1">
                      {opt.description}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label htmlFor="edit-name" className="block font-semibold mb-1">
                {articleType === 'person'
                  ? 'الاسم الكامل للشخصية *'
                  : articleType === 'place'
                    ? 'اسم المنطقة أو المدينة *'
                    : 'العنوان / الاسم *'}
              </label>
              <input
                id="edit-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="edit-portal" className="block font-semibold mb-1">
                البوابة *
              </label>
              <select
                id="edit-portal"
                value={portal}
                onChange={(e) => setPortal(e.target.value as WikiPortal)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
              >
                {WIKI_PORTALS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.shortLabel}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="edit-subtitle" className="block font-semibold mb-1">
                {articleType === 'person'
                  ? 'الصفة / اللقب العلمي أو المهني'
                  : articleType === 'place'
                    ? 'الصفة الجغرافية'
                    : 'الوصف / اللقب'}
              </label>
              <input
                id="edit-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="edit-field" className="block font-semibold mb-1">
                {articleType === 'place' ? 'التصنيف الجغرافي *' : 'المجال *'}
              </label>
              <input
                id="edit-field"
                type="text"
                value={field}
                onChange={(e) => setField(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
              />
            </div>
          </div>

          {settings.allowImageUrls && (
            <div className="bg-[#f4f8ff] border border-[#b7cff5] rounded p-3.5 space-y-3">
              <div className="font-bold text-[#202122] flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                <span>رابط الصورة الشخصية / التوثيقية (Image URL)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-start">
                <div>
                  <label htmlFor="edit-imageUrl" className="block font-semibold mb-1">
                    رابط الصورة (Image URL)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      id="edit-imageUrl"
                      type="text"
                      inputMode="url"
                      dir="ltr"
                      value={imageUrl}
                      onChange={(e) => {
                        setImageUrl(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder="https://example.com/photo.jpg أو رابط Google Drive / Wikimedia"
                      className={`flex-1 p-2 bg-white border rounded focus:outline-none ${
                        imageUrl.trim() && !imageValidation.valid
                          ? 'border-[#d33] focus:border-[#d33]'
                          : 'border-[#a2a9b1] focus:border-[#3366cc]'
                      }`}
                    />
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl('')}
                        className="px-2.5 py-2 bg-white hover:bg-gray-100 text-[#54595d] border border-[#a2a9b1] rounded cursor-pointer shrink-0"
                        title="إزالة رابط الصورة"
                      >
                        مسح
                      </button>
                    )}
                  </div>
                  {imageUrl.trim() && !imageValidation.valid && (
                    <p className="text-[11px] text-[#d33] mt-1">
                      {imageValidation.error}
                    </p>
                  )}
                  {imageValidation.valid && imageValidation.transformedNote && (
                    <p className="text-[11px] text-[#3366cc] mt-1">
                      {imageValidation.transformedNote}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="edit-imageCaption" className="block font-semibold mb-1">
                    وصف / تعليق الصورة
                  </label>
                  <input
                    id="edit-imageCaption"
                    type="text"
                    value={imageCaption}
                    onChange={(e) => setImageCaption(e.target.value)}
                    placeholder="تعليق يظهر أسفل الصورة في صندوق المعلومات"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
              </div>

              {safeImgPreview && (
                <div className="flex items-center gap-3 bg-white border border-[#eaecf0] p-2.5 rounded">
                  <div className="w-16 h-16 rounded border border-[#a2a9b1] bg-[#f8f9fa] overflow-hidden flex items-center justify-center shrink-0">
                    <SmartExternalImage
                      imageUrl={safeImgPreview}
                      alt="معاينة الصورة"
                      onStatusChange={setImgStatus}
                      className="w-full h-full object-cover block"
                      fallback={
                        <ImageIcon className="w-6 h-6 text-[#a2a9b1]" aria-hidden="true" />
                      }
                    />
                  </div>
                  <div className="space-y-1 min-w-0">
                    {imgStatus === 'loaded' && (
                      <span className="text-[11px] text-[#14866d] font-medium block">
                        تم تحميل الصورة بنجاح وهي جاهزة للعرض في المقال.
                      </span>
                    )}
                    {imgStatus === 'loading' && (
                      <span className="text-[11px] text-[#54595d] font-medium block">
                        جارٍ اختبار وتحميل معاينة الصورة من الرابط...
                      </span>
                    )}
                    {imgStatus === 'error' && (
                      <span className="text-[11px] text-[#ac6600] font-medium block leading-relaxed">
                        تعذر عرض الصورة من هذا الرابط (قد يكون رابط صفحة ويب وليس رابط صورة مباشر، أو أن الموقع يمنع العرض الخارجي). انقر بالزر الأيمن على الصورة واختر «نسخ عنوان الصورة»، أو تأكد في Google Drive أن المشاركة متاحة لأي شخص لديه الرابط.
                      </span>
                    )}
                    <div
                      className="text-[10px] text-[#54595d] font-mono-tabular truncate"
                      dir="ltr"
                    >
                      {safeImgPreview}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">

            {/* حقول خاصة بالمقالات من نوع «شخصية» فقط */}
            {articleType === 'person' && (
              <>
                <div>
                  <label htmlFor="edit-birthDate" className="block font-semibold mb-1">
                    تاريخ الميلاد
                  </label>
                  <input
                    id="edit-birthDate"
                    type="text"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    placeholder="مثال: 1938"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-deathDate" className="block font-semibold mb-1">
                    تاريخ الوفاة (اختياري)
                  </label>
                  <input
                    id="edit-deathDate"
                    type="text"
                    value={deathDate}
                    onChange={(e) => setDeathDate(e.target.value)}
                    placeholder="اتركه فارغاً للأحياء"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-birthplace" className="block font-semibold mb-1">
                    مكان الميلاد والنشأة
                  </label>
                  <input
                    id="edit-birthplace"
                    type="text"
                    value={birthplace}
                    onChange={(e) => setBirthplace(e.target.value)}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-clanAffiliation" className="block font-semibold mb-1">
                    الانتماء العشائري / العائلي
                  </label>
                  <input
                    id="edit-clanAffiliation"
                    type="text"
                    value={clanAffiliation}
                    onChange={(e) => setClanAffiliation(e.target.value)}
                    placeholder="مثال: عشيرة الأركوازي / الزنكنة"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* حقول خاصة بالمقالات من نوع «منطقة» فقط */}
            {articleType === 'place' && (
              <>
                <div>
                  <label htmlFor="edit-geographicLocation" className="block font-semibold mb-1">
                    الموقع الجغرافي
                  </label>
                  <input
                    id="edit-geographicLocation"
                    type="text"
                    value={geographicLocation}
                    onChange={(e) => setGeographicLocation(e.target.value)}
                    placeholder="مثال: شرق العراق على ضفاف نهر الوند"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-administrativeRegion" className="block font-semibold mb-1">
                    المحافظة / الإقليم / الدولة
                  </label>
                  <input
                    id="edit-administrativeRegion"
                    type="text"
                    value={administrativeRegion}
                    onChange={(e) => setAdministrativeRegion(e.target.value)}
                    placeholder="مثال: محافظة ديالى، العراق"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-coordinates" className="block font-semibold mb-1">
                    الإحداثيات الجغرافية
                  </label>
                  <input
                    id="edit-coordinates"
                    type="text"
                    dir="ltr"
                    value={coordinates}
                    onChange={(e) => setCoordinates(e.target.value)}
                    placeholder="34.3483° N, 45.3906° E"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-populationEstimate" className="block font-semibold mb-1">
                    التقدير السكاني
                  </label>
                  <input
                    id="edit-populationEstimate"
                    type="text"
                    value={populationEstimate}
                    onChange={(e) => setPopulationEstimate(e.target.value)}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="edit-place-historicalEra" className="block font-semibold mb-1">
                    الحقبة الزمنية التاريخية
                  </label>
                  <input
                    id="edit-place-historicalEra"
                    type="text"
                    list="edit-place-era-options"
                    value={historicalEra}
                    onChange={(e) => setHistoricalEra(e.target.value)}
                    placeholder="مثال: العهد العثماني والصفوي (1501 – 1918م)"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                  <datalist id="edit-place-era-options">
                    {PLACE_HISTORICAL_ERAS.map((era) => (
                      <option key={era} value={era} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label
                    htmlFor="edit-place-historicalAdminDivision"
                    className="block font-semibold mb-1"
                  >
                    التقسيم الإداري التاريخي
                  </label>
                  <input
                    id="edit-place-historicalAdminDivision"
                    type="text"
                    list="edit-place-division-options"
                    value={historicalAdminDivision}
                    onChange={(e) => setHistoricalAdminDivision(e.target.value)}
                    placeholder="مثال: لواء ديالى (قضاء خانقين ومندلي)"
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                  <datalist id="edit-place-division-options">
                    {PLACE_HISTORICAL_ADMIN_DIVISIONS.map((div) => (
                      <option key={div} value={div} />
                    ))}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="edit-relatedClans" className="block font-semibold mb-1">
                    العشائر والأعلام المرتبطة
                  </label>
                  <input
                    id="edit-relatedClans"
                    type="text"
                    value={relatedClans}
                    onChange={(e) => setRelatedClans(e.target.value)}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* حقل خاص بالموضوعات العامة والعشائر والأحداث */}
            {articleType === 'general' && (
              <div>
                <label htmlFor="edit-historicalEra" className="block font-semibold mb-1">
                  الحقبة التاريخية / العمق الزمني
                </label>
                <input
                  id="edit-historicalEra"
                  type="text"
                  value={historicalEra}
                  onChange={(e) => setHistoricalEra(e.target.value)}
                  className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label htmlFor="edit-activeYears" className="block font-semibold mb-1">
                {articleType === 'person'
                  ? 'سنوات النشاط'
                  : articleType === 'place'
                    ? 'الامتداد التاريخي'
                    : 'سنوات الامتداد'}
              </label>
              <input
                id="edit-activeYears"
                type="text"
                value={activeYears}
                onChange={(e) => setActiveYears(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="edit-works" className="block font-semibold mb-1">
                {articleType === 'person'
                  ? 'أبرز الأعمال والمناصب'
                  : articleType === 'place'
                    ? 'أبرز المعالم'
                    : 'أبرز المعالم أو الأعمال'}
              </label>
              <input
                id="edit-works"
                type="text"
                value={notableWorks}
                onChange={(e) => setNotableWorks(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="edit-cats" className="block font-semibold mb-1">
                التصنيفات الرئيسية (مفصولة بفاصلة)
              </label>
              <input
                id="edit-cats"
                type="text"
                value={categoriesText}
                onChange={(e) => setCategoriesText(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 space-y-2">
              <label htmlFor="edit-subcats" className="block font-semibold">
                التصنيفات الفرعية (مفصولة بفاصلة — لتنظيم الفهرس الدقيق)
              </label>
              <input
                id="edit-subcats"
                type="text"
                value={subcategoriesText}
                onChange={(e) => setSubcategoriesText(e.target.value)}
                placeholder="مثال: شعراء وأدباء، أعلام خانقين، فروع عشيرة الأركوازي..."
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:border-[#14866d] focus:outline-none"
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-[#54595d]">
                  اقتراحات بوابة {portal}:
                </span>
                {PORTAL_SUBCATEGORY_SUGGESTIONS[portal].map((sub) => {
                  const active = selectedEditSubcats.includes(sub);
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => toggleEditSubcategory(sub)}
                      className={`px-2 py-0.5 text-[11px] rounded border transition cursor-pointer ${
                        active
                          ? 'bg-[#e8f5f1] text-[#14866d] border-[#14866d] font-bold'
                          : 'bg-white text-[#54595d] border-[#c8ccd1] hover:border-[#14866d] hover:text-[#14866d]'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {sub}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* محرر صفوف بطاقة المعلومات الديناميكية (Infobox Rows) */}
          <div className="bg-white border border-[#eaecf0] rounded p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-bold text-[#202122]">
                  صفوف بطاقة المعلومات الجانبية (Infobox)
                </div>
                <p className="text-[11px] text-[#54595d]">
                  أضف أو عدّل الحقول التفصيلية في البطاقة الجانبية (اسم الحقل والقيمة).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInfoboxRows((prev) => [...prev, { label: '', value: '' }])}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded text-[11px] font-bold cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إضافة حقل لبطاقة المعلومات</span>
              </button>
            </div>

            {infoboxRows.length === 0 ? (
              <div className="text-[11px] text-[#72777d]">
                لا توجد صفوف إضافية مخصصة في بطاقة المعلومات حالياً.
              </div>
            ) : (
              <div className="space-y-2">
                {infoboxRows.map((row, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                    <input
                      type="text"
                      value={row.label}
                      onChange={(e) => {
                        const next = [...infoboxRows];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setInfoboxRows(next);
                      }}
                      placeholder="اسم الحقل"
                      className="sm:col-span-5 p-1.5 bg-[#f8f9fa] border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                    />
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) => {
                        const next = [...infoboxRows];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setInfoboxRows(next);
                      }}
                      placeholder="القيمة التوثيقية"
                      className="sm:col-span-6 p-1.5 bg-[#f8f9fa] border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                    />
                    <button
                      type="button"
                      onClick={() => setInfoboxRows((prev) => prev.filter((_, i) => i !== idx))}
                      aria-label="حذف صف بطاقة المعلومات"
                      className="sm:col-span-1 p-1.5 text-[#54595d] hover:text-[#d33] cursor-pointer flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* نص المقالة */}
        <div className="border border-[#eaecf0] rounded-md p-4 bg-white space-y-4">
          <h3 className="font-bold text-sm text-[#202122] border-b border-[#eaecf0] pb-2">
            2. نص المقالة والأقسام
          </h3>

          <div>
            <label htmlFor="edit-summary" className="block font-bold mb-1">
              المقدمة التعريفية *
            </label>
            <textarea
              id="edit-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="w-full p-2.5 text-sm border border-[#a2a9b1] rounded focus:border-[#3366cc] focus:outline-none leading-relaxed"
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold">الأقسام</span>
              <button
                type="button"
                onClick={() =>
                  setSections([
                    ...sections,
                    { id: `sec-${Date.now()}`, title: 'قسم جديد', content: '' }
                  ])
                }
                className="inline-flex items-center gap-1 text-[#3366cc] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة قسم</span>
              </button>
            </div>
            {sections.map((sec, idx) => (
              <div key={sec.id} className="bg-[#f8f9fa] border border-[#eaecf0] rounded p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={sec.title}
                    onChange={(e) => {
                      const next = [...sections];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setSections(next);
                    }}
                    className="flex-1 p-1.5 bg-white border border-[#a2a9b1] rounded font-bold"
                  />
                  <button
                    type="button"
                    onClick={() => setSections(sections.filter((_, i) => i !== idx))}
                    className="p-1 text-[#54595d] hover:text-[#d33] cursor-pointer"
                    aria-label="حذف القسم"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={sec.content}
                  onChange={(e) => {
                    const next = [...sections];
                    next[idx] = { ...next[idx], content: e.target.value };
                    setSections(next);
                  }}
                  className="w-full p-2 text-sm bg-white border border-[#a2a9b1] rounded leading-relaxed"
                />
              </div>
            ))}
          </div>

          <div className="space-y-2 pt-2 border-t border-[#eaecf0]">
            <div className="flex items-center justify-between">
              <span className="font-bold">المراجع والمصادر</span>
              <button
                type="button"
                onClick={() =>
                  setReferences([...references, { id: references.length + 1, text: '' }])
                }
                className="inline-flex items-center gap-1 text-[#3366cc] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة مرجع</span>
              </button>
            </div>
            {references.map((refItem, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="font-mono-tabular text-[#54595d] w-7">[{idx + 1}]</span>
                <input
                  type="text"
                  value={refItem.text}
                  onChange={(e) => {
                    const next = [...references];
                    next[idx] = { id: idx + 1, text: e.target.value };
                    setReferences(next);
                  }}
                  className="flex-1 p-1.5 border border-[#a2a9b1] rounded"
                />
                <button
                  type="button"
                  onClick={() => setReferences(references.filter((_, i) => i !== idx))}
                  className="p-1 text-[#54595d] hover:text-[#d33] cursor-pointer"
                  aria-label="حذف المرجع"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* توثيق المساهمة */}
        <div className="border border-[#a2a9b1] rounded-md p-4 bg-[#f8f9fa] space-y-4">
          <h3 className="font-bold text-sm text-[#202122] border-b border-[#eaecf0] pb-2">
            3. توثيق المساهمة وإرسالها للمراجعة
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="edit-author" className="block font-bold mb-1">
                اسم المساهم / الباحث
              </label>
              <input
                id="edit-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder={isAdminSession ? activeMemberName : 'مثال: د. سامان الفيلي'}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
              />
            </div>
            <div>
              <label htmlFor="edit-reason" className="block font-bold mb-1">
                ملخص التعديل وسبب الإضافة *
              </label>
              <input
                id="edit-reason"
                type="text"
                required
                value={editSummary}
                onChange={(e) => setEditSummary(e.target.value)}
                placeholder="مثال: إضافة مصدر تاريخي وتحديث البيانات"
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
              />
            </div>
          </div>

          <label className="flex items-start gap-2.5 text-xs text-[#613900] bg-[#fef9e7] border border-[#e2c98d] p-3 rounded cursor-pointer">
            <input
              type="checkbox"
              checked={isStubFlag}
              onChange={(e) => setIsStubFlag(e.target.checked)}
              className="mt-0.5 rounded border-[#c7a75b] text-[#ac6600]"
            />
            <span>
              <strong className="inline-flex items-center gap-1">
                <Sprout className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
                <span>وسم هذه المقالة كـ «بذرة» (مقالة قصيرة غير مكتملة)</span>
              </strong>
              <span className="block text-[11px] text-[#7a4b00] mt-0.5">
                أبقِ هذا الخيار مفعّلاً إذا كانت المقالة لا تزال بحاجة لمزيد من الإثراء، أو أزل التحديد إذا أصبحت المقالة مكتملة وشاملة.
              </span>
            </span>
          </label>

          {isAdminSession && (
            <label className="inline-flex items-center gap-2 text-xs text-[#202122] cursor-pointer">
              <input
                type="checkbox"
                checked={publishDirectly}
                onChange={(e) => setPublishDirectly(e.target.checked)}
                className="rounded border-[#a2a9b1] text-[#14866d]"
              />
              <span>اعتماد ونشر مباشرة بتوقيعي ({activeMemberName}) دون قائمة الانتظار</span>
            </label>
          )}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={!isSignedIn}
              className="px-5 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-sm rounded inline-flex items-center gap-2 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>
                {isAdminSession && (publishDirectly || !settings.requireMemberApproval)
                  ? 'نشر التعديل مباشرة'
                  : 'إرسال المساهمة لموافقة الأعضاء'}
              </span>
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-white hover:bg-gray-100 text-[#202122] border border-[#a2a9b1] text-sm rounded cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

/* ---------------- تبويب تاريخ المراجعات ---------------- */

function HistoryAndPendingTab({
  article,
  pendingForArticle,
  isAdminSession,
  activeMemberName,
  onApproveRevision,
  onRejectRevision,
  onRollbackRevision
}: {
  article: Article;
  pendingForArticle: PendingRevision[];
  isAdminSession: boolean;
  activeMemberName: string;
  onApproveRevision: (revisionId: string) => void;
  onRejectRevision: (revisionId: string, reason: string) => void;
  onRollbackRevision?: (
    articleId: string,
    snapshot: ArticleSnapshot,
    revisionLabel: string
  ) => void;
}) {
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const reversedHistory = useMemo(() => [...article.history].reverse(), [article.history]);

  return (
    <div className="space-y-8">
      <div className="border border-amber-300 rounded-md overflow-hidden bg-white">
        <div className="bg-amber-50 px-4 py-3 border-b border-amber-200 flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-bold text-sm text-amber-950">
            المساهمات المعلقة على هذه الصفحة (تحت إشراف الأعضاء)
          </h3>
          {!isAdminSession && (
            <span className="text-[11px] text-amber-900">
              تتم المراجعة والاعتماد من قبل هيئة الإشراف
            </span>
          )}
        </div>

        {pendingForArticle.length === 0 ? (
          <div className="p-6 text-center text-xs text-[#54595d]">
            لا توجد مساهمات معلقة حالياً على هذه الصفحة.
          </div>
        ) : (
          <div className="divide-y divide-[#eaecf0]">
            {pendingForArticle.map((rev) => {
              const diffs = buildDiffComparison(rev.originalData, rev.proposedData).filter(
                (d) => d.hasChanges
              );
              return (
                <div key={rev.id} className="p-4 space-y-3 bg-amber-50/20">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-amber-100 text-amber-900 font-bold rounded border border-amber-300">
                        مقترح مساهمة
                      </span>
                      <span className="font-bold text-[#202122]">{rev.author}</span>
                      <span className="font-mono-tabular text-[#54595d]">({rev.submittedAt})</span>
                    </div>
                    <div className="text-[#202122] bg-[#f8f9fa] px-2.5 py-1 rounded border border-[#eaecf0]">
                      <strong>الملخص:</strong> {rev.summary}
                    </div>
                  </div>

                  {sanitizeImageUrl(rev.proposedData.imageUrl) && (
                    <div className="bg-white border border-[#eaecf0] rounded p-2.5 flex items-center gap-3 text-xs">
                      <div className="w-14 h-14 rounded border border-[#a2a9b1] bg-[#f8f9fa] overflow-hidden flex items-center justify-center shrink-0">
                        <SmartExternalImage
                          imageUrl={rev.proposedData.imageUrl}
                          alt="معاينة الصورة المقترحة"
                          className="w-full h-full object-cover block"
                          fallback={
                            <ImageIcon className="w-5 h-5 text-[#a2a9b1]" aria-hidden="true" />
                          }
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[#202122]">الصورة المقترحة عبر الرابط:</div>
                        <div className="text-[#54595d] truncate font-mono-tabular" dir="ltr">
                          {sanitizeImageUrl(rev.proposedData.imageUrl)}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="bg-white border border-[#a2a9b1] rounded p-3 text-xs space-y-3">
                    {diffs.map((d) => (
                      <div key={d.key} className="space-y-1">
                        <div className="font-bold text-[#3366cc]">{d.label}</div>
                        <div className="bg-[#f8f9fa] p-2.5 rounded border border-[#eaecf0] whitespace-pre-wrap leading-relaxed">
                          {d.tokens.map((tok, i) =>
                            tok.type === 'added' ? (
                              <ins key={i} className="diff-ins">
                                {tok.text}
                              </ins>
                            ) : tok.type === 'removed' ? (
                              <del key={i} className="diff-del">
                                {tok.text}
                              </del>
                            ) : (
                              <span key={i}>{tok.text}</span>
                            )
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {isAdminSession ? (
                    <div className="space-y-3 pt-2 border-t border-[#eaecf0]">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onApproveRevision(rev.id)}
                          className="px-3.5 py-1.5 bg-[#14866d] hover:bg-emerald-800 text-white font-bold text-xs rounded flex items-center gap-1.5 cursor-pointer"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>تأكيد الموافقة والنشر باسم ({activeMemberName})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRejectingId(rejectingId === rev.id ? null : rev.id);
                            setReasonError('');
                          }}
                          className="px-3.5 py-1.5 bg-white hover:bg-red-50 text-[#d33] border border-red-300 font-bold text-xs rounded flex items-center gap-1.5 cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                          <span>رفض</span>
                        </button>
                      </div>

                      {rejectingId === rev.id && (
                        <div className="bg-red-50/50 border border-red-200 rounded p-3 space-y-2 text-xs">
                          <textarea
                            rows={2}
                            value={reason}
                            onChange={(e) => {
                              setReason(e.target.value);
                              setReasonError('');
                            }}
                            placeholder="اذكر سبب الرفض..."
                            className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
                          />
                          {reasonError && (
                            <p className="text-[#d33] flex items-center gap-1">
                              <AlertCircle className="w-3.5 h-3.5" />
                              <span>{reasonError}</span>
                            </p>
                          )}
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRejectingId(null)}
                              className="px-2.5 py-1 text-[#54595d] cursor-pointer"
                            >
                              إلغاء
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (!reason.trim()) {
                                  setReasonError('يرجى إدخال سبب الرفض.');
                                  return;
                                }
                                onRejectRevision(rev.id, reason.trim());
                                setRejectingId(null);
                                setReason('');
                              }}
                              className="px-3 py-1 bg-[#d33] text-white font-bold rounded cursor-pointer"
                            >
                              تأكيد الرفض
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-[11px] text-amber-900">
                      بانتظار موافقة أحد الأعضاء المشرفين: {article.designatedApprovers.join(' أو ')}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* سجل النسخ المعتمدة */}
      <div className="border border-[#eaecf0] rounded-md overflow-hidden bg-white">
        <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] flex items-center justify-between">
          <h3 className="font-bold text-sm text-[#202122]">
            سجل المراجعات المعتمدة ({article.history.length})
          </h3>
          <span className="text-xs text-[#54595d]">من الأحدث إلى الأقدم</span>
        </div>
        <div className="divide-y divide-[#eaecf0] text-xs">
          {reversedHistory.map((rev, idx) => {
            const byteSize = computeSnapshotByteSize(rev.snapshot);
            const prevRev = reversedHistory[idx + 1];
            const deltaBytes = prevRev
              ? byteSize - computeSnapshotByteSize(prevRev.snapshot)
              : byteSize;
            const deltaLabel = formatByteDelta(deltaBytes);
            const deltaToneClass =
              deltaBytes > 0
                ? 'text-[#14866d]'
                : deltaBytes < 0
                  ? 'text-[#ba0000]'
                  : 'text-[#54595d]';

            return (
              <div
                key={rev.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular text-[11px] text-[#54595d]">
                    {rev.timestamp}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-xs font-bold border ${
                      idx === 0
                        ? 'bg-emerald-50 border-emerald-200 text-[#14866d]'
                        : 'bg-[#f8f9fa] border-[#eaecf0] text-[#54595d]'
                    }`}
                  >
                    {idx === 0 ? 'النسخة المعتمدة الحالية' : 'نسخة سابقة'}
                  </span>
                  <span className="font-mono-tabular text-[11px] text-[#54595d]">
                    ({byteSize.toLocaleString('en-US')} بايت
                    <span className={`mx-1 font-bold ${deltaToneClass}`}>{deltaLabel}</span>)
                  </span>
                  <span>
                    المساهم: <strong className="text-[#3366cc]">{rev.author}</strong>
                  </span>
                  {rev.approver && (
                    <>
                      <span>·</span>
                      <span>
                        اعتماد: <strong>{rev.approver}</strong>
                      </span>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[#54595d]">«{rev.summary}»</span>
                  {isAdminSession && idx > 0 && onRollbackRevision && (
                    <button
                      type="button"
                      onClick={() =>
                        onRollbackRevision(article.id, rev.snapshot, rev.timestamp)
                      }
                      className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded-xs text-[11px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      استرجاع هذه النسخة
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------------- تبويب تحكم الصفحة المستقلة (Per-Page Control Panel) ---------------- */

function PageControlTab({
  article,
  members,
  isAdminSession,
  settings,
  canDeleteArticle,
  onOpenPlaceOnMap,
  onSaveControls,
  onDeleteArticle
}: {
  article: Article;
  members: MemberAccount[];
  isAdminSession: boolean;
  settings: SystemSettings;
  canDeleteArticle: boolean;
  onOpenPlaceOnMap?: (articleId: string) => void;
  onSaveControls: (payload: {
    portal: WikiPortal;
    protectionLevel: ProtectionLevel;
    designatedApprovers: string[];
    imageUrl: string;
    imageCaption: string;
    categories: string[];
    subcategories: string[];
    isStub: boolean;
    historicalEra?: string;
    historicalAdminDivision?: string;
    coordinates?: string;
    geographicLocation?: string;
    administrativeRegion?: string;
  }) => void;
  onDeleteArticle: () => void;
}) {
  const [portal, setPortal] = useState<WikiPortal>(article.portal);
  const [protectionLevel, setProtectionLevel] = useState<ProtectionLevel>(
    article.protectionLevel
  );
  const [approvers, setApprovers] = useState<string[]>(article.designatedApprovers);
  const [selectedMemberToAdd, setSelectedMemberToAdd] = useState<string>(
    members[0]?.name ?? ''
  );
  const [customApprover, setCustomApprover] = useState('');
  const [imageUrl, setImageUrl] = useState(article.imageUrl ?? '');
  const [imageCaption, setImageCaption] = useState(article.imageCaption ?? '');
  const [categoriesText, setCategoriesText] = useState(article.categories.join('، '));
  const [subcategoriesText, setSubcategoriesText] = useState(() =>
    getEffectiveSubcategories(article).join('، ')
  );
  const [isStubFlag, setIsStubFlag] = useState<boolean>(
    () => evaluateArticleStubStatus(article).isStub
  );
  const [historicalEra, setHistoricalEra] = useState(article.historicalEra ?? '');
  const [historicalAdminDivision, setHistoricalAdminDivision] = useState(
    article.historicalAdminDivision ?? ''
  );
  const [coordinates, setCoordinates] = useState(article.coordinates ?? '');
  const [geographicLocation, setGeographicLocation] = useState(
    article.geographicLocation?.trim() ||
      (inferArticleType(article) === 'place' ? article.birthplace : '')
  );
  const [administrativeRegion, setAdministrativeRegion] = useState(
    article.administrativeRegion ?? ''
  );
  const [autoGeoHint, setAutoGeoHint] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');
  const [imgStatus, setImgStatus] = useState<ImageLoadStatus>('idle');

  const ctrlStubEval = useMemo(() => evaluateArticleStubStatus(article), [article]);

  useEffect(() => {
    setPortal(article.portal);
    setProtectionLevel(article.protectionLevel);
    setApprovers(article.designatedApprovers);
    setImageUrl(article.imageUrl ?? '');
    setImageCaption(article.imageCaption ?? '');
    setCategoriesText(article.categories.join('، '));
    setSubcategoriesText(getEffectiveSubcategories(article).join('، '));
    setIsStubFlag(evaluateArticleStubStatus(article).isStub);
    setHistoricalEra(article.historicalEra ?? '');
    setHistoricalAdminDivision(article.historicalAdminDivision ?? '');
    setCoordinates(article.coordinates ?? '');
    setGeographicLocation(
      article.geographicLocation?.trim() ||
        (inferArticleType(article) === 'place' ? article.birthplace : '')
    );
    setAdministrativeRegion(article.administrativeRegion ?? '');
    setAutoGeoHint('');
  }, [
    article.id,
    article.portal,
    article.protectionLevel,
    article.designatedApprovers,
    article.imageUrl,
    article.imageCaption,
    article.categories,
    article.subcategories,
    article.isStub,
    article.historicalEra,
    article.historicalAdminDivision,
    article.coordinates,
    article.geographicLocation,
    article.administrativeRegion,
    article.birthplace,
    article.articleType
  ]);

  const isPlaceControlled =
    portal === 'المدن والمعالم والأسواق' || isPlacePortalArticle(article);

  const parsedCoords = useMemo(() => parseGeoCoordinates(coordinates), [coordinates]);

  const previewGeoProfile = useMemo(
    () =>
      resolvePlaceGeoProfile({
        ...article,
        portal,
        historicalEra: historicalEra.trim(),
        historicalAdminDivision: historicalAdminDivision.trim(),
        coordinates: coordinates.trim(),
        geographicLocation: geographicLocation.trim(),
        administrativeRegion: administrativeRegion.trim()
      }),
    [
      article,
      portal,
      historicalEra,
      historicalAdminDivision,
      coordinates,
      geographicLocation,
      administrativeRegion
    ]
  );

  const handleAutoSuggestGeo = () => {
    const suggestion = suggestPlaceGeoDefaults({
      id: article.id,
      name: article.name,
      geographicLocation,
      administrativeRegion,
      historicalAdminDivision,
      historicalEra
    });
    if (!historicalEra.trim()) {
      setHistoricalEra(suggestion.historicalEra);
    }
    if (!historicalAdminDivision.trim()) {
      setHistoricalAdminDivision(suggestion.historicalAdminDivision);
    }
    setCoordinates(suggestion.coordinatesText);
    setAutoGeoHint(
      `تم ربط الموقع تلقائياً بإحداثيات (${suggestion.coordinatesText}) ضمن «${
        historicalAdminDivision.trim() || suggestion.historicalAdminDivision
      }».`
    );
    if (error) setError('');
  };

  const handleSelectDivisionPreset = (division: string) => {
    setHistoricalAdminDivision(division);
    const suggestion = suggestPlaceGeoDefaults({
      id: article.id,
      name: article.name,
      geographicLocation,
      administrativeRegion,
      historicalAdminDivision: division,
      historicalEra
    });
    if (!coordinates.trim()) {
      setCoordinates(suggestion.coordinatesText);
      setAutoGeoHint(
        `تم تحديث التقسيم الإداري التاريخي وربط الإحداثيات تلقائياً بـ (${suggestion.coordinatesText}).`
      );
    } else {
      setAutoGeoHint(`تم تحديد التقسيم الإداري التاريخي: «${division}».`);
    }
    if (error) setError('');
  };

  const imageValidation = useMemo(() => validateImageUrl(imageUrl), [imageUrl]);
  const safeImg = settings.allowImageUrls
    ? imageValidation.sanitized
    : sanitizeImageUrl(article.imageUrl);

  const selectedCtrlSubcats = subcategoriesText
    .split(/[،,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const toggleCtrlSubcategory = (sub: string) => {
    const exists = selectedCtrlSubcats.includes(sub);
    const next = exists
      ? selectedCtrlSubcats.filter((item) => item !== sub)
      : [...selectedCtrlSubcats, sub];
    setSubcategoriesText(next.join('، '));
  };

  const handleAddApprover = (nameToAdd: string) => {
    const trimmed = nameToAdd.trim();
    if (!trimmed || approvers.includes(trimmed)) return;
    setApprovers([...approvers, trimmed]);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (settings.allowImageUrls && !imageValidation.valid) {
      setError(
        imageValidation.error ??
          'رابط الصورة غير صالح. يجب أن يبدأ بـ https:// أو http://.'
      );
      return;
    }
    if (isPlaceControlled && coordinates.trim() && !parsedCoords) {
      setError(
        'صيغة الإحداثيات الجغرافية غير صالحة. استخدم مثالاً مثل: 34.3483° N, 45.3906° E أو 34.3483, 45.3906'
      );
      return;
    }
    const cats = categoriesText
      .split(/[،,]/)
      .map((c) => c.trim())
      .filter(Boolean);

    const subcats = Array.from(
      new Set(
        subcategoriesText
          .split(/[،,]/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 20);

    const placeControlPayload = isPlaceControlled
      ? {
          historicalEra: historicalEra.trim() || previewGeoProfile.historicalEra,
          historicalAdminDivision:
            historicalAdminDivision.trim() || previewGeoProfile.historicalAdminDivision,
          coordinates: coordinates.trim() || previewGeoProfile.coordinatesText,
          geographicLocation: geographicLocation.trim(),
          administrativeRegion: administrativeRegion.trim()
        }
      : {};

    onSaveControls({
      portal,
      protectionLevel,
      designatedApprovers:
        approvers.length > 0 ? approvers : [members[0]?.name ?? 'هيئة التحرير'],
      imageUrl: safeImg,
      imageCaption: imageCaption.trim(),
      categories: cats.length > 0 ? cats : [article.field],
      subcategories: subcats,
      isStub: isStubFlag,
      ...placeControlPayload
    });
    setError('');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[#eaecf0] pb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="wiki-title text-2xl font-bold text-[#202122] flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#3366cc]" aria-hidden="true" />
            <span>بطاقة تحكم صفحة: {article.name}</span>
          </h2>
          <p className="text-xs text-[#54595d] mt-1">
            التحكم المستقل بهذه الصفحة: البوابة، التصنيف التاريخي والجغرافي والربط بخرائط الموقع، مستوى الحماية، الأعضاء المشرفون، وصورة الصفحة عبر رابط.
          </p>
        </div>
      </div>

      {!isAdminSession && (
        <div className="p-3 bg-[#f8f9fa] border border-[#a2a9b1] rounded text-xs text-[#54595d]">
          تُعرض إعدادات الحماية والإشراف الخاصة بهذه الصفحة في وضع القراءة العامة. تُجرى التعديلات الإدارية من قبل المشرفين المعتمدين، ويمكن للزوار اقتراح التعديلات عبر تبويب <strong>«اقترح تعديلاً»</strong>.
        </div>
      )}

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-[#d33] text-xs rounded">
          {error}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5 text-xs">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* مستوى الحماية والبوابة */}
          <div className="border border-[#eaecf0] rounded p-4 bg-[#f8f9fa] space-y-3">
            <div className="font-bold text-sm text-[#202122] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
              <span>البوابة ونظام حماية الصفحة</span>
            </div>

            <div>
              <label htmlFor="ctrl-portal" className="block font-semibold mb-1">
                البوابة المنتمية إليها الصفحة
              </label>
              <select
                id="ctrl-portal"
                disabled={!isAdminSession}
                value={portal}
                onChange={(e) => setPortal(e.target.value as WikiPortal)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded disabled:opacity-70"
              >
                {WIKI_PORTALS.map((p) => (
                  <option key={p.id} value={p.id}>
                    بوابة {p.shortLabel}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="ctrl-protection" className="block font-semibold mb-1">
                مستوى الحماية والمراجعة
              </label>
              <select
                id="ctrl-protection"
                disabled={!isAdminSession}
                value={protectionLevel}
                onChange={(e) => setProtectionLevel(e.target.value as ProtectionLevel)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded disabled:opacity-70"
              >
                <option value="semi-protected">
                  محمية جزئياً — المساهمات تتطلب موافقة الأعضاء المشرفين
                </option>
                <option value="strict-review">
                  مراجعة مشددة — توثيق المصادر إلزامي قبل الاعتماد
                </option>
                <option value="open">مساهمة مفتوحة مع تسجيل المراجعات</option>
              </select>
            </div>

            <div>
              <label htmlFor="ctrl-cats" className="block font-semibold mb-1">
                التصنيفات الرئيسية المرتبطة بالصفحة (مفصولة بفاصلة)
              </label>
              <input
                id="ctrl-cats"
                type="text"
                disabled={!isAdminSession}
                value={categoriesText}
                onChange={(e) => setCategoriesText(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded disabled:opacity-70"
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="ctrl-subcats" className="block font-semibold">
                التصنيفات الفرعية (مفصولة بفاصلة)
              </label>
              <input
                id="ctrl-subcats"
                type="text"
                disabled={!isAdminSession}
                value={subcategoriesText}
                onChange={(e) => setSubcategoriesText(e.target.value)}
                placeholder="مثال: شعراء وأدباء، أعلام خانقين..."
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded disabled:opacity-70"
              />
              {isAdminSession && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {PORTAL_SUBCATEGORY_SUGGESTIONS[portal].map((sub) => {
                    const active = selectedCtrlSubcats.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleCtrlSubcategory(sub)}
                        className={`px-2 py-0.5 text-[11px] rounded border transition cursor-pointer ${
                          active
                            ? 'bg-[#e8f5f1] text-[#14866d] border-[#14866d] font-bold'
                            : 'bg-white text-[#54595d] border-[#c8ccd1] hover:border-[#14866d] hover:text-[#14866d]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {sub}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-[#eaecf0]">
              <label className="flex items-start gap-2.5 p-2.5 rounded border border-[#e2c98d] bg-[#fef9e7] cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!isAdminSession}
                  checked={isStubFlag}
                  onChange={(e) => setIsStubFlag(e.target.checked)}
                  className="mt-0.5 rounded border-[#c7a75b] text-[#ac6600] disabled:opacity-60"
                />
                <span className="space-y-0.5">
                  <span className="font-bold text-[#613900] flex items-center gap-1.5">
                    <Sprout className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
                    <span>وسم الصفحة كـ «بذرة» (مقالة قصيرة غير مكتملة)</span>
                  </span>
                  <span className="block text-[11px] text-[#7a4b00] leading-relaxed">
                    الحجم الحالي: {ctrlStubEval.wordCount} كلمة · {ctrlStubEval.sectionCount} قسم ·{' '}
                    {ctrlStubEval.referenceCount} مرجع. عند التفعيل يظهر تنبيه مرئي أعلى المقالة لتشجيع الزوار على إثرائها وتُدرج ضمن فلتر البذور في لوحة التحكم.
                  </span>
                </span>
              </label>
            </div>
          </div>

          {/* الصورة الشخصية عبر رابط */}
          <div className="border border-[#eaecf0] rounded p-4 bg-[#f8f9fa] space-y-3">
            <div className="font-bold text-sm text-[#202122] flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
              <span>صورة الصفحة عبر رابط (Image URL)</span>
            </div>
            <div>
              <label htmlFor="ctrl-img-url" className="block font-semibold mb-1">
                رابط الصورة
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="ctrl-img-url"
                  type="text"
                  inputMode="url"
                  dir="ltr"
                  disabled={!isAdminSession || !settings.allowImageUrls}
                  value={imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="https://example.com/photo.jpg أو رابط Google Drive / Wikimedia"
                  className={`flex-1 p-2 bg-white border rounded disabled:opacity-70 focus:outline-none ${
                    imageUrl.trim() && !imageValidation.valid
                      ? 'border-[#d33] focus:border-[#d33]'
                      : 'border-[#a2a9b1] focus:border-[#3366cc]'
                  }`}
                />
                {isAdminSession && imageUrl && (
                  <button
                    type="button"
                    onClick={() => setImageUrl('')}
                    className="px-2.5 py-2 bg-white hover:bg-gray-100 text-[#54595d] border border-[#a2a9b1] rounded cursor-pointer shrink-0"
                  >
                    مسح
                  </button>
                )}
              </div>
              {imageUrl.trim() && !imageValidation.valid && (
                <p className="text-[11px] text-[#d33] mt-1">{imageValidation.error}</p>
              )}
              {imageValidation.valid && imageValidation.transformedNote && (
                <p className="text-[11px] text-[#3366cc] mt-1">
                  {imageValidation.transformedNote}
                </p>
              )}
            </div>
            <div>
              <label htmlFor="ctrl-img-cap" className="block font-semibold mb-1">
                وصف الصورة أسفل الإطار
              </label>
              <input
                id="ctrl-img-cap"
                type="text"
                disabled={!isAdminSession}
                value={imageCaption}
                onChange={(e) => setImageCaption(e.target.value)}
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded disabled:opacity-70"
              />
            </div>
            <div className="pt-1 flex items-center gap-3">
              <PortraitMedallion
                articleId={article.id}
                initials={article.initials}
                name={article.name}
                tone={article.accentTone}
                imageUrl={safeImg}
                size="md"
                onStatusChange={setImgStatus}
              />
              <div className="text-[11px] leading-relaxed min-w-0">
                {!safeImg ? (
                  <span className="text-[#54595d]">
                    يعرض حالياً الشعار التوثيقي الافتراضي لعدم وجود رابط صورة.
                  </span>
                ) : imgStatus === 'loaded' ? (
                  <span className="text-[#14866d] font-medium">
                    تم تحميل الصورة من الرابط بنجاح وجاهزة للحفظ.
                  </span>
                ) : imgStatus === 'loading' ? (
                  <span className="text-[#54595d]">جارٍ تحميل معاينة الصورة من الرابط...</span>
                ) : (
                  <span className="text-[#ac6600] font-medium">
                    تعذر عرض الصورة من هذا الرابط؛ تأكد أنه رابط صورة مباشر (وليس رابط صفحة ويب) وأن الموقع لا يمنع العرض الخارجي.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* تصنيف المواقع والأماكن الجغرافية والربط التلقائي بخرائط الموقع (بوابة الأماكن) */}
        {isPlaceControlled ? (
          <section className="border border-[#a2a9b1] rounded-xs bg-white overflow-hidden">
            <div className="px-4 py-3 bg-[#f8f9fa] border-b border-[#eaecf0] flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-bold text-sm text-[#202122] flex items-center gap-1.5">
                  <Compass className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
                  <span>
                    تصنيف المواقع والأماكن الجغرافية والربط التلقائي بخرائط الموقع (بوابة الأماكن)
                  </span>
                </div>
                <p className="text-[11px] text-[#54595d] mt-0.5">
                  صنّف هذا الموقع حسب الحقبة الزمنية والتقسيم الإداري التاريخي؛ يُربط الدبوس تلقائياً بخريطة بوابة الأماكن وصندوق معلومات المقالة فور الحفظ.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {isAdminSession && (
                  <button
                    type="button"
                    onClick={handleAutoSuggestGeo}
                    className="px-3 py-1.5 bg-[#e8f5f1] hover:bg-[#d7eee7] text-[#14866d] border border-[#14866d]/50 rounded-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>تحديد تلقائي للخريطة والتصنيف</span>
                  </button>
                )}
                {onOpenPlaceOnMap && (
                  <button
                    type="button"
                    onClick={() => onOpenPlaceOnMap(article.id)}
                    className="px-3 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>عرض في خريطة بوابة الأماكن</span>
                  </button>
                )}
              </div>
            </div>

            <div className="p-4 grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-7 space-y-4">
                {autoGeoHint && (
                  <div className="p-2.5 bg-[#e8f5f1] border border-[#14866d]/40 text-[#0f5e4d] rounded-xs text-[11px]">
                    {autoGeoHint}
                  </div>
                )}

                {/* 1. الحقبة الزمنية */}
                <div className="space-y-2">
                  <label
                    htmlFor="ctrl-place-era"
                    className="block font-bold text-[#202122]"
                  >
                    1. التصنيف حسب الحقبة الزمنية التاريخية
                  </label>
                  <input
                    id="ctrl-place-era"
                    type="text"
                    disabled={!isAdminSession}
                    value={historicalEra}
                    onChange={(e) => setHistoricalEra(e.target.value)}
                    placeholder={`الافتراضي التلقائي: ${previewGeoProfile.historicalEra}`}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs disabled:opacity-70 focus:outline-none focus:border-[#3366cc]"
                  />
                  {isAdminSession && (
                    <div className="flex flex-wrap gap-1.5">
                      {PLACE_HISTORICAL_ERAS.map((era) => {
                        const active = historicalEra.trim() === era;
                        return (
                          <button
                            key={era}
                            type="button"
                            onClick={() => setHistoricalEra(era)}
                            className={`px-2 py-1 text-[11px] rounded-xs border transition cursor-pointer ${
                              active
                                ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                                : 'bg-[#f8f9fa] text-[#202122] border-[#c8ccd1] hover:border-[#3366cc] hover:text-[#3366cc]'
                            }`}
                          >
                            {active ? '✓ ' : ''}
                            {era}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 2. التقسيم الإداري التاريخي */}
                <div className="space-y-2 pt-3 border-t border-[#eaecf0]">
                  <label
                    htmlFor="ctrl-place-division"
                    className="block font-bold text-[#202122] flex items-center gap-1.5"
                  >
                    <Layers className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                    <span>2. التصنيف حسب التقسيم الإداري التاريخي</span>
                  </label>
                  <input
                    id="ctrl-place-division"
                    type="text"
                    disabled={!isAdminSession}
                    value={historicalAdminDivision}
                    onChange={(e) => setHistoricalAdminDivision(e.target.value)}
                    placeholder={`الافتراضي التلقائي: ${previewGeoProfile.historicalAdminDivision}`}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs disabled:opacity-70 focus:outline-none focus:border-[#3366cc]"
                  />
                  {isAdminSession && (
                    <div className="flex flex-wrap gap-1.5">
                      {PLACE_HISTORICAL_ADMIN_DIVISIONS.map((div) => {
                        const active = historicalAdminDivision.trim() === div;
                        return (
                          <button
                            key={div}
                            type="button"
                            onClick={() => handleSelectDivisionPreset(div)}
                            className={`px-2 py-1 text-[11px] rounded-xs border transition cursor-pointer ${
                              active
                                ? 'bg-[#14866d] text-white border-[#14866d] font-bold'
                                : 'bg-[#f8f9fa] text-[#202122] border-[#c8ccd1] hover:border-[#14866d] hover:text-[#14866d]'
                            }`}
                          >
                            {active ? '✓ ' : ''}
                            {div}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. الموقع الجغرافي والإحداثيات */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-[#eaecf0]">
                  <div>
                    <label
                      htmlFor="ctrl-place-location"
                      className="block font-semibold text-[#202122] mb-1"
                    >
                      الموقع الجغرافي
                    </label>
                    <input
                      id="ctrl-place-location"
                      type="text"
                      disabled={!isAdminSession}
                      value={geographicLocation}
                      onChange={(e) => setGeographicLocation(e.target.value)}
                      placeholder="مثال: شرق ديالى على نهر الوند"
                      className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs disabled:opacity-70 focus:outline-none focus:border-[#3366cc]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ctrl-place-region"
                      className="block font-semibold text-[#202122] mb-1"
                    >
                      المحافظة / الإقليم
                    </label>
                    <input
                      id="ctrl-place-region"
                      type="text"
                      disabled={!isAdminSession}
                      value={administrativeRegion}
                      onChange={(e) => setAdministrativeRegion(e.target.value)}
                      placeholder="مثال: محافظة ديالى، العراق"
                      className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs disabled:opacity-70 focus:outline-none focus:border-[#3366cc]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="ctrl-place-coords"
                      className="block font-semibold text-[#202122] mb-1"
                    >
                      الإحداثيات (خط العرض، الطول)
                    </label>
                    <input
                      id="ctrl-place-coords"
                      type="text"
                      dir="ltr"
                      disabled={!isAdminSession}
                      value={coordinates}
                      onChange={(e) => {
                        setCoordinates(e.target.value);
                        if (error) setError('');
                      }}
                      placeholder={previewGeoProfile.coordinatesText}
                      className={`w-full p-2 bg-white border rounded-xs font-mono-tabular disabled:opacity-70 focus:outline-none ${
                        coordinates.trim() && !parsedCoords
                          ? 'border-[#d33] focus:border-[#d33]'
                          : 'border-[#a2a9b1] focus:border-[#3366cc]'
                      }`}
                    />
                  </div>
                </div>

                <div className="text-[11px] text-[#54595d] flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-semibold text-[#202122]">حالة الربط بخريطة الموقع:</span>
                  {coordinates.trim() && !parsedCoords ? (
                    <span className="text-[#d33] font-semibold">
                      صيغة الإحداثيات غير معروفة — يرجى التصحيح أو استخدام التحديد التلقائي.
                    </span>
                  ) : coordinates.trim() ? (
                    <span className="text-[#14866d] font-semibold font-mono-tabular">
                      مربوط بإحداثيات مخصصة ({previewGeoProfile.coordinatesText})
                    </span>
                  ) : (
                    <span className="text-[#3366cc] font-medium">
                      ربط تلقائي عند الحفظ عبر{' '}
                      <span dir="ltr" className="font-mono-tabular inline-block">
                        {previewGeoProfile.coordinatesText}
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="xl:col-span-5">
                <SitePlacesMap
                  compact
                  places={[previewGeoProfile]}
                  selectedArticleId={article.id}
                  highlightedDivision={previewGeoProfile.historicalAdminDivision}
                  title="معاينة الربط التلقائي بخريطة الموقع"
                  subtitle={`${previewGeoProfile.historicalEra} · ${previewGeoProfile.historicalAdminDivision}`}
                  onOpenFullAtlas={onOpenPlaceOnMap}
                />
              </div>
            </div>
          </section>
        ) : (
          isAdminSession && (
            <div className="border border-[#eaecf0] rounded-xs p-3.5 bg-[#f8f9fa] flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#54595d]">
                <strong className="text-[#202122]">تصنيف بوابة الأماكن والخرائط:</strong> لإدراج هذه الصفحة ضمن خريطة «بوابة الأماكن» وتصنيفها حسب الحقبة الزمنية والتقسيم الإداري التاريخي، انقلها إلى بوابة المدن والمعالم والأسواق.
              </div>
              <button
                type="button"
                onClick={() => setPortal('المدن والمعالم والأسواق')}
                className="px-3 py-1.5 bg-white hover:bg-[#e8f5f1] text-[#14866d] border border-[#14866d]/50 rounded-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تفعيل تصنيف بوابة الأماكن والخريطة</span>
              </button>
            </div>
          )
        )}

        {/* الأعضاء المشرفون على الصفحة */}
        <div className="border border-[#eaecf0] rounded p-4 bg-white space-y-3">
          <div className="font-bold text-sm text-[#202122]">
            الأعضاء المشرفون المخصصون لهذه الصفحة
          </div>
          <div className="flex flex-wrap gap-2">
            {approvers.map((app) => (
              <span
                key={app}
                className="inline-flex items-center gap-2 bg-[#f8f9fa] border border-[#a2a9b1] px-2.5 py-1 rounded text-xs"
              >
                <Shield className="w-3.5 h-3.5 text-[#14866d]" />
                <span>{app}</span>
                {isAdminSession && approvers.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setApprovers(approvers.filter((a) => a !== app))}
                    className="text-[#54595d] hover:text-[#d33] cursor-pointer font-bold"
                    title="إزالة من إشراف هذه الصفحة"
                  >
                    ×
                  </button>
                )}
              </span>
            ))}
          </div>

          {isAdminSession && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#eaecf0]">
              <div className="flex items-center gap-2">
                <select
                  value={selectedMemberToAdd}
                  onChange={(e) => setSelectedMemberToAdd(e.target.value)}
                  className="flex-1 p-2 bg-white border border-[#a2a9b1] rounded"
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleAddApprover(selectedMemberToAdd)}
                  className="px-3 py-2 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded font-semibold cursor-pointer whitespace-nowrap"
                >
                  تعيين عضو
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={customApprover}
                  onChange={(e) => setCustomApprover(e.target.value)}
                  placeholder="أو أضف اسم مشرف مخصص..."
                  className="flex-1 p-2 bg-white border border-[#a2a9b1] rounded"
                />
                <button
                  type="button"
                  onClick={() => {
                    handleAddApprover(customApprover);
                    setCustomApprover('');
                  }}
                  className="px-3 py-2 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded font-semibold cursor-pointer whitespace-nowrap"
                >
                  إضافة
                </button>
              </div>
            </div>
          )}
        </div>

        {isAdminSession && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <div>
              {canDeleteArticle &&
                (!confirmDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="px-3 py-2 text-[#d33] hover:bg-red-50 border border-red-200 rounded font-semibold cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف هذه الصفحة</span>
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded">
                    <span className="text-red-900 font-semibold">تأكيد حذف الصفحة نهائياً؟</span>
                    <button
                      type="button"
                      onClick={onDeleteArticle}
                      className="text-[#d33] font-bold hover:underline cursor-pointer"
                    >
                      نعم، احذف
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-[#54595d] cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ))}
            </div>

            <button
              type="submit"
              className="px-5 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold text-sm rounded cursor-pointer"
            >
              حفظ إعدادات تحكم الصفحة
            </button>
          </div>
        )}
      </form>
    </div>
  );
}

/* ---------------- تبويب النقاش ---------------- */

function TalkTab({
  article,
  isAdminSession,
  isSignedIn = true,
  userDisplayName,
  onSignIn,
  activeMemberName,
  onAddMessage
}: {
  article: Article;
  isAdminSession: boolean;
  isSignedIn?: boolean;
  userDisplayName?: string | null;
  onSignIn?: () => void;
  activeMemberName: string;
  onAddMessage: (author: string, topic: string, text: string) => void;
}) {
  const [author, setAuthor] = useState(() => (!isAdminSession && userDisplayName ? userDisplayName : ''));
  const [topic, setTopic] = useState('');
  const [text, setText] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignedIn) {
      setError('يرجى تسجيل الدخول عبر Google أولاً لإضافة ملاحظة توثيقية.');
      return;
    }
    if (text.trim().length < 2) {
      setError('يرجى كتابة نص الملاحظة التوثيقية (حرفان على الأقل).');
      return;
    }
    onAddMessage(
      author.trim() || (isAdminSession ? activeMemberName : userDisplayName || 'باحث زائر'),
      topic.trim() || 'ملاحظة توثيقية',
      text.trim()
    );
    setTopic('');
    setText('');
    setError('');
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#f8f9fa] border border-[#eaecf0] p-4 rounded-md text-xs text-[#54595d]">
        <strong className="text-[#202122] block mb-1">صفحة نقاش المقالة:</strong>
        مساحة مخصصة للباحثين والأعضاء لمناقشة دقة المعلومات والتحقق من الوثائق والمصادر.
      </div>

      {article.talkMessages.length === 0 ? (
        <div className="p-6 text-center text-xs text-[#54595d] border border-[#eaecf0] rounded">
          لا توجد نقاشات مفتوحة حول هذه المقالة حتى الآن.
        </div>
      ) : (
        <div className="space-y-4">
          {article.talkMessages.map((msg) => (
            <div
              key={msg.id}
              className="border border-[#eaecf0] rounded-md p-4 bg-white space-y-2"
            >
              <div className="flex items-center justify-between border-b border-[#eaecf0] pb-2 text-xs">
                <h4 className="font-bold text-[#3366cc] text-sm">
                  {msg.topic || 'ملاحظة توثيقية'}
                </h4>
                <span className="font-mono-tabular text-[#54595d]">{msg.createdAt}</span>
              </div>
              <p className="text-sm text-[#202122] leading-relaxed whitespace-pre-wrap">
                {msg.text}
              </p>
              <div className="text-xs text-[#54595d] pt-1">
                — كاتب الملاحظة: <strong className="text-[#202122]">{msg.author}</strong> (
                {msg.role === 'moderator' ? 'عضو مشرف' : 'باحث / مساهم'})
              </div>
            </div>
          ))}
        </div>
      )}

      {!isSignedIn && onSignIn && (
        <div className="bg-amber-50 border border-amber-300 rounded p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
          <div className="text-amber-950">
            <strong>تسجيل الدخول للمشاركة في النقاش:</strong> يمكنك تصفح جميع النقاشات بحرية، ولإضافة ملاحظة جديدة يرجى تسجيل الدخول بحساب Google الموثق.
          </div>
          <button
            type="button"
            onClick={onSignIn}
            className="px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold rounded cursor-pointer shrink-0"
          >
            تسجيل الدخول عبر Google
          </button>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="border border-[#a2a9b1] rounded-md p-4 bg-[#f8f9fa] space-y-3 text-xs"
      >
        <h4 className="font-bold text-sm text-[#202122]">أضف ملاحظة أو استفساراً توثيقياً</h4>
        {error && (
          <div className="p-2 bg-red-50 border border-red-200 text-[#d33] rounded">
            {error}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label htmlFor="talk-author" className="block font-semibold mb-1">
              الاسم أو الصفة
            </label>
            <input
              id="talk-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder={
                isAdminSession ? activeMemberName : userDisplayName || 'باحث في التراث الفيلي'
              }
              className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
            />
          </div>
          <div>
            <label htmlFor="talk-topic" className="block font-semibold mb-1">
              عنوان الموضوع
            </label>
            <input
              id="talk-topic"
              type="text"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="مثال: توثيق صورة أو مصدر تاريخي"
              className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
            />
          </div>
        </div>
        <div>
          <label htmlFor="talk-content" className="block font-semibold mb-1">
            نص الملاحظة أو المصدر *
          </label>
          <textarea
            id="talk-content"
            rows={3}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              setError('');
            }}
            placeholder="اكتب ملاحظتك التوثيقية هنا..."
            className="w-full p-2 text-sm bg-white border border-[#a2a9b1] rounded"
          />
        </div>
        <button
          type="submit"
          disabled={!isSignedIn}
          className="px-4 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold rounded cursor-pointer"
        >
          نشر في صفحة النقاش
        </button>
      </form>
    </div>
  );
}

export { WikiArticleView } from './WikiArticleView';
export type { WikiArticleViewProps } from './WikiArticleView';

