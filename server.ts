import 'dotenv/config';
import dns from 'dns/promises';
import express, { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Load Firebase web config for ID token & admin verification
const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
let firebaseWebApiKey = '';
let firebaseProjectId = '';
let firestoreDatabaseId = '(default)';
try {
  const rawCfg = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8'));
  firebaseWebApiKey = typeof rawCfg.apiKey === 'string' ? rawCfg.apiKey : '';
  firebaseProjectId = typeof rawCfg.projectId === 'string' ? rawCfg.projectId : '';
  firestoreDatabaseId =
    typeof rawCfg.firestoreDatabaseId === 'string' && rawCfg.firestoreDatabaseId.trim()
      ? rawCfg.firestoreDatabaseId.trim()
      : '(default)';
} catch {
  firebaseWebApiKey = '';
}

const BOOTSTRAPPED_ADMIN_EMAILS = new Set(['new.gov.iq@gmail.com', 's3nabarqe@gmail.com']);

const VALID_PORTALS = [
  'الشخصيات والأعلام',
  'العشائر والأنساب',
  'المدن والمعالم والأسواق',
  'الوثائق والقرارات',
  'بوابة الشهداء',
  'القاموس والأمثال',
  'بوابة الفيديو والصور',
  'الخط الزمني',
  'المقالات والدراسات'
] as const;

const SITEMAP_PORTAL_SLUGS = [
  'articles',
  'personalities',
  'cities',
  'tribes',
  'documents',
  'martyrs',
  'media',
  'timeline',
  'dictionary'
] as const;

const VALID_ARTICLE_TYPES = ['person', 'place', 'general'] as const;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveCanonicalOrigin(req: Request): string {
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' && protoHeader.trim()
      ? protoHeader.split(',')[0].trim()
      : req.protocol || 'https';
  const rawHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim();
  const isLocalHost =
    !rawHost ||
    /^localhost(?::\d+)?$/i.test(rawHost) ||
    /^127\.0\.0\.1(?::\d+)?$/i.test(rawHost) ||
    /^0\.0\.0\.0(?::\d+)?$/i.test(rawHost);

  if (!isLocalHost) {
    return `${proto}://${rawHost}`.replace(/\/+$/, '');
  }

  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  return `${proto}://${rawHost || `localhost:${PORT}`}`.replace(/\/+$/, '');
}

interface SitemapArticleEntry {
  id: string;
  lastmod: string;
  featured: boolean;
}

let sitemapCache: { expiresAt: number; entries: SitemapArticleEntry[] } | null = null;
const SITEMAP_CACHE_TTL_MS = 30 * 1000;

function extractIsoDate(raw?: string): string {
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

const DEFAULT_OG_IMAGE_REL = '/assets/og/default-og.jpg';

const LEGACY_TO_OG_IMAGE: Record<string, string> = {
  '/assets/images/baghdad_shorja_bazaar_1795647836203.jpg': '/assets/og/shorja.jpg',
  '/assets/images/feyli_heritage_crafts_1795647837850.jpg': '/assets/og/crafts.jpg',
  '/assets/images/feyli_memorial_courtyard_1795647838673.jpg': '/assets/og/memorial.jpg',
  '/assets/images/ilam_wali_fortress_1795647836912.jpg': '/assets/og/ilam.jpg',
  '/assets/images/khanaqin_alwand_bridge_1795647834570.jpg': '/assets/og/khanaqin.jpg'
};

const PORTAL_PREVIEW_META: Record<
  string,
  {
    titleAr: string;
    descAr: string;
    titleSdh: string;
    descSdh: string;
    titleEn: string;
    descEn: string;
    image: string;
    portalAr: string;
  }
> = {
  articles: {
    portalAr: 'المقالات والدراسات',
    titleAr: 'بوابة المقالات والدراسات — ويكي فيلي',
    descAr: 'دراسات تاريخية وثقافية واجتماعية واقتصادية موثقة حول تاريخ وتراث الأكراد الفيليين.',
    titleSdh: 'دەروازەی وتارەیل و لێکۆڵینەوە — ویکی فیلی',
    descSdh: 'لێکۆڵینەوەی مێژوویی و کەلەپووری و کۆمەڵایەتی دەربارەی کوردەیل فیلی.',
    titleEn: 'Articles & Studies Portal — Wiki Feyli',
    descEn: 'Documented historical, cultural, social, and economic studies on Feyli Kurdish heritage.',
    image: '/assets/og/crafts.jpg'
  },
  personalities: {
    portalAr: 'الشخصيات والأعلام',
    titleAr: 'بوابة الشخصيات والأعلام — ويكي فيلي',
    descAr: 'تراجم وسير موثقة للرواد والعلماء والقادة والشعراء والفنانين والأعلام الفيليين.',
    titleSdh: 'دەروازەی کەسایەتییەیل و ناودارەیل — ویکی فیلی',
    descSdh: 'ژیاننامەی بەڵگەنامەکریای پێشەنگەیل، زانایەیل، شاعیرەیل و هونەرمەندەیل فیلی.',
    titleEn: 'Personalities & Biographies — Wiki Feyli',
    descEn: 'Verified biographies of Feyli Kurdish pioneers, scholars, poets, artists, and public figures.',
    image: '/assets/og/shorja.jpg'
  },
  cities: {
    portalAr: 'المدن والمعالم والأسواق',
    titleAr: 'بوابة المدن والمعالم والأسواق — ويكي فيلي',
    descAr: 'المدن التاريخية والأسواق التراثية والمعالم الأثرية في بغداد وخانقين ومندلي وبدرة وإيلام.',
    titleSdh: 'دەروازەی شارەیل و بازاڕەیل مێژوویی — ویکی فیلی',
    descSdh: 'شارەیل مێژوویی و بازاڕەیل کەلەپووری لە بەغدا و خانەقین و مەندەلی و بەدرە و ئیلام.',
    titleEn: 'Cities, Landmarks & Markets — Wiki Feyli',
    descEn: 'Historic cities, heritage markets, and landmarks across Baghdad, Khanaqin, Mandali, Badra, and Ilam.',
    image: '/assets/og/khanaqin.jpg'
  },
  tribes: {
    portalAr: 'العشائر والأنساب',
    titleAr: 'بوابة العشائر والأنساب — ويكي فيلي',
    descAr: 'الخارطة العشائرية التفاعلية للقبائل والعشائر الفيلية في العراق وإيران والشتات.',
    titleSdh: 'دەروازەی عەشیرەتەیل و ڕەچەڵەک — ویکی فیلی',
    descSdh: 'نەخشەی عەشیرەتەیل و هۆزەیل کورد فیلی لە عێراق و ئێران و دەرەوەی وڵات.',
    titleEn: 'Tribes & Genealogies — Wiki Feyli',
    descEn: 'Interactive directory of Feyli Kurdish tribes, clans, and lineages across Iraq, Iran, and the diaspora.',
    image: '/assets/og/ilam.jpg'
  },
  documents: {
    portalAr: 'الوثائق والقرارات',
    titleAr: 'بوابة الوثائق والقرارات — ويكي فيلي',
    descAr: 'أرشيف الوثائق الرسمية والقرارات التاريخية والمعاهدات وقرار 666 وإلغائه.',
    titleSdh: 'دەروازەی بەڵگەنامەیل و بڕیارەیل — ویکی فیلی',
    descSdh: 'ئەرشیڤی بەڵگەنامە فەرمییەیل و بڕیارەیل مێژوویی و بڕیاری ٦٦٦ و هەڵوەشانەوەی.',
    titleEn: 'Documents & Decrees — Wiki Feyli',
    descEn: 'Official archival decrees, treaties, judicial rulings, and Decree 666 records.',
    image: '/assets/og/ilam.jpg'
  },
  martyrs: {
    portalAr: 'بوابة الشهداء',
    titleAr: 'بوابة الشهداء — ويكي فيلي',
    descAr: 'توثيق رموز الشهادة وشهداء التهجير القسري والتغييب والذاكرة الجمعية الفيلية.',
    titleSdh: 'دەروازەی شەهیدەیل — ویکی فیلی',
    descSdh: 'بەڵگەنامەکردنی شەهیدەیل کۆچپێکردنی زۆرەملێ و ونکراوەیل و یادەوەری گشتیی فیلی.',
    titleEn: 'Martyrs Portal — Wiki Feyli',
    descEn: 'Documenting martyrs of forced deportation, disappearance, and Feyli collective memory.',
    image: '/assets/og/memorial.jpg'
  },
  media: {
    portalAr: 'بوابة الفيديو والصور',
    titleAr: 'بوابة الفيديو والصور — ويكي فيلي',
    descAr: 'أرشيف الصور التاريخية والوثائقية والتقارير المرئية لتراث الأكراد الفيليين.',
    titleSdh: 'دەروازەی ڤیدیۆ و وێنەیل — ویکی فیلی',
    descSdh: 'ئەرشیڤی وێنەیل مێژوویی و بەڵگەنامەیی و ڕاپۆرتەیل ڤیدیۆیی کەلەپووری فیلی.',
    titleEn: 'Video & Photo Archive — Wiki Feyli',
    descEn: 'Historical photography, archival media, and documentary footage of Feyli Kurdish heritage.',
    image: '/assets/og/shorja.jpg'
  },
  timeline: {
    portalAr: 'الخط الزمني',
    titleAr: 'الخط الزمني التاريخي — ويكي فيلي',
    descAr: 'المحطات التاريخية الموثقة من العصور القديمة والوسيطة حتى القرن العشرين والعصر الحديث.',
    titleSdh: 'هێڵی کاتی مێژوویی — ویکی فیلی',
    descSdh: 'وێستگەیل مێژوویی بەڵگەنامەکریای لە سەردەمە کۆنەکانەوە تا سەدەی بیستەم و ئەمڕوو.',
    titleEn: 'Historical Timeline — Wiki Feyli',
    descEn: 'Chronological milestones from ancient and medieval history to the 20th century and modern era.',
    image: '/assets/og/khanaqin.jpg'
  },
  dictionary: {
    portalAr: 'القاموس والأمثال',
    titleAr: 'القاموس والأمثال الفيلية — ويكي فيلي',
    descAr: 'القاموس التفاعلي للهجة الكردية الجنوبية (الفيلية) والأمثال الشعبية والحكم التراثية.',
    titleSdh: 'فەرهەنگ و پەندەیل فیلی — ویکی فیلی',
    descSdh: 'فەرهەنگ کارلێکەرانەی کوردیی خوارگ (فیلی) و پەندەیل پێشینان و وتەیل کەلەپووری.',
    titleEn: 'Feyli Dictionary & Proverbs — Wiki Feyli',
    descEn: 'Interactive Southern Kurdish (Feyli) lexicon, proverbs, and traditional expressions.',
    image: '/assets/og/crafts.jpg'
  }
};

const PORTAL_AR_TO_IMAGE: Record<string, string> = Object.values(PORTAL_PREVIEW_META).reduce(
  (acc, item) => {
    acc[item.portalAr] = item.image;
    return acc;
  },
  {} as Record<string, string>
);

interface PagePreviewMeta {
  title: string;
  description: string;
  canonical: string;
  image: string;
  imageAlt: string;
  ogType: 'website' | 'article';
  ogLocale: 'ar_IQ' | 'sdh_IQ' | 'en_US';
}

const articlePreviewCache = new Map<
  string,
  { expiresAt: number; data: { name: string; subtitle: string; summary: string; imageUrl: string; portal: string } | null }
>();

function stripWikiMarkupForMeta(raw: string): string {
  return raw
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    .replace(/'''|''|\*\*/g, '')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncatePreviewDesc(text: string, maxLen = 160): string {
  const clean = stripWikiMarkupForMeta(text);
  if (clean.length <= maxLen) return clean;
  const sliced = clean.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).trim()}…`;
}

function toAbsolutePreviewImage(baseUrl: string, rawImage?: string, portalAr?: string): string {
  const cleaned = rawImage?.trim();
  const isUnsupportedForScrapers = cleaned
    ? /\.(?:svg|webp|avif)(?:$|[?#])/i.test(cleaned)
    : false;
  if (cleaned && !isUnsupportedForScrapers) {
    if (/^https?:\/\//i.test(cleaned)) return cleaned;
    const normalizedPath = cleaned.startsWith('/src/assets/images/')
      ? cleaned.replace('/src/assets/images/', '/assets/images/')
      : cleaned.startsWith('/')
        ? cleaned
        : `/${cleaned}`;
    const optimizedPath = LEGACY_TO_OG_IMAGE[normalizedPath] || normalizedPath;
    return `${baseUrl}${optimizedPath}`;
  }
  const fallbackRel = (portalAr && PORTAL_AR_TO_IMAGE[portalAr]) || DEFAULT_OG_IMAGE_REL;
  return `${baseUrl}${fallbackRel}`;
}

function inferOgImageMimeType(imageUrl: string): string {
  if (/\.png(?:$|[?#])/i.test(imageUrl)) return 'image/png';
  if (/\.webp(?:$|[?#])/i.test(imageUrl)) return 'image/webp';
  return 'image/jpeg';
}

async function fetchArticlePreviewById(articleId: string) {
  const now = Date.now();
  const cached = articlePreviewCache.get(articleId);
  if (cached && cached.expiresAt > now) {
    return cached.data;
  }

  let found: { name: string; subtitle: string; summary: string; imageUrl: string; portal: string } | null = null;

  if (firebaseProjectId && firebaseWebApiKey) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 1600);
      const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        firebaseProjectId
      )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents/articles/${encodeURIComponent(
        articleId
      )}?key=${encodeURIComponent(firebaseWebApiKey)}`;
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timeout);
      if (res.ok) {
        const docJson = (await res.json()) as {
          fields?: Record<string, { stringValue?: string }>;
        };
        const f = docJson.fields ?? {};
        const name = f.name?.stringValue?.trim();
        if (name) {
          found = {
            name,
            subtitle: f.subtitle?.stringValue?.trim() ?? '',
            summary: f.summary?.stringValue?.trim() ?? '',
            imageUrl: f.imageUrl?.stringValue?.trim() ?? '',
            portal: f.portal?.stringValue?.trim() ?? ''
          };
        }
      }
    } catch {
      // Fallback gracefully below
    }
  }

  articlePreviewCache.set(articleId, {
    expiresAt: now + 5 * 60 * 1000,
    data: found
  });
  return found;
}

async function resolvePagePreviewMeta(req: Request): Promise<PagePreviewMeta> {
  const baseUrl = resolveCanonicalOrigin(req);
  const rawPath = (req.path || '/').replace(/\/+$/, '') || '/';
  const rawLang = typeof req.query.lang === 'string' ? req.query.lang.trim().toLowerCase() : 'ar';
  const lang: 'ar' | 'sdh' | 'en' =
    rawLang === 'sdh' ? 'sdh' : rawLang === 'en' ? 'en' : 'ar';
  const ogLocale: 'ar_IQ' | 'sdh_IQ' | 'en_US' =
    lang === 'sdh' ? 'sdh_IQ' : lang === 'en' ? 'en_US' : 'ar_IQ';
  const pick = (ar: string, sdh: string, en: string) =>
    lang === 'sdh' ? sdh : lang === 'en' ? en : ar;

  const langSuffix = lang === 'ar' ? '' : `?lang=${lang}`;
  const canonical = `${baseUrl}${rawPath === '/' ? '/' : rawPath}${langSuffix}`;
  const siteSuffix = pick('ويكي فيلي', 'ویکی فیلی', 'Wiki Feyli');
  const defaultTitle = pick(
    'ويكي فيلي — الموسوعة الحرة للأكراد الفيليين',
    'ویکی فیلی — موسوعەی ئازادی کوردەیل فیلی',
    'Wiki Feyli — The Free Encyclopedia of Feyli Kurds'
  );
  const defaultDesc = pick(
    'موسوعة توثيقية حرة شاملة لتراث وتاريخ وأعلام وعشائر ومدن الأكراد الفيليين بالعربية والكردية الجنوبية والإنجليزية.',
    'موسوعەیەگ ئازاد و بەڵگەنامەیی ئەڕا مێژوو و کەلەپوور و کەسایەتییەیل و عەشیرەتەیل و شارەیل کورد فیلی وە زمان عەرەبی و کوردیی خوارگ و ئینگلیزی.',
    'An open trilingual encyclopedia documenting Feyli Kurdish history, biographies, tribes, cities, documents, and Southern Kurdish heritage.'
  );
  const defaultImg = `${baseUrl}${DEFAULT_OG_IMAGE_REL}`;

  if (rawPath === '/') {
    return {
      title: defaultTitle,
      description: defaultDesc,
      canonical,
      image: defaultImg,
      imageAlt: defaultTitle,
      ogType: 'website',
      ogLocale
    };
  }

  const segments = rawPath
    .slice(1)
    .split('/')
    .map((s) => {
      try {
        return decodeURIComponent(s);
      } catch {
        return s;
      }
    });

  if (segments[0] === 'article' && segments[1]) {
    const articleId = segments[1];
    const art = await fetchArticlePreviewById(articleId);
    if (art) {
      const title = `${art.name} — ${siteSuffix}`;
      const desc = truncatePreviewDesc(
        `${art.subtitle ? `${art.subtitle}. ` : ''}${art.summary || defaultDesc}`
      );
      return {
        title,
        description: desc,
        canonical,
        image: toAbsolutePreviewImage(baseUrl, art.imageUrl, art.portal),
        imageAlt: art.name,
        ogType: 'article',
        ogLocale
      };
    }
    const readableSlug = articleId.replace(/[-_]+/g, ' ').trim();
    const fallbackTitle = readableSlug ? `${readableSlug} — ${siteSuffix}` : defaultTitle;
    return {
      title: fallbackTitle,
      description: defaultDesc,
      canonical,
      image: defaultImg,
      imageAlt: fallbackTitle,
      ogType: 'article',
      ogLocale
    };
  }

  if (segments[0] === 'portal' && segments[1]) {
    const pMeta = PORTAL_PREVIEW_META[segments[1]];
    if (pMeta) {
      const pTitle = pick(pMeta.titleAr, pMeta.titleSdh, pMeta.titleEn);
      const pDesc = pick(pMeta.descAr, pMeta.descSdh, pMeta.descEn);
      return {
        title: pTitle,
        description: pDesc,
        canonical,
        image: `${baseUrl}${pMeta.image}`,
        imageAlt: pTitle,
        ogType: 'website',
        ogLocale
      };
    }
  }

  if (segments[0] === 'directory') {
    const title = pick(
      'دليل المقالات والبوابات — ويكي فيلي',
      'پێڕست وتارەیل و دەروازەیل — ویکی فیلی',
      'Articles Directory & Portals — Wiki Feyli'
    );
    return {
      title,
      description: pick(
        'تصفح جميع المقالات والسير والعشائر والمدن والوثائق الموثقة في موسوعة ويكي فيلي.',
        'گەشت لە گشت وتارەیل و ژیاننامەیل و عەشیرەتەیل و شارەیل لە موسوعەی ویکی فیلی.',
        'Browse all documented biographies, tribes, cities, documents, and studies in Wiki Feyli.'
      ),
      canonical,
      image: defaultImg,
      imageAlt: title,
      ogType: 'website',
      ogLocale
    };
  }

  if (segments[0] === 'search') {
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const title = q
      ? pick(`نتائج البحث: «${q}» — ويكي فيلي`, `ئەنجامەیل گەڕیان: «${q}» — ویکی فیلی`, `Search: "${q}" — Wiki Feyli`)
      : pick('البحث المتقدم — ويكي فيلي', 'گەڕیانی پێشکەوتوو — ویکی فیلی', 'Advanced Search — Wiki Feyli');
    return {
      title,
      description: pick(
        'بحث ذكي في مقالات وتراجم ومدن وعشائر ووثائق وقاموس موسوعة ويكي فيلي.',
        'گەڕیانی زیرەک لە وتارەیل و ژیاننامەیل و شارەیل و عەشیرەتەیل و فەرهەنگ ویکی فیلی.',
        'Smart search across articles, biographies, cities, tribes, documents, and the Feyli dictionary.'
      ),
      canonical,
      image: defaultImg,
      imageAlt: title,
      ogType: 'website',
      ogLocale
    };
  }

  if (segments[0] === 'about') {
    const title = pick(
      'عن ويكي فيلي ومنهجية التوثيق',
      'دەربارەی ویکی فیلی و ڕێباز بەڵگەنامەسازی',
      'About Wiki Feyli & Editorial Charter'
    );
    return {
      title,
      description: pick(
        'تعرّف على رسالة ويكي فيلي ومنهجية التوثيق التحريري والبوابات التسع لحفظ تراث الأكراد الفيليين.',
        'پەیام و ڕێباز بەڵگەنامەسازی و نۆ دەروازەی ویکی فیلی ئەڕا پاراستنی کەلەپووری کورد فیلی بناسە.',
        'Learn about Wiki Feyli’s mission, editorial standards, and nine thematic portals.'
      ),
      canonical,
      image: `${baseUrl}/assets/og/crafts.jpg`,
      imageAlt: title,
      ogType: 'website',
      ogLocale
    };
  }

  if (segments[0] === 'legal') {
    const title = pick(
      'سياسة الخصوصية وشروط الاستخدام ورخصة المحتوى — ويكي فيلي',
      'سیاسەتی نهێنی و مۆڵەتی ناوەڕۆک — ویکی فیلی',
      'Privacy Policy, Terms & CC BY-SA 4.0 License — Wiki Feyli'
    );
    return {
      title,
      description: pick(
        'اطلع على سياسة الخصوصية وشروط الاستخدام ورخصة المشاع الإبداعي CC BY-SA 4.0 لموسوعة ويكي فيلي.',
        'سیاسەتی نهێنی و مەرجەیل بەکارهێنان و مۆڵەتی ئازاد CC BY-SA 4.0 لە ویکی فیلی.',
        'Review Wiki Feyli’s privacy policy, terms of use, and CC BY-SA 4.0 open content license.'
      ),
      canonical,
      image: `${baseUrl}/assets/og/ilam.jpg`,
      imageAlt: title,
      ogType: 'website',
      ogLocale
    };
  }

  if (segments[0] === 'contributions') {
    const title = pick(
      'سجل مساهماتي — ويكي فيلي',
      'تۆمار بەشدارییەکانم — ویکی فیلی',
      'My Contributions — Wiki Feyli'
    );
    return {
      title,
      description: pick(
        'تابع حالة تعديلاتك ومقترحاتك التحريرية في موسوعة ويكي فيلي.',
        'بەدواداچوون ئەڕا دۆخی دەستکاری و پێشنیارەیل خوەد لە ویکی فیلی.',
        'Track your editorial contributions and article proposals in Wiki Feyli.'
      ),
      canonical,
      image: defaultImg,
      imageAlt: title,
      ogType: 'website',
      ogLocale
    };
  }

  if (segments[0] === 'category' && segments[1]) {
    const title = pick(
      `تصنيف: ${segments[1]} — ويكي فيلي`,
      `پۆلێن: ${segments[1]} — ویکی فیلی`,
      `Category: ${segments[1]} — Wiki Feyli`
    );
    return {
      title,
      description: pick(
        `تصفح جميع المقالات الموثقة في تصنيف «${segments[1]}» ضمن موسوعة ويكي فيلي.`,
        `گشت وتارەیل بەڵگەنامەکریای لە پۆلێن «${segments[1]}» لە ویکی فیلی ببینە.`,
        `Browse all documented articles in category "${segments[1]}" on Wiki Feyli.`
      ),
      canonical,
      image: defaultImg,
      imageAlt: title,
      ogType: 'website',
      ogLocale
    };
  }

  if (segments[0] === 'subcategory' && segments[1]) {
    const title = pick(
      `التصنيف الفرعي: ${segments[1]} — ويكي فيلي`,
      `ژێرپۆلێن: ${segments[1]} — ویکی فیلی`,
      `Subcategory: ${segments[1]} — Wiki Feyli`
    );
    return {
      title,
      description: pick(
        `تصفح جميع المقالات الموثقة في التصنيف الفرعي «${segments[1]}» ضمن موسوعة ويكي فيلي.`,
        `گشت وتارەیل بەڵگەنامەکریای لە ژێرپۆلێن «${segments[1]}» لە ویکی فیلی ببینە.`,
        `Browse all documented articles in subcategory "${segments[1]}" on Wiki Feyli.`
      ),
      canonical,
      image: defaultImg,
      imageAlt: title,
      ogType: 'website',
      ogLocale
    };
  }

  return {
    title: defaultTitle,
    description: defaultDesc,
    canonical,
    image: defaultImg,
    imageAlt: defaultTitle,
    ogType: 'website',
    ogLocale
  };
}

function injectPreviewMetaIntoHtml(html: string, meta: PagePreviewMeta): string {
  const safeTitle = escapeXml(meta.title);
  const safeDesc = escapeXml(meta.description);
  const safeUrl = escapeXml(meta.canonical);
  const safeImg = escapeXml(meta.image);
  const safeAlt = escapeXml(meta.imageAlt);
  const safeType = escapeXml(meta.ogType);
  const safeLocale = escapeXml(meta.ogLocale);

  let out = html;
  out = out.replace(/<title>[\s\S]*?<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta\s+name="description"[\s\S]*?\/>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:type"[\s\S]*?\/>/i,
    `<meta property="og:type" content="${safeType}" />`
  );
  out = out.replace(
    /<meta\s+property="og:locale"[\s\S]*?\/>/i,
    `<meta property="og:locale" content="${safeLocale}" />`
  );
  out = out.replace(
    /<meta\s+property="og:title"[\s\S]*?\/>/i,
    `<meta property="og:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image"[\s\S]*?\/>/i,
    `<meta property="og:image" content="${safeImg}" />`
  );
  out = out.replace(
    /<meta\s+property="og:image:alt"[\s\S]*?\/>/i,
    `<meta property="og:image:alt" content="${safeAlt}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:title"[\s\S]*?\/>/i,
    `<meta name="twitter:title" content="${safeTitle}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image"[\s\S]*?\/>/i,
    `<meta name="twitter:image" content="${safeImg}" />`
  );
  out = out.replace(
    /<meta\s+name="twitter:image:alt"[\s\S]*?\/>/i,
    `<meta name="twitter:image:alt" content="${safeAlt}" />`
  );

  const ogImageMime = inferOgImageMimeType(meta.image);
  const replaceOrCollect = (
    regex: RegExp,
    replacement: string,
    missingList: string[]
  ): void => {
    if (regex.test(out)) {
      out = out.replace(regex, replacement);
    } else if (replacement) {
      missingList.push(replacement);
    }
  };

  const extraTags: string[] = [];
  replaceOrCollect(
    /<link\s+rel="canonical"[\s\S]*?\/>/i,
    `<link rel="canonical" href="${safeUrl}" />`,
    extraTags
  );
  replaceOrCollect(
    /<meta\s+property="og:url"[\s\S]*?\/>/i,
    `<meta property="og:url" content="${safeUrl}" />`,
    extraTags
  );
  replaceOrCollect(
    /<meta\s+property="og:image:type"[\s\S]*?\/>/i,
    `<meta property="og:image:type" content="${ogImageMime}" />`,
    extraTags
  );
  if (meta.image.startsWith('https://')) {
    replaceOrCollect(
      /<meta\s+property="og:image:secure_url"[\s\S]*?\/>/i,
      `<meta property="og:image:secure_url" content="${safeImg}" />`,
      extraTags
    );
  } else {
    out = out.replace(/\s*<meta\s+property="og:image:secure_url"[\s\S]*?\/>/i, '');
  }

  if (extraTags.length > 0) {
    out = out.replace(/<\/head>/i, `    ${extraTags.join('\n    ')}\n  </head>`);
  }
  return out;
}

async function fetchLiveFirestoreArticlesForSitemap(): Promise<SitemapArticleEntry[]> {
  const now = Date.now();
  if (sitemapCache && sitemapCache.expiresAt > now) {
    return sitemapCache.entries;
  }

  if (!firebaseProjectId || !firebaseWebApiKey) {
    return [];
  }

  const entries: SitemapArticleEntry[] = [];

  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseProjectId
    )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents:runQuery?key=${encodeURIComponent(
      firebaseWebApiKey
    )}`;

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'articles' }],
          select: {
            fields: [{ fieldPath: 'updatedAt' }, { fieldPath: 'isFeatured' }]
          },
          limit: 5000
        }
      })
    });

    if (res.ok) {
      const rows = (await res.json()) as Array<{
        document?: {
          name?: string;
          updateTime?: string;
          fields?: {
            updatedAt?: { stringValue?: string };
            isFeatured?: { booleanValue?: boolean };
          };
        };
      }>;

      for (const row of rows) {
        const docItem = row.document;
        if (!docItem?.name) continue;
        const id = docItem.name.split('/').pop()?.trim() ?? '';
        if (!id) continue;
        const rawDate = docItem.fields?.updatedAt?.stringValue || docItem.updateTime;
        entries.push({
          id,
          lastmod: extractIsoDate(rawDate),
          featured: Boolean(docItem.fields?.isFeatured?.booleanValue)
        });
      }
    }

    if (entries.length > 0) {
      entries.sort((a, b) => b.lastmod.localeCompare(a.lastmod) || a.id.localeCompare(b.id));
      sitemapCache = { expiresAt: now + SITEMAP_CACHE_TTL_MS, entries };
    }
  } catch {
    if (sitemapCache) {
      return sitemapCache.entries;
    }
  }

  return entries;
}

// Simple in-memory sliding-window rate limiter per authenticated user
const rateLimitBucket = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 25;

function checkRateLimit(uid: string): boolean {
  const now = Date.now();
  const timestamps = (rateLimitBucket.get(uid) ?? []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS
  );
  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimitBucket.set(uid, timestamps);
    return false;
  }
  timestamps.push(now);
  rateLimitBucket.set(uid, timestamps);
  return true;
}

interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  isAdmin: boolean;
}

async function verifyAdminDocExists(uid: string, idToken: string): Promise<boolean> {
  if (!firebaseProjectId) return false;
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      firebaseProjectId
    )}/databases/${encodeURIComponent(firestoreDatabaseId)}/documents/admins/${encodeURIComponent(
      uid
    )}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` }
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function verifyFirebaseIdToken(req: Request): Promise<VerifiedCaller | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 8192 || !firebaseWebApiKey) {
    return null;
  }

  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseWebApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );
    if (!lookupRes.ok) {
      return null;
    }
    const data = (await lookupRes.json()) as {
      users?: Array<{
        localId?: string;
        email?: string;
        emailVerified?: boolean;
      }>;
    };
    const user = data.users?.[0];
    if (!user?.localId || !user?.email || !user.emailVerified) {
      return null;
    }

    const normalizedEmail = user.email.toLowerCase();
    const isAdmin =
      BOOTSTRAPPED_ADMIN_EMAILS.has(normalizedEmail) ||
      (await verifyAdminDocExists(user.localId, idToken));

    return {
      uid: user.localId,
      email: user.email,
      emailVerified: Boolean(user.emailVerified),
      isAdmin
    };
  } catch {
    return null;
  }
}

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build'
      }
    }
  });
}

function extractJsonObject(rawText: string): string {
  const trimmed = rawText.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function sanitizeStringArray(value: unknown, maxItems: number, maxLen: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const clean = sanitizeString(item, maxLen);
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      out.push(clean);
      if (out.length >= maxItems) break;
    }
  }
  return out;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const rawMsg = err instanceof Error ? err.message : String(err);
  if (rawMsg.includes('API_KEY_INVALID') || rawMsg.includes('PERMISSION_DENIED') || rawMsg.includes('403')) {
    return {
      status: 403,
      message:
        'تعذّر التحقق من مفتاح Gemini API. يرجى مراجعة المفتاح في إعدادات الأسرار (Settings > Secrets).'
    };
  }
  if (rawMsg.includes('RESOURCE_EXHAUSTED') || rawMsg.includes('429')) {
    return {
      status: 429,
      message: 'تم تجاوز حصة طلبات النموذج مؤقتاً. يرجى المحاولة بعد قليل.'
    };
  }
  return {
    status: 502,
    message: 'تعذّر توليد المحتوى من خدمة الذكاء الاصطناعي حالياً. يرجى المحاولة مجدداً.'
  };
}

const ARTICLE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING, description: 'العنوان الموسوعي الرسمي الدقيق بالعربية' },
    subtitle: { type: Type.STRING, description: 'وصف تعريفي موجز من سطر واحد' },
    portal: { type: Type.STRING, description: 'إحدى بوابات ويكي فيلي التسع المعتمدة' },
    articleType: { type: Type.STRING, description: 'person أو place أو general' },
    field: { type: Type.STRING, description: 'التخصص أو المجال الموضوعي' },
    historicalEra: { type: Type.STRING, description: 'الحقبة الزمنية التاريخية إن وجدت' },
    activeYears: { type: Type.STRING, description: 'سنوات النشاط أو الامتداد الزمني' },
    birthDate: { type: Type.STRING, description: 'تاريخ الميلاد للشخصيات فقط أو فارغ' },
    deathDate: { type: Type.STRING, description: 'تاريخ الوفاة للشخصيات فقط أو فارغ' },
    birthDeath: { type: Type.STRING, description: 'صيغة الميلاد والوفاة المختصرة أو الحقبة' },
    birthplace: { type: Type.STRING, description: 'مكان الميلاد أو الموقع الجغرافي' },
    clanAffiliation: { type: Type.STRING, description: 'الانتماء العشائري إن وجد' },
    geographicLocation: { type: Type.STRING, description: 'الموقع الجغرافي للمناطق والمعالم' },
    administrativeRegion: { type: Type.STRING, description: 'المحافظة أو الإقليم' },
    historicalAdminDivision: { type: Type.STRING, description: 'التقسيم الإداري التاريخي' },
    coordinates: { type: Type.STRING, description: 'الإحداثيات الجغرافية إن عُرفت' },
    populationEstimate: { type: Type.STRING, description: 'التقدير السكاني أو النطاق للمناطق' },
    relatedClans: { type: Type.STRING, description: 'العشائر أو الأعلام المرتبطة' },
    notableWorks: { type: Type.STRING, description: 'أبرز الأعمال أو المعالم أو القرارات' },
    summary: {
      type: Type.STRING,
      description: 'مقدمة موسوعية موثّقة من 3-5 جمل تتضمن إشارات مرجعية مثل [1] وروابط داخلية مثل [[العنوان]]'
    },
    categories: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 إلى 4 تصنيفات رئيسية'
    },
    subcategories: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '2 إلى 4 تصنيفات فرعية دقيقة'
    },
    infoboxRows: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING }
        },
        required: ['label', 'value']
      },
      description: '3 إلى 6 صفوف إضافية لبطاقة المعلومات الجانبية'
    },
    sections: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          content: {
            type: Type.STRING,
            description:
              'نص القسم الموسوعي المفصل باللغة العربية الفصحى، يمكن استخدام عناوين فرعية === العنوان === وقوائم * وعلامات استشهاد [1] وروابط داخلية [[مقالة]]'
          }
        },
        required: ['title', 'content']
      },
      description: '4 إلى 6 أقسام موسوعية مرتبة ومنهجية'
    },
    references: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.INTEGER },
          text: { type: Type.STRING, description: 'مرجع أكاديمي أو تاريخي أو مؤسسي موثق مع اسم المصدر والسنة' }
        },
        required: ['id', 'text']
      },
      description: '3 إلى 7 مراجع مرقمة تطابق أرقام الاستشهاد [1]، [2] داخل النص'
    },
    keywords: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '6 إلى 10 كلمات مفتاحية للأرشفة والبحث'
    },
    relatedMissingTopics: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '3 إلى 5 مواضيع مقترحة مرتبطة لم تُكتب بعد'
    }
  },
  required: [
    'name',
    'subtitle',
    'portal',
    'articleType',
    'field',
    'summary',
    'categories',
    'sections',
    'references',
    'keywords'
  ]
};

const SUGGESTIONS_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    missingArticles: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          portal: { type: Type.STRING },
          articleType: { type: Type.STRING },
          priority: { type: Type.STRING, description: 'high أو medium' },
          reason: { type: Type.STRING, description: 'سبب أهمية كتابة هذه المقالة للموسوعة' },
          outlineHint: { type: Type.STRING, description: 'المحاور المقترحة لتغطيتها' },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ['title', 'portal', 'articleType', 'priority', 'reason', 'outlineHint', 'keywords']
      }
    },
    keywordClusters: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          clusterName: { type: Type.STRING },
          portal: { type: Type.STRING },
          searchIntent: { type: Type.STRING },
          keywords: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          }
        },
        required: ['clusterName', 'portal', 'searchIntent', 'keywords']
      }
    }
  },
  required: ['missingArticles', 'keywordClusters']
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, aiConfigured: Boolean(createGeminiClient()) });
  });

  // Dynamic robots.txt pointing crawlers to the live /sitemap.xml
  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = resolveCanonicalOrigin(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(
      [
        'User-agent: *',
        'Allow: /',
        'Disallow: /admin',
        'Disallow: /api/',
        '',
        `Sitemap: ${baseUrl}/sitemap.xml`,
        ''
      ].join('\n')
    );
  });

  // Dynamic XML Sitemap querying live Firestore articles so new articles are indexed automatically
  app.get('/sitemap.xml', async (req: Request, res: Response) => {
    const baseUrl = resolveCanonicalOrigin(req);
    const today = new Date().toISOString().slice(0, 10);
    const articles = await fetchLiveFirestoreArticlesForSitemap();

    const staticUrls: Array<{ path: string; changefreq: string; priority: string }> = [
      { path: '/', changefreq: 'daily', priority: '1.0' },
      { path: '/directory', changefreq: 'daily', priority: '0.9' },
      { path: '/search', changefreq: 'weekly', priority: '0.8' },
      { path: '/about', changefreq: 'monthly', priority: '0.7' },
      { path: '/legal', changefreq: 'monthly', priority: '0.5' }
    ];

    const xmlLines: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
    ];

    for (const item of staticUrls) {
      xmlLines.push(
        '  <url>',
        `    <loc>${escapeXml(`${baseUrl}${item.path}`)}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        `    <changefreq>${item.changefreq}</changefreq>`,
        `    <priority>${item.priority}</priority>`,
        '  </url>'
      );
    }

    for (const slug of SITEMAP_PORTAL_SLUGS) {
      xmlLines.push(
        '  <url>',
        `    <loc>${escapeXml(`${baseUrl}/portal/${encodeURIComponent(slug)}`)}</loc>`,
        `    <lastmod>${today}</lastmod>`,
        '    <changefreq>daily</changefreq>',
        '    <priority>0.85</priority>',
        '  </url>'
      );
    }

    for (const art of articles) {
      xmlLines.push(
        '  <url>',
        `    <loc>${escapeXml(`${baseUrl}/article/${encodeURIComponent(art.id)}`)}</loc>`,
        `    <lastmod>${escapeXml(art.lastmod)}</lastmod>`,
        '    <changefreq>weekly</changefreq>',
        `    <priority>${art.featured ? '0.9' : '0.8'}</priority>`,
        '  </url>'
      );
    }

    xmlLines.push('</urlset>');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=60');
    res.send(xmlLines.join('\n'));
  });

  // POST /api/ai/generate-article — Generate a full Wiki Feyli structured article or study
  app.post('/api/ai/generate-article', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseIdToken(req);
    if (!caller) {
      res.status(401).json({
        error: 'يتطلب استخدام وكيل التوليد تسجيل الدخول بحساب مشرف موثق.'
      });
      return;
    }
    if (!caller.isAdmin) {
      res.status(403).json({
        error: 'صلاحية وكيل التوليد الذكي محصورة بمشرفي موسوعة ويكي فيلي.'
      });
      return;
    }

    if (!checkRateLimit(caller.uid)) {
      res.status(429).json({
        error: 'تم تجاوز الحد المؤقت لطلبات التوليد. يرجى الانتظار بضع دقائق ثم المحاولة مجدداً.'
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافته في إعدادات الأسرار (Settings > Secrets).'
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const topic = sanitizeString(body.topic, 220);
    if (topic.length < 2) {
      res.status(400).json({ error: 'يرجى إدخال عنوان المقالة أو موضوع الدراسة المطلوب.' });
      return;
    }

    const rawPortal = sanitizeString(body.portal, 80);
    const portal = (VALID_PORTALS as readonly string[]).includes(rawPortal)
      ? rawPortal
      : 'المقالات والدراسات';

    const rawType = sanitizeString(body.articleType, 20);
    const articleType = (VALID_ARTICLE_TYPES as readonly string[]).includes(rawType)
      ? rawType
      : portal === 'الشخصيات والأعلام' || portal === 'بوابة الشهداء'
        ? 'person'
        : portal === 'المدن والمعالم والأسواق'
          ? 'place'
          : 'general';

    const depth = sanitizeString(body.depth, 40) || 'comprehensive';
    const keywords = sanitizeString(body.keywords, 300);
    const notes = sanitizeString(body.notes, 1000);
    const historicalEra = sanitizeString(body.historicalEra, 120);
    const useWebSearch = Boolean(body.useWebSearch);
    const existingTitles = sanitizeStringArray(body.existingTitles, 80, 90);

    const depthGuidance =
      depth === 'academic-study'
        ? 'أعدّ دراسة بحثية أكاديمية معمّقة تتكون من 5 إلى 6 أقسام تحليلية وتاريخية ثرية بالتفاصيل الموثقة والمدعومة بمراجع متعددة.'
        : depth === 'biography'
          ? 'أعدّ سيرة ذاتية موسوعية متكاملة (النشأة والتعليم، المسيرة والمنجزات، الأثر الثقافي أو الاجتماعي، الإرث والتكريم) مع دقة تامة في التواريخ وعدم اختلاق أي تاريخ غير مؤكد.'
          : 'أعدّ مقالة موسوعية متكاملة من 4 إلى 5 أقسام واضحة ومتوازنة تتبع أسلوب ويكيبيديا الأكاديمي المحايد.';

    const systemInstruction = `أنت محرر موسوعي أكاديمي ومؤرخ متخصص في «ويكي فيلي» (Wiki Feyli) — الموسوعة التوثيقية الحرة لتاريخ وتراث ولغة وأعلام وعشائر ومدن الأكراد الفيليين في العراق وإيران والشتات.
التزم بالقواعد التحريرية الصارمة التالية:
1. الأسلوب الموسوعي المحايد: اكتب بلغة عربية فصحى رصينة وموضوعية خالية من التضخيم أو المديح الإنشائي.
2. الدقة التاريخية وعدم الاختلاق: لا تختلق تواريخ ميلاد أو أرقاماً أو مصادر وهمية. إن لم يتوفر تاريخ دقيق، استخدم صيغة دقيقة مثل «القرن العشرون» أو اترك الحقل فارغاً.
3. التوافق التام مع قالب ويكي فيلي:
   - استخدم الاستشهادات المرقمة [1]، [2]، [3] داخل الفقرات واربطها بقائمة references المرقمة بنفس الأرقام.
   - استخدم الروابط الداخلية بصيغة [[عنوان المقالة]] عند ذكر مقالات موجودة في الموسوعة من القائمة المزودة أدناه أو عند ذكر مفاهيم محورية تستحق صفحات مستقبلية.
   - يمكن استخدام العناوين الفرعية بصيغة === العنوان الفرعي === داخل محتوى القسم عند الحاجة.
4. يجب أن تكون قيمة portal واحدة بالضبط من البوابات التسع المعتمدة: ${VALID_PORTALS.join(' | ')}.
5. يجب أن تكون articleType واحدة من: person أو place أو general.`;

    const promptText = [
      `المطلوب توليد مقالة موسوعية متكاملة وفق قالب ويكي فيلي حول الموضوع التالي:`,
      `- العنوان / الموضوع: ${topic}`,
      `- البوابة المستهدفة: ${portal}`,
      `- نوع القالب: ${articleType}`,
      historicalEra ? `- الحقبة التاريخية المقترحة: ${historicalEra}` : '',
      keywords ? `- كلمات مفتاحية للدمج الطبيعي: ${keywords}` : '',
      notes ? `- توجيهات ومحاور إضافية من المحرر: ${notes}` : '',
      `- مستوى العمق: ${depthGuidance}`,
      existingTitles.length > 0
        ? `- عينة من عناوين المقالات الموجودة حالياً في ويكي فيلي لربطها داخلياً بصيغة [[العنوان]] عند الملاءمة:\n${existingTitles.join('، ')}`
        : '',
      useWebSearch
        ? `استعن بنتائج البحث للتحقق من الحقائق التاريخية واذكر المصادر الفعلية بدقة في قائمة references. أعد النتيجة ككائن JSON صالح فقط يطابق الحقول التالية: name, subtitle, portal, articleType, field, historicalEra, activeYears, birthDate, deathDate, birthDeath, birthplace, clanAffiliation, geographicLocation, administrativeRegion, historicalAdminDivision, coordinates, populationEstimate, relatedClans, notableWorks, summary, categories, subcategories, infoboxRows ([{label,value}]), sections ([{title,content}]), references ([{id,text}]), keywords, relatedMissingTopics.`
        : ''
    ]
      .filter(Boolean)
      .join('\n');

    try {
      let response;
      if (useWebSearch) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: promptText,
            config: {
              systemInstruction,
              tools: [{ googleSearch: {} }],
              responseMimeType: 'application/json',
              responseSchema: ARTICLE_RESPONSE_SCHEMA
            }
          });
        } catch (searchSchemaErr) {
          const errStr = searchSchemaErr instanceof Error ? searchSchemaErr.message : String(searchSchemaErr);
          if (errStr.includes('400') || errStr.includes('INVALID_ARGUMENT')) {
            response = await ai.models.generateContent({
              model: 'gemini-4-hydrogen',
              contents: promptText,
              config: {
                systemInstruction,
                tools: [{ googleSearch: {} }]
              }
            });
          } else {
            throw searchSchemaErr;
          }
        }
      } else {
        response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: promptText,
          config: {
            systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: ARTICLE_RESPONSE_SCHEMA
          }
        });
      }

      const rawText = response.text ?? '';
      const jsonStr = extractJsonObject(rawText);
      const parsed = JSON.parse(jsonStr) as Record<string, unknown>;

      // Extract verified grounding web sources if search grounding was active
      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const groundingSources: Array<{ title: string; uri: string }> = [];
      const seenUris = new Set<string>();
      for (const chunk of rawChunks) {
        const web = (chunk as { web?: { uri?: string; title?: string } }).web;
        if (web?.uri && /^https?:\/\//i.test(web.uri) && !seenUris.has(web.uri)) {
          seenUris.add(web.uri);
          groundingSources.push({
            title: sanitizeString(web.title || web.uri, 160),
            uri: web.uri
          });
        }
      }

      const resolvedPortal = (VALID_PORTALS as readonly string[]).includes(
        sanitizeString(parsed.portal, 80)
      )
        ? sanitizeString(parsed.portal, 80)
        : portal;

      const resolvedType = (VALID_ARTICLE_TYPES as readonly string[]).includes(
        sanitizeString(parsed.articleType, 20)
      )
        ? sanitizeString(parsed.articleType, 20)
        : articleType;

      const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
      const sections = rawSections
        .map((sec, idx) => {
          const item = sec as Record<string, unknown>;
          const title = sanitizeString(item?.title, 180);
          const content = sanitizeString(item?.content, 12000);
          if (!title || !content) return null;
          return { id: `sec-${idx + 1}`, title, content };
        })
        .filter((s): s is { id: string; title: string; content: string } => Boolean(s));

      const rawRefs = Array.isArray(parsed.references) ? parsed.references : [];
      const references = rawRefs
        .map((ref, idx) => {
          const item = ref as Record<string, unknown>;
          const text = sanitizeString(item?.text, 500);
          if (!text) return null;
          const numId =
            typeof item?.id === 'number' && Number.isFinite(item.id)
              ? Math.max(1, Math.round(item.id))
              : idx + 1;
          return { id: numId, text };
        })
        .filter((r): r is { id: number; text: string } => Boolean(r));

      // Append grounding web URLs cleanly if not already cited
      let nextRefId = references.reduce((max, r) => Math.max(max, r.id), 0) + 1;
      for (const src of groundingSources.slice(0, 4)) {
        const alreadyMentioned = references.some(
          (r) => r.text.includes(src.uri) || r.text.includes(src.title)
        );
        if (!alreadyMentioned) {
          references.push({
            id: nextRefId++,
            text: `${src.title} — ${src.uri}`
          });
        }
      }

      const rawInfobox = Array.isArray(parsed.infoboxRows) ? parsed.infoboxRows : [];
      const infoboxRows = rawInfobox
        .map((row) => {
          const item = row as Record<string, unknown>;
          const label = sanitizeString(item?.label, 90);
          const value = sanitizeString(item?.value, 240);
          return label && value ? { label, value } : null;
        })
        .filter((r): r is { label: string; value: string } => Boolean(r))
        .slice(0, 8);

      res.json({
        article: {
          name: sanitizeString(parsed.name, 160) || topic,
          subtitle: sanitizeString(parsed.subtitle, 220),
          portal: resolvedPortal,
          articleType: resolvedType,
          field: sanitizeString(parsed.field, 120) || 'تاريخ وتراث فيلي',
          historicalEra: sanitizeString(parsed.historicalEra, 120) || historicalEra,
          activeYears: sanitizeString(parsed.activeYears, 100),
          birthDate: sanitizeString(parsed.birthDate, 60),
          deathDate: sanitizeString(parsed.deathDate, 60),
          birthDeath: sanitizeString(parsed.birthDeath, 90),
          birthplace: sanitizeString(parsed.birthplace, 140),
          clanAffiliation: sanitizeString(parsed.clanAffiliation, 120),
          geographicLocation: sanitizeString(parsed.geographicLocation, 160),
          administrativeRegion: sanitizeString(parsed.administrativeRegion, 120),
          historicalAdminDivision: sanitizeString(parsed.historicalAdminDivision, 120),
          coordinates: sanitizeString(parsed.coordinates, 80),
          populationEstimate: sanitizeString(parsed.populationEstimate, 100),
          relatedClans: sanitizeString(parsed.relatedClans, 200),
          notableWorks: sanitizeString(parsed.notableWorks, 300),
          summary: sanitizeString(parsed.summary, 3500),
          categories: sanitizeStringArray(parsed.categories, 6, 80),
          subcategories: sanitizeStringArray(parsed.subcategories, 6, 80),
          infoboxRows,
          sections,
          references
        },
        keywords: sanitizeStringArray(parsed.keywords, 12, 80),
        relatedMissingTopics: sanitizeStringArray(parsed.relatedMissingTopics, 6, 120),
        groundingSources
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // POST /api/ai/suggest-topics — AI discovery of unwritten articles & SEO keyword clusters
  app.post('/api/ai/suggest-topics', async (req: Request, res: Response) => {
    const caller = await verifyFirebaseIdToken(req);
    if (!caller) {
      res.status(401).json({
        error: 'يتطلب استخدام أداة الاقتراحات تسجيل الدخول بحساب مشرف موثق.'
      });
      return;
    }
    if (!caller.isAdmin) {
      res.status(403).json({
        error: 'صلاحية تحليل المقالات الناقصة والكلمات المفتاحية محصورة بالمشرفين.'
      });
      return;
    }

    if (!checkRateLimit(caller.uid)) {
      res.status(429).json({
        error: 'تم تجاوز الحد المؤقت للطلبات. يرجى المحاولة بعد بضع دقائق.'
      });
      return;
    }

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'مفتاح Gemini API غير مهيأ على الخادم. يرجى إضافته في إعدادات الأسرار (Settings > Secrets).'
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const focusPortal = sanitizeString(body.portal, 80);
    const existingTitles = sanitizeStringArray(body.existingTitles, 120, 90);
    const redLinks = sanitizeStringArray(body.redLinks, 40, 80);

    const systemInstruction = `أنت مستشار تحريري وخبير أرشفة وبحث رقمي لموسوعة «ويكي فيلي» (Wiki Feyli) المختصة بتاريخ وتراث ولغة وأعلام وعشائر ومدن الأكراد الفيليين.
مهمتك تحليل فجوات المحتوى الحالية واقتراح:
1. مقالات ودراسات مهمة غير مكتوبة بعد (تجنب تماماً تكرار العناوين الموجودة في قائمة المقالات الحالية).
2. مجموعات كلمات مفتاحية عربية عالية القيمة للبحث والأرشفة (SEO) موزعة على بوابات الموسوعة.
استخدم فقط أسماء البوابات التسع المعتمدة: ${VALID_PORTALS.join(' | ')}.`;

    const promptText = [
      focusPortal && focusPortal !== 'الكل'
        ? `ركز الاقتراحات بشكل أساسي على بوابة: «${focusPortal}».`
        : 'اقترح مزيجاً متوازناً يغطي البوابات الأكثر حاجة للتوسع في الموسوعة.',
      `العناوين الموجودة حالياً في الموسوعة (يُمنع تكرارها): ${existingTitles.join('، ')}`,
      redLinks.length > 0
        ? `روابط حمراء (مذكورة داخل المقالات الحالية ولكنها غير مكتوبة بعد): ${redLinks.join('، ')}`
        : '',
      'اقترح 8 مقالات/دراسات غير مكتوبة ذات أولوية عالية أو متوسطة مع محاورها وكلماتها المفتاحية، و4 مجموعات كلمات مفتاحية منظمة حسب نية البحث.'
    ]
      .filter(Boolean)
      .join('\n');

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptText,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: SUGGESTIONS_RESPONSE_SCHEMA
        }
      });

      const rawText = response.text ?? '{}';
      const parsed = JSON.parse(extractJsonObject(rawText)) as Record<string, unknown>;

      const rawMissing = Array.isArray(parsed.missingArticles) ? parsed.missingArticles : [];
      const missingArticles = rawMissing
        .map((item) => {
          const obj = item as Record<string, unknown>;
          const title = sanitizeString(obj?.title, 140);
          if (!title) return null;
          const rawP = sanitizeString(obj?.portal, 80);
          const portal = (VALID_PORTALS as readonly string[]).includes(rawP)
            ? rawP
            : 'المقالات والدراسات';
          const rawT = sanitizeString(obj?.articleType, 20);
          const articleType = (VALID_ARTICLE_TYPES as readonly string[]).includes(rawT)
            ? rawT
            : 'general';
          const priority = sanitizeString(obj?.priority, 20) === 'high' ? 'high' : 'medium';
          return {
            title,
            portal,
            articleType,
            priority,
            reason: sanitizeString(obj?.reason, 280),
            outlineHint: sanitizeString(obj?.outlineHint, 320),
            keywords: sanitizeStringArray(obj?.keywords, 8, 60)
          };
        })
        .filter(Boolean);

      const rawClusters = Array.isArray(parsed.keywordClusters) ? parsed.keywordClusters : [];
      const keywordClusters = rawClusters
        .map((item) => {
          const obj = item as Record<string, unknown>;
          const clusterName = sanitizeString(obj?.clusterName, 120);
          if (!clusterName) return null;
          const rawP = sanitizeString(obj?.portal, 80);
          const portal = (VALID_PORTALS as readonly string[]).includes(rawP)
            ? rawP
            : 'المقالات والدراسات';
          return {
            clusterName,
            portal,
            searchIntent: sanitizeString(obj?.searchIntent, 180),
            keywords: sanitizeStringArray(obj?.keywords, 12, 70)
          };
        })
        .filter(Boolean);

      res.json({ missingArticles, keywordClusters });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // External Link Preview API (hardened against internal/private network access)
  interface ExternalLinkPreviewResult {
    url: string;
    hostname: string;
    siteName: string;
    title: string;
    description: string;
    image: string;
    favicon: string;
  }

  const externalPreviewCache = new Map<
    string,
    { expiresAt: number; data: ExternalLinkPreviewResult }
  >();
  const previewRateLimits = new Map<string, { count: number; resetAt: number }>();

  function isBlockedIpAddress(ip: string): boolean {
    const normalized = ip.trim().toLowerCase();
    if (!normalized) return true;
    if (normalized.startsWith('::ffff:')) {
      return isBlockedIpAddress(normalized.slice(7));
    }
    const family = net.isIP(normalized);
    if (family === 4) {
      const octets = normalized.split('.').map((n) => Number(n));
      if (octets.length !== 4 || octets.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
        return true;
      }
      const [a, b] = octets;
      if (a === 0 || a === 10 || a === 127) return true;
      if (a === 169 && b === 254) return true;
      if (a === 172 && b >= 16 && b <= 31) return true;
      if (a === 192 && b === 168) return true;
      if (a === 100 && b >= 64 && b <= 127) return true;
      if (a === 192 && b === 0) return true;
      if (a === 198 && (b === 18 || b === 19)) return true;
      if (a >= 224) return true;
      return false;
    }
    if (family === 6) {
      if (
        normalized === '::' ||
        normalized === '::1' ||
        normalized.startsWith('fc') ||
        normalized.startsWith('fd') ||
        normalized.startsWith('fe8') ||
        normalized.startsWith('fe9') ||
        normalized.startsWith('fea') ||
        normalized.startsWith('feb') ||
        normalized.startsWith('ff')
      ) {
        return true;
      }
      return false;
    }
    return true;
  }

  async function validateExternalPreviewUrl(rawUrl: string): Promise<URL | null> {
    let parsed: URL;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return null;
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    const host = parsed.hostname.trim().toLowerCase();
    if (
      !host ||
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host === 'metadata.google.internal'
    ) {
      return null;
    }
    if (net.isIP(host)) {
      return isBlockedIpAddress(host) ? null : parsed;
    }
    try {
      const records = await dns.lookup(host, { all: true });
      if (!records.length) return null;
      for (const rec of records) {
        if (isBlockedIpAddress(rec.address)) {
          return null;
        }
      }
      return parsed;
    } catch {
      return null;
    }
  }

  function decodeHtmlEntities(raw: string): string {
    return raw
      .replace(/&amp;/gi, '&')
      .replace(/&quot;/gi, '"')
      .replace(/&#39;|&apos;/gi, "'")
      .replace(/&lt;/gi, '<')
      .replace(/&gt;/gi, '>')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&#(\d+);/g, (_m, dec) => {
        const code = Number(dec);
        return code > 31 && code < 0x10ffff ? String.fromCodePoint(code) : '';
      })
      .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
        const code = parseInt(hex, 16);
        return code > 31 && code < 0x10ffff ? String.fromCodePoint(code) : '';
      })
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractMetaTagValue(htmlHead: string, attrName: 'property' | 'name', key: string): string {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const patterns = [
      new RegExp(
        `<meta[^>]+${attrName}=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
        'i'
      ),
      new RegExp(
        `<meta[^>]+content=["']([^"']+)["'][^>]+${attrName}=["']${escaped}["']`,
        'i'
      )
    ];
    for (const re of patterns) {
      const m = htmlHead.match(re);
      if (m?.[1]) return decodeHtmlEntities(m[1]);
    }
    return '';
  }

  function resolveSafeAssetUrl(candidate: string, base: URL): string {
    const cleaned = candidate.trim();
    if (!cleaned) return '';
    try {
      const resolved = new URL(cleaned, base);
      if (resolved.protocol !== 'http:' && resolved.protocol !== 'https:') return '';
      if (resolved.username || resolved.password) return '';
      return resolved.toString();
    } catch {
      return '';
    }
  }

  app.get('/api/link-preview', async (req: Request, res: Response) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 1000) {
      res.status(400).json({ error: 'Invalid URL parameter' });
      return;
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const bucket = previewRateLimits.get(clientIp);
    if (bucket && bucket.resetAt > now) {
      if (bucket.count >= 45) {
        res.status(429).json({ error: 'Too many preview requests' });
        return;
      }
      bucket.count += 1;
    } else {
      previewRateLimits.set(clientIp, { count: 1, resetAt: now + 60_000 });
    }

    const validatedInitial = await validateExternalPreviewUrl(rawUrl);
    if (!validatedInitial) {
      res.status(400).json({ error: 'URL is not allowed for preview' });
      return;
    }

    const cacheKey = validatedInitial.toString();
    const cached = externalPreviewCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(cached.data);
      return;
    }

    const hostname = validatedInitial.hostname.replace(/^www\./, '');
    const fallbackResult: ExternalLinkPreviewResult = {
      url: cacheKey,
      hostname,
      siteName: hostname,
      title: hostname,
      description: '',
      image: '',
      favicon: `${validatedInitial.origin}/favicon.ico`
    };

    try {
      let currentUrl = validatedInitial;
      let response: globalThis.Response | null = null;

      for (let hop = 0; hop <= 3; hop += 1) {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        try {
          response = await fetch(currentUrl.toString(), {
            method: 'GET',
            redirect: 'manual',
            signal: controller.signal,
            headers: {
              'User-Agent': 'WikiFeyliLinkPreview/1.0 (+https://wikifeyli.org)',
              Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1',
              'Accept-Language': 'ar,ku,en;q=0.8'
            }
          });
        } finally {
          clearTimeout(timeout);
        }

        if (response.status >= 300 && response.status < 400) {
          const location = response.headers.get('location');
          if (!location) break;
          let nextUrlStr: string;
          try {
            nextUrlStr = new URL(location, currentUrl).toString();
          } catch {
            break;
          }
          const validatedNext = await validateExternalPreviewUrl(nextUrlStr);
          if (!validatedNext) {
            res.status(400).json({ error: 'Redirect target is not allowed' });
            return;
          }
          currentUrl = validatedNext;
          continue;
        }
        break;
      }

      if (!response || !response.ok) {
        externalPreviewCache.set(cacheKey, { expiresAt: now + 5 * 60_000, data: fallbackResult });
        res.json(fallbackResult);
        return;
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml+xml')) {
        externalPreviewCache.set(cacheKey, { expiresAt: now + 10 * 60_000, data: fallbackResult });
        res.json(fallbackResult);
        return;
      }

      // Stream up to 180 KB max and stop early after </head>
      const reader = response.body?.getReader();
      let html = '';
      if (reader) {
        const decoder = new TextDecoder('utf-8');
        let bytesRead = 0;
        const maxBytes = 180 * 1024;
        while (bytesRead < maxBytes) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          bytesRead += value.byteLength;
          html += decoder.decode(value, { stream: true });
          if (/<\/head>/i.test(html)) {
            await reader.cancel().catch(() => {});
            break;
          }
        }
      } else {
        html = (await response.text()).slice(0, 180 * 1024);
      }

      const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
      const headChunk = headMatch ? headMatch[1] : html.slice(0, 60_000);

      const rawTitleMatch = headChunk.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const titleTag = rawTitleMatch ? decodeHtmlEntities(rawTitleMatch[1]) : '';
      const ogTitle =
        extractMetaTagValue(headChunk, 'property', 'og:title') ||
        extractMetaTagValue(headChunk, 'name', 'twitter:title');
      const ogDesc =
        extractMetaTagValue(headChunk, 'property', 'og:description') ||
        extractMetaTagValue(headChunk, 'name', 'twitter:description') ||
        extractMetaTagValue(headChunk, 'name', 'description');
      const ogSiteName =
        extractMetaTagValue(headChunk, 'property', 'og:site_name') ||
        currentUrl.hostname.replace(/^www\./, '');
      const ogImageRaw =
        extractMetaTagValue(headChunk, 'property', 'og:image') ||
        extractMetaTagValue(headChunk, 'property', 'og:image:secure_url') ||
        extractMetaTagValue(headChunk, 'name', 'twitter:image');
      const iconMatch =
        headChunk.match(
          /<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i
        ) ||
        headChunk.match(
          /<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*icon[^"']*["']/i
        );

      const finalResult: ExternalLinkPreviewResult = {
        url: currentUrl.toString(),
        hostname: currentUrl.hostname.replace(/^www\./, ''),
        siteName: ogSiteName.slice(0, 80),
        title: (ogTitle || titleTag || currentUrl.hostname.replace(/^www\./, '')).slice(0, 180),
        description: truncatePreviewDesc(ogDesc, 200),
        image: resolveSafeAssetUrl(ogImageRaw, currentUrl),
        favicon:
          resolveSafeAssetUrl(iconMatch?.[1] || '', currentUrl) ||
          `${currentUrl.origin}/favicon.ico`
      };

      if (externalPreviewCache.size >= 300) {
        const firstKey = externalPreviewCache.keys().next().value;
        if (firstKey) externalPreviewCache.delete(firstKey);
      }
      externalPreviewCache.set(cacheKey, {
        expiresAt: now + 15 * 60_000,
        data: finalResult
      });

      res.setHeader('Cache-Control', 'public, max-age=300');
      res.json(finalResult);
    } catch {
      externalPreviewCache.set(cacheKey, {
        expiresAt: now + 5 * 60_000,
        data: fallbackResult
      });
      res.json(fallbackResult);
    }
  });

  const httpServer = http.createServer(app);

  // Frontend serving: Vite middleware in dev, dist/ in production
  if (!IS_PROD) {
    // Clear any previously registered dev Service Worker so stale cached index.html
    // never bypasses Vite's React Refresh preamble.
    const swCleanupScript = [
      "self.addEventListener('install', () => self.skipWaiting());",
      "self.addEventListener('activate', (event) => {",
      '  event.waitUntil(',
      '    caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))',
      '      .then(() => self.registration.unregister())',
      '      .then(() => self.clients.matchAll({ type: "window" }))',
      '      .then((clients) => clients.forEach((client) => client.navigate(client.url)))',
      '  );',
      '});'
    ].join('\n');

    app.get(['/dev-sw.js', '/sw.js'], (_req: Request, res: Response) => {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.send(swCleanupScript);
    });

    app.use((req: Request, res: Response, next) => {
      if (req.method === 'GET' && req.headers.accept?.includes('text/html')) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      }
      next();
    });

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer
        }
      },
      appType: 'custom'
    });
    app.use(vite.middlewares);

    // Inject per-route OpenGraph & Twitter link previews for every HTML route in dev
    app.get('*', async (req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/') || /\.[a-z0-9]+$/i.test(req.path)) {
        next();
        return;
      }
      try {
        const rawHtml = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf8');
        const previewMeta = await resolvePagePreviewMeta(req);
        const withMeta = injectPreviewMetaIntoHtml(rawHtml, previewMeta);
        const transformed = await vite.transformIndexHtml(req.originalUrl, withMeta);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(transformed);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const prodIndexPath = path.join(distDir, 'index.html');
    const cachedProdHtml = fs.existsSync(prodIndexPath)
      ? fs.readFileSync(prodIndexPath, 'utf8')
      : '';

    app.use(express.static(distDir, { index: false }));
    app.get('*', async (req: Request, res: Response) => {
      if (!cachedProdHtml) {
        res.sendFile(prodIndexPath);
        return;
      }
      const previewMeta = await resolvePagePreviewMeta(req);
      const htmlWithMeta = injectPreviewMetaIntoHtml(cachedProdHtml, previewMeta);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache');
      res.send(htmlWithMeta);
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Wiki Feyli server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
