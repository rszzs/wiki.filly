import { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  FolderTree,
  Home,
  Info,
  List,
  Scale,
  Search,
  Shuffle,
  UserCheck,
  X
} from 'lucide-react';
import { FEYLI_DICTIONARY_METADATA } from '../data/seedData';
import { useLanguage } from '../i18n/LanguageContext';
import { t3, translateCategory, translatePortalLabel } from '../i18n/translations';
import { Article, WIKI_PORTALS, WikiPortal } from '../types/encyclopedia';
import {
  getAboutPath,
  getCategoryPath,
  getContributionsPath,
  getDirectoryPath,
  getHomePath,
  getLegalPath,
  getPortalPath,
  getSearchPath,
  shouldHandleClientNavigation
} from '../utils/routes';
import { buildArticleToc } from '../utils/toc';
import { PublicPage } from './Header';
import { PWAInstallButton } from './PWAInstallPrompt';

interface WikiSidebarProps {
  activePage: PublicPage;
  articles: Article[];
  mediaGalleryCount?: number;
  currentArticle: Article | null;
  selectedPortal: WikiPortal | 'الكل';
  selectedCategory: string;
  selectedSubcategory: string;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onNavigate: (page: PublicPage) => void;
  onSelectPortal: (portal: WikiPortal | 'الكل') => void;
  onSelectCategory: (cat: string) => void;
  onSelectSubcategory: (sub: string) => void;
  onSelectArticle: (id: string) => void;
}

export function WikiSidebar({
  activePage,
  articles,
  mediaGalleryCount = 0,
  currentArticle,
  selectedPortal,
  selectedCategory,
  isMobileOpen,
  onCloseMobile,
  onNavigate,
  onSelectPortal,
  onSelectCategory,
  onSelectArticle
}: WikiSidebarProps) {
  const { lang, isEn, isRtl } = useLanguage();
  const [isTopicsOpen, setIsTopicsOpen] = useState(false);

  const portalCounts = useMemo(() => {
    const map = new Map<WikiPortal, number>();
    for (const p of WIKI_PORTALS) map.set(p.id, 0);
    for (const art of articles) {
      map.set(art.portal, (map.get(art.portal) ?? 0) + 1);
    }
    return map;
  }, [articles]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const art of articles) {
      for (const cat of art.categories) {
        counts.set(cat, (counts.get(cat) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
  }, [articles]);

  const articleToc = useMemo(() => {
    if (activePage !== 'article' || !currentArticle) return null;
    return buildArticleToc(currentArticle);
  }, [activePage, currentArticle]);

  const handleRandomArticle = () => {
    if (articles.length === 0) return;
    const pool = currentArticle
      ? articles.filter((a) => a.id !== currentArticle.id)
      : articles;
    const pick = (pool.length > 0 ? pool : articles)[
      Math.floor(Math.random() * (pool.length > 0 ? pool.length : articles.length))
    ];
    if (pick) {
      onSelectArticle(pick.id);
      onCloseMobile();
    }
  };

  const navLinkClass = (active: boolean) =>
    `w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xs text-[13px] transition-colors ${
      active
        ? 'bg-[#eaf3ff] text-[#2a4b8d] font-bold'
        : 'text-[#202122] hover:bg-white hover:text-[#3366cc]'
    }`;

  return (
    <>
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-black/45 backdrop-blur-[1px] z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        aria-label={t3(lang, 'قائمة التصفح الجانبية', 'لیست ڕێنیشاندەر تەنیشت', 'Encyclopedia navigation')}
        className={`fixed lg:sticky top-0 lg:top-14 inset-y-0 ${
          isRtl ? 'right-0 lg:border-l' : 'left-0 lg:border-r'
        } z-50 lg:z-20 w-[82vw] max-w-[300px] lg:w-60 bg-[#f8f9fa] border-[#eaecf0] lg:h-[calc(100vh-3.5rem)] overflow-y-auto transition-transform duration-200 ease-out shrink-0 ${
          isMobileOpen
            ? 'translate-x-0 shadow-2xl lg:shadow-none'
            : isRtl
              ? 'translate-x-full lg:translate-x-0'
              : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Mobile & Tablet Drawer Header */}
        <div className="lg:hidden sticky top-0 z-10 flex items-center justify-between px-4 h-14 bg-white border-b border-[#eaecf0]">
          <span className="wiki-title text-lg font-bold text-[#202122]">
            {t3(lang, 'ويكي فيلي', 'ویکی فیلی', 'Wiki Feyli')}
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t3(lang, 'إغلاق القائمة', 'بەسانی لیست', 'Close menu')}
            className="inline-flex items-center justify-center w-10 h-10 -me-1 rounded text-[#54595d] hover:text-[#202122] hover:bg-[#f8f9fa] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 space-y-5 pb-20 lg:pb-6">
          {/* 1. Article Table of Contents (only when reading an article) */}
          {articleToc && articleToc.items.length > 0 && (
            <section className="space-y-1.5 pb-4 border-b border-[#eaecf0]">
              <div className="flex items-center gap-1.5 px-2 text-[11px] font-bold text-[#54595d]">
                <List className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                <span>{t3(lang, 'محتويات المقالة', 'ناوەڕۆکی وتار', 'On this page')}</span>
              </div>
              <ol className="space-y-0.5 text-xs">
                <li>
                  <a
                    href="#sec-intro"
                    onClick={onCloseMobile}
                    className="block px-2.5 py-1.5 rounded-xs text-[#3366cc] hover:bg-white truncate"
                  >
                    {t3(lang, 'المقدمة', 'پێشەکی', 'Introduction')}
                  </a>
                </li>
                {articleToc.items.map((item) => (
                  <li key={item.id}>
                    <a
                      href={`#${item.id}`}
                      onClick={onCloseMobile}
                      className="flex items-baseline gap-1.5 px-2.5 py-1.5 rounded-xs text-[#3366cc] hover:bg-white"
                    >
                      <span className="font-mono-tabular text-[10px] text-[#72777d] shrink-0">
                        {item.number}
                      </span>
                      <span className="truncate">{item.title}</span>
                    </a>
                  </li>
                ))}
                <li>
                  <a
                    href={`#${articleToc.referencesItem.id}`}
                    onClick={onCloseMobile}
                    className="flex items-baseline gap-1.5 px-2.5 py-1.5 rounded-xs text-[#3366cc] hover:bg-white"
                  >
                    <span className="font-mono-tabular text-[10px] text-[#72777d] shrink-0">
                      {articleToc.referencesItem.number}
                    </span>
                    <span className="truncate">{articleToc.referencesItem.title}</span>
                  </a>
                </li>
              </ol>
            </section>
          )}

          {/* 2. Core Navigation */}
          <nav aria-label={t3(lang, 'التنقل الرئيسي', 'ڕێنیشاندەری سەرەکی', 'Main links')} className="space-y-0.5">
            <a
              href={getHomePath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onNavigate('home');
                  onCloseMobile();
                }
              }}
              className={navLinkClass(activePage === 'home')}
            >
              <Home className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'الصفحة الرئيسية', 'پەڕەی سەرەکی', 'Home')}</span>
            </a>

            <a
              href={getDirectoryPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onSelectPortal('الكل');
                  onCloseMobile();
                }
              }}
              className={navLinkClass(activePage === 'directory' && selectedPortal === 'الكل' && selectedCategory === 'الكل')}
            >
              <Compass className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'الفهرس والبوابات', 'پێڕست و دەروازەیل', 'All Portals & Index')}</span>
            </a>

            <a
              href={getSearchPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onNavigate('search');
                  onCloseMobile();
                }
              }}
              className={navLinkClass(activePage === 'search')}
            >
              <Search className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'البحث المتقدم', 'گەڕیانی پێشکەوتوو', 'Advanced Search')}</span>
            </a>

            <button
              type="button"
              onClick={handleRandomArticle}
              className={`${navLinkClass(false)} cursor-pointer ${isRtl ? 'text-right' : 'text-left'}`}
            >
              <Shuffle className="w-4 h-4 text-[#14866d] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'مقالة عشوائية', 'وتارێگ هەڕەمەکی', 'Random Article')}</span>
            </button>

            <a
              href={getContributionsPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onNavigate('contributions');
                  onCloseMobile();
                }
              }}
              className={navLinkClass(activePage === 'contributions')}
            >
              <UserCheck className="w-4 h-4 text-[#54595d] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'مساهماتي', 'بەشدارییەکانم', 'My Contributions')}</span>
            </a>

            <a
              href={getAboutPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onNavigate('about');
                  onCloseMobile();
                }
              }}
              className={navLinkClass(activePage === 'about')}
            >
              <Info className="w-4 h-4 text-[#54595d] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'عن ويكي فيلي', 'دەربارەی ویکی فیلی', 'About & Charter')}</span>
            </a>

            <a
              href={getLegalPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  onNavigate('legal');
                  onCloseMobile();
                }
              }}
              className={navLinkClass(activePage === 'legal')}
            >
              <Scale className="w-4 h-4 text-[#54595d] shrink-0" aria-hidden="true" />
              <span>{t3(lang, 'الرخصة والخصوصية', 'مۆڵەت و نهێنی', 'License & Privacy')}</span>
            </a>
          </nav>

          {/* 3. The 9 Thematic Portals */}
          <section className="space-y-1.5 pt-3 border-t border-[#eaecf0]">
            <div className="flex items-center justify-between px-2 text-[11px] font-bold text-[#54595d]">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                <span>{t3(lang, 'البوابات التسع', 'نۆ دەروازە', 'Portals')}</span>
              </span>
              <span className="font-mono-tabular text-[10.5px]">{WIKI_PORTALS.length}</span>
            </div>

            <nav aria-label={t3(lang, 'بوابات الموسوعة', 'دەروازەیل موسوعە', 'Thematic portals')} className="space-y-0.5">
              {WIKI_PORTALS.map((portal) => {
                const isActive = activePage === 'directory' && selectedPortal === portal.id;
                const count =
                  portal.id === 'القاموس والأمثال'
                    ? FEYLI_DICTIONARY_METADATA.totalWords
                    : portal.id === 'بوابة الفيديو والصور'
                      ? mediaGalleryCount
                      : (portalCounts.get(portal.id) ?? 0);

                return (
                  <a
                    key={portal.id}
                    href={getPortalPath(portal.id)}
                    onClick={(e) => {
                      if (shouldHandleClientNavigation(e)) {
                        e.preventDefault();
                        onSelectPortal(portal.id);
                        onCloseMobile();
                      }
                    }}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xs text-[12.5px] transition-colors ${
                      isActive
                        ? 'bg-[#eaf3ff] text-[#2a4b8d] font-bold'
                        : 'text-[#202122] hover:bg-white hover:text-[#3366cc]'
                    }`}
                  >
                    <span className="truncate">{translatePortalLabel(portal.id, lang)}</span>
                    <span className="font-mono-tabular text-[10.5px] text-[#72777d] shrink-0">
                      {count}
                    </span>
                  </a>
                );
              })}
            </nav>
          </section>

          {/* 4. Collapsible Topics (collapsed by default to keep rail calm) */}
          {categories.length > 0 && (
            <section className="pt-3 border-t border-[#eaecf0]">
              <button
                type="button"
                onClick={() => setIsTopicsOpen((prev) => !prev)}
                aria-expanded={isTopicsOpen}
                className="w-full flex items-center justify-between px-2 py-1.5 text-[11px] font-bold text-[#54595d] hover:text-[#202122] cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <FolderTree className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                  <span>{t3(lang, 'تصفح حسب الموضوع', 'پۆلێنەیل', 'Browse by Topic')}</span>
                </span>
                {isTopicsOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>

              {isTopicsOpen && (
                <ul className="mt-1 space-y-0.5">
                  {categories.map(([cat, count]) => {
                    const isActive = activePage === 'directory' && selectedCategory === cat;
                    return (
                      <li key={cat}>
                        <a
                          href={getCategoryPath(cat)}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              onSelectCategory(cat);
                              onCloseMobile();
                            }
                          }}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xs text-xs transition-colors ${
                            isActive
                              ? 'bg-[#eaf3ff] text-[#2a4b8d] font-bold'
                              : 'text-[#54595d] hover:bg-white hover:text-[#3366cc]'
                          }`}
                        >
                          <span className="truncate">{translateCategory(cat, lang)}</span>
                          <span className="font-mono-tabular text-[10px] text-[#72777d] shrink-0">
                            {count}
                          </span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}

          {/* 5. PWA Install */}
          <div className="pt-2 border-t border-[#eaecf0]">
            <PWAInstallButton variant="sidebar" />
          </div>
        </div>
      </aside>
    </>
  );
}
