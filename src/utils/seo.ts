import { stripWikitext } from '../components/CitationText';
import {
  Article,
  SystemSettings,
  WIKI_PORTALS,
  WikiPortal,
  formatPersonLifespan,
  getEffectiveSubcategories,
  getPlaceLocationSummary,
  inferArticleType
} from '../types/encyclopedia';
import {
  getAboutPath,
  getAbsoluteUrl,
  getArticlePath,
  getCategoryPath,
  getContributionsPath,
  getDirectoryPath,
  getHomePath,
  getLegalPath,
  getPortalPath,
  getSearchPath,
  getSitemapPath,
  getSubcategoryPath
} from './routes';
import { Language } from '../i18n/LanguageContext';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import { getSiteBrand, t3, translatePortalLabel } from '../i18n/translations';
import {
  DEFAULT_SOCIAL_PREVIEW_IMAGE,
  resolvePreviewThumbnail
} from './previewThumbnails';

function truncateMeta(text: string, maxLen = 158): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function upsertMetaTag(
  attrName: 'name' | 'property',
  attrValue: string,
  content: string
): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(
    `meta[${attrName}="${attrValue}"]`
  );
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(data: Record<string, unknown>): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById('wiki-feyli-jsonld') as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = 'wiki-feyli-jsonld';
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(data);
}

function toAbsoluteImageUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) {
    return pathOrUrl;
  }
  return getAbsoluteUrl(pathOrUrl.startsWith('/') ? pathOrUrl : `/${pathOrUrl}`);
}

function applySocialPreviewTags(params: {
  title: string;
  description: string;
  canonical: string;
  siteName: string;
  ogLocale: string;
  ogType?: 'website' | 'article';
  imageUrl?: string | null;
  portal?: WikiPortal | null;
  imageAlt?: string;
}): string {
  const resolvedImagePath = resolvePreviewThumbnail(params.imageUrl, params.portal);
  const absoluteImage = toAbsoluteImageUrl(resolvedImagePath);
  const imageAlt = params.imageAlt || params.title;

  document.title = params.title;
  upsertMetaTag('name', 'description', params.description);
  upsertCanonicalLink(params.canonical);

  upsertMetaTag('property', 'og:type', params.ogType ?? 'website');
  upsertMetaTag('property', 'og:site_name', params.siteName);
  upsertMetaTag('property', 'og:locale', params.ogLocale);
  upsertMetaTag('property', 'og:title', params.title);
  upsertMetaTag('property', 'og:description', params.description);
  upsertMetaTag('property', 'og:url', params.canonical);
  upsertMetaTag('property', 'og:image', absoluteImage);
  if (absoluteImage.startsWith('https://')) {
    upsertMetaTag('property', 'og:image:secure_url', absoluteImage);
  }
  upsertMetaTag('property', 'og:image:width', '1200');
  upsertMetaTag('property', 'og:image:height', '630');
  upsertMetaTag('property', 'og:image:alt', imageAlt);

  upsertMetaTag('name', 'twitter:card', 'summary_large_image');
  upsertMetaTag('name', 'twitter:title', params.title);
  upsertMetaTag('name', 'twitter:description', params.description);
  upsertMetaTag('name', 'twitter:image', absoluteImage);
  upsertMetaTag('name', 'twitter:image:alt', imageAlt);

  return absoluteImage;
}

function parseCoordinates(raw?: string): { latitude: number; longitude: number } | null {
  if (!raw) return null;
  const match = raw.match(
    /(-?\d+(?:\.\d+)?)\s*°?\s*([NS])?[,\s/]+(-?\d+(?:\.\d+)?)\s*°?\s*([EW])?/i
  );
  if (!match) return null;
  let lat = Number(match[1]);
  let lng = Number(match[3]);
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
  if (match[2]?.toUpperCase() === 'S') lat = -Math.abs(lat);
  if (match[4]?.toUpperCase() === 'W') lng = -Math.abs(lng);
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return { latitude: lat, longitude: lng };
}

export type SeoPageDescriptor =
  | { kind: 'home'; articles: Article[] }
  | { kind: 'about'; articles: Article[] }
  | {
      kind: 'directory';
      portal: WikiPortal | 'الكل';
      category: string;
      subcategory?: string;
      filteredArticles: Article[];
    }
  | { kind: 'article'; article: Article }
  | { kind: 'search'; query?: string }
  | { kind: 'legal' }
  | { kind: 'contributions' }
  | { kind: 'sitemap'; articles: Article[] }
  | { kind: 'not-found'; path: string }
  | { kind: 'admin' };

export function applySeoMetadata(
  descriptor: SeoPageDescriptor,
  settings: SystemSettings,
  lang: Language = 'ar'
): void {
  if (typeof document === 'undefined') return;

  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);
  const siteName = brand.name;
  const ogLocale = lang === 'en' ? 'en_US' : lang === 'sdh' ? 'sdh_IQ' : 'ar_IQ';

  if (descriptor.kind === 'admin') {
    const title = t3(
      lang,
      `لوحة الإدارة — ${siteName}`,
      `پانێڵی بەڕێوەبردن — ${siteName}`,
      `Admin Dashboard — ${siteName}`
    );
    const description = t3(
      lang,
      `بوابة الإشراف والمراجعة المركزية لموسوعة ${siteName}.`,
      `دەروازەی سەرپەرشتی و پێداچوونەوەی ناوەندی زانستنامەی ${siteName}.`,
      `Editorial moderation and archive management console for ${siteName}.`
    );
    upsertMetaTag('name', 'robots', 'noindex, nofollow');
    applySocialPreviewTags({
      title,
      description,
      canonical: getAbsoluteUrl('/admin'),
      siteName,
      ogLocale,
      imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
    });
    return;
  }

  upsertMetaTag('name', 'robots', 'index, follow');

  if (descriptor.kind === 'about') {
    const title = t3(
      lang,
      `عن ${siteName} ومنهجية التوثيق`,
      `دەربارەی ${siteName} و ڕێبازی بەڵگەنامەیی`,
      `About ${siteName} & Editorial Charter`
    );
    const description = t3(
      lang,
      `تعرّف على رسالة ${siteName} ومنهجية التوثيق التحريري والبوابات التسع لحفظ تاريخ وتراث الأكراد الفيليين.`,
      `ئاشنابە بە پەیامی ${siteName} و پێوەرەیل بەڵگەنامەیی و نۆ دەروازەی تایبەت ئەڕا پاراستنی مێژوو و کەلەپووری کوردەیل فیلی.`,
      `Learn about ${siteName}, its trilingual Arabic–Southern Kurdish–English mission, editorial verification standards, and nine specialized portals.`
    );
    applySocialPreviewTags({
      title,
      description,
      canonical: getAbsoluteUrl(getAboutPath()),
      siteName,
      ogLocale,
      imageUrl: '/assets/images/feyli_heritage_crafts_1795647837850.jpg'
    });
    return;
  }

  if (descriptor.kind === 'not-found') {
    const title = t3(
      lang,
      `الصفحة غير موجودة (404) — ${siteName}`,
      `پەڕە نەدۆزیاوە (404) — ${siteName}`,
      `Page Not Found (404) — ${siteName}`
    );
    const description = t3(
      lang,
      `تعذّر العثور على الصفحة المطلوبة (${descriptor.path}) في ${siteName}.`,
      `پەڕەی داواکریاگ (${descriptor.path}) لە ${siteName} نەدۆزیاوە.`,
      `The requested page (${descriptor.path}) could not be found in ${siteName}.`
    );
    upsertMetaTag('name', 'robots', 'noindex, follow');
    applySocialPreviewTags({
      title,
      description,
      canonical: getAbsoluteUrl(descriptor.path || '/'),
      siteName,
      ogLocale,
      imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
    });
    return;
  }

  if (descriptor.kind === 'search') {
    const q = descriptor.query?.trim();
    const title = q
      ? t3(
          lang,
          `نتائج البحث: «${q}» — ${siteName}`,
          `ئەنجامەیل گەڕیان: «${q}» — ${siteName}`,
          `Search: "${q}" — ${siteName}`
        )
      : t3(
          lang,
          `البحث المتقدم — ${siteName}`,
          `گەڕیانی پێشکەوتوو — ${siteName}`,
          `Advanced Search — ${siteName}`
        );
    const description = t3(
      lang,
      `ابحث في جميع المقالات والتراجم والمدن والعشائر والوثائق والقاموس الفيلي في موسوعة ${siteName}.`,
      `لە گشت وتارەیل و ژیاننامەیل و شارەیل و عەشیرەتەیل و بەڵگەنامەیل و فەرهەنگی فیلی لە زانستنامەی ${siteName} بگەڕێ.`,
      `Search documented articles, biographies, historic cities, tribes, decrees, and the Feyli dictionary in ${siteName}.`
    );
    applySocialPreviewTags({
      title,
      description,
      canonical: getAbsoluteUrl(getSearchPath(q)),
      siteName,
      ogLocale,
      imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
    });
    return;
  }

  if (descriptor.kind === 'legal') {
    const title = t3(
      lang,
      `سياسة الخصوصية وشروط الاستخدام ورخصة المحتوى — ${siteName}`,
      `سیاسەتی پاراستنی نهێنی و مەرجەیل بەکارهێنان و مۆڵەت — ${siteName}`,
      `Privacy Policy, Terms & CC BY-SA 4.0 License — ${siteName}`
    );
    const description = t3(
      lang,
      `اطلع على سياسة الخصوصية وشروط الاستخدام ومنهجية التوثيق ورخصة المشاع الإبداعي CC BY-SA 4.0 لموسوعة ${siteName}.`,
      `سیاسەتی پاراستنی نهێنی، مەرجەیل بەکارهێنان و مۆڵەتی کراوەی CC BY-SA 4.0 لە زانستنامەی ${siteName} بخوێنەوە.`,
      `Read the privacy policy, terms of use, editorial standards, and CC BY-SA 4.0 open content license for ${siteName}.`
    );
    applySocialPreviewTags({
      title,
      description,
      canonical: getAbsoluteUrl(getLegalPath()),
      siteName,
      ogLocale,
      imageUrl: '/assets/images/ilam_wali_fortress_1795647836912.jpg'
    });
    return;
  }

  if (descriptor.kind === 'contributions') {
    const title = t3(
      lang,
      `سجل مساهماتي — ${siteName}`,
      `تۆماری بەشدارییەکانم — ${siteName}`,
      `My Contributions — ${siteName}`
    );
    const description = t3(
      lang,
      `تابع حالة تعديلاتك ومقترحاتك التحريرية في موسوعة ${siteName}.`,
      `بەدواداچوونی دۆخی دەستکاری و پێشنیارەیل نووسینت لە زانستنامەی ${siteName} بکە.`,
      `Track your submitted edits, new article proposals, and editorial review updates on ${siteName}.`
    );
    upsertMetaTag('name', 'robots', 'noindex, follow');
    applySocialPreviewTags({
      title,
      description,
      canonical: getAbsoluteUrl(getContributionsPath()),
      siteName,
      ogLocale,
      imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
    });
    return;
  }

  if (descriptor.kind === 'sitemap') {
    const title = t3(
      lang,
      `خريطة الموقع وفهرس الأرشفة (Sitemap) — ${siteName}`,
      `نەخشەی ماڵپەڕ و پێڕستی ئەرشیف — ${siteName}`,
      `Dynamic Sitemap & Encyclopedia Index — ${siteName}`
    );
    const description = truncateMeta(
      t3(
        lang,
        `خريطة موقع ديناميكية تفهرس تلقائياً ${descriptor.articles.length} مقالة موثقة و${WIKI_PORTALS.length} بوابات في موسوعة ${siteName} لتسهيل أرشفة محركات البحث.`,
        `نەخشەی ماڵپەڕ کە ${descriptor.articles.length} وتاری بەڵگەدار و ${WIKI_PORTALS.length} دەروازەی زانستنامەی ${siteName} پێڕست دەکات.`,
        `Complete live sitemap indexing ${descriptor.articles.length} documented articles and ${WIKI_PORTALS.length} thematic portals on ${siteName}, automatically updated for search engines.`
      )
    );
    const canonical = getAbsoluteUrl(getSitemapPath());

    upsertMetaTag('name', 'robots', 'noindex, nofollow');
    applySocialPreviewTags({
      title,
      description,
      canonical,
      siteName,
      ogLocale,
      imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
    });

    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: title,
          description,
          url: canonical,
          inLanguage: lang,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: descriptor.articles.length,
            itemListElement: descriptor.articles.slice(0, 100).map((art, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: getLocalizedArticle(art, lang).name,
              url: getAbsoluteUrl(getArticlePath(art.id))
            }))
          }
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            {
              '@type': 'ListItem',
              position: 1,
              name: siteName,
              item: getAbsoluteUrl(getHomePath())
            },
            {
              '@type': 'ListItem',
              position: 2,
              name: t3(lang, 'خريطة الموقع', 'نەخشەی ماڵپەڕ', 'Dynamic Sitemap'),
              item: canonical
            }
          ]
        }
      ]
    });
    return;
  }

  if (descriptor.kind === 'home') {
    const title = t3(
      lang,
      `${siteName} — الموسوعة التوثيقية الحرة للأكراد الفيليين`,
      `${siteName} — زانستنامەی ئازاد کوردەیل فیلی`,
      `${siteName} — ${brand.subtitle}`
    );
    const description = truncateMeta(
      t3(
        lang,
        `${siteName}: ${settings.siteSubtitle}. تصفح ${descriptor.articles.length} مقالة موثقة في ${WIKI_PORTALS.length} بوابات تشمل المقالات والأعلام والمدن والعشائر والوثائق والشهداء والوسائط والخط الزمني والقاموس.`,
        `${siteName}: ${brand.subtitle}. ${descriptor.articles.length} وتاری بەڵگەدار لە ${WIKI_PORTALS.length} دەروازەدا دەربارەی مێژوو، کەسایەتییەیل، شارەیل، عەشیرەتەیل، شەهیدەیل و فەرهەنگی فیلی بخوێنەوە.`,
        `${siteName}: ${brand.subtitle}. Explore ${descriptor.articles.length} documented articles across ${WIKI_PORTALS.length} portals covering history, personalities, cities, tribes, decrees, martyrs, media, timeline, and the Feyli dictionary.`
      )
    );
    const canonical = getAbsoluteUrl(getHomePath());
    const ogImage = applySocialPreviewTags({
      title,
      description,
      canonical,
      siteName,
      ogLocale,
      imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE
    });

    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: siteName,
          alternateName: brand.subtitle,
          url: canonical,
          inLanguage: lang,
          description,
          image: ogImage
        },
        {
          '@type': 'CollectionPage',
          name: title,
          url: canonical,
          inLanguage: lang,
          description,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: WIKI_PORTALS.length,
            itemListElement: WIKI_PORTALS.map((portal, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              name: translatePortalLabel(portal.id, lang),
              url: getAbsoluteUrl(getPortalPath(portal.id))
            }))
          }
        }
      ]
    });
    return;
  }

  if (descriptor.kind === 'article') {
    const { article } = descriptor;
    const localized = getLocalizedArticle(article, lang);
    const articleType = inferArticleType(article);
    const title = `${localized.name} — ${siteName}`;
    const plainSummary = stripWikitext(localized.summary);
    const description = truncateMeta(
      `${localized.subtitle ? `${localized.subtitle}. ` : ''}${plainSummary}`
    );
    const canonical = getAbsoluteUrl(getArticlePath(article.id, 'read'));
    const portalUrl = getAbsoluteUrl(getPortalPath(article.portal));

    const articleSubcategories = getEffectiveSubcategories(article);
    upsertMetaTag(
      'name',
      'keywords',
      [article.portal, article.field, ...article.categories, ...articleSubcategories].join('، ')
    );
    const ogImage = applySocialPreviewTags({
      title,
      description,
      canonical,
      siteName,
      ogLocale,
      ogType: 'article',
      imageUrl: article.imageUrl,
      portal: article.portal,
      imageAlt: article.imageCaption || localized.name
    });
    upsertMetaTag('property', 'article:section', localized.portalLabel);
    if (article.updatedAt) {
      upsertMetaTag('property', 'article:modified_time', article.updatedAt);
    }

    const articleSchema: Record<string, unknown> = {
      '@type': 'Article',
      headline: localized.name,
      alternativeHeadline: localized.subtitle || undefined,
      description,
      inLanguage: lang,
      url: canonical,
      mainEntityOfPage: canonical,
      image: ogImage,
      articleSection: localized.portalLabel,
      keywords: [...article.categories, ...articleSubcategories].join(', '),
      dateModified: article.updatedAt || undefined,
      publisher: {
        '@type': 'Organization',
        name: siteName,
        url: getAbsoluteUrl(getHomePath())
      }
    };

    if (articleType === 'person') {
      const lifespan = formatPersonLifespan(article);
      articleSchema.about = {
        '@type': 'Person',
        name: localized.name,
        description: localized.subtitle || lifespan || undefined,
        birthDate: article.birthDate || undefined,
        deathDate: article.deathDate || undefined,
        birthPlace: localized.birthplace
          ? { '@type': 'Place', name: localized.birthplace }
          : undefined,
        knowsAbout: localized.field || undefined
      };
    } else if (articleType === 'place') {
      const coords = parseCoordinates(article.coordinates);
      const locSummary = getPlaceLocationSummary(article);
      articleSchema.about = {
        '@type': 'Place',
        name: localized.name,
        description: localized.subtitle || locSummary || undefined,
        address: article.administrativeRegion || locSummary || undefined,
        ...(coords
          ? {
              geo: {
                '@type': 'GeoCoordinates',
                latitude: coords.latitude,
                longitude: coords.longitude
              }
            }
          : {})
      };
    }

    const breadcrumbSchema = {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: siteName,
          item: getAbsoluteUrl(getHomePath())
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: localized.portalLabel,
          item: portalUrl
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: localized.name,
          item: canonical
        }
      ]
    };

    upsertJsonLd({
      '@context': 'https://schema.org',
      '@graph': [articleSchema, breadcrumbSchema]
    });
    return;
  }

  // Directory / Portal / Category / Subcategory
  const { portal, category, subcategory = 'الكل', filteredArticles } = descriptor;
  const portalMeta = portal !== 'الكل' ? WIKI_PORTALS.find((p) => p.id === portal) : undefined;
  const hasCategory = category && category !== 'الكل';
  const hasSubcategory = subcategory && subcategory !== 'الكل';

  let title = t3(
    lang,
    `دليل المقالات والبوابات — ${siteName}`,
    `پێڕستی وتارەیل و دەروازەیل — ${siteName}`,
    `Directory & Portals — ${siteName}`
  );
  let description = t3(
    lang,
    `تصفح جميع المقالات والسير والعشائر والأماكن والفنون والأحداث التاريخية الفيلية الموثقة في ${siteName} (${filteredArticles.length} مقالة).`,
    `گشت وتارەیل و ژیاننامەیل و عەشیرەتەیل و شارەیل و ڕووداوە مێژووییەیل لە ${siteName} ببینە (${filteredArticles.length} وتار).`,
    `Browse all documented Feyli Kurdish articles, biographies, clans, historic cities, and timelines on ${siteName} (${filteredArticles.length} articles).`
  );
  let canonicalPath = getDirectoryPath();

  const breadcrumbItems: Array<Record<string, unknown>> = [
    {
      '@type': 'ListItem',
      position: 1,
      name: siteName,
      item: getAbsoluteUrl(getHomePath())
    }
  ];

  const portalLabel = portalMeta ? translatePortalLabel(portalMeta.id, lang) : '';

  if (hasSubcategory) {
    canonicalPath = getSubcategoryPath(subcategory, portal, hasCategory ? category : 'الكل');
    if (portalMeta && hasCategory) {
      title = `${subcategory} (${category} · ${portalLabel}) — ${siteName}`;
      description = truncateMeta(
        t3(
          lang,
          `مقالات التصنيف الفرعي «${subcategory}» ضمن تصنيف «${category}» في ${portalLabel} على ${siteName} (${filteredArticles.length} مقالة).`,
          `وتارەیل پۆلێنی لاوەکی «${subcategory}» لە ناو «${category}» لە ${portalLabel} لە ${siteName} (${filteredArticles.length} وتار).`,
          `Articles in subcategory "${subcategory}" under "${category}" in ${portalLabel} on ${siteName} (${filteredArticles.length} articles).`
        )
      );
      breadcrumbItems.push(
        {
          '@type': 'ListItem',
          position: 2,
          name: portalLabel,
          item: getAbsoluteUrl(getPortalPath(portalMeta.id))
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: category,
          item: getAbsoluteUrl(getCategoryPath(category, portalMeta.id))
        },
        {
          '@type': 'ListItem',
          position: 4,
          name: subcategory,
          item: getAbsoluteUrl(canonicalPath)
        }
      );
    } else if (portalMeta) {
      title = `${subcategory} — ${portalLabel} — ${siteName}`;
      description = truncateMeta(
        t3(
          lang,
          `مقالات التصنيف الفرعي «${subcategory}» ضمن ${portalLabel} في ${siteName} (${filteredArticles.length} مقالة).`,
          `وتارەیل پۆلێنی «${subcategory}» لە ${portalLabel} لە ${siteName} (${filteredArticles.length} وتار).`,
          `Articles in "${subcategory}" within ${portalLabel} on ${siteName} (${filteredArticles.length} articles).`
        )
      );
      breadcrumbItems.push(
        {
          '@type': 'ListItem',
          position: 2,
          name: portalLabel,
          item: getAbsoluteUrl(getPortalPath(portalMeta.id))
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: subcategory,
          item: getAbsoluteUrl(canonicalPath)
        }
      );
    } else if (hasCategory) {
      title = `${subcategory} (${category}) — ${siteName}`;
      description = truncateMeta(
        t3(
          lang,
          `مقالات التصنيف الفرعي «${subcategory}» ضمن تصنيف «${category}» في موسوعة ${siteName} (${filteredArticles.length} مقالة).`,
          `وتارەیل پۆلێنی «${subcategory}» لە ناو «${category}» لە زانستنامەی ${siteName} (${filteredArticles.length} وتار).`,
          `Articles in "${subcategory}" under "${category}" on ${siteName} (${filteredArticles.length} articles).`
        )
      );
      breadcrumbItems.push(
        {
          '@type': 'ListItem',
          position: 2,
          name: category,
          item: getAbsoluteUrl(getCategoryPath(category))
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: subcategory,
          item: getAbsoluteUrl(canonicalPath)
        }
      );
    } else {
      title = `${subcategory} — ${siteName}`;
      description = truncateMeta(
        t3(
          lang,
          `جميع المقالات الموثقة في التصنيف الفرعي «${subcategory}» ضمن موسوعة ${siteName} (${filteredArticles.length} مقالة).`,
          `گشت وتارەیل بەڵگەدار لە پۆلێنی «${subcategory}» لە زانستنامەی ${siteName} (${filteredArticles.length} وتار).`,
          `All documented articles in "${subcategory}" on ${siteName} (${filteredArticles.length} articles).`
        )
      );
      breadcrumbItems.push(
        {
          '@type': 'ListItem',
          position: 2,
          name: t3(lang, 'الفهرس والتصنيفات', 'پێڕست و پۆلێنەیل', 'Directory'),
          item: getAbsoluteUrl(getDirectoryPath())
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: subcategory,
          item: getAbsoluteUrl(canonicalPath)
        }
      );
    }
  } else if (portalMeta && hasCategory) {
    title = `${category} · ${portalLabel} — ${siteName}`;
    description = truncateMeta(
      t3(
        lang,
        `مقالات تصنيف «${category}» ضمن ${portalLabel} في ${siteName} (${filteredArticles.length} مقالة موثقة).`,
        `وتارەیل پۆلێنی «${category}» لە ${portalLabel} لە ${siteName} (${filteredArticles.length} وتار).`,
        `Articles in "${category}" under ${portalLabel} on ${siteName} (${filteredArticles.length} articles).`
      )
    );
    canonicalPath = getCategoryPath(category, portalMeta.id);
    breadcrumbItems.push(
      {
        '@type': 'ListItem',
        position: 2,
        name: portalLabel,
        item: getAbsoluteUrl(getPortalPath(portalMeta.id))
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: category,
        item: getAbsoluteUrl(canonicalPath)
      }
    );
  } else if (portalMeta) {
    title = `${portalLabel} — ${siteName}`;
    description = truncateMeta(
      t3(
        lang,
        `بوابة ${portalMeta.shortLabel} في ${siteName}: ${portalMeta.description} (${filteredArticles.length} مقالة موثقة).`,
        `${portalLabel} لە ${siteName} (${filteredArticles.length} وتاری بەڵگەدار).`,
        `${portalLabel} on ${siteName} (${filteredArticles.length} documented articles).`
      )
    );
    canonicalPath = getPortalPath(portalMeta.id);
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: portalLabel,
      item: getAbsoluteUrl(canonicalPath)
    });
  } else if (hasCategory) {
    title = `${category} — ${siteName}`;
    description = truncateMeta(
      t3(
        lang,
        `جميع المقالات الموثقة في تصنيف «${category}» ضمن موسوعة ${siteName} (${filteredArticles.length} مقالة).`,
        `گشت وتارەیل بەڵگەدار لە پۆلێنی «${category}» لە زانستنامەی ${siteName} (${filteredArticles.length} وتار).`,
        `All documented articles in category "${category}" on ${siteName} (${filteredArticles.length} articles).`
      )
    );
    canonicalPath = getCategoryPath(category);
    breadcrumbItems.push(
      {
        '@type': 'ListItem',
        position: 2,
        name: t3(lang, 'الفهرس والتصنيفات', 'پێڕست و پۆلێنەیل', 'Directory'),
        item: getAbsoluteUrl(getDirectoryPath())
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: category,
        item: getAbsoluteUrl(canonicalPath)
      }
    );
  } else {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 2,
      name: t3(lang, 'دليل المقالات والبوابات', 'پێڕستی وتارەیل و دەروازەیل', 'Directory & Portals'),
      item: getAbsoluteUrl(canonicalPath)
    });
  }

  const canonical = getAbsoluteUrl(canonicalPath);
  const firstArticleImage = filteredArticles.find((a) => a.imageUrl?.trim())?.imageUrl;

  applySocialPreviewTags({
    title,
    description,
    canonical,
    siteName,
    ogLocale,
    imageUrl: firstArticleImage,
    portal: portalMeta?.id ?? null
  });

  upsertJsonLd({
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'CollectionPage',
        name: title,
        description,
        url: canonical,
        inLanguage: lang,
        mainEntity: {
          '@type': 'ItemList',
          numberOfItems: filteredArticles.length,
          itemListElement: filteredArticles.slice(0, 50).map((art, idx) => ({
            '@type': 'ListItem',
            position: idx + 1,
            name: getLocalizedArticle(art, lang).name,
            url: getAbsoluteUrl(getArticlePath(art.id))
          }))
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumbItems
      }
    ]
  });
}
