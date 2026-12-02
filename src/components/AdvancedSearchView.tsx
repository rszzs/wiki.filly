import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  BookOpen,
  FilePlus2,
  X,
  Filter,
  Languages,
  ArrowLeft,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import {
  Article,
  ArticleType,
  PLACE_HISTORICAL_ERAS,
  WIKI_PORTALS,
  WikiPortal,
  inferArticleType
} from '../types/encyclopedia';
import { wikiDataBundle } from '../services/wikiDataAdapter';
import { useLanguage } from '../i18n/LanguageContext';
import {
  translateHistoricalEra,
  translatePortalLabel
} from '../i18n/translations';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import { getDictionaryEnglish } from '../i18n/dictionaryEnglish';
import {
  computeTitleSimilarity,
  normalizeSmartSearchText,
  smartSearchArticles,
  suggestSimilarArticles
} from '../utils/smartSearch';
import { getArticlePath } from '../utils/routes';

function getArticleTypeLabel(type: ArticleType, isEn: boolean): string {
  if (type === 'person') return isEn ? 'Personality / Biography' : 'شخصية وعلم';
  if (type === 'place') return isEn ? 'City / Geographic Place' : 'مدينة أو معلم جغرافي';
  return isEn ? 'General Topic / Study' : 'موضوع موسوعي / دراسة';
}

interface AdvancedSearchViewProps {
  articles: Article[];
  initialQuery?: string;
  onQueryChange?: (q: string) => void;
  onSelectArticle: (id: string) => void;
  onOpenPortal: (portal: WikiPortal) => void;
  onProposeNewArticle: (initialTitle?: string) => void;
}

export const AdvancedSearchView: React.FC<AdvancedSearchViewProps> = ({
  articles,
  initialQuery = '',
  onQueryChange,
  onSelectArticle,
  onOpenPortal,
  onProposeNewArticle
}) => {
  const { lang, isEn, dir } = useLanguage();
  const [query, setQuery] = useState(initialQuery);
  const [selectedPortal, setSelectedPortal] = useState<'all' | WikiPortal>('all');
  const [selectedType, setSelectedType] = useState<'all' | ArticleType>('all');
  const [selectedEra, setSelectedEra] = useState<string>('all');
  const [includeDictionary, setIncludeDictionary] = useState(true);

  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  const handleInputChange = (val: string) => {
    setQuery(val);
    onQueryChange?.(val);
  };

  const availableEras = useMemo(() => {
    const set = new Set<string>(PLACE_HISTORICAL_ERAS);
    articles.forEach((a) => {
      if (a.historicalEra?.trim()) set.add(a.historicalEra.trim());
    });
    return Array.from(set);
  }, [articles]);

  const filteredPool = useMemo(() => {
    return articles.filter((article) => {
      if (selectedPortal !== 'all' && article.portal !== selectedPortal) return false;
      if (selectedType !== 'all' && inferArticleType(article) !== selectedType) return false;
      if (selectedEra !== 'all' && (article.historicalEra ?? '').trim() !== selectedEra) {
        return false;
      }
      return true;
    });
  }, [articles, selectedPortal, selectedType, selectedEra]);

  const normalizedQuery = useMemo(() => normalizeSmartSearchText(query), [query]);

  const smartSearch = useMemo(() => {
    if (!normalizedQuery) {
      return {
        normalizedQuery: '',
        results: filteredPool.map((article) => ({
          article,
          score: 0,
          matchedIn: 'title' as const
        })),
        exactMatchExists: false,
        suggestedPortal: undefined
      };
    }
    return smartSearchArticles(filteredPool, query, lang, 0);
  }, [filteredPool, query, normalizedQuery, lang]);

  const matchedArticles = useMemo(
    () => smartSearch.results.map((entry) => entry.article),
    [smartSearch.results]
  );

  // Levenshtein fuzzy title suggestions across the filtered pool (or full encyclopedia if filters are narrow)
  const { similarTitleSuggestions, suggestionsFromAllPortals } = useMemo(() => {
    if (normalizedQuery.length < 2) {
      return { similarTitleSuggestions: [], suggestionsFromAllPortals: false };
    }

    const directIds = new Set(matchedArticles.map((a) => a.id));
    const inPool = suggestSimilarArticles(filteredPool, query, lang, {
      limit: 6,
      minSimilarity: 0.48
    });

    if (inPool.length > 0) {
      return {
        similarTitleSuggestions: inPool,
        suggestionsFromAllPortals: false
      };
    }

    // If active portal/type/era filters yielded zero fuzzy matches, search across all articles
    if (filteredPool.length < articles.length) {
      const globalFallback = suggestSimilarArticles(articles, query, lang, {
        limit: 5,
        minSimilarity: 0.5,
        excludeIds: directIds
      });
      return {
        similarTitleSuggestions: globalFallback,
        suggestionsFromAllPortals: globalFallback.length > 0
      };
    }

    return { similarTitleSuggestions: [], suggestionsFromAllPortals: false };
  }, [normalizedQuery, matchedArticles, filteredPool, articles, query, lang]);

  // Suggestions not already listed in direct results (for supplementing partial/typo searches)
  const extraFuzzySuggestions = useMemo(() => {
    if (similarTitleSuggestions.length === 0) return [];
    const directIds = new Set(matchedArticles.map((a) => a.id));
    return similarTitleSuggestions.filter((item) => !directIds.has(item.article.id)).slice(0, 5);
  }, [similarTitleSuggestions, matchedArticles]);

  // Top "Did you mean?" chips shown right beneath the input when there is no exact title match
  const quickTitleSuggestions = useMemo(() => {
    if (normalizedQuery.length < 2 || smartSearch.exactMatchExists) return [];
    return similarTitleSuggestions.filter((item) => item.similarity >= 0.52).slice(0, 4);
  }, [normalizedQuery, smartSearch.exactMatchExists, similarTitleSuggestions]);

  const matchedDictionary = useMemo(() => {
    if (!includeDictionary) return [];
    if (!normalizedQuery) return [];

    const direct = wikiDataBundle.dictionaryEntries.filter((entry) => {
      const gloss = getDictionaryEnglish(entry.feyli, entry.category);
      const hay = normalizeSmartSearchText(
        `${entry.feyli} ${entry.arabic} ${entry.note ?? ''} ${gloss?.en ?? ''} ${gloss?.translit ?? ''}`
      );
      return hay.includes(normalizedQuery);
    });

    if (direct.length > 0) {
      return direct.slice(0, 12);
    }

    if (normalizedQuery.length < 2) return [];

    // Levenshtein fuzzy fallback for Feyli dictionary terms
    return wikiDataBundle.dictionaryEntries
      .map((entry) => {
        const gloss = getDictionaryEnglish(entry.feyli, entry.category);
        const candidates = [entry.feyli, entry.arabic, gloss?.en ?? '', gloss?.translit ?? '']
          .map((c) => normalizeSmartSearchText(c))
          .filter(Boolean);
        let bestSim = 0;
        for (const c of candidates) {
          const { similarity } = computeTitleSimilarity(normalizedQuery, c);
          if (similarity > bestSim) bestSim = similarity;
        }
        return { entry, similarity: bestSim };
      })
      .filter((item) => item.similarity >= 0.62)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 6)
      .map((item) => item.entry);
  }, [includeDictionary, normalizedQuery]);

  const hasActiveFilters =
    selectedPortal !== 'all' || selectedType !== 'all' || selectedEra !== 'all' || Boolean(query.trim());

  const resetAll = () => {
    handleInputChange('');
    setSelectedPortal('all');
    setSelectedType('all');
    setSelectedEra('all');
  };

  const GoIcon = isEn ? ArrowRight : ArrowLeft;

  return (
    <div dir={dir} className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="border-b border-[#A2A9B1] dark:border-slate-700 pb-4">
        <p className="text-[12px] uppercase tracking-wider text-[#54595D] dark:text-slate-400 font-medium">
          {isEn ? 'Smart Fuzzy Encyclopedia Index' : 'محرك البحث الموسوعي الذكي'}
        </p>
        <h1 className="text-[24px] sm:text-[28px] font-bold text-[#202122] dark:text-slate-100 mt-1 font-serif">
          {isEn ? 'Advanced Search' : 'البحث المتقدم في ويكي فيلي'}
        </h1>
        <p className="text-[13.5px] text-[#54595D] dark:text-slate-400 mt-1">
          {isEn
            ? 'Smart search with typo-tolerant Levenshtein matching across Arabic & English articles, biographies, places, decrees, and the Feyli dictionary.'
            : 'بحث ذكي يدعم التقارب الإملائي واقتراح العناوين المشابهة في جميع المقالات والتراجم والمدن والوثائق، إضافةً إلى القاموس الفيلي.'}
        </p>
      </div>

      {/* Search Bar & Filters */}
      <div className="rounded border border-[#C8CCD1] dark:border-slate-700 bg-[#F8F9FA] dark:bg-slate-900 p-4 sm:p-5 space-y-4">
        <div className="space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-[#54595D] dark:text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder={
                isEn
                  ? 'Type a person, city, tribe, decree, or Feyli word...'
                  : 'اكتب اسم شخصية، مدينة، عشيرة، قرار تاريخي، أو مفردة فيلية...'
              }
              className="w-full rounded border border-[#A2A9B1] dark:border-slate-700 bg-white dark:bg-slate-950 ps-10 pe-10 py-2.5 text-[14.5px] text-[#202122] dark:text-slate-100 focus:outline-none focus:border-[#3366CC]"
            />
            {query && (
              <button
                type="button"
                onClick={() => handleInputChange('')}
                className="absolute top-1/2 -translate-y-1/2 end-3 text-[#54595D] hover:text-[#202122] dark:text-slate-400 dark:hover:text-white cursor-pointer"
                aria-label={isEn ? 'Clear query' : 'مسح البحث'}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Instant Levenshtein "Did you mean?" title suggestions */}
          {quickTitleSuggestions.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[12.5px]">
              <span className="inline-flex items-center gap-1 font-semibold text-[#54595D] dark:text-slate-400 shrink-0">
                <Sparkles className="w-3.5 h-3.5 text-[#3366CC] dark:text-blue-400" aria-hidden="true" />
                <span>{isEn ? 'Did you mean:' : 'هل تقصد:'}</span>
              </span>
              {quickTitleSuggestions.map((item) => (
                <button
                  key={item.article.id}
                  type="button"
                  data-preview-href={getArticlePath(item.article.id)}
                  onClick={() => onSelectArticle(item.article.id)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-950 hover:border-[#3366CC] hover:bg-[#EAF3FF] dark:hover:bg-slate-800 text-[#202122] dark:text-slate-100 transition-colors cursor-pointer"
                >
                  <span className="font-medium text-[#3366CC] dark:text-blue-400">
                    {item.matchedTitle}
                  </span>
                  <span className="text-[11px] text-[#54595D] dark:text-slate-400">
                    {Math.round(item.similarity * 100)}%
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[12px] font-semibold text-[#54595D] dark:text-slate-400 mb-1">
              {isEn ? 'Portal' : 'البوابة الموسوعية'}
            </label>
            <select
              value={selectedPortal}
              onChange={(e) => setSelectedPortal(e.target.value as 'all' | WikiPortal)}
              className="w-full rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-[13px] text-[#202122] dark:text-slate-100"
            >
              <option value="all">{isEn ? 'All Portals' : 'جميع البوابات'}</option>
              {WIKI_PORTALS.map((portal) => (
                <option key={portal.id} value={portal.id}>
                  {translatePortalLabel(portal.id, lang)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#54595D] dark:text-slate-400 mb-1">
              {isEn ? 'Entry Type' : 'نوع المقالة'}
            </label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value as 'all' | ArticleType)}
              className="w-full rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-[13px] text-[#202122] dark:text-slate-100"
            >
              <option value="all">{isEn ? 'All Types' : 'جميع الأنواع'}</option>
              <option value="person">{getArticleTypeLabel('person', isEn)}</option>
              <option value="place">{getArticleTypeLabel('place', isEn)}</option>
              <option value="general">{getArticleTypeLabel('general', isEn)}</option>
            </select>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-[#54595D] dark:text-slate-400 mb-1">
              {isEn ? 'Historical Era' : 'الحقبة التاريخية'}
            </label>
            <select
              value={selectedEra}
              onChange={(e) => setSelectedEra(e.target.value)}
              className="w-full rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-2 text-[13px] text-[#202122] dark:text-slate-100"
            >
              <option value="all">{isEn ? 'All Eras' : 'جميع الحقب'}</option>
              {availableEras.map((era) => (
                <option key={era} value={era}>
                  {translateHistoricalEra(era, lang)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#EAECF0] dark:border-slate-800">
          <label className="inline-flex items-center gap-2 text-[13px] text-[#3B3E42] dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDictionary}
              onChange={(e) => setIncludeDictionary(e.target.checked)}
              className="rounded border-[#A2A9B1] text-[#3366CC]"
            />
            <span>
              {isEn
                ? 'Include Feyli Dictionary matches'
                : 'تضمين نتائج قاموس اللهجة الفيلية'}
            </span>
          </label>

          <div className="flex items-center gap-3">
            <span className="text-[12.5px] font-semibold text-[#202122] dark:text-slate-200 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-[#3366CC] dark:text-blue-400" />
              {isEn
                ? `${matchedArticles.length} article${matchedArticles.length === 1 ? '' : 's'} found`
                : `عدد النتائج: ${matchedArticles.length} مقالة`}
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="text-[12.5px] text-[#3366CC] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isEn ? 'Reset filters' : 'إعادة تعيين'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Dictionary Matches (when searching) */}
      {matchedDictionary.length > 0 && (
        <section className="rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between gap-3 border-b border-[#EAECF0] dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Languages className="w-4 h-4 text-[#14866D] dark:text-emerald-400" />
              <h2 className="text-[16px] font-bold text-[#202122] dark:text-slate-100">
                {isEn
                  ? `Feyli Dictionary Matches (${matchedDictionary.length})`
                  : `نتائج من القاموس الفيلي (${matchedDictionary.length})`}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenPortal('القاموس والأمثال')}
              className="inline-flex items-center gap-1 text-[12.5px] text-[#3366CC] dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isEn ? 'Open Full Dictionary' : 'فتح القاموس الكامل'}</span>
              <GoIcon className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {matchedDictionary.map((entry) => {
              const gloss = getDictionaryEnglish(entry.feyli, entry.category);
              return (
                <div
                  key={entry.id}
                  className="rounded border border-[#EAECF0] dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-800/50 p-3"
                >
                  <div className="font-bold text-[15px] text-[#202122] dark:text-slate-100">
                    {entry.feyli}
                  </div>
                  <div className="text-[13px] text-[#3366CC] dark:text-blue-400 mt-0.5">
                    {entry.arabic}
                    {gloss?.en ? ` · ${gloss.en}` : ''}
                  </div>
                  {entry.note && (
                    <p className="text-[12px] text-[#54595D] dark:text-slate-400 mt-1 line-clamp-2">
                      {entry.note}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Fuzzy Similar Title Suggestions (Levenshtein) when there are close title matches not in direct results */}
      {extraFuzzySuggestions.length > 0 && (
        <section className="rounded border border-[#C8CCD1] dark:border-slate-700 bg-[#F8FAFF] dark:bg-slate-900/90 p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCE6F7] dark:border-slate-800 pb-2.5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#3366CC] dark:text-blue-400 shrink-0" aria-hidden="true" />
              <h2 className="text-[15.5px] font-bold text-[#202122] dark:text-slate-100">
                {matchedArticles.length === 0
                  ? isEn
                    ? `Closest Similar Article Titles for "${query.trim()}"`
                    : `عناوين مقالات مشابهة لعبارة «${query.trim()}»`
                  : isEn
                    ? 'More Similar Article Titles (Smart Fuzzy Match)'
                    : 'عناوين مقالات مشابهة أخرى (تقارب إملائي ذكي)'}
              </h2>
            </div>
            {suggestionsFromAllPortals && (
              <span className="text-[11.5px] text-[#54595D] dark:text-slate-400">
                {isEn ? 'From all portals' : 'من عموم بوابات الموسوعة'}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {extraFuzzySuggestions.map((item) => {
              const loc = getLocalizedArticle(item.article, lang);
              const pct = Math.round(item.similarity * 100);
              return (
                <div
                  key={item.article.id}
                  className="rounded border border-[#DCE6F7] dark:border-slate-800 bg-white dark:bg-slate-950 p-3.5 flex items-start justify-between gap-3 hover:border-[#3366CC] transition-colors"
                >
                  <button
                    type="button"
                    data-preview-href={getArticlePath(item.article.id)}
                    onClick={() => onSelectArticle(item.article.id)}
                    className="min-w-0 flex-1 text-start cursor-pointer group"
                  >
                    <div className="text-[11.5px] text-[#54595D] dark:text-slate-400 flex items-center gap-1.5">
                      <span className="font-semibold text-[#3366CC] dark:text-blue-400">
                        {loc.portalLabel}
                      </span>
                      <span>·</span>
                      <span>
                        {isEn ? `${pct}% match` : `تقارب ${pct}%`}
                      </span>
                    </div>
                    <h3 className="text-[15px] font-bold text-[#202122] dark:text-slate-100 group-hover:text-[#3366CC] dark:group-hover:text-blue-400 mt-0.5 line-clamp-1">
                      {loc.name}
                    </h3>
                    {(loc.subtitle || loc.summary) && (
                      <p className="text-[12.5px] text-[#54595D] dark:text-slate-400 mt-1 line-clamp-2 leading-5">
                        {loc.subtitle || loc.summary.replace(/\[\[|\]\]|\*\*|'''|\[\d+\]/g, '')}
                      </p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleInputChange(loc.name)}
                    title={isEn ? 'Search with this title' : 'ابحث بهذا العنوان'}
                    aria-label={isEn ? `Search for ${loc.name}` : `البحث بعنوان ${loc.name}`}
                    className="shrink-0 p-1.5 rounded border border-[#EAECF0] dark:border-slate-800 text-[#54595D] hover:text-[#3366CC] hover:border-[#3366CC] dark:text-slate-400 cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Article Results */}
      <section className="space-y-3">
        {matchedArticles.length === 0 ? (
          <div className="rounded border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-3">
            <BookOpen className="w-8 h-8 text-[#A2A9B1] mx-auto" />
            <h2 className="text-[17px] font-bold text-[#202122] dark:text-slate-100">
              {extraFuzzySuggestions.length > 0
                ? isEn
                  ? 'No exact text match — check the suggested titles above'
                  : 'لا توجد مطابقة حرفية — راجع العناوين المشابهة المقترحة أعلاه'
                : isEn
                  ? 'No matching articles found'
                  : 'لم يُعثر على مقالات مطابقة'}
            </h2>
            <p className="text-[13.5px] text-[#54595D] dark:text-slate-400 max-w-md mx-auto">
              {isEn
                ? 'If the topic you are looking for is not yet documented, propose a new article directly for our editorial team to review.'
                : 'إذا لم تجد الموضوع الذي تبحث عنه ضمن المقترحات أعلاه، يمكنك المبادرة بإضافة مقالة موثّقة جديدة لتراجعها هيئة التحرير.'}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onProposeNewArticle(query.trim() || undefined)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded bg-[#3366CC] hover:bg-[#2A4B8D] text-white text-[13.5px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>
                  {query.trim()
                    ? isEn
                      ? `Add Missing Article: "${query.trim()}"`
                      : `أضف المقال المفقود: «${query.trim()}»`
                    : isEn
                      ? 'Add Missing Article'
                      : 'أضف المقال المفقود'}
                </span>
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-[#EAECF0] dark:divide-slate-800 rounded border border-[#EAECF0] dark:border-slate-800 bg-white dark:bg-slate-900">
            {matchedArticles.map((article) => {
              const loc = getLocalizedArticle(article, lang);
              return (
                <button
                  key={article.id}
                  type="button"
                  data-preview-href={getArticlePath(article.id)}
                  onClick={() => onSelectArticle(article.id)}
                  className="w-full text-start p-4 sm:p-5 hover:bg-[#F8F9FA] dark:hover:bg-slate-800/60 transition-colors flex items-start gap-4 cursor-pointer"
                >
                  {article.imageUrl ? (
                    <img
                      src={article.imageUrl}
                      alt={loc.name}
                      referrerPolicy="no-referrer"
                      className="w-20 h-16 sm:w-24 sm:h-18 object-cover rounded border border-[#EAECF0] dark:border-slate-700 shrink-0 hidden sm:block"
                    />
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] text-[#54595D] dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-semibold text-[#3366CC] dark:text-blue-400">
                        {loc.portalLabel}
                      </span>
                      <span>·</span>
                      <span>{getArticleTypeLabel(inferArticleType(article), isEn)}</span>
                      {loc.historicalEra && (
                        <>
                          <span>·</span>
                          <span>{loc.historicalEra}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-[16.5px] font-bold text-[#202122] dark:text-slate-100 mt-1 hover:text-[#3366CC] dark:hover:text-blue-400">
                      {loc.name}
                    </h3>
                    <p className="text-[13.5px] text-[#54595D] dark:text-slate-400 mt-1 line-clamp-2 leading-6">
                      {loc.subtitle || loc.summary.replace(/\[\[|\]\]|\*\*|'''|\[\d+\]/g, '')}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
