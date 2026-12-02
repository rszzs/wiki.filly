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

export const PORTAL_SDH_META: Record<
  WikiPortal,
  { shortLabel: string; description: string }
> = {
  'المقالات والدراسات': {
    shortLabel: 'وتارەیل و لێکۆڵینەوە',
    description:
      'مێژووی گشتی، هونەر و کلتوور، فۆلکلۆر و لێکۆڵینەوەیل کۆمەڵایەتی و ئابووری کوردەیل فیلی'
  },
  'الشخصيات والأعلام': {
    shortLabel: 'کەسایەتییەیل و ناودارەیل',
    description:
      'ژیاننامەی بەڵگەدار پیشەنگەیل، زانا و بیرمەندەیل، سەرکردە مێژووییەیل، شاعیرەیل و هونەرمەندەیل فیلی'
  },
  'المدن والمعالم والأسواق': {
    shortLabel: 'شارەیل و بازار و شوونەوارەیل',
    description:
      'شارە مێژووییەیل، بازارە کۆنەیل، شوونەوارەیل و جوگرافیای زاگرۆس و دیجلە لە عێراق و ئێران'
  },
  'العشائر والأنساب': {
    shortLabel: 'عەشیرەتەیل و ڕەچەڵەک',
    description:
      'نەخشەی عەشیرەتەیل و تیرەیل فیلی لە وڵاتەیل و پارێزگایل و پێکهاتەی کۆمەڵایەتی ڕەسەن'
  },
  'الوثائق والقرارات': {
    shortLabel: 'بەڵگەنامەیل و بڕیارەیل',
    description:
      'ئەرشیف بەڵگەنامەیل فەرمی، یاسا و بڕیارەیل (بڕیار ٦٦٦)، پەیماننامەیل سنووری و نامە مێژووییەیل'
  },
  'بوابة الشهداء': {
    shortLabel: 'دەروازەی شەهیدەیل',
    description:
      'تۆمارکردن هێمایل قوربانیدان، قوربانییەیل کۆچبەری زۆرەملێ و بێسەروشوێنەیل و یادەوەری گشتی'
  },
  'بوابة الفيديو والصور': {
    shortLabel: 'ئەرشیف وێنە و ڤیدیۆ',
    description:
      'وێنە مێژوویی و بەڵگەییەیل، ڤیدیۆیل ئەرشیفی، ڕاپۆرتەیل و گالەری کەلەپووری بینراو'
  },
  'الخط الزمني': {
    shortLabel: 'هێڵ زەمانی مێژوویی',
    description:
      'وێستگەیل گرنگ مێژوویی لە سەردەمی کۆن و ناوەندییەوە تا سەدەی بیستەم و سەردەمی هاوچەرخ'
  },
  'القاموس والأمثال': {
    shortLabel: 'فەرهەنگ و پەندەیل فیلی',
    description:
      'فەرهەنگی سێزمانەی زاراوەی کوردیی خوارگ (فیلی) لەگەڵ وشەیل، واتایان و پەندەیل پێشینان'
  }
};

export const SUBCATEGORY_SDH_MAP: Record<string, string> = {
  'الكل': 'گشتی',
  'التاريخ العام': 'مێژووی گشتی',
  'الثقافة والفنون': 'کلتوور و هونەر',
  'التراث الشعبي': 'کەلەپووری میللی',
  'الاقتصاد والتجارة': 'ئابووری و بازرگانی',
  'رواد ومفكرون': 'پیشەنگەیل و بیرمەندەیل',
  'شخصيات تاريخية': 'کەسایەتییە مێژووییەیل',
  'شعراء وأدباء': 'شاعیرەیل و نووسەرەیل',
  'فنانون ورياضيون': 'هونەرمەندەیل و وەرزشوانەیل',
  'مدن تاريخية': 'شارە مێژووییەیل',
  'أسواق تراثية': 'بازارە کۆنەیل',
  'معالم أثرية': 'شوونەوارە مێژووییەیل',
  'الجغرافيا والحدود': 'جوگرافیا و سنوورەیل',
  'العراق': 'عێراق',
  'إيران': 'ئێران',
  'الشتات والمهجر': 'هەندەران و تاراوگە',
  'البنية الاجتماعية': 'پێکهاتەی کۆمەڵایەتی',
  'وثائق رسمية': 'بەڵگەنامەیل فەرمی',
  'قرارات وقوانين': 'بڕیارەیل و یاسایل',
  'معاهدات ومراسلات': 'پەیماننامەیل و نامەیل',
  'رموز الشهادة': 'هێمایل شەهادەت',
  'شهداء التهجير والتغييب': 'شەهیدەیل کۆچبەری و بێسەروشوێنکردن',
  'شهداء الحركة الوطنية': 'شەهیدەیل بزووتنەوەی نیشتمانی',
  'ذاكرة المقابر الجماعية': 'یادەوەری گۆڕە بەکۆمەڵەیل',
  'صور تاريخية ووثائقية': 'وێنەیل مێژوویی و بەڵگەیی',
  'مقاطع فيديو وتقارير': 'ڤیدیۆیل و ڕاپۆرتەیل',
  'معرض المدن والمعالم': 'پێشانگای شارەیل و شوونەوارەیل',
  'التراث والفنون الشعبية': 'کەلەپوور و هونەری میللی',
  'الحقبة القديمة والوسيطة': 'سەردەمی کۆن و ناوەندی',
  'القرن العشرون': 'سەدەی بیستەم',
  'العصر الحديث': 'سەردەمی نوێ',
  'المفردات اللغوية': 'وشەیل زوان',
  'الأمثال والحكم': 'پەندەیل و وتەیل زانا',
  'المصطلحات التراثية': 'زاراوەیل کەلەپووری'
};

export const CATEGORY_SDH_MAP: Record<string, string> = {
  ...SUBCATEGORY_SDH_MAP,
  'شخصيات وأعلام': 'کەسایەتییەیل و ناودارەیل',
  'الشخصيات والأعلام': 'کەسایەتییەیل و ناودارەیل',
  'المقالات والدراسات': 'وتارەیل و لێکۆڵینەوە',
  'المدن والمعالم والأسواق': 'شارەیل و شوونەوارەیل',
  'العشائر والأنساب': 'عەشیرەتەیل و ڕەچەڵەک',
  'الوثائق والقرارات': 'بەڵگەنامەیل و بڕیارەیل',
  'بوابة الشهداء': 'دەروازەی شەهیدەیل',
  'بوابة الفيديو والصور': 'ئەرشیف وێنە و ڤیدیۆ',
  'الخط الزمني': 'هێڵ زەمانی',
  'القاموس والأمثال': 'فەرهەنگ و پەندەیل',
  'فنون وثقافة': 'هونەر و کلتوور',
  'التراث الفيلي': 'کەلەپووری فیلی',
  'الإبادة الجماعية': 'جینۆسایدی کوردەیل فیلی',
  'قرار 666': 'بڕیاری ٦٦٦',
  'التهجير': 'کۆچبەری زۆرەملێ',
  'التعريب': 'سیاسەتی بەعەرەبکردن',
  'المغيبون': 'بێسەروشوێنەیل',
  'السياسة': 'سیاسەت',
  'أحداث تاريخية': 'ڕووداوە مێژووییەیل',
  'التاريخ والمجتمع': 'مێژوو و کۆمەڵگا',
  'بغداد': 'بەغدا',
  'خانقين': 'خانەقین',
  'مندلي': 'مەندەلی',
  'بدرة': 'بەدرە',
  'إيلام': 'ئیلام',
  'بشتكوه': 'پشتکوو',
  'ديالى': 'دیالە',
  'واسط': 'واست',
  'ميسان': 'میسان',
  'كرمانشاه': 'کرماشان',
  'كردستان': 'کوردستان',
  'الأدب والشعر': 'ئەدەب و شێعر',
  'الموسيقى': 'مۆسیقا و هۆرە',
  'الصحافة والإعلام': 'ڕۆژنامەگەری و میدیا',
  'التجارة والاقتصاد': 'بازرگانی و ئابووری',
  'القبائل والعشائر': 'هۆزەیل و عەشیرەتەیل',
  'اللغة الفيلية': 'زوانی کوردیی فیلی',
  'المطبخ التراثي': 'خواردەمەنی ڕەسەن',
  'الأزياء التراثية': 'پۆشاک و جلوبەرگی ڕەسەن'
};

export const HISTORICAL_ERA_SDH_MAP: Record<string, string> = {
  'الكل': 'گشت سەردەمە مێژووییەیل',
  'حقبة ما قبل الإسلام': 'سەردەمی پێش ئیسلام',
  'الحقبة العباسية': 'سەردەمی عەباسی',
  'حقبة ولاة لرستان وبشتكوه (1598–1929م)': 'سەردەمی والییەیل لوڕستان و پشتکوو (١٥٩٨–١٩٢٩)',
  'العهد العثماني وترسيم الحدود (القرن 16–1914م)': 'سەردەمی عوسمانی و دیاریکردنی سنوورەیل (١٦–١٩١٤)',
  'القرن العشرين': 'سەدەی بیستەم',
  'العصر الحديث وإعادة الإعمار (بعد 2003م)': 'سەردەمی نوێ و ئاوەدانکردنەوە (دوای ٢٠٠٣)',
  'تراث ثقافي غير مادي عريق': 'کەلەپووری کلتووری ناماددی دێرین',
  'القرن العشرون والاعتراف القانوني بعد 2003': 'سەدەی بیستەم و دانپێدانانی یاسایی دوای ٢٠٠٣'
};

export const ADMIN_DIVISION_SDH_MAP: Record<string, string> = {
  'إقليم بشتكوه (لرستان الصغرى / إيلام)': 'هەرێمی پشتکوو (لوڕستانی بچووک / ئیلام)',
  'إقليم بيشكوه (لرستان الكبرى)': 'هەرێمی پیشکوو (لوڕستانی گەورە)',
  'ولاية بغداد العثمانية': 'ویلایەتی بەغدای عوسمانی',
  'لواء ديالى (قضاء خانقين ومندلي)': 'لیوای دیالە (قەزای خانەقین و مەندەلی)',
  'لواء الكوت (بدرة وجصان وزرباطية)': 'لیوای کووت (بەدرە و جەسان و زڕباتیە)',
  'لواء العمارة (علي الغربي والشرقي)': 'لیوای عەمارە (عەلی غەربی و شەرقی)',
  'سنجق شهرزور وكركوك': 'سەنجەقی شارەزوور و کەرکووک',
  'إيالة كرمانشاه التاريخية': 'ئەیالەتی مێژوویی کرماشان',
  'لواء البصرة والفرات الأوسط': 'لیوای بەسرە و فوراتی ناوەڕاست',
  'مناطق الشتات والمهجر': 'ناوچەیل تاراوگە و هەندەران'
};

export const DICTIONARY_CATEGORY_SDH_MAP: Record<string, string> = {
  family: 'خێزان و کەسەیل',
  time: 'وەخت و وەرزەیل',
  nature: 'سروشت و گەردوون',
  home: 'ماڵ و ژیانی ڕۆژانە',
  body: 'لەشی مرۆڤ',
  adjectives: 'ئاوەڵناوەیل و هەستەیل',
  phrases: 'سڵاو و دەستەواژەیل ڕۆژانە',
  numbers: 'ژمارەیل',
  verbs: 'فرمانەیل باو',
  food: 'خواردن و چێشت ڕەسەن',
  heritage_clothing: 'جلوبەرگ و کەلەپوور',
  colors: 'ڕەنگەیل',
  market_shopping: 'بازار و بازرگانی',
  school_transport: 'قوتابخانە و هاتوچۆ'
};

export const QUOTE_THEME_SDH_MAP: Record<HeritageQuoteTheme, string> = {
  'أدب وشعر': 'ئەدەب و شێعر',
  'أمثال وحكم': 'پەندەیل و حیکمەت',
  'ذاكرة وتاريخ': 'یادەوەری و مێژوو',
  'قيم ومجتمع': 'بەها و کۆمەڵگا',
  'هوره وموسيقى': 'هۆرە و مۆسیقا'
};

export const PROTECTION_LEVEL_SDH_MAP: Record<ProtectionLevel, string> = {
  'semi-protected': 'نیمچە پارێزراو (پێداچوونەوەی نووسەران)',
  'strict-review': 'پاراستنی توند (پشکنینی بەڵگەنامەیی)',
  open: 'کراوە ئەڕا بەشداریکردن'
};

export const INFOBOX_LABEL_SDH_MAP: Record<string, string> = {
  'البوابة': 'دەروازە',
  'نوع المقال': 'جۆری وتار',
  'الاسم الكامل': 'ناوی تەواو',
  'الولادة والوفاة': 'لەدایکبوون و کۆچیدوایی',
  'تاريخ الميلاد': 'ڕێکەوتی لەدایکبوون',
  'تاريخ الوفاة': 'ڕێکەوتی کۆچیدوایی',
  'محل الميلاد': 'شوونی لەدایکبوون',
  'المجال': 'بوار',
  'سنوات النشاط': 'ساڵەیل چالاکی',
  'أبرز الأعمال': 'کارەیل دیار',
  'الانتماء العشائري': 'عەشیرەت و هۆز',
  'الموقع الجغرافي': 'شوونی جوگرافی',
  'المنطقة الإدارية': 'ناوچەی کارگێڕی',
  'الدولة': 'وڵات',
  'الإحداثيات': 'پۆتانەیل جوگرافی',
  'الحقبة التاريخية': 'سەردەمی مێژوویی',
  'التقسيم الإداري التاريخي': 'دابەشبوونی کارگێڕی مێژوویی',
  'الموقع': 'شوون',
  'التصنيف': 'پۆلێنکردن',
  'تاريخ الإصدار': 'ڕێکەوتی دەرچوون',
  'الجهة المصدرة': 'لایەنی دەرکەر',
  'آخر تحديث': 'دوایین نوێکردنەوە',
  'حالة التوثيق': 'دۆخی بەڵگەنامەیی',
  'المساحة / الامتداد': 'پانتایی / درێژایی',
  'المعالم البارزة': 'شوونەوارەیل دیار',
  'الأهمية القانونية': 'گرنگی یاسایی'
};

export function t3(lang: Language, ar: string, sdh: string, en: string): string {
  if (lang === 'en') return en;
  if (lang === 'sdh') return sdh;
  return ar;
}

export function translatePortalLabel(portal: WikiPortal | 'الكل', lang: Language): string {
  if (lang === 'ar') return portal;
  if (lang === 'sdh') {
    if (portal === 'الكل') return 'گشت دەروازەیل';
    return PORTAL_SDH_META[portal]?.shortLabel ?? portal;
  }
  if (portal === 'الكل') return 'All Portals';
  return PORTAL_EN_META[portal]?.shortLabel ?? portal;
}

export function translatePortalDescription(portal: WikiPortal, lang: Language, fallbackAr: string): string {
  if (lang === 'ar') return fallbackAr;
  if (lang === 'sdh') return PORTAL_SDH_META[portal]?.description ?? fallbackAr;
  return PORTAL_EN_META[portal]?.description ?? fallbackAr;
}

export function translateSubcategory(sub: string, lang: Language): string {
  if (lang === 'ar') return sub;
  if (lang === 'sdh') return SUBCATEGORY_SDH_MAP[sub] ?? CATEGORY_SDH_MAP[sub] ?? sub;
  return SUBCATEGORY_EN_MAP[sub] ?? CATEGORY_EN_MAP[sub] ?? sub;
}

export function translateCategory(cat: string, lang: Language): string {
  if (lang === 'ar') return cat;
  if (lang === 'sdh') return CATEGORY_SDH_MAP[cat] ?? cat;
  return CATEGORY_EN_MAP[cat] ?? cat;
}

export function translateHistoricalEra(era: string, lang: Language): string {
  if (lang === 'ar') return era;
  if (lang === 'sdh') return HISTORICAL_ERA_SDH_MAP[era] ?? era;
  return HISTORICAL_ERA_EN_MAP[era] ?? era;
}

export function translateAdminDivision(div: string, lang: Language): string {
  if (lang === 'ar') return div;
  if (lang === 'sdh') return ADMIN_DIVISION_SDH_MAP[div] ?? div;
  return ADMIN_DIVISION_EN_MAP[div] ?? div;
}

export function translateInfoboxLabel(label: string, lang: Language): string {
  if (lang === 'ar') return label;
  if (lang === 'sdh') return INFOBOX_LABEL_SDH_MAP[label.trim()] ?? label;
  return INFOBOX_LABEL_EN_MAP[label.trim()] ?? label;
}

export function translateDictionaryCategory(catId: string, arTitle: string, lang: Language): string {
  if (lang === 'ar') return arTitle;
  if (lang === 'sdh') return DICTIONARY_CATEGORY_SDH_MAP[catId] ?? arTitle;
  return DICTIONARY_CATEGORY_EN_MAP[catId] ?? arTitle;
}

export function translateQuoteTheme(theme: HeritageQuoteTheme, lang: Language): string {
  if (lang === 'ar') return theme;
  if (lang === 'sdh') return QUOTE_THEME_SDH_MAP[theme] ?? theme;
  return QUOTE_THEME_EN_MAP[theme] ?? theme;
}

export function translateProtectionLevel(level: ProtectionLevel, lang: Language): string {
  if (lang === 'ar') {
    if (level === 'strict-review') return 'حماية مشددة (تدقيق توثيقي)';
    if (level === 'semi-protected') return 'شبه محمية (مراجعة تحريرية)';
    return 'مفتوحة للمساهمة';
  }
  if (lang === 'sdh') return PROTECTION_LEVEL_SDH_MAP[level];
  return PROTECTION_LEVEL_EN_MAP[level];
}

export function getSiteBrand(lang: Language, siteNameAr: string, siteSubtitleAr: string) {
  if (lang === 'en') {
    return {
      name: 'Wiki Feyli',
      subtitle: 'The Free Encyclopedia of Feyli Kurds'
    };
  }
  if (lang === 'sdh') {
    return {
      name: 'ویکی فیلی',
      subtitle: 'زانستنامەی ئازاد کوردەیل فیلی'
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
      switchLangLabel: 'عربي',
      switchLangAria: 'تغيير اللغة',
      switchLangTitle: 'اختيار اللغة (العربية / کوردیی خوارگ / English)',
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
  sdh: {
    siteName: 'ویکی فیلی',
    siteSubtitle: 'زانستنامەی ئازاد کوردەیل فیلی',
    header: {
      logoLetter: 'و',
      sidebarMenuTitle: 'مینیوی لاوەکی',
      sidebarMenuAria: 'کردنەوەی مینیوی لاوەکی',
      searchPlaceholder: 'لە وتارەیل، شەهیدەیل، عەشیرەتەیل و فەرهەنگی فیلی بگەڕێ...',
      searchAria: 'گەڕیان لە ویکی فیلی',
      clearSearchAria: 'پاککردنەوەی گەڕیان',
      searchResultsAria: 'ئەنجامەیل گەڕیانی خێرا',
      articlesSectionTitle: 'وتارەیل زانستنامە',
      dictionarySectionTitle: 'فەرهەنگ و پەندەیل فیلی',
      noMatchPrefix: 'هیچ پەڕەیگ نەدۆزیاوە ئەڕا',
      notPublishedHint: 'ئایا مەبەستت بابەتێگە هێشتا بڵاو نەکریاس؟',
      createArticlePrefix: '+ وتاریگ نوێ بنووسە',
      switchLangLabel: 'کوردی',
      switchLangAria: 'گۆڕینی زوان',
      switchLangTitle: 'هەڵبژاردنی زوان (العربية / کوردیی خوارگ / English)',
      randomArticleLabel: 'وتارێگ هەڕەمەکی',
      randomArticleTitle: 'بچۆ ئەڕا وتارێگ هەڕەمەکی لە زانستنامە',
      darkModeActiveLabel: 'دۆخی شەو',
      darkModeInactiveLabel: 'خوێندنەوەی شەوانە',
      darkModeDisableAria: 'لابردنی دۆخی شەو و گەڕانەوە ئەڕا دۆخی ڕۆژ',
      darkModeEnableAria: 'چالاککردنی دۆخی شەو',
      darkModeDisableTitle: 'دۆخی شەو چالاکە — کرتە بکە ئەڕا دۆخی ڕۆژ',
      darkModeEnableTitle: 'چالاککردنی دۆخی شەو (Dark Mode)',
      newArticleLabel: 'وتار نوێ',
      newArticleTitle: 'زیادکردنی وتارێگ نوێ لە ویکی فیلی'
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
      switchLangLabel: 'EN',
      switchLangAria: 'Change language',
      switchLangTitle: 'Choose language (العربية / کوردیی خوارگ / English)',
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
