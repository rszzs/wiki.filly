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

export interface SimilarArticleSuggestion {
  article: Article;
  similarity: number;
  distance: number;
  matchedTitle: string;
}

/**
 * Computes the Damerau-Levenshtein edit distance (insertions, deletions,
 * substitutions, and adjacent character transpositions) between two strings.
 */
export function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,      // deletion
        dp[i][j - 1] + 1,      // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1); // adjacent transposition
      }
      dp[i][j] = val;
    }
  }

  return dp[m][n];
}

function stripArabicPrefix(token: string): string {
  if (token.length >= 4 && token.startsWith('ال')) {
    return token.slice(2);
  }
  return token;
}

function normalizedWordSimilarity(a: string, b: string): { similarity: number; distance: number } {
  const cleanA = stripArabicPrefix(a);
  const cleanB = stripArabicPrefix(b);
  const distRaw = levenshteinDistance(a, b);
  const simRaw = 1 - distRaw / Math.max(a.length, b.length, 1);

  if (cleanA === a && cleanB === b) {
    return { similarity: simRaw, distance: distRaw };
  }

  const distStripped = levenshteinDistance(cleanA, cleanB);
  const simStripped = 1 - distStripped / Math.max(cleanA.length, cleanB.length, 1);
  if (simStripped > simRaw) {
    return { similarity: simStripped * 0.98, distance: distStripped };
  }
  return { similarity: simRaw, distance: distRaw };
}

/**
 * Computes a fuzzy similarity score in [0, 1] between a normalized query
 * and a normalized article title using Levenshtein distance across full titles,
 * sliding word n-grams, and individual token matching.
 */
export function computeTitleSimilarity(
  normalizedQuery: string,
  normalizedTitle: string
): { similarity: number; distance: number } {
  if (!normalizedQuery || !normalizedTitle) {
    return { similarity: 0, distance: Infinity };
  }

  if (normalizedQuery === normalizedTitle) {
    return { similarity: 1, distance: 0 };
  }

  // 1. Full-string Levenshtein similarity
  const fullDist = levenshteinDistance(normalizedQuery, normalizedTitle);
  const fullSim = 1 - fullDist / Math.max(normalizedQuery.length, normalizedTitle.length, 1);

  let bestSim = fullSim;
  let bestDist = fullDist;

  // 2. Prefix / substring containment boost
  if (normalizedTitle.startsWith(normalizedQuery)) {
    const ratio = normalizedQuery.length / normalizedTitle.length;
    const prefixSim = Math.min(0.96, 0.8 + ratio * 0.16);
    if (prefixSim > bestSim) {
      bestSim = prefixSim;
      bestDist = Math.min(bestDist, normalizedTitle.length - normalizedQuery.length);
    }
  } else if (normalizedTitle.includes(normalizedQuery) && normalizedQuery.length >= 3) {
    const ratio = normalizedQuery.length / normalizedTitle.length;
    const subSim = Math.min(0.92, 0.72 + ratio * 0.2);
    if (subSim > bestSim) {
      bestSim = subSim;
    }
  }

  // 3. Sliding word-window & token-level Levenshtein similarity
  const qTokens = normalizedQuery.split(' ').filter((t) => t.length >= 2);
  const tTokens = normalizedTitle.split(' ').filter((t) => t.length >= 2);

  if (qTokens.length > 0 && tTokens.length > 0) {
    // Sliding n-gram windows of the same token length as the query
    if (tTokens.length >= qTokens.length) {
      for (let start = 0; start <= tTokens.length - qTokens.length; start++) {
        const windowStr = tTokens.slice(start, start + qTokens.length).join(' ');
        const winDist = levenshteinDistance(normalizedQuery, windowStr);
        const winSim = 1 - winDist / Math.max(normalizedQuery.length, windowStr.length, 1);
        // Slightly prefer shorter titles when a window matches equally well
        const lengthFactor = 0.92 + 0.08 * (windowStr.length / Math.max(normalizedTitle.length, 1));
        const weighted = winSim * lengthFactor;
        if (weighted > bestSim) {
          bestSim = weighted;
          bestDist = winDist;
        }
      }
    }

    // Also handle queries typed without spaces (e.g. "عبدالرحيم" vs "عبد الرحيم")
    const qCompact = normalizedQuery.replace(/\s+/g, '');
    const tCompact = normalizedTitle.replace(/\s+/g, '');
    if (qCompact.length >= 4 && tCompact.includes(qCompact)) {
      const compactSim = Math.min(0.93, 0.78 + (qCompact.length / tCompact.length) * 0.15);
      if (compactSim > bestSim) {
        bestSim = compactSim;
        bestDist = 1;
      }
    }

    // Best-word matching across all query tokens
    let sumBestTokenSim = 0;
    let totalTokenDist = 0;
    let strongMatches = 0;

    for (const qt of qTokens) {
      let maxWordSim = 0;
      let minWordDist = qt.length;
      for (const tt of tTokens) {
        const { similarity, distance } = normalizedWordSimilarity(qt, tt);
        if (similarity > maxWordSim) {
          maxWordSim = similarity;
          minWordDist = distance;
        }
      }
      if (maxWordSim >= 0.6) {
        strongMatches += 1;
      }
      sumBestTokenSim += maxWordSim;
      totalTokenDist += minWordDist;
    }

    const avgTokenSim = sumBestTokenSim / qTokens.length;
    // Reward when all query tokens find close matches in the title
    const coverageBoost = strongMatches === qTokens.length ? 0.95 : 0.85;
    const tokenScore = avgTokenSim * coverageBoost;
    if (tokenScore > bestSim) {
      bestSim = tokenScore;
      bestDist = totalTokenDist;
    }
  }

  return {
    similarity: Math.max(0, Math.min(1, bestSim)),
    distance: bestDist
  };
}

/**
 * Suggests articles whose titles are closest to the user's query using
 * Levenshtein similarity across Arabic and English titles.
 */
export function suggestSimilarArticles(
  articles: Article[],
  rawQuery: string,
  lang: Language = 'ar',
  options?: {
    limit?: number;
    minSimilarity?: number;
    excludeIds?: Set<string>;
  }
): SimilarArticleSuggestion[] {
  const normalizedQuery = normalizeSmartSearchText(rawQuery);
  if (normalizedQuery.length < 2) return [];

  const limit = options?.limit ?? 5;
  const minSimilarity = options?.minSimilarity ?? 0.48;
  const excludeIds = options?.excludeIds;

  const suggestions: SimilarArticleSuggestion[] = [];

  for (const article of articles) {
    if (excludeIds?.has(article.id)) continue;

    const loc = getLocalizedArticle(article, lang);
    const arTitleNorm = normalizeSmartSearchText(article.name);
    const locTitleNorm = normalizeSmartSearchText(loc.name);

    const arMatch = computeTitleSimilarity(normalizedQuery, arTitleNorm);
    const locMatch =
      locTitleNorm && locTitleNorm !== arTitleNorm
        ? computeTitleSimilarity(normalizedQuery, locTitleNorm)
        : { similarity: 0, distance: Infinity };

    let best = arMatch;
    if (locMatch.similarity > best.similarity) {
      best = locMatch;
    }

    // Secondary check against subtitle (weighted slightly lower than main title)
    if (best.similarity < 0.72 && article.subtitle) {
      const subNorm = normalizeSmartSearchText(lang === 'en' ? loc.subtitle : article.subtitle);
      if (subNorm) {
        const subMatch = computeTitleSimilarity(normalizedQuery, subNorm);
        const weightedSub = subMatch.similarity * 0.86;
        if (weightedSub > best.similarity) {
          best = { similarity: weightedSub, distance: subMatch.distance };
        }
      }
    }

    if (best.similarity >= minSimilarity) {
      suggestions.push({
        article,
        similarity: best.similarity,
        distance: best.distance,
        matchedTitle: loc.name
      });
    }
  }

  suggestions.sort((a, b) => {
    if (Math.abs(b.similarity - a.similarity) > 0.005) {
      return b.similarity - a.similarity;
    }
    if (a.distance !== b.distance) {
      return a.distance - b.distance;
    }
    return a.matchedTitle.length - b.matchedTitle.length;
  });

  return limit > 0 ? suggestions.slice(0, limit) : suggestions;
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
