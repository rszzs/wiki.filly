// Powered live by src/data/*.json via src/services/wikiDataAdapter.ts

import { wikiDataBundle } from '../services/wikiDataAdapter';

export type {
  FeyliCityLandmark,
  FeyliCoreArticleHighlight,
  FeyliCulturalHeritageItem,
  FeyliDiasporaData,
  FeyliHistoricalDocument,
  FeyliPersonalityCard,
  FeyliSiteConfigMeta,
  FeyliTimelineEra,
  FeyliTimelineMilestone,
  FeyliTribeDirectoryItem,
  IranGeographyRegion,
  IraqGeographyRegion,
  TimelineEraId,
  TribalHierarchyLevel
} from '../types/wiki';

export const FEYLI_SITE_CONFIG = wikiDataBundle.siteConfig;
export const FEYLI_TRIBAL_HIERARCHY = wikiDataBundle.tribalHierarchy;
export const FEYLI_TRIBES_DIRECTORY = wikiDataBundle.tribes;
export const FEYLI_CITIES_AND_LANDMARKS = wikiDataBundle.cities;
export const FEYLI_GEOGRAPHY_IRAQ = wikiDataBundle.geographyIraq;
export const FEYLI_GEOGRAPHY_IRAN = wikiDataBundle.geographyIran;
export const FEYLI_GEOGRAPHY_DIASPORA = wikiDataBundle.geographyDiaspora;
export const FEYLI_CULTURAL_HERITAGE_ITEMS = wikiDataBundle.culturalHeritage;
export const FEYLI_HISTORICAL_DOCUMENTS = wikiDataBundle.historicalDocuments;
export const FEYLI_TIMELINE_ERAS = wikiDataBundle.timelineEras;
export const FEYLI_TIMELINE_MILESTONES = wikiDataBundle.timeline;
export const FEYLI_PERSONALITIES_DIRECTORY = wikiDataBundle.personalities;
export const FEYLI_CORE_ARTICLES = wikiDataBundle.coreArticles;
