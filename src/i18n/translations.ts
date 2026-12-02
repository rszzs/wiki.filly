import { HeritageQuoteTheme, ProtectionLevel, WikiPortal } from '../types/encyclopedia';
import type { Language } from './LanguageContext';

export const PORTAL_EN_META: Record<
  WikiPortal,
  { shortLabel: string; description: string }
> = {
  'المقالات والدراسات': {
    shortLabel: 'Articles & Studies',
    description:
      'General history, arts & culture, intangible folklore, and socio-economic studies of Feyli Kurds'
  },
  'الشخصيات والأعلام': {
    shortLabel: 'Personalities & Figures',
    description:
      'Documented biographies of pioneers, scholars, historical leaders, poets, artists, and public figures'
  },
  'المدن والمعالم والأسواق': {
    shortLabel: 'Cities, Landmarks & Markets',
    description:
      'Historic cities, heritage bazaars, archaeological landmarks, and Zagros–Tigris geography across Iraq and Iran'
  },
  'العشائر والأنساب': {
    shortLabel: 'Tribes & Genealogy',
    description:
      'Interactive tribal map across countries and governorates, major clans, and traditional social structures'
  },
  'الوثائق والقرارات': {
    shortLabel: 'Documents & Decrees',
    description:
      'Archive of official records, laws & decrees (Decree 666), border treaties, and historical correspondence'
  },
  'بوابة الشهداء': {
    shortLabel: 'Martyrs Memorial',
    description:
      'Documenting symbols of sacrifice, victims of deportation and enforced disappearance, and collective memory'
  },
  'بوابة الفيديو والصور': {
    shortLabel: 'Photo & Video Archive',
    description:
      'Historical documentary photographs, archival footage, reports, and visual heritage galleries'
  },
  'الخط الزمني': {
    shortLabel: 'Historical Timeline',
    description:
      'Interactive chronological milestones spanning ancient, medieval, 20th-century, and contemporary eras'
  },
  'القاموس والأمثال': {
    shortLabel: 'Dictionary & Proverbs',
    description:
      'Interactive trilingual lexicon featuring 157 Southern Kurdish (Feyli) words across 14 semantic fields and 11 proverbs'
  }
};

export const SUBCATEGORY_EN_MAP: Record<string, string> = {
  'الكل': 'All',
  'التاريخ العام': 'General History',
  'الثقافة والفنون': 'Culture & Arts',
  'التراث الشعبي': 'Folklore & Heritage',
  'الاقتصاد والتجارة': 'Economy & Trade',
  'رواد ومفكرون': 'Pioneers & Thinkers',
  'شخصيات تاريخية': 'Historical Figures',
  'شعراء وأدباء': 'Poets & Writers',
  'فنانون ورياضيون': 'Artists & Athletes',
  'مدن تاريخية': 'Historic Cities',
  'أسواق تراثية': 'Heritage Markets',
  'معالم أثرية': 'Archaeological Landmarks',
  'الجغرافيا والحدود': 'Geography & Borders',
  'العراق': 'Iraq',
  'إيران': 'Iran',
  'الشتات والمهجر': 'Diaspora',
  'البنية الاجتماعية': 'Social Structure',
  'وثائق رسمية': 'Official Documents',
  'قرارات وقوانين': 'Decrees & Laws',
  'معاهدات ومراسلات': 'Treaties & Correspondence',
  'رموز الشهادة': 'Symbols of Martyrdom',
  'شهداء التهجير والتغييب': 'Deportation & Disappearance Martyrs',
  'شهداء الحركة الوطنية': 'National Movement Martyrs',
  'ذاكرة المقابر الجماعية': 'Mass Graves Memory',
  'صور تاريخية ووثائقية': 'Archival Photographs',
  'مقاطع فيديو وتقارير': 'Videos & Reports',
  'معرض المدن والمعالم': 'Cities & Landmarks Gallery',
  'التراث والفنون الشعبية': 'Heritage & Folk Arts',
  'الحقبة القديمة والوسيطة': 'Ancient & Medieval Era',
  'القرن العشرون': '20th Century',
  'العصر الحديث': 'Modern Era',
  'المفردات اللغوية': 'Core Vocabulary',
  'الأمثال والحكم': 'Proverbs & Wisdom',
  'المصطلحات التراثية': 'Heritage Terms'
};

export const CATEGORY_EN_MAP: Record<string, string> = {
  ...SUBCATEGORY_EN_MAP,
  'شخصيات وأعلام': 'Personalities & Figures',
  'الشخصيات والأعلام': 'Personalities & Figures',
  'المقالات والدراسات': 'Articles & Studies',
  'المدن والمعالم والأسواق': 'Cities & Landmarks',
  'العشائر والأنساب': 'Tribes & Clans',
  'الوثائق والقرارات': 'Documents & Decrees',
  'بوابة الشهداء': 'Martyrs Memorial',
  'بوابة الفيديو والصور': 'Photo & Video Archive',
  'الخط الزمني': 'Timeline',
  'القاموس والأمثال': 'Dictionary & Proverbs',
  'فنون وثقافة': 'Arts & Culture',
  'التراث الفيلي': 'Feyli Heritage',
  'الإبادة الجماعية': 'Feyli Genocide',
  'قرار 666': 'Decree 666',
  'التهجير': 'Forced Deportation',
  'التعريب': 'Arabization Policies',
  'المغيبون': 'The Disappeared',
  'السياسة': 'Politics',
  'أحداث تاريخية': 'Historical Events',
  'التاريخ والمجتمع': 'History & Society',
  'بغداد': 'Baghdad',
  'خانقين': 'Khanaqin',
  'مندلي': 'Mandali',
  'بدرة': 'Badra',
  'إيلام': 'Ilam',
  'بشتكوه': 'Pushtkuh',
  'ديالى': 'Diyala',
  'واسط': 'Wasit',
  'ميسان': 'Maysan',
  'كرمانشاه': 'Kermanshah',
  'كردستان': 'Kurdistan',
  'الأدب والشعر': 'Literature & Poetry',
  'الموسيقى': 'Music',
  'الصحافة والإعلام': 'Press & Media',
  'التجارة والاقتصاد': 'Trade & Economy',
  'القبائل والعشائر': 'Tribes & Clans',
  'اللغة الفيلية': 'Feyli Dialect',
  'المطبخ التراثي': 'Traditional Cuisine',
  'الأزياء التراثية': 'Traditional Attire'
};

export const HISTORICAL_ERA_EN_MAP: Record<string, string> = {
  'الكل': 'All Historical Eras',
  'حقبة ما قبل الإسلام': 'Pre-Islamic Era',
  'الحقبة العباسية': 'Abbasid Era',
  'حقبة ولاة لرستان وبشتكوه (1598–1929م)': 'Walis of Luristan & Pushtkuh Era (1598–1929)',
  'العهد العثماني وترسيم الحدود (القرن 16–1914م)': 'Ottoman Era & Border Demarcation (16th c.–1914)',
  'القرن العشرين': '20th Century',
  'العصر الحديث وإعادة الإعمار (بعد 2003م)': 'Modern Era & Reconstruction (Post-2003)',
  'تراث ثقافي غير مادي عريق': 'Ancient Intangible Cultural Heritage',
  'القرن العشرون والاعتراف القانوني بعد 2003': '20th Century & Post-2003 Legal Recognition'
};

export const ADMIN_DIVISION_EN_MAP: Record<string, string> = {
  'إقليم بشتكوه (لرستان الصغرى / إيلام)': 'Pushtkuh Region (Lesser Luristan / Ilam)',
  'إقليم بيشكوه (لرستان الكبرى)': 'Pishkuh Region (Greater Luristan)',
  'ولاية بغداد العثمانية': 'Ottoman Baghdad Vilayet',
  'لواء ديالى (قضاء خانقين ومندلي)': 'Diyala Liwa (Khanaqin & Mandali Districts)',
  'لواء الكوت (بدرة وجصان وزرباطية)': 'Kut Liwa (Badra, Jassan & Zurbatiya)',
  'لواء العمارة (علي الغربي والشرقي)': 'Amarah Liwa (Ali al-Gharbi & al-Sharqi)',
  'سنجق شهرزور وكركوك': 'Shahrizor & Kirkuk Sanjak',
  'إيالة كرمانشاه التاريخية': 'Historic Kermanshah Province',
  'لواء البصرة والفرات الأوسط': 'Basra & Middle Euphrates',
  'مناطق الشتات والمهجر': 'Diaspora Communities'
};

export const DICTIONARY_CATEGORY_EN_MAP: Record<string, string> = {
  family: 'Family & People',
  time: 'Time & Seasons',
  nature: 'Nature & Universe',
  home: 'Home & Daily Life',
  body: 'Human Body',
  adjectives: 'Adjectives & Emotions',
  phrases: 'Greetings & Daily Phrases',
  numbers: 'Numbers',
  verbs: 'Common Verbs',
  food: 'Traditional Cuisine & Food',
  heritage_clothing: 'Heritage Attire & Folklore',
  colors: 'Colors',
  market_shopping: 'Market & Trade',
  school_transport: 'School & Transport'
};

export const QUOTE_THEME_EN_MAP: Record<HeritageQuoteTheme, string> = {
  'أدب وشعر': 'Literature & Poetry',
  'أمثال وحكم': 'Proverbs & Wisdom',
  'ذاكرة وتاريخ': 'Memory & History',
  'قيم ومجتمع': 'Values & Society',
  'هوره وموسيقى': 'Horeh & Music'
};

export const PROTECTION_LEVEL_EN_MAP: Record<ProtectionLevel, string> = {
  'semi-protected': 'Semi-protected (Peer Reviewed)',
  'strict-review': 'Strictly Protected (Archival Verification)',
  open: 'Open Contribution'
};

export const INFOBOX_LABEL_EN_MAP: Record<string, string> = {
  'البوابة': 'Portal',
  'نوع المقال': 'Article Type',
  'الاسم الكامل': 'Full Name',
  'الولادة والوفاة': 'Lifespan',
  'تاريخ الميلاد': 'Born',
  'تاريخ الوفاة': 'Died',
  'محل الميلاد': 'Birthplace',
  'المجال': 'Field',
  'سنوات النشاط': 'Active Years',
  'أبرز الأعمال': 'Notable Works',
  'الانتماء العشائري': 'Tribal Affiliation',
  'الموقع الجغرافي': 'Geographic Location',
  'المنطقة الإدارية': 'Administrative Region',
  'الدولة': 'Country',
  'الإحداثيات': 'Coordinates',
  'الحقبة التاريخية': 'Historical Era',
  'التقسيم الإداري التاريخي': 'Historical Division',
  'الموقع': 'Location',
  'التصنيف': 'Classification',
  'تاريخ الإصدار': 'Date Issued',
  'الجهة المصدرة': 'Issuing Authority',
  'آخر تحديث': 'Last Updated',
  'حالة التوثيق': 'Verification Status',
  'المساحة / الامتداد': 'Geographic Scope',
  'المعالم البارزة': 'Key Landmarks',
  'الأهمية القانونية': 'Legal Significance'
};

export function translatePortalLabel(portal: WikiPortal | 'الكل', lang: Language): string {
  if (lang === 'ar') return portal;
  if (portal === 'الكل') return 'All Portals';
  return PORTAL_EN_META[portal]?.shortLabel ?? portal;
}

export function translatePortalDescription(portal: WikiPortal, lang: Language, fallbackAr: string): string {
  if (lang === 'ar') return fallbackAr;
  return PORTAL_EN_META[portal]?.description ?? fallbackAr;
}

export function translateSubcategory(sub: string, lang: Language): string {
  if (lang === 'ar') return sub;
  return SUBCATEGORY_EN_MAP[sub] ?? CATEGORY_EN_MAP[sub] ?? sub;
}

export function translateCategory(cat: string, lang: Language): string {
  if (lang === 'ar') return cat;
  return CATEGORY_EN_MAP[cat] ?? cat;
}

export function translateHistoricalEra(era: string, lang: Language): string {
  if (lang === 'ar') return era;
  return HISTORICAL_ERA_EN_MAP[era] ?? era;
}

export function translateAdminDivision(div: string, lang: Language): string {
  if (lang === 'ar') return div;
  return ADMIN_DIVISION_EN_MAP[div] ?? div;
}

export function translateInfoboxLabel(label: string, lang: Language): string {
  if (lang === 'ar') return label;
  return INFOBOX_LABEL_EN_MAP[label.trim()] ?? label;
}

export function translateDictionaryCategory(catId: string, arTitle: string, lang: Language): string {
  if (lang === 'ar') return arTitle;
  return DICTIONARY_CATEGORY_EN_MAP[catId] ?? arTitle;
}

export function translateQuoteTheme(theme: HeritageQuoteTheme, lang: Language): string {
  if (lang === 'ar') return theme;
  return QUOTE_THEME_EN_MAP[theme] ?? theme;
}

export function translateProtectionLevel(level: ProtectionLevel, lang: Language): string {
  if (lang === 'ar') {
    if (level === 'strict-review') return 'حماية مشددة (تدقيق توثيقي)';
    if (level === 'semi-protected') return 'شبه محمية (مراجعة تحريرية)';
    return 'مفتوحة للمساهمة';
  }
  return PROTECTION_LEVEL_EN_MAP[level];
}

export function getSiteBrand(lang: Language, siteNameAr: string, siteSubtitleAr: string) {
  if (lang === 'en') {
    return {
      name: 'Wiki Feyli',
      subtitle: 'The Free Encyclopedia of Feyli Kurds'
    };
  }
  return {
    name: siteNameAr || 'ويكي فيلي',
    subtitle: siteSubtitleAr || 'الموسوعة الحرة للأكراد الفيليين'
  };
}

export interface HeaderTranslationStrings {
  logoLetter: string;
  sidebarMenuTitle: string;
  sidebarMenuAria: string;
  searchPlaceholder: string;
  searchAria: string;
  clearSearchAria: string;
  searchResultsAria: string;
  articlesSectionTitle: string;
  dictionarySectionTitle: string;
  noMatchPrefix: string;
  notPublishedHint: string;
  createArticlePrefix: string;
  switchLangLabel: string;
  switchLangAria: string;
  switchLangTitle: string;
  randomArticleLabel: string;
  randomArticleTitle: string;
  darkModeActiveLabel: string;
  darkModeInactiveLabel: string;
  darkModeDisableAria: string;
  darkModeEnableAria: string;
  darkModeDisableTitle: string;
  darkModeEnableTitle: string;
  newArticleLabel: string;
  newArticleTitle: string;
}

export interface UiTranslationBundle {
  siteName: string;
  siteSubtitle: string;
  header: HeaderTranslationStrings;
}

export const UI_TRANSLATIONS: Record<Language, UiTranslationBundle> = {
  ar: {
    siteName: 'ويكي فيلي',
    siteSubtitle: 'الموسوعة الحرة للأكراد الفيليين',
    header: {
      logoLetter: 'و',
      sidebarMenuTitle: 'القائمة الجانبية',
      sidebarMenuAria: 'فتح القائمة الجانبية',
      searchPlaceholder: 'ابحث في المقالات، الشهداء، العشائر، والقاموس الفيلي...',
      searchAria: 'ابحث في ويكي فيلي',
      clearSearchAria: 'مسح البحث',
      searchResultsAria: 'نتائج البحث الفوري',
      articlesSectionTitle: 'مقالات الموسوعة',
      dictionarySectionTitle: 'القاموس والأمثال الفيلية',
      noMatchPrefix: 'لا توجد صفحة مطابقة لعبارة',
      notPublishedHint: 'هل تقصد موضوعاً غير منشور بعد؟',
      createArticlePrefix: '+ أنشئ مقالة',
      switchLangLabel: 'EN',
      switchLangAria: 'التبديل إلى اللغة الإنجليزية',
      switchLangTitle: 'Switch to English (EN)',
      randomArticleLabel: 'مقالة عشوائية',
      randomArticleTitle: 'انتقل إلى مقالة عشوائية في الموسوعة',
      darkModeActiveLabel: 'الوضع الليلي',
      darkModeInactiveLabel: 'وضع القراءة الليلي',
      darkModeDisableAria: 'إيقاف وضع القراءة الليلي والعودة للوضع النهاري',
      darkModeEnableAria: 'تفعيل وضع القراءة الليلي',
      darkModeDisableTitle: 'وضع القراءة الليلي مفعّل — انقر للعودة للوضع النهاري',
      darkModeEnableTitle: 'تفعيل وضع القراءة الليلي (Dark Mode)',
      newArticleLabel: 'إضافة مقال جديد',
      newArticleTitle: 'إضافة مقال جديد في ويكي فيلي'
    }
  },
  en: {
    siteName: 'Wiki Feyli',
    siteSubtitle: 'The Free Encyclopedia of Feyli Kurds',
    header: {
      logoLetter: 'W',
      sidebarMenuTitle: 'Sidebar menu',
      sidebarMenuAria: 'Open navigation menu',
      searchPlaceholder: 'Search articles, clans, cities, decrees & Feyli dictionary...',
      searchAria: 'Search Wiki Feyli',
      clearSearchAria: 'Clear search',
      searchResultsAria: 'Instant search results',
      articlesSectionTitle: 'Encyclopedia Articles',
      dictionarySectionTitle: 'Feyli Dictionary & Proverbs',
      noMatchPrefix: 'No page matches',
      notPublishedHint: 'Looking for a topic not yet published?',
      createArticlePrefix: '+ Create',
      switchLangLabel: 'العربية',
      switchLangAria: 'Switch language to Arabic',
      switchLangTitle: 'التبديل إلى العربية (AR)',
      randomArticleLabel: 'Random',
      randomArticleTitle: 'Open a random encyclopedia article',
      darkModeActiveLabel: 'Dark',
      darkModeInactiveLabel: 'Night',
      darkModeDisableAria: 'Disable dark reading mode',
      darkModeEnableAria: 'Enable dark reading mode',
      darkModeDisableTitle: 'Dark mode active — click for light mode',
      darkModeEnableTitle: 'Enable Dark Mode',
      newArticleLabel: 'New Article',
      newArticleTitle: 'Create a new article in Wiki Feyli'
    }
  }
};

export function getUiTranslations(lang: Language): UiTranslationBundle {
  return UI_TRANSLATIONS[lang] ?? UI_TRANSLATIONS.ar;
}
