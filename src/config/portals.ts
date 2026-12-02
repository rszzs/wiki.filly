import { CategoryConfig, PortalConfig, PortalId, WikiPortal } from '../types/wiki';

export const PORTALS_CONFIG: PortalConfig[] = [
  {
    id: 'articles',
    portalName: 'المقالات والدراسات',
    title: 'باب المقالات والدراسات',
    shortTitle: 'المقالات',
    description: 'دراسات موسوعية شاملة في التاريخ والثقافة والتراث والهوية.',
    icon: '📚',
    accentColor: 'blue',
    categories: [
      { id: 'general-history', name: 'التاريخ العام', description: 'أحداث وحقب تاريخية موثقة' },
      { id: 'culture-arts', name: 'الثقافة والفنون', description: 'الموسيقى، المسرح، والأدب' },
      { id: 'folklore', name: 'التراث الشعبي', description: 'العادات، التقاليد، والأزياء' },
      { id: 'economy', name: 'الاقتصاد والتجارة', description: 'الحرف، التجارة، والنشاط الاقتصادي' }
    ]
  },
  {
    id: 'personalities',
    portalName: 'الشخصيات والأعلام',
    title: 'باب الشخصيات والأعلام',
    shortTitle: 'الشخصيات',
    description: 'سير ذاتية موثقة للرواد والمفكرين والأدباء والشخصيات المؤثرة.',
    icon: '👤',
    accentColor: 'emerald',
    categories: [
      { id: 'pioneers', name: 'رواد ومفكرون', description: 'شخصيات رائدة في الفكر والتعليم والعمل العام' },
      { id: 'historical-figures', name: 'شخصيات تاريخية', description: 'رموز وشخصيات لعبت أدواراً مفصلية' },
      { id: 'poets-writers', name: 'شعراء وأدباء', description: 'أعلام الشعر والأدب والصحافة' },
      { id: 'artists-athletes', name: 'فنانون ورياضيون', description: 'مبدعون في الفن والموسيقى والرياضة' }
    ]
  },
  {
    id: 'cities',
    portalName: 'المدن والمعالم والأسواق',
    title: 'باب المدن والمعالم والأسواق',
    shortTitle: 'المدن والمعالم',
    description: 'توثيق جغرافي وتاريخي للمدن والقصبات والأسواق التراثية.',
    icon: '🏛️',
    accentColor: 'amber',
    categories: [
      { id: 'historic-cities', name: 'مدن تاريخية', description: 'المدن والبلدات ذات العمق التاريخي' },
      { id: 'heritage-markets', name: 'أسواق تراثية', description: 'الأسواق والخانات التاريخية الشهيرة' },
      { id: 'landmarks', name: 'معالم أثرية', description: 'المواقع التراثية والمعمارية' },
      { id: 'geography', name: 'الجغرافيا والحدود', description: 'التضاريس والمناطق الجغرافية' }
    ]
  },
  {
    id: 'tribes',
    portalName: 'العشائر والأنساب',
    title: 'باب العشائر والأنساب',
    shortTitle: 'العشائر',
    description: 'دراسة البنية الاجتماعية والعشائرية والامتداد الجغرافي.',
    icon: '🏕️',
    accentColor: 'purple',
    categories: [
      { id: 'major-tribes', name: 'العشائر الكبرى', description: 'التكوينات العشائرية الرئيسية وفروعها' },
      { id: 'geo-distribution', name: 'التوزيع الجغرافي', description: 'مناطق الاستقرار والانتشار' },
      { id: 'social-structure', name: 'البنية الاجتماعية', description: 'الأعراف والتكافل الاجتماعي' }
    ]
  },
  {
    id: 'documents',
    portalName: 'الوثائق والقرارات',
    title: 'باب الوثائق والقرارات',
    shortTitle: 'الوثائق',
    description: 'أرشيف القرارات الرسمية والوثائق القانونية والتاريخية.',
    icon: '📜',
    accentColor: 'rose',
    categories: [
      { id: 'official-docs', name: 'وثائق رسمية', description: 'سجلات ومستندات أرشيفية' },
      { id: 'decrees-laws', name: 'قرارات وقوانين', description: 'تشريعات وقرارات ذات أثر تاريخي' },
      { id: 'treaties', name: 'معاهدات ومراسلات', description: 'اتفاقيات ومخاطبات تاريخية' }
    ]
  },
  {
    id: 'timeline',
    portalName: 'الخط الزمني',
    title: 'باب الخط الزمني',
    shortTitle: 'الخط الزمني',
    description: 'تسلسل زمني تفاعلي لأبرز المحطات والأحداث عبر العصور.',
    icon: '⏳',
    accentColor: 'cyan',
    isSpecialView: true,
    categories: [
      { id: 'ancient-medieval', name: 'الحقبة القديمة والوسيطة', description: 'الأحداث التاريخية المبكرة' },
      { id: 'twentieth-century', name: 'القرن العشرون', description: 'محطات القرن العشرين المفصلية' },
      { id: 'modern-era', name: 'العصر الحديث', description: 'الأحداث المعاصرة والتطورات الحديثة' }
    ]
  },
  {
    id: 'dictionary',
    portalName: 'القاموس والأمثال',
    title: 'باب القاموس والأمثال',
    shortTitle: 'القاموس والأمثال',
    description: 'معجم المفردات اللغوية والأمثال الشعبية ومعانيها وسياقاتها.',
    icon: '📖',
    accentColor: 'indigo',
    isSpecialView: true,
    categories: [
      { id: 'vocabulary', name: 'المفردات اللغوية', description: 'كلمات ومفردات مع النطق والمعنى' },
      { id: 'proverbs', name: 'الأمثال والحكم', description: 'أمثال شعبية مأثورة وشرحها' },
      { id: 'heritage-terms', name: 'المصطلحات التراثية', description: 'مصطلحات خاصة بالحرف والحياة اليومية' }
    ]
  },
  {
    id: 'martyrs',
    portalName: 'بوابة الشهداء',
    title: 'بوابة الشهداء',
    shortTitle: 'الشهداء',
    description: 'سجل توثيقي لرموز الشهادة وشهداء التهجير والتغييب والحركة الوطنية وذاكرة المقابر الجماعية.',
    icon: '🕯️',
    accentColor: 'red',
    categories: [
      { id: 'martyr-icons', name: 'رموز الشهادة', description: 'أيقونات التضحية والفداء الموثقة' },
      { id: 'deportation-martyrs', name: 'شهداء التهجير والتغييب', description: 'ضحايا حملات التهجير والتغييب القسري' },
      { id: 'national-movement', name: 'شهداء الحركة الوطنية', description: 'شهداء النضال السياسي والمدني' },
      { id: 'mass-graves', name: 'ذاكرة المقابر الجماعية', description: 'التوثيق الحقوقي لشهداء المقابر الجماعية' }
    ]
  },
  {
    id: 'media',
    portalName: 'بوابة الفيديو والصور',
    title: 'بوابة الفيديو والصور',
    shortTitle: 'الفيديو والصور',
    description: 'أرشيف مرئي للصور التاريخية والوثائقية ومقاطع الفيديو والتقارير ومعرض المدن والتراث.',
    icon: '🎞️',
    accentColor: 'slate',
    categories: [
      { id: 'historic-photos', name: 'صور تاريخية ووثائقية', description: 'صور أرشيفية ووثائق مصورة' },
      { id: 'videos-reports', name: 'مقاطع فيديو وتقارير', description: 'وثائقيات ومقابلات وتقارير مرئية' },
      { id: 'cities-gallery', name: 'معرض المدن والمعالم', description: 'مشاهد موثقة للمدن والأسواق التراثية' },
      { id: 'folklore-media', name: 'التراث والفنون الشعبية', description: 'توثيق مرئي للأزياء والموسيقى والتراث' }
    ]
  }
];

export function getPortalById(id: PortalId): PortalConfig {
  return PORTALS_CONFIG.find((p) => p.id === id) || PORTALS_CONFIG[0];
}

export function getPortalByWikiName(portalName: WikiPortal): PortalConfig {
  return PORTALS_CONFIG.find((p) => p.portalName === portalName) || PORTALS_CONFIG[0];
}

export function getPortalIdByWikiName(portalName: WikiPortal): PortalId {
  return getPortalByWikiName(portalName).id;
}

export function getCategoryName(portalId: PortalId, categoryId: string): string {
  const portal = getPortalById(portalId);
  const cat = portal.categories.find((c) => c.id === categoryId || c.name === categoryId);
  return cat ? cat.name : 'تصنيف عام';
}

export function getNestedCategoriesForPortal(portalName: WikiPortal): CategoryConfig[] {
  return getPortalByWikiName(portalName).categories;
}
