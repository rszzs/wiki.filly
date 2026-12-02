import type { WikiPortal } from './encyclopedia';

// ============================================================================
// Raw JSON File Schemas (match src/data/*.json structure directly)
// ============================================================================

export interface RawArticleRecord {
  id: string;
  portal_id: string;
  title: string;
  summary: string;
  content?: string;
  sections?: Array<{ heading: string; text: string }>;
  tags?: string[];
}

export interface RawArticlesJson {
  articles: RawArticleRecord[];
}

export interface RawPersonalityRecord {
  id: string;
  name: string;
  category: string;
  short_bio: string;
  positions?: string[];
  highlights?: string[];
  tags?: string[];
}

export interface RawPersonalitiesJson {
  personalities: RawPersonalityRecord[];
}

export interface RawCityRecord {
  id: string;
  name: string;
  governorate: string;
  location: string;
  historical_significance: string;
  notable_tribes?: string[];
  demographic_impact?: string;
  landmarks?: string[];
}

export interface RawCitiesJson {
  metadata?: {
    module: string;
    version: string;
    description: string;
  };
  cities_and_landmarks: RawCityRecord[];
}

export interface RawTribalHierarchyRecord {
  level: number;
  term: string;
  meaning: string;
}

export interface RawTribeRecord {
  id: string;
  name: string;
  type: string;
  sub_clans?: string[];
  iraq_regions?: string[];
  iran_regions?: string[];
  notes?: string;
}

export interface RawTribesJson {
  tribal_hierarchy: RawTribalHierarchyRecord[];
  tribes_and_communities: RawTribeRecord[];
}

export interface RawCulturalHeritageRecord {
  id: string;
  title: string;
  type: string;
  description: string;
}

export interface RawHistoricalDocumentRecord {
  id: string;
  year: string;
  date?: string;
  title: string;
  issuer: string;
  summary: string;
  publication_details?: string;
  legal_basis_claimed?: string;
  key_provisions?: string[];
  related_measures?: string[];
  verdict_details?: string;
}

export interface RawDocumentsJson {
  metadata?: {
    module: string;
    version: string;
    description: string;
  };
  artistic_and_cultural_heritage: RawCulturalHeritageRecord[];
  historical_documents_and_decisions: RawHistoricalDocumentRecord[];
}

export interface RawTimelineRecord {
  year: string;
  date?: string;
  title: string;
  description: string;
}

export interface RawTimelineJson {
  timeline: RawTimelineRecord[];
}

export interface RawDictionaryCategoryRecord {
  id: string;
  title: string;
}

export interface RawDictionaryWordRecord {
  feyli: string;
  arabic: string;
  category: string;
  note?: string;
}

export interface RawDictionaryProverbRecord {
  feyli: string;
  arabic_translation: string;
  theme: string;
}

export interface RawDictionaryJson {
  metadata: {
    module: string;
    version: string;
    dialect: string;
    total_words?: number;
    total_proverbs?: number;
  };
  categories: RawDictionaryCategoryRecord[];
  dictionary: RawDictionaryWordRecord[];
  proverbs: RawDictionaryProverbRecord[];
}

export interface RawIraqGeographyRecord {
  governorate: string;
  areas: string[];
  notable_tribes_and_groups?: string[];
  character: string;
}

export interface RawIranGeographyRecord {
  province: string;
  areas: string[];
  notes: string;
}

export interface RawGeographyJson {
  geography: {
    iraq: RawIraqGeographyRecord[];
    iran: RawIranGeographyRecord[];
    diaspora: {
      summary: string;
      documented_locations: string[];
    };
  };
}

export interface RawSiteConfigPortalRecord {
  id: string;
  title: string;
  description: string;
}

export interface RawSiteConfigJson {
  metadata: {
    site_name: string;
    site_name_en: string;
    language: string;
    version: string;
    description: string;
  };
  portals: RawSiteConfigPortalRecord[];
}

// ============================================================================
// Normalized Application & Portal Domain Interfaces
// ============================================================================

export interface FeyliSiteConfigMeta {
  siteName: string;
  siteNameEn: string;
  language: string;
  version: string;
  description: string;
}

export interface TribalHierarchyLevel {
  level: number;
  term: string;
  meaning: string;
}

export interface FeyliTribeDirectoryItem {
  id: string;
  name: string;
  type: string;
  subClans: string[];
  iraqRegions: string[];
  iranRegions: string[];
  notes: string;
  articleId: string;
}

export interface TribeLeafItem {
  name: string;
  articleId?: string;
  tribeRecord?: FeyliTribeDirectoryItem;
}

export interface TribeGovernorateNode {
  id: string;
  name: string;
  areas: string[];
  character: string;
  tribes: TribeLeafItem[];
  articleId?: string;
}

export interface TribeCountryNode {
  id: 'iraq' | 'iran' | 'diaspora';
  name: string;
  summary: string;
  governorates: TribeGovernorateNode[];
}

export interface MartyrRecord {
  id: string;
  name: string;
  subcategory:
    | 'رموز الشهادة'
    | 'شهداء التهجير والتغييب'
    | 'شهداء الحركة الوطنية'
    | 'ذاكرة المقابر الجماعية';
  yearOrEra: string;
  location: string;
  summary: string;
  articleId?: string;
}

export interface FeyliCityLandmark {
  id: string;
  name: string;
  governorate: string;
  location: string;
  historicalSignificance: string;
  notableTribes: string[];
  demographicImpact: string;
  landmarks: string[];
  articleId: string;
}

export interface IraqGeographyRegion {
  governorate: string;
  areas: string[];
  notableTribesAndGroups: string[];
  character: string;
  articleId: string;
}

export interface IranGeographyRegion {
  province: string;
  areas: string[];
  notes: string;
  articleId: string;
}

export interface FeyliDiasporaData {
  summary: string;
  documentedLocations: string[];
}

export interface FeyliCulturalHeritageItem {
  id: string;
  title: string;
  type: string;
  description: string;
  articleId: string;
}

export interface FeyliHistoricalDocument {
  id: string;
  year: string;
  date?: string;
  title: string;
  issuer: string;
  summary: string;
  publicationDetails?: string;
  legalBasisClaimed?: string;
  keyProvisions?: string[];
  relatedMeasures?: string[];
  verdictDetails?: string;
  articleId: string;
}

export type TimelineEraId = 'ancient-medieval' | 'twentieth-century' | 'modern-era';

export interface FeyliTimelineEra {
  id: TimelineEraId;
  label: string;
  subcategoryLabel: string;
}

export interface FeyliTimelineMilestone {
  year: string;
  date?: string;
  title: string;
  description: string;
  era: TimelineEraId;
  articleId: string;
}

export interface FeyliPersonalityCard {
  id: string;
  name: string;
  category: string;
  shortBio: string;
  positions: string[];
  highlights: string[];
  tags: string[];
  articleId: string;
}

export interface FeyliCoreArticleHighlight {
  id: string;
  portalId: string;
  title: string;
  summary: string;
  content?: string;
  tags: string[];
  articleId: string;
}

export type FeyliDictionaryCategoryId =
  | 'family'
  | 'time'
  | 'nature'
  | 'home'
  | 'body'
  | 'adjectives'
  | 'phrases'
  | 'numbers'
  | 'verbs'
  | 'food'
  | 'heritage_clothing'
  | 'colors'
  | 'market_shopping'
  | 'school_transport'
  | (string & {});

export interface FeyliDictionaryCategory {
  id: FeyliDictionaryCategoryId;
  title: string;
}

export interface FeyliDictionaryEntry {
  id: string;
  feyli: string;
  arabic: string;
  category: FeyliDictionaryCategoryId;
  note: string;
}

export interface FeyliProverb {
  id: string;
  feyli: string;
  arabicTranslation: string;
  theme: string;
}

export interface FeyliDictionaryMetadata {
  module: string;
  version: string;
  dialect: string;
  totalWords: number;
  totalProverbs: number;
}

// ============================================================================
// Unified Cross-Module Wiki Types (consumed by wikiDataAdapter.ts)
// ============================================================================

export type WikiContentKind =
  | 'article'
  | 'personality'
  | 'city'
  | 'tribe'
  | 'heritage'
  | 'document'
  | 'timeline'
  | 'dictionary'
  | 'proverb'
  | 'martyr'
  | 'media';

export interface WikiUnifiedItem {
  id: string;
  kind: WikiContentKind;
  portal: WikiPortal;
  title: string;
  subtitle?: string;
  summary: string;
  tags: string[];
  articleId?: string;
  meta?: Record<string, string>;
}

export interface WikiDatasetStats {
  version: string;
  coreArticles: number;
  personalities: number;
  cities: number;
  tribes: number;
  tribalLevels: number;
  culturalHeritage: number;
  historicalDocuments: number;
  timelineMilestones: number;
  dictionaryCategories: number;
  dictionaryWords: number;
  dictionaryProverbs: number;
  iraqRegions: number;
  iranRegions: number;
}

export interface WikiDataBundle {
  siteConfig: FeyliSiteConfigMeta;
  coreArticles: FeyliCoreArticleHighlight[];
  personalities: FeyliPersonalityCard[];
  cities: FeyliCityLandmark[];
  tribalHierarchy: TribalHierarchyLevel[];
  tribes: FeyliTribeDirectoryItem[];
  culturalHeritage: FeyliCulturalHeritageItem[];
  historicalDocuments: FeyliHistoricalDocument[];
  timelineEras: FeyliTimelineEra[];
  timeline: FeyliTimelineMilestone[];
  geographyIraq: IraqGeographyRegion[];
  geographyIran: IranGeographyRegion[];
  geographyDiaspora: FeyliDiasporaData;
  dictionaryMetadata: FeyliDictionaryMetadata;
  dictionaryCategories: FeyliDictionaryCategory[];
  dictionaryEntries: FeyliDictionaryEntry[];
  dictionaryProverbs: FeyliProverb[];
  stats: WikiDatasetStats;
}

// ============================================================================
// Core Encyclopedia Architecture Types (Portals, Categories, Articles, Revisions)
// ============================================================================

export type {
  Article,
  ArticleSection,
  ArticleSnapshot,
  ArticleType,
  EncyclopediaState,
  MediaGalleryItem,
  MemberAccount,
  PendingRevision,
  ProtectionLevel,
  RevisionSnapshot,
  SystemSettings,
  TalkMessage,
  WikiPortal
} from './encyclopedia';

export type CorePortalId =
  | 'articles'
  | 'personalities'
  | 'cities'
  | 'tribes'
  | 'documents'
  | 'timeline'
  | 'dictionary';

export type PortalId = CorePortalId | 'martyrs' | 'media';

export interface CategoryConfig {
  id: string;
  name: string;
  description: string;
}

export interface PortalConfig {
  id: PortalId;
  portalName?: WikiPortal;
  title: string;
  shortTitle: string;
  description: string;
  icon: string;
  accentColor: string;
  isSpecialView?: boolean;
  categories: CategoryConfig[];
}

export interface WikiRevision {
  id: string;
  timestamp: string;
  author: string;
  summary: string;
  content_md: string;
  infobox: Record<string, string>;
  byteSize: number;
  byteDiff: number;
}

export interface TalkComment {
  id: string;
  author: string;
  timestamp: string;
  body: string;
}

export interface WikiArticle {
  id: string;
  slug: string;
  title: string;
  portalId: PortalId;
  categoryId: string;
  historicalEra?: string;
  coordinates?: string;
  tags: string[];
  infobox: Record<string, string>;
  content_md: string;
  revisions: WikiRevision[];
  comments: TalkComment[];
  updatedAt: string;
}

export interface TimelineEvent {
  id: string;
  year: string;
  date?: string;
  sortOrder: number;
  categoryId: string;
  title: string;
  description: string;
  relatedArticleId?: string;
  relatedArticleTitle?: string;
}

export interface DictionaryWord {
  id: string;
  term: string;
  pronunciation?: string;
  meaning: string;
  categoryId: string;
  example?: string;
}

export interface DictionaryProverb {
  id: string;
  proverb: string;
  meaning: string;
  categoryId: string;
  context?: string;
}


