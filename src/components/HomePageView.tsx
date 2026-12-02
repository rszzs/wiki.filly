import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookA,
  BookOpen,
  Calendar,
  Clock3,
  Compass,
  Edit3,
  FilePlus2,
  FileText,
  Film,
  Flame,
  Lightbulb,
  MapPin,
  Quote,
  Search,
  Sparkles,
  Users,
  X
} from 'lucide-react';
import { FEYLI_DICTIONARY_METADATA } from '../data/seedData';
import { smartSearchArticles } from '../utils/smartSearch';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import {
  getSiteBrand,
  t3,
  translatePortalDescription,
  translatePortalLabel
} from '../i18n/translations';
import { resolvePreviewThumbnail } from '../utils/previewThumbnails';
import {
  Article,
  HERITAGE_QUOTE_THEMES,
  HeritageQuote,
  HeritageQuoteTheme,
  SystemSettings,
  WIKI_PORTALS,
  WikiPortal
} from '../types/encyclopedia';
import {
  getArticlePath,
  getDirectoryPath,
  getPortalPath,
  shouldHandleClientNavigation
} from '../utils/routes';
import { stripWikitext } from './CitationText';
import { PortraitMedallion } from './PortraitMedallion';

interface HomePageViewProps {
  articles: Article[];
  mediaGalleryCount?: number;
  heritageQuotes: HeritageQuote[];
  settings: SystemSettings;
  isAdminSession?: boolean;
  activeMemberName?: string;
  onSaveHeritageQuote?: (payload: {
    id?: string;
    text: string;
    originalText: string;
    author: string;
    source: string;
    theme: HeritageQuoteTheme;
    isActive: boolean;
    isPinned: boolean;
    scheduledDate: string;
  }) => Promise<boolean> | boolean | Promise<void> | void;
  onOpenArticle: (id: string) => void;
  onSelectPortal: (portal: WikiPortal | 'الكل') => void;
  onSelectPortalSubcategory: (portal: WikiPortal, sub: string) => void;
  onSelectCategory: (cat: string) => void;
  onSelectSubcategory: (sub: string) => void;
  onOpenDirectory: () => void;
  onOpenAbout: () => void;
  onOpenSearch?: (query?: string) => void;
  onOpenNewArticle: (opts?: { initialTitle?: string; initialPortal?: WikiPortal } | string) => void;
}

function selectQuoteOfTheDay(quotes: HeritageQuote[]): HeritageQuote | null {
  const active = quotes.filter((q) => q.isActive !== false);
  const pool = active.length > 0 ? active : quotes;
  if (pool.length === 0) return null;
  const pinned = pool.find((q) => q.isPinned);
  if (pinned) return pinned;

  const now = new Date();
  const daySeed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  return pool[daySeed % pool.length] ?? pool[0];
}

const PORTAL_ICON_MAP: Record<WikiPortal, typeof Users> = {
  'الشخصيات والأعلام': Users,
  'العشائر والأنساب': Compass,
  'المدن والمعالم والأسواق': MapPin,
  'الوثائق والقرارات': FileText,
  'بوابة الشهداء': Flame,
  'القاموس والأمثال': BookA,
  'بوابة الفيديو والصور': Film,
  'الخط الزمني': Calendar,
  'المقالات والدراسات': BookOpen
};

export function HomePageView({
  articles,
  mediaGalleryCount = 0,
  heritageQuotes,
  settings,
  isAdminSession = false,
  onSaveHeritageQuote,
  onOpenArticle,
  onSelectPortal,
  onOpenDirectory,
  onOpenSearch,
  onOpenNewArticle
}: HomePageViewProps) {
  const { lang, isEn, isRtl } = useLanguage();
  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);
  const FlowArrow = isRtl ? ArrowLeft : ArrowRight;

  // Smart search state on Home Page
  const [homeSearchQuery, setHomeSearchQuery] = useState('');
  const trimmedHomeQuery = homeSearchQuery.trim();
  const smartSearch = useMemo(
    () => smartSearchArticles(articles, trimmedHomeQuery, lang, 6),
    [articles, trimmedHomeQuery, lang]
  );

  // Admin modal state for editing Quote of the Day
  const [editingQuote, setEditingQuote] = useState<HeritageQuote | null>(null);
  const [qText, setQText] = useState('');
  const [qOriginalText, setQOriginalText] = useState('');
  const [qAuthor, setQAuthor] = useState('');
  const [qSource, setQSource] = useState('');
  const [qTheme, setQTheme] = useState<HeritageQuoteTheme>('أمثال وحكم');
  const [qIsPinned, setQIsPinned] = useState(false);
  const [isSavingQuote, setIsSavingQuote] = useState(false);

  const quoteOfTheDay = useMemo(() => selectQuoteOfTheDay(heritageQuotes), [heritageQuotes]);

  const portalCounts = useMemo(() => {
    const map = new Map<WikiPortal, number>();
    for (const p of WIKI_PORTALS) map.set(p.id, 0);
    for (const art of articles) {
      map.set(art.portal, (map.get(art.portal) ?? 0) + 1);
    }
    return map;
  }, [articles]);

  // 1. Featured Article (prefer explicit featured flag or flagship article)
  const featuredArticle = useMemo(() => {
    const explicitlyFeatured = articles.find((a) => a.isFeatured && a.imageUrl);
    if (explicitlyFeatured) return explicitlyFeatured;
    const anyFeatured = articles.find((a) => a.isFeatured);
    if (anyFeatured) return anyFeatured;
    return (
      articles.find((a) => a.id === 'feyli-kurds-overview') ??
      articles.find((a) => a.imageUrl) ??
      articles[0] ??
      null
    );
  }, [articles]);

  // 2. Curated Personalities (6 distinct portraits, excluding featured)
  const notablePersonalities = useMemo(() => {
    return articles
      .filter(
        (a) =>
          a.portal === 'الشخصيات والأعلام' &&
          a.id !== featuredArticle?.id
      )
      .slice(0, 6);
  }, [articles, featuredArticle]);

  // 3. Latest Articles & Studies (6 deduplicated entries)
  const latestArticles = useMemo(() => {
    const shownIds = new Set<string>();
    if (featuredArticle) shownIds.add(featuredArticle.id);
    for (const p of notablePersonalities) shownIds.add(p.id);

    return [...articles]
      .filter((a) => !shownIds.has(a.id))
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .slice(0, 6);
  }, [articles, featuredArticle, notablePersonalities]);

  const didYouKnowItems = useMemo(() => {
    if (lang === 'en') {
      return [
        {
          articleId: 'shorja-baghdad-feyli-market',
          text: 'Baghdad’s historic Shorja Market and Al-Kifah Street were major commercial hubs built and shaped by Feyli Kurdish merchants during the 19th and 20th centuries.'
        },
        {
          articleId: 'feyli-language-dictionary',
          text: 'The Feyli Kurdish dialect preserves archaic linguistic roots linking Southern Kurdish communities across Baghdad, Diyala, Wasit, and Ilam.'
        },
        {
          articleId: 'feyli-genocide-judicial-recognition',
          text: 'In November 2010, the Iraqi High Tribunal officially recognized the forced deportation and persecution of Feyli Kurds as a crime of genocide.'
        }
      ];
    }
    if (lang === 'sdh') {
      return [
        {
          articleId: 'shorja-baghdad-feyli-market',
          text: 'بازاڕ شۆرجە و شەقام کیفاح لە بەغدا لە سەدەی نۆزدەهەمەوە ناوەندێگ گرنگ بازرگانی بوون کە بازرگانەیل کورد فیلی بنیادیان نایە.'
        },
        {
          articleId: 'feyli-language-dictionary',
          text: 'شێوەزاری کوردیی خوارگ (فیلی) ڕیشەی کۆن زمانی پاراستووە کە بەغدا و دیالە و واست و ئیلام و ناوچەیل زاگرۆس پێکەوە گرێ دێد.'
        },
        {
          articleId: 'feyli-genocide-judicial-recognition',
          text: 'دادگای باڵای تاوانەیل عێراق لە تشرینی دووەمی ٢٠١٠ وە فەرمی ڕاگەیاند کە کۆچپێکردنی زۆرەملێی کوردەیل فیلی تاوانی جینۆسایدە.'
        }
      ];
    }
    return [
      {
        articleId: 'shorja-baghdad-feyli-market',
        text: 'سوق الشورجة وشارع الكفاح في بغداد شكّلا مركزاً تاريخياً رائداً للتجارة والصناعة التي أسهم في بنائها التجار الكرد الفيليون منذ القرن التاسع عشر.'
      },
      {
        articleId: 'feyli-language-dictionary',
        text: 'اللهجة الكردية الفيلية تحتفظ بجذور لغوية عريقة تربط الامتداد الثقافي والاجتماعي بين بغداد وديالى وواسط وإيلام ومناطق زاغروس.'
      },
      {
        articleId: 'feyli-genocide-judicial-recognition',
        text: 'أصدرت المحكمة الجنائية العراقية العليا في تشرين الثاني 2010 قراراً تاريخياً اعترف رسمياً بأن جرائم التهجير القسري بحق الكرد الفيليين تُعد إبادة جماعية.'
      }
    ];
  }, [lang]);

  const openEditQuoteModal = () => {
    if (!quoteOfTheDay) return;
    setEditingQuote(quoteOfTheDay);
    setQText(quoteOfTheDay.text);
    setQOriginalText(quoteOfTheDay.originalText ?? '');
    setQAuthor(quoteOfTheDay.author ?? '');
    setQSource(quoteOfTheDay.source ?? '');
    setQTheme(quoteOfTheDay.theme);
    setQIsPinned(Boolean(quoteOfTheDay.isPinned));
  };

  const handleQuoteSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!onSaveHeritageQuote || !qText.trim()) return;
    setIsSavingQuote(true);
    try {
      const result = await onSaveHeritageQuote({
        id: editingQuote?.id,
        text: qText.trim(),
        originalText: qOriginalText.trim(),
        author: qAuthor.trim(),
        source: qSource.trim(),
        theme: qTheme,
        isPinned: qIsPinned,
        isActive: true,
        scheduledDate: editingQuote?.scheduledDate ?? ''
      });
      if (result !== false) setEditingQuote(null);
    } finally {
      setIsSavingQuote(false);
    }
  };

  const localizedFeatured = featuredArticle
    ? getLocalizedArticle(featuredArticle, lang)
    : null;

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* 1. Editorial Hero Banner — Clean, single focal entry, zero duplicated link bars */}
      <section className="border-b border-[#eaecf0] pb-7 sm:pb-8">
        <div className="flex flex-col-reverse md:flex-row md:items-start md:justify-between gap-6">
        <div className="max-w-3xl flex-1 min-w-0 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#14866d]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              {t3(
                lang,
                'الموسوعة الحرة لتوثيق تاريخ وتراث وأعلام الكرد الفيليين',
                'موسوعەی ئازاد ئەڕا بەڵگەنامەکردنی مێژوو و کەلەپوور و کەسایەتییەیل کورد فیلی',
                'Free Trilingual Historical & Cultural Archive'
              )}
            </span>
          </div>

          <h1 className="wiki-title text-3xl sm:text-4xl lg:text-[42px] font-bold text-[#202122] leading-[1.2] tracking-tight">
            {t3(
              lang,
              `مرحباً بكم في ${brand.name}`,
              `بەخێر هاتین ئەڕا ${brand.name}`,
              `Welcome to ${brand.name}`
            )}
          </h1>

          <p className="text-sm sm:text-base text-[#54595d] leading-relaxed">
            {t3(
              lang,
              'مرجع موسوعي حر يوثّق السير الذاتية والمدن التاريخية والعشائر والوثائق الرسمية واللهجة والتراث الثقافي للأكراد الفيليين بمصادر معتمدة.',
              'سەرچاوەیەگ موسوعەیی ئازاد ئەڕا بەڵگەنامەکردنی ژیاننامەیل، شارەیل مێژوویی، عەشیرەتەیل، بەڵگەنامە فەرمییەیل و زمان کوردیی خوارگ (فیلی) وە سەرچاوەی باوەڕپێکریای.',
              'An open, peer-reviewed digital archive preserving Feyli Kurdish biographies, historic cities, tribal lineages, legal records, and Southern Kurdish linguistic heritage.'
            )}
          </p>

          {/* Compact unboxed metrics + 2 clear visitor actions */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-[13px] text-[#54595d]">
            <span>
              <strong className="font-mono-tabular text-[#202122] font-bold">{articles.length}</strong>{' '}
              {t3(lang, 'مقالة موثّقة', 'وتار بەڵگەنامەکریای', 'documented articles')}
            </span>
            <span aria-hidden="true" className="text-[#c8ccd1]">·</span>
            <span>
              <strong className="font-mono-tabular text-[#202122] font-bold">{WIKI_PORTALS.length}</strong>{' '}
              {t3(lang, 'بوابات رئيسية', 'دەروازەی سەرەکی', 'thematic portals')}
            </span>
            <span aria-hidden="true" className="text-[#c8ccd1]">·</span>
            <span>
              <strong className="font-mono-tabular text-[#202122] font-bold">
                {FEYLI_DICTIONARY_METADATA.totalWords}
              </strong>{' '}
              {t3(lang, 'مفردة فيلية', 'وشەی فیلی', 'Feyli lexical entries')}
            </span>
          </div>

          {/* Smart Search Bar directly on the Home Page */}
          <form
            role="search"
            aria-label={t3(lang, 'البحث الذكي في الموسوعة', 'گەڕیانی زیرەک لە موسوعە', 'Smart encyclopedia search')}
            onSubmit={(e) => {
              e.preventDefault();
              if (!trimmedHomeQuery) return;
              if (smartSearch.results.length === 1 && smartSearch.exactMatchExists) {
                onOpenArticle(smartSearch.results[0].article.id);
              } else if (smartSearch.results.length > 0 && onOpenSearch) {
                onOpenSearch(trimmedHomeQuery);
              }
            }}
            className="pt-1"
          >
            <div className="relative flex items-center">
              <Search
                className={`w-4 h-4 text-[#54595d] absolute pointer-events-none ${
                  isRtl ? 'right-3.5' : 'left-3.5'
                }`}
                aria-hidden="true"
              />
              <input
                type="search"
                value={homeSearchQuery}
                onChange={(e) => setHomeSearchQuery(e.target.value)}
                placeholder={t3(
                  lang,
                  'ابحث ذكياً في الشخصيات، المدن، العشائر، أو الوثائق...',
                  'گەڕیانی زیرەک لە کەسایەتییەیل، شارەیل، عەشیرەتەیل یا بەڵگەنامەیل...',
                  'Smart search across biographies, cities, tribes, or documents...'
                )}
                aria-label={t3(
                  lang,
                  'ابحث عن مقالة في ويكي فيلي',
                  'لە وتارەیل ویکی فیلی بگەڕیە',
                  'Search encyclopedia articles'
                )}
                className={`w-full min-h-[44px] py-2.5 bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 focus:border-[#3366cc] focus:outline-none rounded-xs text-sm text-[#202122] dark:text-slate-100 placeholder:text-[#72777d] transition ${
                  isRtl ? 'pr-10 pl-10' : 'pl-10 pr-10'
                }`}
              />
              {trimmedHomeQuery && (
                <button
                  type="button"
                  onClick={() => setHomeSearchQuery('')}
                  aria-label={t3(lang, 'مسح البحث', 'سڕینەوەی گەڕیان', 'Clear search')}
                  className={`absolute p-1.5 text-[#72777d] hover:text-[#202122] dark:hover:text-slate-200 cursor-pointer ${
                    isRtl ? 'left-2' : 'right-2'
                  }`}
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </form>

          {/* Interactive Smart Search Results & Missing Article Prompt */}
          {trimmedHomeQuery.length > 0 && (
            <div
              aria-live="polite"
              className="bg-[#f8f9fa] dark:bg-slate-900/90 border border-[#c8ccd1] dark:border-slate-700 rounded-xs overflow-hidden"
            >
              {smartSearch.results.length > 0 ? (
                <div>
                  <div className="px-4 py-2.5 border-b border-[#eaecf0] dark:border-slate-800 flex items-center justify-between gap-2 text-xs text-[#54595d] dark:text-slate-400">
                    <span>
                      {t3(
                        lang,
                        `نتائج البحث الذكي (${smartSearch.results.length} مقالة مطابقة)`,
                        `ئەنجامەیل گەڕیانی زیرەک (${smartSearch.results.length} وتار گونجاو)`,
                        `Smart search found ${smartSearch.results.length} matching article(s)`
                      )}
                    </span>
                    {onOpenSearch && (
                      <button
                        type="button"
                        onClick={() => onOpenSearch(trimmedHomeQuery)}
                        className="text-[#3366cc] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <span>{t3(lang, 'البحث المتقدم', 'گەڕیانی پێشکەوتوو', 'Advanced Search')}</span>
                        <FlowArrow className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <ul className="divide-y divide-[#eaecf0] dark:divide-slate-800 bg-white dark:bg-slate-950/60">
                    {smartSearch.results.map(({ article }) => {
                      const loc = getLocalizedArticle(article, lang);
                      return (
                        <li key={article.id}>
                          <a
                            href={getArticlePath(article.id)}
                            onClick={(e) => {
                              if (shouldHandleClientNavigation(e)) {
                                e.preventDefault();
                                onOpenArticle(article.id);
                              }
                            }}
                            className="block px-4 py-3 hover:bg-[#eaf3ff]/50 dark:hover:bg-slate-800/70 transition-colors"
                          >
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="font-bold text-sm text-[#202122] dark:text-slate-100 hover:text-[#3366cc]">
                                {loc.name}
                              </span>
                              <span className="text-[11px] font-medium text-[#14866d] shrink-0">
                                {loc.portalLabel}
                              </span>
                            </div>
                            <p className="text-xs text-[#54595d] dark:text-slate-400 line-clamp-1 mt-0.5">
                              {loc.subtitle || stripWikitext(loc.summary)}
                            </p>
                          </a>
                        </li>
                      );
                    })}
                  </ul>

                  {!smartSearch.exactMatchExists && trimmedHomeQuery.length >= 2 && (
                    <div className="px-4 py-3 border-t border-[#eaecf0] dark:border-slate-800 bg-[#f8f9fa] dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[#54595d] dark:text-slate-300 leading-relaxed">
                        {lang === 'en' ? (
                          <>
                            Looking for a dedicated entry on <strong className="text-[#202122] dark:text-white">"{trimmedHomeQuery}"</strong>? Help expand the encyclopedia by adding it.
                          </>
                        ) : lang === 'sdh' ? (
                          <>
                            وتارێگ تایبەت وە ناو <strong className="text-[#202122] dark:text-white">«{trimmedHomeQuery}»</strong> نەدۆزیایەو؟ بەشدار بە و ڕاستەوخۆ تۆماری بکە.
                          </>
                        ) : (
                          <>
                            لم تجد مقالة مخصصة بعنوان <strong className="text-[#202122] dark:text-white">«{trimmedHomeQuery}»</strong>؟ ساهم في توثيقها مباشرة في الموسوعة.
                          </>
                        )}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onOpenNewArticle({
                            initialTitle: trimmedHomeQuery,
                            initialPortal: smartSearch.suggestedPortal
                          })
                        }
                        className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 bg-[#14866d] hover:bg-[#0f6b57] text-white text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>{t3(lang, 'أضف المقال المفقود', 'وتار ونبوو زێدە بکە', 'Add Missing Article')}</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-5 sm:p-6 bg-white dark:bg-slate-950/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14866d]">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{t3(lang, 'مقال غير موثّق بعد', 'وتار هێشتا نەنووسیایە', 'Missing Encyclopedia Entry')}</span>
                    </div>
                    <h2 className="text-sm sm:text-base font-bold text-[#202122] dark:text-slate-100">
                      {t3(
                        lang,
                        `لم يُعثر على مقالة حول «${trimmedHomeQuery}» بعد`,
                        `هێشتا وتارێگ دەربارەی «${trimmedHomeQuery}» نەدۆزیایەو`,
                        `No article found for "${trimmedHomeQuery}" yet`
                      )}
                    </h2>
                    <p className="text-xs sm:text-[13px] text-[#54595d] dark:text-slate-400 leading-relaxed">
                      {t3(
                        lang,
                        'هل لديك معلومات أو مصادر موثوقة حول هذا الموضوع؟ يمكنك المبادرة بكتابته وتوثيقه مباشرة لإثراء موسوعة ويكي فيلي.',
                        'ئایا زانیاری یا سەرچاوەی باوەڕپێکریای دەربارەی ئێ بابەتە دیرید؟ دەتوانید ڕاستەوخۆ بینووسیت و لە ویکی فیلی تۆماری بکەیت.',
                        'Do you have historical notes, biographies, or reliable references about this topic? Start documenting it directly in Wiki Feyli.'
                      )}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenNewArticle({
                        initialTitle: trimmedHomeQuery,
                        initialPortal: smartSearch.suggestedPortal
                      })
                    }
                    className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs sm:text-sm font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t3(lang, 'أضف المقال المفقود', 'وتار ونبوو زێدە بکە', 'Add Missing Article')}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Interactive Empty State when the encyclopedia currently has zero articles */}
          {articles.length === 0 && !trimmedHomeQuery && (
            <div
              role="status"
              className="p-5 sm:p-6 bg-[#f8f9fa] dark:bg-slate-900 border border-[#c8ccd1] dark:border-slate-700 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-[#202122] dark:text-slate-100">
                  {t3(
                    lang,
                    'لا توجد مقالات منشورة حالياً في الموسوعة',
                    'ئێستا هیچ وتارێگ بڵاوکریای لە موسوعەدا نییە',
                    'No documented articles are available yet'
                  )}
                </h2>
                <p className="text-xs sm:text-[13px] text-[#54595d] dark:text-slate-400 leading-relaxed">
                  {t3(
                    lang,
                    'ابدأ الآن بإضافة أول مقالة موثقة لتأسيس أرشيف الشخصيات والمدن والعشائر والدراسات الفيلية.',
                    'ئێستا دەست پێ بکە وە زێدەکردنی یەکەمین وتار بەڵگەنامەکریای ئەڕا ئەرشیڤی ویکی فیلی.',
                    'Be the first contributor to document a Feyli Kurdish biography, historic town, clan, or study.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenNewArticle()}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs sm:text-sm font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 self-start sm:self-center"
              >
                <FilePlus2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{t3(lang, 'أضف المقال المفقود', 'وتار ونبوو زێدە بکە', 'Add Missing Article')}</span>
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <a
              href={getDirectoryPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onOpenDirectory();
                }
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs sm:text-sm font-bold rounded-xs transition whitespace-nowrap"
            >
              <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'استكشف الفهرس والبوابات', 'گەشت لە پێڕست و دەروازەیل', 'Browse All Portals')}</span>
            </a>

            <button
              type="button"
              onClick={() => onOpenNewArticle()}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 py-2 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] text-xs sm:text-sm font-semibold rounded-xs transition cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'ساهم بكتابة مقالة', 'وتارێگ بنویس', 'Contribute an Article')}</span>
            </button>
          </div>
        </div>

        {/* Official Wiki Feyli Homepage Logo */}
        <div className="shrink-0 flex justify-center md:justify-end">
          <div className="w-40 h-40 sm:w-48 sm:h-48 lg:w-56 lg:h-56 bg-white rounded-sm border border-[#eaecf0] dark:border-slate-700 p-2.5 flex items-center justify-center shadow-xs">
            <img
              src="/assets/aistudio/Gemini_Generated_Image_l9fujvl9fujvl9fu_a4789a5f.png"
              alt={t3(
                lang,
                'شعار ويكي فيلي — الموسوعة الفيلية الحرة',
                'لۆگۆی ویکی فیلی — زانستنامەی ئازادی فەیلی',
                'Wiki Feyli — The Free Feyli Encyclopedia Logo'
              )}
              className="w-full h-full object-contain"
            />
          </div>
        </div>
        </div>
      </section>

      {/* 2. Explore the 9 Portals — Spacious responsive grid (1 col phone, 2 col tablet, 3 col laptop) */}
      <section aria-labelledby="home-portals-heading" className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="home-portals-heading" className="wiki-title text-2xl font-bold text-[#202122]">
            {t3(lang, 'بوابات الموسوعة', 'دەروازەیل موسوعە', 'Explore the Portals')}
          </h2>
          <a
            href={getDirectoryPath()}
            onClick={(e) => {
              if (shouldHandleClientNavigation(e)) {
                e.preventDefault();
                onOpenDirectory();
              }
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#3366cc] hover:underline whitespace-nowrap"
          >
            <span>{t3(lang, 'الفهرس الكامل', 'پێڕست تەواو', 'Full index')}</span>
            <FlowArrow className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {WIKI_PORTALS.map((portal) => {
            const Icon = PORTAL_ICON_MAP[portal.id] ?? BookOpen;
            const count =
              portal.id === 'القاموس والأمثال'
                ? FEYLI_DICTIONARY_METADATA.totalWords
                : portal.id === 'بوابة الفيديو والصور'
                  ? mediaGalleryCount
                  : (portalCounts.get(portal.id) ?? 0);
            const countSuffix =
              portal.id === 'القاموس والأمثال'
                ? t3(lang, 'مفردة', 'وشە', 'words')
                : portal.id === 'بوابة الفيديو والصور'
                  ? t3(lang, 'مادة', 'ماددە', 'items')
                  : t3(lang, 'مقالة', 'وتار', 'entries');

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
                className="group bg-white border border-[#eaecf0] hover:border-[#3366cc] rounded-xs p-4 flex items-start gap-3.5 transition-colors"
              >
                <div className="w-10 h-10 rounded-xs bg-[#f8f9fa] group-hover:bg-[#eaf3ff] border border-[#eaecf0] flex items-center justify-center shrink-0 transition-colors">
                  <Icon className="w-5 h-5 text-[#3366cc]" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-bold text-sm text-[#202122] group-hover:text-[#3366cc] transition-colors truncate">
                      {translatePortalLabel(portal.id, lang)}
                    </h3>
                    <span className="font-mono-tabular text-[11px] text-[#72777d] shrink-0">
                      {count} {countSuffix}
                    </span>
                  </div>
                  <p className="text-xs text-[#54595d] leading-relaxed line-clamp-2">
                    {translatePortalDescription(portal.id, lang, portal.description)}
                  </p>
                </div>
              </a>
            );
          })}
        </div>
      </section>

      {/* 3. Featured Reading & Daily Heritage Split (12-col desktop, stacked on mobile/tablet) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Lead Featured Article (7 cols) */}
        {featuredArticle && localizedFeatured && (
          <article className="lg:col-span-7 bg-[#f8f9fa] border border-[#eaecf0] rounded-xs overflow-hidden flex flex-col">
            <a
              href={getArticlePath(featuredArticle.id)}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onOpenArticle(featuredArticle.id);
                }
              }}
              className="block aspect-[16/9] w-full overflow-hidden bg-[#eaecf0]"
            >
              <img
                src={resolvePreviewThumbnail(featuredArticle.imageUrl, featuredArticle.portal)}
                alt={localizedFeatured.name}
                className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
              />
            </a>
            <div className="p-5 sm:p-6 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#14866d]">
                <span>{t3(lang, 'مقالة مختارة', 'وتاری هەڵبژێردرای', 'Featured Reading')}</span>
                <span aria-hidden="true" className="text-[#c8ccd1]">·</span>
                <span className="text-[#54595d] font-normal">{localizedFeatured.portalLabel}</span>
              </div>

              <h2 className="wiki-title text-2xl sm:text-[26px] font-bold text-[#202122] leading-snug">
                <a
                  href={getArticlePath(featuredArticle.id)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(featuredArticle.id);
                    }
                  }}
                  className="hover:text-[#3366cc] transition-colors"
                >
                  {localizedFeatured.name}
                </a>
              </h2>

              <p className="text-sm text-[#54595d] leading-relaxed line-clamp-3">
                {stripWikitext(localizedFeatured.summary)}
              </p>

              <div className="pt-1">
                <a
                  href={getArticlePath(featuredArticle.id)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(featuredArticle.id);
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#3366cc] hover:underline"
                >
                  <span>{t3(lang, 'اقرأ المقالة كاملة', 'وتارەکە تەواو بخوەنە', 'Read full article')}</span>
                  <FlowArrow className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>
          </article>
        )}

        {/* Right/End Column: Quote of the Day + Did You Know? (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          {quoteOfTheDay && (
            <section className="bg-white border border-[#eaecf0] rounded-xs p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14866d]">
                  <Quote className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{t3(lang, 'مَثَل واقتباس اليوم', 'پەندی ئەمڕوو', 'Feyli Proverb of the Day')}</span>
                </div>
                {isAdminSession && onSaveHeritageQuote && (
                  <button
                    type="button"
                    onClick={openEditQuoteModal}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3366cc] hover:underline cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" aria-hidden="true" />
                    <span>{t3(lang, 'تعديل', 'دەستکاری', 'Edit')}</span>
                  </button>
                )}
              </div>

              <blockquote className="space-y-2">
                {quoteOfTheDay.originalText && (
                  <p className="wiki-title text-xl font-bold text-[#202122] leading-relaxed">
                    «{quoteOfTheDay.originalText}»
                  </p>
                )}
                <p
                  className={
                    quoteOfTheDay.originalText
                      ? 'text-xs sm:text-sm text-[#54595d] leading-relaxed'
                      : 'wiki-title text-xl font-bold text-[#202122] leading-relaxed'
                  }
                >
                  {quoteOfTheDay.originalText ? quoteOfTheDay.text : `«${quoteOfTheDay.text}»`}
                </p>
              </blockquote>

              {(quoteOfTheDay.author || quoteOfTheDay.source) && (
                <div className="text-[11px] text-[#72777d] pt-1 border-t border-[#eaecf0]">
                  {[quoteOfTheDay.author, quoteOfTheDay.source].filter(Boolean).join(' · ')}
                </div>
              )}
            </section>
          )}

          <section className="bg-white border border-[#eaecf0] rounded-xs p-5 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3366cc]">
              <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'هل تعلم؟', 'ئایا زانیارید هەس؟', 'Did You Know?')}</span>
            </div>

            <ul className="space-y-3 text-xs sm:text-[13px] text-[#202122] leading-relaxed">
              {didYouKnowItems.map((item) => {
                const exists = articles.some((a) => a.id === item.articleId);
                return (
                  <li
                    key={item.articleId}
                    className="flex items-start gap-2.5 pb-2.5 border-b border-[#eaecf0] last:border-b-0 last:pb-0"
                  >
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full bg-[#14866d] mt-2 shrink-0"
                    />
                    {exists ? (
                      <a
                        href={getArticlePath(item.articleId)}
                        onClick={(e) => {
                          if (shouldHandleClientNavigation(e)) {
                            e.preventDefault();
                            onOpenArticle(item.articleId);
                          }
                        }}
                        className="hover:text-[#3366cc] transition-colors"
                      >
                        {item.text}
                      </a>
                    ) : (
                      <span>{item.text}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </section>

      {/* 4. Curated Discovery — Notable Personalities (6 cards, zero duplication) */}
      {notablePersonalities.length > 0 && (
        <section aria-labelledby="home-personalities-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="home-personalities-heading" className="wiki-title text-2xl font-bold text-[#202122]">
              {t3(lang, 'أعلام وشخصيات فيلية', 'کەسایەتییەیل و ناودارەیل فیلی', 'Notable Personalities')}
            </h2>
            <a
              href={getPortalPath('الشخصيات والأعلام')}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onSelectPortal('الشخصيات والأعلام');
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3366cc] hover:underline whitespace-nowrap"
            >
              <span>{t3(lang, 'جميع الشخصيات', 'گشت کەسایەتییەیل', 'View all biographies')}</span>
              <FlowArrow className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {notablePersonalities.map((person) => {
              const loc = getLocalizedArticle(person, lang);
              return (
                <a
                  key={person.id}
                  href={getArticlePath(person.id)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(person.id);
                    }
                  }}
                  className="group bg-white border border-[#eaecf0] hover:border-[#3366cc] rounded-xs p-3.5 flex items-center gap-3.5 transition-colors"
                >
                  <PortraitMedallion
                    articleId={person.id}
                    initials={person.initials}
                    name={loc.name}
                    tone={person.accentTone}
                    imageUrl={person.imageUrl}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-[#202122] group-hover:text-[#3366cc] transition-colors truncate">
                      {loc.name}
                    </h3>
                    <p className="text-xs text-[#54595d] line-clamp-1 mt-0.5">{loc.subtitle}</p>
                    <span className="inline-block text-[11px] text-[#72777d] mt-1 truncate max-w-full">
                      {loc.field}
                    </span>
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* 5. Latest Documented Entries & Studies (Clean scannable rows, strictly deduplicated) */}
      {latestArticles.length > 0 && (
        <section aria-labelledby="home-latest-heading" className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id="home-latest-heading" className="wiki-title text-2xl font-bold text-[#202122]">
              {t3(lang, 'أحدث الدراسات والمقالات', 'دوایین لێکۆڵینەوە و وتارەیل', 'Latest Studies & Entries')}
            </h2>
            <a
              href={getDirectoryPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onOpenDirectory();
                }
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#3366cc] hover:underline whitespace-nowrap"
            >
              <span>{t3(lang, 'تصفح الكل', 'گشتی ببینە', 'Browse all')}</span>
              <FlowArrow className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="bg-white border border-[#eaecf0] rounded-xs divide-y divide-[#eaecf0]">
            {latestArticles.map((art) => {
              const loc = getLocalizedArticle(art, lang);
              return (
                <a
                  key={art.id}
                  href={getArticlePath(art.id)}
                  onClick={(e) => {
                    if (shouldHandleClientNavigation(e)) {
                      e.preventDefault();
                      onOpenArticle(art.id);
                    }
                  }}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 px-4 py-3.5 hover:bg-[#f8f9fa] transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <h3 className="font-bold text-sm text-[#202122] group-hover:text-[#3366cc] transition-colors truncate">
                      {loc.name}
                    </h3>
                    <p className="text-xs text-[#54595d] line-clamp-1">
                      {stripWikitext(loc.summary)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-[#72777d] shrink-0 whitespace-nowrap">
                    <span className="text-[#14866d] font-medium">{loc.portalLabel}</span>
                    {art.updatedAt && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 font-mono-tabular">
                          <Clock3 className="w-3 h-3" aria-hidden="true" />
                          {art.updatedAt.slice(0, 10)}
                        </span>
                      </>
                    )}
                  </div>
                </a>
              );
            })}
          </div>
        </section>
      )}

      {/* Admin Modal: Edit Quote of the Day */}
      {editingQuote && isAdminSession && onSaveHeritageQuote && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setEditingQuote(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white border border-[#a2a9b1] rounded-xs p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#eaecf0] pb-3">
              <h3 className="font-bold text-base text-[#202122]">
                {isEn ? 'Edit Proverb of the Day' : 'تعديل اقتباس ومثل اليوم'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingQuote(null)}
                aria-label={isEn ? 'Close' : 'إغلاق'}
                className="p-1 text-[#54595d] hover:text-[#202122] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuoteSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-[#202122] mb-1">
                  {isEn ? 'Original Feyli Text (Optional)' : 'النص باللهجة الفيلية (اختياري)'}
                </label>
                <input
                  type="text"
                  value={qOriginalText}
                  onChange={(e) => setQOriginalText(e.target.value)}
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#202122] mb-1">
                  {isEn ? 'Quote / Translation *' : 'النص أو الترجمة العربية *'}
                </label>
                <textarea
                  required
                  rows={2}
                  value={qText}
                  onChange={(e) => setQText(e.target.value)}
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#202122] mb-1">
                    {isEn ? 'Theme' : 'الموضوع'}
                  </label>
                  <select
                    value={qTheme}
                    onChange={(e) => setQTheme(e.target.value as HeritageQuoteTheme)}
                    className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                  >
                    {HERITAGE_QUOTE_THEMES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#202122] mb-1">
                    {isEn ? 'Author / Source' : 'القائل أو المصدر'}
                  </label>
                  <input
                    type="text"
                    value={qSource}
                    onChange={(e) => setQSource(e.target.value)}
                    className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                  />
                </div>
              </div>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={qIsPinned}
                  onChange={(e) => setQIsPinned(e.target.checked)}
                />
                <span>{isEn ? 'Pin as today’s proverb' : 'تثبيت كمثل اليوم الحالي'}</span>
              </label>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingQuote(null)}
                  className="px-3.5 py-2 border border-[#c8ccd1] rounded-xs font-semibold cursor-pointer"
                >
                  {isEn ? 'Cancel' : 'إلغاء'}
                </button>
                <button
                  type="submit"
                  disabled={isSavingQuote}
                  className="px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded-xs font-bold cursor-pointer disabled:opacity-60"
                >
                  {isSavingQuote ? (isEn ? 'Saving...' : 'جاري الحفظ...') : isEn ? 'Save' : 'حفظ التعديل'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
