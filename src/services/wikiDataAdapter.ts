import articlesJson from '../data/articles.json';
import personalitiesJson from '../data/personalities.json';
import citiesJson from '../data/cities.json';
import tribesJson from '../data/tribes.json';
import documentsJson from '../data/documents.json';
import timelineJson from '../data/timeline.json';
import dictionaryJson from '../data/dictionary.json';
import geographyJson from '../data/geography.json';
import siteConfigJson from '../data/siteConfig.json';

import {
  migratePortalName,
  migrateSubcategoriesForPortal,
  type AccentTone,
  type Article,
  type ArticleSnapshot,
  type MediaGalleryItem,
  type WikiPortal
} from '../types/encyclopedia';
import { suggestPlaceGeoDefaults } from '../utils/placeGeoClassifier';
import type {
  FeyliCityLandmark,
  FeyliCoreArticleHighlight,
  FeyliCulturalHeritageItem,
  FeyliDiasporaData,
  FeyliDictionaryCategory,
  FeyliDictionaryCategoryId,
  FeyliDictionaryEntry,
  FeyliDictionaryMetadata,
  FeyliHistoricalDocument,
  FeyliPersonalityCard,
  FeyliProverb,
  FeyliSiteConfigMeta,
  FeyliTimelineEra,
  FeyliTimelineMilestone,
  FeyliTribeDirectoryItem,
  IranGeographyRegion,
  IraqGeographyRegion,
  MartyrRecord,
  RawArticlesJson,
  RawCitiesJson,
  RawDictionaryJson,
  RawDocumentsJson,
  RawGeographyJson,
  RawPersonalitiesJson,
  RawSiteConfigJson,
  RawTimelineJson,
  RawTribesJson,
  TimelineEraId,
  TribalHierarchyLevel,
  TribeCountryNode,
  TribeGovernorateNode,
  TribeLeafItem,
  WikiContentKind,
  WikiDataBundle,
  WikiDatasetStats,
  WikiUnifiedItem
} from '../types/wiki';

// ============================================================================
// Known Cross-Link Mappings (raw JSON ID -> Encyclopedia Article ID)
// ============================================================================

const CORE_ARTICLE_ID_MAP: Record<string, string> = {
  overview: 'feyli-kurds-overview',
  'origin-and-history': 'feyli-origin-and-history',
  'tribes-structure-and-dynamics': 'feyli-tribes-structure',
  'economy-and-trade': 'feyli-economy-and-trade',
  'commercial-movement-baghdad': 'commercial-movement-baghdad',
  'heritage-and-arts': 'feyli-heritage-and-arts',
  'language-overview': 'feyli-language-dictionary',
  'political-history-and-genocide': 'feyli-historical-displacement',
  'feyli-martyrs-memorial': 'feyli-martyrs-memorial'
};

const PERSONALITY_ARTICLE_ID_MAP: Record<string, string> = {
  'layla-qasim': 'leyla-qasim',
  'sheikh-hamid-shafi': 'hamid-shafi-qaralusi',
  'aziz-al-haj': 'aziz-al-hajj',
  'gholam-reza-khan': 'ghulam-reza-khan-feyli'
};

const CITY_ARTICLE_ID_MAP: Record<string, string> = {
  mandali: 'mandali-historic-city',
  khanaqin: 'khanaqin-mandali-places',
  'badra-jassan-zurbatiya': 'khanaqin-mandali-places',
  'shorja-market-baghdad': 'shorja-baghdad-feyli-market'
};

const TRIBE_ARTICLE_ID_MAP: Record<string, string> = {
  malikshahi: 'malakshahi-tribe',
  qaralus: 'qaralusi-tribe',
  arkawazi: 'arkawazi-tribe',
  shohan: 'shohan-kordali-khezel-tribes',
  kordali: 'shohan-kordali-khezel-tribes',
  khazal: 'shohan-kordali-khezel-tribes',
  kalhor: 'kalhor-tribe',
  zargush: 'zarkush-tribe',
  suramiri: 'suramiri-tribe',
  boli: 'boli-tribe',
  qaytul: 'qaytul-tribe',
  'mishkhas-warmazyar-rizawand': 'mishkhas-warmazyar-rizawand-tribes',
  'malkhatawi-sayfi': 'malkhatawi-sayfi-tribes',
  'regional-urban-groups': 'feyli-regional-urban-groups'
};

const IRAQ_GEOGRAPHY_ARTICLE_ID_MAP: Record<string, string> = {
  بغداد: 'shorja-baghdad-feyli-market',
  ديالى: 'mandali-historic-city',
  واسط: 'khanaqin-mandali-places',
  ميسان: 'feyli-geography-distribution',
  'البصرة والفرات الأوسط': 'feyli-geography-distribution',
  'إقليم كردستان وكركوك وصلاح الدين': 'feyli-geography-distribution'
};

const IRAN_GEOGRAPHY_ARTICLE_ID_MAP: Record<string, string> = {
  'إيلام (بشتكوه تاريخياً)': 'pushtkuh-ilam-region',
  كرمانشاه: 'kalhor-tribe',
  'لرستان (بيشكوه تاريخياً)': 'feyli-origin-and-history',
  'امتدادات تاريخية أخرى': 'feyli-geography-distribution'
};

const HERITAGE_ARTICLE_ID_MAP: Record<string, string> = {
  horeh: 'hora-feyli-music-arts',
  chobi: 'feyli-heritage-and-arts',
  gulwani: 'feyli-heritage-and-arts',
  traditional_attire: 'feyli-heritage-and-arts',
  feyli_cuisine: 'feyli-heritage-and-arts'
};

const DOCUMENT_ARTICLE_ID_MAP: Record<string, string> = {
  'constantinople-protocol-1913': 'feyli-tribes-structure',
  'rcc-decree-666': 'feyli-historical-documents-archive',
  'iht-verdict-2010': 'feyli-historical-documents-archive',
  'parliament-resolution-2011': 'feyli-historical-documents-archive',
  'national-conference-2011': 'feyli-historical-documents-archive'
};

const PORTAL_SLUG_TO_ARABIC: Record<string, WikiPortal> = {
  // Official 9 portal slugs
  articles: 'المقالات والدراسات',
  personalities: 'الشخصيات والأعلام',
  cities: 'المدن والمعالم والأسواق',
  tribes: 'العشائر والأنساب',
  documents: 'الوثائق والقرارات',
  martyrs: 'بوابة الشهداء',
  media: 'بوابة الفيديو والصور',
  timeline: 'الخط الزمني',
  dictionary: 'القاموس والأمثال',
  // Legacy slug fallbacks
  history: 'المقالات والدراسات',
  'history-memory': 'المقالات والدراسات',
  'tribes-geography': 'العشائر والأنساب',
  geography: 'المدن والمعالم والأسواق',
  'cities-markets': 'المدن والمعالم والأسواق',
  'culture-heritage': 'المقالات والدراسات',
  'heritage-arts': 'المقالات والدراسات',
  language: 'القاموس والأمثال',
  economy: 'المقالات والدراسات',
  politics: 'المقالات والدراسات'
};

export const TIMELINE_ERAS: FeyliTimelineEra[] = [
  {
    id: 'ancient-medieval',
    label: 'الحقبة القديمة والوسيطة (762م – 1899م)',
    subcategoryLabel: 'الحقبة القديمة والوسيطة'
  },
  {
    id: 'twentieth-century',
    label: 'القرن العشرون (1900م – 1999م)',
    subcategoryLabel: 'القرن العشرون'
  },
  {
    id: 'modern-era',
    label: 'العصر الحديث (2000م – الحاضر)',
    subcategoryLabel: 'العصر الحديث'
  }
];

export const FEYLI_MARTYRS_RECORDS: MartyrRecord[] = [
  {
    id: 'martyr-leyla-qasim',
    name: 'ليلى قاسم',
    subcategory: 'رموز الشهادة',
    yearOrEra: '1952 – 1974',
    location: 'خانقين / بغداد',
    summary:
      'طالبة علم الاجتماع في جامعة بغداد والناشطة المدنية والسياسية التي أُعدمت في أيار/مايو 1974 وأصبحت رمزاً خالداً للمرأة الكردية والنضال المدني.',
    articleId: 'leyla-qasim'
  },
  {
    id: 'martyr-abu-ghraib-1980',
    name: 'شهداء انتفاضة المعتقلين الفيليين في سجن أبو غريب',
    subcategory: 'شهداء التهجير والتغييب',
    yearOrEra: '1980',
    location: 'سجن أبو غريب، بغداد',
    summary:
      'توثيق احتجاجات وتضحيات مئات المعتقلين من الشباب والطلبة الكرد الفيليين المحتجزين في الأقسام المغلقة عقب حملات الاعتقال المرافقة لقرار 666.',
    articleId: 'feyli-martyrs-memorial'
  },
  {
    id: 'martyr-deportation-disappeared',
    name: 'المغيّبون قسراً في حملات التهجير (15 – 22 ألف شاب)',
    subcategory: 'شهداء التهجير والتغييب',
    yearOrEra: '1980 – 1988',
    location: 'بغداد، ديالى، واسط، ومعتقلات الجنوب',
    summary:
      'آلاف الشباب الفيليين الذين فُصلوا عن عائلاتهم عند دوائر الجنسية ومراكز الترحيل ولم يُكشف عن مصيرهم ضمن جريمة الإبادة الجماعية.',
    articleId: 'feyli-martyrs-april-1980-deportation'
  },
  {
    id: 'martyr-national-movement',
    name: 'شهداء الطلبة والشباب والحركة الوطنية الفيليون',
    subcategory: 'شهداء الحركة الوطنية',
    yearOrEra: '1948 – 1991',
    location: 'بغداد، خانقين، مندلي، وإقليم كردستان',
    summary:
      'سجل المناضلين والطلبة والصحفيين والمهنيين من أبناء المكون الفيلي الذين سقطوا دفاعاً عن الحريات الدستورية وحقوق الشعب العراقي والكردي.',
    articleId: 'feyli-student-youth-martyrs-baghdad'
  },
  {
    id: 'martyr-mass-graves',
    name: 'شهداء المقابر الجماعية (نقرة السلمان وبادوش ومواقع الجنوب)',
    subcategory: 'ذاكرة المقابر الجماعية',
    yearOrEra: '1980 – 2003 (والاكتشافات بعد 2003)',
    location: 'صحراء المثنى، نقرة السلمان، وسجن بادوش',
    summary:
      'توثيق ملفات المقابر الجماعية والرفات المكتشفة بعد عام 2003 وجهود الفحص الجنائي والمطالبة بالعدالة الانتقالية لذوي الضحايا.',
    articleId: 'feyli-martyrs-memorial'
  }
];

export const DEFAULT_MEDIA_GALLERY_ITEMS: MediaGalleryItem[] = [
  {
    id: 'media-shorja-plate',
    title: 'لوحة توثيقية — سوق الشورجة والتجارة الفيلية في بغداد',
    description:
      'صورة أرشيفية توثّق الأقواس التراثية لأسواق الرصافة المركزية وسوق الشورجة والدور الريادي للتجار الكرد الفيليين في غرفة تجارة بغداد.',
    mediaType: 'image',
    url: '/assets/images/baghdad_shorja_bazaar_1795647836203.jpg',
    thumbnailUrl: '/assets/images/baghdad_shorja_bazaar_1795647836203.jpg',
    subcategory: 'معرض المدن والمعالم',
    articleId: 'visual-archive-shorja-baghdad-heritage',
    sourceLabel: 'أرشيف ويكي فيلي البصري',
    displayDate: '1948 – 1979',
    createdBy: 'هيئة التحرير التوثيقية'
  },
  {
    id: 'media-cities-geography-plate',
    title: 'معلم تاريخي — جسر نهر الوند وبساتين خانقين',
    description:
      'مشهد معماري لجسر نهر الوند الحجري وواحات النخيل في حوض خانقين ومندلي على امتداد الشريط الحدودي الشرقي.',
    mediaType: 'image',
    url: '/assets/images/khanaqin_alwand_bridge_1795647834570.jpg',
    thumbnailUrl: '/assets/images/khanaqin_alwand_bridge_1795647834570.jpg',
    subcategory: 'معرض المدن والمعالم',
    articleId: 'visual-archive-zagros-feyli-cities',
    sourceLabel: 'أطلس ويكي فيلي التاريخي',
    displayDate: '1913 – 2026',
    createdBy: 'هيئة التحرير التوثيقية'
  },
  {
    id: 'media-ilam-wali-plate',
    title: 'عمارة بشتكوه — قلعة والي إيلام وسلسلة جبال زاغروس',
    description:
      'توثيق بصري لقلعة والي إيلام (1908م) المشيّدة في عهد ولاة لرستان وبشتكوه عند أقدام سلسلة جبال كبيركوه وزاغروس.',
    mediaType: 'image',
    url: '/assets/images/ilam_wali_fortress_1795647836912.jpg',
    thumbnailUrl: '/assets/images/ilam_wali_fortress_1795647836912.jpg',
    subcategory: 'معرض المدن والمعالم',
    articleId: 'ilam-historical-heartland',
    sourceLabel: 'أرشيف المعالم المعمارية — ويكي فيلي',
    displayDate: '1908 – 2026',
    createdBy: 'هيئة التحرير التوثيقية'
  },
  {
    id: 'media-martyrs-memorial-plate',
    title: 'لوحة الذاكرة — بوابة الشهداء ويوم الشهيد الفيلي (2 نيسان)',
    description:
      'لوحة تذكارية مخصصة لتخليد رموز الشهادة مثل ليلى قاسم وشهداء التهجير والتغييب القسري والمقابر الجماعية.',
    mediaType: 'image',
    url: '/assets/images/feyli_memorial_courtyard_1795647838673.jpg',
    thumbnailUrl: '/assets/images/feyli_memorial_courtyard_1795647838673.jpg',
    subcategory: 'صور تاريخية ووثائقية',
    articleId: 'feyli-martyrs-april-1980-deportation',
    sourceLabel: 'سجل الخلود — بوابة الشهداء',
    displayDate: '1974 – 1988',
    createdBy: 'هيئة التحرير التوثيقية'
  },
  {
    id: 'media-horeh-folklore-plate',
    title: 'مقتنيات متحفية — الأزياء التراثية الفيلية والمنسوجات وآلة الدف',
    description:
      'عرض متحفي لملامح التراث الفني والحرفي الفيلي، من التطريز اليدوي ووشاح الگولوني إلى الكليم الزاغروسي وآلة الدف التراثية.',
    mediaType: 'image',
    url: '/assets/images/feyli_heritage_crafts_1795647837850.jpg',
    thumbnailUrl: '/assets/images/feyli_heritage_crafts_1795647837850.jpg',
    subcategory: 'التراث والفنون الشعبية',
    articleId: 'feyli-cuisine-and-attire',
    sourceLabel: 'أرشيف الفنون الشعبية — ويكي فيلي',
    displayDate: 'تراث متوارث',
    createdBy: 'هيئة التحرير التوثيقية'
  }
];

// ============================================================================
// Normalization Helpers
// ============================================================================

function classifyTimelineMilestone(yearText: string, title: string): {
  era: TimelineEraId;
  articleId: string;
} {
  const normalizedYear = yearText.trim();
  const startYearMatch = normalizedYear.match(/\d{3,4}/);
  const startYear = startYearMatch ? Number.parseInt(startYearMatch[0], 10) : Number.NaN;

  if (!Number.isNaN(startYear) && startYear < 1900) {
    return {
      era: 'ancient-medieval',
      articleId: startYear <= 800 ? 'commercial-movement-baghdad' : 'feyli-origin-and-history'
    };
  }
  if (normalizedYear === '1913-1914') {
    return { era: 'twentieth-century', articleId: 'feyli-tribes-structure' };
  }
  if (normalizedYear === '1927') {
    return { era: 'twentieth-century', articleId: 'khanaqin-mandali-places' };
  }
  if (normalizedYear === '1928-1936') {
    return { era: 'twentieth-century', articleId: 'pushtkuh-ilam-region' };
  }
  if (normalizedYear === '1948') {
    return { era: 'twentieth-century', articleId: 'shorja-baghdad-feyli-market' };
  }
  if (normalizedYear === '1977-1987') {
    return { era: 'twentieth-century', articleId: 'arabization-seven-tribes' };
  }
  if (normalizedYear === '1980' || title.includes('666')) {
    return { era: 'twentieth-century', articleId: 'feyli-historical-documents-archive' };
  }
  if (!Number.isNaN(startYear) && startYear >= 1900 && startYear < 2000) {
    return { era: 'twentieth-century', articleId: 'feyli-historical-displacement' };
  }
  if (!Number.isNaN(startYear) && startYear >= 2000) {
    return {
      era: 'modern-era',
      articleId: startYear >= 2010 ? 'feyli-historical-documents-archive' : 'feyli-historical-displacement'
    };
  }
  return { era: 'twentieth-century', articleId: 'feyli-historical-displacement' };
}

function buildInitials(name: string): string {
  const cleaned = name
    .replace(/^(الدكتور|د\.|الشيخ|الأستاذ|سوق|الوثائق)\s+/u, '')
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`;
  }
  return cleaned.slice(0, 2) || 'وف';
}

function resolvePortalFromSlug(slug?: string): WikiPortal {
  if (!slug) return 'المقالات والدراسات';
  return PORTAL_SLUG_TO_ARABIC[slug] || 'المقالات والدراسات';
}

function normalizeArabicText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '')
    .trim();
}

const TRIBE_NAME_TO_ARTICLE_ID: Array<{ pattern: RegExp; articleId: string }> = [
  { pattern: /ملكشاهي|ملك\s*شاهي/, articleId: 'malakshahi-tribe' },
  { pattern: /قره\s*لوس|قره\s*أولوس/, articleId: 'qaralusi-tribe' },
  { pattern: /أركوازي|اركوازي|دوسان/, articleId: 'arkawazi-tribe' },
  { pattern: /شوهان/, articleId: 'shohan-kordali-khezel-tribes' },
  { pattern: /كردل|كورد\s*علي|الكرد\s*\(الديوانية\)/, articleId: 'shohan-kordali-khezel-tribes' },
  { pattern: /خزل/, articleId: 'shohan-kordali-khezel-tribes' },
  { pattern: /كلهور|كلهر/, articleId: 'kalhor-tribe' },
  { pattern: /زركوش/, articleId: 'zarkush-tribe' },
  { pattern: /سوره\s*مري|سويره\s*ميري|سورميري/, articleId: 'suramiri-tribe' },
  { pattern: /بولي|باولي/, articleId: 'boli-tribe' },
  { pattern: /قيتول|قيطول|ديركوند/, articleId: 'qaytul-tribe' },
  { pattern: /ميشخاس|ورمزيار|ريزه\s*وند/, articleId: 'mishkhas-warmazyar-rizawand-tribes' },
  { pattern: /ملخطاوي|صيفي/, articleId: 'malkhatawi-sayfi-tribes' },
  { pattern: /مندلاويون|بدراويون|جصانيون|زرباطيون/, articleId: 'feyli-regional-urban-groups' }
];

function findMatchingTribeLeaf(
  tribeName: string,
  allTribes: FeyliTribeDirectoryItem[],
  fallbackArticleId?: string
): TribeLeafItem {
  const norm = normalizeArabicText(tribeName);
  const directTribe = allTribes.find((t) => {
    const tNorm = normalizeArabicText(t.name);
    return tNorm === norm || tNorm.includes(norm) || norm.includes(tNorm.split(' ')[0] || '');
  });
  if (directTribe) {
    return {
      name: tribeName,
      articleId: directTribe.articleId,
      tribeRecord: directTribe
    };
  }
  const matchedPattern = TRIBE_NAME_TO_ARTICLE_ID.find((entry) => entry.pattern.test(tribeName));
  return {
    name: tribeName,
    articleId: matchedPattern?.articleId ?? fallbackArticleId
  };
}

// ============================================================================
// Core JSON Adaptation Functions
// ============================================================================

export function adaptSiteConfig(raw: RawSiteConfigJson): FeyliSiteConfigMeta {
  const meta = raw.metadata;
  return {
    siteName: meta.site_name,
    siteNameEn: meta.site_name_en,
    language: meta.language,
    version: meta.version,
    description: meta.description
  };
}

export function adaptCoreArticles(raw: RawArticlesJson): FeyliCoreArticleHighlight[] {
  return (raw.articles || []).map((item) => {
    const sectionText =
      item.content ||
      (item.sections || [])
        .map((s) => `=== ${s.heading} ===\n${s.text}`)
        .join('\n\n');
    return {
      id: item.id,
      portalId: item.portal_id,
      title: item.title,
      summary: item.summary,
      content: sectionText,
      tags: item.tags ?? [],
      articleId: CORE_ARTICLE_ID_MAP[item.id] ?? item.id
    };
  });
}

export function adaptPersonalities(raw: RawPersonalitiesJson): FeyliPersonalityCard[] {
  return (raw.personalities || []).map((item) => ({
    id: item.id,
    name: item.name,
    category: item.category,
    shortBio: item.short_bio,
    positions: item.positions ?? [],
    highlights: item.highlights ?? [],
    tags: item.tags ?? [],
    articleId: PERSONALITY_ARTICLE_ID_MAP[item.id] ?? item.id
  }));
}

export function adaptCities(raw: RawCitiesJson): FeyliCityLandmark[] {
  return (raw.cities_and_landmarks || []).map((item) => ({
    id: item.id,
    name: item.name,
    governorate: item.governorate,
    location: item.location,
    historicalSignificance: item.historical_significance,
    notableTribes: item.notable_tribes ?? [],
    demographicImpact: item.demographic_impact ?? '',
    landmarks: item.landmarks ?? [],
    articleId: CITY_ARTICLE_ID_MAP[item.id] ?? item.id
  }));
}

export function adaptTribes(raw: RawTribesJson): {
  hierarchy: TribalHierarchyLevel[];
  tribes: FeyliTribeDirectoryItem[];
} {
  const hierarchy: TribalHierarchyLevel[] = (raw.tribal_hierarchy || []).map((lvl) => ({
    level: lvl.level,
    term: lvl.term,
    meaning: lvl.meaning
  }));

  const tribes: FeyliTribeDirectoryItem[] = (raw.tribes_and_communities || []).map((item) => ({
    id: item.id,
    name: item.name,
    type: item.type,
    subClans: item.sub_clans ?? [],
    iraqRegions: item.iraq_regions ?? [],
    iranRegions: item.iran_regions ?? [],
    notes: item.notes ?? '',
    articleId: TRIBE_ARTICLE_ID_MAP[item.id] ?? item.id
  }));

  return { hierarchy, tribes };
}

export function adaptDocumentsAndHeritage(raw: RawDocumentsJson): {
  culturalHeritage: FeyliCulturalHeritageItem[];
  historicalDocuments: FeyliHistoricalDocument[];
} {
  const culturalHeritage: FeyliCulturalHeritageItem[] = (
    raw.artistic_and_cultural_heritage || []
  ).map((item) => ({
    id: item.id,
    title: item.title,
    type: item.type,
    description: item.description,
    articleId: HERITAGE_ARTICLE_ID_MAP[item.id] ?? 'feyli-heritage-and-arts'
  }));

  const historicalDocuments: FeyliHistoricalDocument[] = (
    raw.historical_documents_and_decisions || []
  ).map((doc) => ({
    id: doc.id,
    year: doc.year,
    ...(doc.date ? { date: doc.date } : {}),
    title: doc.title,
    issuer: doc.issuer,
    summary: doc.summary,
    ...(doc.publication_details ? { publicationDetails: doc.publication_details } : {}),
    ...(doc.legal_basis_claimed ? { legalBasisClaimed: doc.legal_basis_claimed } : {}),
    ...(doc.key_provisions ? { keyProvisions: doc.key_provisions } : {}),
    ...(doc.related_measures ? { relatedMeasures: doc.related_measures } : {}),
    ...(doc.verdict_details ? { verdictDetails: doc.verdict_details } : {}),
    articleId: DOCUMENT_ARTICLE_ID_MAP[doc.id] ?? 'feyli-historical-documents-archive'
  }));

  return { culturalHeritage, historicalDocuments };
}

export function adaptTimeline(raw: RawTimelineJson): FeyliTimelineMilestone[] {
  return (raw.timeline || []).map((item) => {
    const classified = classifyTimelineMilestone(item.year, item.title);
    return {
      year: item.year,
      ...(item.date ? { date: item.date } : {}),
      title: item.title,
      description: item.description,
      era: classified.era,
      articleId: classified.articleId
    };
  });
}

export function adaptGeography(raw: RawGeographyJson): {
  iraq: IraqGeographyRegion[];
  iran: IranGeographyRegion[];
  diaspora: FeyliDiasporaData;
} {
  const iraq: IraqGeographyRegion[] = (raw.geography?.iraq || []).map((item) => ({
    governorate: item.governorate,
    areas: item.areas ?? [],
    notableTribesAndGroups: item.notable_tribes_and_groups ?? [],
    character: item.character,
    articleId: IRAQ_GEOGRAPHY_ARTICLE_ID_MAP[item.governorate] ?? 'feyli-geography-distribution'
  }));

  const iran: IranGeographyRegion[] = (raw.geography?.iran || []).map((item) => ({
    province: item.province,
    areas: item.areas ?? [],
    notes: item.notes,
    articleId: IRAN_GEOGRAPHY_ARTICLE_ID_MAP[item.province] ?? 'feyli-geography-distribution'
  }));

  const diaspora: FeyliDiasporaData = {
    summary: raw.geography?.diaspora?.summary ?? '',
    documentedLocations: raw.geography?.diaspora?.documented_locations ?? []
  };

  return { iraq, iran, diaspora };
}

export function adaptDictionary(raw: RawDictionaryJson): {
  metadata: FeyliDictionaryMetadata;
  categories: FeyliDictionaryCategory[];
  entries: FeyliDictionaryEntry[];
  proverbs: FeyliProverb[];
} {
  const categories: FeyliDictionaryCategory[] = (raw.categories || []).map((c) => ({
    id: c.id as FeyliDictionaryCategoryId,
    title: c.title
  }));

  const entries: FeyliDictionaryEntry[] = (raw.dictionary || []).map((w, idx) => ({
    id: `word-${idx + 1}`,
    feyli: w.feyli,
    arabic: w.arabic,
    category: w.category as FeyliDictionaryCategoryId,
    note: w.note ?? ''
  }));

  const proverbs: FeyliProverb[] = (raw.proverbs || []).map((p, idx) => ({
    id: `proverb-${idx + 1}`,
    feyli: p.feyli,
    arabicTranslation: p.arabic_translation,
    theme: p.theme
  }));

  const metadata: FeyliDictionaryMetadata = {
    module: raw.metadata?.module || 'القاموس والأمثال',
    version: raw.metadata?.version || '5.0',
    dialect: raw.metadata?.dialect || 'اللهجة الكردية الجنوبية (الفيلية / الإيلامية)',
    totalWords: entries.length,
    totalProverbs: proverbs.length
  };

  return { metadata, categories, entries, proverbs };
}

export function buildTribesHierarchyTree(
  tribes: FeyliTribeDirectoryItem[],
  iraqRegions: IraqGeographyRegion[],
  iranRegions: IranGeographyRegion[],
  diaspora: FeyliDiasporaData
): TribeCountryNode[] {
  const iraqGovernorates: TribeGovernorateNode[] = iraqRegions.map((region, idx) => ({
    id: `iraq-gov-${idx + 1}`,
    name: region.governorate,
    areas: region.areas,
    character: region.character,
    articleId: region.articleId,
    tribes: region.notableTribesAndGroups.map((name) =>
      findMatchingTribeLeaf(name, tribes, region.articleId)
    )
  }));

  const iranGovernorates: TribeGovernorateNode[] = iranRegions.map((region, idx) => {
    const shortProvince = region.province.split('(')[0]?.trim() || region.province;
    const matchedTribes = tribes.filter((tribe) =>
      tribe.iranRegions.some((r) => {
        const normR = normalizeArabicText(r);
        const normP = normalizeArabicText(shortProvince);
        return normR.includes(normP) || (normP.includes('لرستان') && normR.includes('بيشكوه'));
      })
    );
    const leaves: TribeLeafItem[] =
      matchedTribes.length > 0
        ? matchedTribes.map((t) => ({ name: t.name, articleId: t.articleId, tribeRecord: t }))
        : [findMatchingTribeLeaf('الملكشاهية', tribes, region.articleId)];

    return {
      id: `iran-gov-${idx + 1}`,
      name: region.province,
      areas: region.areas,
      character: region.notes,
      articleId: region.articleId,
      tribes: leaves
    };
  });

  const diasporaGovernorates: TribeGovernorateNode[] = diaspora.documentedLocations.map(
    (loc, idx) => {
      const name = loc.split('(')[0]?.trim() || loc;
      const sampleNames =
        idx === 0
          ? ['الملكشاهية', 'الأركوازي', 'القره لوس', 'الكلهور']
          : ['التجمعات المناطقية والحضرية (المندلاويون، البدراويون، الجصانيون، الزرباطيون)', 'الملكشاهية', 'سوره مري'];
      return {
        id: `diaspora-gov-${idx + 1}`,
        name: loc,
        areas: [name],
        character: diaspora.summary,
        articleId: 'feyli-geography-distribution',
        tribes: sampleNames.map((tName) =>
          findMatchingTribeLeaf(tName, tribes, 'feyli-geography-distribution')
        )
      };
    }
  );

  return [
    {
      id: 'iraq',
      name: 'العراق',
      summary: 'التوزع العشائري عبر 6 نطاقات ومحافظات عراقية رئيسية من بغداد وديالى وواسط وميسان حتى الجنوب وإقليم كردستان.',
      governorates: iraqGovernorates
    },
    {
      id: 'iran',
      name: 'إيران',
      summary: 'الموطن التاريخي في إيلام (بشتكوه) وكرمانشاه ولرستان (بيشكوه) والامتدادات التاريخية في فارس وخراسان.',
      governorates: iranGovernorates
    },
    {
      id: 'diaspora',
      name: 'الشتات والمهجر',
      summary: diaspora.summary,
      governorates: diasporaGovernorates
    }
  ];
}

// ============================================================================
// Master Bundle Builder & Singleton Instance
// ============================================================================

export function buildWikiDataBundle(): WikiDataBundle {
  const siteConfig = adaptSiteConfig(siteConfigJson as RawSiteConfigJson);
  const coreArticles = adaptCoreArticles(articlesJson as RawArticlesJson);
  const personalities = adaptPersonalities(personalitiesJson as RawPersonalitiesJson);
  const cities = adaptCities(citiesJson as RawCitiesJson);
  const { hierarchy: tribalHierarchy, tribes } = adaptTribes(tribesJson as RawTribesJson);
  const { culturalHeritage, historicalDocuments } = adaptDocumentsAndHeritage(
    documentsJson as RawDocumentsJson
  );
  const timeline = adaptTimeline(timelineJson as RawTimelineJson);
  const { iraq: geographyIraq, iran: geographyIran, diaspora: geographyDiaspora } = adaptGeography(
    geographyJson as RawGeographyJson
  );
  const {
    metadata: dictionaryMetadata,
    categories: dictionaryCategories,
    entries: dictionaryEntries,
    proverbs: dictionaryProverbs
  } = adaptDictionary(dictionaryJson as RawDictionaryJson);

  const stats: WikiDatasetStats = {
    version: siteConfig.version,
    coreArticles: coreArticles.length,
    personalities: personalities.length,
    cities: cities.length,
    tribes: tribes.length,
    tribalLevels: tribalHierarchy.length,
    culturalHeritage: culturalHeritage.length,
    historicalDocuments: historicalDocuments.length,
    timelineMilestones: timeline.length,
    dictionaryCategories: dictionaryCategories.length,
    dictionaryWords: dictionaryEntries.length,
    dictionaryProverbs: dictionaryProverbs.length,
    iraqRegions: geographyIraq.length,
    iranRegions: geographyIran.length
  };

  return {
    siteConfig,
    coreArticles,
    personalities,
    cities,
    tribalHierarchy,
    tribes,
    culturalHeritage,
    historicalDocuments,
    timelineEras: TIMELINE_ERAS,
    timeline,
    geographyIraq,
    geographyIran,
    geographyDiaspora,
    dictionaryMetadata,
    dictionaryCategories,
    dictionaryEntries,
    dictionaryProverbs,
    stats
  };
}

export const wikiDataBundle: WikiDataBundle = buildWikiDataBundle();

export const FEYLI_TRIBES_HIERARCHY_TREE: TribeCountryNode[] = buildTribesHierarchyTree(
  wikiDataBundle.tribes,
  wikiDataBundle.geographyIraq,
  wikiDataBundle.geographyIran,
  wikiDataBundle.geographyDiaspora
);

export function getWikiDatasetStats(): WikiDatasetStats {
  return wikiDataBundle.stats;
}

// ============================================================================
// Unified Index & Search Across All JSON Sources
// ============================================================================

export function getUnifiedWikiItems(bundle: WikiDataBundle = wikiDataBundle): WikiUnifiedItem[] {
  const items: WikiUnifiedItem[] = [];

  for (const article of bundle.coreArticles) {
    items.push({
      id: `article:${article.id}`,
      kind: 'article',
      portal: resolvePortalFromSlug(article.portalId),
      title: article.title,
      summary: article.summary,
      tags: article.tags,
      articleId: article.articleId
    });
  }

  for (const person of bundle.personalities) {
    const isMartyr = person.id === 'layla-qasim';
    items.push({
      id: `personality:${person.id}`,
      kind: isMartyr ? 'martyr' : 'personality',
      portal: isMartyr ? 'بوابة الشهداء' : 'الشخصيات والأعلام',
      title: person.name,
      subtitle: person.category,
      summary: person.shortBio,
      tags: person.tags,
      articleId: person.articleId
    });
  }

  for (const martyr of FEYLI_MARTYRS_RECORDS) {
    if (martyr.articleId === 'leyla-qasim') continue;
    items.push({
      id: `martyr:${martyr.id}`,
      kind: 'martyr',
      portal: 'بوابة الشهداء',
      title: martyr.name,
      subtitle: `${martyr.subcategory} · ${martyr.yearOrEra}`,
      summary: martyr.summary,
      tags: [martyr.subcategory, martyr.location, 'بوابة الشهداء'],
      articleId: martyr.articleId
    });
  }

  for (const city of bundle.cities) {
    items.push({
      id: `city:${city.id}`,
      kind: 'city',
      portal: 'المدن والمعالم والأسواق',
      title: city.name,
      subtitle: city.governorate,
      summary: city.historicalSignificance,
      tags: [...city.notableTribes, ...city.landmarks],
      articleId: city.articleId,
      meta: { location: city.location }
    });
  }

  for (const tribe of bundle.tribes) {
    items.push({
      id: `tribe:${tribe.id}`,
      kind: 'tribe',
      portal: 'العشائر والأنساب',
      title: tribe.name,
      subtitle: tribe.type,
      summary: tribe.notes,
      tags: [...tribe.subClans, ...tribe.iraqRegions, ...tribe.iranRegions],
      articleId: tribe.articleId
    });
  }

  for (const heritage of bundle.culturalHeritage) {
    items.push({
      id: `heritage:${heritage.id}`,
      kind: 'heritage',
      portal: 'المقالات والدراسات',
      title: heritage.title,
      subtitle: heritage.type,
      summary: heritage.description,
      tags: [heritage.type, 'التراث الشعبي', 'الثقافة والفنون'],
      articleId: heritage.articleId
    });
  }

  for (const doc of bundle.historicalDocuments) {
    items.push({
      id: `document:${doc.id}`,
      kind: 'document',
      portal: 'الوثائق والقرارات',
      title: doc.title,
      subtitle: `${doc.year} · ${doc.issuer}`,
      summary: doc.summary,
      tags: [doc.year, doc.issuer, 'وثائق رسمية'],
      articleId: doc.articleId
    });
  }

  for (const milestone of bundle.timeline) {
    items.push({
      id: `timeline:${milestone.year}:${milestone.title}`,
      kind: 'timeline',
      portal: 'الخط الزمني',
      title: `${milestone.year} — ${milestone.title}`,
      subtitle: milestone.date || milestone.year,
      summary: milestone.description,
      tags: [milestone.year, milestone.era],
      articleId: milestone.articleId
    });
  }

  const categoryTitleMap = new Map(bundle.dictionaryCategories.map((c) => [c.id, c.title]));
  for (const entry of bundle.dictionaryEntries) {
    const catTitle = categoryTitleMap.get(entry.category) || entry.category;
    items.push({
      id: `dictionary:${entry.id}`,
      kind: 'dictionary',
      portal: 'القاموس والأمثال',
      title: entry.feyli,
      subtitle: entry.arabic,
      summary: entry.note || `${entry.feyli} تعني «${entry.arabic}» في اللهجة الفيلية`,
      tags: [catTitle, 'المفردات اللغوية'],
      articleId: 'feyli-language-dictionary'
    });
  }

  for (const proverb of bundle.dictionaryProverbs) {
    items.push({
      id: `proverb:${proverb.id}`,
      kind: 'proverb',
      portal: 'القاموس والأمثال',
      title: proverb.feyli,
      subtitle: proverb.theme,
      summary: proverb.arabicTranslation,
      tags: [proverb.theme, 'الأمثال والحكم'],
      articleId: 'feyli-language-dictionary'
    });
  }

  return items;
}

export function searchUnifiedWiki(
  query: string,
  kind?: WikiContentKind,
  bundle: WikiDataBundle = wikiDataBundle
): WikiUnifiedItem[] {
  const normalizedQuery = normalizeArabicText(query);
  const allItems = getUnifiedWikiItems(bundle);
  const scoped = kind ? allItems.filter((item) => item.kind === kind) : allItems;

  if (!normalizedQuery) return scoped;

  return scoped.filter((item) => {
    const haystack = normalizeArabicText(
      [item.title, item.subtitle || '', item.summary, ...item.tags].join(' ')
    );
    return haystack.includes(normalizedQuery);
  });
}

// ============================================================================
// Auto-Adapter: Converts any NEW records added to src/data/*.json into Articles
// ============================================================================

const ADAPTER_AUTHOR = 'محوّل بيانات ويكي فيلي (JSON Adapter)';
const ADAPTER_APPROVER = 'رعد صباح (مدير التوثيق)';
const ADAPTER_UPDATED_AT = '2026-11-23 04:25';

function makeAdaptedArticle(
  id: string,
  accentTone: AccentTone,
  snapshot: ArticleSnapshot,
  sourceFile: string
): Article {
  return {
    id,
    ...snapshot,
    initials: buildInitials(snapshot.name),
    accentTone,
    updatedAt: ADAPTER_UPDATED_AT,
    protectionLevel: 'semi-protected',
    designatedApprovers: [ADAPTER_APPROVER, 'د. مازن الفيلي (محرر توثيقي)'],
    talkMessages: [],
    history: [
      {
        id: `rev-json-${id}`,
        timestamp: ADAPTER_UPDATED_AT,
        author: ADAPTER_AUTHOR,
        approver: ADAPTER_APPROVER,
        summary: `توليد تلقائي للمقالة من ملف البيانات الموحد (${sourceFile})`,
        status: 'approved',
        snapshot
      }
    ]
  };
}

export function adaptNewJsonRecordsToArticles(
  existingArticleIds: Set<string>,
  bundle: WikiDataBundle = wikiDataBundle
): Article[] {
  const generated: Article[] = [];
  const seen = new Set(existingArticleIds);

  // 1. New core articles from articles.json
  for (const item of bundle.coreArticles) {
    if (seen.has(item.articleId)) continue;
    seen.add(item.articleId);
    const portal = migratePortalName(resolvePortalFromSlug(item.portalId), {
      id: item.articleId,
      name: item.title,
      subtitle: item.summary,
      categories: item.tags
    });
    const subcategories = migrateSubcategoriesForPortal(portal, undefined, {
      id: item.articleId,
      name: item.title,
      subtitle: item.summary,
      categories: item.tags
    });
    const snapshot: ArticleSnapshot = {
      name: item.title,
      subtitle: item.summary.slice(0, 140),
      portal,
      subcategories,
      articleType: 'general',
      field: portal,
      activeYears: 'موثق موسوعياً',
      birthDeath: '',
      birthplace: '',
      notableWorks: item.tags.slice(0, 4).join('، '),
      imageUrl: '',
      imageCaption: item.title,
      summary: item.summary,
      categories: [portal, ...item.tags],
      sections: [
        {
          id: `sec-${item.id}-content`,
          title: 'التفاصيل والتوثيق',
          content: item.content || item.summary
        }
      ],
      references: [{ id: 1, text: `ملف المقالات الموحد — ويكي فيلي (${bundle.siteConfig.version}).` }]
    };
    generated.push(makeAdaptedArticle(item.articleId, 'lapis', snapshot, 'articles.json'));
  }

  // 2. New personalities from personalities.json
  for (const person of bundle.personalities) {
    if (seen.has(person.articleId)) continue;
    seen.add(person.articleId);
    const isMartyr = person.articleId === 'leyla-qasim';
    const portal: WikiPortal = isMartyr ? 'بوابة الشهداء' : 'الشخصيات والأعلام';
    const subcategories = migrateSubcategoriesForPortal(portal, undefined, {
      id: person.articleId,
      name: person.name,
      subtitle: person.category,
      categories: person.tags
    });
    const details: string[] = [];
    if (person.positions.length > 0) {
      details.push(`=== المناصب والأدوار ===\n${person.positions.map((p) => `* ${p}`).join('\n')}`);
    }
    if (person.highlights.length > 0) {
      details.push(`=== أبرز المحطات ===\n${person.highlights.map((h) => `* ${h}`).join('\n')}`);
    }
    const snapshot: ArticleSnapshot = {
      name: person.name,
      subtitle: person.category,
      portal,
      subcategories,
      articleType: 'person',
      field: person.category,
      activeYears: 'موثق في دليل الأعلام',
      birthDeath: '',
      birthplace: 'العراق',
      notableWorks: person.positions.join('، ') || person.category,
      infoboxRows: [
        { label: 'التصنيف', value: person.category },
        ...(person.positions.length > 0
          ? [{ label: 'المناصب', value: person.positions.join(' · ') }]
          : [])
      ],
      imageUrl: '',
      imageCaption: `${person.name} — ${person.category}`,
      summary: person.shortBio,
      categories: [portal, person.category, ...person.tags],
      sections: [
        {
          id: `sec-${person.id}-bio`,
          title: 'السيرة والمسيرة',
          content: details.join('\n\n') || person.shortBio
        }
      ],
      references: [
        { id: 1, text: `دليل الشخصيات والأعلام الموحد — ويكي فيلي (${bundle.siteConfig.version}).` }
      ]
    };
    generated.push(makeAdaptedArticle(person.articleId, 'bronze', snapshot, 'personalities.json'));
  }

  // 3. New cities from cities.json
  for (const city of bundle.cities) {
    if (seen.has(city.articleId)) continue;
    seen.add(city.articleId);
    const portal: WikiPortal = 'المدن والمعالم والأسواق';
    const subcategories = migrateSubcategoriesForPortal(portal, undefined, {
      id: city.articleId,
      name: city.name,
      subtitle: city.governorate
    });
    const geoDefaults = suggestPlaceGeoDefaults({
      id: city.articleId,
      name: city.name,
      geographicLocation: city.location,
      administrativeRegion: city.governorate
    });
    const snapshot: ArticleSnapshot = {
      name: city.name,
      subtitle: `${city.governorate} — ${city.location}`,
      portal,
      subcategories,
      articleType: 'place',
      field: 'الجغرافيا التاريخية والمدن',
      activeYears: 'حاضرة تاريخية',
      birthDeath: '',
      birthplace: '',
      administrativeRegion: city.governorate,
      geographicLocation: city.location,
      coordinates: geoDefaults.coordinatesText,
      historicalEra: geoDefaults.historicalEra,
      historicalAdminDivision: geoDefaults.historicalAdminDivision,
      notableWorks: city.landmarks.join('، '),
      infoboxRows: [
        { label: 'المحافظة', value: city.governorate },
        { label: 'الموقع', value: city.location },
        ...(city.notableTribes.length > 0
          ? [{ label: 'أبرز العشائر', value: city.notableTribes.join('، ') }]
          : []),
        ...(city.landmarks.length > 0
          ? [{ label: 'المعالم', value: city.landmarks.join('، ') }]
          : [])
      ],
      imageUrl: '',
      imageCaption: `${city.name} — ${city.governorate}`,
      summary: city.historicalSignificance,
      categories: [portal, city.governorate, 'المدن والأسواق التاريخية'],
      sections: [
        {
          id: `sec-${city.id}-history`,
          title: 'الأهمية التاريخية والديموغرافية',
          content: [city.historicalSignificance, city.demographicImpact].filter(Boolean).join('\n\n')
        }
      ],
      references: [
        { id: 1, text: `ملف المدن والأسواق التاريخية الموحد — ويكي فيلي (${bundle.siteConfig.version}).` }
      ]
    };
    generated.push(makeAdaptedArticle(city.articleId, 'forest', snapshot, 'cities.json'));
  }

  // 4. New tribes from tribes.json
  for (const tribe of bundle.tribes) {
    if (seen.has(tribe.articleId)) continue;
    seen.add(tribe.articleId);
    const portal: WikiPortal = 'العشائر والأنساب';
    const subcategories = migrateSubcategoriesForPortal(portal, undefined, {
      id: tribe.articleId,
      name: tribe.name,
      subtitle: tribe.type,
      categories: [...tribe.iraqRegions, ...tribe.iranRegions]
    });
    const snapshot: ArticleSnapshot = {
      name: tribe.name,
      subtitle: tribe.type,
      portal,
      subcategories,
      articleType: 'general',
      field: 'العشائر والأنساب والتوزع الجغرافي',
      activeYears: 'امتداد تاريخي',
      birthDeath: '',
      birthplace: '',
      notableWorks: tribe.subClans.join('، '),
      infoboxRows: [
        { label: 'التصنيف', value: tribe.type },
        ...(tribe.iraqRegions.length > 0
          ? [{ label: 'الانتشار في العراق', value: tribe.iraqRegions.join('، ') }]
          : []),
        ...(tribe.iranRegions.length > 0
          ? [{ label: 'الانتشار في إيران', value: tribe.iranRegions.join('، ') }]
          : [])
      ],
      imageUrl: '',
      imageCaption: tribe.name,
      summary: tribe.notes || `${tribe.name} من العشائر والتجمعات الفيلية الموثقة.`,
      categories: [portal, tribe.type],
      sections: [
        {
          id: `sec-${tribe.id}-overview`,
          title: 'الفروع والتوزع الجغرافي',
          content: [
            tribe.notes,
            tribe.subClans.length > 0 ? `أبرز الفروع والأفخاذ: ${tribe.subClans.join('، ')}.` : ''
          ]
            .filter(Boolean)
            .join('\n\n')
        }
      ],
      references: [
        { id: 1, text: `ملف العشائر والأنساب الموحد — ويكي فيلي (${bundle.siteConfig.version}).` }
      ]
    };
    generated.push(makeAdaptedArticle(tribe.articleId, 'terracotta', snapshot, 'tribes.json'));
  }

  return generated;
}
