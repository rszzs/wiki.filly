import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarClock,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  FilePlus2,
  FileWarning,
  Link2,
  Lock,
  MapPin,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Sprout,
  Star,
  User,
  X
} from 'lucide-react';
import {
  Article,
  MediaGalleryItem,
  PORTAL_SUBCATEGORY_SUGGESTIONS,
  PendingRevision,
  WIKI_PORTALS,
  WikiPortal,
  formatPersonLifespan,
  getEffectiveSubcategories,
  getPlaceLocationSummary,
  inferArticleType,
  isEffectiveStub
} from '../types/encyclopedia';
import {
  getAbsoluteUrl,
  getArticlePath,
  getCategoryPath,
  getDirectoryPath,
  getHomePath,
  getPortalPath,
  getSubcategoryPath,
  shouldHandleClientNavigation
} from '../utils/routes';
import { getPortalByWikiName } from '../config/portals';
import { FEYLI_DICTIONARY_METADATA } from '../data/seedData';
import {
  getAllAvailablePlaceEras,
  resolvePlaceGeoProfile
} from '../utils/placeGeoClassifier';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import {
  translateAdminDivision,
  translateCategory,
  translateHistoricalEra,
  translatePortalDescription,
  translatePortalLabel,
  translateSubcategory
} from '../i18n/translations';
import { DictionaryPortalView } from './DictionaryPortalView';
import { stripWikitext } from './CitationText';
import {
  DocumentsPortalView,
  GeographyPortalView,
  HeritageCulturePortalView,
  MartyrsPortalView,
  MediaGalleryPortalView,
  PersonalitiesPortalView,
  TribesPortalView
} from './InteractivePortalModules';
import { PortraitMedallion } from './PortraitMedallion';
import { SpecialPortalsView } from './SpecialPortals';

interface DirectoryViewProps {
  articles: Article[];
  mediaGalleryItems?: MediaGalleryItem[];
  pendingRevisions: PendingRevision[];
  selectedPortal: WikiPortal | 'الكل';
  onSelectPortal: (portal: WikiPortal | 'الكل') => void;
  selectedCategory: string;
  onSelectCategory: (cat: string) => void;
  selectedSubcategory: string;
  onSelectSubcategory: (sub: string) => void;
  isAdminSession: boolean;
  activeMemberName?: string;
  focusedMapArticleId?: string | null;
  onSaveMediaItem?: (
    item: Omit<MediaGalleryItem, 'id'> & { id?: string }
  ) => Promise<void> | void;
  onDeleteMediaItem?: (mediaId: string) => Promise<void> | void;
  onNavigateHome?: () => void;
  onOpenArticle: (id: string) => void;
  onOpenPageControl: (id: string) => void;
  onOpenNewArticle: (opts?: { initialPortal?: WikiPortal }) => void;
}

export function DirectoryView({
  articles,
  mediaGalleryItems = [],
  pendingRevisions,
  selectedPortal,
  onSelectPortal,
  selectedCategory,
  onSelectCategory,
  selectedSubcategory,
  onSelectSubcategory,
  isAdminSession,
  activeMemberName,
  focusedMapArticleId = null,
  onSaveMediaItem,
  onDeleteMediaItem,
  onNavigateHome,
  onOpenArticle,
  onOpenPageControl,
  onOpenNewArticle
}: DirectoryViewProps) {
  const { lang, isEn, isRtl } = useLanguage();
  const BreadcrumbChevron = isRtl ? ChevronLeft : ChevronRight;
  const [copiedPageUrl, setCopiedPageUrl] = useState(false);
  const [portalViewMode, setPortalViewMode] = useState<'interactive' | 'articles'>(
    'interactive'
  );
  const [selectedHistoricalEra, setSelectedHistoricalEra] = useState<string>('الكل');
  const [showCategoryTables, setShowCategoryTables] = useState(false);

  useEffect(() => {
    setPortalViewMode('interactive');
    setSelectedHistoricalEra('الكل');
  }, [selectedPortal]);

  useEffect(() => {
    if (focusedMapArticleId && selectedPortal === 'المدن والمعالم والأسواق') {
      setPortalViewMode('interactive');
      setSelectedHistoricalEra('الكل');
    }
  }, [focusedMapArticleId, selectedPortal]);

  useEffect(() => {
    if (!copiedPageUrl) return;
    const timer = window.setTimeout(() => setCopiedPageUrl(false), 2200);
    return () => window.clearTimeout(timer);
  }, [copiedPageUrl]);

  const portalFilteredArticles = useMemo(() => {
    if (selectedPortal === 'الكل') return articles;
    return articles.filter((a) => a.portal === selectedPortal);
  }, [articles, selectedPortal]);

  const isCitiesPortal = selectedPortal === 'المدن والمعالم والأسواق';
  const hasHistoricalEra = selectedHistoricalEra !== 'الكل';

  const getArticleHistoricalEra = (art: Article): string => {
    const explicitEra = art.historicalEra?.trim();
    if (explicitEra) return explicitEra;
    if (art.portal === 'المدن والمعالم والأسواق' || inferArticleType(art) === 'place') {
      return resolvePlaceGeoProfile(art).historicalEra;
    }
    return '';
  };

  const eraFilteredArticles = useMemo(() => {
    if (!hasHistoricalEra) return portalFilteredArticles;
    return portalFilteredArticles.filter(
      (art) => getArticleHistoricalEra(art) === selectedHistoricalEra
    );
  }, [portalFilteredArticles, hasHistoricalEra, selectedHistoricalEra]);

  const allCategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const art of eraFilteredArticles) {
      for (const cat of art.categories) {
        counts.set(cat, (counts.get(cat) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [eraFilteredArticles]);

  const categoryFilteredArticles = useMemo(() => {
    if (selectedCategory === 'الكل') return eraFilteredArticles;
    return eraFilteredArticles.filter((a) =>
      a.categories.includes(selectedCategory)
    );
  }, [eraFilteredArticles, selectedCategory]);

  const allSubcategories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const art of categoryFilteredArticles) {
      for (const sub of getEffectiveSubcategories(art)) {
        counts.set(sub, (counts.get(sub) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [categoryFilteredArticles]);

  const eraBaseArticles = useMemo(() => {
    let list = portalFilteredArticles;
    if (selectedCategory !== 'الكل') {
      list = list.filter((a) => a.categories.includes(selectedCategory));
    }
    if (selectedSubcategory !== 'الكل') {
      list = list.filter((a) =>
        getEffectiveSubcategories(a).includes(selectedSubcategory)
      );
    }
    return list;
  }, [portalFilteredArticles, selectedCategory, selectedSubcategory]);

  const historicalEraOptions = useMemo(() => {
    if (isCitiesPortal) {
      const eras = getAllAvailablePlaceEras(portalFilteredArticles);
      return eras.map((era) => ({
        era,
        count: eraBaseArticles.filter(
          (art) => getArticleHistoricalEra(art) === era
        ).length
      }));
    }

    const eraSet = new Set<string>();
    for (const art of portalFilteredArticles) {
      const era = getArticleHistoricalEra(art);
      if (era) eraSet.add(era);
    }
    return Array.from(eraSet)
      .map((era) => ({
        era,
        count: eraBaseArticles.filter(
          (art) => getArticleHistoricalEra(art) === era
        ).length
      }))
      .sort((a, b) => b.count - a.count || a.era.localeCompare(b.era, 'ar'));
  }, [isCitiesPortal, portalFilteredArticles, eraBaseArticles]);

  const hasAvailableEras = historicalEraOptions.length > 0;

  const filteredArticles = useMemo(() => {
    if (selectedSubcategory === 'الكل') return categoryFilteredArticles;
    return categoryFilteredArticles.filter((a) =>
      getEffectiveSubcategories(a).includes(selectedSubcategory)
    );
  }, [categoryFilteredArticles, selectedSubcategory]);

  const activePortalMeta = useMemo(
    () => WIKI_PORTALS.find((p) => p.id === selectedPortal),
    [selectedPortal]
  );

  const activePortalConfig = useMemo(
    () => (selectedPortal !== 'الكل' ? getPortalByWikiName(selectedPortal) : undefined),
    [selectedPortal]
  );

  const hasCategory = selectedCategory !== 'الكل' && selectedCategory.trim().length > 0;
  const hasSubcategory =
    selectedSubcategory !== 'الكل' && selectedSubcategory.trim().length > 0;
  const hasAnyActiveFilter = hasCategory || hasSubcategory || hasHistoricalEra;
  const totalScopeArticlesCount =
    selectedPortal === 'الكل' ? articles.length : portalFilteredArticles.length;
  const remainingArticlesCount = filteredArticles.length;
  const remainingArticlesPercent =
    totalScopeArticlesCount > 0
      ? Math.round((remainingArticlesCount / totalScopeArticlesCount) * 100)
      : 0;
  const activeFilterCount =
    (hasCategory ? 1 : 0) + (hasSubcategory ? 1 : 0) + (hasHistoricalEra ? 1 : 0);

  const portalSuggestedSubs = useMemo(() => {
    if (selectedPortal === 'الكل') return [];
    const fromConfig = activePortalConfig?.categories.map((cat) => cat.name) ?? [];
    const fromSuggestions = PORTAL_SUBCATEGORY_SUGGESTIONS[selectedPortal] ?? [];
    if (selectedPortal === 'العشائر والأنساب') {
      return Array.from(new Set([...fromSuggestions, ...fromConfig]));
    }
    if (fromConfig.length > 0) return fromConfig;
    return fromSuggestions;
  }, [activePortalConfig, selectedPortal]);

  const portalSubcategoryCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const sub of portalSuggestedSubs) {
      counts.set(
        sub,
        categoryFilteredArticles.filter((art) =>
          getEffectiveSubcategories(art).includes(sub)
        ).length
      );
    }
    return counts;
  }, [portalSuggestedSubs, categoryFilteredArticles]);

  const resetAllFilters = () => {
    setSelectedHistoricalEra('الكل');
    if (hasCategory) onSelectCategory('الكل');
    if (hasSubcategory) onSelectSubcategory('الكل');
  };
  const isPortalNativeSubcategory =
    hasSubcategory && portalSuggestedSubs.includes(selectedSubcategory);

  const isDictionaryPortalView =
    selectedPortal === 'القاموس والأمثال' &&
    !hasCategory &&
    (!hasSubcategory || isPortalNativeSubcategory);

  const hasStructuredInteractivePortal =
    !hasCategory &&
    (!hasSubcategory || isPortalNativeSubcategory) &&
    (selectedPortal === 'العشائر والأنساب' ||
      selectedPortal === 'المدن والمعالم والأسواق' ||
      selectedPortal === 'الوثائق والقرارات' ||
      selectedPortal === 'بوابة الشهداء' ||
      selectedPortal === 'بوابة الفيديو والصور' ||
      selectedPortal === 'الخط الزمني' ||
      selectedPortal === 'الشخصيات والأعلام' ||
      selectedPortal === 'المقالات والدراسات');

  const showStructuredPortalNow =
    hasStructuredInteractivePortal && portalViewMode === 'interactive';

  const interactivePortalTabLabel = isEn
    ? selectedPortal === 'العشائر والأنساب'
      ? 'Tribal Directory & Geographic Distribution'
      : selectedPortal === 'المدن والمعالم والأسواق'
        ? 'Cities, Bazaars & Geographic Atlas'
        : selectedPortal === 'الوثائق والقرارات'
          ? 'Official Documents & Decrees Archive'
          : selectedPortal === 'بوابة الشهداء'
            ? 'Martyrs Memorial & Registry'
            : selectedPortal === 'بوابة الفيديو والصور'
              ? 'Archival Photo & Video Gallery'
              : selectedPortal === 'الخط الزمني'
                ? 'Interactive Historical Timeline'
                : selectedPortal === 'الشخصيات والأعلام'
                  ? 'Biographical Reference Directory'
                  : 'Heritage, Arts & Studies'
    : selectedPortal === 'العشائر والأنساب'
      ? 'دليل العشائر والتوزيع الجغرافي'
      : selectedPortal === 'المدن والمعالم والأسواق'
        ? 'المدن والأسواق وأطلس الجغرافيا'
        : selectedPortal === 'الوثائق والقرارات'
          ? 'أرشيف الوثائق والقرارات الرسمية'
          : selectedPortal === 'بوابة الشهداء'
            ? 'سجل الشهداء والتضحيات'
            : selectedPortal === 'بوابة الفيديو والصور'
              ? 'معرض الفيديو والصور الأرشيفي'
              : selectedPortal === 'الخط الزمني'
                ? 'الخط الزمني والتوثيق التاريخي'
                : selectedPortal === 'الشخصيات والأعلام'
                  ? 'البطاقات المرجعية للأعلام'
                  : 'التراث والفنون والدراسات';

  const activePortalLabel = activePortalMeta
    ? translatePortalLabel(activePortalMeta.id, lang)
    : '';
  const displaySelectedCategory = translateCategory(selectedCategory, lang);
  const displaySelectedSubcategory = translateSubcategory(selectedSubcategory, lang);
  const displaySelectedEra = translateHistoricalEra(selectedHistoricalEra, lang);

  const dictionaryRelatedArticles = useMemo(
    () =>
      articles.filter(
        (a) =>
          a.portal === 'القاموس والأمثال' ||
          a.id === 'hora-feyli-music-arts' ||
          a.id === 'feyli-heritage-and-arts'
      ),
    [articles]
  );

  const currentCanonicalPath = hasSubcategory
    ? getSubcategoryPath(selectedSubcategory, selectedPortal, selectedCategory)
    : hasCategory
      ? getCategoryPath(selectedCategory, selectedPortal)
      : getPortalPath(selectedPortal);
  const currentAbsoluteUrl = getAbsoluteUrl(currentCanonicalPath);

  const handleCopyCurrentUrl = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(currentAbsoluteUrl);
        setCopiedPageUrl(true);
      }
    } catch {
      setCopiedPageUrl(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* مسار التنقل الهيكلي (SEO Breadcrumb) + نسخ الرابط الدائم للبوابة أو التصنيف */}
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
          {activePortalMeta ? (
            <>
              <li>
                <a
                  href={getPortalPath(activePortalMeta.id)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      setSelectedHistoricalEra('الكل');
                      onSelectPortal(activePortalMeta.id);
                    }
                  }}
                  aria-current={
                    !hasCategory && !hasSubcategory && !hasHistoricalEra ? 'page' : undefined
                  }
                  className={
                    hasCategory || hasSubcategory || hasHistoricalEra
                      ? 'text-[#3366cc] hover:underline'
                      : 'text-[#202122] font-medium'
                  }
                >
                  {isEn ? `${activePortalLabel} Portal` : `بوابة ${activePortalMeta.shortLabel}`}
                </a>
              </li>
              {hasCategory && (
                <>
                  <li aria-hidden="true">
                    <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
                  </li>
                  <li>
                    {hasSubcategory || hasHistoricalEra ? (
                      <a
                        href={getCategoryPath(selectedCategory, activePortalMeta.id)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onSelectCategory(selectedCategory);
                          }
                        }}
                        className="text-[#3366cc] hover:underline"
                      >
                        {isEn ? `Category: ${displaySelectedCategory}` : `تصنيف: ${selectedCategory}`}
                      </a>
                    ) : (
                      <span aria-current="page" className="text-[#202122] font-medium">
                        {isEn ? `Category: ${displaySelectedCategory}` : `تصنيف: ${selectedCategory}`}
                      </span>
                    )}
                  </li>
                </>
              )}
              {hasSubcategory && (
                <>
                  <li aria-hidden="true">
                    <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
                  </li>
                  <li
                    aria-current={!hasHistoricalEra ? 'page' : undefined}
                    className={
                      hasHistoricalEra
                        ? 'text-[#54595d]'
                        : 'text-[#202122] font-medium'
                    }
                  >
                    {isEn
                      ? `Subcategory: ${displaySelectedSubcategory}`
                      : `تصنيف فرعي: ${selectedSubcategory}`}
                  </li>
                </>
              )}
              {hasHistoricalEra && (
                <>
                  <li aria-hidden="true">
                    <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
                  </li>
                  <li aria-current="page" className="text-[#202122] font-medium">
                    {isEn ? `Era: ${displaySelectedEra}` : `الحقبة: ${selectedHistoricalEra}`}
                  </li>
                </>
              )}
            </>
          ) : hasCategory || hasSubcategory || hasHistoricalEra ? (
            <>
              <li>
                <a
                  href={getDirectoryPath()}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      setSelectedHistoricalEra('الكل');
                      onSelectPortal('الكل');
                    }
                  }}
                  className="text-[#3366cc] hover:underline"
                >
                  {isEn ? 'Directory & Portals' : 'الفهرس والبوابات'}
                </a>
              </li>
              {hasCategory && (
                <>
                  <li aria-hidden="true">
                    <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
                  </li>
                  <li>
                    {hasSubcategory || hasHistoricalEra ? (
                      <a
                        href={getCategoryPath(selectedCategory, 'الكل')}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onSelectCategory(selectedCategory);
                          }
                        }}
                        className="text-[#3366cc] hover:underline"
                      >
                        {isEn ? `Category: ${displaySelectedCategory}` : `تصنيف: ${selectedCategory}`}
                      </a>
                    ) : (
                      <span aria-current="page" className="text-[#202122] font-medium">
                        {isEn ? `Category: ${displaySelectedCategory}` : `تصنيف: ${selectedCategory}`}
                      </span>
                    )}
                  </li>
                </>
              )}
              {hasSubcategory && (
                <>
                  <li aria-hidden="true">
                    <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
                  </li>
                  <li
                    aria-current={!hasHistoricalEra ? 'page' : undefined}
                    className={
                      hasHistoricalEra
                        ? 'text-[#54595d]'
                        : 'text-[#202122] font-medium'
                    }
                  >
                    {isEn
                      ? `Subcategory: ${displaySelectedSubcategory}`
                      : `تصنيف فرعي: ${selectedSubcategory}`}
                  </li>
                </>
              )}
              {hasHistoricalEra && (
                <>
                  <li aria-hidden="true">
                    <BreadcrumbChevron className="w-3 h-3 text-[#a2a9b1]" />
                  </li>
                  <li aria-current="page" className="text-[#202122] font-medium">
                    {isEn ? `Era: ${displaySelectedEra}` : `الحقبة: ${selectedHistoricalEra}`}
                  </li>
                </>
              )}
            </>
          ) : (
            <li aria-current="page" className="text-[#202122] font-medium">
              {isEn ? 'Encyclopedia Directory & Portals' : 'دليل المقالات والبوابات'}
            </li>
          )}
        </ol>

        <button
          type="button"
          onClick={handleCopyCurrentUrl}
          className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#54595d] hover:text-[#3366cc] transition cursor-pointer whitespace-nowrap"
          title={isEn ? `Copy permalink: ${currentAbsoluteUrl}` : `نسخ الرابط الدائم: ${currentAbsoluteUrl}`}
        >
          {copiedPageUrl ? (
            <>
              <Check className="w-3 h-3 text-[#14866d]" aria-hidden="true" />
              <span className="text-[#14866d] font-medium">
                {isEn ? 'Link copied' : 'تم نسخ رابط الصفحة'}
              </span>
            </>
          ) : (
            <>
              <Link2 className="w-3 h-3" aria-hidden="true" />
              <span>
                {isEn
                  ? hasSubcategory
                    ? 'Copy subcategory link'
                    : hasCategory
                      ? 'Copy category link'
                      : activePortalMeta
                        ? 'Copy portal link'
                        : 'Copy directory link'
                  : hasSubcategory
                    ? 'نسخ رابط التصنيف الفرعي'
                    : hasCategory
                      ? 'نسخ رابط التصنيف'
                      : activePortalMeta
                        ? 'نسخ رابط البوابة'
                        : 'نسخ رابط الفهرس'}
              </span>
            </>
          )}
        </button>
      </nav>

      <div className="border-b border-[#eaecf0] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="wiki-title text-2xl sm:text-3xl lg:text-4xl font-bold text-[#202122]">
            {isEn
              ? hasSubcategory && hasCategory && activePortalMeta
                ? `${activePortalLabel} — ${displaySelectedCategory} / ${displaySelectedSubcategory}`
                : hasSubcategory && activePortalMeta
                  ? `${activePortalLabel} — ${displaySelectedSubcategory}`
                  : hasSubcategory && hasCategory
                    ? `${displaySelectedCategory} — ${displaySelectedSubcategory}`
                    : hasSubcategory
                      ? `Subcategory: ${displaySelectedSubcategory}`
                      : activePortalMeta && hasCategory
                        ? `${activePortalLabel} — ${displaySelectedCategory}`
                        : activePortalMeta
                          ? activePortalLabel
                          : hasCategory
                            ? `Category: ${displaySelectedCategory}`
                            : 'Wiki Feyli Directory & Portals'
              : hasSubcategory && hasCategory && activePortalMeta
                ? `بوابة ${activePortalMeta.shortLabel} — ${selectedCategory} / ${selectedSubcategory}`
                : hasSubcategory && activePortalMeta
                  ? `بوابة ${activePortalMeta.shortLabel} — تصنيف فرعي: ${selectedSubcategory}`
                  : hasSubcategory && hasCategory
                    ? `${selectedCategory} — تصنيف فرعي: ${selectedSubcategory}`
                    : hasSubcategory
                      ? `تصنيف فرعي: ${selectedSubcategory}`
                      : activePortalMeta && hasCategory
                        ? `بوابة ${activePortalMeta.shortLabel} — تصنيف: ${selectedCategory}`
                        : activePortalMeta
                          ? `بوابة ${activePortalMeta.shortLabel}`
                          : hasCategory
                            ? `تصنيف: ${selectedCategory}`
                            : 'دليل مقالات وبوابات ويكي فيلي'}
          </h1>
          <p className="text-sm text-[#54595d] mt-1">
            {isEn
              ? hasSubcategory
                ? `Documented entries in "${displaySelectedSubcategory}"${
                    hasCategory ? ` under "${displaySelectedCategory}"` : ''
                  }${hasHistoricalEra ? ` — Era: ${displaySelectedEra}` : ''} (${filteredArticles.length} articles).`
                : hasCategory
                  ? `All documented entries in category "${displaySelectedCategory}"${
                      hasHistoricalEra ? ` — Era: ${displaySelectedEra}` : ''
                    } (${filteredArticles.length} articles).`
                  : hasHistoricalEra
                    ? `${
                        isCitiesPortal ? 'Cities & landmarks' : 'Entries'
                      } documented in historical era "${displaySelectedEra}" (${filteredArticles.length} of ${portalFilteredArticles.length}).`
                    : activePortalMeta
                      ? translatePortalDescription(activePortalMeta.id, lang, activePortalMeta.description)
                      : 'Browse all documented Feyli Kurdish biographies, historic cities, tribes, arts, legal decrees, and historical studies.'
              : hasSubcategory
                ? `المقالات الموثقة ضمن التصنيف الفرعي «${selectedSubcategory}»${
                    hasCategory ? ` في تصنيف «${selectedCategory}»` : ''
                  }${hasHistoricalEra ? ` — الحقبة: «${selectedHistoricalEra}»` : ''} (${
                    filteredArticles.length
                  } مقالة).`
                : hasCategory
                  ? `جميع المقالات الموثقة ضمن تصنيف «${selectedCategory}»${
                      hasHistoricalEra ? ` — الحقبة: «${selectedHistoricalEra}»` : ''
                    } (${filteredArticles.length} مقالة).`
                  : hasHistoricalEra
                    ? `${
                        isCitiesPortal ? 'المدن والمعالم' : 'المقالات'
                      } الموثقة ضمن الحقبة التاريخية «${selectedHistoricalEra}» (${filteredArticles.length} مقالة من أصل ${portalFilteredArticles.length}).`
                    : activePortalConfig?.description
                      ? activePortalConfig.description
                      : activePortalMeta
                        ? activePortalMeta.description
                        : 'تصفح جميع المقالات والسير والعشائر والأماكن والفنون والأحداث التاريخية الفيلية الموثقة.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onOpenNewArticle(selectedPortal !== 'الكل' ? { initialPortal: selectedPortal } : undefined)
          }
          className="px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs sm:text-sm font-bold rounded-xs transition inline-flex items-center gap-1.5 cursor-pointer shrink-0 self-start sm:self-auto whitespace-nowrap"
        >
          <FilePlus2 className="w-4 h-4" aria-hidden="true" />
          <span>{isEn ? 'Add New Article' : 'إضافة مقالة جديدة'}</span>
        </button>
      </div>

      {((activePortalMeta && portalSuggestedSubs.length > 0) ||
        isCitiesPortal ||
        (hasAvailableEras && !isDictionaryPortalView && !showStructuredPortalNow) ||
        hasAnyActiveFilter) && (
        <section
          aria-label={
            isEn
              ? 'Advanced filter bar and remaining articles indicator'
              : 'شريط التصفية المتطور ومؤشر المقالات المتبقية'
          }
          className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs text-xs overflow-hidden"
        >
          {/* الصف الأول: تصنيفات البوابة الفرعية بجانب القائمة المنسدلة الموحّدة للحقبة التاريخية */}
          {((activePortalMeta && portalSuggestedSubs.length > 0) ||
            isCitiesPortal ||
            (hasAvailableEras && !isDictionaryPortalView && !showStructuredPortalNow)) && (
            <div className="p-3 sm:px-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              {activePortalMeta && portalSuggestedSubs.length > 0 && (
                <nav
                  aria-label={
                    isEn
                      ? `Subcategories for ${activePortalLabel}`
                      : `التصنيفات الفرعية لبوابة ${activePortalMeta.shortLabel}`
                  }
                  className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap min-w-0 flex-1 pb-0.5 sm:pb-0"
                >
                  <span
                    className={`inline-flex items-center gap-1.5 font-bold text-[#202122] whitespace-nowrap shrink-0 ${
                      isRtl ? 'ml-1' : 'mr-1'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                    <span>
                      {isEn
                        ? isCitiesPortal
                          ? 'Subcategories:'
                          : 'Sections:'
                        : isCitiesPortal
                          ? 'تصنيفات المدن:'
                          : 'أقسام البوابة:'}
                    </span>
                  </span>
                  <a
                    href={getPortalPath(activePortalMeta.id)}
                    onClick={(e) => {
                      if (shouldHandleClientNavigation(e)) {
                        e.preventDefault();
                        onSelectSubcategory('الكل');
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-xs border transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                      !hasSubcategory
                        ? 'bg-[#3366cc] border-[#3366cc] text-white font-bold'
                        : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#3366cc] hover:text-[#3366cc]'
                    }`}
                  >
                    <span>{isEn ? 'All' : 'الكل'}</span>
                    <span
                      className={`font-mono-tabular text-[11px] ${
                        !hasSubcategory ? 'text-white/85' : 'text-[#54595d]'
                      }`}
                    >
                      ({categoryFilteredArticles.length})
                    </span>
                  </a>
                  {portalSuggestedSubs.map((sub) => {
                    const active = selectedSubcategory === sub;
                    const subCount = portalSubcategoryCounts.get(sub) ?? 0;
                    return (
                      <a
                        key={sub}
                        href={getSubcategoryPath(sub, activePortalMeta.id, selectedCategory)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onSelectSubcategory(sub);
                          }
                        }}
                        className={`px-2.5 py-1.5 rounded-xs border transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#14866d] border-[#14866d] text-white font-bold'
                            : 'bg-white border-[#c8ccd1] text-[#14866d] hover:border-[#14866d]'
                        }`}
                      >
                        <span>{translateSubcategory(sub, lang)}</span>
                        <span
                          className={`font-mono-tabular text-[11px] ${
                            active ? 'text-white/85' : 'text-[#54595d]'
                          }`}
                        >
                          ({subCount})
                        </span>
                      </a>
                    );
                  })}
                </nav>
              )}

              {(isCitiesPortal || (hasAvailableEras && !isDictionaryPortalView && !showStructuredPortalNow)) && (
                <div
                  className={`flex items-center gap-2 shrink-0 ${
                    activePortalMeta && portalSuggestedSubs.length > 0
                      ? isRtl
                        ? 'lg:border-r lg:border-[#c8ccd1]/80 lg:pr-4'
                        : 'lg:border-l lg:border-[#c8ccd1]/80 lg:pl-4'
                      : ''
                  }`}
                >
                  <label
                    htmlFor="directory-city-era-filter"
                    className="inline-flex items-center gap-1.5 font-bold text-[#202122] whitespace-nowrap shrink-0"
                  >
                    <CalendarClock className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                    <span>{isEn ? 'Era:' : 'الحقبة:'}</span>
                  </label>
                  <select
                    id="directory-city-era-filter"
                    aria-label={
                      isEn
                        ? 'Filter articles by historical era'
                        : 'تصفية المقالات حسب الحقبة التاريخية'
                    }
                    value={selectedHistoricalEra}
                    onChange={(e) => setSelectedHistoricalEra(e.target.value)}
                    className="flex-1 sm:flex-none min-w-[180px] sm:w-[240px] px-2.5 py-1.5 bg-white border border-[#a2a9b1] rounded-xs text-xs text-[#202122] font-medium focus:outline-none focus:border-[#3366cc]"
                  >
                    <option value="الكل">
                      {isEn
                        ? `All Eras (${eraBaseArticles.length})`
                        : `الكل — جميع الحقب (${eraBaseArticles.length})`}
                    </option>
                    {historicalEraOptions.map(({ era, count }) => (
                      <option key={era} value={era}>
                        {translateHistoricalEra(era, lang)} ({count})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* الصف الثاني: المؤشر البصري لعدد المقالات المتبقية ونسبة التصفية وأدوات إعادة الضبط */}
          <div className="px-3.5 sm:px-4 py-2.5 bg-white border-t border-[#eaecf0] flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
              <div
                aria-live="polite"
                className="flex items-center gap-2.5 text-xs text-[#202122]"
              >
                <span className="font-bold whitespace-nowrap">
                  {isEn ? 'Matching articles:' : 'المقالات المتبقية:'}
                </span>
                <span
                  className={`font-mono-tabular font-bold text-sm ${
                    remainingArticlesCount === 0
                      ? 'text-[#b32424]'
                      : hasAnyActiveFilter
                        ? 'text-[#3366cc]'
                        : 'text-[#14866d]'
                  }`}
                >
                  {remainingArticlesCount}
                </span>
                <span className="font-mono-tabular text-[11px] text-[#54595d]">
                  {isEn
                    ? `of ${totalScopeArticlesCount} (${remainingArticlesPercent}%)`
                    : `من أصل ${totalScopeArticlesCount} (${remainingArticlesPercent}%)`}
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={
                  isEn
                    ? 'Percentage of matching articles after filtering'
                    : 'نسبة المقالات المتبقية بعد التصفية'
                }
                aria-valuenow={remainingArticlesCount}
                aria-valuemin={0}
                aria-valuemax={Math.max(totalScopeArticlesCount, 1)}
                className="w-28 sm:w-36 h-1.5 bg-[#eaecf0] rounded-xs overflow-hidden shrink-0"
                title={
                  isEn
                    ? `Showing ${remainingArticlesCount} of ${totalScopeArticlesCount} articles (${remainingArticlesPercent}%)`
                    : `المتبقي: ${remainingArticlesCount} من أصل ${totalScopeArticlesCount} مقالة (${remainingArticlesPercent}%)`
                }
              >
                <div
                  className={`h-full w-full ${
                    isRtl ? 'origin-right' : 'origin-left'
                  } transition-transform duration-200 ${
                    remainingArticlesCount === 0
                      ? 'bg-[#b32424]'
                      : hasAnyActiveFilter
                        ? 'bg-[#3366cc]'
                        : 'bg-[#14866d]'
                  }`}
                  style={{ transform: `scaleX(${remainingArticlesPercent / 100})` }}
                />
              </div>

              {hasAnyActiveFilter && (
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[#54595d]">
                  <span aria-hidden="true" className="hidden sm:inline text-[#a2a9b1]">
                    |
                  </span>
                  <span className="font-semibold text-[#202122] font-mono-tabular">
                    {isEn ? `Active filters (${activeFilterCount}):` : `فلاتر نشطة (${activeFilterCount}):`}
                  </span>
                  {hasCategory && (
                    <button
                      type="button"
                      onClick={() => onSelectCategory('الكل')}
                      className="inline-flex items-center gap-1 text-[#3366cc] hover:underline font-medium cursor-pointer"
                      title={isEn ? 'Clear category filter' : 'إزالة تصفية التصنيف الرئيسي'}
                    >
                      <span>
                        {isEn ? `Category: ${displaySelectedCategory}` : `التصنيف: ${selectedCategory}`}
                      </span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  {hasCategory && (hasSubcategory || hasHistoricalEra) && (
                    <span aria-hidden="true">·</span>
                  )}
                  {hasSubcategory && (
                    <button
                      type="button"
                      onClick={() => onSelectSubcategory('الكل')}
                      className="inline-flex items-center gap-1 text-[#14866d] hover:underline font-medium cursor-pointer"
                      title={isEn ? 'Clear subcategory filter' : 'إزالة تصفية التصنيف الفرعي'}
                    >
                      <span>
                        {isEn ? `Sub: ${displaySelectedSubcategory}` : `الفرعي: ${selectedSubcategory}`}
                      </span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                  {hasSubcategory && hasHistoricalEra && <span aria-hidden="true">·</span>}
                  {hasHistoricalEra && (
                    <button
                      type="button"
                      onClick={() => setSelectedHistoricalEra('الكل')}
                      className="inline-flex items-center gap-1 text-[#3366cc] hover:underline font-medium cursor-pointer"
                      title={isEn ? 'Clear historical era filter' : 'إزالة تصفية الحقبة التاريخية'}
                    >
                      <span>
                        {isEn ? `Era: ${displaySelectedEra}` : `الحقبة: ${selectedHistoricalEra}`}
                      </span>
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {hasHistoricalEra && showStructuredPortalNow && (
                <button
                  type="button"
                  onClick={() => setPortalViewMode('articles')}
                  className="px-2.5 py-1 bg-[#eaf3ff] hover:bg-[#dcebff] text-[#2a4b8d] border border-[#3366cc]/40 rounded-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BookOpen className="w-3 h-3" aria-hidden="true" />
                  <span>
                    {isEn
                      ? `View Cards (${remainingArticlesCount})`
                      : `عرض البطاقات (${remainingArticlesCount})`}
                  </span>
                </button>
              )}
              {hasAnyActiveFilter && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded-xs font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>{isEn ? 'Reset Filters' : 'إعادة ضبط التصفية'}</span>
                </button>
              )}
            </div>
          </div>

          {/* شريط الوصول السريع للمقالات المطابقة عند تفعيل تصفية الحقبة التاريخية */}
          {hasHistoricalEra && (
            <div className="px-3.5 sm:px-4 py-2 bg-[#f8f9fa] border-t border-[#eaecf0] flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-bold text-[#202122]">
                {isEn
                  ? `Articles matching "${displaySelectedEra}":`
                  : `المقالات المطابقة لحقبة «${selectedHistoricalEra}»:`}
              </span>
              {filteredArticles.length === 0 ? (
                <span className="text-[#54595d]">
                  {isEn
                    ? 'No entries currently match this combination.'
                    : 'لا توجد مقالات مسجلة حالياً ضمن هذا التقاطع.'}
                </span>
              ) : (
                filteredArticles.map((art, idx) => {
                  const locArt = getLocalizedArticle(art, lang);
                  return (
                    <span key={art.id} className="inline-flex items-center gap-2">
                      <a
                        href={getArticlePath(art.id)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onOpenArticle(art.id);
                          }
                        }}
                        className="text-[#3366cc] hover:underline font-semibold"
                      >
                        {locArt.name}
                      </a>
                      {idx < filteredArticles.length - 1 && (
                        <span aria-hidden="true" className="text-[#a2a9b1]">
                          ·
                        </span>
                      )}
                    </span>
                  );
                })
              )}
            </div>
          )}
        </section>
      )}

      {/* شريط البوابات والتصنيفات القابلة للطي */}
      <div className="space-y-3">
        {!isDictionaryPortalView && !showStructuredPortalNow && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setShowCategoryTables((v) => !v)}
              aria-expanded={showCategoryTables}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-xs font-semibold text-[#202122] hover:text-[#3366cc] transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
              <span>
                {isEn
                  ? `Browse by Category & Subcategory (${allCategories.length})`
                  : `تصفح حسب التصنيف الرئيسي والفرعي (${allCategories.length})`}
              </span>
              {showCategoryTables ? (
                <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>

            {showCategoryTables && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-stretch">
          {/* الجدول الأول: التصنيف الرئيسي */}
          <nav
            aria-label={isEn ? 'Main Categories' : 'التصنيفات الرئيسية'}
            className="bg-white border border-[#a2a9b1]/70 rounded overflow-hidden flex flex-col"
          >
            <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-3.5 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#202122]">
                  {isEn ? 'Main Category' : 'التصنيف الرئيسي'}
                </span>
                <span className="font-mono-tabular text-[11px] text-[#54595d]">
                  ({allCategories.length})
                </span>
              </div>
              {selectedCategory !== 'الكل' && (
                <a
                  href={getPortalPath(selectedPortal)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onSelectCategory('الكل');
                    }
                  }}
                  className="text-[11px] font-semibold text-[#3366cc] hover:underline"
                >
                  {isEn ? 'Show all' : 'عرض الكل'}
                </a>
              )}
            </div>

            <div className="max-h-[240px] overflow-y-auto flex-1">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[#f8f9fa] border-b border-[#eaecf0] text-[11px] text-[#54595d]">
                  <tr>
                    <th
                      className={`py-1.5 px-3 font-semibold ${
                        isRtl ? 'text-right' : 'text-left'
                      }`}
                    >
                      {isEn ? 'Category Name' : 'اسم التصنيف'}
                    </th>
                    <th
                      className={`py-1.5 px-3 font-semibold w-20 ${
                        isRtl ? 'text-left' : 'text-right'
                      }`}
                    >
                      {isEn ? 'Articles' : 'المقالات'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaecf0]">
                  <tr
                    className={
                      selectedCategory === 'الكل'
                        ? 'bg-[#eaf3ff]'
                        : 'hover:bg-[#f8f9fa] transition-colors'
                    }
                  >
                    <td className="py-1.5 px-3">
                      <a
                        href={getPortalPath(selectedPortal)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onSelectCategory('الكل');
                          }
                        }}
                        className={`block ${
                          selectedCategory === 'الكل'
                            ? 'text-[#3366cc] font-bold'
                            : 'text-[#202122] hover:text-[#3366cc]'
                        }`}
                      >
                        {isEn ? 'All Main Categories' : 'جميع التصنيفات الرئيسية'}
                      </a>
                    </td>
                    <td
                      className={`py-1.5 px-3 font-mono-tabular text-[11px] text-[#54595d] ${
                        isRtl ? 'text-left' : 'text-right'
                      }`}
                    >
                      {eraFilteredArticles.length}
                    </td>
                  </tr>
                  {allCategories.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="py-4 px-3 text-center text-[11px] text-[#54595d]">
                        {isEn
                          ? 'No main categories in the current scope.'
                          : 'لا توجد تصنيفات رئيسية ضمن النطاق الحالي.'}
                      </td>
                    </tr>
                  ) : (
                    allCategories.map(([cat, count]) => {
                      const isActive = selectedCategory === cat;
                      return (
                        <tr
                          key={cat}
                          className={
                            isActive ? 'bg-[#eaf3ff]' : 'hover:bg-[#f8f9fa] transition-colors'
                          }
                        >
                          <td className="py-1.5 px-3">
                            <a
                              href={getCategoryPath(cat, selectedPortal)}
                              onClick={(e) => {
                                if (shouldHandleClientNavigation(e)) {
                                  e.preventDefault();
                                  onSelectCategory(cat);
                                }
                              }}
                              className={`block ${
                                isActive
                                  ? 'text-[#3366cc] font-bold'
                                  : 'text-[#202122] hover:text-[#3366cc]'
                              }`}
                            >
                              {translateCategory(cat, lang)}
                            </a>
                          </td>
                          <td
                            className={`py-1.5 px-3 font-mono-tabular text-[11px] text-[#54595d] ${
                              isRtl ? 'text-left' : 'text-right'
                            }`}
                          >
                            {count}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </nav>

          {/* الجدول الثاني: التصنيف الفرعي */}
          <nav
            aria-label={isEn ? 'Subcategories' : 'التصنيفات الفرعية'}
            className="bg-white border border-[#a2a9b1]/70 rounded overflow-hidden flex flex-col"
          >
            <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-3.5 py-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-[#14866d]">
                  {isEn ? 'Subcategory' : 'التصنيف الفرعي'}
                </span>
                <span className="font-mono-tabular text-[11px] text-[#54595d]">
                  ({allSubcategories.length})
                </span>
              </div>
              {selectedSubcategory !== 'الكل' && (
                <a
                  href={
                    hasCategory
                      ? getCategoryPath(selectedCategory, selectedPortal)
                      : getPortalPath(selectedPortal)
                  }
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onSelectSubcategory('الكل');
                    }
                  }}
                  className="text-[11px] font-semibold text-[#14866d] hover:underline"
                >
                  {isEn ? 'Show all' : 'عرض الكل'}
                </a>
              )}
            </div>

            <div className="max-h-[240px] overflow-y-auto flex-1">
              <table className="w-full text-xs border-collapse">
                <thead className="sticky top-0 bg-[#f8f9fa] border-b border-[#eaecf0] text-[11px] text-[#54595d]">
                  <tr>
                    <th
                      className={`py-1.5 px-3 font-semibold ${
                        isRtl ? 'text-right' : 'text-left'
                      }`}
                    >
                      {isEn ? 'Subcategory Name' : 'اسم التصنيف الفرعي'}
                    </th>
                    <th
                      className={`py-1.5 px-3 font-semibold w-20 ${
                        isRtl ? 'text-left' : 'text-right'
                      }`}
                    >
                      {isEn ? 'Articles' : 'المقالات'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eaecf0]">
                  <tr
                    className={
                      selectedSubcategory === 'الكل'
                        ? 'bg-[#e8f5f1]'
                        : 'hover:bg-[#f8f9fa] transition-colors'
                    }
                  >
                    <td className="py-1.5 px-3">
                      <a
                        href={
                          hasCategory
                            ? getCategoryPath(selectedCategory, selectedPortal)
                            : getPortalPath(selectedPortal)
                        }
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onSelectSubcategory('الكل');
                          }
                        }}
                        className={`block ${
                          selectedSubcategory === 'الكل'
                            ? 'text-[#14866d] font-bold'
                            : 'text-[#202122] hover:text-[#14866d]'
                        }`}
                      >
                        {isEn ? 'All Subcategories' : 'جميع التصنيفات الفرعية'}
                      </a>
                    </td>
                    <td
                      className={`py-1.5 px-3 font-mono-tabular text-[11px] text-[#54595d] ${
                        isRtl ? 'text-left' : 'text-right'
                      }`}
                    >
                      {categoryFilteredArticles.length}
                    </td>
                  </tr>
                  {allSubcategories.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="py-4 px-3 text-center text-[11px] text-[#54595d]">
                        {isEn
                          ? 'No subcategories in the current scope.'
                          : 'لا توجد تصنيفات فرعية ضمن النطاق الحالي.'}
                      </td>
                    </tr>
                  ) : (
                    allSubcategories.map(([sub, count]) => {
                      const isActive = selectedSubcategory === sub;
                      return (
                        <tr
                          key={sub}
                          className={
                            isActive ? 'bg-[#e8f5f1]' : 'hover:bg-[#f8f9fa] transition-colors'
                          }
                        >
                          <td className="py-1.5 px-3">
                            <a
                              href={getSubcategoryPath(sub, selectedPortal, selectedCategory)}
                              onClick={(e) => {
                                if (shouldHandleClientNavigation(e)) {
                                  e.preventDefault();
                                  onSelectSubcategory(sub);
                                }
                              }}
                              className={`block ${
                                isActive
                                  ? 'text-[#14866d] font-bold'
                                  : 'text-[#202122] hover:text-[#14866d]'
                              }`}
                            >
                              {translateSubcategory(sub, lang)}
                            </a>
                          </td>
                          <td
                            className={`py-1.5 px-3 font-mono-tabular text-[11px] text-[#54595d] ${
                              isRtl ? 'text-left' : 'text-right'
                            }`}
                          >
                            {count}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </nav>
          </div>
            )}
          </div>
        )}

        {/* شريط البوابات — تمرير أفقي سلس على الجوال بدون تكدس */}
        <nav
          aria-label={isEn ? 'Encyclopedia Portals' : 'بوابات الموسوعة'}
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar sm:flex-wrap p-2 bg-[#f8f9fa] border border-[#eaecf0] rounded-xs"
        >
          <a
            href={getDirectoryPath()}
            onClick={(e) => {
              if (shouldHandleClientNavigation(e)) {
                e.preventDefault();
                onSelectPortal('الكل');
              }
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-xs transition whitespace-nowrap shrink-0 ${
              selectedPortal === 'الكل' && !hasCategory && !hasSubcategory
                ? 'bg-[#3366cc] text-white font-bold'
                : 'text-[#202122] hover:bg-[#eaf3ff] hover:text-[#3366cc]'
            }`}
          >
            {isEn ? `All (${articles.length})` : `الكل (${articles.length})`}
          </a>
          {WIKI_PORTALS.map((portal) => {
            const count = articles.filter((a) => a.portal === portal.id).length;
            const countLabel =
              portal.id === 'القاموس والأمثال'
                ? String(FEYLI_DICTIONARY_METADATA.totalWords)
                : portal.id === 'بوابة الفيديو والصور'
                  ? String(mediaGalleryItems.length)
                  : String(count);
            return (
              <a
                key={portal.id}
                href={getPortalPath(portal.id)}
                onClick={(e) => {
                  if (shouldHandleClientNavigation(e)) {
                    e.preventDefault();
                    onSelectPortal(portal.id);
                  }
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-xs transition whitespace-nowrap shrink-0 ${
                  selectedPortal === portal.id
                    ? 'bg-[#3366cc] text-white font-bold'
                    : 'text-[#202122] hover:bg-[#eaf3ff] hover:text-[#3366cc]'
                }`}
              >
                {translatePortalLabel(portal.id, lang)} ({countLabel})
              </a>
            );
          })}
        </nav>
        {hasStructuredInteractivePortal && (
          <div className="flex items-center overflow-x-auto no-scrollbar border-b border-[#eaecf0] pb-2 pt-0.5">
            <div
              role="tablist"
              aria-label={isEn ? 'Portal View Mode' : 'وضع عرض البوابة'}
              className="inline-flex items-center gap-1 p-1 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={portalViewMode === 'interactive'}
                onClick={() => setPortalViewMode('interactive')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap ${
                  portalViewMode === 'interactive'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#202122] hover:bg-white'
                }`}
              >
                {interactivePortalTabLabel}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={portalViewMode === 'articles'}
                onClick={() => setPortalViewMode('articles')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap ${
                  portalViewMode === 'articles'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#202122] hover:bg-white'
                }`}
              >
                {isEn
                  ? `Article Index (${filteredArticles.length})`
                  : `فهرس المقالات (${filteredArticles.length})`}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* البوابات التفاعلية أو قائمة المقالات */}
      {isDictionaryPortalView ? (
        <DictionaryPortalView
          relatedArticles={dictionaryRelatedArticles}
          initialSubcategory={hasSubcategory ? selectedSubcategory : undefined}
          onOpenArticle={onOpenArticle}
        />
      ) : showStructuredPortalNow && selectedPortal === 'العشائر والأنساب' ? (
        <TribesPortalView
          initialSubcategory={hasSubcategory ? selectedSubcategory : undefined}
          onOpenArticle={onOpenArticle}
        />
      ) : showStructuredPortalNow && selectedPortal === 'المدن والمعالم والأسواق' ? (
        <GeographyPortalView
          articles={hasSubcategory ? eraBaseArticles : articles}
          focusedMapArticleId={focusedMapArticleId}
          externalEraFilter={selectedHistoricalEra}
          onChangeEraFilter={setSelectedHistoricalEra}
          isAdminSession={isAdminSession}
          onOpenArticle={onOpenArticle}
          onOpenPageControl={onOpenPageControl}
        />
      ) : showStructuredPortalNow && selectedPortal === 'الوثائق والقرارات' ? (
        <DocumentsPortalView
          articles={articles}
          initialSubcategory={hasSubcategory ? selectedSubcategory : undefined}
          onOpenArticle={onOpenArticle}
        />
      ) : showStructuredPortalNow && selectedPortal === 'بوابة الشهداء' ? (
        <MartyrsPortalView
          articles={articles}
          initialSubcategory={hasSubcategory ? selectedSubcategory : undefined}
          isAdminSession={isAdminSession}
          onOpenArticle={onOpenArticle}
          onOpenNewArticle={onOpenNewArticle}
        />
      ) : showStructuredPortalNow && selectedPortal === 'بوابة الفيديو والصور' ? (
        <MediaGalleryPortalView
          mediaItems={mediaGalleryItems}
          articles={articles}
          initialSubcategory={hasSubcategory ? selectedSubcategory : undefined}
          isAdminSession={isAdminSession}
          activeMemberName={activeMemberName}
          onSaveMediaItem={onSaveMediaItem}
          onDeleteMediaItem={onDeleteMediaItem}
          onOpenArticle={onOpenArticle}
        />
      ) : showStructuredPortalNow && selectedPortal === 'الخط الزمني' ? (
        <SpecialPortalsView
          portalId="timeline"
          initialSubcategory={hasSubcategory ? selectedSubcategory : undefined}
          onOpenArticle={onOpenArticle}
        />
      ) : showStructuredPortalNow && selectedPortal === 'الشخصيات والأعلام' ? (
        <PersonalitiesPortalView articles={articles} onOpenArticle={onOpenArticle} />
      ) : showStructuredPortalNow && selectedPortal === 'المقالات والدراسات' ? (
        <HeritageCulturePortalView
          onOpenArticle={onOpenArticle}
          onSelectPortal={onSelectPortal}
        />
      ) : (
        <div className="space-y-4">

          {filteredArticles.length === 0 ? (
            <div className="p-10 text-center border border-[#eaecf0] rounded-xs bg-[#f8f9fa] space-y-3">
              <div className="font-bold text-sm text-[#202122]">
                {isEn
                  ? 'No articles match the current filters'
                  : 'لا توجد مقالات مطابقة للتصفية الحالية'}
              </div>
              <p className="text-xs text-[#54595d]">
                {hasHistoricalEra
                  ? isEn
                    ? `No entries were found in historical era "${displaySelectedEra}" with the selected category.`
                    : `لم يتم العثور على مقالات ضمن الحقبة التاريخية «${selectedHistoricalEra}» مع التصنيف المحدد.`
                  : isEn
                    ? 'You can contribute the first documented article in this category to enrich Wiki Feyli.'
                    : 'يمكنك المساهمة بتسجيل أول مقالة في هذا التصنيف لإثراء ويكي فيلي.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {(hasHistoricalEra || hasCategory || hasSubcategory) && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="px-4 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] text-xs font-bold rounded-xs inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Reset Filters' : 'إعادة ضبط التصفية'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() =>
                    onOpenNewArticle(selectedPortal !== 'الكل' ? { initialPortal: selectedPortal } : undefined)
                  }
                  className="px-4 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs cursor-pointer"
                >
                  {isEn ? '+ Contribute New Article' : '+ ساهم بمقالة جديدة'}
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredArticles.map((art) => {
            const locArt = getLocalizedArticle(art, lang);
            const pendingCount = pendingRevisions.filter(
              (r) => r.articleId === art.id
            ).length;
            const artType = inferArticleType(art);
            const artHref = getArticlePath(art.id);
            const personLifespan = artType === 'person' ? formatPersonLifespan(art) : '';
            const placeLocation = artType === 'place' ? getPlaceLocationSummary(art) : '';

            return (
              <article
                key={art.id}
                className="bg-white border border-[#a2a9b1] rounded-xs p-4 flex flex-col justify-between gap-4 hover:border-[#3366cc] transition"
              >
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <PortraitMedallion
                      articleId={art.id}
                      initials={art.initials}
                      name={locArt.name}
                      tone={art.accentTone}
                      imageUrl={art.imageUrl}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#14866d]">
                        <a
                          href={getPortalPath(art.portal)}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              onSelectPortal(art.portal);
                            }
                          }}
                          className="hover:underline"
                        >
                          {locArt.portalLabel}
                        </a>
                      </div>
                      <h2 className="wiki-title text-xl font-bold text-[#3366cc] leading-snug">
                        <a
                          href={artHref}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              onOpenArticle(art.id);
                            }
                          }}
                          className={`${isRtl ? 'text-right' : 'text-left'} hover:underline`}
                        >
                          {locArt.name}
                        </a>
                      </h2>
                      <div className="text-xs text-[#54595d] line-clamp-1 mt-0.5">
                        {locArt.subtitle}
                      </div>
                    </div>
                  </div>

                  {/* شريط البيانات المخصص حسب نوع المقال (شخصية / منطقة / موضوع عام) */}
                  <div className="text-xs text-[#54595d] border-y border-[#eaecf0] py-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-[#202122]">{locArt.field}</span>
                    {artType === 'person' && (
                      <>
                        {personLifespan && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 font-mono-tabular">
                              <User className="w-3 h-3 text-[#3366cc]" aria-hidden="true" />
                              {personLifespan}
                            </span>
                          </>
                        )}
                        {locArt.birthplace?.trim() && locArt.birthplace !== 'غير محدد' && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-[150px]">{locArt.birthplace}</span>
                          </>
                        )}
                      </>
                    )}
                    {artType === 'place' && (
                      <>
                        {(isEn ? locArt.birthplace : placeLocation) && (
                          <>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
                              <MapPin className="w-3 h-3 text-[#14866d] shrink-0" aria-hidden="true" />
                              <span className="truncate">
                                {isEn ? locArt.birthplace || placeLocation : placeLocation}
                              </span>
                            </span>
                          </>
                        )}
                        {art.historicalAdminDivision?.trim() && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-[210px] text-[#14866d] font-medium">
                              {translateAdminDivision(art.historicalAdminDivision, lang)}
                            </span>
                          </>
                        )}
                        {(() => {
                          const resolvedEra = getArticleHistoricalEra(art);
                          if (!resolvedEra) return null;
                          const displayEra = translateHistoricalEra(resolvedEra, lang);
                          return (
                            <>
                              <span>·</span>
                              {isCitiesPortal ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedHistoricalEra(resolvedEra)}
                                  className={`truncate max-w-[210px] text-[#3366cc] hover:underline font-medium cursor-pointer ${
                                    isRtl ? 'text-right' : 'text-left'
                                  }`}
                                  title={
                                    isEn
                                      ? `Filter by era: ${displayEra}`
                                      : `تصفية حسب الحقبة: ${resolvedEra}`
                                  }
                                >
                                  {displayEra}
                                </button>
                              ) : (
                                <span className="truncate max-w-[210px] text-[#3366cc] font-medium">
                                  {displayEra}
                                </span>
                              )}
                            </>
                          );
                        })()}
                      </>
                    )}
                    {artType === 'general' && (
                      <>
                        {(art.historicalEra?.trim() || art.activeYears?.trim()) && (
                          <>
                            <span>·</span>
                            <span className="truncate max-w-[200px]">
                              {art.historicalEra?.trim()
                                ? translateHistoricalEra(art.historicalEra, lang)
                                : art.activeYears}
                            </span>
                          </>
                        )}
                      </>
                    )}
                  </div>

                  <p className="text-xs text-[#54595d] leading-relaxed line-clamp-3">
                    {stripWikitext(locArt.summary)}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#eaecf0] flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {pendingCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[#54595d]">
                        <Lock className="w-3 h-3 text-[#3366cc]" aria-hidden="true" />
                        <span>
                          {isEn ? `${pendingCount} pending` : `${pendingCount} معلقة`}
                        </span>
                      </span>
                    )}
                    {art.isFeatured && (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-[#eefaf5] border border-[#9fd5c8] text-[#0e6b57] font-bold text-[10px]"
                        title={
                          isEn
                            ? 'Featured verified article on Wiki Feyli'
                            : 'مقالة متميزة وموثّقة في ويكي فيلي'
                        }
                      >
                        <Star className="w-2.5 h-2.5 text-[#14866d] fill-[#14866d]" aria-hidden="true" />
                        <span>{isEn ? 'Featured' : 'متميزة'}</span>
                      </span>
                    )}
                    {isEffectiveStub(art) && (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-[#fef9e7] border border-[#e2c98d] text-[#8a5300] font-bold text-[10px]"
                        title={
                          isEn
                            ? 'Short stub article needing expansion'
                            : 'مقالة بذرة قصيرة تحتاج إلى إثراء ومساهمة'
                        }
                      >
                        <Sprout className="w-2.5 h-2.5 text-[#ac6600]" aria-hidden="true" />
                        <span>{isEn ? 'Stub' : 'بذرة'}</span>
                      </span>
                    )}
                    {art.needsSources && (
                      <span
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-xs bg-[#fef2f2] border border-[#f2c2c2] text-[#9b1c1c] font-bold text-[10px]"
                        title={
                          isEn
                            ? 'Needs additional reliable citations'
                            : 'بحاجة إلى مصادر ومراجع موثوقة'
                        }
                      >
                        <FileWarning className="w-2.5 h-2.5 text-[#b32424]" aria-hidden="true" />
                        <span>{isEn ? 'Needs sources' : 'بحاجة لمصادر'}</span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isAdminSession && (
                      <button
                        type="button"
                        onClick={() => onOpenPageControl(art.id)}
                        className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] border border-[#a2a9b1] rounded inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        title={isEn ? 'Page Control Panel' : 'لوحة تحكم هذه الصفحة'}
                      >
                        <Settings className="w-3 h-3" aria-hidden="true" />
                        <span>{isEn ? 'Control' : 'تحكم'}</span>
                      </button>
                    )}
                    <a
                      href={artHref}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onOpenArticle(art.id);
                        }
                      }}
                      className="px-3 py-1 bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded inline-flex items-center gap-1 font-medium whitespace-nowrap"
                    >
                      <BookOpen className="w-3 h-3" aria-hidden="true" />
                      <span>{isEn ? 'Read' : 'اقرأ المقالة'}</span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
