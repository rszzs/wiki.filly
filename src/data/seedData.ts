import { getPortalIdByWikiName } from '../config/portals';
import {
  Article,
  DictionaryProverb,
  DictionaryWord,
  TimelineEvent,
  WikiArticle
} from '../types/wiki';
import {
  FEYLI_DICTIONARY_CATEGORIES,
  FEYLI_DICTIONARY_ENTRIES,
  FEYLI_DICTIONARY_METADATA,
  FEYLI_DICTIONARY_PROVERBS
} from './feyliDictionaryData';
import {
  FEYLI_CITIES_AND_LANDMARKS,
  FEYLI_CULTURAL_HERITAGE_ITEMS,
  FEYLI_HISTORICAL_DOCUMENTS,
  FEYLI_PERSONALITIES_DIRECTORY,
  FEYLI_TIMELINE_ERAS,
  FEYLI_TIMELINE_MILESTONES,
  FEYLI_TRIBES_DIRECTORY
} from './feyliPortalsDataset';
import { DEFAULT_HERITAGE_QUOTES } from './heritageQuotes';
import {
  DEFAULT_ACTIVE_MEMBER,
  DEFAULT_MEMBERS,
  DEFAULT_SYSTEM_SETTINGS,
  INITIAL_ARTICLES
} from './initialEncyclopedia';
import {
  DEFAULT_MEDIA_GALLERY_ITEMS,
  FEYLI_MARTYRS_RECORDS,
  FEYLI_TRIBES_HIERARCHY_TREE
} from '../services/wikiDataAdapter';
import {
  isPlacePortalArticle,
  resolvePlaceGeoProfile
} from '../utils/placeGeoClassifier';

function createSeedSlug(text: string): string {
  return text
    .toString()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^\u0600-\u06FFa-zA-Z0-9\-_]/g, '')
    .replace(/--+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function parseYearSortOrder(yearLabel: string, index: number): number {
  const match = yearLabel.match(/\d{3,4}/);
  if (match) {
    return Number(match[0]);
  }
  return 1000 + index;
}

function articleToWikiArticle(article: Article): WikiArticle {
  const portalId = getPortalIdByWikiName(article.portal);
  const infobox: Record<string, string> = {};
  for (const row of article.infoboxRows ?? []) {
    if (row.label?.trim() && row.value?.trim()) {
      infobox[row.label.trim()] = row.value.trim();
    }
  }
  if (article.birthplace?.trim() && !infobox['الموقع'] && !infobox['محل الميلاد']) {
    infobox[article.articleType === 'place' ? 'الموقع' : 'محل الميلاد'] = article.birthplace.trim();
  }
  if (article.historicalEra?.trim() && !infobox['الحقبة التاريخية']) {
    infobox['الحقبة التاريخية'] = article.historicalEra.trim();
  }
  if (article.historicalAdminDivision?.trim() && !infobox['التقسيم الإداري التاريخي']) {
    infobox['التقسيم الإداري التاريخي'] = article.historicalAdminDivision.trim();
  }

  const sectionBlocks = (article.sections ?? [])
    .filter((sec) => sec.title?.trim() || sec.content?.trim())
    .map((sec) => `## ${sec.title.trim()}\n${sec.content.trim()}`);
  const refBlock =
    article.references && article.references.length > 0
      ? `## المراجع والمصادر\n${article.references.map((r) => `* ${r.text}`).join('\n')}`
      : '';
  const content_md = [article.summary?.trim() ?? '', ...sectionBlocks, refBlock]
    .filter(Boolean)
    .join('\n\n');

  const byteSize = new TextEncoder().encode(content_md).length;

  const resolvedPlaceGeo = isPlacePortalArticle(article)
    ? resolvePlaceGeoProfile(article)
    : null;

  return {
    id: article.id,
    slug: createSeedSlug(article.name) || article.id,
    title: article.name,
    portalId,
    categoryId: article.subcategories?.[0] || article.categories?.[0] || 'general',
    historicalEra: resolvedPlaceGeo?.historicalEra ?? article.historicalEra?.trim() ?? undefined,
    coordinates: resolvedPlaceGeo?.coordinatesText ?? article.coordinates?.trim() ?? undefined,
    tags: article.categories ?? [],
    infobox,
    content_md,
    revisions:
      article.history && article.history.length > 0
        ? article.history.map((rev) => ({
            id: rev.id,
            timestamp: rev.timestamp,
            author: rev.author,
            summary: rev.summary,
            content_md,
            infobox,
            byteSize,
            byteDiff: byteSize
          }))
        : [
            {
              id: `rev-${article.id}`,
              timestamp: article.updatedAt,
              author: 'أرشيف ويكي فيلي',
              summary: `النسخة التأسيسية لمقالة ${article.name}`,
              content_md,
              infobox,
              byteSize,
              byteDiff: byteSize
            }
          ],
    comments: (article.talkMessages ?? []).map((msg) => ({
      id: msg.id,
      author: msg.author,
      timestamp: msg.createdAt,
      body: msg.text
    })),
    updatedAt: article.updatedAt
  };
}

const WORD_ENRICHMENTS: Record<string, { pronunciation: string; example: string }> = {
  'ئاو': { pronunciation: 'آو', example: 'ئاو سەردە — الماء بارد.' },
  'نان': { pronunciation: 'نان', example: 'نان گەرم — خبز حار.' },
  'دیوەخان': {
    pronunciation: 'ديوه خان',
    example: 'يجتمع وجهاء العشيرة في الديوه خان للتشاور.'
  }
};

export const SEED_ARTICLES: WikiArticle[] = INITIAL_ARTICLES.map(articleToWikiArticle);

export const SEED_TIMELINE: TimelineEvent[] = FEYLI_TIMELINE_MILESTONES.map((item, idx) => ({
  id: `tl-${idx + 1}`,
  year: item.year,
  date: item.date,
  sortOrder: parseYearSortOrder(item.year, idx),
  categoryId: item.era,
  title: item.title,
  description: item.description,
  relatedArticleId: item.articleId,
  relatedArticleTitle:
    INITIAL_ARTICLES.find((a) => a.id === item.articleId)?.name ?? undefined
}));

const HERITAGE_TERM_CATEGORIES = new Set([
  'heritage_clothing',
  'food',
  'home',
  'market_shopping'
]);

export const SEED_WORDS: DictionaryWord[] = FEYLI_DICTIONARY_ENTRIES.map((entry) => {
  const baseTerm = entry.feyli.split('(')[0].trim();
  const enrichment = WORD_ENRICHMENTS[baseTerm];
  return {
    id: entry.id,
    term: entry.feyli,
    pronunciation: enrichment?.pronunciation,
    meaning: entry.arabic,
    categoryId: HERITAGE_TERM_CATEGORIES.has(entry.category)
      ? 'heritage-terms'
      : 'vocabulary',
    example: entry.note || enrichment?.example
  };
});

export const SEED_PROVERBS: DictionaryProverb[] = FEYLI_DICTIONARY_PROVERBS.map((prov) => ({
  id: prov.id,
  proverb: prov.feyli,
  meaning: prov.arabicTranslation,
  categoryId: 'proverbs',
  context: prov.theme
}));

export {
  DEFAULT_ACTIVE_MEMBER,
  DEFAULT_HERITAGE_QUOTES,
  DEFAULT_MEDIA_GALLERY_ITEMS,
  DEFAULT_MEMBERS,
  DEFAULT_SYSTEM_SETTINGS,
  FEYLI_CITIES_AND_LANDMARKS,
  FEYLI_CULTURAL_HERITAGE_ITEMS,
  FEYLI_DICTIONARY_CATEGORIES,
  FEYLI_DICTIONARY_ENTRIES,
  FEYLI_DICTIONARY_METADATA,
  FEYLI_DICTIONARY_PROVERBS,
  FEYLI_HISTORICAL_DOCUMENTS,
  FEYLI_MARTYRS_RECORDS,
  FEYLI_PERSONALITIES_DIRECTORY,
  FEYLI_TIMELINE_ERAS,
  FEYLI_TIMELINE_MILESTONES,
  FEYLI_TRIBES_DIRECTORY,
  FEYLI_TRIBES_HIERARCHY_TREE,
  INITIAL_ARTICLES
};
