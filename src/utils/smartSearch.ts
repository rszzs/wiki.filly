import { getEnglishSearchHaystack, getLocalizedArticle } from '../i18n/articleTranslations';
import type { Language } from '../i18n/LanguageContext';
import { Article, WikiPortal } from '../types/encyclopedia';
import { stripWikitext } from '../components/CitationText';

export interface SmartSearchMatch {
  article: Article;
  score: number;
  matchedIn: 'title' | 'subtitle' | 'meta' | 'body';
}

export interface SmartSearchResult {
  normalizedQuery: string;
  results: SmartSearchMatch[];
  exactMatchExists: boolean;
  suggestedPortal?: WikiPortal;
}

export function normalizeSmartSearchText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/[ىيی]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function inferSuggestedPortalFromQuery(query: string): WikiPortal | undefined {
  const q = normalizeSmartSearchText(query);
  if (!q) return undefined;

  if (/(شهيد|شهداء|مغيب|مغيبين|اعدام|مجزره|اباده|انفال)/.test(q)) {
    return 'بوابة الشهداء';
  }
  if (/(عشيره|قبيله|ال |الـ|فخذ|اركوازي|ملكشاهي|قره لوس|زركوش|كلهر|شوهان|سورميري|بولي|شيروان)/.test(q)) {
    return 'العشائر والأنساب';
  }
  if (/(مدينه|قضاء|ناحيه|قريه|محله|سوق|خانقين|مندلي|بدره|جصان|زرباطيه|ايلام|شورجه|بغداد|الكوت|بعقوبه|عكد|قمبر)/.test(q)) {
    return 'المدن والمعالم والأسواق';
  }
  if (/(قرار|قانون|وثيقه|مرسوم|معاهده|دستور|جنسيه|666|ارشيـف)/.test(q)) {
    return 'الوثائق والقرارات';
  }
  if (/(مفرد|قاموس|لهجه|مثل|امثال|لغه|كلمه)/.test(q)) {
    return 'القاموس والأمثال';
  }
  if (/(الحاج|الدكتور|د\.|الاستاذ|الشاعر|الفنان|السفير|الشيخ|الملا|السيد|وزير|نائب)/.test(q)) {
    return 'الشخصيات والأعلام';
  }

  return undefined;
}

export function smartSearchArticles(
  articles: Article[],
  rawQuery: string,
  lang: Language = 'ar',
  limit = 6
): SmartSearchResult {
  const normalizedQuery = normalizeSmartSearchText(rawQuery);
  const suggestedPortal = inferSuggestedPortalFromQuery(rawQuery);

  if (!normalizedQuery) {
    return {
      normalizedQuery: '',
      results: [],
      exactMatchExists: false,
      suggestedPortal
    };
  }

  const tokens = normalizedQuery.split(' ').filter((token) => token.length >= 2);
  let exactMatchExists = false;
  const scored: SmartSearchMatch[] = [];

  for (const article of articles) {
    const loc = getLocalizedArticle(article, lang);
    const arTitleNorm = normalizeSmartSearchText(article.name);
    const locTitleNorm = normalizeSmartSearchText(loc.name);

    if (arTitleNorm === normalizedQuery || locTitleNorm === normalizedQuery) {
      exactMatchExists = true;
    }

    const titleNorm = `${arTitleNorm} ${locTitleNorm}`.trim();
    const subtitleNorm = normalizeSmartSearchText(`${article.subtitle} ${loc.subtitle}`);
    const metaNorm = normalizeSmartSearchText(
      [
        article.portal,
        loc.portalLabel,
        article.field,
        loc.field,
        article.birthplace,
        article.clanAffiliation ?? '',
        article.geographicLocation ?? '',
        article.administrativeRegion ?? '',
        ...article.categories,
        ...(article.subcategories ?? [])
      ].join(' ')
    );
    const bodyNorm = normalizeSmartSearchText(
      [
        stripWikitext(article.summary),
        stripWikitext(loc.summary),
        ...article.sections.map((s) => `${s.title} ${stripWikitext(s.content)}`),
        getEnglishSearchHaystack(article)
      ].join(' ')
    );

    let score = 0;
    let matchedIn: SmartSearchMatch['matchedIn'] = 'body';

    if (arTitleNorm === normalizedQuery || locTitleNorm === normalizedQuery) {
      score += 150;
      matchedIn = 'title';
    } else if (arTitleNorm.startsWith(normalizedQuery) || locTitleNorm.startsWith(normalizedQuery)) {
      score += 110;
      matchedIn = 'title';
    } else if (titleNorm.includes(normalizedQuery)) {
      score += 80;
      matchedIn = 'title';
    }

    if (subtitleNorm.includes(normalizedQuery)) {
      score += 42;
      if (matchedIn === 'body') matchedIn = 'subtitle';
    }

    if (metaNorm.includes(normalizedQuery)) {
      score += 34;
      if (matchedIn === 'body') matchedIn = 'meta';
    }

    if (bodyNorm.includes(normalizedQuery)) {
      score += 18;
    }

    if (tokens.length > 1) {
      const combined = `${titleNorm} ${subtitleNorm} ${metaNorm} ${bodyNorm}`;
      const matchedTokens = tokens.filter((t) => combined.includes(t));
      if (matchedTokens.length === tokens.length) {
        score += 36;
        if (tokens.every((t) => titleNorm.includes(t))) {
          score += 30;
          matchedIn = 'title';
        }
      } else if (matchedTokens.length >= Math.ceil(tokens.length * 0.7)) {
        score += 14 * matchedTokens.length;
      }
    }

    if (score > 0) {
      scored.push({ article, score, matchedIn });
    }
  }

  scored.sort((a, b) => b.score - a.score);

  return {
    normalizedQuery,
    results: limit > 0 ? scored.slice(0, limit) : scored,
    exactMatchExists,
    suggestedPortal
  };
}
