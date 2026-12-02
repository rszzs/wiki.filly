import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Languages,
  LayoutGrid,
  Quote,
  Search,
  Table2,
  X
} from 'lucide-react';
import {
  FEYLI_DICTIONARY_CATEGORIES,
  FEYLI_DICTIONARY_ENTRIES,
  FEYLI_DICTIONARY_METADATA,
  FEYLI_DICTIONARY_PROVERBS,
  FeyliDictionaryCategoryId
} from '../data/feyliDictionaryData';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import { getDictionaryEnglish, getProverbEnglish } from '../i18n/dictionaryEnglish';
import {
  translateDictionaryCategory,
  translateSubcategory
} from '../i18n/translations';
import { Article, PORTAL_SUBCATEGORY_SUGGESTIONS } from '../types/encyclopedia';
import { getArticlePath, shouldHandleClientNavigation } from '../utils/routes';

interface DictionaryPortalViewProps {
  relatedArticles: Article[];
  initialSubcategory?: string;
  onOpenArticle: (id: string) => void;
}

type DictionaryTab = 'words' | 'proverbs';
type LexiconLayout = 'table' | 'grid';

const HERITAGE_TERM_CATEGORIES = new Set<FeyliDictionaryCategoryId>([
  'heritage_clothing',
  'food',
  'phrases',
  'market_shopping'
]);

function normalizeSearch(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

export function DictionaryPortalView({
  relatedArticles,
  initialSubcategory,
  onOpenArticle
}: DictionaryPortalViewProps) {
  const { lang, isEn, isRtl } = useLanguage();

  const [activeTab, setActiveTab] = useState<DictionaryTab>(
    initialSubcategory === 'الأمثال والحكم' ? 'proverbs' : 'words'
  );
  const [activeSubFilter, setActiveSubFilter] = useState<string>(
    initialSubcategory && initialSubcategory !== 'الكل' ? initialSubcategory : 'الكل'
  );
  const [selectedCategory, setSelectedCategory] = useState<FeyliDictionaryCategoryId | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<LexiconLayout>('table');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    if (!initialSubcategory || initialSubcategory === 'الكل') {
      setActiveSubFilter('الكل');
      return;
    }
    setActiveSubFilter(initialSubcategory);
    if (initialSubcategory === 'الأمثال والحكم') {
      setActiveTab('proverbs');
    } else if (
      initialSubcategory === 'المفردات اللغوية' ||
      initialSubcategory === 'المصطلحات التراثية'
    ) {
      setActiveTab('words');
    }
  }, [initialSubcategory]);

  useEffect(() => {
    if (!copiedKey) return;
    const timer = window.setTimeout(() => setCopiedKey(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copiedKey]);

  const categoryTitleMap = useMemo(() => {
    const map = new Map<FeyliDictionaryCategoryId, string>();
    for (const cat of FEYLI_DICTIONARY_CATEGORIES) {
      map.set(cat.id, translateDictionaryCategory(cat.id, cat.title, lang));
    }
    return map;
  }, [lang]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<FeyliDictionaryCategoryId, number>();
    for (const entry of FEYLI_DICTIONARY_ENTRIES) {
      counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1);
    }
    return counts;
  }, []);

  const normalizedQuery = useMemo(() => normalizeSearch(searchQuery), [searchQuery]);

  const filteredWords = useMemo(() => {
    return FEYLI_DICTIONARY_ENTRIES.filter((entry) => {
      if (
        activeSubFilter === 'المصطلحات التراثية' &&
        !HERITAGE_TERM_CATEGORIES.has(entry.category)
      ) {
        return false;
      }
      if (selectedCategory !== 'all' && entry.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const catTitle = categoryTitleMap.get(entry.category) ?? '';
      const enEntry = getDictionaryEnglish(entry.feyli, entry.category);
      const haystack = normalizeSearch(
        `${entry.feyli} ${entry.arabic} ${entry.note} ${catTitle} ${enEntry?.en ?? ''} ${enEntry?.translit ?? ''} ${enEntry?.noteEn ?? ''}`
      );
      return haystack.includes(normalizedQuery);
    });
  }, [activeSubFilter, selectedCategory, normalizedQuery, categoryTitleMap]);

  const filteredProverbs = useMemo(() => {
    if (!normalizedQuery) return FEYLI_DICTIONARY_PROVERBS;
    return FEYLI_DICTIONARY_PROVERBS.filter((p) => {
      const enProv = getProverbEnglish(p.feyli);
      const haystack = normalizeSearch(
        `${p.feyli} ${p.arabicTranslation} ${p.theme} ${enProv?.en ?? ''} ${enProv?.translit ?? ''} ${enProv?.explanationEn ?? ''}`
      );
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery]);

  const handleCopyText = async (key: string, text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedKey(key);
      }
    } catch {
      setCopiedKey(null);
    }
  };

  const activeCategoryTitle =
    selectedCategory === 'all'
      ? isEn
        ? 'All Semantic Fields'
        : 'جميع الحقول الدلالية'
      : (categoryTitleMap.get(selectedCategory) ?? '');

  const cellAlign = isRtl ? 'text-right' : 'text-left';

  return (
    <div className="space-y-6">
      {/* Header & Trilingual Controls */}
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[#eaecf0] pb-3.5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#54595d]">
              <Languages className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span className="font-semibold text-[#202122]">
                {isEn
                  ? 'Southern Kurdish (Feyli / Ilami) — Trilingual Lexicon'
                  : FEYLI_DICTIONARY_METADATA.dialect}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_DICTIONARY_METADATA.totalWords} {isEn ? 'words' : 'مفردة'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_DICTIONARY_CATEGORIES.length} {isEn ? 'semantic fields' : 'حقلاً دلالياً'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {FEYLI_DICTIONARY_METADATA.totalProverbs} {isEn ? 'proverbs' : 'أمثال شعبية'}
              </span>
            </div>
            <p className="text-xs text-[#54595d] leading-relaxed">
              {isEn
                ? 'Search instantly in Feyli Kurdish, English, Latin transliteration, or Arabic. Filter across 14 semantic categories or explore traditional Feyli proverbs.'
                : 'ابحث فورياً بالمفردة الفيلية أو المقابل العربي أو الإنكليزي، وصفِّ المعجم بحسب الحقل الدلالي أو انتقل إلى قسم الأمثال الشعبية الموثقة.'}
            </p>
          </div>

          {/* Words / Proverbs tabs */}
          <div
            role="tablist"
            aria-label={isEn ? 'Dictionary sections' : 'أقسام بوابة القاموس والأمثال'}
            className="inline-flex items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded-xs self-start lg:self-auto shrink-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'words'}
              onClick={() => {
                setActiveTab('words');
                if (activeSubFilter === 'الأمثال والحكم') setActiveSubFilter('المفردات اللغوية');
              }}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'words'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Vocabulary' : 'معجم المفردات'}</span>
              <span className="font-mono-tabular opacity-85">
                ({FEYLI_DICTIONARY_ENTRIES.length})
              </span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'proverbs'}
              onClick={() => {
                setActiveTab('proverbs');
                setActiveSubFilter('الأمثال والحكم');
              }}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === 'proverbs'
                  ? 'bg-[#3366cc] text-white'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <Quote className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Proverbs' : 'الأمثال الشعبية'}</span>
              <span className="font-mono-tabular opacity-85">
                ({FEYLI_DICTIONARY_PROVERBS.length})
              </span>
            </button>
          </div>
        </div>

        {/* Subcategories bar */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-[#54595d]">
            {isEn ? 'Subcategories:' : 'التخصصات الفرعية:'}
          </span>
          {(['الكل', ...(PORTAL_SUBCATEGORY_SUGGESTIONS['القاموس والأمثال'] ?? [])] as const).map(
            (sub) => {
              const isSelected = activeSubFilter === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    setActiveSubFilter(sub);
                    if (sub === 'الأمثال والحكم') {
                      setActiveTab('proverbs');
                    } else {
                      setActiveTab('words');
                      if (sub === 'الكل' || sub === 'المفردات اللغوية') {
                        setSelectedCategory('all');
                      }
                    }
                  }}
                  className={`px-2.5 py-1 rounded-xs border transition cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#e8f5f1] border-[#14866d] text-[#14866d] font-bold'
                      : 'bg-white border-[#c8ccd1] text-[#202122] hover:border-[#14866d]'
                  }`}
                >
                  {translateSubcategory(sub, lang)}
                </button>
              );
            }
          )}
        </div>

        {/* Search Input + Layout Switch */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="relative flex-1">
            <Search
              className={`w-4 h-4 text-[#72777d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isRtl ? 'right-3' : 'left-3'
              }`}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                activeTab === 'words'
                  ? isEn
                    ? 'Search in Feyli, English, transliteration, or Arabic (e.g., Bawanem, Mother, Gulwani, water)...'
                    : 'ابحث في القاموس بالكردية الفيلية أو العربية أو الإنكليزية (مثل: باوانم، الأم، Gulwani، water)...'
                  : isEn
                    ? 'Search Feyli proverbs in Feyli, English, or Arabic...'
                    : 'ابحث في الأمثال الشعبية الفيلية أو ترجمتها العربية أو الإنكليزية...'
              }
              aria-label={isEn ? 'Search Feyli dictionary' : 'البحث في قاموس اللهجة الفيلية'}
              className="w-full pr-9 pl-9 py-2 text-sm bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc] focus:ring-1 focus:ring-[#3366cc] text-[#202122]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isEn ? 'Clear search' : 'مسح البحث'}
                className={`absolute top-1/2 -translate-y-1/2 p-1 text-[#54595d] hover:text-[#202122] cursor-pointer ${
                  isRtl ? 'left-2.5' : 'right-2.5'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {activeTab === 'words' && (
            <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#c8ccd1] rounded self-end sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => setLayoutMode('table')}
                aria-pressed={layoutMode === 'table'}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition cursor-pointer inline-flex items-center gap-1 ${
                  layoutMode === 'table'
                    ? 'bg-[#eaf3ff] text-[#3366cc] font-bold'
                    : 'text-[#54595d] hover:text-[#202122]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Table' : 'جدول'}</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('grid')}
                aria-pressed={layoutMode === 'grid'}
                className={`px-2.5 py-1.5 text-xs font-medium rounded transition cursor-pointer inline-flex items-center gap-1 ${
                  layoutMode === 'grid'
                    ? 'bg-[#eaf3ff] text-[#3366cc] font-bold'
                    : 'text-[#54595d] hover:text-[#202122]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Cards' : 'بطاقات'}</span>
              </button>
            </div>
          )}
        </div>

        {/* 14 Semantic Categories Filter */}
        {activeTab === 'words' && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-[11px] text-[#54595d]">
              <span className="font-semibold text-[#202122]">
                {isEn
                  ? `Semantic Field: ${activeCategoryTitle}`
                  : `التصنيف حسب الحقل الدلالي: ${activeCategoryTitle}`}
              </span>
              <span className="font-mono-tabular">
                {isEn
                  ? `Showing ${filteredWords.length} of ${FEYLI_DICTIONARY_ENTRIES.length}`
                  : `المعروض: ${filteredWords.length} من ${FEYLI_DICTIONARY_ENTRIES.length}`}
              </span>
            </div>
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label={isEn ? 'Filter by semantic field' : 'تصفية حسب الحقل الدلالي'}
            >
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                aria-pressed={selectedCategory === 'all'}
                className={`px-2.5 py-1.5 text-xs rounded border transition cursor-pointer ${
                  selectedCategory === 'all'
                    ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                    : 'bg-white text-[#202122] border-[#c8ccd1] hover:border-[#3366cc] hover:text-[#3366cc]'
                }`}
              >
                {isEn ? 'All' : 'الكل'} ({FEYLI_DICTIONARY_ENTRIES.length})
              </button>
              {FEYLI_DICTIONARY_CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat.id;
                const count = categoryCounts.get(cat.id) ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    aria-pressed={isActive}
                    className={`px-2.5 py-1.5 text-xs rounded border transition cursor-pointer ${
                      isActive
                        ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                        : 'bg-white text-[#202122] border-[#c8ccd1] hover:border-[#3366cc] hover:text-[#3366cc]'
                    }`}
                  >
                    {translateDictionaryCategory(cat.id, cat.title, lang)}{' '}
                    <span className="font-mono-tabular opacity-80">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Vocabulary Tab */}
      {activeTab === 'words' && (
        <section aria-label={isEn ? 'Feyli vocabulary results' : 'نتائج قاموس المفردات الفيلية'}>
          {filteredWords.length === 0 ? (
            <div className="bg-[#f8f9fa] border border-[#c8ccd1] rounded p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#202122]">
                {isEn
                  ? `No vocabulary entries match "${searchQuery}"`
                  : `لا توجد مفردات مطابقة لبحثك «${searchQuery}»`}
              </p>
              <p className="text-xs text-[#54595d]">
                {isEn
                  ? 'Try another word or reset the semantic field filter to view all entries.'
                  : 'جرّب البحث بكلمة أخرى أو إعادة ضبط الحقل الدلالي لعرض جميع المفردات.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                }}
                className="mt-2 px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded transition cursor-pointer"
              >
                {isEn
                  ? `Show All Words (${FEYLI_DICTIONARY_ENTRIES.length})`
                  : `عرض جميع المفردات (${FEYLI_DICTIONARY_ENTRIES.length})`}
              </button>
            </div>
          ) : layoutMode === 'table' ? (
            <div className="bg-white border border-[#c8ccd1] rounded overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm border-collapse">
                  <thead className="bg-[#eaecf0] text-[#202122] text-xs border-b border-[#c8ccd1]">
                    <tr>
                      <th className={`py-2.5 px-3 ${cellAlign} font-bold w-12 font-mono-tabular`}>
                        #
                      </th>
                      <th className={`py-2.5 px-3 ${cellAlign} font-bold w-44`}>
                        {isEn ? 'Feyli Kurdish' : 'المفردة بالفيلية'}
                      </th>
                      <th className={`py-2.5 px-3 ${cellAlign} font-bold w-48`}>
                        {isEn ? 'English Meaning' : 'المعنى بالعربية'}
                      </th>
                      <th className={`py-2.5 px-3 ${cellAlign} font-bold w-44`}>
                        {isEn ? 'Arabic' : 'المعنى بالإنكليزية'}
                      </th>
                      <th className={`py-2.5 px-3 ${cellAlign} font-bold w-40`}>
                        {isEn ? 'Semantic Field' : 'الحقل الدلالي'}
                      </th>
                      <th className={`py-2.5 px-3 ${cellAlign} font-bold`}>
                        {isEn ? 'Notes' : 'ملاحظات'}
                      </th>
                      <th className="py-2.5 px-3 text-center font-bold w-14">
                        {isEn ? 'Copy' : 'نسخ'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eaecf0]">
                    {filteredWords.map((entry, index) => {
                      const catTitle = categoryTitleMap.get(entry.category) ?? entry.category;
                      const enEntry = getDictionaryEnglish(entry.feyli, entry.category);
                      const isCopied = copiedKey === entry.id;
                      return (
                        <tr
                          key={entry.id}
                          className="hover:bg-[#f8f9fa] transition-colors align-top"
                        >
                          <td className="py-2.5 px-3 text-xs text-[#72777d] font-mono-tabular">
                            {index + 1}
                          </td>
                          <td className="py-2.5 px-3">
                            <div
                              dir="rtl"
                              className="font-bold text-[15px] text-[#202122] wiki-title"
                            >
                              {entry.feyli}
                            </div>
                            {enEntry?.translit && (
                              <div className="text-[11px] font-mono-tabular text-[#54595d]">
                                {enEntry.translit}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-[#202122] font-medium">
                            {isEn ? enEntry?.en ?? entry.arabic : entry.arabic}
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[#3366cc] font-medium">
                            {isEn ? (
                              <span dir="rtl">{entry.arabic}</span>
                            ) : (
                              enEntry?.en ?? '—'
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-xs">
                            <button
                              type="button"
                              onClick={() => setSelectedCategory(entry.category)}
                              className={`text-[#3366cc] hover:underline ${cellAlign} cursor-pointer`}
                            >
                              {catTitle}
                            </button>
                          </td>
                          <td className="py-2.5 px-3 text-xs text-[#54595d] leading-relaxed">
                            {isEn ? enEntry?.noteEn || '—' : entry.note || '—'}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyText(
                                  entry.id,
                                  `${entry.feyli}${enEntry?.translit ? ` (${enEntry.translit})` : ''} — ${entry.arabic}${enEntry?.en ? ` / ${enEntry.en}` : ''}`
                                )
                              }
                              title={isEn ? 'Copy word and translation' : 'نسخ المفردة ومعناها'}
                              aria-label={isEn ? `Copy ${entry.feyli}` : `نسخ المفردة ${entry.feyli}`}
                              className="p-1.5 text-[#54595d] hover:text-[#3366cc] rounded transition cursor-pointer inline-flex items-center justify-center"
                            >
                              {isCopied ? (
                                <Check className="w-3.5 h-3.5 text-[#14866d]" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredWords.map((entry) => {
                const catTitle = categoryTitleMap.get(entry.category) ?? entry.category;
                const enEntry = getDictionaryEnglish(entry.feyli, entry.category);
                const isCopied = copiedKey === entry.id;
                return (
                  <article
                    key={entry.id}
                    className="bg-white border border-[#c8ccd1] rounded p-3.5 flex flex-col justify-between gap-2 hover:border-[#3366cc] transition"
                  >
                    <div className="space-y-1">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3
                            dir="rtl"
                            className="wiki-title text-lg font-bold text-[#202122] leading-snug"
                          >
                            {entry.feyli}
                          </h3>
                          {enEntry?.translit && (
                            <span className="text-[11px] font-mono-tabular text-[#54595d]">
                              {enEntry.translit}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              entry.id,
                              `${entry.feyli}${enEntry?.translit ? ` (${enEntry.translit})` : ''} — ${entry.arabic}${enEntry?.en ? ` / ${enEntry.en}` : ''}`
                            )
                          }
                          title={isEn ? 'Copy word and translation' : 'نسخ المفردة ومعناها'}
                          aria-label={isEn ? `Copy ${entry.feyli}` : `نسخ المفردة ${entry.feyli}`}
                          className="p-1 text-[#54595d] hover:text-[#3366cc] transition cursor-pointer shrink-0"
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-[#14866d]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-[#3366cc]">
                        {isEn ? enEntry?.en ?? entry.arabic : entry.arabic}
                      </p>
                      <p className="text-xs text-[#54595d]">
                        {isEn ? (
                          <span dir="rtl">{entry.arabic}</span>
                        ) : (
                          enEntry?.en ?? ''
                        )}
                      </p>
                      {(isEn ? enEntry?.noteEn : entry.note) && (
                        <p className="text-xs text-[#54595d] leading-relaxed pt-0.5">
                          {isEn ? enEntry?.noteEn : entry.note}
                        </p>
                      )}
                    </div>
                    <div className="pt-2 border-t border-[#eaecf0] flex items-center justify-between text-[11px] text-[#54595d]">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(entry.category)}
                        className="text-[#3366cc] hover:underline cursor-pointer"
                      >
                        {catTitle}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Proverbs Tab */}
      {activeTab === 'proverbs' && (
        <section aria-label={isEn ? 'Feyli proverbs' : 'الأمثال الشعبية الفيلية'} className="space-y-3">
          {filteredProverbs.length === 0 ? (
            <div className="bg-[#f8f9fa] border border-[#c8ccd1] rounded p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#202122]">
                {isEn
                  ? `No proverbs match "${searchQuery}"`
                  : `لا توجد أمثال مطابقة لبحثك «${searchQuery}»`}
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-2 px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded transition cursor-pointer"
              >
                {isEn
                  ? `Show All Proverbs (${FEYLI_DICTIONARY_PROVERBS.length})`
                  : `عرض جميع الأمثال (${FEYLI_DICTIONARY_PROVERBS.length})`}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {filteredProverbs.map((proverb, idx) => {
                const enProv = getProverbEnglish(proverb.feyli);
                const isCopied = copiedKey === proverb.id;
                return (
                  <article
                    key={proverb.id}
                    className="bg-white border border-[#c8ccd1] rounded p-4 sm:p-5 flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-[#54595d]">
                        <span className="font-mono-tabular">
                          {isEn ? `Proverb #${idx + 1}` : `مثل #${idx + 1} · ${proverb.theme}`}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopyText(
                              proverb.id,
                              isEn && enProv
                                ? `"${proverb.feyli}" (${enProv.translit}) — ${enProv.en}`
                                : `«${proverb.feyli}» — ${proverb.arabicTranslation}`
                            )
                          }
                          title={isEn ? 'Copy proverb and translation' : 'نسخ المثل الفيلي وترجمته'}
                          aria-label={isEn ? `Copy proverb ${idx + 1}` : `نسخ المثل ${idx + 1}`}
                          className="inline-flex items-center gap-1 text-[11px] text-[#54595d] hover:text-[#3366cc] transition cursor-pointer"
                        >
                          {isCopied ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#14866d]" />
                              <span className="text-[#14866d]">
                                {isEn ? 'Copied' : 'نُسخ'}
                              </span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>{isEn ? 'Copy' : 'نسخ'}</span>
                            </>
                          )}
                        </button>
                      </div>
                      <blockquote
                        dir="rtl"
                        className="wiki-title text-lg font-bold text-[#202122] leading-relaxed"
                      >
                        «{proverb.feyli}»
                      </blockquote>
                      {enProv?.translit && (
                        <p className="text-xs font-mono-tabular text-[#54595d]">
                          {enProv.translit}
                        </p>
                      )}
                      <p className="text-sm font-semibold text-[#202122] leading-relaxed">
                        {isEn && enProv ? enProv.en : proverb.arabicTranslation}
                      </p>
                      {isEn && enProv?.explanationEn ? (
                        <p className="text-xs text-[#54595d] leading-relaxed">
                          {enProv.explanationEn}
                        </p>
                      ) : enProv?.en ? (
                        <p className="text-xs text-[#54595d] leading-relaxed" dir="ltr">
                          {enProv.en}
                        </p>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Related Encyclopedia Articles */}
      {relatedArticles.length > 0 && (
        <section className="border-t border-[#eaecf0] pt-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="wiki-title text-lg font-bold text-[#202122]">
              {isEn
                ? 'Related Encyclopedia Articles on Feyli Language & Heritage'
                : 'مقالات موسوعية مرتبطة باللهجة والتراث الفيلي'}
            </h2>
            <span className="text-xs text-[#54595d] font-mono-tabular">
              {relatedArticles.length} {isEn ? 'articles' : 'مقالات'}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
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
                  className={`block p-3.5 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#eaecf0] hover:border-[#3366cc] rounded transition ${cellAlign} group`}
                >
                  <div className="font-bold text-sm text-[#3366cc] group-hover:underline">
                    {loc.name}
                  </div>
                  <p className="text-xs text-[#54595d] mt-1 line-clamp-2 leading-relaxed">
                    {loc.subtitle}
                  </p>
                </a>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
