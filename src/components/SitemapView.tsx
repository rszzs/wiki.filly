import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Code2,
  Compass,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  RefreshCw,
  Search
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import { translatePortalLabel } from '../i18n/translations';
import { Article, WIKI_PORTALS, WikiPortal } from '../types/encyclopedia';
import {
  getAboutPath,
  getAbsoluteUrl,
  getArticlePath,
  getDirectoryPath,
  getHomePath,
  getLegalPath,
  getPortalPath,
  getSearchPath,
  getSitemapPath,
  shouldHandleClientNavigation
} from '../utils/routes';

interface SitemapViewProps {
  articles: Article[];
  onNavigateHome: () => void;
  onOpenDirectory: () => void;
  onOpenSearch: () => void;
  onNavigateAbout: () => void;
  onNavigateLegal: () => void;
  onSelectPortal: (portal: WikiPortal) => void;
  onSelectArticle: (articleId: string) => void;
}

type SitemapSortMode = 'by-portal' | 'recent' | 'alphabetical';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function normalizeIsoDate(raw?: string): string {
  if (raw) {
    const match = raw.match(/\d{4}-\d{2}-\d{2}/);
    if (match) return match[0];
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) {
      return new Date(parsed).toISOString().slice(0, 10);
    }
  }
  return new Date().toISOString().slice(0, 10);
}

export function SitemapView({
  articles,
  onNavigateHome,
  onOpenDirectory,
  onOpenSearch,
  onNavigateAbout,
  onNavigateLegal,
  onSelectPortal,
  onSelectArticle
}: SitemapViewProps) {
  const { lang, isEn } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [portalFilter, setPortalFilter] = useState<WikiPortal | 'الكل'>('الكل');
  const [sortMode, setSortMode] = useState<SitemapSortMode>('by-portal');
  const [copiedXmlUrl, setCopiedXmlUrl] = useState(false);
  const [showXmlPreview, setShowXmlPreview] = useState(false);

  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://wikifeyli.org';
  const xmlSitemapUrl = `${origin}/sitemap.xml`;

  const corePages = useMemo(
    () => [
      {
        path: getHomePath(),
        label: isEn ? 'Home Page' : 'الصفحة الرئيسية للموسوعة',
        desc: isEn
          ? 'Main encyclopedia portal, featured biography, heritage quote, and live stats.'
          : 'الواجهة الرئيسية للموسوعة والمقالة المختارة واقتباس اليوم والإحصائيات.',
        priority: '1.0',
        onClick: onNavigateHome
      },
      {
        path: getDirectoryPath(),
        label: isEn ? 'All Portals & Encyclopedia Directory' : 'دليل المقالات والبوابات والتصنيفات',
        desc: isEn
          ? 'Filterable index of all articles across portals, categories, and historical eras.'
          : 'الفهرس التفاعلي الشامل لكافة المقالات حسب البوابة والتصنيف والحقبة التاريخية.',
        priority: '0.9',
        onClick: onOpenDirectory
      },
      {
        path: getSearchPath(),
        label: isEn ? 'Advanced Search' : 'محرك البحث المتقدم',
        desc: isEn
          ? 'Full-text search across biographies, tribes, cities, decrees, and dictionary.'
          : 'البحث النصي الشامل في المقالات والسير والمدن والعشائر والوثائق والقاموس.',
        priority: '0.8',
        onClick: onOpenSearch
      },
      {
        path: getAboutPath(),
        label: isEn ? 'About Wiki Feyli & Editorial Charter' : 'عن ويكي فيلي ومنهجية التوثيق',
        desc: isEn
          ? 'Mission statement, editorial verification rules, and archival methodology.'
          : 'رسالة الموسوعة، معايير التحرير والمراجعة، ومنهجية التوثيق التاريخي.',
        priority: '0.7',
        onClick: onNavigateAbout
      },
      {
        path: getLegalPath(),
        label: isEn ? 'Privacy Policy, Terms & CC BY-SA 4.0' : 'الخصوصية وشروط الاستخدام ورخصة المحتوى',
        desc: isEn
          ? 'Open knowledge licensing terms and contributor privacy protections.'
          : 'سياسة الخصوصية وشروط الاستخدام ورخصة المشاع الإبداعي CC BY-SA 4.0.',
        priority: '0.5',
        onClick: onNavigateLegal
      }
    ],
    [isEn, onNavigateHome, onOpenDirectory, onOpenSearch, onNavigateAbout, onNavigateLegal]
  );

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((art) => {
      if (portalFilter !== 'الكل' && art.portal !== portalFilter) return false;
      if (!q) return true;
      const localized = getLocalizedArticle(art, lang);
      const haystack = [
        art.name,
        art.subtitle,
        localized.name,
        localized.subtitle,
        art.portal,
        art.field,
        art.historicalEra ?? '',
        ...art.categories
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [articles, portalFilter, searchQuery, lang]);

  const sortedFlatArticles = useMemo(() => {
    const copy = [...filteredArticles];
    if (sortMode === 'recent') {
      return copy.sort((a, b) =>
        normalizeIsoDate(b.updatedAt).localeCompare(normalizeIsoDate(a.updatedAt))
      );
    }
    return copy.sort((a, b) => {
      const nameA = getLocalizedArticle(a, lang).name;
      const nameB = getLocalizedArticle(b, lang).name;
      return nameA.localeCompare(nameB, isEn ? 'en' : 'ar');
    });
  }, [filteredArticles, sortMode, lang, isEn]);

  const groupedByPortal = useMemo(() => {
    return WIKI_PORTALS.map((portalMeta) => {
      const list = filteredArticles
        .filter((a) => a.portal === portalMeta.id)
        .sort((a, b) =>
          getLocalizedArticle(a, lang).name.localeCompare(
            getLocalizedArticle(b, lang).name,
            isEn ? 'en' : 'ar'
          )
        );
      return { portalMeta, articles: list };
    }).filter((entry) => entry.articles.length > 0);
  }, [filteredArticles, lang, isEn]);

  const portalCountMap = useMemo(() => {
    const map = new Map<WikiPortal, number>();
    for (const p of WIKI_PORTALS) map.set(p.id, 0);
    for (const art of articles) {
      map.set(art.portal, (map.get(art.portal) ?? 0) + 1);
    }
    return map;
  }, [articles]);

  const latestIndexedDate = useMemo(() => {
    let latest = normalizeIsoDate();
    for (const art of articles) {
      const d = normalizeIsoDate(art.updatedAt);
      if (d > latest) latest = d;
    }
    return latest;
  }, [articles]);

  const totalIndexedUrls = corePages.length + WIKI_PORTALS.length + articles.length;

  const liveXmlDocument = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    const lines: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    ];

    for (const page of corePages) {
      lines.push(
        '  <url>',
        `    <loc>${escapeXml(getAbsoluteUrl(page.path))}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <changefreq>${page.path === '/' || page.path === '/directory' ? 'daily' : 'weekly'}</changefreq>`,
        `    <priority>${page.priority}</priority>`,
        '  </url>'
      );
    }

    for (const portalMeta of WIKI_PORTALS) {
      lines.push(
        '  <url>',
        `    <loc>${escapeXml(getAbsoluteUrl(getPortalPath(portalMeta.id)))}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>daily</changefreq>',
        '    <priority>0.85</priority>',
        '  </url>'
      );
    }

    for (const art of articles) {
      lines.push(
        '  <url>',
        `    <loc>${escapeXml(getAbsoluteUrl(getArticlePath(art.id)))}</loc>`,
        `    <lastmod>${normalizeIsoDate(art.updatedAt)}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        `    <priority>${art.isFeatured ? '0.9' : '0.8'}</priority>`,
        '  </url>'
      );
    }

    lines.push('</urlset>');
    return lines.join('\n');
  }, [articles, corePages]);

  const handleCopyXmlUrl = async () => {
    try {
      await navigator.clipboard.writeText(xmlSitemapUrl);
      setCopiedXmlUrl(true);
      window.setTimeout(() => setCopiedXmlUrl(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadXml = () => {
    const blob = new Blob([liveXmlDocument], { type: 'application/xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'sitemap.xml';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav
        aria-label={isEn ? 'Breadcrumb' : 'مسار التصفح'}
        className="text-xs text-[#54595d] flex items-center gap-1.5"
      >
        <a
          href={getHomePath()}
          onClick={(e) => {
            if (shouldHandleClientNavigation(e)) {
              e.preventDefault();
              onNavigateHome();
            }
          }}
          className="text-[#3366cc] hover:underline"
        >
          {isEn ? 'Home' : 'الصفحة الرئيسية'}
        </a>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-[#202122]">
          {isEn ? 'Dynamic Sitemap' : 'خريطة الموقع الديناميكية'}
        </span>
      </nav>

      {/* Header & Live Indexing Summary */}
      <header className="border-b border-[#eaecf0] pb-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#14866d]">
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isEn
                  ? 'Live Auto-Updated Database Index'
                  : 'فهرس ديناميكي متزامن تلقائياً مع قاعدة البيانات'}
              </span>
            </div>
            <h1 className="wiki-title text-2xl sm:text-3xl font-bold text-[#202122]">
              {isEn
                ? 'Wiki Feyli Sitemap & Search Engine Index'
                : 'خريطة الموقع وفهرس الأرشفة لمحركات البحث (Sitemap)'}
            </h1>
            <p className="text-sm text-[#54595d] max-w-3xl leading-relaxed">
              {isEn
                ? 'This page automatically indexes all portals, core sections, and every documented article stored in the live encyclopedia database. Any newly published article is immediately indexed here and inside /sitemap.xml.'
                : 'تفهرس هذه الصفحة تلقائياً كافة البوابات والصفحات الأساسية وجميع المقالات والدراسات الموجودة في قاعدة بيانات الموسوعة، وتتحدث فورياً مع إضافة أي مقالة جديدة كما تتوفر بصيغة XML القياسية على الرابط /sitemap.xml لمحركات البحث.'}
            </p>
          </div>

          {/* XML Sitemap Quick Tools */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs inline-flex items-center gap-1.5 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isEn ? 'Open /sitemap.xml' : 'فتح ملف sitemap.xml الحي'}</span>
            </a>

            <button
              type="button"
              onClick={handleCopyXmlUrl}
              className="px-3 py-2 bg-white hover:bg-[#f8f9fa] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedXmlUrl ? (
                <Check className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#54595d]" aria-hidden="true" />
              )}
              <span>
                {copiedXmlUrl
                  ? isEn
                    ? 'URL Copied'
                    : 'تم نسخ الرابط'
                  : isEn
                    ? 'Copy XML URL'
                    : 'نسخ رابط XML'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleDownloadXml}
              className="px-3 py-2 bg-white hover:bg-[#f8f9fa] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#54595d]" aria-hidden="true" />
              <span>{isEn ? 'Download XML' : 'تحميل XML'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowXmlPreview((prev) => !prev)}
              className="px-3 py-2 bg-[#f8f9fa] hover:bg-[#eaf3ff] text-[#1a365d] border border-[#c8d8f5] text-xs font-semibold rounded-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {showXmlPreview
                  ? isEn
                    ? 'Hide XML'
                    : 'إخفاء كود XML'
                  : isEn
                    ? 'Preview XML'
                    : 'معاينة كود XML'}
              </span>
            </button>
          </div>
        </div>

        {/* Metrics Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">
              {isEn ? 'Total Indexed URLs' : 'إجمالي الروابط المفهرسة'}
            </div>
            <div className="font-mono-tabular text-2xl font-bold text-[#1a365d] mt-0.5">
              {totalIndexedUrls}
            </div>
          </div>
          <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">
              {isEn ? 'Database Articles' : 'المقالات المفهرسة من قاعدة البيانات'}
            </div>
            <div className="font-mono-tabular text-2xl font-bold text-[#14866d] mt-0.5">
              {articles.length}
            </div>
          </div>
          <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">
              {isEn ? 'Thematic Portals' : 'البوابات الموضوعية'}
            </div>
            <div className="font-mono-tabular text-2xl font-bold text-[#3366cc] mt-0.5">
              {WIKI_PORTALS.length}
            </div>
          </div>
          <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3">
            <div className="text-[11px] text-[#54595d]">
              {isEn ? 'Latest Index Sync' : 'آخر تاريخ تحديث للفهرس'}
            </div>
            <div className="font-mono-tabular text-base sm:text-lg font-bold text-[#202122] mt-1">
              {latestIndexedDate}
            </div>
          </div>
        </div>

        {/* Optional Live XML Preview Drawer */}
        {showXmlPreview && (
          <div className="bg-[#111827] text-gray-100 rounded-xs border border-[#374151] overflow-hidden">
            <div className="px-3.5 py-2 bg-[#1f2937] border-b border-[#374151] flex items-center justify-between text-xs">
              <span className="font-mono text-emerald-300">{xmlSitemapUrl}</span>
              <span className="text-gray-400 font-mono-tabular">
                {totalIndexedUrls} &lt;url&gt; entries
              </span>
            </div>
            <pre
              dir="ltr"
              className="p-3.5 text-[11px] leading-5 font-mono overflow-x-auto max-h-72 overflow-y-auto text-left"
            >
              {liveXmlDocument}
            </pre>
          </div>
        )}
      </header>

      {/* Section 1: Core Encyclopedia Pages */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 border-b border-[#eaecf0] pb-2">
          <Globe className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
          <h2 className="wiki-title text-xl font-bold text-[#202122]">
            {isEn ? '1. Core Encyclopedia Pages' : '1. الصفحات الأساسية للموسوعة'}
          </h2>
          <span className="font-mono-tabular text-xs text-[#54595d]">({corePages.length})</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {corePages.map((page) => (
            <a
              key={page.path}
              href={page.path}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  page.onClick();
                }
              }}
              className="block p-3.5 bg-[#fcfcfd] hover:bg-[#eaf3ff]/50 border border-[#eaecf0] hover:border-[#3366cc]/60 rounded-xs transition"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#3366cc]">{page.label}</span>
                <span className="font-mono-tabular text-[10px] px-1.5 py-0.5 rounded-xs bg-[#f8f9fa] border border-[#eaecf0] text-[#54595d]">
                  {page.path}
                </span>
              </div>
              <p className="text-xs text-[#54595d] mt-1.5 leading-relaxed">{page.desc}</p>
            </a>
          ))}
        </div>
      </section>

      {/* Section 2: All 9 Official Portals */}
      <section className="space-y-3">
        <div className="flex items-center gap-2 border-b border-[#eaecf0] pb-2">
          <Compass className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
          <h2 className="wiki-title text-xl font-bold text-[#202122]">
            {isEn ? '2. Official Thematic Portals' : '2. البوابات الموضوعية التسع'}
          </h2>
          <span className="font-mono-tabular text-xs text-[#54595d]">({WIKI_PORTALS.length})</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {WIKI_PORTALS.map((portalMeta) => {
            const count = portalCountMap.get(portalMeta.id) ?? 0;
            const path = getPortalPath(portalMeta.id);
            return (
              <a
                key={portalMeta.id}
                href={path}
                onClick={(e) => {
                  if (shouldHandleClientNavigation(e)) {
                    e.preventDefault();
                    onSelectPortal(portalMeta.id);
                  }
                }}
                className="flex items-center justify-between gap-3 p-3 bg-white hover:bg-[#eaf3ff]/50 border border-[#eaecf0] hover:border-[#3366cc]/60 rounded-xs transition"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#3366cc] truncate">
                    {translatePortalLabel(portalMeta.id, lang)}
                  </div>
                  <div className="font-mono-tabular text-[11px] text-[#72777d] truncate">
                    {path}
                  </div>
                </div>
                <span className="font-mono-tabular shrink-0 text-xs font-bold px-2 py-0.5 rounded-xs bg-[#f8f9fa] border border-[#eaecf0] text-[#202122]">
                  {count}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* Section 3: Complete Live Articles Index */}
      <section className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-[#eaecf0] pb-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
            <h2 className="wiki-title text-xl font-bold text-[#202122]">
              {isEn
                ? '3. Complete Indexed Articles Directory'
                : '3. الفهرس الكامل لجميع مقالات الموسوعة'}
            </h2>
            <span className="font-mono-tabular text-xs font-bold px-2 py-0.5 rounded-xs bg-[#eaf3ff] text-[#1a365d]">
              {filteredArticles.length} / {articles.length}
            </span>
          </div>

          {/* Filter & Sort Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search
                className="w-3.5 h-3.5 text-[#72777d] absolute start-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={isEn ? 'Filter indexed articles...' : 'ابحث في المقالات المفهرسة...'}
                className="w-full ps-8 pe-2.5 py-1.5 border border-[#a2a9b1] rounded-xs bg-white focus:outline-none focus:border-[#3366cc]"
              />
            </div>

            <select
              aria-label={isEn ? 'Filter by portal' : 'تصفية حسب البوابة'}
              value={portalFilter}
              onChange={(e) => setPortalFilter(e.target.value as WikiPortal | 'الكل')}
              className="px-2.5 py-1.5 border border-[#a2a9b1] rounded-xs bg-white text-[#202122]"
            >
              <option value="الكل">{isEn ? 'All Portals' : 'جميع البوابات'}</option>
              {WIKI_PORTALS.map((p) => (
                <option key={p.id} value={p.id}>
                  {translatePortalLabel(p.id, lang)}
                </option>
              ))}
            </select>

            <select
              aria-label={isEn ? 'Sort articles' : 'ترتيب العرض'}
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SitemapSortMode)}
              className="px-2.5 py-1.5 border border-[#a2a9b1] rounded-xs bg-white text-[#202122]"
            >
              <option value="by-portal">
                {isEn ? 'Grouped by Portal' : 'مجمّعة حسب البوابة'}
              </option>
              <option value="recent">{isEn ? 'Recently Updated' : 'الأحدث تعديلاً'}</option>
              <option value="alphabetical">{isEn ? 'Alphabetical (A-Z)' : 'ترتيب أبجدي'}</option>
            </select>
          </div>
        </div>

        {filteredArticles.length === 0 ? (
          <div className="p-6 text-center text-sm text-[#54595d] bg-[#f8f9fa] border border-[#eaecf0] rounded-xs">
            {isEn
              ? 'No indexed articles match your current filter.'
              : 'لا توجد مقالات مفهرسة تطابق معايير البحث الحالية.'}
          </div>
        ) : sortMode === 'by-portal' ? (
          <div className="space-y-5">
            {groupedByPortal.map(({ portalMeta, articles: portalArticles }) => (
              <div
                key={portalMeta.id}
                className="border border-[#eaecf0] rounded-xs overflow-hidden bg-white"
              >
                <div className="px-4 py-2.5 bg-[#f8f9fa] border-b border-[#eaecf0] flex items-center justify-between gap-2">
                  <a
                    href={getPortalPath(portalMeta.id)}
                    onClick={(e) => {
                      if (shouldHandleClientNavigation(e)) {
                        e.preventDefault();
                        onSelectPortal(portalMeta.id);
                      }
                    }}
                    className="inline-flex items-center gap-2 text-sm font-bold text-[#1a365d] hover:text-[#3366cc] hover:underline"
                  >
                    <FolderTree className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                    <span>{translatePortalLabel(portalMeta.id, lang)}</span>
                  </a>
                  <span className="font-mono-tabular text-xs font-semibold text-[#54595d]">
                    {portalArticles.length} {isEn ? 'articles' : 'مقالة'}
                  </span>
                </div>

                <ul className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 gap-px bg-[#eaecf0]">
                  {portalArticles.map((art) => {
                    const localized = getLocalizedArticle(art, lang);
                    const href = getArticlePath(art.id);
                    return (
                      <li key={art.id} className="bg-white p-3 hover:bg-[#f8f9fa] transition">
                        <a
                          href={href}
                          onClick={(e) => {
                            if (shouldHandleClientNavigation(e)) {
                              e.preventDefault();
                              onSelectArticle(art.id);
                            }
                          }}
                          className="group block space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[13px] font-bold text-[#3366cc] group-hover:underline leading-snug">
                              {localized.name}
                            </span>
                            <span className="font-mono-tabular text-[10px] text-[#72777d] shrink-0">
                              {normalizeIsoDate(art.updatedAt)}
                            </span>
                          </div>
                          {localized.subtitle && (
                            <p className="text-[11px] text-[#54595d] line-clamp-1">
                              {localized.subtitle}
                            </p>
                          )}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <div className="border border-[#eaecf0] rounded-xs overflow-hidden bg-white">
            <ul className="divide-y divide-[#eaecf0]">
              {sortedFlatArticles.map((art) => {
                const localized = getLocalizedArticle(art, lang);
                const href = getArticlePath(art.id);
                return (
                  <li
                    key={art.id}
                    className="px-4 py-2.5 hover:bg-[#f8f9fa] transition flex flex-col sm:flex-row sm:items-center justify-between gap-1.5"
                  >
                    <a
                      href={href}
                      onClick={(e) => {
                        if (shouldHandleClientNavigation(e)) {
                          e.preventDefault();
                          onSelectArticle(art.id);
                        }
                      }}
                      className="inline-flex items-center gap-2 text-sm font-bold text-[#3366cc] hover:underline min-w-0"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#72777d] shrink-0" aria-hidden="true" />
                      <span className="truncate">{localized.name}</span>
                    </a>

                    <div className="flex items-center gap-2 text-[11px] text-[#54595d] shrink-0">
                      <span className="px-2 py-0.5 bg-[#f8f9fa] border border-[#eaecf0] rounded-xs">
                        {translatePortalLabel(art.portal, lang)}
                      </span>
                      <span className="font-mono-tabular text-[#72777d]">
                        {normalizeIsoDate(art.updatedAt)}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
