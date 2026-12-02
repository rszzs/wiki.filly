import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  FilePlus2,
  Globe,
  History,
  LogIn,
  LogOut,
  Menu,
  Moon,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  User,
  X
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import { getSiteBrand, t3 } from '../i18n/translations';
import { Article, SystemSettings, WikiPortal } from '../types/encyclopedia';
import { getHomePath, shouldHandleClientNavigation } from '../utils/routes';
import { stripWikitext } from './CitationText';
import { PortraitMedallion } from './PortraitMedallion';

export type PublicPage =
  | 'home'
  | 'directory'
  | 'article'
  | 'about'
  | 'search'
  | 'legal'
  | 'contributions'
  | 'sitemap'
  | 'not-found';

interface HeaderProps {
  articles: Article[];
  settings: SystemSettings;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
  onNavigateHome: () => void;
  onSelectArticle: (id: string) => void;
  onOpenSearch?: (query?: string) => void;
  onOpenNewArticle: (opts?: { initialTitle?: string; initialPortal?: WikiPortal } | string) => void;
  onToggleMobileSidebar: () => void;
  bookmarkedIds?: string[];
  onRemoveBookmark?: (id: string) => void;
  onClearBookmarks?: () => void;
  isSignedIn?: boolean;
  isEmailVerified?: boolean;
  isAdmin?: boolean;
  userDisplayName?: string | null;
  userEmail?: string | null;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onResendVerification?: () => void;
  onRefreshVerification?: () => void;
  onOpenContributions?: () => void;
  onOpenAdmin?: () => void;
}

const normalizeSearchText = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ')
    .trim();

export function Header({
  articles,
  settings,
  isDarkMode,
  onToggleDarkMode,
  onNavigateHome,
  onSelectArticle,
  onOpenSearch,
  onOpenNewArticle,
  onToggleMobileSidebar,
  bookmarkedIds = [],
  onRemoveBookmark,
  onClearBookmarks,
  isSignedIn = false,
  isEmailVerified = true,
  isAdmin = false,
  userDisplayName,
  userEmail,
  onSignIn,
  onSignOut,
  onResendVerification,
  onRefreshVerification,
  onOpenContributions,
  onOpenAdmin
}: HeaderProps) {
  const { lang, isEn, isRtl, setLang } = useLanguage();
  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);
  const currentLangMeta =
    SUPPORTED_LANGUAGES.find((item) => item.code === lang) ?? SUPPORTED_LANGUAGES[0];
  const searchPlaceholder = t3(
    lang,
    'ابحث في الشخصيات، المدن، العشائر، أو الوثائق...',
    'لە کەسایەتییەیل، شارەیل، عەشیرەتەیل یا بەڵگەنامەیل بگەڕیە...',
    'Search biographies, cities, tribes, or documents...'
  );

  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isBookmarksOpen, setIsBookmarksOpen] = useState(false);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);
  const langMenuRef = useRef<HTMLDivElement>(null);
  const bookmarksRef = useRef<HTMLDivElement>(null);
  const accountRef = useRef<HTMLDivElement>(null);

  const bookmarkedArticles = useMemo(() => {
    if (bookmarkedIds.length === 0) return [];
    const byId = new Map(articles.map((a) => [a.id, a]));
    return bookmarkedIds
      .map((id) => byId.get(id))
      .filter((a): a is Article => Boolean(a));
  }, [articles, bookmarkedIds]);

  const trimmedQuery = query.trim();
  const normalizedQuery = useMemo(() => normalizeSearchText(trimmedQuery), [trimmedQuery]);

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return [];
    const tokens = normalizedQuery.split(' ').filter(Boolean);

    return articles
      .map((art) => {
        const loc = getLocalizedArticle(art, lang);
        const nameNorm = normalizeSearchText(`${art.name} ${loc.name}`);
        const subtitleNorm = normalizeSearchText(`${art.subtitle} ${loc.subtitle}`);
        const summaryNorm = normalizeSearchText(
          `${stripWikitext(art.summary)} ${stripWikitext(loc.summary)}`
        );
        const metaNorm = normalizeSearchText(
          `${art.portal} ${loc.portalLabel} ${art.field} ${loc.field} ${art.categories.join(' ')} ${(art.subcategories ?? []).join(' ')}`
        );

        let score = 0;
        if (nameNorm === normalizedQuery) score += 120;
        else if (nameNorm.startsWith(normalizedQuery)) score += 90;
        else if (nameNorm.includes(normalizedQuery)) score += 65;

        if (subtitleNorm.includes(normalizedQuery)) score += 35;
        if (metaNorm.includes(normalizedQuery)) score += 28;
        if (summaryNorm.includes(normalizedQuery)) score += 16;

        if (tokens.length > 1) {
          const combined = `${nameNorm} ${subtitleNorm} ${metaNorm} ${summaryNorm}`;
          if (tokens.every((t) => combined.includes(t))) {
            score += 22;
          }
        }

        return { article: art, loc, score };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 7);
  }, [articles, normalizedQuery, lang]);

  const exactMatchExists = useMemo(() => {
    if (!normalizedQuery) return false;
    return articles.some((art) => {
      const loc = getLocalizedArticle(art, lang);
      return (
        normalizeSearchText(art.name) === normalizedQuery ||
        normalizeSearchText(loc.name) === normalizedQuery
      );
    });
  }, [articles, normalizedQuery, lang]);

  const canCreateFromQuery = trimmedQuery.length >= 2 && !exactMatchExists;

  useEffect(() => {
    setActiveIndex(0);
  }, [normalizedQuery]);

  useEffect(() => {
    if (isMobileSearchOpen) {
      window.setTimeout(() => mobileInputRef.current?.focus(), 40);
    }
  }, [isMobileSearchOpen]);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      const target = event.target as Node;
      const insideDesktop = desktopSearchRef.current?.contains(target);
      const insideMobile = mobileSearchRef.current?.contains(target);
      if (!insideDesktop && !insideMobile) {
        setIsDropdownOpen(false);
      }
      if (!langMenuRef.current?.contains(target)) {
        setIsLangMenuOpen(false);
      }
      if (!bookmarksRef.current?.contains(target)) {
        setIsBookmarksOpen(false);
      }
      if (!accountRef.current?.contains(target)) {
        setIsAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const handleSelectResult = (articleId: string) => {
    onSelectArticle(articleId);
    setQuery('');
    setIsDropdownOpen(false);
    setIsMobileSearchOpen(false);
  };

  const handleCreateFromQuery = () => {
    const draft = trimmedQuery;
    setQuery('');
    setIsDropdownOpen(false);
    setIsMobileSearchOpen(false);
    onOpenNewArticle(draft);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!trimmedQuery) {
      if (onOpenSearch) {
        onOpenSearch('');
        setIsMobileSearchOpen(false);
      }
      return;
    }
    if (searchResults.length > 0 && activeIndex < searchResults.length) {
      handleSelectResult(searchResults[activeIndex].article.id);
    } else if (onOpenSearch) {
      onOpenSearch(trimmedQuery);
      setIsDropdownOpen(false);
      setIsMobileSearchOpen(false);
    } else if (canCreateFromQuery) {
      handleCreateFromQuery();
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setIsDropdownOpen(false);
      setIsMobileSearchOpen(false);
      return;
    }
    if (!isDropdownOpen || !trimmedQuery) return;
    const totalItems = searchResults.length + (canCreateFromQuery ? 1 : 0);
    if (totalItems === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % totalItems);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + totalItems) % totalItems);
    }
  };

  const renderSearchDropdown = () => {
    if (!isDropdownOpen || !trimmedQuery) return null;
    return (
      <div
        role="listbox"
        className="absolute top-full inset-x-0 mt-1.5 bg-white border border-[#a2a9b1] rounded-xs shadow-lg overflow-hidden z-50 max-h-[65vh] overflow-y-auto"
      >
        {searchResults.length > 0 ? (
          <div className="divide-y divide-[#eaecf0]">
            {searchResults.map(({ article, loc }, idx) => {
              const isActive = idx === activeIndex;
              return (
                <button
                  key={article.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleSelectResult(article.id)}
                  className={`w-full px-3 py-2.5 flex items-center gap-3 transition cursor-pointer ${
                    isRtl ? 'text-right' : 'text-left'
                  } ${isActive ? 'bg-[#eaf3ff]' : 'hover:bg-[#f8f9fa]'}`}
                >
                  <PortraitMedallion
                    articleId={article.id}
                    initials={article.initials}
                    name={loc.name}
                    tone={article.accentTone}
                    imageUrl={article.imageUrl}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-[#202122] truncate">
                        {loc.name}
                      </span>
                      <span className="text-[10.5px] font-medium text-[#14866d] shrink-0">
                        {loc.portalLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#54595d] truncate mt-0.5">{loc.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="px-4 py-3 text-xs text-[#54595d]">
            {lang === 'en' ? (
              <>
                No matching entries for <strong className="text-[#202122]">"{trimmedQuery}"</strong>.
              </>
            ) : lang === 'sdh' ? (
              <>
                هیچ وتارێگ وە ناو <strong className="text-[#202122]">«{trimmedQuery}»</strong> نەدۆزیایەو.
              </>
            ) : (
              <>
                لا توجد مقالة مطابقة لـ <strong className="text-[#202122]">«{trimmedQuery}»</strong>.
              </>
            )}
          </div>
        )}

        <div className="bg-[#f8f9fa] border-t border-[#eaecf0] flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          {onOpenSearch && (
            <button
              type="button"
              onClick={() => {
                onOpenSearch(trimmedQuery);
                setIsDropdownOpen(false);
                setIsMobileSearchOpen(false);
              }}
              className="text-xs font-semibold text-[#3366cc] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t3(
                  lang,
                  `عرض كافة النتائج لـ «${trimmedQuery}»`,
                  `پیشاندان گشت ئەنجامەیل «${trimmedQuery}»`,
                  `All results for "${trimmedQuery}"`
                )}
              </span>
            </button>
          )}

          {canCreateFromQuery && (
            <button
              type="button"
              onClick={handleCreateFromQuery}
              className="text-xs font-semibold text-[#14866d] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {t3(
                  lang,
                  `أنشئ «${trimmedQuery}»`,
                  `وتار «${trimmedQuery}» بنویس`,
                  `Create "${trimmedQuery}"`
                )}
              </span>
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <header className="wiki-site-header bg-white/95 backdrop-blur-md border-b border-[#eaecf0] sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
        {/* Start: Mobile menu button + crisp single-line Brand Lockup */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink-0">
          <button
            type="button"
            onClick={onToggleMobileSidebar}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 -ms-1 rounded text-[#202122] hover:bg-[#f8f9fa] transition cursor-pointer shrink-0"
            aria-label={isEn ? 'Open navigation menu' : 'فتح القائمة الجانبية'}
          >
            <Menu className="w-5 h-5" aria-hidden="true" />
          </button>

          <a
            href={getHomePath()}
            onClick={(e) => {
              if (shouldHandleClientNavigation(e)) {
                e.preventDefault();
                onNavigateHome();
              }
            }}
            className="flex items-center gap-2.5 group min-w-0"
          >
            <div
              className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 flex items-center justify-center"
              aria-hidden="true"
            >
              <svg viewBox="0 0 64 64" className="w-full h-full">
                <defs>
                  <radialGradient id="wikiGlobeGrad" cx="38%" cy="32%" r="65%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="65%" stopColor="#e5e9ef" />
                    <stop offset="100%" stopColor="#c5ccd6" />
                  </radialGradient>
                </defs>
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="url(#wikiGlobeGrad)"
                  stroke="#a2a9b1"
                  strokeWidth="1.5"
                />
                <ellipse cx="32" cy="32" rx="14" ry="27.5" fill="none" stroke="#8a9199" strokeWidth="1" />
                <ellipse cx="32" cy="32" rx="27.5" ry="12" fill="none" stroke="#8a9199" strokeWidth="1" />
                <line x1="6" y1="22" x2="58" y2="22" stroke="#a2a9b1" strokeWidth="0.9" />
                <line x1="6" y1="42" x2="58" y2="42" stroke="#a2a9b1" strokeWidth="0.9" />
                <text
                  x="32"
                  y="38"
                  textAnchor="middle"
                  fontFamily="Amiri, serif"
                  fontSize="24"
                  fontWeight="700"
                  fill="#202122"
                  className="wiki-logo-letter"
                >
                  {isEn ? 'W' : 'ف'}
                </text>
              </svg>
            </div>
            <span className="wiki-title text-lg sm:text-[21px] font-bold text-[#202122] tracking-tight leading-none group-hover:text-[#3366cc] transition whitespace-nowrap">
              {brand.name}
            </span>
          </a>
        </div>

        {/* Center: Instant Search Bar on Tablet & Laptop (md+) */}
        <div ref={desktopSearchRef} className="hidden md:block flex-1 max-w-md lg:max-w-lg relative">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className={`w-4 h-4 text-[#72777d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isRtl ? 'right-3' : 'left-3'
              }`}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              aria-label={isEn ? 'Search Wiki Feyli' : 'البحث الفوري في ويكي فيلي'}
              className={`w-full py-1.5 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs text-sm text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:bg-white focus:border-[#3366cc] transition ${
                isRtl ? 'pr-9 pl-8' : 'pl-9 pr-8'
              }`}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setIsDropdownOpen(false);
                }}
                aria-label={isEn ? 'Clear search' : 'مسح نص البحث'}
                className={`absolute top-1/2 -translate-y-1/2 p-1 text-[#72777d] hover:text-[#202122] cursor-pointer ${
                  isRtl ? 'left-2' : 'right-2'
                }`}
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </form>
          {renderSearchDropdown()}
        </div>

        {/* End: Clean compact actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile Search Toggle (< md) */}
          <button
            type="button"
            onClick={() => setIsMobileSearchOpen((v) => !v)}
            aria-expanded={isMobileSearchOpen}
            aria-label={isEn ? 'Toggle search' : 'فتح البحث'}
            className={`md:hidden inline-flex items-center justify-center w-10 h-10 rounded transition cursor-pointer ${
              isMobileSearchOpen
                ? 'bg-[#eaf3ff] text-[#3366cc]'
                : 'text-[#202122] hover:bg-[#f8f9fa]'
            }`}
          >
            {isMobileSearchOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Search className="w-5 h-5" aria-hidden="true" />
            )}
          </button>

          {/* Language Selector Menu (Arabic / Southern Kurdish / English) */}
          <div ref={langMenuRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsLangMenuOpen((v) => !v);
                setIsBookmarksOpen(false);
                setIsAccountOpen(false);
              }}
              aria-expanded={isLangMenuOpen}
              aria-haspopup="menu"
              title={t3(lang, 'اختيار لغة الموسوعة', 'هەڵبژاردنی زمان موسوعە', 'Choose encyclopedia language')}
              aria-label={t3(lang, 'اختيار لغة الموسوعة', 'هەڵبژاردنی زمان موسوعە', 'Choose encyclopedia language')}
              className="inline-flex items-center justify-center gap-1 h-9 px-2.5 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span>{currentLangMeta.shortLabel}</span>
              <ChevronDown className="w-3 h-3 text-[#72777d] shrink-0" aria-hidden="true" />
            </button>

            {isLangMenuOpen && (
              <div
                role="menu"
                aria-label={t3(lang, 'لغات الموسوعة', 'زمانەیل موسوعە', 'Encyclopedia languages')}
                className="absolute end-0 mt-1.5 w-52 bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded-xs shadow-lg z-50 overflow-hidden py-1"
              >
                <div className="px-3 py-1.5 text-[10.5px] font-bold text-[#72777d] dark:text-slate-400 border-b border-[#eaecf0] dark:border-slate-800">
                  {t3(lang, 'لغة العرض', 'زمان پیشاندان', 'Display Language')}
                </div>
                {SUPPORTED_LANGUAGES.map((option) => {
                  const isActive = option.code === lang;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isActive}
                      onClick={() => {
                        setLang(option.code);
                        setIsLangMenuOpen(false);
                      }}
                      className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-xs transition cursor-pointer ${
                        isActive
                          ? 'bg-[#eaf3ff] dark:bg-slate-800 text-[#2a4b8d] dark:text-sky-300 font-bold'
                          : 'text-[#202122] dark:text-slate-100 hover:bg-[#f8f9fa] dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span dir={option.dir} className="truncate">
                        {option.nativeLabel}
                      </span>
                      {isActive ? (
                        <Check className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
                      ) : (
                        <span className="text-[10px] font-mono-tabular text-[#72777d] uppercase shrink-0">
                          {option.code}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dark Mode Toggle (Clean Icon Button) */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-pressed={isDarkMode}
            aria-label={
              isDarkMode
                ? t3(lang, 'الوضع النهاري', 'شێوازی ڕووژانە', 'Switch to light mode')
                : t3(lang, 'الوضع الليلي', 'شێوازی شەوانە', 'Switch to night mode')
            }
            title={
              isDarkMode
                ? t3(lang, 'الوضع النهاري', 'شێوازی ڕووژانە', 'Switch to light mode')
                : t3(lang, 'الوضع الليلي', 'شێوازی شەوانە', 'Switch to night mode')
            }
            className="inline-flex items-center justify-center w-9 h-9 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs transition cursor-pointer shrink-0"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-[#f0b443]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#54595d]" aria-hidden="true" />
            )}
          </button>

          {/* Saved Reading List (Bookmarks) */}
          <div ref={bookmarksRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsBookmarksOpen((v) => !v);
                setIsAccountOpen(false);
                setIsLangMenuOpen(false);
              }}
              aria-expanded={isBookmarksOpen}
              aria-label={t3(lang, 'المقالات المحفوظة للقراءة لاحقاً', 'وتارەیل هەڵگیریای ئەڕا خوەنستن', 'Saved reading list')}
              title={t3(lang, 'المقالات المحفوظة للقراءة لاحقاً', 'وتارەیل هەڵگیریای ئەڕا خوەنستن', 'Saved reading list')}
              className="relative inline-flex items-center justify-center w-9 h-9 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs transition cursor-pointer shrink-0"
            >
              <Bookmark
                className={`w-4 h-4 ${
                  bookmarkedArticles.length > 0 ? 'text-[#3366cc] fill-[#3366cc]/20' : 'text-[#54595d]'
                }`}
                aria-hidden="true"
              />
              {bookmarkedArticles.length > 0 && (
                <span className="absolute -top-1.5 -end-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#3366cc] text-white font-mono-tabular text-[10px] font-bold flex items-center justify-center leading-none">
                  {bookmarkedArticles.length}
                </span>
              )}
            </button>

            {isBookmarksOpen && (
              <div className="absolute end-0 mt-1.5 w-72 sm:w-80 bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded-xs shadow-lg z-50 overflow-hidden">
                <div className="px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-slate-800/80 border-b border-[#eaecf0] dark:border-slate-700 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#202122] dark:text-slate-100">
                    <Bookmark className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                    <span>{t3(lang, 'القراءة لاحقاً', 'لیست خوەنستن', 'Reading List')}</span>
                    <span className="font-mono-tabular text-[11px] text-[#54595d] dark:text-slate-400">
                      ({bookmarkedArticles.length})
                    </span>
                  </div>
                  {bookmarkedArticles.length > 0 && onClearBookmarks && (
                    <button
                      type="button"
                      onClick={onClearBookmarks}
                      className="text-[11px] text-[#b32424] hover:underline font-medium cursor-pointer"
                    >
                      {t3(lang, 'مسح الكل', 'سڕینەوەی گشتی', 'Clear all')}
                    </button>
                  )}
                </div>

                {bookmarkedArticles.length === 0 ? (
                  <div className="p-5 text-center space-y-1.5 text-xs text-[#54595d] dark:text-slate-400">
                    <Bookmark className="w-5 h-5 mx-auto text-[#a2a9b1]" aria-hidden="true" />
                    <p className="font-semibold text-[#202122] dark:text-slate-200">
                      {t3(lang, 'لا توجد مقالات محفوظة بعد', 'هێشتا هیچ وتارێگ هەڵنەگیریایە', 'No saved articles yet')}
                    </p>
                    <p className="text-[11px] leading-relaxed">
                      {t3(
                        lang,
                        'اضغط على زر «حفظ» داخل أي مقالة لتكوين قائمة قراءتك الخاصة.',
                        'لە ناو هەر وتارێگ دوگمەی «هەڵگرتن» بگرە ئەڕا دروستکردنی لیست خوەنستن خوەد.',
                        'Tap "Save" inside any article to build your personal reading list.'
                      )}
                    </p>
                  </div>
                ) : (
                  <ul className="max-h-72 overflow-y-auto divide-y divide-[#eaecf0] dark:divide-slate-800">
                    {bookmarkedArticles.map((art) => {
                      const loc = getLocalizedArticle(art, lang);
                      return (
                        <li
                          key={art.id}
                          className="flex items-center gap-2 px-3 py-2.5 hover:bg-[#f8f9fa] dark:hover:bg-slate-800/60"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              onSelectArticle(art.id);
                              setIsBookmarksOpen(false);
                            }}
                            className="flex-1 min-w-0 text-start cursor-pointer"
                          >
                            <div className="text-xs font-bold text-[#202122] dark:text-slate-100 hover:text-[#3366cc] truncate">
                              {loc.name}
                            </div>
                            <div className="text-[11px] text-[#54595d] dark:text-slate-400 truncate">
                              {loc.portalLabel}
                            </div>
                          </button>
                          {onRemoveBookmark && (
                            <button
                              type="button"
                              onClick={() => onRemoveBookmark(art.id)}
                              aria-label={t3(lang, 'إزالة من المحفوظات', 'لابردن لە هەڵگیریایەیل', 'Remove bookmark')}
                              className="p-1 text-[#72777d] hover:text-[#b32424] cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Sign In / User Account Menu */}
          {(onSignIn || isSignedIn) && (
            <div ref={accountRef} className="relative">
              {!isSignedIn ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  aria-label={t3(lang, 'تسجيل الدخول أو إنشاء حساب', 'چوونە ژوورەوە یا تۆمارکردن', 'Sign in or Register')}
                  title={t3(lang, 'تسجيل الدخول أو إنشاء حساب بالبريد والرمز', 'چوونە ژوورەوە یا دروستکردنی هەژمار', 'Sign in or create an account')}
                  className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
                  <span className="hidden lg:inline">
                    {t3(lang, 'تسجيل الدخول', 'چوونە ژوورەوە', 'Sign in')}
                  </span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsAccountOpen((v) => !v);
                      setIsBookmarksOpen(false);
                      setIsLangMenuOpen(false);
                    }}
                    aria-expanded={isAccountOpen}
                    aria-label={t3(lang, 'قائمة الحساب', 'لیستی هەژمار', 'Account menu')}
                    title={userDisplayName || userEmail || t3(lang, 'حسابي', 'هەژمارەکەم', 'My Account')}
                    className="inline-flex items-center justify-center gap-1.5 h-9 px-2.5 bg-[#eaf3ff] hover:bg-[#dcebff] text-[#1d4ed8] border border-[#93b4f0] rounded-xs text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <User className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="hidden lg:inline max-w-[100px] truncate">
                      {userDisplayName || t3(lang, 'حسابي', 'هەژمارەکەم', 'Account')}
                    </span>
                  </button>

                  {isAccountOpen && (
                    <div className="absolute end-0 mt-1.5 w-64 bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded-xs shadow-lg z-50 overflow-hidden text-xs">
                      <div className="px-3.5 py-2.5 bg-[#f8f9fa] dark:bg-slate-800/80 border-b border-[#eaecf0] dark:border-slate-700">
                        <div className="font-bold text-[#202122] dark:text-slate-100 truncate">
                          {userDisplayName ||
                            (isEmailVerified
                              ? t3(lang, 'مساهم موثّق', 'بەشداربوی پشتڕاستکریای', 'Verified Contributor')
                              : t3(lang, 'مساهم مسجّل', 'بەشداربوی تۆمارکریای', 'Registered Member'))}
                        </div>
                        {userEmail && (
                          <div className="text-[11px] text-[#54595d] dark:text-slate-400 truncate mt-0.5">
                            {userEmail}
                          </div>
                        )}
                      </div>
                      {!isEmailVerified && (
                        <div className="px-3.5 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 space-y-2">
                          <div className="flex items-start gap-1.5 text-[11px] text-[#8a5300] dark:text-amber-300 leading-snug">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>
                              {t3(
                                lang,
                                'يرجى تفعيل بريدك الإلكتروني عبر الرابط المرسل لإرسال المساهمات.',
                                'تکایە ئیمەیڵەکەد چالاک بکە ئەڕا ناردنی بەشداری.',
                                'Verify your email link to submit contributions.'
                              )}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {onResendVerification && (
                              <button
                                type="button"
                                onClick={onResendVerification}
                                className="flex-1 py-1 px-2 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-800 text-[#8a5300] dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-xs text-[11px] font-semibold cursor-pointer"
                              >
                                {t3(lang, 'إعادة الإرسال', 'ناردنەوە', 'Resend link')}
                              </button>
                            )}
                            {onRefreshVerification && (
                              <button
                                type="button"
                                onClick={onRefreshVerification}
                                className="py-1 px-2 bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-800 text-[#202122] dark:text-slate-200 hover:bg-amber-100 dark:hover:bg-amber-900/40 rounded-xs text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" aria-hidden="true" />
                                <span>{t3(lang, 'تحديث', 'نوێکردنەوە', 'Refresh')}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                      <div className="py-1">
                        {onOpenContributions && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountOpen(false);
                              onOpenContributions();
                            }}
                            className="w-full px-3.5 py-2 text-start hover:bg-[#eaf3ff] dark:hover:bg-slate-800 text-[#202122] dark:text-slate-100 flex items-center gap-2 cursor-pointer"
                          >
                            <History className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                            <span>{t3(lang, 'مساهماتي', 'بەشدارییەکانم', 'My Contributions')}</span>
                          </button>
                        )}
                        {isAdmin && onOpenAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountOpen(false);
                              onOpenAdmin();
                            }}
                            className="w-full px-3.5 py-2 text-start hover:bg-[#eaf3ff] dark:hover:bg-slate-800 text-[#14866d] font-semibold flex items-center gap-2 cursor-pointer"
                          >
                            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t3(lang, 'لوحة الإدارة', 'پانێڵی بەڕێوەبردن', 'Admin Dashboard')}</span>
                          </button>
                        )}
                        {onSignOut && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsAccountOpen(false);
                              onSignOut();
                            }}
                            className="w-full px-3.5 py-2 text-start hover:bg-red-50 dark:hover:bg-red-950/40 text-[#b32424] flex items-center gap-2 cursor-pointer border-t border-[#eaecf0] dark:border-slate-800 mt-1"
                          >
                            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{t3(lang, 'تسجيل الخروج', 'دەرچوون', 'Sign out')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Primary Contribute CTA (Tablet & Desktop) */}
          <button
            type="button"
            onClick={() => onOpenNewArticle()}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t3(lang, 'مقالة جديدة', 'وتارێگ نوو', 'New Article')}</span>
          </button>
        </div>
      </div>

      {/* Expandable Mobile Search Drawer (< md) */}
      {isMobileSearchOpen && (
        <div
          ref={mobileSearchRef}
          className="md:hidden px-3 pb-3 pt-1 border-t border-[#eaecf0] bg-white relative"
        >
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className={`w-4 h-4 text-[#72777d] absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isRtl ? 'right-3' : 'left-3'
              }`}
              aria-hidden="true"
            />
            <input
              ref={mobileInputRef}
              type="search"
              value={query}
              onFocus={() => setIsDropdownOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setIsDropdownOpen(true);
              }}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              aria-label={isEn ? 'Search Wiki Feyli' : 'البحث في ويكي فيلي'}
              className={`w-full py-2.5 bg-[#f8f9fa] border border-[#a2a9b1] rounded-xs text-sm text-[#202122] placeholder:text-[#72777d] focus:outline-none focus:bg-white focus:border-[#3366cc] ${
                isRtl ? 'pr-10 pl-9' : 'pl-10 pr-9'
              }`}
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setIsDropdownOpen(false);
                }}
                aria-label={isEn ? 'Clear search' : 'مسح البحث'}
                className={`absolute top-1/2 -translate-y-1/2 p-1.5 text-[#72777d] cursor-pointer ${
                  isRtl ? 'left-2' : 'right-2'
                }`}
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </form>
          <div className="relative">{renderSearchDropdown()}</div>
        </div>
      )}
    </header>
  );
}
