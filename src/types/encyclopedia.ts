export type UserRole = 'visitor' | 'moderator';

export type AccentTone = 'lapis' | 'bronze' | 'forest' | 'terracotta';

export type ProtectionLevel = 'semi-protected' | 'strict-review' | 'open';

export type UserAccountRole = 'contributor' | 'editor' | 'admin';
export type UserAccountStatus = 'active' | 'suspended';
export type UserAuthProvider = 'password' | 'google';

export interface RegisteredUserRecord {
  uid: string;
  displayName: string;
  email: string;
  role: UserAccountRole;
  status: UserAccountStatus;
  authProvider: UserAuthProvider;
  emailVerified: boolean;
  joinedAt: string;
  lastLoginAt: string;
}

export type ArticleType = 'person' | 'place' | 'general';

export const ARTICLE_TYPE_OPTIONS: Array<{
  id: ArticleType;
  label: string;
  badgeLabel: string;
  description: string;
}> = [
  {
    id: 'person',
    label: 'شخصية',
    badgeLabel: 'شخصية وعلم',
    description: 'أعلام، شعراء، مؤرخون، أكاديميون، فنانون، شهداء، أو شخصيات عامة'
  },
  {
    id: 'place',
    label: 'منطقة',
    badgeLabel: 'منطقة جغرافية',
    description: 'مدن، أسواق تاريخية، أقضية، قرى، محلات تاريخية، أو معالم جغرافية'
  },
  {
    id: 'general',
    label: 'موضوع عام / عشيرة / وثيقة / حدث',
    badgeLabel: 'موضوع موسوعي',
    description: 'دراسات تاريخية، عشائر وأنساب، وثائق وقرارات، تراث، أو مواضيع موسوعية أخرى'
  }
];

export type WikiPortal =
  | 'المقالات والدراسات'
  | 'الشخصيات والأعلام'
  | 'المدن والمعالم والأسواق'
  | 'العشائر والأنساب'
  | 'الوثائق والقرارات'
  | 'بوابة الشهداء'
  | 'بوابة الفيديو والصور'
  | 'الخط الزمني'
  | 'القاموس والأمثال';

export const WIKI_PORTALS: Array<{
  id: WikiPortal;
  slug: string;
  shortLabel: string;
  description: string;
}> = [
  {
    id: 'المقالات والدراسات',
    slug: 'articles',
    shortLabel: 'المقالات والدراسات',
    description: 'التاريخ العام، الثقافة والفنون، التراث الشعبي، والدراسات الاقتصادية والاجتماعية'
  },
  {
    id: 'الشخصيات والأعلام',
    slug: 'personalities',
    shortLabel: 'الشخصيات والأعلام',
    description: 'سير ذاتية وبطاقات تعريفية لرواد الفكر والشخصيات التاريخية والشعراء والفنانين'
  },
  {
    id: 'المدن والمعالم والأسواق',
    slug: 'cities',
    shortLabel: 'المدن والمعالم والأسواق',
    description: 'المدن التاريخية والأسواق التراثية والمعالم الأثرية والجغرافيا والحدود في العراق وإيران'
  },
  {
    id: 'العشائر والأنساب',
    slug: 'tribes',
    shortLabel: 'العشائر والأنساب',
    description: 'خريطة العشائر مقسمة حسب الدول والمحافظات وأسماء العشائر والبنية الاجتماعية التقليدية'
  },
  {
    id: 'الوثائق والقرارات',
    slug: 'documents',
    shortLabel: 'الوثائق والقرارات',
    description: 'أرشيف الوثائق الرسمية، القرارات والقوانين (قرار 666)، المعاهدات والمراسلات التاريخية'
  },
  {
    id: 'بوابة الشهداء',
    slug: 'martyrs',
    shortLabel: 'بوابة الشهداء',
    description: 'توثيق رموز الشهادة، شهداء التهجير والتغييب، شهداء الحركة الوطنية، وذاكرة المقابر الجماعية'
  },
  {
    id: 'بوابة الفيديو والصور',
    slug: 'media',
    shortLabel: 'بوابة الفيديو والصور',
    description: 'أرشيف الصور التاريخية والوثائقية، مقاطع الفيديو والتقارير، ومعرض المدن والمعالم والتراث'
  },
  {
    id: 'الخط الزمني',
    slug: 'timeline',
    shortLabel: 'الخط الزمني',
    description: 'تسلسل زمني تفاعلي عبر الحقبة القديمة والوسيطة والقرن العشرين والعصر الحديث'
  },
  {
    id: 'القاموس والأمثال',
    slug: 'dictionary',
    shortLabel: 'القاموس والأمثال',
    description: 'معجم تفاعلي يضم 157 مفردة في 14 حقلاً دلالياً و11 مثلاً شعبياً من اللهجة الكردية الجنوبية (الفيلية)'
  }
];

export const PORTAL_SUBCATEGORY_SUGGESTIONS: Record<WikiPortal, string[]> = {
  'المقالات والدراسات': [
    'التاريخ العام',
    'الثقافة والفنون',
    'التراث الشعبي',
    'الاقتصاد والتجارة'
  ],
  'الشخصيات والأعلام': [
    'رواد ومفكرون',
    'شخصيات تاريخية',
    'شعراء وأدباء',
    'فنانون ورياضيون'
  ],
  'المدن والمعالم والأسواق': [
    'مدن تاريخية',
    'أسواق تراثية',
    'معالم أثرية',
    'الجغرافيا والحدود'
  ],
  'العشائر والأنساب': [
    'العراق',
    'إيران',
    'الشتات والمهجر',
    'البنية الاجتماعية'
  ],
  'الوثائق والقرارات': [
    'وثائق رسمية',
    'قرارات وقوانين',
    'معاهدات ومراسلات'
  ],
  'بوابة الشهداء': [
    'رموز الشهادة',
    'شهداء التهجير والتغييب',
    'شهداء الحركة الوطنية',
    'ذاكرة المقابر الجماعية'
  ],
  'بوابة الفيديو والصور': [
    'صور تاريخية ووثائقية',
    'مقاطع فيديو وتقارير',
    'معرض المدن والمعالم',
    'التراث والفنون الشعبية'
  ],
  'الخط الزمني': [
    'الحقبة القديمة والوسيطة',
    'القرن العشرون',
    'العصر الحديث'
  ],
  'القاموس والأمثال': [
    'المفردات اللغوية',
    'الأمثال والحكم',
    'المصطلحات التراثية'
  ]
};

export const PLACE_HISTORICAL_ERAS = [
  'حقبة ما قبل الإسلام',
  'الحقبة العباسية',
  'حقبة ولاة لرستان وبشتكوه (1598–1929م)',
  'العهد العثماني وترسيم الحدود (القرن 16–1914م)',
  'القرن العشرين',
  'العصر الحديث وإعادة الإعمار (بعد 2003م)'
] as const;

export const PLACE_HISTORICAL_ADMIN_DIVISIONS = [
  'إقليم بشتكوه (لرستان الصغرى / إيلام)',
  'إقليم بيشكوه (لرستان الكبرى)',
  'ولاية بغداد العثمانية',
  'لواء ديالى (قضاء خانقين ومندلي)',
  'لواء الكوت (بدرة وجصان وزرباطية)',
  'لواء العمارة (علي الغربي والشرقي)',
  'سنجق شهرزور وكركوك',
  'إيالة كرمانشاه التاريخية',
  'لواء البصرة والفرات الأوسط',
  'مناطق الشتات والمهجر'
] as const;

export const LEGACY_PORTAL_MAP: Record<string, WikiPortal> = {
  'شخصيات وأعلام': 'الشخصيات والأعلام',
  'فنون وثقافة': 'المقالات والدراسات',
  'أماكن ومدن': 'المدن والمعالم والأسواق',
  'عشائر وأنساب': 'العشائر والأنساب',
  'أحداث تاريخية': 'المقالات والدراسات',
  'إعلام وسياسة': 'المقالات والدراسات',
  'قاموس اللهجة الفيلية': 'القاموس والأمثال',
  // Official 9 portals map cleanly to themselves
  'المقالات والدراسات': 'المقالات والدراسات',
  'الشخصيات والأعلام': 'الشخصيات والأعلام',
  'المدن والمعالم والأسواق': 'المدن والمعالم والأسواق',
  'العشائر والأنساب': 'العشائر والأنساب',
  'الوثائق والقرارات': 'الوثائق والقرارات',
  'بوابة الشهداء': 'بوابة الشهداء',
  'بوابة الفيديو والصور': 'بوابة الفيديو والصور',
  'الخط الزمني': 'الخط الزمني',
  'القاموس والأمثال': 'القاموس والأمثال'
};

export const VALID_WIKI_PORTAL_SET = new Set<string>(WIKI_PORTALS.map((p) => p.id));

export function isOfficialWikiPortal(value?: string): value is WikiPortal {
  return Boolean(value && VALID_WIKI_PORTAL_SET.has(value));
}

export function migratePortalName(
  rawPortal?: string,
  context?: {
    id?: string;
    name?: string;
    subtitle?: string;
    articleType?: ArticleType;
    categories?: string[];
  }
): WikiPortal {
  const id = (context?.id ?? '').toLowerCase();
  const hay = `${context?.name ?? ''} ${context?.subtitle ?? ''} ${(context?.categories ?? []).join(' ')}`;

  if (
    id === 'leyla-qasim' ||
    id === 'layla-qasim' ||
    id === 'feyli-martyrs-memorial' ||
    rawPortal === 'بوابة الشهداء' ||
    /بوابة الشهداء|رموز الشهادة|شهداء التهجير|المقابر الجماعية/.test(hay)
  ) {
    return 'بوابة الشهداء';
  }

  if (
    rawPortal === 'بوابة الفيديو والصور' ||
    /بوابة الفيديو والصور|معرض الفيديو والصور/.test(hay)
  ) {
    return 'بوابة الفيديو والصور';
  }

  if (
    rawPortal === 'الوثائق والقرارات' ||
    id === 'feyli-historical-documents-archive' ||
    id === 'rcc-decree-666' ||
    /قرار\s*666|الوثائق والقرارات الرسمية|وثائق رسمية|معاهدات ومراسلات/.test(hay)
  ) {
    return 'الوثائق والقرارات';
  }

  if (
    rawPortal === 'الخط الزمني' ||
    id === 'feyli-historical-timeline' ||
    /^الخط الزمني لتاريخ/.test(context?.name ?? '')
  ) {
    return 'الخط الزمني';
  }

  if (
    rawPortal === 'القاموس والأمثال' ||
    rawPortal === 'قاموس اللهجة الفيلية' ||
    id === 'feyli-language-dictionary'
  ) {
    return 'القاموس والأمثال';
  }

  if (rawPortal === 'شخصيات وأعلام' || rawPortal === 'الشخصيات والأعلام') {
    return 'الشخصيات والأعلام';
  }

  if (rawPortal === 'إعلام وسياسة') {
    if (
      context?.articleType === 'person' ||
      /مواليد|كاتب|صحفي|إعلامي|سياسي|ناشر|باحث|وزير|مستشار/.test(hay)
    ) {
      return 'الشخصيات والأعلام';
    }
    return 'المقالات والدراسات';
  }

  if (rawPortal && LEGACY_PORTAL_MAP[rawPortal]) {
    return LEGACY_PORTAL_MAP[rawPortal];
  }

  return 'المقالات والدراسات';
}

export function migrateSubcategoriesForPortal(
  portal: WikiPortal,
  rawSubcategories: string[] | undefined,
  context?: {
    id?: string;
    name?: string;
    subtitle?: string;
    field?: string;
    categories?: string[];
  }
): string[] {
  const allowed = PORTAL_SUBCATEGORY_SUGGESTIONS[portal] || [];
  const current = (rawSubcategories ?? []).map((s) => s.trim()).filter(Boolean);
  const directValid = current.filter((s) => allowed.includes(s));
  if (directValid.length > 0) {
    return Array.from(new Set(directValid));
  }

  const hay = `${context?.name ?? ''} ${context?.subtitle ?? ''} ${context?.field ?? ''} ${current.join(' ')} ${(context?.categories ?? []).join(' ')}`;

  if (portal === 'المقالات والدراسات') {
    const out: string[] = [];
    if (/اقتصاد|تجارة|الشورجة|سوق|تجاري/.test(hay)) out.push('الاقتصاد والتجارة');
    if (/هوره|مور|موسيقى|غناء|شعر|أدب|صحافة/.test(hay)) out.push('الثقافة والفنون');
    if (/أزياء|چوبي|مطبخ|تراث|كلانة|گولوني/.test(hay)) out.push('التراث الشعبي');
    if (out.length === 0 || /تاريخ|تعريب|تهجير|إبادة|أصل|بشتكوه|نبذة/.test(hay)) {
      out.unshift('التاريخ العام');
    }
    return Array.from(new Set(out));
  }

  if (portal === 'الشخصيات والأعلام') {
    const out: string[] = [];
    if (/شاعر|شعراء|أدب|أدباء|شاكه|أركوازي|قصائد/.test(hay) && !/عشيرة الأركوازي/.test(hay)) {
      out.push('شعراء وأدباء');
    }
    if (/فنان|موسيقار|مطرب|ملحن|عود|رياض|نصير شمه|جعفر حسن/.test(hay)) {
      out.push('فنانون ورياضيون');
    }
    if (/ولاة بشتكوه|تاريخية|القرن السادس عشر|القرن التاسع عشر|غلام رضا خان|ذو الفقار/.test(hay)) {
      out.push('شخصيات تاريخية');
    }
    if (/أكاديمي|دكتور|مفكر|مؤرخ|صحفي|إعلامي|باحث|أستاذ|ناشر|حقوق|وزير|سياسي|قيادي/.test(hay)) {
      out.push('رواد ومفكرون');
    }
    return Array.from(new Set(out.length > 0 ? out : ['رواد ومفكرون']));
  }

  if (portal === 'المدن والمعالم والأسواق') {
    const out: string[] = [];
    if (/سوق|الشورجة|تجاري/.test(hay)) out.push('أسواق تراثية');
    if (/معلم|نصب|أثر|بساتين|وادي كنكير/.test(hay)) out.push('معالم أثرية');
    if (/توزيع|جغرافيا|حدود|إقليم|بشتكوه/.test(hay)) out.push('الجغرافيا والحدود');
    if (/مندلي|خانقين|بدرة|جصان|زرباطية|محلات بغداد/.test(hay) || out.length === 0) {
      out.unshift('مدن تاريخية');
    }
    return Array.from(new Set(out));
  }

  if (portal === 'العشائر والأنساب') {
    const out: string[] = [];
    if (/بنية|توشمال|كدخدا|تحولات|تجمعات|أنساب/.test(hay)) out.push('البنية الاجتماعية');
    if (/إيران|إيلام|كرمانشاه|لرستان|بشتكوه/.test(hay)) out.push('إيران');
    if (/شتات|مهجر|أستراليا|أوروبا/.test(hay)) out.push('الشتات والمهجر');
    if (/العراق|ديالى|بغداد|واسط|ميسان|خانقين|مندلي|قره لوس|زركوش|سوره مري/.test(hay) || out.length === 0) {
      out.unshift('العراق');
    }
    return Array.from(new Set(out));
  }

  if (portal === 'الوثائق والقرارات') {
    const out: string[] = [];
    if (/666|قرار|قانون|حكم|برلمان/.test(hay)) out.push('قرارات وقوانين');
    if (/بروتوكول|معاهدة|حدود|مراسلات/.test(hay)) out.push('معاهدات ومراسلات');
    if (out.length === 0 || /وثائق|أرشيف/.test(hay)) out.unshift('وثائق رسمية');
    return Array.from(new Set(out));
  }

  if (portal === 'بوابة الشهداء') {
    const out: string[] = [];
    if (/ليلى قاسم|رمز|إعدام/.test(hay)) out.push('رموز الشهادة');
    if (/تهجير|تغييب|أبو غريب|مغيبين/.test(hay)) out.push('شهداء التهجير والتغييب');
    if (/وطنية|حركة|نضال/.test(hay)) out.push('شهداء الحركة الوطنية');
    if (/مقابر|جماعية/.test(hay)) out.push('ذاكرة المقابر الجماعية');
    return Array.from(new Set(out.length > 0 ? out : ['شهداء التهجير والتغييب']));
  }

  if (portal === 'بوابة الفيديو والصور') {
    return [allowed[0] ?? 'صور تاريخية ووثائقية'];
  }

  if (portal === 'الخط الزمني') {
    return ['الحقبة القديمة والوسيطة', 'القرن العشرون', 'العصر الحديث'];
  }

  if (portal === 'القاموس والأمثال') {
    return ['المفردات اللغوية', 'الأمثال والحكم', 'المصطلحات التراثية'];
  }

  return allowed.slice(0, 1);
}

export function normalizeArticlePortalAndSubcategories<
  T extends Partial<ArticleSnapshot> & { id?: string }
>(snap: T): T & { portal: WikiPortal; subcategories: string[] } {
  const portal = migratePortalName(snap.portal, {
    id: snap.id,
    name: snap.name,
    subtitle: snap.subtitle,
    articleType: snap.articleType,
    categories: snap.categories
  });
  const subcategories = migrateSubcategoriesForPortal(portal, snap.subcategories, {
    id: snap.id,
    name: snap.name,
    subtitle: snap.subtitle,
    field: snap.field,
    categories: snap.categories
  });
  return {
    ...snap,
    portal,
    subcategories
  };
}

export type MediaType = 'image' | 'video';

export type MediaSubcategory =
  | 'صور تاريخية ووثائقية'
  | 'مقاطع فيديو وتقارير'
  | 'معرض المدن والمعالم'
  | 'التراث والفنون الشعبية';

export const MEDIA_SUBCATEGORIES: MediaSubcategory[] = [
  'صور تاريخية ووثائقية',
  'مقاطع فيديو وتقارير',
  'معرض المدن والمعالم',
  'التراث والفنون الشعبية'
];

export interface MediaGalleryItem {
  id: string;
  title: string;
  description: string;
  mediaType: MediaType;
  url: string;
  thumbnailUrl?: string;
  subcategory: MediaSubcategory;
  articleId?: string;
  sourceLabel: string;
  displayDate: string;
  createdBy: string;
}

export interface MemberAccount {
  id: string;
  name: string;
  roleTitle: string;
  specialty: string;
  status: 'active' | 'suspended';
  joinedAt: string;
}

export interface SystemSettings {
  siteName: string;
  siteSubtitle: string;
  requireMemberApproval: boolean;
  allowImageUrls: boolean;
  defaultProtectionLevel: ProtectionLevel;
  announcementBanner: string;
}

export interface ArticleSection {
  id: string;
  title: string;
  content: string;
}

export interface ArticleReference {
  id: number;
  text: string;
}

export interface TalkMessage {
  id: string;
  author: string;
  role: UserRole;
  topic?: string;
  text: string;
  createdAt: string;
}

export interface InfoboxRow {
  label: string;
  value: string;
}

export interface ArticleSnapshot {
  name: string;
  subtitle: string;
  portal: WikiPortal;
  /** نوع المقال الذي يحدد الحقول المخصصة في النموذج وصندوق المعلومات */
  articleType?: ArticleType;
  summary: string;
  field: string;
  activeYears: string;
  /** حقول خاصة بالمقالات من نوع «شخصية» */
  birthDate?: string;
  deathDate?: string;
  birthDeath: string;
  birthplace: string;
  clanAffiliation?: string;
  /** حقول خاصة بالمقالات من نوع «منطقة» */
  geographicLocation?: string;
  administrativeRegion?: string;
  /** التقسيم الإداري التاريخي للموقع الجغرافي (إقليم بشتكوه، لواء ديالى، ولاية بغداد...) */
  historicalAdminDivision?: string;
  coordinates?: string;
  populationEstimate?: string;
  relatedClans?: string;
  /** الحقبة الزمنية التاريخية للمواقع والموضوعات العامة والعشائر والأحداث */
  historicalEra?: string;
  notableWorks: string;
  infoboxRows?: InfoboxRow[];
  imageUrl?: string;
  imageCaption?: string;
  categories: string[];
  /** التصنيفات الفرعية الدقيقة التابعة للبوابة والتصنيفات الرئيسية */
  subcategories?: string[];
  /** وسم «بذرة» للمقالات القصيرة أو غير المكتملة (true: بذرة يدوية، false: مكتملة، undefined: تقييم تلقائي حسب طول المحتوى) */
  isStub?: boolean;
  /** وسم «بحاجة لمصادر» لتنبيه المحررين والزوار إلى ضرورة تدعيم المقالة بالمراجع الموثوقة */
  needsSources?: boolean;
  /** وسم «مقالة متميزة» لاعتماد المقالة كمرجع متكامل وموثّق في الموسوعة */
  isFeatured?: boolean;
  sections: ArticleSection[];
  references: ArticleReference[];
}

export type QuickEditorialTagKey = 'isStub' | 'needsSources' | 'isFeatured';

export interface StubEvaluation {
  isStub: boolean;
  reason: 'manual' | 'auto' | 'complete';
  wordCount: number;
  charCount: number;
  sectionCount: number;
  referenceCount: number;
}

export const STUB_CHAR_THRESHOLD = 950;

export function evaluateArticleStubStatus(
  snap: Partial<ArticleSnapshot>
): StubEvaluation {
  const summaryText = (snap.summary ?? '').replace(/\[\d+\]/g, '').trim();
  const validSections = (Array.isArray(snap.sections) ? snap.sections : []).filter(
    (s) => Boolean(s?.content?.trim())
  );
  const sectionsText = validSections
    .map((s) => `${s.title ?? ''} ${s.content ?? ''}`.replace(/\[\d+\]/g, '').trim())
    .join(' ');
  const combinedText = `${summaryText} ${sectionsText}`.replace(/\s+/g, ' ').trim();
  const charCount = combinedText.length;
  const wordCount = combinedText ? combinedText.split(' ').filter(Boolean).length : 0;
  const sectionCount = validSections.length;
  const referenceCount = (Array.isArray(snap.references) ? snap.references : []).filter(
    (r) => Boolean(r?.text?.trim())
  ).length;

  if (snap.isStub === true) {
    return {
      isStub: true,
      reason: 'manual',
      wordCount,
      charCount,
      sectionCount,
      referenceCount
    };
  }

  if (snap.isStub === false) {
    return {
      isStub: false,
      reason: 'complete',
      wordCount,
      charCount,
      sectionCount,
      referenceCount
    };
  }

  const isAutoShort =
    charCount < STUB_CHAR_THRESHOLD || (sectionCount <= 1 && charCount < 1300);

  return {
    isStub: isAutoShort,
    reason: isAutoShort ? 'auto' : 'complete',
    wordCount,
    charCount,
    sectionCount,
    referenceCount
  };
}

export function isEffectiveStub(snap: Partial<ArticleSnapshot>): boolean {
  return evaluateArticleStubStatus(snap).isStub;
}

export function getEffectiveSubcategories(snap: Partial<ArticleSnapshot>): string[] {
  const portal = migratePortalName(snap.portal, {
    name: snap.name,
    subtitle: snap.subtitle,
    articleType: snap.articleType,
    categories: snap.categories
  });
  return migrateSubcategoriesForPortal(portal, snap.subcategories, {
    name: snap.name,
    subtitle: snap.subtitle,
    field: snap.field,
    categories: snap.categories
  });
}

export function inferArticleType(snap: Partial<ArticleSnapshot>): ArticleType {
  if (
    snap.articleType === 'person' ||
    snap.articleType === 'place' ||
    snap.articleType === 'general'
  ) {
    return snap.articleType;
  }
  const normalizedPortal = migratePortalName(snap.portal, {
    name: snap.name,
    subtitle: snap.subtitle,
    categories: snap.categories
  });
  if (normalizedPortal === 'المدن والمعالم والأسواق') {
    return 'place';
  }
  if (normalizedPortal === 'الشخصيات والأعلام') {
    return 'person';
  }
  if (snap.geographicLocation?.trim() || snap.administrativeRegion?.trim() || snap.coordinates?.trim()) {
    return 'place';
  }
  if (snap.birthDate?.trim() || snap.deathDate?.trim()) {
    return 'person';
  }
  if (normalizedPortal === 'بوابة الشهداء') {
    const hay = `${snap.name ?? ''} ${snap.subtitle ?? ''}`;
    if (/ليلى قاسم|الشهيد/.test(hay) && !/سجل الخلود|شهداء ومغي/.test(hay)) {
      return 'person';
    }
  }
  return 'general';
}

export function formatPersonLifespan(snap: Partial<ArticleSnapshot>): string {
  const birth = (snap.birthDate ?? '').trim();
  const death = (snap.deathDate ?? '').trim();
  if (birth && death) {
    return `${birth} – ${death}`;
  }
  if (birth) {
    return /^مواليد|وُلد|ولد/.test(birth) ? birth : `مواليد ${birth}`;
  }
  if (death) {
    return `توفي ${death}`;
  }
  return (snap.birthDeath ?? '').trim();
}

export function getPlaceLocationSummary(snap: Partial<ArticleSnapshot>): string {
  const geo = (snap.geographicLocation ?? '').trim();
  const admin = (snap.administrativeRegion ?? '').trim();
  if (geo && admin && !geo.includes(admin)) {
    return `${geo} (${admin})`;
  }
  if (geo) return geo;
  if (admin) return admin;
  return (snap.birthplace ?? '').trim();
}

export interface RevisionSnapshot {
  id: string;
  timestamp: string;
  author: string;
  approver?: string;
  summary: string;
  status?: 'approved' | 'rejected';
  rejectReason?: string;
  snapshot: ArticleSnapshot;
}

export interface Article extends ArticleSnapshot {
  id: string;
  initials: string;
  accentTone: AccentTone;
  updatedAt: string;
  protectionLevel: ProtectionLevel;
  designatedApprovers: string[];
  talkMessages: TalkMessage[];
  history: RevisionSnapshot[];
}

export interface PendingRevision {
  id: string;
  type: 'edit' | 'new_article';
  articleId: string;
  articleName: string;
  author: string;
  summary: string;
  submittedAt: string;
  proposedData: ArticleSnapshot;
  originalData?: ArticleSnapshot;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  accentTone?: AccentTone;
  designatedApprovers?: string[];
  protectionLevel?: ProtectionLevel;
}

export interface ArticleDailyBucket {
  date: string; // YYYY-MM-DD
  views: number;
  interactions: number;
}

export interface ArticleMetricRecord {
  articleId: string;
  totalViews: number;
  totalInteractions: number;
  dailyBuckets: ArticleDailyBucket[];
  lastVisitedAt: string;
}

export type HeritageQuoteTheme =
  | 'أدب وشعر'
  | 'أمثال وحكم'
  | 'هوره وموسيقى'
  | 'ذاكرة وتاريخ'
  | 'قيم ومجتمع';

export const HERITAGE_QUOTE_THEMES: HeritageQuoteTheme[] = [
  'أدب وشعر',
  'أمثال وحكم',
  'هوره وموسيقى',
  'ذاكرة وتاريخ',
  'قيم ومجتمع'
];

export interface HeritageQuote {
  id: string;
  text: string;
  originalText?: string;
  author: string;
  source: string;
  theme: HeritageQuoteTheme;
  isActive: boolean;
  isPinned: boolean;
  scheduledDate: string; // YYYY-MM-DD or ''
  updatedBy: string;
  updatedAtDisplay: string; // YYYY-MM-DD
}

export type TaxonomyCategoryKind = 'main' | 'sub';

export interface PortalTaxonomyRecord {
  id: string; // portal slug e.g. 'articles'
  portal: WikiPortal;
  mainCategories: string[];
  subcategories: string[];
  updatedBy: string;
  updatedAtDisplay: string;
}

export interface EncyclopediaState {
  version: number;
  articles: Article[];
  pendingRevisions: PendingRevision[];
  reviewLog: PendingRevision[];
  members: MemberAccount[];
  activeMemberName: string;
  userRole: UserRole;
  settings: SystemSettings;
}
