import {
  Article,
  ArticleSnapshot,
  PLACE_HISTORICAL_ADMIN_DIVISIONS,
  PLACE_HISTORICAL_ERAS,
  inferArticleType
} from '../types/encyclopedia';

export interface GeoCoords {
  lat: number;
  lng: number;
}

export interface PlaceGazetteerEntry {
  id: string;
  keywords: string[];
  lat: number;
  lng: number;
  defaultEra: string;
  defaultAdminDivision: string;
  zoneId: AtlasZoneId;
  label: string;
}

export type AtlasZoneId =
  | 'baghdad'
  | 'diyala'
  | 'kut'
  | 'amara'
  | 'kirkuk'
  | 'basra'
  | 'pushtikuh'
  | 'kermanshah'
  | 'pishikuh'
  | 'diaspora';

export interface AtlasZoneDefinition {
  id: AtlasZoneId;
  divisionName: string;
  shortLabel: string;
  center: GeoCoords;
  radiusX: number;
  radiusY: number;
}

export const ATLAS_BOUNDS = {
  minLat: 29.8,
  maxLat: 36.8,
  minLng: 42.6,
  maxLng: 49.8
} as const;

export const ATLAS_VIEWBOX = {
  width: 800,
  height: 520
} as const;

export function projectLatLngToSvg(lat: number, lng: number): {
  x: number;
  y: number;
  isOutOfBounds: boolean;
} {
  const isOutOfBounds =
    lat < ATLAS_BOUNDS.minLat ||
    lat > ATLAS_BOUNDS.maxLat ||
    lng < ATLAS_BOUNDS.minLng ||
    lng > ATLAS_BOUNDS.maxLng;

  const clampedLat = Math.max(ATLAS_BOUNDS.minLat + 0.15, Math.min(ATLAS_BOUNDS.maxLat - 0.15, lat));
  const clampedLng = Math.max(ATLAS_BOUNDS.minLng + 0.15, Math.min(ATLAS_BOUNDS.maxLng - 0.15, lng));

  const x =
    ((clampedLng - ATLAS_BOUNDS.minLng) / (ATLAS_BOUNDS.maxLng - ATLAS_BOUNDS.minLng)) *
    ATLAS_VIEWBOX.width;
  const y =
    ((ATLAS_BOUNDS.maxLat - clampedLat) / (ATLAS_BOUNDS.maxLat - ATLAS_BOUNDS.minLat)) *
    ATLAS_VIEWBOX.height;

  return {
    x: Number(x.toFixed(1)),
    y: Number(y.toFixed(1)),
    isOutOfBounds
  };
}

export const ATLAS_HISTORICAL_ZONES: AtlasZoneDefinition[] = [
  {
    id: 'pushtikuh',
    divisionName: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    shortLabel: 'بشتكوه (إيلام)',
    center: { lat: 33.48, lng: 46.55 },
    radiusX: 66,
    radiusY: 72
  },
  {
    id: 'pishikuh',
    divisionName: 'إقليم بيشكوه (لرستان الكبرى)',
    shortLabel: 'بيشكوه (لرستان)',
    center: { lat: 33.49, lng: 48.35 },
    radiusX: 74,
    radiusY: 62
  },
  {
    id: 'kermanshah',
    divisionName: 'إيالة كرمانشاه التاريخية',
    shortLabel: 'إيالة كرمانشاه',
    center: { lat: 34.42, lng: 46.92 },
    radiusX: 74,
    radiusY: 50
  },
  {
    id: 'diyala',
    divisionName: 'لواء ديالى (قضاء خانقين ومندلي)',
    shortLabel: 'لواء ديالى',
    center: { lat: 33.98, lng: 45.28 },
    radiusX: 64,
    radiusY: 52
  },
  {
    id: 'baghdad',
    divisionName: 'ولاية بغداد العثمانية',
    shortLabel: 'ولاية بغداد',
    center: { lat: 33.34, lng: 44.39 },
    radiusX: 54,
    radiusY: 42
  },
  {
    id: 'kut',
    divisionName: 'لواء الكوت (بدرة وجصان وزرباطية)',
    shortLabel: 'لواء الكوت',
    center: { lat: 32.92, lng: 45.82 },
    radiusX: 56,
    radiusY: 44
  },
  {
    id: 'amara',
    divisionName: 'لواء العمارة (علي الغربي والشرقي)',
    shortLabel: 'لواء العمارة',
    center: { lat: 32.15, lng: 46.88 },
    radiusX: 56,
    radiusY: 48
  },
  {
    id: 'kirkuk',
    divisionName: 'سنجق شهرزور وكركوك',
    shortLabel: 'سنجق شهرزور وكركوك',
    center: { lat: 35.42, lng: 44.85 },
    radiusX: 78,
    radiusY: 50
  },
  {
    id: 'basra',
    divisionName: 'لواء البصرة والفرات الأوسط',
    shortLabel: 'لواء البصرة والفرات الأوسط',
    center: { lat: 30.85, lng: 47.45 },
    radiusX: 64,
    radiusY: 44
  },
  {
    id: 'diaspora',
    divisionName: 'مناطق الشتات والمهجر',
    shortLabel: 'الشتات والمهجر',
    center: { lat: 36.15, lng: 43.35 },
    radiusX: 46,
    radiusY: 32
  }
];

export const PLACE_GAZETTEER: PlaceGazetteerEntry[] = [
  {
    id: 'mandali',
    keywords: ['مندلي', 'mandali', 'دور مندلي', 'وادي كنكير', 'قزانية'],
    lat: 33.7483,
    lng: 45.5553,
    defaultEra: 'حقبة ما قبل الإسلام',
    defaultAdminDivision: 'لواء ديالى (قضاء خانقين ومندلي)',
    zoneId: 'diyala',
    label: 'مندلي'
  },
  {
    id: 'khanaqin',
    keywords: ['خانقين', 'khanaqin', 'الوند', 'جلولاء', 'السعدية'],
    lat: 34.3482,
    lng: 45.3906,
    defaultEra: 'القرن العشرين',
    defaultAdminDivision: 'لواء ديالى (قضاء خانقين ومندلي)',
    zoneId: 'diyala',
    label: 'خانقين'
  },
  {
    id: 'badra-jassan-zurbatiya',
    keywords: ['بدرة', 'جصان', 'زرباطية', 'badra', 'jassan', 'zurbatiya', 'الكوت', 'واسط'],
    lat: 33.1211,
    lng: 45.9369,
    defaultEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    defaultAdminDivision: 'لواء الكوت (بدرة وجصان وزرباطية)',
    zoneId: 'kut',
    label: 'بدرة وجصان وزرباطية'
  },
  {
    id: 'shorja-market-baghdad',
    keywords: ['الشورجة', 'shorja', 'عقد الأكراد', 'بغداد', 'الرصافة', 'الكرادة', 'جميلة', 'الفضل'],
    lat: 33.3406,
    lng: 44.3944,
    defaultEra: 'الحقبة العباسية',
    defaultAdminDivision: 'ولاية بغداد العثمانية',
    zoneId: 'baghdad',
    label: 'سوق الشورجة وبغداد'
  },
  {
    id: 'pusht-i-kuh-ilam',
    keywords: ['بشتكوه', 'إيلام', 'ايلام', 'pusht-i-kuh', 'ilam', 'ده كبالا', 'ملکشاهي', 'ملكشاهي', 'مهران', 'دهلران', 'آبدانان'],
    lat: 33.6374,
    lng: 46.4227,
    defaultEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    defaultAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    zoneId: 'pushtikuh',
    label: 'إقليم بشتكوه (إيلام)'
  },
  {
    id: 'feyli-geography-distribution',
    keywords: ['التوزيع الجغرافي', 'الانتشار الجغرافي', 'geography', 'الشريط الحدودي'],
    lat: 33.58,
    lng: 45.82,
    defaultEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    defaultAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    zoneId: 'pushtikuh',
    label: 'الشريط الحدودي الفيلي'
  },
  {
    id: 'kermanshah',
    keywords: ['كرمانشاه', 'قصر شيرين', 'إسلام آباد غرب', 'كرند', 'kermanshah'],
    lat: 34.3142,
    lng: 47.065,
    defaultEra: 'حقبة ما قبل الإسلام',
    defaultAdminDivision: 'إيالة كرمانشاه التاريخية',
    zoneId: 'kermanshah',
    label: 'كرمانشاه'
  },
  {
    id: 'lorestan-pishikuh',
    keywords: ['لرستان', 'بيشكوه', 'خرم آباد', 'بروجرد', 'كوهدشت', 'lorestan'],
    lat: 33.4878,
    lng: 48.3558,
    defaultEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    defaultAdminDivision: 'إقليم بيشكوه (لرستان الكبرى)',
    zoneId: 'pishikuh',
    label: 'لرستان (بيشكوه)'
  },
  {
    id: 'maysan-amara',
    keywords: ['ميسان', 'العمارة', 'علي الغربي', 'علي الشرقي', 'الكميت', 'maysan'],
    lat: 32.4631,
    lng: 46.6878,
    defaultEra: 'القرن العشرين',
    defaultAdminDivision: 'لواء العمارة (علي الغربي والشرقي)',
    zoneId: 'amara',
    label: 'علي الغربي والعمارة'
  },
  {
    id: 'baqubah-diyala',
    keywords: ['بعقوبة', 'المقدادية', 'شهربان', 'ديالى', 'حمرين', 'diyala'],
    lat: 33.754,
    lng: 44.6052,
    defaultEra: 'الحقبة العباسية',
    defaultAdminDivision: 'لواء ديالى (قضاء خانقين ومندلي)',
    zoneId: 'diyala',
    label: 'بعقوبة وديالى'
  },
  {
    id: 'kirkuk-kurdistan',
    keywords: ['كركوك', 'السليمانية', 'أربيل', 'طوزخورماتو', 'شهرزور', 'حلبجة', 'كردستان'],
    lat: 35.4681,
    lng: 44.3922,
    defaultEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    defaultAdminDivision: 'سنجق شهرزور وكركوك',
    zoneId: 'kirkuk',
    label: 'كركوك وشهرزور'
  },
  {
    id: 'basra-middle-euphrates',
    keywords: ['البصرة', 'النجف', 'كربلاء', 'الحلة', 'بابل', 'الديوانية', 'الفرات الأوسط'],
    lat: 30.5085,
    lng: 47.7804,
    defaultEra: 'القرن العشرين',
    defaultAdminDivision: 'لواء البصرة والفرات الأوسط',
    zoneId: 'basra',
    label: 'البصرة والفرات الأوسط'
  }
];

function normalizeText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

export function parseGeoCoordinates(raw?: string): GeoCoords | null {
  if (!raw || !raw.trim()) return null;
  const cleaned = raw.trim();

  // DMS format: 33°44'54"N 45°33'19"E
  const dmsMatch = cleaned.match(
    /(\d+(?:\.\d+)?)\s*°\s*(\d+(?:\.\d+)?)\s*[′']\s*(?:(\d+(?:\.\d+)?)\s*[″"]\s*)?([NSشمالجنوب])[,\s/،;]+(\d+(?:\.\d+)?)\s*°\s*(\d+(?:\.\d+)?)\s*[′']\s*(?:(\d+(?:\.\d+)?)\s*[″"]\s*)?([EWشرقغرب])/i
  );
  if (dmsMatch) {
    let lat =
      Number(dmsMatch[1]) +
      Number(dmsMatch[2]) / 60 +
      (dmsMatch[3] ? Number(dmsMatch[3]) / 3600 : 0);
    let lng =
      Number(dmsMatch[5]) +
      Number(dmsMatch[6]) / 60 +
      (dmsMatch[7] ? Number(dmsMatch[7]) / 3600 : 0);
    if (/^[Sج]/i.test(dmsMatch[4])) lat = -Math.abs(lat);
    if (/^[Wغ]/i.test(dmsMatch[8])) lng = -Math.abs(lng);
    if (
      !Number.isNaN(lat) &&
      !Number.isNaN(lng) &&
      lat >= -90 &&
      lat <= 90 &&
      lng >= -180 &&
      lng <= 180
    ) {
      return { lat, lng };
    }
  }

  // Decimal with optional N/S/E/W: "33.7483° N, 45.5553° E" or "34.348°N 45.390°E" or "33.7483, 45.5553"
  const decMatch = cleaned.match(
    /(-?\d+(?:\.\d+)?)\s*°?\s*([NSشمالجنوب])?[,\s/،;]+(-?\d+(?:\.\d+)?)\s*°?\s*([EWشرقغرب])?/i
  );
  if (decMatch) {
    let lat = Number(decMatch[1]);
    let lng = Number(decMatch[3]);
    if (!Number.isNaN(lat) && !Number.isNaN(lng)) {
      if (decMatch[2] && /^[Sج]/i.test(decMatch[2])) lat = -Math.abs(lat);
      if (decMatch[4] && /^[Wغ]/i.test(decMatch[4])) lng = -Math.abs(lng);
      if (lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
        return { lat, lng };
      }
    }
  }
  return null;
}

export function formatGeoCoordinates(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}, ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function buildOpenStreetMapUrl(coords: GeoCoords, zoom = 11): string {
  return `https://www.openstreetmap.org/?mlat=${coords.lat.toFixed(5)}&mlon=${coords.lng.toFixed(5)}#map=${zoom}/${coords.lat.toFixed(5)}/${coords.lng.toFixed(5)}`;
}

export function resolveZoneIdFromDivision(division?: string): AtlasZoneId | null {
  if (!division?.trim()) return null;
  const norm = normalizeText(division);
  for (const zone of ATLAS_HISTORICAL_ZONES) {
    if (normalizeText(zone.divisionName) === norm || normalizeText(zone.shortLabel) === norm) {
      return zone.id;
    }
  }
  if (/بشتكوه|ايلام|مهران|ملكشاهي/.test(norm)) return 'pushtikuh';
  if (/بيشكوه|لرستان|خرم/.test(norm)) return 'pishikuh';
  if (/كرمانشاه|قصر شيرين/.test(norm)) return 'kermanshah';
  if (/ديالي|خانقين|مندلي|بعقوبه/.test(norm)) return 'diyala';
  if (/بغداد|الشورجه|الرصافه/.test(norm)) return 'baghdad';
  if (/الكوت|واسط|بدره|جصان|زرباطيه/.test(norm)) return 'kut';
  if (/العماره|ميسان|علي الغربي/.test(norm)) return 'amara';
  if (/شهرزور|كركوك|السليمانيه|اربيل|كردستان/.test(norm)) return 'kirkuk';
  if (/البصره|الفرات|النجف|كربلاء|الحله/.test(norm)) return 'basra';
  if (/الشتات|المهجر/.test(norm)) return 'diaspora';
  return null;
}

export function matchGazetteerEntry(input: {
  id?: string;
  name?: string;
  geographicLocation?: string;
  administrativeRegion?: string;
  historicalAdminDivision?: string;
}): PlaceGazetteerEntry | null {
  const idLower = (input.id ?? '').toLowerCase();
  const byId =
    PLACE_GAZETTEER.find((entry) => entry.id === idLower) ??
    PLACE_GAZETTEER.find((entry) => idLower.startsWith(entry.id)) ??
    PLACE_GAZETTEER.find((entry) => idLower.includes(entry.id));
  if (byId) return byId;

  const hay = normalizeText(
    [
      input.name ?? '',
      input.geographicLocation ?? '',
      input.administrativeRegion ?? '',
      input.historicalAdminDivision ?? ''
    ].join(' ')
  );

  if (!hay) return null;

  for (const entry of PLACE_GAZETTEER) {
    if (entry.keywords.some((kw) => hay.includes(normalizeText(kw)))) {
      return entry;
    }
  }

  return null;
}

export function suggestPlaceGeoDefaults(input: {
  id?: string;
  name?: string;
  geographicLocation?: string;
  administrativeRegion?: string;
  historicalAdminDivision?: string;
  historicalEra?: string;
}): {
  coords: GeoCoords;
  coordinatesText: string;
  historicalEra: string;
  historicalAdminDivision: string;
  zoneId: AtlasZoneId;
  matchedLabel: string;
} {
  const explicitZoneId = resolveZoneIdFromDivision(input.historicalAdminDivision);
  const gazetteer = matchGazetteerEntry(input);

  // If admin explicitly chose a historical administrative division that differs from gazetteer, respect its zone center when no city match
  if (gazetteer && (!explicitZoneId || gazetteer.zoneId === explicitZoneId)) {
    return {
      coords: { lat: gazetteer.lat, lng: gazetteer.lng },
      coordinatesText: formatGeoCoordinates(gazetteer.lat, gazetteer.lng),
      historicalEra: input.historicalEra?.trim() || gazetteer.defaultEra,
      historicalAdminDivision:
        input.historicalAdminDivision?.trim() || gazetteer.defaultAdminDivision,
      zoneId: gazetteer.zoneId,
      matchedLabel: gazetteer.label
    };
  }

  const targetZone =
    ATLAS_HISTORICAL_ZONES.find((z) => z.id === explicitZoneId) ??
    ATLAS_HISTORICAL_ZONES.find((z) => z.id === resolveZoneIdFromDivision(input.administrativeRegion)) ??
    ATLAS_HISTORICAL_ZONES[0];

  return {
    coords: { ...targetZone.center },
    coordinatesText: formatGeoCoordinates(targetZone.center.lat, targetZone.center.lng),
    historicalEra: input.historicalEra?.trim() || PLACE_HISTORICAL_ERAS[1],
    historicalAdminDivision:
      input.historicalAdminDivision?.trim() || targetZone.divisionName,
    zoneId: targetZone.id,
    matchedLabel: targetZone.shortLabel
  };
}

export interface ResolvedPlaceGeoProfile {
  articleId: string;
  name: string;
  subtitle: string;
  historicalEra: string;
  historicalAdminDivision: string;
  hasExplicitEra: boolean;
  hasExplicitAdminDivision: boolean;
  coords: GeoCoords;
  coordinatesText: string;
  hasExplicitCoordinates: boolean;
  coordinateSource: 'database' | 'infobox' | 'gazetteer';
  zoneId: AtlasZoneId;
  openStreetMapUrl: string;
  svgPoint: { x: number; y: number; isOutOfBounds: boolean };
}

export function isPlacePortalArticle(article: Partial<ArticleSnapshot>): boolean {
  return (
    article.portal === 'المدن والمعالم والأسواق' ||
    inferArticleType(article) === 'place'
  );
}

export function resolvePlaceGeoProfile(
  article: Partial<Article> & { id: string; name: string }
): ResolvedPlaceGeoProfile {
  const explicitCoords = parseGeoCoordinates(article.coordinates);
  let infoboxCoords: GeoCoords | null = null;
  let infoboxCoordRaw = '';

  if (!explicitCoords && Array.isArray(article.infoboxRows)) {
    for (const row of article.infoboxRows) {
      if (/إحداثيات|احداثيات|coordinates|coords/i.test(row.label ?? '')) {
        const parsed = parseGeoCoordinates(row.value);
        if (parsed) {
          infoboxCoords = parsed;
          infoboxCoordRaw = row.value.trim();
          break;
        }
      }
    }
  }

  const suggested = suggestPlaceGeoDefaults({
    id: article.id,
    name: article.name,
    geographicLocation: article.geographicLocation,
    administrativeRegion: article.administrativeRegion,
    historicalAdminDivision: article.historicalAdminDivision,
    historicalEra: article.historicalEra
  });

  const coords = explicitCoords ?? infoboxCoords ?? suggested.coords;
  const coordinateSource: 'database' | 'infobox' | 'gazetteer' = explicitCoords
    ? 'database'
    : infoboxCoords
      ? 'infobox'
      : 'gazetteer';
  const historicalEra = article.historicalEra?.trim() || suggested.historicalEra;
  const historicalAdminDivision =
    article.historicalAdminDivision?.trim() || suggested.historicalAdminDivision;
  const zoneId =
    resolveZoneIdFromDivision(historicalAdminDivision) ?? suggested.zoneId;

  return {
    articleId: article.id,
    name: article.name,
    subtitle: article.subtitle ?? '',
    historicalEra,
    historicalAdminDivision,
    hasExplicitEra: Boolean(article.historicalEra?.trim()),
    hasExplicitAdminDivision: Boolean(article.historicalAdminDivision?.trim()),
    coords,
    coordinatesText:
      (explicitCoords ? article.coordinates?.trim() : infoboxCoordRaw) ||
      formatGeoCoordinates(coords.lat, coords.lng),
    hasExplicitCoordinates: Boolean(explicitCoords || infoboxCoords),
    coordinateSource,
    zoneId,
    openStreetMapUrl: buildOpenStreetMapUrl(coords),
    svgPoint: projectLatLngToSvg(coords.lat, coords.lng)
  };
}

export function getEraColorToken(era: string): {
  pinFill: string;
  pinStroke: string;
  textClass: string;
  dotBg: string;
} {
  const idx = (PLACE_HISTORICAL_ERAS as readonly string[]).indexOf(era);
  switch (idx) {
    case 0:
      return {
        pinFill: '#7c3aed',
        pinStroke: '#4c1d95',
        textClass: 'text-[#6d28d9]',
        dotBg: 'bg-[#7c3aed]'
      };
    case 1:
      return {
        pinFill: '#14866d',
        pinStroke: '#0b5345',
        textClass: 'text-[#14866d]',
        dotBg: 'bg-[#14866d]'
      };
    case 2:
      return {
        pinFill: '#b45309',
        pinStroke: '#78350f',
        textClass: 'text-[#b45309]',
        dotBg: 'bg-[#b45309]'
      };
    case 3:
      return {
        pinFill: '#3366cc',
        pinStroke: '#1e3a8a',
        textClass: 'text-[#3366cc]',
        dotBg: 'bg-[#3366cc]'
      };
    case 4:
      return {
        pinFill: '#ba0000',
        pinStroke: '#7f1d1d',
        textClass: 'text-[#ba0000]',
        dotBg: 'bg-[#ba0000]'
      };
    case 5:
      return {
        pinFill: '#0f766e',
        pinStroke: '#134e4a',
        textClass: 'text-[#0f766e]',
        dotBg: 'bg-[#0f766e]'
      };
    default:
      return {
        pinFill: '#3366cc',
        pinStroke: '#1e3a8a',
        textClass: 'text-[#3366cc]',
        dotBg: 'bg-[#3366cc]'
      };
  }
}

export function getAllAvailablePlaceEras(articles: Article[]): string[] {
  const base = new Set<string>(PLACE_HISTORICAL_ERAS);
  articles.forEach((art) => {
    if (isPlacePortalArticle(art) && art.historicalEra?.trim()) {
      base.add(art.historicalEra.trim());
    }
  });
  return Array.from(base);
}

export function getAllAvailableHistoricalDivisions(articles: Article[]): string[] {
  const base = new Set<string>(PLACE_HISTORICAL_ADMIN_DIVISIONS);
  articles.forEach((art) => {
    if (isPlacePortalArticle(art) && art.historicalAdminDivision?.trim()) {
      base.add(art.historicalAdminDivision.trim());
    }
  });
  return Array.from(base);
}
