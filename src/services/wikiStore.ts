import { getPortalById } from '../config/portals';
import {
  DEFAULT_ACTIVE_MEMBER,
  DEFAULT_MEMBERS,
  DEFAULT_SYSTEM_SETTINGS,
  FEYLI_DICTIONARY_ENTRIES,
  FEYLI_DICTIONARY_PROVERBS,
  INITIAL_ARTICLES,
  SEED_ARTICLES,
  SEED_PROVERBS,
  SEED_TIMELINE,
  SEED_WORDS
} from '../data/seedData';
import {
  Article,
  ArticleSection,
  DictionaryProverb,
  DictionaryWord,
  EncyclopediaState,
  MediaGalleryItem,
  PortalId,
  TimelineEvent,
  WikiArticle,
  WikiRevision
} from '../types/wiki';
import {
  getEffectiveSubcategories,
  migratePortalName
} from '../types/encyclopedia';
import {
  exportEncyclopediaJson as downloadEncyclopediaJson,
  validateAndParseImportJson
} from '../utils/storage';
import { getEnglishSearchHaystack } from '../i18n/articleTranslations';
import { getDictionaryEnglish, getProverbEnglish } from '../i18n/dictionaryEnglish';

const STORAGE_KEY = 'wikifili_complete_v1';

export function createSlug(text: string): string {
  return text
    .toString()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\-_]/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getByteSize(text: string): number {
  return new TextEncoder().encode(text || '').length;
}

export function normalizeWikiLookup(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');
}

export interface ParsedWikiLink {
  raw: string;
  target: string;
  label: string;
}

/**
 * استخراج جميع الروابط الموسوعية الداخلية بصيغة [[الهدف]] أو [[الهدف|النص المعروض]]
 */
export function parseWikiLinks(text: string): ParsedWikiLink[] {
  if (!text) return [];
  const regex = /\[\[([^[\]|]+)(?:\|([^[\]]+))?\]\]/g;
  const results: ParsedWikiLink[] = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const target = match[1].trim();
    const label = (match[2] ?? match[1]).trim();
    if (target) {
      results.push({ raw: match[0], target, label });
    }
  }
  return results;
}

export interface UnifiedDictionaryHit {
  id: string;
  primary: string;
  secondary: string;
  secondaryEn?: string;
  kindLabel: string;
  kindLabelEn?: string;
}

export interface UnifiedSearchResult {
  articles: Article[];
  dictionaryHits: UnifiedDictionaryHit[];
  words: DictionaryWord[];
  proverbs: DictionaryProverb[];
  timeline: TimelineEvent[];
  media: MediaGalleryItem[];
}

interface PersistedState {
  articles: WikiArticle[];
  timeline: TimelineEvent[];
  words: DictionaryWord[];
  proverbs: DictionaryProverb[];
}

class WikiStoreService {
  private state: PersistedState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): PersistedState {
    try {
      const raw = typeof window !== 'undefined' ? window.localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PersistedState>;
        if (Array.isArray(parsed.articles) && parsed.articles.length > 0) {
          return {
            articles: parsed.articles,
            timeline: Array.isArray(parsed.timeline) ? parsed.timeline : SEED_TIMELINE,
            words: Array.isArray(parsed.words) ? parsed.words : SEED_WORDS,
            proverbs: Array.isArray(parsed.proverbs) ? parsed.proverbs : SEED_PROVERBS
          };
        }
      }
    } catch (e) {
      console.warn('تعذر قراءة التخزين المحلي، سيتم استخدام البيانات الافتراضية.', e);
    }
    return {
      articles: SEED_ARTICLES,
      timeline: SEED_TIMELINE,
      words: SEED_WORDS,
      proverbs: SEED_PROVERBS
    };
  }

  private saveState(): void {
    try {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
      }
    } catch (e) {
      console.error('فشل حفظ البيانات محلياً:', e);
    }
  }

  // --- قراءة البيانات ---

  public getArticles(): WikiArticle[] {
    return this.state.articles;
  }

  public getArticlesByPortal(portalId: PortalId, categoryId?: string): WikiArticle[] {
    return this.state.articles.filter((art) => {
      const matchPortal = art.portalId === portalId;
      const matchCat = !categoryId || categoryId === 'all' || art.categoryId === categoryId;
      return matchPortal && matchCat;
    });
  }

  public getArticleBySlugOrTitle(slugOrTitle: string): WikiArticle | undefined {
    const clean = decodeURIComponent(slugOrTitle).trim();
    const targetSlug = createSlug(clean);
    const normalized = normalizeWikiLookup(clean);
    return this.state.articles.find(
      (a) =>
        a.slug === clean ||
        a.slug === targetSlug ||
        a.title === clean ||
        normalizeWikiLookup(a.title) === normalized
    );
  }

  public checkLinkExists(title: string): boolean {
    return Boolean(this.getArticleBySlugOrTitle(title));
  }

  public getTimeline(): TimelineEvent[] {
    return [...this.state.timeline].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  public getDictionary() {
    return {
      words: this.state.words,
      proverbs: this.state.proverbs
    };
  }

  public searchAll(query: string) {
    const q = query.trim().toLowerCase();
    if (!q) return { articles: [], words: [], proverbs: [] };

    return {
      articles: this.state.articles.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.content_md.toLowerCase().includes(q) ||
          a.tags.some((t) => t.toLowerCase().includes(q)) ||
          Object.values(a.infobox).some((v) => v.toLowerCase().includes(q))
      ),
      words: this.state.words.filter(
        (w) => w.term.toLowerCase().includes(q) || w.meaning.toLowerCase().includes(q)
      ),
      proverbs: this.state.proverbs.filter(
        (p) => p.proverb.toLowerCase().includes(q) || p.meaning.toLowerCase().includes(q)
      )
    };
  }

  // --- التحرير وسجل المراجعات والنقاش ---

  public saveArticle(params: {
    title: string;
    portalId: PortalId;
    categoryId: string;
    historicalEra?: string;
    coordinates?: string;
    tags: string[];
    infobox: Record<string, string>;
    content_md: string;
    editSummary: string;
    author?: string;
  }): WikiArticle {
    const slug = createSlug(params.title);
    const existingIndex = this.state.articles.findIndex(
      (a) => a.slug === slug || a.title === params.title.trim()
    );
    const existing = existingIndex >= 0 ? this.state.articles[existingIndex] : undefined;

    const newSize = getByteSize(params.content_md);
    const oldSize = existing ? getByteSize(existing.content_md) : 0;
    const now = new Date().toLocaleString('ar-IQ');

    const revision: WikiRevision = {
      id: `rev-${Date.now()}`,
      timestamp: now,
      author: params.author || 'محرر مساهم',
      summary: params.editSummary.trim() || 'تحديث المحتوى',
      content_md: params.content_md,
      infobox: { ...params.infobox },
      byteSize: newSize,
      byteDiff: newSize - oldSize
    };

    const updated: WikiArticle = {
      id: existing ? existing.id : `art-${Date.now()}`,
      slug,
      title: params.title.trim(),
      portalId: params.portalId,
      categoryId: params.categoryId,
      historicalEra: params.historicalEra ?? existing?.historicalEra,
      coordinates: params.coordinates ?? existing?.coordinates,
      tags: params.tags,
      infobox: { ...params.infobox },
      content_md: params.content_md,
      revisions: existing ? [revision, ...existing.revisions] : [revision],
      comments: existing ? existing.comments : [],
      updatedAt: now
    };

    if (existingIndex >= 0) {
      this.state.articles[existingIndex] = updated;
    } else {
      this.state.articles.unshift(updated);
    }

    this.saveState();
    return updated;
  }

  public revertRevision(slug: string, revisionId: string): WikiArticle | undefined {
    const article = this.getArticleBySlugOrTitle(slug);
    if (!article) return undefined;

    const target = article.revisions.find((r) => r.id === revisionId);
    if (!target || !target.content_md) return undefined;

    return this.saveArticle({
      title: article.title,
      portalId: article.portalId,
      categoryId: article.categoryId,
      tags: article.tags,
      infobox: target.infobox,
      content_md: target.content_md,
      editSummary: `استرجاع النسخة المؤرخة في ${target.timestamp}`
    });
  }

  public addTalkComment(slug: string, author: string, body: string): WikiArticle | undefined {
    const article = this.getArticleBySlugOrTitle(slug);
    if (!article || !body.trim()) return undefined;

    article.comments.push({
      id: `cmt-${Date.now()}`,
      author: author.trim() || 'زائر',
      timestamp: new Date().toLocaleString('ar-IQ'),
      body: body.trim()
    });

    this.saveState();
    return article;
  }

  // --- الاستيراد والتصدير بصيغة JSON ---

  public exportJson(): string {
    return JSON.stringify(
      {
        project: 'WikiFili - ويكي فيلي',
        exportedAt: new Date().toISOString(),
        ...this.state
      },
      null,
      2
    );
  }

  public importJson(jsonText: string): { importedArticles: number; importedWords: number } {
    const parsed = JSON.parse(jsonText);
    let importedArticles = 0;
    let importedWords = 0;

    // دعم استيراد مصفوفة مقالات مباشرة أو حزمة كاملة
    const incomingArticles = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed.articles)
        ? parsed.articles
        : [];

    for (const item of incomingArticles) {
      const title = (item.title || item.name || '').trim();
      const content = (item.content_md || item.content || item.summary || '').trim();
      if (!title || !content) continue;

      this.saveArticle({
        title,
        portalId: item.portalId || 'articles',
        categoryId: item.categoryId || 'general-history',
        historicalEra: typeof item.historicalEra === 'string' ? item.historicalEra : undefined,
        coordinates: typeof item.coordinates === 'string' ? item.coordinates : undefined,
        tags: Array.isArray(item.tags) ? item.tags : [],
        infobox: typeof item.infobox === 'object' && item.infobox ? item.infobox : {},
        content_md: content,
        editSummary: 'استيراد من ملف JSON',
        author: 'نظام الاستيراد'
      });
      importedArticles++;
    }

    if (Array.isArray(parsed.timeline)) {
      this.state.timeline = [...this.state.timeline, ...parsed.timeline];
    }

    if (Array.isArray(parsed.words)) {
      this.state.words = [...this.state.words, ...parsed.words];
      importedWords += parsed.words.length;
    }

    if (Array.isArray(parsed.proverbs)) {
      this.state.proverbs = [...this.state.proverbs, ...parsed.proverbs];
    }

    this.saveState();
    return { importedArticles, importedWords };
  }

  public resetToDefault(): void {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(STORAGE_KEY);
    }
    this.state = {
      articles: SEED_ARTICLES,
      timeline: SEED_TIMELINE,
      words: SEED_WORDS,
      proverbs: SEED_PROVERBS
    };
  }

  // --- جسر التكامل المباشر مع الموسوعة الحية وقاعدة بيانات Firebase ---

  public parseWikiLinks = parseWikiLinks;

  public searchEncyclopedia({
    articles,
    query,
    mediaItems = []
  }: {
    articles: Article[];
    query: string;
    mediaItems?: MediaGalleryItem[];
  }): UnifiedSearchResult {
    const trimmed = query.trim();
    if (!trimmed) {
      return {
        articles: [],
        dictionaryHits: [],
        words: [],
        proverbs: [],
        timeline: [],
        media: []
      };
    }

    const q = trimmed.toLowerCase();
    const normalizedQ = normalizeWikiLookup(trimmed);

    const matchedArticles = articles.filter((a) => {
      const fields = [
        a.name,
        a.subtitle,
        a.portal,
        a.field,
        a.birthplace,
        a.geographicLocation ?? '',
        a.administrativeRegion ?? '',
        a.historicalEra ?? '',
        a.historicalAdminDivision ?? '',
        a.clanAffiliation ?? '',
        a.summary,
        ...a.categories,
        ...getEffectiveSubcategories(a),
        ...(a.infoboxRows ?? []).flatMap((r) => [r.label, r.value]),
        getEnglishSearchHaystack(a)
      ];
      return fields.some(
        (field) =>
          field.toLowerCase().includes(q) || normalizeWikiLookup(field).includes(normalizedQ)
      );
    });

    const matchedWords = this.state.words.filter(
      (w) =>
        w.term.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q) ||
        (w.pronunciation ?? '').toLowerCase().includes(q) ||
        normalizeWikiLookup(`${w.term} ${w.meaning} ${w.example ?? ''}`).includes(normalizedQ)
    );

    const matchedProverbs = this.state.proverbs.filter(
      (p) =>
        p.proverb.toLowerCase().includes(q) ||
        p.meaning.toLowerCase().includes(q) ||
        normalizeWikiLookup(`${p.proverb} ${p.meaning} ${p.context ?? ''}`).includes(normalizedQ)
    );

    const wordHits: UnifiedDictionaryHit[] = FEYLI_DICTIONARY_ENTRIES.filter((entry) => {
      const enEntry = getDictionaryEnglish(entry.feyli, entry.category);
      return normalizeWikiLookup(
        `${entry.feyli} ${entry.arabic} ${entry.note} ${enEntry?.en ?? ''} ${enEntry?.translit ?? ''}`
      ).includes(normalizedQ);
    })
      .slice(0, 4)
      .map((entry) => {
        const enEntry = getDictionaryEnglish(entry.feyli, entry.category);
        return {
          id: entry.id,
          primary: entry.feyli,
          secondary: entry.arabic,
          secondaryEn: enEntry ? `${enEntry.en} (${enEntry.translit})` : entry.arabic,
          kindLabel: 'مفردة فيلية',
          kindLabelEn: 'Feyli Word'
        };
      });

    const proverbHits: UnifiedDictionaryHit[] = FEYLI_DICTIONARY_PROVERBS.filter((prov) => {
      const enProv = getProverbEnglish(prov.feyli);
      return normalizeWikiLookup(
        `${prov.feyli} ${prov.arabicTranslation} ${prov.theme} ${enProv?.en ?? ''} ${enProv?.translit ?? ''}`
      ).includes(normalizedQ);
    })
      .slice(0, 2)
      .map((prov) => {
        const enProv = getProverbEnglish(prov.feyli);
        return {
          id: prov.id,
          primary: prov.feyli,
          secondary: prov.arabicTranslation,
          secondaryEn: enProv?.en ?? prov.arabicTranslation,
          kindLabel: 'مثل فيلي',
          kindLabelEn: 'Feyli Proverb'
        };
      });

    const matchedTimeline = this.state.timeline.filter((ev) =>
      normalizeWikiLookup(
        `${ev.year} ${ev.date ?? ''} ${ev.title} ${ev.description} ${ev.relatedArticleTitle ?? ''}`
      ).includes(normalizedQ)
    );

    const matchedMedia = mediaItems.filter((item) =>
      normalizeWikiLookup(
        `${item.title} ${item.description} ${item.subcategory} ${item.sourceLabel} ${item.displayDate}`
      ).includes(normalizedQ)
    );

    return {
      articles: matchedArticles,
      dictionaryHits: [...wordHits, ...proverbHits].slice(0, 5),
      words: matchedWords,
      proverbs: matchedProverbs,
      timeline: matchedTimeline,
      media: matchedMedia
    };
  }

  public exportEncyclopediaBackup(state: EncyclopediaState): void {
    downloadEncyclopediaJson(state);
  }

  public parseImportJson(
    rawJsonText: string,
    existingArticles: Article[] = INITIAL_ARTICLES
  ): EncyclopediaState | null {
    const nativeState = validateAndParseImportJson(rawJsonText);
    if (nativeState) return nativeState;

    try {
      const parsed = JSON.parse(rawJsonText) as unknown;
      const incomingRaw = Array.isArray(parsed)
        ? parsed
        : parsed &&
            typeof parsed === 'object' &&
            Array.isArray((parsed as { articles?: unknown[] }).articles)
          ? (parsed as { articles: unknown[] }).articles
          : [];

      if (incomingRaw.length === 0) return null;

      const today = new Date().toISOString().slice(0, 10);
      const converted: Article[] = [];

      for (let i = 0; i < incomingRaw.length; i++) {
        const item = incomingRaw[i] as Record<string, unknown>;
        if (!item || typeof item !== 'object') continue;
        const title = String(item.title ?? item.name ?? '').trim();
        const md = String(item.content_md ?? item.content ?? item.summary ?? '').trim();
        if (!title || !md) continue;

        const { summary, sections } = parseMarkdownToArticleParts(md);
        const portalCandidate =
          typeof item.portalId === 'string'
            ? getPortalById(item.portalId as PortalId).portalName
            : typeof item.portal === 'string'
              ? item.portal
              : undefined;
        const resolvedPortal = migratePortalName(portalCandidate, { name: title });

        const infoboxObj =
          item.infobox && typeof item.infobox === 'object' && !Array.isArray(item.infobox)
            ? (item.infobox as Record<string, string>)
            : {};
        const infoboxRows = Object.entries(infoboxObj)
          .filter(([k, v]) => k.trim() && String(v).trim())
          .map(([label, value]) => ({ label: label.trim(), value: String(value).trim() }));

        const tags = Array.isArray(item.tags)
          ? item.tags.map((t: unknown) => String(t).trim()).filter(Boolean)
          : [];

        const id =
          typeof item.id === 'string' && item.id.trim()
            ? item.id.trim()
            : `imp-${createSlug(title) || Date.now()}-${i}`;

        converted.push({
          id,
          name: title,
          subtitle: String(item.subtitle ?? resolvedPortal).trim(),
          portal: resolvedPortal,
          articleType: resolvedPortal === 'المدن والمعالم والأسواق' ? 'place' : 'general',
          field: tags[0] || resolvedPortal,
          activeYears: '',
          birthDeath: '',
          birthplace: '',
          historicalEra: typeof item.historicalEra === 'string' ? item.historicalEra.trim() : '',
          coordinates: typeof item.coordinates === 'string' ? item.coordinates.trim() : '',
          notableWorks: '',
          infoboxRows,
          categories: tags.length > 0 ? tags : [resolvedPortal],
          subcategories:
            typeof item.categoryId === 'string' && item.categoryId.trim()
              ? [item.categoryId.trim()]
              : [],
          summary,
          sections:
            sections.length > 0
              ? sections
              : [{ id: `sec-imp-main-${i}`, title: 'عرض موسوعي', content: summary }],
          references: [],
          initials: title.slice(0, 2),
          accentTone: 'lapis',
          protectionLevel: 'semi-protected',
          designatedApprovers: [DEFAULT_ACTIVE_MEMBER],
          updatedAt: String(item.updatedAt ?? today).slice(0, 10),
          history: [],
          talkMessages: []
        });
      }

      if (converted.length === 0) return null;

      const mergedMap = new Map<string, Article>();
      for (const art of existingArticles) {
        mergedMap.set(art.id, art);
      }
      for (const art of converted) {
        mergedMap.set(art.id, art);
      }

      return {
        version: 7,
        articles: Array.from(mergedMap.values()),
        pendingRevisions: [],
        reviewLog: [],
        members: DEFAULT_MEMBERS,
        activeMemberName: DEFAULT_ACTIVE_MEMBER,
        userRole: 'moderator',
        settings: DEFAULT_SYSTEM_SETTINGS
      };
    } catch {
      return null;
    }
  }
}

function parseMarkdownToArticleParts(contentMd: string): {
  summary: string;
  sections: ArticleSection[];
} {
  const lines = contentMd.split(/\r?\n/);
  const introLines: string[] = [];
  const sections: ArticleSection[] = [];
  let currentTitle: string | null = null;
  let currentBody: string[] = [];

  const flushSection = () => {
    if (currentTitle) {
      const body = currentBody.join('\n').trim();
      if (body) {
        sections.push({
          id: `sec-imp-${sections.length + 1}`,
          title: currentTitle,
          content: body
        });
      }
    }
    currentTitle = null;
    currentBody = [];
  };

  for (const line of lines) {
    const headingMatch = line.match(/^#{2,3}\s+(.+)$/);
    if (headingMatch) {
      flushSection();
      currentTitle = headingMatch[1].trim();
    } else if (currentTitle) {
      currentBody.push(line);
    } else {
      introLines.push(line);
    }
  }
  flushSection();

  const summary = introLines.join('\n').trim() || sections[0]?.content || contentMd.slice(0, 240);
  return { summary, sections };
}

export const wikiStore = new WikiStoreService();
