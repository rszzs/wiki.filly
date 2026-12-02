import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, CalendarClock, FileText, Search, X } from 'lucide-react';
import { getPortalById } from '../config/portals';
import { FEYLI_HISTORICAL_DOCUMENTS } from '../data/seedData';
import { ARTICLE_ENGLISH_TRANSLATIONS, getLocalizedArticle } from '../i18n/articleTranslations';
import { useLanguage } from '../i18n/LanguageContext';
import { translatePortalDescription, translateSubcategory } from '../i18n/translations';
import { wikiStore } from '../services/wikiStore';
import { Article, DictionaryWord, TimelineEvent } from '../types/wiki';
import { getArticlePath, shouldHandleClientNavigation } from '../utils/routes';

export interface SpecialPortalProps {
  portalId: 'timeline' | 'dictionary';
  selectedCategory?: string;
  onSelectCategory?: (catId: string) => void;
  relatedArticles?: Article[];
  initialSubcategory?: string;
  onOpenArticle: (titleOrId: string) => void;
}

export type SpecialPortalsViewProps = SpecialPortalProps;

const LEGACY_HERITAGE_WORD_CATEGORIES = new Set([
  'heritage-terms',
  'heritage_clothing',
  'food',
  'home',
  'market_shopping'
]);

function normalizeText(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

function mapSubcategoryToCategoryId(
  portalId: 'timeline' | 'dictionary',
  sub?: string
): string {
  if (!sub || sub === 'الكل' || sub === 'all') return 'all';
  const portal = getPortalById(portalId);
  const direct = portal.categories.find(
    (cat) => cat.id === sub || cat.name === sub
  );
  if (direct) return direct.id;

  if (portalId === 'timeline') {
    if (sub.includes('القديمة')) return 'ancient-medieval';
    if (sub.includes('العشرون') || sub.includes('العشرين')) return 'twentieth-century';
    if (sub.includes('الحديث')) return 'modern-era';
  } else {
    if (sub.includes('مفرد')) return 'vocabulary';
    if (sub.includes('مثل') || sub.includes('حكم') || sub.includes('أمثال')) return 'proverbs';
    if (sub.includes('تراث') || sub.includes('مصطلح')) return 'heritage-terms';
  }

  return 'all';
}

function resolveWordPortalCategory(word: DictionaryWord): 'vocabulary' | 'heritage-terms' {
  if (LEGACY_HERITAGE_WORD_CATEGORIES.has(word.categoryId)) {
    return 'heritage-terms';
  }
  return 'vocabulary';
}

export const SpecialPortalsView: React.FC<SpecialPortalProps> = ({
  portalId,
  selectedCategory: controlledCategory,
  onSelectCategory: onControlledSelectCategory,
  relatedArticles = [],
  initialSubcategory,
  onOpenArticle
}) => {
  const { lang, isRtl } = useLanguage();
  const isEn = lang === 'en';
  const portal = getPortalById(portalId);
  const [internalCategory, setInternalCategory] = useState<string>(() =>
    mapSubcategoryToCategoryId(portalId, initialSubcategory)
  );
  const [filterText, setFilterText] = useState('');
  const [timelineTab, setTimelineTab] = useState<'timeline' | 'documents'>('timeline');

  useEffect(() => {
    setInternalCategory(mapSubcategoryToCategoryId(portalId, initialSubcategory));
    setFilterText('');
    setTimelineTab('timeline');
  }, [portalId, initialSubcategory]);

  const activeCategory = controlledCategory ?? internalCategory;
  const handleSelectCategory = (catId: string) => {
    setInternalCategory(catId);
    onControlledSelectCategory?.(catId);
  };

  const normalizedFilter = useMemo(() => normalizeText(filterText), [filterText]);

  const allTimelineEvents = useMemo(() => wikiStore.getTimeline(), []);
  const dictionaryData = useMemo(() => wikiStore.getDictionary(), []);

  const openTimelineArticle = (ev: TimelineEvent) => {
    if (ev.relatedArticleId) {
      onOpenArticle(ev.relatedArticleId);
      return;
    }
    if (ev.relatedArticleTitle) {
      const found = wikiStore.getArticleBySlugOrTitle(ev.relatedArticleTitle);
      onOpenArticle(found?.id ?? ev.relatedArticleTitle);
    }
  };

  const getRelatedArticleDisplayTitle = (ev: TimelineEvent): string | undefined => {
    if (!ev.relatedArticleTitle && !ev.relatedArticleId) return undefined;
    if (!isEn) return ev.relatedArticleTitle;
    if (ev.relatedArticleId && ARTICLE_ENGLISH_TRANSLATIONS[ev.relatedArticleId]) {
      return ARTICLE_ENGLISH_TRANSLATIONS[ev.relatedArticleId].name;
    }
    const found =
      (ev.relatedArticleId ? wikiStore.getArticleBySlugOrTitle(ev.relatedArticleId) : undefined) ??
      (ev.relatedArticleTitle ? wikiStore.getArticleBySlugOrTitle(ev.relatedArticleTitle) : undefined);
    if (found && ARTICLE_ENGLISH_TRANSLATIONS[found.id]) {
      return ARTICLE_ENGLISH_TRANSLATIONS[found.id].name;
    }
    return ev.relatedArticleTitle;
  };

  if (portalId === 'timeline') {
    const events = allTimelineEvents.filter((ev) => {
      const matchCat = activeCategory === 'all' || ev.categoryId === activeCategory;
      const matchText =
        !normalizedFilter ||
        normalizeText(
          `${ev.year} ${ev.date ?? ''} ${ev.title} ${ev.description} ${ev.relatedArticleTitle ?? ''}`
        ).includes(normalizedFilter);
      return matchCat && matchText;
    });

    const filteredDocs = !normalizedFilter
      ? FEYLI_HISTORICAL_DOCUMENTS
      : FEYLI_HISTORICAL_DOCUMENTS.filter((doc) =>
          normalizeText(
            [
              doc.year,
              doc.date ?? '',
              doc.title,
              doc.issuer,
              doc.summary,
              doc.publicationDetails ?? '',
              doc.verdictDetails ?? '',
              ...(doc.keyProvisions ?? []),
              ...(doc.relatedMeasures ?? [])
            ].join(' ')
          ).includes(normalizedFilter)
        );

    return (
      <div className="space-y-6">
        <section className="bg-white border border-[#c8ccd1] rounded-xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 border-b border-[#eaecf0] pb-4">
            <div className="space-y-1">
              <h2 className="wiki-title text-xl sm:text-2xl font-bold text-[#202122] flex items-center gap-2">
                <span aria-hidden="true">{portal.icon}</span>
                <span>{isEn ? 'Historical Timeline Portal' : portal.title}</span>
              </h2>
              <p className="text-xs sm:text-sm text-[#54595d] leading-relaxed">
                {translatePortalDescription('الخط الزمني', lang, portal.description)}
              </p>
            </div>

            <div
              role="tablist"
              aria-label={isEn ? 'Timeline portal sections' : 'أقسام باب الخط الزمني'}
              className="inline-flex items-center gap-1 p-1 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs self-start shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={timelineTab === 'timeline'}
                onClick={() => setTimelineTab('timeline')}
                className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  timelineTab === 'timeline'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#202122] hover:bg-white'
                }`}
              >
                <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isEn ? 'Timeline' : 'الخط الزمني'} (
                  <span className="font-mono-tabular">{allTimelineEvents.length}</span>)
                </span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={timelineTab === 'documents'}
                onClick={() => setTimelineTab('documents')}
                className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                  timelineTab === 'documents'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#202122] hover:bg-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isEn ? 'Documents & Decrees' : 'الوثائق والقرارات'} (
                  <span className="font-mono-tabular">{FEYLI_HISTORICAL_DOCUMENTS.length}</span>)
                </span>
              </button>
            </div>
          </div>

          {timelineTab === 'timeline' && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleSelectCategory('all')}
                className={`px-3 py-1.5 rounded-xs text-xs sm:text-sm border transition cursor-pointer whitespace-nowrap shrink-0 ${
                  activeCategory === 'all'
                    ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                    : 'bg-[#f8f9fa] text-[#202122] border-[#c8ccd1] hover:border-[#3366cc] hover:text-[#3366cc]'
                }`}
              >
                {isEn ? 'All Eras' : 'جميع الحقب'} (
                <span className="font-mono-tabular">{allTimelineEvents.length}</span>)
              </button>
              {portal.categories.map((cat) => {
                const count = allTimelineEvents.filter((ev) => ev.categoryId === cat.id).length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    className={`px-3 py-1.5 rounded-xs text-xs sm:text-sm border transition cursor-pointer whitespace-nowrap shrink-0 ${
                      activeCategory === cat.id
                        ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                        : 'bg-[#f8f9fa] text-[#202122] border-[#c8ccd1] hover:border-[#3366cc] hover:text-[#3366cc]'
                    }`}
                  >
                    {translateSubcategory(cat.name, lang)} (
                    <span className="font-mono-tabular">{count}</span>)
                  </button>
                );
              })}
            </div>
          )}

          <div className="relative w-full md:w-[420px]">
            <Search
              className={`w-4 h-4 text-[#54595d] absolute ${
                isRtl ? 'right-3' : 'left-3'
              } top-1/2 -translate-y-1/2 pointer-events-none`}
              aria-hidden="true"
            />
            <input
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder={
                isEn
                  ? 'Filter milestones by year or keyword...'
                  : 'تصفية الأحداث حسب السنة أو الكلمة المفتاحية...'
              }
              aria-label={isEn ? 'Filter timeline events' : 'تصفية أحداث الخط الزمني'}
              className={`w-full ${
                isRtl ? 'pr-9 pl-8' : 'pl-9 pr-8'
              } py-2 text-xs sm:text-sm border border-[#a2a9b1] rounded-xs bg-white text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:border-[#3366cc]`}
            />
            {filterText && (
              <button
                type="button"
                onClick={() => setFilterText('')}
                aria-label={isEn ? 'Clear filter' : 'مسح التصفية'}
                className={`absolute ${
                  isRtl ? 'left-2.5' : 'right-2.5'
                } top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {isEn && (
            <div className="text-[11px] text-[#54595d] bg-[#f8f9fa] border border-[#eaecf0] rounded-xs px-3 py-2">
              Primary archival milestone entries and decree excerpts below are preserved in their documented Arabic texts; click any linked article to view its English edition where available.
            </div>
          )}
        </section>

        {timelineTab === 'documents' ? (
          filteredDocs.length === 0 ? (
            <div className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-8 text-center text-xs sm:text-sm text-[#54595d]">
              {isEn
                ? 'No historical documents match your current filter.'
                : 'لا توجد وثائق تاريخية مطابقة للتصفية الحالية.'}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredDocs.map((doc) => (
                <article
                  key={doc.id}
                  className="bg-white border border-[#a2a9b1] rounded-xs p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-[#eaecf0] pb-2.5">
                    <div dir="rtl" className={isEn ? 'text-right sm:text-left' : ''}>
                      <div className="text-[11px] font-semibold text-[#14866d]">{doc.issuer}</div>
                      <h3 className="wiki-title text-lg font-bold text-[#202122] mt-0.5">
                        {doc.title}
                      </h3>
                    </div>
                    <div className="font-mono-tabular text-xs font-bold text-[#3366cc] shrink-0">
                      {doc.date ? `${doc.year} (${doc.date})` : doc.year}
                    </div>
                  </div>

                  <p dir="rtl" className="text-xs sm:text-sm text-[#202122] leading-relaxed">
                    {doc.summary}
                  </p>

                  {doc.keyProvisions && doc.keyProvisions.length > 0 && (
                    <ul
                      dir="rtl"
                      className="space-y-1.5 pr-4 list-disc text-xs text-[#202122]"
                    >
                      {doc.keyProvisions.map((prov) => (
                        <li key={prov} className="leading-relaxed">
                          {prov}
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="pt-2 border-t border-[#eaecf0] flex justify-end">
                    <a
                      href={getArticlePath(doc.articleId)}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onOpenArticle(doc.articleId);
                        }
                      }}
                      className="text-xs font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isEn
                          ? 'Read full Documents & Decrees archive'
                          : 'اقرأ أرشيف الوثائق والقرارات كاملاً'}
                      </span>
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )
        ) : events.length === 0 ? (
          <div className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-8 text-center text-xs sm:text-sm text-[#54595d]">
            {isEn
              ? 'No historical milestones match the current filter.'
              : 'لا توجد محطات تاريخية مطابقة للتصفية الحالية.'}
          </div>
        ) : (
          /* الخط الزمني العمودي */
          <div
            className={`relative border-[#3366cc] space-y-5 ${
              isRtl ? 'border-r-2 mr-4 pr-6' : 'border-l-2 ml-4 pl-6'
            }`}
          >
            {events.map((ev) => {
              const linkedDisplayTitle = getRelatedArticleDisplayTitle(ev);
              return (
                <article
                  key={ev.id}
                  className="relative bg-white border border-[#c8ccd1] rounded-xs p-5"
                >
                  <span
                    aria-hidden="true"
                    className={`absolute ${
                      isRtl ? '-right-[33px]' : '-left-[33px]'
                    } top-6 w-4 h-4 rounded-full bg-[#3366cc] border-4 border-white`}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-block px-2.5 py-0.5 text-xs font-bold font-mono-tabular bg-[#eaf3ff] text-[#2a4b8d] border border-[#3366cc]/25 rounded-xs">
                        {ev.year}
                      </span>
                      {ev.date && (
                        <span className="text-[11px] font-mono-tabular text-[#54595d]">
                          {ev.date}
                        </span>
                      )}
                    </div>
                    {(ev.relatedArticleTitle || ev.relatedArticleId) && (
                      <button
                        type="button"
                        onClick={() => openTimelineArticle(ev)}
                        className="text-xs font-semibold text-[#3366cc] hover:underline cursor-pointer"
                      >
                        {isEn ? 'Read linked article' : 'اقرأ المقالة المرتبطة'}
                        {linkedDisplayTitle ? `: ${linkedDisplayTitle}` : ''}{' '}
                        {isRtl ? '←' : '→'}
                      </button>
                    )}
                  </div>
                  <h3 dir="rtl" className="wiki-title text-lg font-bold text-[#202122] mt-1">
                    {ev.title}
                  </h3>
                  <p dir="rtl" className="text-sm text-[#202122] mt-1.5 leading-relaxed">
                    {ev.description}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // بوابة القاموس والأمثال الشعبية
  const { words, proverbs } = dictionaryData;

  const filteredWords = words.filter((w) => {
    const resolvedCat = resolveWordPortalCategory(w);
    const matchCat =
      activeCategory === 'all' ||
      w.categoryId === activeCategory ||
      resolvedCat === activeCategory;
    const matchQ =
      !normalizedFilter ||
      normalizeText(
        `${w.term} ${w.meaning} ${w.pronunciation ?? ''} ${w.example ?? ''}`
      ).includes(normalizedFilter);
    return matchCat && matchQ;
  });

  const filteredProverbs = proverbs.filter((p) => {
    const matchCat = activeCategory === 'all' || p.categoryId === activeCategory;
    const matchQ =
      !normalizedFilter ||
      normalizeText(`${p.proverb} ${p.meaning} ${p.context ?? ''}`).includes(
        normalizedFilter
      );
    return matchCat && matchQ;
  });

  const getDictionaryCategoryCount = (catId: string): number => {
    if (catId === 'proverbs') return proverbs.length;
    return words.filter(
      (w) => w.categoryId === catId || resolveWordPortalCategory(w) === catId
    ).length;
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-[#c8ccd1] rounded-xs p-5 sm:p-6 space-y-4">
        <div className="space-y-1">
          <h2 className="wiki-title text-xl sm:text-2xl font-bold text-[#202122] flex items-center gap-2">
            <span aria-hidden="true">{portal.icon}</span>
            <span>{isEn ? 'Dictionary & Proverbs Portal' : portal.title}</span>
          </h2>
          <p className="text-xs sm:text-sm text-[#54595d] leading-relaxed">
            {translatePortalDescription('القاموس والأمثال', lang, portal.description)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleSelectCategory('all')}
            className={`px-3 py-1.5 rounded-xs text-xs sm:text-sm border transition cursor-pointer whitespace-nowrap shrink-0 ${
              activeCategory === 'all'
                ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                : 'bg-[#f8f9fa] text-[#202122] border-[#c8ccd1] hover:border-[#3366cc] hover:text-[#3366cc]'
            }`}
          >
            {isEn ? 'All' : 'الكل'} (
            <span className="font-mono-tabular">{words.length + proverbs.length}</span>)
          </button>
          {portal.categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xs text-xs sm:text-sm border transition cursor-pointer whitespace-nowrap shrink-0 ${
                activeCategory === cat.id
                  ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                  : 'bg-[#f8f9fa] text-[#202122] border-[#c8ccd1] hover:border-[#3366cc] hover:text-[#3366cc]'
              }`}
            >
              {translateSubcategory(cat.name, lang)} (
              <span className="font-mono-tabular">{getDictionaryCategoryCount(cat.id)}</span>)
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-[420px]">
          <Search
            className={`w-4 h-4 text-[#54595d] absolute ${
              isRtl ? 'right-3' : 'left-3'
            } top-1/2 -translate-y-1/2 pointer-events-none`}
            aria-hidden="true"
          />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder={
              isEn ? 'Search for a Feyli word or proverb...' : 'ابحث عن مفردة أو مثل شعبي...'
            }
            aria-label={isEn ? 'Search dictionary and proverbs' : 'البحث في القاموس والأمثال الشعبية'}
            className={`w-full ${
              isRtl ? 'pr-9 pl-8' : 'pl-9 pr-8'
            } py-2 text-xs sm:text-sm border border-[#a2a9b1] rounded-xs bg-white text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:border-[#3366cc]`}
          />
          {filterText && (
            <button
              type="button"
              onClick={() => setFilterText('')}
              aria-label={isEn ? 'Clear search' : 'مسح البحث'}
              className={`absolute ${
                isRtl ? 'left-2.5' : 'right-2.5'
              } top-1/2 -translate-y-1/2 text-[#72777d] hover:text-[#202122] cursor-pointer`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {filteredWords.length === 0 && filteredProverbs.length === 0 && (
        <div className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-8 text-center text-xs sm:text-sm text-[#54595d]">
          {isEn
            ? 'No words or proverbs match your current search query.'
            : 'لا توجد مفردات أو أمثال مطابقة لعبارة البحث الحالية.'}
        </div>
      )}

      {filteredWords.length > 0 && (
        <section className="bg-white border border-[#c8ccd1] rounded-xs p-5 sm:p-6">
          <h3 className="wiki-title text-lg font-bold text-[#202122] border-b border-[#eaecf0] pb-2.5 mb-4">
            {isEn ? 'Vocabulary & Terms' : 'المفردات والمصطلحات'} (
            <span className="font-mono-tabular">{filteredWords.length}</span>)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredWords.map((w) => (
              <div
                key={w.id}
                className="p-4 rounded-xs border border-[#eaecf0] bg-[#f8f9fa]"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-base sm:text-lg text-[#3366cc]">
                    {w.term}
                  </span>
                  {w.pronunciation && (
                    <span className="text-xs text-[#54595d]">
                      {isEn ? 'Pronunciation:' : 'النطق:'} {w.pronunciation}
                    </span>
                  )}
                </div>
                <p className="text-sm font-medium text-[#202122] mt-1">
                  {isEn ? 'Meaning:' : 'المعنى:'} {w.meaning}
                </p>
                {w.example && (
                  <p className="text-xs text-[#54595d] mt-2 leading-relaxed">
                    {isEn ? 'Example:' : 'مثال:'} {w.example}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {filteredProverbs.length > 0 && (
        <section className="bg-white border border-[#c8ccd1] rounded-xs p-5 sm:p-6">
          <h3 className="wiki-title text-lg font-bold text-[#202122] border-b border-[#eaecf0] pb-2.5 mb-4">
            {isEn ? 'Folk Proverbs & Wisdom' : 'الأمثال والحكم الشعبية'} (
            <span className="font-mono-tabular">{filteredProverbs.length}</span>)
          </h3>
          <div className="space-y-3">
            {filteredProverbs.map((p) => (
              <div
                key={p.id}
                className={`p-4 rounded-xs border border-[#eaecf0] ${
                  isRtl ? 'border-r-4 border-r-[#ac6600]' : 'border-l-4 border-l-[#ac6600]'
                } bg-[#fef9e7]/40`}
              >
                <p className="font-bold text-base text-[#202122]">«{p.proverb}»</p>
                <p className="text-sm text-[#202122] mt-1">
                  {isEn ? 'Meaning:' : 'المعنى:'} {p.meaning}
                </p>
                {p.context && (
                  <p className="text-xs text-[#54595d] mt-1">{p.context}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {relatedArticles.length > 0 && (
        <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-4 sm:p-5 space-y-2.5">
          <h3 className="text-xs font-bold text-[#202122]">
            {isEn
              ? 'Related encyclopedic articles on Feyli language & heritage:'
              : 'مقالات موسوعية مرتبطة باللغة والتراث الفيلي:'}
          </h3>
          <div className="flex flex-wrap gap-2">
            {relatedArticles.map((art) => {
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
                  className="px-3 py-1.5 bg-white border border-[#c8ccd1] hover:border-[#3366cc] text-xs font-semibold text-[#3366cc] rounded-xs inline-flex items-center gap-1.5 transition"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{loc.name}</span>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
