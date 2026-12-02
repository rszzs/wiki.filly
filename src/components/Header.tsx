import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  FilePlus2,
  Globe,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import { getSiteBrand } from '../i18n/translations';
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
  onToggleMobileSidebar
}: HeaderProps) {
  const { lang, isEn, isRtl, toggleLang } = useLanguage();
  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);
  const searchPlaceholder = isEn
    ? 'Search biographies, cities, tribes, or documents...'
    : 'ابحث في الشخصيات، المدن، العشائر، أو الوثائق...';

  const [query, setQuery] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const mobileInputRef = useRef<HTMLInputElement>(null);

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
            {isEn ? (
              <>
                No matching entries for <strong className="text-[#202122]">"{trimmedQuery}"</strong>.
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
                {isEn ? `All results for "${trimmedQuery}"` : `عرض كافة النتائج لـ «${trimmedQuery}»`}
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
              <span>{isEn ? `Create "${trimmedQuery}"` : `أنشئ «${trimmedQuery}»`}</span>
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

          {/* Language Switch */}
          <button
            type="button"
            onClick={toggleLang}
            title={isEn ? 'Switch to Arabic' : 'التبديل إلى اللغة الإنجليزية'}
            aria-label={isEn ? 'Switch to Arabic' : 'التبديل إلى اللغة الإنجليزية'}
            className="inline-flex items-center justify-center gap-1 h-9 px-2.5 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
            <span>{isEn ? 'عربي' : 'EN'}</span>
          </button>

          {/* Dark Mode Toggle (Clean Icon Button) */}
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-pressed={isDarkMode}
            aria-label={
              isDarkMode
                ? isEn
                  ? 'Switch to light mode'
                  : 'الوضع النهاري'
                : isEn
                  ? 'Switch to night mode'
                  : 'الوضع الليلي'
            }
            title={
              isDarkMode
                ? isEn
                  ? 'Switch to light mode'
                  : 'الوضع النهاري'
                : isEn
                  ? 'Switch to night mode'
                  : 'الوضع الليلي'
            }
            className="inline-flex items-center justify-center w-9 h-9 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#202122] hover:text-[#3366cc] border border-[#c8ccd1] rounded-xs transition cursor-pointer shrink-0"
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-[#f0b443]" aria-hidden="true" />
            ) : (
              <Moon className="w-4 h-4 text-[#54595d]" aria-hidden="true" />
            )}
          </button>

          {/* Primary Contribute CTA (Tablet & Desktop) */}
          <button
            type="button"
            onClick={() => onOpenNewArticle()}
            className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{isEn ? 'New Article' : 'مقالة جديدة'}</span>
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
