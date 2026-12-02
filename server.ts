import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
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
  const configured = process.env.APP_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto =
    typeof protoHeader === 'string' && protoHeader.trim()
      ? protoHeader.split(',')[0].trim()
      : req.protocol || 'https';
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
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
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Wiki Feyli server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
