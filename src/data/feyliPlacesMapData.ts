import { Article } from '../types/encyclopedia';
import { getLocalizedArticle } from '../i18n/articleTranslations';
import {
  AtlasZoneId,
  ResolvedPlaceGeoProfile,
  isPlacePortalArticle,
  resolvePlaceGeoProfile
} from '../utils/placeGeoClassifier';

export type SettlementKind = 'city' | 'village_town' | 'quarter_landmark';
export type SettlementCountry = 'iraq' | 'iran';

export interface CuratedFeyliSettlement {
  id: string;
  nameAr: string;
  nameEn: string;
  country: SettlementCountry;
  regionAr: string;
  regionEn: string;
  kind: SettlementKind;
  coords: { lat: number; lng: number };
  zoneId: AtlasZoneId;
  historicalEra: string;
  historicalAdminDivision: string;
  summaryAr: string;
  summaryEn: string;
  notableTribesAr: string[];
  notableTribesEn: string[];
  /** Guaranteed existing article ID in the encyclopedia that documents this settlement */
  fallbackArticleId: string;
  /** Keywords used to auto-link if a dedicated standalone article exists in Firestore */
  matchKeywords: string[];
}

export interface FeyliMapLocation {
  id: string;
  /** Real article ID in the encyclopedia — every map point always opens a valid article */
  articleId: string;
  /** True when the point is backed by its own dedicated standalone article */
  hasDedicatedArticle: boolean;
  /** Title of the linked article in the encyclopedia */
  linkedArticleTitle: string;
  nameAr: string;
  nameEn: string;
  country: SettlementCountry;
  regionAr: string;
  regionEn: string;
  kind: SettlementKind;
  coords: { lat: number; lng: number };
  coordinatesText: string;
  zoneId: AtlasZoneId;
  historicalEra: string;
  historicalAdminDivision: string;
  summaryAr: string;
  summaryEn: string;
  notableTribesAr: string[];
  notableTribesEn: string[];
  openStreetMapUrl: string;
  coordinateSource: 'database' | 'infobox' | 'gazetteer';
  /** Original resolved profile if derived directly from a place article */
  articleProfile?: ResolvedPlaceGeoProfile;
}

function normalizeMatchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function formatCoordsLabel(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}°${latDir}, ${Math.abs(lng).toFixed(4)}°${lngDir}`;
}

function buildOsmUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lng.toFixed(5)}#map=11/${lat.toFixed(5)}/${lng.toFixed(5)}`;
}

/**
 * Curated gazetteer of historically documented Feyli Kurdish cities, towns,
 * borderland villages, and urban quarters across Iraq & Iran (Zagros).
 */
export const CURATED_FEYLI_SETTLEMENTS: CuratedFeyliSettlement[] = [
  // ==================== BAGHDAD ====================
  {
    id: 'settlement-shorja',
    nameAr: 'سوق الشورجة (بغداد)',
    nameEn: 'Al-Shorja Bazaar (Baghdad)',
    country: 'iraq',
    regionAr: 'بغداد — الرصافة',
    regionEn: 'Baghdad — Rusafa',
    kind: 'quarter_landmark',
    coords: { lat: 33.3418, lng: 44.3982 },
    zoneId: 'baghdad',
    historicalEra: 'الحقبة العباسية',
    historicalAdminDivision: 'ولاية بغداد العثمانية',
    summaryAr:
      'أكبر سوق تاريخي للجملة في بغداد والقلب التجاري الذي قاده التجار الكرد الفيليون منذ مطلع القرن العشرين وأسهموا عبره في غرفة تجارة بغداد.',
    summaryEn:
      'Baghdad’s historic wholesale market and commercial heart where Feyli Kurdish merchants anchored Iraq’s 20th-century trade and the Baghdad Chamber of Commerce.',
    notableTribesAr: ['تجار الشورجة الفيليون', 'المندلاويون', 'البدراويون'],
    notableTribesEn: ['Shorja Feyli Merchants', 'Mandalawi', 'Badrawi'],
    fallbackArticleId: 'shorja-baghdad-feyli-market',
    matchKeywords: ['الشورجة', 'سوق الشورجة', 'shorja']
  },
  {
    id: 'settlement-aqd-al-akrad',
    nameAr: 'محلة عقد الأكراد وباب الشيخ',
    nameEn: 'Aqd al-Akrad & Bab al-Sheikh Quarter',
    country: 'iraq',
    regionAr: 'بغداد — الرصافة',
    regionEn: 'Baghdad — Rusafa',
    kind: 'quarter_landmark',
    coords: { lat: 33.3372, lng: 44.4075 },
    zoneId: 'baghdad',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'ولاية بغداد العثمانية',
    summaryAr:
      'أقدم المحلات البغدادية التاريخية للاستقرار الحضري الفيلي، مجاورة لشارع الكفاح والفضل وصدّرية، وشهدت ولادة أندية وصحافة ومجالس أدبية فيلية.',
    summaryEn:
      'One of the oldest historic Feyli urban neighborhoods in eastern Baghdad beside Al-Kifah Street and Al-Fadl, famous for cultural salons and civic clubs.',
    notableTribesAr: ['الأركوازي', 'الملكشاهية', 'المندلاويون', 'بولي'],
    notableTribesEn: ['Arkawazi', 'Malakshahi', 'Mandalawi', 'Boli'],
    fallbackArticleId: 'shorja-baghdad-feyli-market',
    matchKeywords: ['عقد الاكراد', 'عقد الأكراد', 'باب الشيخ', 'شارع الكفاح']
  },
  {
    id: 'settlement-jamila-karrada',
    nameAr: 'جميلة وزيونة والكرادة الشرقية',
    nameEn: 'Jamila, Zayouna & Karrada Quarters',
    country: 'iraq',
    regionAr: 'بغداد — الرصافة',
    regionEn: 'Baghdad — Rusafa',
    kind: 'quarter_landmark',
    coords: { lat: 33.3468, lng: 44.4622 },
    zoneId: 'baghdad',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'ولاية بغداد العثمانية',
    summaryAr:
      'امتدادات سكنية وتجارية حديثة احتضنت العائلات الكردية الفيلية في بغداد، ولا سيما سوق جميلة ومحيط كمب الكيلاني وزيونة.',
    summaryEn:
      'Modern eastern Baghdad residential and commercial districts hosting vibrant Feyli communities across Jamila market, Zayouna, and Karrada.',
    notableTribesAr: ['القيتول', 'ديركوند', 'سوره مري', 'اللك'],
    notableTribesEn: ['Qaytul', 'Dirikwand', 'Suramiri', 'Lak'],
    fallbackArticleId: 'commercial-movement-baghdad',
    matchKeywords: ['جميلة', 'زيونة', 'الكرادة', 'كمب الكيلاني']
  },

  // ==================== DIYALA ====================
  {
    id: 'settlement-khanaqin',
    nameAr: 'خانقين (ضفاف نهر الوند)',
    nameEn: 'Khanaqin (Alwand River)',
    country: 'iraq',
    regionAr: 'محافظة ديالى',
    regionEn: 'Diyala Governorate',
    kind: 'city',
    coords: { lat: 34.3489, lng: 45.3905 },
    zoneId: 'diyala',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'حاضرة ثقافية وسياسية رئيسية للكرد الفيليين شمال شرق ديالى على ضفاف نهر الوند، اشتهرت بجسر الوند التاريخي وأنجبت ليلى قاسم والموسيقار جعفر حسن.',
    summaryEn:
      'A major Feyli cultural and civic center in northeast Diyala along the Alwand River, home to the historic Alwand Bridge and iconic figures such as Leyla Qasim.',
    notableTribesAr: ['الأركوازي', 'الملكشاهية', 'الكلهور', 'الزركوش', 'سوره مري'],
    notableTribesEn: ['Arkawazi', 'Malakshahi', 'Kalhor', 'Zarkush', 'Suramiri'],
    fallbackArticleId: 'khanaqin-mandali-places',
    matchKeywords: ['خانقين', 'نهر الوند', 'khanaqin']
  },
  {
    id: 'settlement-mandali',
    nameAr: 'مندلي (دور مندلي)',
    nameEn: 'Mandali (Dur Mandali)',
    country: 'iraq',
    regionAr: 'محافظة ديالى',
    regionEn: 'Diyala Governorate',
    kind: 'city',
    coords: { lat: 33.7481, lng: 45.5553 },
    zoneId: 'diyala',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'من أقدم حواضر شرق العراق الحدودية؛ سُجّلت فيها أول إشارة تاريخية للفيليين باسمهم عام 1402م، وتشتهر ببساتين وادي كنكير ومحلاتها التراثية الأربع.',
    summaryEn:
      'One of eastern Iraq’s oldest borderland cities, referenced with the Feyli name as early as 1402 CE and renowned for Wadi Kankir palm groves.',
    notableTribesAr: ['القره لوس', 'الملكشاهية', 'الأركوازي', 'المندلاويون'],
    notableTribesEn: ['Qaralusi', 'Malakshahi', 'Arkawazi', 'Mandalawi'],
    fallbackArticleId: 'mandali-historic-city',
    matchKeywords: ['مندلي', 'دور مندلي', 'mandali']
  },
  {
    id: 'settlement-qazaniya',
    nameAr: 'قزانية (ناحية وقرى قزانية)',
    nameEn: 'Qazaniya Town & Villages',
    country: 'iraq',
    regionAr: 'محافظة ديالى — شرق بلدروز',
    regionEn: 'Diyala Governorate',
    kind: 'village_town',
    coords: { lat: 33.6214, lng: 45.5689 },
    zoneId: 'diyala',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'بلدة وقرى حدودية فيلية عريقة جنوب مندلي تُعدّ معقلاً تاريخياً لعشائر القره لوس والفيليين الزراعيين، وتضم بساتين نخيل وقرى متصلة بالشريط الحدودي.',
    summaryEn:
      'Historic Feyli borderland town and village cluster south of Mandali, a traditional heartland of the Qaralusi and neighboring agricultural Feyli clans.',
    notableTribesAr: ['القره لوس', 'الزركوش', 'سوره مري'],
    notableTribesEn: ['Qaralusi', 'Zarkush', 'Suramiri'],
    fallbackArticleId: 'mandali-historic-city',
    matchKeywords: ['قزانية', 'قزانيه', 'qazaniya']
  },
  {
    id: 'settlement-jalawla',
    nameAr: 'جلولاء (قرى وبلدة جلولاء)',
    nameEn: 'Jalawla',
    country: 'iraq',
    regionAr: 'محافظة ديالى — قضاء خانقين',
    regionEn: 'Diyala — Khanaqin District',
    kind: 'village_town',
    coords: { lat: 34.2775, lng: 45.1669 },
    zoneId: 'diyala',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'بلدة استراتيجية على ضفاف نهر ديالى قرب خانقين، شكّلت محطة وصل رئيسية لقرى الكرد الفيليين والعشائر الكردية في حوض حمرين.',
    summaryEn:
      'Strategic town along the Diyala River near Khanaqin serving as a key node for Feyli and Kurdish villages across the Hamrin basin.',
    notableTribesAr: ['الأركوازي', 'سوره مري', 'الزركوش'],
    notableTribesEn: ['Arkawazi', 'Suramiri', 'Zarkush'],
    fallbackArticleId: 'khanaqin-mandali-places',
    matchKeywords: ['جلولاء', 'جلولا', 'jalawla']
  },
  {
    id: 'settlement-saadiya',
    nameAr: 'السعدية (قزلرباط)',
    nameEn: 'Al-Saadiya (Qizil Ribat)',
    country: 'iraq',
    regionAr: 'محافظة ديالى — قضاء خانقين',
    regionEn: 'Diyala — Khanaqin District',
    kind: 'village_town',
    coords: { lat: 34.1869, lng: 45.1186 },
    zoneId: 'diyala',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'ناحية تاريخية على طريق بغداد–خانقين عُرفت قديماً بقزلرباط، وتنتشر حولها القرى الزراعية الفيلية على ضفاف نهر ديالى وبحيرة حمرين.',
    summaryEn:
      'Historic sub-district on the Baghdad–Khanaqin corridor (formerly Qizil Ribat) surrounded by Feyli farming villages near Lake Hamrin.',
    notableTribesAr: ['الزركوش', 'سوره مري', 'القره لوس'],
    notableTribesEn: ['Zarkush', 'Suramiri', 'Qaralusi'],
    fallbackArticleId: 'khanaqin-mandali-places',
    matchKeywords: ['السعدية', 'قزلرباط', 'saadiya']
  },
  {
    id: 'settlement-miqdadiyah',
    nameAr: 'المقدادية (شهربان) وقرى الوجيهية وبروانة',
    nameEn: 'Miqdadiyah (Shahraban), Wajihiya & Barwana',
    country: 'iraq',
    regionAr: 'محافظة ديالى',
    regionEn: 'Diyala Governorate',
    kind: 'village_town',
    coords: { lat: 33.9786, lng: 44.9369 },
    zoneId: 'diyala',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'حاضرة زراعية وتجمع لقرى بساتين الحمضيات والنخيل في ديالى (شهربان، الوجيهية، بروانة)، استقرت فيها عشائر الزركوش وسوره مري وبولي.',
    summaryEn:
      'Fertile citrus-grove town and surrounding villages (Shahraban, Wajihiya, Barwana) in Diyala with longstanding Zarkush, Suramiri, and Boli presence.',
    notableTribesAr: ['الزركوش', 'سوره مري', 'بولي', 'الأركوازي'],
    notableTribesEn: ['Zarkush', 'Suramiri', 'Boli', 'Arkawazi'],
    fallbackArticleId: 'zarkush-tribe',
    matchKeywords: ['المقدادية', 'شهربان', 'الوجيهية', 'بروانة']
  },
  {
    id: 'settlement-baqubah',
    nameAr: 'بعقوبة والخالص',
    nameEn: 'Baqubah & Al-Khalis',
    country: 'iraq',
    regionAr: 'محافظة ديالى',
    regionEn: 'Diyala Governorate',
    kind: 'city',
    coords: { lat: 33.7486, lng: 44.6439 },
    zoneId: 'diyala',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'مركز محافظة ديالى ومحيط قضاء الخالص؛ احتضنت جالية فيلية حضرية وريفية كبيرة ارتبطت بعشائر ديالى وتجارة المحافظة.',
    summaryEn:
      'Provincial capital of Diyala and neighboring Al-Khalis, home to an established urban and rural Feyli community.',
    notableTribesAr: ['القره لوس', 'اللك', 'الأركوازي', 'ديركوند'],
    notableTribesEn: ['Qaralusi', 'Lak', 'Arkawazi', 'Dirikwand'],
    fallbackArticleId: 'feyli-geography-distribution',
    matchKeywords: ['بعقوبة', 'الخالص', 'baqubah']
  },
  {
    id: 'settlement-naft-khana',
    nameAr: 'قرى نفط خانة والشريط الحدودي (خانقين)',
    nameEn: 'Naft Khana Borderland Villages',
    country: 'iraq',
    regionAr: 'محافظة ديالى — شرق خانقين',
    regionEn: 'Diyala — East of Khanaqin',
    kind: 'village_town',
    coords: { lat: 34.0167, lng: 45.4833 },
    zoneId: 'diyala',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'مجموعة قرى ومراعي حدودية بين خانقين ومندلي تقطنها عشائر الأركوازي والكلهور وسوره مري، وشهدت حملات ترحيل واسعة لقرى ديالى الكردية في السبعينيات.',
    summaryEn:
      'Cluster of borderland villages between Khanaqin and Mandali inhabited by Arkawazi, Kalhor, and Suramiri clans.',
    notableTribesAr: ['الأركوازي', 'الكلهور', 'سوره مري'],
    notableTribesEn: ['Arkawazi', 'Kalhor', 'Suramiri'],
    fallbackArticleId: 'arkawazi-tribe',
    matchKeywords: ['نفط خانة', 'حوض حمرين']
  },

  // ==================== WASIT ====================
  {
    id: 'settlement-badra',
    nameAr: 'بدرة (بادرايا التاريخية)',
    nameEn: 'Badra (Historic Badraya)',
    country: 'iraq',
    regionAr: 'محافظة واسط',
    regionEn: 'Wasit Governorate',
    kind: 'city',
    coords: { lat: 33.1167, lng: 45.9333 },
    zoneId: 'kut',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء الكوت (بدرة وجصان وزرباطية)',
    summaryAr:
      'حاضرة فيلية تاريخية شرق واسط تقوم قرب أطلال «دير» السومرية-البابلية، واشتهرت ببساتين النخيل والتواصل المباشر مع إقليم بشتكوه.',
    summaryEn:
      'Historic Feyli town in eastern Wasit near ancient Der (Badraya), famed for date-palm orchards and historic ties to Pusht-i-Kuh.',
    notableTribesAr: ['القره لوس', 'الملكشاهية', 'ميشخاس', 'ورمزيار', 'الملخطاوي'],
    notableTribesEn: ['Qaralusi', 'Malakshahi', 'Mishkhas', 'Warmazyar', 'Malkhatawi'],
    fallbackArticleId: 'badra-jassan-zurbatiya-towns',
    matchKeywords: ['بدرة', 'بادرايا', 'badra']
  },
  {
    id: 'settlement-jassan',
    nameAr: 'جصان (ناحية وقرى جصان)',
    nameEn: 'Jassan Town & Villages',
    country: 'iraq',
    regionAr: 'محافظة واسط — قضاء بدرة',
    regionEn: 'Wasit — Badra District',
    kind: 'village_town',
    coords: { lat: 32.9125, lng: 45.925 },
    zoneId: 'kut',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء الكوت (بدرة وجصان وزرباطية)',
    summaryAr:
      'بلدة تراثية فيلية جنوب غرب بدرة تشتهر بتلالها الأثرية وبساتينها، وشكّل الجصانيون ركيزة اجتماعية وثقافية بارزة في واسط وبغداد.',
    summaryEn:
      'Heritage Feyli town southwest of Badra known for its archaeological mounds and orchards, with deep family ties to Kut and Baghdad.',
    notableTribesAr: ['الجصانيون', 'ريزه وند', 'ورمزيار', 'الدوسان'],
    notableTribesEn: ['Jassani', 'Rizawand', 'Warmazyar', 'Dusan'],
    fallbackArticleId: 'badra-jassan-zurbatiya-towns',
    matchKeywords: ['جصان', 'jassan']
  },
  {
    id: 'settlement-zurbatiya',
    nameAr: 'زرباطية (ناحية وقرى زرباطية الحدودية)',
    nameEn: 'Zurbatiya Border Town & Villages',
    country: 'iraq',
    regionAr: 'محافظة واسط — الشريط الحدودي',
    regionEn: 'Wasit — Eastern Border',
    kind: 'village_town',
    coords: { lat: 33.1494, lng: 46.0469 },
    zoneId: 'kut',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء الكوت (بدرة وجصان وزرباطية)',
    summaryAr:
      'بلدة حدودية فيلية متاخمة لسهل مهران وبشتكوه، تُعدّ أحد أهم المعابر التاريخية للقوافل بين العراق وإيلام وتشتهر ببساتين التمور والقرى الريفية.',
    summaryEn:
      'Feyli border town adjacent to the Mehran plain and Pusht-i-Kuh, a historic caravan crossing renowned for its orchards and rural villages.',
    notableTribesAr: ['الزرباطيون', 'الملكشاهية', 'ميشخاس', 'القيتول'],
    notableTribesEn: ['Zurbati', 'Malakshahi', 'Mishkhas', 'Qaytul'],
    fallbackArticleId: 'badra-jassan-zurbatiya-towns',
    matchKeywords: ['زرباطية', 'زرباطيه', 'zurbatiya']
  },
  {
    id: 'settlement-baksaya',
    nameAr: 'قرى باكسايا (باقسايه) الحدودية',
    nameEn: 'Baksaya Border Villages',
    country: 'iraq',
    regionAr: 'محافظة واسط — شرق واسط',
    regionEn: 'Wasit — Eastern Borderlands',
    kind: 'village_town',
    coords: { lat: 32.875, lng: 46.235 },
    zoneId: 'kut',
    historicalEra: 'الحقبة العباسية',
    historicalAdminDivision: 'لواء الكوت (بدرة وجصان وزرباطية)',
    summaryAr:
      'موضع تاريخي وقرى فيلية قديمة ذكرها ياقوت الحموي مقترنة بـ«بادرايا»، وتقع على الامتداد الحدودي بين واسط وميسان ومهران.',
    summaryEn:
      'Ancient borderland locality and Feyli village belt recorded by Yaqut al-Hamawi alongside Badraya between Wasit and Mehran.',
    notableTribesAr: ['ميشخاس', 'ريزه وند', 'القره لوس'],
    notableTribesEn: ['Mishkhas', 'Rizawand', 'Qaralusi'],
    fallbackArticleId: 'badra-jassan-zurbatiya-towns',
    matchKeywords: ['باكسايا', 'باقسايه', 'baksaya']
  },
  {
    id: 'settlement-kut',
    nameAr: 'الكوت (محافظة واسط)',
    nameEn: 'Al-Kut (Wasit)',
    country: 'iraq',
    regionAr: 'محافظة واسط',
    regionEn: 'Wasit Governorate',
    kind: 'city',
    coords: { lat: 32.5128, lng: 45.8181 },
    zoneId: 'kut',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء الكوت (بدرة وجصان وزرباطية)',
    summaryAr:
      'مركز محافظة واسط على ضفاف دجلة، يضم ثقلاً سكانياً وتجارياً للكرد الفيليين وتمثل المحافظة اليوم مقعد الكوتا البرلماني المخصص للمكون الفيلي.',
    summaryEn:
      'Provincial capital of Wasit on the Tigris with a major Feyli civic and commercial population and Iraq’s parliamentary Feyli quota seat.',
    notableTribesAr: ['الملكشاهية', 'القيتول', 'ديركوند', 'سوره مري', 'بابي'],
    notableTribesEn: ['Malakshahi', 'Qaytul', 'Dirikwand', 'Suramiri', 'Babi'],
    fallbackArticleId: 'feyli-geography-distribution',
    matchKeywords: ['الكوت', 'واسط', 'الصويرة', 'الحي', 'النعمانية']
  },
  {
    id: 'settlement-sheikh-saad',
    nameAr: 'شيخ سعد وقرى شرق دجلة',
    nameEn: 'Sheikh Saad & East Tigris Villages',
    country: 'iraq',
    regionAr: 'محافظة واسط — شرق الكوت',
    regionEn: 'Wasit — East of Kut',
    kind: 'village_town',
    coords: { lat: 32.567, lng: 46.275 },
    zoneId: 'kut',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء الكوت (بدرة وجصان وزرباطية)',
    summaryAr:
      'ناحية وقرى نهرية وحدودية تصل بين الكوت وعلي الغربي، شهدت استقراراً تاريخياً لعشائر فيلية زراعية ورعوية متاخمة لسهول إيلام.',
    summaryEn:
      'Riverine town and rural villages linking Kut with Ali al-Gharbi, historically settled by Feyli farming and pastoralist clans.',
    notableTribesAr: ['بابي', 'ديركوند', 'الملكشاهية'],
    notableTribesEn: ['Babi', 'Dirikwand', 'Malakshahi'],
    fallbackArticleId: 'feyli-geography-distribution',
    matchKeywords: ['شيخ سعد', 'sheikh saad']
  },

  // ==================== MAYSAN & SOUTH IRAQ ====================
  {
    id: 'settlement-ali-al-gharbi',
    nameAr: 'علي الغربي (البلدة والقرى الحدودية)',
    nameEn: 'Ali al-Gharbi',
    country: 'iraq',
    regionAr: 'محافظة ميسان',
    regionEn: 'Maysan Governorate',
    kind: 'village_town',
    coords: { lat: 32.4622, lng: 46.6872 },
    zoneId: 'amara',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'لواء العمارة (علي الغربي والشرقي)',
    summaryAr:
      'بلدة تاريخية على دجلة في شمال ميسان متاخمة لدهلران وبشتكوه؛ استقر فيها آخر ولاة بشتكوه (غلام رضا خان فيلي) وترتبط بعلاقات مصاهرة وتداخل عشائري عريق.',
    summaryEn:
      'Historic Tigris town in northern Maysan bordering Dehloran and Pusht-i-Kuh, where the last Wali of Pusht-i-Kuh (Ghulam Reza Khan) settled.',
    notableTribesAr: ['كورد علي', 'الملكشاهية', 'بابي', 'اللر'],
    notableTribesEn: ['Kord Ali', 'Malakshahi', 'Babi', 'Lur'],
    fallbackArticleId: 'ghulam-reza-khan-feyli',
    matchKeywords: ['علي الغربي', 'ali al-gharbi']
  },
  {
    id: 'settlement-ali-al-sharqi',
    nameAr: 'علي الشرقي والكميت',
    nameEn: 'Ali al-Sharqi & Al-Kumayt',
    country: 'iraq',
    regionAr: 'محافظة ميسان',
    regionEn: 'Maysan Governorate',
    kind: 'village_town',
    coords: { lat: 32.1156, lng: 46.7428 },
    zoneId: 'amara',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء العمارة (علي الغربي والشرقي)',
    summaryAr:
      'بلدتان وقرى زراعية شرق دجلة في ميسان، تضم تجمعات فيلية تاريخية من فروع كورد علي وسوره مري واللك واللر.',
    summaryEn:
      'Agricultural towns and villages along the Tigris in Maysan with longstanding Feyli lineages including Kord Ali, Suramiri, and Lak.',
    notableTribesAr: ['كورد علي', 'سوره مري', 'اللك', 'بابي'],
    notableTribesEn: ['Kord Ali', 'Suramiri', 'Lak', 'Babi'],
    fallbackArticleId: 'shohan-kordali-khezel-tribes',
    matchKeywords: ['علي الشرقي', 'الكميت']
  },
  {
    id: 'settlement-amara',
    nameAr: 'العمارة (مركز ميسان)',
    nameEn: 'Al-Amarah (Maysan)',
    country: 'iraq',
    regionAr: 'محافظة ميسان',
    regionEn: 'Maysan Governorate',
    kind: 'city',
    coords: { lat: 31.8356, lng: 47.1447 },
    zoneId: 'amara',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'لواء العمارة (علي الغربي والشرقي)',
    summaryAr:
      'مدينة العمارة التجارية على نهر دجلة، استقبلت منذ القرن التاسع عشر هجرات تجارية وعشائرية فيلية نشطت في الأسواق والملاحة النهرية.',
    summaryEn:
      'River-port city on the Tigris that received Feyli mercantile and tribal communities active in regional trade since the 19th century.',
    notableTribesAr: ['الملكشاهية', 'بابي', 'كورد علي', 'اللر'],
    notableTribesEn: ['Malakshahi', 'Babi', 'Kord Ali', 'Lur'],
    fallbackArticleId: 'feyli-geography-distribution',
    matchKeywords: ['العمارة', 'ميسان', 'amarah']
  },
  {
    id: 'settlement-basra',
    nameAr: 'البصرة (الميناء والتجارة الفيلية)',
    nameEn: 'Basra',
    country: 'iraq',
    regionAr: 'محافظة البصرة',
    regionEn: 'Basra Governorate',
    kind: 'city',
    coords: { lat: 30.5085, lng: 47.7804 },
    zoneId: 'basra',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء العمارة (علي الغربي والشرقي)',
    summaryAr:
      'ارتبط الوجود الفيلي في البصرة بحركة الميناء والتجارة الخارجية والزراعة مع اندماج مدني وثقافي واسع في جنوب العراق.',
    summaryEn:
      'Southern Iraq’s maritime gateway where Feyli families became deeply rooted in port commerce, trade networks, and urban civic life.',
    notableTribesAr: ['الملكشاهية', 'اللك', 'ديركوند', 'سوره مري'],
    notableTribesEn: ['Malakshahi', 'Lak', 'Dirikwand', 'Suramiri'],
    fallbackArticleId: 'feyli-regional-urban-groups',
    matchKeywords: ['البصرة', 'basra']
  },
  {
    id: 'settlement-najaf-karbala',
    nameAr: 'النجف وكربلاء والحلة (الفرات الأوسط)',
    nameEn: 'Najaf, Karbala & Hillah (Mid-Euphrates)',
    country: 'iraq',
    regionAr: 'الفرات الأوسط',
    regionEn: 'Mid-Euphrates',
    kind: 'city',
    coords: { lat: 32.028, lng: 44.346 },
    zoneId: 'baghdad',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'ولاية بغداد العثمانية',
    summaryAr:
      'حضور تاريخي وعلمي وتجاري للأسر الفيلية في مدن الفرات الأوسط (النجف والكوفة وكربلاء والحلة والديوانية) بجوار الحوزات العلمية والأسواق.',
    summaryEn:
      'Historic scholarly and mercantile presence of Feyli families across Najaf, Kufa, Karbala, Hillah, and Diwaniyah.',
    notableTribesAr: ['الكرد (الديوانية)', 'ديناروني', 'سوره مري', 'الملكشاهية'],
    notableTribesEn: ['Diwaniyah Kurds', 'Dinarwand', 'Suramiri', 'Malakshahi'],
    fallbackArticleId: 'feyli-regional-urban-groups',
    matchKeywords: ['النجف', 'كربلاء', 'الكوفة', 'الديوانية', 'الحلة']
  },
  {
    id: 'settlement-sulaymaniyah-tuz',
    nameAr: 'السليمانية وحلبجة وطوزخورماتو',
    nameEn: 'Sulaymaniyah, Halabja & Tuz Khurmatu',
    country: 'iraq',
    regionAr: 'إقليم كردستان وكركوك وصلاح الدين',
    regionEn: 'Kurdistan Region & Kirkuk',
    kind: 'city',
    coords: { lat: 35.5613, lng: 45.4309 },
    zoneId: 'kirkuk',
    historicalEra: 'القرن العشرين',
    historicalAdminDivision: 'لواء ديالى (خانقين ومندلي وقزانية)',
    summaryAr:
      'امتدادات تاريخية ومناطق عودة واستقرار للأسر الفيلية في إقليم كردستان وكركوك وطوزخورماتو مع تواصل ثقافي وسياسي مشترك.',
    summaryEn:
      'Northern extension and contemporary communities of Feyli families across Sulaymaniyah, Halabja, Erbil, Kirkuk, and Tuz Khurmatu.',
    notableTribesAr: ['الملكشاهية', 'الكلهور', 'اللك', 'الشوهان', 'القيتول'],
    notableTribesEn: ['Malakshahi', 'Kalhor', 'Lak', 'Shohan', 'Qaytul'],
    fallbackArticleId: 'feyli-geography-distribution',
    matchKeywords: ['السليمانية', 'حلبجة', 'طوزخورماتو', 'أربيل', 'كركوك']
  },

  // ==================== IRAN — ILAM / PUSHT-I-KUH ====================
  {
    id: 'settlement-ilam',
    nameAr: 'إيلام (حسين آباد / قلب بشتكوه)',
    nameEn: 'Ilam (Historic Pusht-i-Kuh Capital)',
    country: 'iran',
    regionAr: 'محافظة إيلام — بشتكوه',
    regionEn: 'Ilam Province — Pusht-i-Kuh',
    kind: 'city',
    coords: { lat: 33.6374, lng: 46.4227 },
    zoneId: 'pushtikuh',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    summaryAr:
      'عاصمة إقليم بشتكوه التاريخي ومقر قلعة والي إيلام (1908م)؛ المركز اللغوي والأدبي الأبرز للهجة الكردية الفيلية وفن الهوره في زاغروس.',
    summaryEn:
      'Heartland of historic Pusht-i-Kuh and home to the 1908 Wali Fortress; the cultural and linguistic capital of Southern Kurdish (Feyli) heritage.',
    notableTribesAr: ['القبائل الإيلامية السبع', 'الأركوازي', 'الملكشاهية', 'الخزل'],
    notableTribesEn: ['Seven Ilami Tribes', 'Arkawazi', 'Malakshahi', 'Khezel'],
    fallbackArticleId: 'ilam-historical-heartland',
    matchKeywords: ['إيلام', 'ايلام', 'بشتكوه', 'ده بالا', 'حسين آباد', 'ilam']
  },
  {
    id: 'settlement-malekshahi',
    nameAr: 'ملكشاهي (أركواز ملكشاهي وقراها)',
    nameEn: 'Malekshahi (Arkawaz & Villages)',
    country: 'iran',
    regionAr: 'محافظة إيلام — بشتكوه',
    regionEn: 'Ilam Province — Pusht-i-Kuh',
    kind: 'village_town',
    coords: { lat: 33.3828, lng: 46.5964 },
    zoneId: 'pushtikuh',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    summaryAr:
      'الموطن التاريخي الأبرز لقبيلة الملكشاهية الكبرى ومئات القرى الجبلية عند سفوح كبيركوه، وترتبط بفروعها الممتدة في خانقين وبدرة وبغداد.',
    summaryEn:
      'Ancestral heartland of the Malakshahi confederation and mountain villages along Kabir Kuh, linked to branches in Khanaqin, Badra, and Baghdad.',
    notableTribesAr: ['الملكشاهية', 'الأركوازي'],
    notableTribesEn: ['Malakshahi', 'Arkawazi'],
    fallbackArticleId: 'malakshahi-tribe',
    matchKeywords: ['ملكشاهي', 'أركواز ملكشاهي', 'malekshahi']
  },
  {
    id: 'settlement-mehran',
    nameAr: 'مهران (سهل مهران وقراه الحدودية)',
    nameEn: 'Mehran Border Plain & Villages',
    country: 'iran',
    regionAr: 'محافظة إيلام — الحدود العراقية',
    regionEn: 'Ilam — Border Plain',
    kind: 'village_town',
    coords: { lat: 33.1221, lng: 46.1646 },
    zoneId: 'pushtikuh',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    summaryAr:
      'مدينة وسهل حدودي مقابل زرباطية وبدرة مباشرة، كانت المشتى التاريخي لولاة بشتكوه وبوابة التواصل الزراعي والعشائري بين إيلام وواسط.',
    summaryEn:
      'Border town and fertile plain directly facing Zurbatiya and Badra; historic winter quarters of Pusht-i-Kuh rulers and key Iraq–Ilam gateway.',
    notableTribesAr: ['الشوهان', 'الملكشاهية', 'الأركوازي', 'ميشخاس'],
    notableTribesEn: ['Shohan', 'Malakshahi', 'Arkawazi', 'Mishkhas'],
    fallbackArticleId: 'pushtkuh-ilam-region',
    matchKeywords: ['مهران', 'سهل مهران', 'mehran']
  },
  {
    id: 'settlement-dehloran',
    nameAr: 'دهلران (البلدة والقرى الجنوبية لإيلام)',
    nameEn: 'Dehloran Town & Villages',
    country: 'iran',
    regionAr: 'محافظة إيلام — جنوب بشتكوه',
    regionEn: 'Ilam — South Pusht-i-Kuh',
    kind: 'village_town',
    coords: { lat: 32.6941, lng: 47.2678 },
    zoneId: 'pushtikuh',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    summaryAr:
      'حاضرة جنوب إيلام المتاخمة لمحافظة ميسان وعلي الغربي؛ موطن تاريخي لقبائل الكورد علي واللر الفيليين وتشتهر بينابيعها الكبريتية وآثارها العيلامية.',
    summaryEn:
      'Southern Ilam town facing Maysan and Ali al-Gharbi, historic homeland of Kord Ali and Feyli clans near ancient Elamite sites.',
    notableTribesAr: ['كورد علي', 'الديناروند', 'الشوهان'],
    notableTribesEn: ['Kord Ali', 'Dinarwand', 'Shohan'],
    fallbackArticleId: 'shohan-kordali-khezel-tribes',
    matchKeywords: ['دهلران', 'dehloran']
  },
  {
    id: 'settlement-abdanan',
    nameAr: 'آبدانان ودرة شهر (قرى سفوح كبيركوه)',
    nameEn: 'Abdanan & Darreh Shahr',
    country: 'iran',
    regionAr: 'محافظة إيلام — شرق كبيركوه',
    regionEn: 'Ilam — Kabir Kuh Foothills',
    kind: 'village_town',
    coords: { lat: 32.9926, lng: 47.4198 },
    zoneId: 'pushtikuh',
    historicalEra: 'العصور القديمة (عيلام وكاشي وماسبذان)',
    historicalAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    summaryAr:
      'بلدات وقرى جبلية عريقة عند سفوح كبيركوه تضم آثار «مادكتو» العيلامية والمدينة الساسانية في درة شهر وموطناً لقبائل الكورد علي واللك واللر.',
    summaryEn:
      'Mountain towns along Kabir Kuh housing ancient Elamite Madaktu and Sasanian Darreh Shahr ruins alongside vibrant Feyli villages.',
    notableTribesAr: ['كورد علي', 'اللك', 'الديناروند'],
    notableTribesEn: ['Kord Ali', 'Lak', 'Dinarwand'],
    fallbackArticleId: 'pushtkuh-ilam-region',
    matchKeywords: ['آبدانان', 'ابدانان', 'درة شهر', 'دره شهر', 'abdanan']
  },
  {
    id: 'settlement-eyvan-chavar',
    nameAr: 'إيوان غرب وتشوار (چوار) — ديار الأركوازي والكلهور',
    nameEn: 'Eyvan-e Gharb & Chavar',
    country: 'iran',
    regionAr: 'محافظة إيلام — شمال بشتكوه',
    regionEn: 'Ilam — North Pusht-i-Kuh',
    kind: 'village_town',
    coords: { lat: 33.8272, lng: 46.3097 },
    zoneId: 'pushtikuh',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم بشتكوه (لرستان الصغرى / إيلام)',
    summaryAr:
      'بلدتان وقرى فيلية شمال مدينة إيلام قرب الحدود مع مندلي وخانقين، وتُعدّ تشوار (باوه يال) مسقط رأس الشاعر الكلاسيكي غلام رضا خان أركوازي.',
    summaryEn:
      'Feyli towns and villages north of Ilam near Mandali and Khanaqin; Chavar is celebrated as the birthplace of classical poet Ghulam Reza Khan Arkawazi.',
    notableTribesAr: ['الأركوازي', 'الكلهور', 'بولي'],
    notableTribesEn: ['Arkawazi', 'Kalhor', 'Boli'],
    fallbackArticleId: 'ghulam-reza-arkawazi',
    matchKeywords: ['إيوان', 'ايوان', 'تشوار', 'چوار', 'شيروان چرداول']
  },

  // ==================== IRAN — KERMANSHAH & LORESTAN ====================
  {
    id: 'settlement-qasr-shirin',
    nameAr: 'قصر شيرين (بوابة خانقين–كرمانشاه)',
    nameEn: 'Qasr-e Shirin',
    country: 'iran',
    regionAr: 'محافظة كرمانشاه',
    regionEn: 'Kermanshah Province',
    kind: 'village_town',
    coords: { lat: 34.5156, lng: 45.5791 },
    zoneId: 'kermanshah',
    historicalEra: 'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
    historicalAdminDivision: 'إقليم كرمانشاه (ديار الكلهور وزاغروس)',
    summaryAr:
      'مدينة حدودية متصلة عضوياً بخانقين عبر نهر الوند، تشكّل معبراً تاريخياً لقبائل الكلهور والأركوازي وسنجابي بين العراق وغرب إيران.',
    summaryEn:
      'Border town organically linked to Khanaqin along the Alwand River and a historic corridor of the Kalhor and Arkawazi tribes.',
    notableTribesAr: ['الكلهور', 'الأركوازي', 'سنجابي'],
    notableTribesEn: ['Kalhor', 'Arkawazi', 'Sanjabi'],
    fallbackArticleId: 'kalhor-tribe',
    matchKeywords: ['قصر شيرين', 'qasr-e shirin']
  },
  {
    id: 'settlement-islamabad-kermanshah',
    nameAr: 'إسلام آباد غرب (شاباد) وماهيدشت وكرند',
    nameEn: 'Eslamabad-e Gharb, Mahidasht & Kerend',
    country: 'iran',
    regionAr: 'محافظة كرمانشاه',
    regionEn: 'Kermanshah Province',
    kind: 'city',
    coords: { lat: 34.1094, lng: 46.5275 },
    zoneId: 'kermanshah',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم كرمانشاه (ديار الكلهور وزاغروس)',
    summaryAr:
      'قلب ديار قبيلة الكلهور الكردية الجنوبية في كرمانشاه بامتداداتها القروية في ماهيدشت وكرند وهليلان، والمتداخلة لغوياً وعشائرياً مع الفيليين.',
    summaryEn:
      'Heartland of the Southern Kurdish Kalhor confederation across Eslamabad-e Gharb, Mahidasht, and Kerend, sharing deep linguistic and tribal bonds with Feylis.',
    notableTribesAr: ['الكلهور', 'الأركوازي', 'الخزل'],
    notableTribesEn: ['Kalhor', 'Arkawazi', 'Khezel'],
    fallbackArticleId: 'kalhor-tribe',
    matchKeywords: ['إسلام آباد', 'كرمانشاه', 'ماهيدشت', 'كرند', 'هليلان']
  },
  {
    id: 'settlement-khorramabad',
    nameAr: 'خرم آباد (عاصمة بيشكوه ولرستان)',
    nameEn: 'Khorramabad (Historic Pish-i-Kuh)',
    country: 'iran',
    regionAr: 'محافظة لرستان — بيشكوه',
    regionEn: 'Lorestan Province — Pish-i-Kuh',
    kind: 'city',
    coords: { lat: 33.4878, lng: 48.3558 },
    zoneId: 'pishikuh',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم بيشكوه (لرستان الكبرى / خرم آباد)',
    summaryAr:
      'العاصمة التاريخية لأتابكة لرستان الصغرى وولاة الفيليين في بيشكوه وموطن قلعة فلك الأفلاك؛ امتدت منها التسمية الإدارية التاريخية لـ«لرستان الفيلية».',
    summaryEn:
      'Historic capital of Lesser Luristan and Pish-i-Kuh home to Falak-ol-Aflak Castle, where the Feyli governors ruled for centuries.',
    notableTribesAr: ['اللر الفيليون', 'اللك', 'ديركوند', 'سگوند'],
    notableTribesEn: ['Feyli Lurs', 'Lak', 'Dirikwand', 'Sagvand'],
    fallbackArticleId: 'feyli-origin-and-history',
    matchKeywords: ['خرم آباد', 'لرستان', 'بيشكوه', 'khorramabad']
  },
  {
    id: 'settlement-kuhdasht-delfan',
    nameAr: 'كوهدشت ودلفان والشتر (قرى وديار اللك)',
    nameEn: 'Kuhdasht, Delfan & Aleshtar (Lak Villages)',
    country: 'iran',
    regionAr: 'محافظة لرستان — بيشكوه',
    regionEn: 'Lorestan Province — Pish-i-Kuh',
    kind: 'village_town',
    coords: { lat: 33.535, lng: 47.6061 },
    zoneId: 'pishikuh',
    historicalEra: 'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
    historicalAdminDivision: 'إقليم بيشكوه (لرستان الكبرى / خرم آباد)',
    summaryAr:
      'مجموعة بلدات وقرى جبلية غرب لرستان بين إيلام وخرم آباد، تمثل موطن قبائل اللك واللر التي اندرجت تاريخياً تحت ولاية الفيليين.',
    summaryEn:
      'Western Lorestan towns and villages situated between Ilam and Khorramabad, historic home of Lak and Lur communities under the Feyli Walis.',
    notableTribesAr: ['اللك', 'دلفان', 'طرحان', 'ديركوند'],
    notableTribesEn: ['Lak', 'Delfan', 'Tarhan', 'Dirikwand'],
    fallbackArticleId: 'feyli-clans-geo-report',
    matchKeywords: ['كوهدشت', 'دلفان', 'الشتر', 'بروجرد']
  }
];

function inferSettlementKind(article: Article): SettlementKind {
  const haystack = normalizeMatchText(
    [article.name, article.subtitle, ...(article.subcategories ?? []), ...article.categories].join(' ')
  );
  if (
    haystack.includes('سوق') ||
    haystack.includes('محله') ||
    haystack.includes('عقد') ||
    haystack.includes('معلم') ||
    haystack.includes('قلعه') ||
    haystack.includes('احياء')
  ) {
    return 'quarter_landmark';
  }
  if (
    haystack.includes('قريه') ||
    haystack.includes('قري') ||
    haystack.includes('ناحيه') ||
    haystack.includes('بلده') ||
    haystack.includes('قصبه') ||
    haystack.includes('قزانيه') ||
    haystack.includes('جصان') ||
    haystack.includes('زرباطيه')
  ) {
    return 'village_town';
  }
  return 'city';
}

function inferCountryFromProfile(profile: ResolvedPlaceGeoProfile, article: Article): SettlementCountry {
  if (
    profile.zoneId === 'pushtikuh' ||
    profile.zoneId === 'pishikuh' ||
    profile.zoneId === 'kermanshah'
  ) {
    return 'iran';
  }
  const haystack = normalizeMatchText(
    [article.name, article.administrativeRegion ?? '', article.geographicLocation ?? ''].join(' ')
  );
  if (
    haystack.includes('ايران') ||
    haystack.includes('ايلام') ||
    haystack.includes('بشتكوه') ||
    haystack.includes('كرمانشاه') ||
    haystack.includes('لرستان')
  ) {
    return 'iran';
  }
  return 'iraq';
}

/**
 * Merges live Firestore place articles with the curated Feyli cities & villages gazetteer.
 * Guarantees that:
 * 1) Every standalone Place article in the database appears on the Leaflet map linked directly to itself.
 * 2) Every curated Feyli city, town, village, and historic quarter appears on the map and links to its
 *    exact matching dedicated article (if one exists) or its documented regional article.
 */
export function buildFeyliMapLocations(articles: Article[]): FeyliMapLocation[] {
  const articleById = new Map<string, Article>();
  for (const art of articles) {
    articleById.set(art.id, art);
  }

  const placeArticles = articles.filter((art) => isPlacePortalArticle(art));
  const resolvedPlaceProfiles = placeArticles.map((art) => ({
    article: art,
    profile: resolvePlaceGeoProfile(art)
  }));

  // Track which standalone place articles are already matched directly as the primary article of a curated point
  const matchedStandaloneIds = new Set<string>();
  const locations: FeyliMapLocation[] = [];

  for (const item of CURATED_FEYLI_SETTLEMENTS) {
    // Try to find a dedicated standalone article in the encyclopedia matching this city/village
    const normalizedKeywords = item.matchKeywords.map(normalizeMatchText).filter(Boolean);
    let dedicatedMatch: { article: Article; profile: ResolvedPlaceGeoProfile } | undefined;

    for (const candidate of resolvedPlaceProfiles) {
      const candidateTitle = normalizeMatchText(candidate.article.name);
      const isExactOrStrongTitleMatch = normalizedKeywords.some((kw) => {
        if (kw.length < 3) return false;
        return candidateTitle === kw || candidateTitle.startsWith(kw) || candidateTitle.includes(kw);
      });

      if (isExactOrStrongTitleMatch) {
        // Avoid mapping a multi-city aggregate article like "خانقين ومندلي وبدرة" to two different cities as "dedicated"
        const isAggregate =
          candidate.article.id === 'khanaqin-mandali-places' ||
          candidate.article.id === 'feyli-geography-distribution';
        if (!isAggregate || item.id === 'settlement-khanaqin') {
          dedicatedMatch = candidate;
          break;
        }
      }
    }

    // Resolve final target article (always guaranteed to exist if present in encyclopedia)
    const fallbackArticle =
      articleById.get(item.fallbackArticleId) ??
      articleById.get('feyli-geography-distribution') ??
      placeArticles[0] ??
      articles[0];

    const linkedArticle = dedicatedMatch?.article ?? fallbackArticle;
    if (!linkedArticle) continue;

    if (dedicatedMatch) {
      matchedStandaloneIds.add(dedicatedMatch.article.id);
    }

    const useProfile = dedicatedMatch?.profile;
    const coords =
      useProfile && useProfile.hasExplicitCoordinates ? useProfile.coords : item.coords;

    locations.push({
      id: item.id,
      articleId: linkedArticle.id,
      hasDedicatedArticle: Boolean(dedicatedMatch),
      linkedArticleTitle: linkedArticle.name,
      nameAr: item.nameAr,
      nameEn: item.nameEn,
      country: item.country,
      regionAr: item.regionAr,
      regionEn: item.regionEn,
      kind: item.kind,
      coords,
      coordinatesText: formatCoordsLabel(coords.lat, coords.lng),
      zoneId: useProfile?.zoneId ?? item.zoneId,
      historicalEra: useProfile?.hasExplicitEra ? useProfile.historicalEra : item.historicalEra,
      historicalAdminDivision: useProfile?.hasExplicitAdminDivision
        ? useProfile.historicalAdminDivision
        : item.historicalAdminDivision,
      summaryAr: item.summaryAr,
      summaryEn: item.summaryEn,
      notableTribesAr: item.notableTribesAr,
      notableTribesEn: item.notableTribesEn,
      openStreetMapUrl: buildOsmUrl(coords.lat, coords.lng),
      coordinateSource: useProfile?.hasExplicitCoordinates
        ? useProfile.coordinateSource === 'database'
          ? 'database'
          : 'infobox'
        : 'gazetteer',
      articleProfile: useProfile
    });
  }

  // Append any additional standalone Place articles from Firestore that weren't covered above
  // (e.g., newly authored city/village articles created by admins or the AI article agent!)
  for (const { article, profile } of resolvedPlaceProfiles) {
    if (matchedStandaloneIds.has(article.id)) continue;
    // Skip the global geographic overview article as a pin so it doesn't clutter the center of Iraq
    if (article.id === 'feyli-geography-distribution') continue;

    const country = inferCountryFromProfile(profile, article);
    const kind = inferSettlementKind(article);
    const regionLabel =
      article.administrativeRegion?.trim() ||
      article.geographicLocation?.trim() ||
      profile.historicalAdminDivision;

    const locEn = getLocalizedArticle(article, 'en');
    locations.push({
      id: `article-${article.id}`,
      articleId: article.id,
      hasDedicatedArticle: true,
      linkedArticleTitle: article.name,
      nameAr: article.name,
      nameEn: locEn.name || article.name,
      country,
      regionAr: regionLabel,
      regionEn: regionLabel,
      kind,
      coords: profile.coords,
      coordinatesText: profile.coordinatesText,
      zoneId: profile.zoneId,
      historicalEra: profile.historicalEra,
      historicalAdminDivision: profile.historicalAdminDivision,
      summaryAr: article.summary || article.subtitle || '',
      summaryEn: locEn.summary || locEn.subtitle || article.summary || '',
      notableTribesAr: article.relatedClans
        ? article.relatedClans
            .split(/[،,·]/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 5)
        : [],
      notableTribesEn: [],
      openStreetMapUrl: profile.openStreetMapUrl,
      coordinateSource:
        profile.coordinateSource === 'database'
          ? 'database'
          : profile.coordinateSource === 'infobox'
            ? 'infobox'
            : 'gazetteer',
      articleProfile: profile
    });
  }

  return locations;
}
