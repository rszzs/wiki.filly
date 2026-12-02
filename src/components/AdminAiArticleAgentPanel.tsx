import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  ExternalLink,
  FilePlus2,
  Globe,
  Hash,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  Zap,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  AccentTone,
  Article,
  ArticleSnapshot,
  ArticleType,
  ProtectionLevel,
  WIKI_PORTALS,
  WikiPortal
} from '../types/encyclopedia';

interface AdminAiArticleAgentPanelProps {
  articles: Article[];
  activeMemberName: string;
  getAuthToken: () => Promise<string | null>;
  onPublishGeneratedArticle: (payload: {
    snapshot: ArticleSnapshot;
    author: string;
    accentTone: AccentTone;
    designatedApprovers: string[];
    protectionLevel: ProtectionLevel;
    publishDirectly: boolean;
  }) => Promise<void> | void;
  onOpenArticle?: (articleId: string) => void;
}

interface GeneratedArticleDraft {
  name: string;
  subtitle: string;
  portal: WikiPortal;
  articleType: ArticleType;
  field: string;
  historicalEra: string;
  activeYears: string;
  birthDate: string;
  deathDate: string;
  birthDeath: string;
  birthplace: string;
  clanAffiliation: string;
  geographicLocation: string;
  administrativeRegion: string;
  historicalAdminDivision: string;
  coordinates: string;
  populationEstimate: string;
  relatedClans: string;
  notableWorks: string;
  summary: string;
  categories: string[];
  subcategories: string[];
  infoboxRows: Array<{ label: string; value: string }>;
  sections: Array<{ id: string; title: string; content: string }>;
  references: Array<{ id: number; text: string }>;
}

type QuickTopicGroup =
  | 'أعلام وشخصيات'
  | 'عشائر ولغة'
  | 'مدن ومحافظات'
  | 'دراسات وتاريخ'
  | 'تراث وثقافة'
  | 'وثائق وحقوق';

interface SuggestedTopic {
  title: string;
  portal: WikiPortal;
  articleType: ArticleType;
  priority: 'high' | 'medium';
  reason: string;
  outlineHint: string;
  keywords: string[];
  group?: QuickTopicGroup;
  isRedLink?: boolean;
  recommendedDepth?: 'comprehensive' | 'academic-study' | 'biography';
}

interface KeywordCluster {
  clusterName: string;
  portal: WikiPortal;
  searchIntent: string;
  keywords: string[];
}

const QUICK_TOPIC_GROUPS: Array<'الكل' | QuickTopicGroup> = [
  'الكل',
  'أعلام وشخصيات',
  'عشائر ولغة',
  'مدن ومحافظات',
  'دراسات وتاريخ',
  'تراث وثقافة',
  'وثائق وحقوق'
];

const CURATED_UNWRITTEN_TOPICS: SuggestedTopic[] = [
  // 1. أعلام وشخصيات (روابط حمراء عاجلة)
  {
    title: 'طارق المندلاوي',
    portal: 'الشخصيات والأعلام',
    articleType: 'person',
    priority: 'high',
    group: 'أعلام وشخصيات',
    isRedLink: true,
    recommendedDepth: 'biography',
    reason: 'مذكور كرابط أحمر داخل مقالات الموسوعة ولا يملك صفحة سيرة مستقلة بعد.',
    outlineHint: 'النشأة، الدور المجتمعي والسياسي في تمثيل الكرد الفيليين، المبادرات والفعاليات الوطنية.',
    keywords: ['طارق المندلاوي', 'المؤتمر الوطني للكرد الفيليين', 'شخصيات فيلية معاصرة']
  },
  {
    title: 'آراس حبيب',
    portal: 'الشخصيات والأعلام',
    articleType: 'person',
    priority: 'high',
    group: 'أعلام وشخصيات',
    isRedLink: true,
    recommendedDepth: 'biography',
    reason: 'شخصية سياسية ومالية مذكورة كرابط أحمر وتحتاج لتوثيق موسوعي محايد.',
    outlineHint: 'النشأة والتكوين، النشاط السياسي والمؤسسي، دوره في الشأن العام العراقي والفيلي.',
    keywords: ['آراس حبيب', 'شخصيات فيلية سياسية', 'المؤتمر الوطني العراقي', 'الكرد الفيليون']
  },
  {
    title: 'رضا علي',
    portal: 'الشخصيات والأعلام',
    articleType: 'person',
    priority: 'high',
    group: 'أعلام وشخصيات',
    isRedLink: true,
    recommendedDepth: 'biography',
    reason: 'رابط أحمر مهم في توثيق الرواد الفنيين والموسيقيين من أعلام العراق والوسط الفيلي.',
    outlineHint: 'النشأة البغدادية، مسيرته في الغناء والتلحين العراقي، أبرز الأغاني والألحان، الإرث الفني.',
    keywords: ['رضا علي', 'الموسيقى العراقية', 'ملحنون عراقيون', 'أعلام الفن في بغداد']
  },
  {
    title: 'ياس خضر',
    portal: 'الشخصيات والأعلام',
    articleType: 'person',
    priority: 'high',
    group: 'أعلام وشخصيات',
    isRedLink: true,
    recommendedDepth: 'biography',
    reason: 'مذكور كرابط أحمر في مقالات الفنون والمقامات ويستحق توثيق صلته بالمشهد الغنائي العراقي.',
    outlineHint: 'المسيرة الغنائية، أبرز الأعمال والتعاونات اللحنية والشعرية، مكانته في التراث الغنائي العراقي.',
    keywords: ['ياس خضر', 'صوت الأرض', 'الغناء العراقي الأصيل', 'تراث غنائي']
  },
  {
    title: 'زاهد محمد زهدي',
    portal: 'الشخصيات والأعلام',
    articleType: 'person',
    priority: 'high',
    group: 'أعلام وشخصيات',
    isRedLink: true,
    recommendedDepth: 'biography',
    reason: 'شاعر وأديب فيلي مذكور كرابط أحمر يحتاج لسيرة موثّقة لأعماله الأدبية.',
    outlineHint: 'النشأة والتعليم، تجربته الشعرية والأدبية في العراق، أبرز الدواوين والقصائد، أثره الثقافي.',
    keywords: ['زاهد محمد زهدي', 'شعراء كرد فيليون', 'الأدب العراقي الحديث', 'الشعر الفيلي']
  },
  {
    title: 'عبد الرزاق باوي',
    portal: 'الشخصيات والأعلام',
    articleType: 'person',
    priority: 'high',
    group: 'أعلام وشخصيات',
    isRedLink: true,
    recommendedDepth: 'biography',
    reason: 'رابط أحمر في مقالات الأعلام الفيليين ويستحق سيرة توثق عطاءه ومسيرته.',
    outlineHint: 'النشأة والمجتمع الفيلي، المسيرة الثقافية والاجتماعية، أبرز المنجزات والمصادر.',
    keywords: ['عبد الرزاق باوي', 'أعلام الكرد الفيليين', 'تراث بغداد', 'شخصيات فيلية']
  },

  // 2. عشائر ولغة (روابط حمراء عاجلة)
  {
    title: 'قبيلة كلهور (الامتداد اللغوي والثقافي)',
    portal: 'العشائر والأنساب',
    articleType: 'general',
    priority: 'high',
    group: 'عشائر ولغة',
    isRedLink: true,
    recommendedDepth: 'academic-study',
    reason: 'رابط أحمر مهم يفسّر الصلة التاريخية واللغوية بين اللهجة الكلهورية واللهجة الفيلية.',
    outlineHint: 'الجغرافيا التاريخية، الفروع العشائرية، الصلة بلهجة الكرد الفيليين وإقليم كرمانشاه وديالى.',
    keywords: ['قبيلة كلهور', 'اللهجة الكلهورية', 'الكرد الجنوبيون', 'عشائر فيلية']
  },
  {
    title: 'اللهجة الفيلية (الخصائص الصوتية والنحوية)',
    portal: 'القاموس والأمثال',
    articleType: 'general',
    priority: 'high',
    group: 'عشائر ولغة',
    isRedLink: true,
    recommendedDepth: 'academic-study',
    reason: 'رابط أحمر متكرر (3 مرات) ويشكل حجر الزاوية اللغوي للموسوعة.',
    outlineHint: 'التصنيف اللغوي ضمن الكردية الجنوبية، النظام الصوتي والصرفي، الفروق مع السورانية واللرية، نماذج مفردات.',
    keywords: ['اللهجة الفيلية', 'الكردية الجنوبية', 'اللسانيات الكردية', 'اللغة الفيلية']
  },
  {
    title: 'اللر وجبال زاغروس',
    portal: 'العشائر والأنساب',
    articleType: 'general',
    priority: 'high',
    group: 'عشائر ولغة',
    isRedLink: true,
    recommendedDepth: 'academic-study',
    reason: 'رابط أحمر يوضح العمق التاريخي والجغرافي لامتداد لورستان وجبال زاغروس وصلته بالفيليين.',
    outlineHint: 'جغرافيا زاغروس، لورستان الصغرى والكبرى، التداخل التاريخي والثقافي واللغوي مع الكرد الفيليين.',
    keywords: ['اللر', 'جبال زاغروس', 'لورستان الصغرى', 'الجغرافيا التاريخية الفيلية']
  },

  // 3. مدن ومحافظات (روابط حمراء عاجلة)
  {
    title: 'الوجود الفيلي في محافظة واسط',
    portal: 'المدن والمعالم والأسواق',
    articleType: 'place',
    priority: 'high',
    group: 'مدن ومحافظات',
    isRedLink: true,
    recommendedDepth: 'comprehensive',
    reason: 'من أكثر الروابط الحمراء تكراراً في الموسوعة (3 مرات) لارتباطه بالكوت وبدرة وجصان وزرباطية.',
    outlineHint: 'الامتداد الجغرافي في الكوت وبدرة وجصان والحي والنعمانية، العشائر، الاقتصاد والزراعة، وآثار التهجير.',
    keywords: ['الكرد الفيليون في واسط', 'الكوت', 'بدرة وجصان', 'زرباطية']
  },
  {
    title: 'الوجود الفيلي في محافظة ديالى',
    portal: 'المدن والمعالم والأسواق',
    articleType: 'place',
    priority: 'high',
    group: 'مدن ومحافظات',
    isRedLink: true,
    recommendedDepth: 'comprehensive',
    reason: 'رابط أحمر متكرر (3 مرات) يجمع خانقين ومندلي وقزانية وجلولاء والسعدية في سياق جغرافي واحد.',
    outlineHint: 'التوزيع الديموغرافي التاريخي، المدن والقصبات الفيلية، العشائر، والتغيرات الإدارية والديموغرافية.',
    keywords: ['الكرد الفيليون في ديالى', 'خانقين', 'مندلي', 'قزانية وبعقوبة']
  },
  {
    title: 'تاريخ الكرد الفيليين في محافظة ميسان والعمارة',
    portal: 'المدن والمعالم والأسواق',
    articleType: 'place',
    priority: 'high',
    group: 'مدن ومحافظات',
    isRedLink: true,
    recommendedDepth: 'comprehensive',
    reason: 'مرتبطة بالروابط الحمراء المتكررة (محافظة ميسان) وتغطي الوجود الفيلي التاريخي في جنوب العراق.',
    outlineHint: 'الجذور الاستيطانية، الأحياء التجارية في العمارة وعلي الغربي والكميت، العشائر، وأثر التهجير.',
    keywords: ['الكرد الفيليون في ميسان', 'العمارة', 'علي الغربي', 'تاريخ الفيليين في الجنوب']
  },
  {
    title: 'الوجود الفيلي في محافظة البصرة',
    portal: 'المدن والمعالم والأسواق',
    articleType: 'place',
    priority: 'medium',
    group: 'مدن ومحافظات',
    isRedLink: true,
    recommendedDepth: 'comprehensive',
    reason: 'يوثق الوجود التجاري والمينائي والاجتماعي للعائلات الفيلية في البصرة عبر القرن العشرين.',
    outlineHint: 'التجارة عبر ميناء البصرة، الأحياء السكنية، المساهمة التعليمية والثقافية، وحملات التهجير.',
    keywords: ['الكرد الفيليون في البصرة', 'تجارة البصرة', 'تاريخ جنوب العراق', 'عائلات فيلية']
  },
  {
    title: 'الوجود الفيلي في محافظة كركوك',
    portal: 'المدن والمعالم والأسواق',
    articleType: 'place',
    priority: 'medium',
    group: 'مدن ومحافظات',
    isRedLink: true,
    recommendedDepth: 'comprehensive',
    reason: 'رابط أحمر يوثّق الصلات التاريخية والاجتماعية والعمالية للفيليين في كركوك.',
    outlineHint: 'الجذور التاريخية، التنوع الثقافي، العمل في قطاع النفط والتجارة، والروابط مع خانقين وديالى.',
    keywords: ['الكرد الفيليون في كركوك', 'تاريخ كركوك', 'التنوع العراقي']
  },
  {
    title: 'إيلام وبشتكوه في الذاكرة التاريخية الفيلية',
    portal: 'المدن والمعالم والأسواق',
    articleType: 'place',
    priority: 'high',
    group: 'مدن ومحافظات',
    recommendedDepth: 'academic-study',
    reason: 'يربط الامتداد الجغرافي والتاريخي بين إقليم بشتكوه (إيلام) ومحافظات ديالى وواسط وبغداد.',
    outlineHint: 'التاريخ الإداري لبشتكوه، الولاة الفيليون، الروابط الاجتماعية والاقتصادية مع العراق.',
    keywords: ['بشتكوه', 'إيلام', 'ولاة بشتكوه', 'التاريخ الجغرافي الفيلي']
  },

  // 4. دراسات وتاريخ
  {
    title: 'المرأة الكردية الفيلية في الأدب والعمل العام',
    portal: 'المقالات والدراسات',
    articleType: 'general',
    priority: 'high',
    group: 'دراسات وتاريخ',
    recommendedDepth: 'academic-study',
    reason: 'فجوة بحثية واضحة تبرز دور النساء الفيليات في التعليم والصحافة والمقاومة الثقافية.',
    outlineHint: 'الرائدات في التعليم والطب والأدب، دور المرأة خلال سنوات المحنة والشتات، التراث الشفهي.',
    keywords: ['المرأة الكردية الفيلية', 'رائدات فيليات', 'تراث نسائي فيلي', 'أدب فيلي']
  },
  {
    title: 'تاريخ التجارة الفيلية على طريق بغداد – خانقين',
    portal: 'المقالات والدراسات',
    articleType: 'general',
    priority: 'high',
    group: 'دراسات وتاريخ',
    recommendedDepth: 'academic-study',
    reason: 'دراسة اقتصادية تاريخية تربط بين سوق الشورجة وخانقين ومندلي وإيلام.',
    outlineHint: 'الخانات التجارية، شبكات النقل القافلي، العائلات التجارية، والتحولات الاقتصادية في القرن العشرين.',
    keywords: ['التجارة الفيلية', 'طريق بغداد خانقين', 'تجار الشورجة', 'الاقتصاد العراقي الحديث']
  },
  {
    title: 'الصحافة والإعلام الكردي الفيلي في العراق والشتات',
    portal: 'المقالات والدراسات',
    articleType: 'general',
    priority: 'medium',
    group: 'دراسات وتاريخ',
    recommendedDepth: 'academic-study',
    reason: 'يوثّق الصحف والمجلات والإذاعات والمنصات الرقمية التي حفظت الصوت الفيلي.',
    outlineHint: 'البدايات الصحفية في بغداد، صحافة المنفى، الصحف الصادرة بعد 2003، والأرشيف الرقمي.',
    keywords: ['الصحافة الفيلية', 'إعلام الكرد الفيليين', 'صحف كردية في بغداد', 'أرشيف صحفي فيلي']
  },
  {
    title: 'الجالية الكردية الفيلية في أوروبا وأستراليا (الهجرة والاندماج)',
    portal: 'المقالات والدراسات',
    articleType: 'general',
    priority: 'high',
    group: 'دراسات وتاريخ',
    recommendedDepth: 'academic-study',
    reason: 'توثق تاريخ الشتات الفيلي في السويد والدنمارك وبريطانيا وهولندا وأستراليا وحفظ الهوية.',
    outlineHint: 'موجات الهجرة بعد التهجير، المؤسسات الثقافية والجمعيات، الأجيال الجديدة، وقضايا التوثيق الدولي.',
    keywords: ['الشتات الفيلي', 'الكرد الفيليون في أوروبا', 'الكرد الفيليون في أستراليا', 'الهجرة الفيلية']
  },

  // 5. تراث وثقافة
  {
    title: 'المطبخ والأزياء التقليدية للكرد الفيليين',
    portal: 'المقالات والدراسات',
    articleType: 'general',
    priority: 'medium',
    group: 'تراث وثقافة',
    recommendedDepth: 'comprehensive',
    reason: 'موضوع تراثي جاذب للزوار يوثق الهوية اليومية والأزياء الفيلية الأصيلة والمأكولات الشعبية.',
    outlineHint: 'الزي الفيلي الرجالي والنسائي، النقوش والألوان، الأكلات التراثية، وطقوس الضيافة.',
    keywords: ['الأزياء الفيلية', 'المطبخ الكردي الفيلي', 'التراث الشعبي الفيلي', 'الفلكلور الفيلي']
  },
  {
    title: 'الموسيقى والمقامات والغناء الفيلي (الهوره والمور)',
    portal: 'المقالات والدراسات',
    articleType: 'general',
    priority: 'high',
    group: 'تراث وثقافة',
    recommendedDepth: 'academic-study',
    reason: 'دراسة فنية موسيقية توثق فن الهوره والمور والآلات الشعبية وأثرها في الغناء العراقي.',
    outlineHint: 'جذور الهوره والمور، المقامات والآلات الموسيقية، رواد الغناء الفيلي، الحفاظ على التراث الصوتي.',
    keywords: ['مقام الهوره', 'غناء المور الفيلي', 'الموسيقى الكردية الفيلية', 'تراث موسيقي']
  },
  {
    title: 'الأعياد والطقوس الاجتماعية الفيلية',
    portal: 'القاموس والأمثال',
    articleType: 'general',
    priority: 'medium',
    group: 'تراث وثقافة',
    recommendedDepth: 'comprehensive',
    reason: 'توثق نوروز والأعياد الدينية وطقوس الزواج والضيافة والتكافل الاجتماعي في المحلات الفيلية.',
    outlineHint: 'احتفالات نوروز، طقوس الأعراس والمناسبات، المجالس التراثية، والعادات الشعبية المتوارثة.',
    keywords: ['نوروز الفيلي', 'طقوس اجتماعية فيلية', 'عادات وتقاليد الفيليين', 'التراث الاجتماعي']
  },

  // 6. وثائق وحقوق
  {
    title: 'قراءة قانونية في قرارات استعادة الجنسية والتعويضات بعد 2003',
    portal: 'الوثائق والقرارات',
    articleType: 'general',
    priority: 'high',
    group: 'وثائق وحقوق',
    recommendedDepth: 'academic-study',
    reason: 'مرجع قانوني وتوثيقي بالغ الأهمية يشرح الإجراءات والتشريعات العراقية لإنصاف الكرد الفيليين.',
    outlineHint: 'إلغاء قرار 666، قانون الجنسية رقم 26 لسنة 2006، قرار المحكمة الجنائية العليا، والتحديات العملية للتعويض.',
    keywords: ['استعادة الجنسية الفيلية', 'إلغاء قرار 666', 'تعويضات الكرد الفيليين', 'العدالة الانتقالية']
  },
  {
    title: 'أرشيف السجلات التجارية الفيلية في بغداد (1920–1980)',
    portal: 'الوثائق والقرارات',
    articleType: 'general',
    priority: 'medium',
    group: 'وثائق وحقوق',
    recommendedDepth: 'academic-study',
    reason: 'يوثّق الدور الاقتصادي التاريخي للتجار الفيليين في غرفة تجارة بغداد والشورجة وشارع الرشيد.',
    outlineHint: 'غرفة تجارة بغداد، قطاعات الاستيراد والنسيج والمواد الغذائية، السجلات المصادرة بعد 1980.',
    keywords: ['غرفة تجارة بغداد', 'السجلات التجارية الفيلية', 'تجار الشورجة', 'تاريخ اقتصاد بغداد']
  }
];

const BASE_KEYWORD_CLUSTERS: KeywordCluster[] = [
  {
    clusterName: 'التاريخ والهوية والوثائق القانونية',
    portal: 'الوثائق والقرارات',
    searchIntent: 'بحثي وأكاديمي وقانوني',
    keywords: [
      'تاريخ الكرد الفيليين',
      'قرار المحكمة الجنائية العليا الإبادة الفيلية',
      'قرارات إسقاط الجنسية 1980',
      'أرشيف الكرد الفيليين',
      'التهجير القسري للكرد الفيليين',
      'حقوق المواطنة والإنصاف'
    ]
  },
  {
    clusterName: 'الشخصيات والعشائر والأنساب',
    portal: 'العشائر والأنساب',
    searchIntent: 'تراجم وأنساب وتاريخ اجتماعي',
    keywords: [
      'أعلام الكرد الفيليين',
      'عشائر الكرد الفيليين في العراق',
      'ملکشاهي',
      'أركوازي',
      'شوهان',
      'كلهور',
      'زركوش',
      'تجار الشورجة الفيليون'
    ]
  },
  {
    clusterName: 'المدن والجغرافيا التاريخية',
    portal: 'المدن والمعالم والأسواق',
    searchIntent: 'جغرافي وتاريخي محلي',
    keywords: [
      'الكرد الفيليون في بغداد',
      'شارع الكفاح وعقد الأكراد',
      'خانقين ومندلي وبدرة وجصان',
      'زرباطية والكوت',
      'إقليم بشتكوه وإيلام',
      'محافظة ديالى وواسط وميسان'
    ]
  },
  {
    clusterName: 'اللغة والأدب والفنون الشعبية',
    portal: 'القاموس والأمثال',
    searchIntent: 'لغوي وثقافي وتراثي',
    keywords: [
      'اللهجة الكردية الفيلية',
      'قاموس الكردي الفيلي العربي',
      'مقام الهوره الفيلي',
      'أمثال شعبية فيلية',
      'الشعر الفيلي الكلاسيكي',
      'الفلكلور والأزياء الفيلية'
    ]
  }
];

const GENERIC_REDLINK_STOPWORDS = new Set([
  'العراق',
  'بغداد',
  'الإسلام',
  'بوابة الشهداء',
  'أهل السنة والجماعة',
  'شيعة اثنا عشرية'
]);

export function AdminAiArticleAgentPanel({
  articles,
  activeMemberName,
  getAuthToken,
  onPublishGeneratedArticle,
  onOpenArticle
}: AdminAiArticleAgentPanelProps) {
  const [subTab, setSubTab] = useState<'generator' | 'radar'>('generator');

  // Generator Form State
  const [topic, setTopic] = useState('');
  const [portal, setPortal] = useState<WikiPortal>('المقالات والدراسات');
  const [articleType, setArticleType] = useState<ArticleType>('general');
  const [depth, setDepth] = useState<'comprehensive' | 'academic-study' | 'biography'>(
    'comprehensive'
  );
  const [historicalEra, setHistoricalEra] = useState('');
  const [keywordsInput, setKeywordsInput] = useState('');
  const [notes, setNotes] = useState('');
  const [useWebSearch, setUseWebSearch] = useState(true);

  // Generation Output State
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);
  const [draft, setDraft] = useState<GeneratedArticleDraft | null>(null);
  const [generatedKeywords, setGeneratedKeywords] = useState<string[]>([]);
  const [relatedMissing, setRelatedMissing] = useState<string[]>([]);
  const [groundingSources, setGroundingSources] = useState<
    Array<{ title: string; uri: string }>
  >([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishedSuccessTitle, setPublishedSuccessTitle] = useState<string | null>(null);
  const [copiedKeyGroup, setCopiedKeyGroup] = useState<string | null>(null);

  // Quick-Write Suggested Queue State (shown directly inside Generator tab)
  const [quickGroupFilter, setQuickGroupFilter] = useState<'الكل' | QuickTopicGroup>('الكل');
  const [quickSearchQuery, setQuickSearchQuery] = useState('');
  const [isQuickListOpen, setIsQuickListOpen] = useState(true);

  // Radar / AI Topic Suggestions State
  const [radarPortalFilter, setRadarPortalFilter] = useState<WikiPortal | 'الكل'>('الكل');
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);
  const [aiSuggestions, setAiSuggestions] = useState<SuggestedTopic[]>([]);
  const [aiKeywordClusters, setAiKeywordClusters] = useState<KeywordCluster[]>([]);

  const existingTitleSet = useMemo(
    () => new Set(articles.map((a) => a.name.trim())),
    [articles]
  );

  // Live red-link scanner across all articles in Firestore
  const liveRedLinks = useMemo(() => {
    const counts = new Map<string, number>();
    const linkPattern = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;

    for (const art of articles) {
      const chunks = [
        art.summary,
        ...art.sections.map((s) => s.content),
        art.birthplace ?? '',
        art.clanAffiliation ?? '',
        art.relatedClans ?? ''
      ];
      for (const chunk of chunks) {
        for (const match of chunk.matchAll(linkPattern)) {
          const target = match[1]?.trim();
          if (
            target &&
            target.length >= 3 &&
            target.length <= 65 &&
            !existingTitleSet.has(target) &&
            !GENERIC_REDLINK_STOPWORDS.has(target)
          ) {
            counts.set(target, (counts.get(target) ?? 0) + 1);
          }
        }
      }
    }

    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 24)
      .map(([title, mentions]) => ({ title, mentions }));
  }, [articles, existingTitleSet]);

  const activeSuggestedTopics = useMemo(() => {
    const source = aiSuggestions.length > 0 ? aiSuggestions : CURATED_UNWRITTEN_TOPICS;
    return source.filter((item) => {
      if (existingTitleSet.has(item.title.trim())) return false;
      if (radarPortalFilter !== 'الكل' && item.portal !== radarPortalFilter) return false;
      return true;
    });
  }, [aiSuggestions, existingTitleSet, radarPortalFilter]);

  const activeKeywordClusters = useMemo(() => {
    const source = aiKeywordClusters.length > 0 ? aiKeywordClusters : BASE_KEYWORD_CLUSTERS;
    if (radarPortalFilter === 'الكل') return source;
    return source.filter((c) => c.portal === radarPortalFilter);
  }, [aiKeywordClusters, radarPortalFilter]);

  const quickQueueTopics = useMemo(() => {
    const q = quickSearchQuery.trim().toLowerCase();
    return CURATED_UNWRITTEN_TOPICS.filter((item) => {
      if (existingTitleSet.has(item.title.trim())) return false;
      if (quickGroupFilter !== 'الكل' && item.group !== quickGroupFilter) return false;
      if (q) {
        const hay = `${item.title} ${item.portal} ${item.outlineHint} ${item.keywords.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [existingTitleSet, quickGroupFilter, quickSearchQuery]);

  const handlePortalChange = (nextPortal: WikiPortal) => {
    setPortal(nextPortal);
    if (nextPortal === 'الشخصيات والأعلام' || nextPortal === 'بوابة الشهداء') {
      setArticleType('person');
      setDepth('biography');
    } else if (nextPortal === 'المدن والمعالم والأسواق') {
      setArticleType('place');
      setDepth('comprehensive');
    } else if (nextPortal === 'المقالات والدراسات') {
      setArticleType('general');
      setDepth('academic-study');
    } else {
      setArticleType('general');
    }
  };

  const prefillGenerator = (opts: {
    title: string;
    portal?: WikiPortal;
    articleType?: ArticleType;
    depth?: 'comprehensive' | 'academic-study' | 'biography';
    keywords?: string[];
    notes?: string;
  }) => {
    setTopic(opts.title);
    if (opts.portal) setPortal(opts.portal);
    if (opts.articleType) setArticleType(opts.articleType);
    if (opts.depth) setDepth(opts.depth);
    setKeywordsInput(opts.keywords?.length ? opts.keywords.join('، ') : '');
    setNotes(opts.notes ?? '');
    setPublishedSuccessTitle(null);
    setGenError(null);
    setSubTab('generator');
  };

  const runGeneration = async (override?: {
    topic: string;
    portal: WikiPortal;
    articleType: ArticleType;
    depth: 'comprehensive' | 'academic-study' | 'biography';
    historicalEra: string;
    keywords: string;
    notes: string;
  }) => {
    const reqTopic = (override?.topic ?? topic).trim();
    if (!reqTopic || isGenerating) return;

    const reqPortal = override?.portal ?? portal;
    const reqType = override?.articleType ?? articleType;
    const reqDepth = override?.depth ?? depth;
    const reqEra = (override?.historicalEra ?? historicalEra).trim();
    const reqKeywords = (override?.keywords ?? keywordsInput).trim();
    const reqNotes = (override?.notes ?? notes).trim();

    setIsGenerating(true);
    setGenError(null);
    setPublishedSuccessTitle(null);

    try {
      const token = await getAuthToken();
      if (!token) {
        setGenError('تعذّر التحقق من جلسة المشرف. يرجى إعادة تسجيل الدخول بحساب Google.');
        return;
      }

      const res = await fetch('/api/ai/generate-article', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          topic: reqTopic,
          portal: reqPortal,
          articleType: reqType,
          depth: reqDepth,
          historicalEra: reqEra,
          keywords: reqKeywords,
          notes: reqNotes,
          useWebSearch,
          existingTitles: articles.slice(0, 70).map((a) => a.name)
        })
      });

      const data = (await res.json()) as {
        error?: string;
        article?: GeneratedArticleDraft;
        keywords?: string[];
        relatedMissingTopics?: string[];
        groundingSources?: Array<{ title: string; uri: string }>;
      };

      if (!res.ok || !data.article) {
        setGenError(data.error ?? 'حدث خطأ أثناء توليد المقالة. يرجى المحاولة مجدداً.');
        return;
      }

      setDraft(data.article);
      setGeneratedKeywords(data.keywords ?? []);
      setRelatedMissing(data.relatedMissingTopics ?? []);
      setGroundingSources(data.groundingSources ?? []);
    } catch {
      setGenError('تعذّر الاتصال بخادم التوليد. تأكد من استقرار الاتصال وحاول مجدداً.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    await runGeneration();
  };

  const handleQuickInstantGenerate = async (item: SuggestedTopic) => {
    const resolvedDepth =
      item.recommendedDepth ??
      (item.articleType === 'person'
        ? 'biography'
        : item.portal === 'المقالات والدراسات'
          ? 'academic-study'
          : 'comprehensive');
    const kwStr = item.keywords.join('، ');
    prefillGenerator({
      title: item.title,
      portal: item.portal,
      articleType: item.articleType,
      depth: resolvedDepth,
      keywords: item.keywords,
      notes: item.outlineHint
    });
    await runGeneration({
      topic: item.title,
      portal: item.portal,
      articleType: item.articleType,
      depth: resolvedDepth,
      historicalEra: '',
      keywords: kwStr,
      notes: item.outlineHint
    });
  };

  const handleFetchAiSuggestions = async () => {
    if (isSuggesting) return;
    setIsSuggesting(true);
    setSuggestError(null);

    try {
      const token = await getAuthToken();
      if (!token) {
        setSuggestError('يرجى تسجيل الدخول بحساب المشرف لتحديث الاقتراحات الذكية.');
        return;
      }

      const res = await fetch('/api/ai/suggest-topics', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          portal: radarPortalFilter,
          existingTitles: articles.map((a) => a.name).slice(0, 110),
          redLinks: liveRedLinks.map((r) => r.title)
        })
      });

      const data = (await res.json()) as {
        error?: string;
        missingArticles?: SuggestedTopic[];
        keywordClusters?: KeywordCluster[];
      };

      if (!res.ok) {
        setSuggestError(data.error ?? 'تعذّر جلب الاقتراحات الذكية حالياً.');
        return;
      }

      if (data.missingArticles?.length) {
        setAiSuggestions(data.missingArticles);
      }
      if (data.keywordClusters?.length) {
        setAiKeywordClusters(data.keywordClusters);
      }
    } catch {
      setSuggestError('تعذّر الاتصال بخادم الاقتراحات الذكية.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const handlePublishDraft = async () => {
    if (!draft || isPublishing) return;
    setIsPublishing(true);
    setGenError(null);

    try {
      const snapshot: ArticleSnapshot = {
        name: draft.name.trim(),
        subtitle: draft.subtitle.trim() || 'مقالة موسوعية موثّقة في ويكي فيلي',
        portal: draft.portal,
        articleType: draft.articleType,
        summary: draft.summary.trim(),
        field: draft.field.trim() || 'تاريخ وتراث فيلي',
        activeYears: draft.activeYears.trim() || draft.historicalEra.trim() || 'التاريخ الحديث',
        birthDate: draft.birthDate.trim() || undefined,
        deathDate: draft.deathDate.trim() || undefined,
        birthDeath:
          draft.birthDeath.trim() ||
          [draft.birthDate.trim(), draft.deathDate.trim()].filter(Boolean).join(' – ') ||
          draft.historicalEra.trim() ||
          'موثّق',
        birthplace: draft.birthplace.trim() || draft.geographicLocation.trim() || 'العراق',
        clanAffiliation: draft.clanAffiliation.trim() || undefined,
        geographicLocation: draft.geographicLocation.trim() || undefined,
        administrativeRegion: draft.administrativeRegion.trim() || undefined,
        historicalAdminDivision: draft.historicalAdminDivision.trim() || undefined,
        coordinates: draft.coordinates.trim() || undefined,
        populationEstimate: draft.populationEstimate.trim() || undefined,
        relatedClans: draft.relatedClans.trim() || undefined,
        historicalEra: draft.historicalEra.trim() || undefined,
        notableWorks: draft.notableWorks.trim() || 'مادة موسوعية موثّقة',
        infoboxRows: draft.infoboxRows.filter((r) => r.label.trim() && r.value.trim()),
        categories: draft.categories.length > 0 ? draft.categories : [draft.portal],
        subcategories: draft.subcategories.length > 0 ? draft.subcategories : undefined,
        sections: draft.sections.filter((s) => s.title.trim() && s.content.trim()),
        references: draft.references.filter((r) => r.text.trim())
      };

      const toneByPortal: Record<WikiPortal, AccentTone> = {
        'الشخصيات والأعلام': 'lapis',
        'العشائر والأنساب': 'forest',
        'المدن والمعالم والأسواق': 'forest',
        'الوثائق والقرارات': 'bronze',
        'بوابة الشهداء': 'terracotta',
        'القاموس والأمثال': 'bronze',
        'بوابة الفيديو والصور': 'lapis',
        'الخط الزمني': 'bronze',
        'المقالات والدراسات': 'lapis'
      };

      await onPublishGeneratedArticle({
        snapshot,
        author: activeMemberName,
        accentTone: toneByPortal[draft.portal] ?? 'lapis',
        designatedApprovers: [activeMemberName],
        protectionLevel: 'semi-protected',
        publishDirectly: true
      });

      setPublishedSuccessTitle(draft.name.trim());
    } catch {
      setGenError('حدث خطأ أثناء نشر المقالة إلى قاعدة البيانات.');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleCopyKeywords = async (groupKey: string, list: string[]) => {
    try {
      await navigator.clipboard.writeText(list.join('، '));
      setCopiedKeyGroup(groupKey);
      window.setTimeout(() => setCopiedKeyGroup(null), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const publishedMatch = publishedSuccessTitle
    ? articles.find((a) => a.name.trim() === publishedSuccessTitle)
    : null;

  return (
    <div className="space-y-5">
      {/* Agent Header & Mode Switcher */}
      <div className="bg-white border border-[#a2a9b1] rounded p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#3366cc]">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>وكيل التحرير الذكي — متوافق مع قالب ويكي فيلي</span>
          </div>
          <h2 className="wiki-title text-2xl font-bold text-[#202122]">
            توليد المقالات والدراسات ورادار الفجوات المعرفية
          </h2>
          <p className="text-xs text-[#54595d]">
            ولّد مقالات ودراسات جاهزة للنشر بصندوق معلومات، أقسام منهجية، استشهادات مرقمة، وروابط داخلية، أو استكشف المقالات غير المكتوبة والكلمات المفتاحية.
          </p>
        </div>

        <div
          role="tablist"
          aria-label="أوضاع وكيل التوليد"
          className="inline-flex items-center gap-1 p-1 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs self-start sm:self-center shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'generator'}
            onClick={() => setSubTab('generator')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
              subTab === 'generator'
                ? 'bg-[#3366cc] text-white'
                : 'text-[#202122] hover:bg-white'
            }`}
          >
            <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>مولّد المقالات</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'radar'}
            onClick={() => setSubTab('radar')}
            className={`px-3 py-1.5 text-xs font-bold rounded-xs transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
              subTab === 'radar'
                ? 'bg-[#14866d] text-white'
                : 'text-[#202122] hover:bg-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            <span>المقالات غير المكتوبة والكلمات المفتاحية</span>
            <span
              className={`font-mono-tabular px-1.5 py-0.5 rounded-xs text-[10px] ${
                subTab === 'radar' ? 'bg-white/20 text-white' : 'bg-[#eaecf0] text-[#202122]'
              }`}
            >
              {liveRedLinks.length + activeSuggestedTopics.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: Article & Study Generator */}
      {subTab === 'generator' && (
        <div className="space-y-5">
          {/* قائمة الكتابة السريعة: أبرز المقالات والدراسات غير المكتوبة المقترحة حالياً */}
          <section className="bg-white border border-[#a2a9b1] rounded overflow-hidden">
            <div className="px-4 py-3 bg-[#f8f9fa] border-b border-[#eaecf0] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-[#b45309]" aria-hidden="true" />
                <h3 className="text-sm font-bold text-[#202122]">
                  أبرز المقالات والدراسات غير المكتوبة — جاهزة للكتابة السريعة
                </h3>
                <span className="font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded-xs bg-[#eaf3ff] text-[#1a365d] border border-[#c8d8f5]">
                  {quickQueueTopics.length} موضوع
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickListOpen((prev) => !prev)}
                className="text-xs font-semibold text-[#3366cc] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{isQuickListOpen ? 'طي القائمة' : 'عرض القائمة'}</span>
                {isQuickListOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>

            {isQuickListOpen && (
              <div className="p-4 space-y-3">
                {/* شريط تصفية الفئات والبحث السريع */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {QUICK_TOPIC_GROUPS.map((grp) => {
                      const active = quickGroupFilter === grp;
                      return (
                        <button
                          key={grp}
                          type="button"
                          onClick={() => setQuickGroupFilter(grp)}
                          className={`px-2.5 py-1 text-[11px] font-bold rounded-xs border transition cursor-pointer ${
                            active
                              ? 'bg-[#1a365d] text-white border-[#1a365d]'
                              : 'bg-white text-[#202122] border-[#c8ccd1] hover:bg-[#f8f9fa]'
                          }`}
                        >
                          {grp}
                        </button>
                      );
                    })}
                  </div>

                  <div className="relative w-full lg:w-64 shrink-0">
                    <Search
                      className="w-3.5 h-3.5 text-[#72777d] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      value={quickSearchQuery}
                      onChange={(e) => setQuickSearchQuery(e.target.value)}
                      placeholder="ابحث داخل المقترحات..."
                      className="w-full pr-8 pl-2.5 py-1.5 text-xs border border-[#c8ccd1] rounded-xs focus:outline-none focus:border-[#3366cc]"
                    />
                  </div>
                </div>

                {quickQueueTopics.length === 0 ? (
                  <div className="text-xs text-[#54595d] bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-4 text-center">
                    لا توجد مقترحات مطابقة لهذا الفلتر — أو تم نشر جميع المقالات في هذه الفئة بالفعل.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5 max-h-[340px] overflow-y-auto pl-1">
                    {quickQueueTopics.map((item) => {
                      const isCurrentlySelected = topic.trim() === item.title.trim();
                      return (
                        <div
                          key={item.title}
                          className={`border rounded-xs p-3 flex flex-col justify-between gap-2.5 transition ${
                            isCurrentlySelected
                              ? 'bg-[#eaf3ff]/70 border-[#3366cc]'
                              : 'bg-[#fcfcfd] border-[#d8dde3] hover:border-[#3366cc]/60'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="text-xs font-bold text-[#202122] leading-snug">
                                {item.title}
                              </div>
                              {item.isRedLink ? (
                                <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-xs bg-red-50 text-[#ba0000] border border-red-200">
                                  رابط أحمر
                                </span>
                              ) : (
                                <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-xs bg-emerald-50 text-[#14866d] border border-emerald-200">
                                  دراسة مقترحة
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#3366cc] font-medium">
                              {item.portal}
                            </div>
                            <p className="text-[11px] text-[#54595d] leading-relaxed line-clamp-2">
                              {item.outlineHint}
                            </p>
                          </div>

                          <div className="flex items-center gap-1.5 pt-1 border-t border-[#eaecf0]">
                            <button
                              type="button"
                              disabled={isGenerating}
                              onClick={() => void handleQuickInstantGenerate(item)}
                              className="flex-1 px-2.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-50 text-white text-[11px] font-bold rounded-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              {isGenerating && isCurrentlySelected ? (
                                <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                              ) : (
                                <Sparkles className="w-3 h-3" aria-hidden="true" />
                              )}
                              <span>توليد فوري</span>
                            </button>
                            <button
                              type="button"
                              disabled={isGenerating}
                              onClick={() =>
                                prefillGenerator({
                                  title: item.title,
                                  portal: item.portal,
                                  articleType: item.articleType,
                                  depth: item.recommendedDepth,
                                  keywords: item.keywords,
                                  notes: item.outlineHint
                                })
                              }
                              className="px-2.5 py-1.5 bg-white hover:bg-[#f8f9fa] disabled:opacity-50 text-[#202122] border border-[#a2a9b1] text-[11px] font-semibold rounded-xs cursor-pointer"
                            >
                              تعبئة
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </section>

          <form
            onSubmit={handleGenerate}
            className="bg-white border border-[#a2a9b1] rounded p-4 sm:p-5 space-y-4"
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="md:col-span-2">
                <label
                  htmlFor="ai-topic-input"
                  className="block font-bold text-[#202122] mb-1.5"
                >
                  عنوان المقالة أو موضوع الدراسة *
                </label>
                <input
                  id="ai-topic-input"
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="مثال: تاريخ التجارة الفيلية على طريق بغداد - خانقين، أو: طارق المندلاوي، أو: المطبخ والأزياء الفيلية"
                  className="w-full px-3 py-2.5 border border-[#a2a9b1] rounded-xs text-sm focus:outline-none focus:border-[#3366cc]"
                />
              </div>

              <div>
                <label htmlFor="ai-portal-select" className="block font-bold text-[#202122] mb-1.5">
                  البوابة المستهدفة
                </label>
                <select
                  id="ai-portal-select"
                  value={portal}
                  onChange={(e) => handlePortalChange(e.target.value as WikiPortal)}
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white"
                >
                  {WIKI_PORTALS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ai-type-select" className="block font-bold text-[#202122] mb-1.5">
                    نوع القالب (Infobox)
                  </label>
                  <select
                    id="ai-type-select"
                    value={articleType}
                    onChange={(e) => setArticleType(e.target.value as ArticleType)}
                    className="w-full px-2.5 py-2 border border-[#a2a9b1] rounded-xs bg-white"
                  >
                    <option value="general">مقالة / دراسة عامة</option>
                    <option value="person">شخصية وعلم</option>
                    <option value="place">مدينة / معلم جغرافي</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="ai-depth-select" className="block font-bold text-[#202122] mb-1.5">
                    عمق التحرير
                  </label>
                  <select
                    id="ai-depth-select"
                    value={depth}
                    onChange={(e) =>
                      setDepth(e.target.value as 'comprehensive' | 'academic-study' | 'biography')
                    }
                    className="w-full px-2.5 py-2 border border-[#a2a9b1] rounded-xs bg-white"
                  >
                    <option value="comprehensive">مقالة موسوعية متكاملة</option>
                    <option value="academic-study">دراسة بحثية معمّقة</option>
                    <option value="biography">سيرة ذاتية موثّقة</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="ai-era-input" className="block font-bold text-[#202122] mb-1.5">
                  الحقبة الزمنية (اختياري)
                </label>
                <input
                  id="ai-era-input"
                  type="text"
                  value={historicalEra}
                  onChange={(e) => setHistoricalEra(e.target.value)}
                  placeholder="مثال: العهد الملكي والجمهوري، أو: القرن التاسع عشر والعشرون"
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="ai-keywords-input"
                  className="block font-bold text-[#202122] mb-1.5"
                >
                  كلمات مفتاحية للدمج الطبيعي (اختياري)
                </label>
                <input
                  id="ai-keywords-input"
                  type="text"
                  value={keywordsInput}
                  onChange={(e) => setKeywordsInput(e.target.value)}
                  placeholder="مثال: الكرد الفيليون، سوق الشورجة، خانقين، التراث الفيلي"
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="ai-notes-input" className="block font-bold text-[#202122] mb-1.5">
                  محاور خاصة أو مصادر يفضّل التركيز عليها (اختياري)
                </label>
                <textarea
                  id="ai-notes-input"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أضف أي ملاحظات بحثية، أسماء عشائر أو وثائق أو محاور محددة ترغب بتضمينها..."
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs leading-relaxed"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-[#eaecf0]">
              <label className="inline-flex items-center gap-2 text-xs text-[#202122] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useWebSearch}
                  onChange={(e) => setUseWebSearch(e.target.checked)}
                  className="accent-[#3366cc]"
                />
                <Globe className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                <span className="font-semibold">
                  تفعيل البحث المباشر على الويب لتوثيق المراجع (Google Search)
                </span>
              </label>

              <button
                type="submit"
                disabled={isGenerating || !topic.trim()}
                className="px-5 py-2.5 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-60 text-white text-xs sm:text-sm font-bold rounded-xs inline-flex items-center justify-center gap-2 transition cursor-pointer whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>جاري البحث وصياغة قالب ويكي فيلي...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>توليد المقالة بقالب ويكي فيلي</span>
                  </>
                )}
              </button>
            </div>

            {genError && (
              <div
                role="alert"
                className="p-3 bg-red-50 border border-red-200 rounded-xs text-xs text-[#9b1c1c] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{genError}</span>
              </div>
            )}
          </form>

          {/* Published Confirmation */}
          {publishedSuccessTitle && (
            <div className="p-4 bg-[#eefaf5] border border-[#9fd5c8] rounded flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-[#0e4e40]">
                <CheckCircle2 className="w-5 h-5 text-[#14866d] shrink-0" aria-hidden="true" />
                <span>
                  تم اعتماد ونشر مقالة <strong>«{publishedSuccessTitle}»</strong> بنجاح في قاعدة بيانات ويكي فيلي!
                </span>
              </div>
              {publishedMatch && onOpenArticle && (
                <button
                  type="button"
                  onClick={() => onOpenArticle(publishedMatch.id)}
                  className="px-3.5 py-1.5 bg-[#14866d] hover:bg-[#0f6b57] text-white font-bold rounded-xs inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto whitespace-nowrap"
                >
                  <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>فتح المقالة المنشورة</span>
                </button>
              )}
            </div>
          )}

          {/* Editable Generated Article Preview */}
          {draft && (
            <div className="bg-white border border-[#3366cc]/60 rounded overflow-hidden">
              <div className="bg-[#eaf3ff] border-b border-[#b7cff5] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-bold text-[#2a4b8d]">
                    مسودة جاهزة للمراجعة والتعديل قبل النشر
                  </div>
                  <div className="text-sm font-bold text-[#202122] mt-0.5">
                    {draft.name} ·{' '}
                    <span className="text-[#14866d]">{draft.portal}</span> ·{' '}
                    <span className="font-mono-tabular text-[#54595d]">
                      {draft.sections.length} أقسام · {draft.references.length} مراجع
                    </span>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDraft(null)}
                    className="px-3 py-1.5 bg-white hover:bg-[#f8f9fa] border border-[#a2a9b1] text-xs font-semibold text-[#54595d] rounded-xs cursor-pointer"
                  >
                    تفريغ المسودة
                  </button>
                  <button
                    type="button"
                    disabled={isPublishing}
                    onClick={handlePublishDraft}
                    className="px-4 py-1.5 bg-[#14866d] hover:bg-[#0f6b57] disabled:opacity-60 text-white text-xs font-bold rounded-xs inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                        <span>جاري النشر...</span>
                      </>
                    ) : (
                      <>
                        <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>اعتماد ونشر في ويكي فيلي</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-5 text-xs">
                {/* Core Metadata Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-[#202122] mb-1">العنوان الرسمي</label>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs font-bold text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#202122] mb-1">الوصف المختصر</label>
                    <input
                      type="text"
                      value={draft.subtitle}
                      onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                      className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#202122] mb-1">المجال والتخصص</label>
                    <input
                      type="text"
                      value={draft.field}
                      onChange={(e) => setDraft({ ...draft, field: e.target.value })}
                      className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#202122] mb-1">الحقبة التاريخية</label>
                    <input
                      type="text"
                      value={draft.historicalEra}
                      onChange={(e) => setDraft({ ...draft, historicalEra: e.target.value })}
                      className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#202122] mb-1">
                      التصنيفات الرئيسية (مفصولة بفاصلة)
                    </label>
                    <input
                      type="text"
                      value={draft.categories.join('، ')}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          categories: e.target.value
                            .split(/[،,]/)
                            .map((v) => v.trim())
                            .filter(Boolean)
                        })
                      }
                      className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[#202122] mb-1">
                      التصنيفات الفرعية (مفصولة بفاصلة)
                    </label>
                    <input
                      type="text"
                      value={draft.subcategories.join('، ')}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          subcategories: e.target.value
                            .split(/[،,]/)
                            .map((v) => v.trim())
                            .filter(Boolean)
                        })
                      }
                      className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs"
                    />
                  </div>
                </div>

                {/* Lead Summary */}
                <div>
                  <label className="block font-bold text-[#202122] mb-1">
                    المقدمة الموسوعية (Summary)
                  </label>
                  <textarea
                    rows={4}
                    value={draft.summary}
                    onChange={(e) => setDraft({ ...draft, summary: e.target.value })}
                    className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs leading-relaxed text-[13px]"
                  />
                </div>

                {/* Infobox Rows */}
                {draft.infoboxRows.length > 0 && (
                  <div className="space-y-2">
                    <div className="font-bold text-[#202122]">
                      صفوف بطاقة المعلومات الجانبية (Infobox)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {draft.infoboxRows.map((row, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 bg-[#f8f9fa] border border-[#eaecf0] p-2 rounded-xs"
                        >
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => {
                              const next = [...draft.infoboxRows];
                              next[idx] = { ...next[idx], label: e.target.value };
                              setDraft({ ...draft, infoboxRows: next });
                            }}
                            className="w-2/5 px-2 py-1 border border-[#c8ccd1] bg-white rounded-xs font-semibold"
                          />
                          <input
                            type="text"
                            value={row.value}
                            onChange={(e) => {
                              const next = [...draft.infoboxRows];
                              next[idx] = { ...next[idx], value: e.target.value };
                              setDraft({ ...draft, infoboxRows: next });
                            }}
                            className="flex-1 px-2 py-1 border border-[#c8ccd1] bg-white rounded-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Sections */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#202122]">
                      أقسام المقالة ({draft.sections.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          sections: [
                            ...draft.sections,
                            {
                              id: `sec-${Date.now()}`,
                              title: 'قسم إضافي',
                              content: ''
                            }
                          ]
                        })
                      }
                      className="text-[11px] font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>إضافة قسم</span>
                    </button>
                  </div>

                  {draft.sections.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3 space-y-2"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[11px] font-bold text-[#3366cc]">
                          {idx + 1}.
                        </span>
                        <input
                          type="text"
                          value={sec.title}
                          onChange={(e) => {
                            const next = [...draft.sections];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setDraft({ ...draft, sections: next });
                          }}
                          className="flex-1 px-2.5 py-1.5 bg-white border border-[#c8ccd1] rounded-xs font-bold"
                        />
                        {draft.sections.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                sections: draft.sections.filter((_, i) => i !== idx)
                              })
                            }
                            aria-label="حذف القسم"
                            className="p-1.5 text-[#54595d] hover:text-[#b32424] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                      <textarea
                        rows={5}
                        value={sec.content}
                        onChange={(e) => {
                          const next = [...draft.sections];
                          next[idx] = { ...next[idx], content: e.target.value };
                          setDraft({ ...draft, sections: next });
                        }}
                        className="w-full px-3 py-2 bg-white border border-[#c8ccd1] rounded-xs leading-relaxed text-[13px]"
                      />
                    </div>
                  ))}
                </div>

                {/* References */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[#202122]">
                      المراجع والمصادر المرقمة ({draft.references.length})
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          references: [
                            ...draft.references,
                            { id: draft.references.length + 1, text: '' }
                          ]
                        })
                      }
                      className="text-[11px] font-bold text-[#3366cc] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" aria-hidden="true" />
                      <span>إضافة مرجع</span>
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {draft.references.map((ref, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="font-mono-tabular text-[11px] text-[#54595d] w-6 shrink-0">
                          [{ref.id}]
                        </span>
                        <input
                          type="text"
                          value={ref.text}
                          onChange={(e) => {
                            const next = [...draft.references];
                            next[idx] = { ...next[idx], text: e.target.value };
                            setDraft({ ...draft, references: next });
                          }}
                          className="flex-1 px-2.5 py-1.5 border border-[#c8ccd1] rounded-xs"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              references: draft.references.filter((_, i) => i !== idx)
                            })
                          }
                          aria-label="حذف المرجع"
                          className="p-1.5 text-[#54595d] hover:text-[#b32424] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Extracted SEO Keywords + Grounding Web Sources + Follow-up Topics */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#eaecf0]">
                  {generatedKeywords.length > 0 && (
                    <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#202122] inline-flex items-center gap-1.5">
                          <Hash className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                          <span>الكلمات المفتاحية المقترحة للأرشفة</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyKeywords('draft-kw', generatedKeywords)}
                          className="text-[11px] font-semibold text-[#3366cc] hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedKeyGroup === 'draft-kw' ? (
                            <>
                              <Check className="w-3 h-3 text-[#14866d]" />
                              <span className="text-[#14866d]">تم النسخ</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>نسخ</span>
                            </>
                          )}
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {generatedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="px-2 py-0.5 bg-white border border-[#c8ccd1] rounded-xs text-[11px] text-[#202122]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {(groundingSources.length > 0 || relatedMissing.length > 0) && (
                    <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded-xs p-3 space-y-2">
                      {groundingSources.length > 0 && (
                        <div className="space-y-1">
                          <div className="font-bold text-[#202122] inline-flex items-center gap-1.5">
                            <Globe className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                            <span>مصادر الويب الموثّقة (Google Search)</span>
                          </div>
                          <ul className="space-y-1">
                            {groundingSources.slice(0, 5).map((src) => (
                              <li key={src.uri}>
                                <a
                                  href={src.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[11px] text-[#3366cc] hover:underline inline-flex items-center gap-1 break-all"
                                >
                                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                                  <span>{src.title}</span>
                                </a>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {relatedMissing.length > 0 && (
                        <div className="pt-2 border-t border-[#eaecf0] space-y-1.5">
                          <div className="font-bold text-[#202122]">
                            مقالات مرتبطة مقترحة للكتابة لاحقاً:
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {relatedMissing.map((item) => (
                              <button
                                key={item}
                                type="button"
                                onClick={() => prefillGenerator({ title: item, portal })}
                                className="px-2 py-1 bg-white hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-[11px] text-[#3366cc] font-medium cursor-pointer"
                              >
                                + {item}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Unwritten Articles & Keywords Radar */}
      {subTab === 'radar' && (
        <div className="space-y-5">
          {/* Controls bar */}
          <div className="bg-white border border-[#a2a9b1] rounded p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="radar-portal-select" className="font-bold text-[#202122]">
                نطاق التحليل:
              </label>
              <select
                id="radar-portal-select"
                value={radarPortalFilter}
                onChange={(e) => setRadarPortalFilter(e.target.value as WikiPortal | 'الكل')}
                className="px-2.5 py-1.5 border border-[#a2a9b1] rounded-xs bg-white"
              >
                <option value="الكل">جميع البوابات ({WIKI_PORTALS.length})</option>
                {WIKI_PORTALS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={isSuggesting}
              onClick={handleFetchAiSuggestions}
              className="px-4 py-2 bg-[#14866d] hover:bg-[#0f6b57] disabled:opacity-60 text-white font-bold rounded-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              {isSuggesting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  <span>جاري تحليل فجوات الموسوعة...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>تحديث الاقتراحات والكلمات المفتاحية بالذكاء الاصطناعي</span>
                </>
              )}
            </button>
          </div>

          {suggestError && (
            <div
              role="alert"
              className="p-3 bg-red-50 border border-red-200 rounded-xs text-xs text-[#9b1c1c] flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{suggestError}</span>
            </div>
          )}

          {/* 1. Live Red Links extracted from current encyclopedia */}
          <section className="bg-white border border-[#a2a9b1] rounded p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-[#202122] inline-flex items-center gap-1.5">
                  <Link2 className="w-4 h-4 text-[#ba0000]" aria-hidden="true" />
                  <span>الروابط الحمراء غير المكتوبة (ممسوحة تلقائياً من مقالات الموسوعة)</span>
                </h3>
                <p className="text-[11px] text-[#54595d] mt-0.5">
                  مواضيع وأعلام ومناطق مذكورة داخل المقالات الحالية بصيغة [[رابط]] ولم تُنشأ لها صفحات بعد. انقر على أي موضوع لتوليده فوراً.
                </p>
              </div>
              <span className="font-mono-tabular text-xs font-bold text-[#ba0000]">
                {liveRedLinks.length} رابط أحمر
              </span>
            </div>

            {liveRedLinks.length === 0 ? (
              <p className="text-xs text-[#54595d] py-3">
                ممتاز! جميع الروابط الداخلية الحالية مكتوبة ومرتبطة بمقالات منشورة.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {liveRedLinks.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => prefillGenerator({ title: item.title })}
                    className="group px-3 py-1.5 bg-[#fef2f2] hover:bg-[#3366cc] border border-[#f2c2c2] hover:border-[#3366cc] rounded-xs text-xs text-[#9b1c1c] hover:text-white transition inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="font-semibold">{item.title}</span>
                    <span className="font-mono-tabular text-[10px] opacity-80">
                      ({item.mentions}×)
                    </span>
                    <Wand2 className="w-3 h-3 opacity-70 group-hover:opacity-100" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* 2. Prioritized Unwritten Articles & Studies */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm text-[#202122] inline-flex items-center gap-1.5">
                <Search className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                <span>المقالات والدراسات المقترحة غير المكتوبة ({activeSuggestedTopics.length})</span>
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeSuggestedTopics.map((item) => (
                <article
                  key={item.title}
                  className="bg-white border border-[#a2a9b1] rounded p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-[#14866d]">{item.portal}</span>
                      <span
                        className={`px-2 py-0.5 rounded-xs font-bold ${
                          item.priority === 'high'
                            ? 'bg-amber-50 border border-amber-300 text-[#8a5300]'
                            : 'bg-[#f8f9fa] border border-[#c8ccd1] text-[#54595d]'
                        }`}
                      >
                        {item.priority === 'high' ? 'أولوية عالية' : 'أولوية متوسطة'}
                      </span>
                    </div>

                    <h4 className="wiki-title text-lg font-bold text-[#202122] leading-snug">
                      {item.title}
                    </h4>

                    <p className="text-xs text-[#54595d] leading-relaxed">{item.reason}</p>
                    <p className="text-[11px] text-[#202122] bg-[#f8f9fa] border border-[#eaecf0] px-2.5 py-1.5 rounded-xs">
                      <strong>المحاور:</strong> {item.outlineHint}
                    </p>

                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {item.keywords.map((kw) => (
                        <span
                          key={kw}
                          className="text-[10.5px] px-2 py-0.5 bg-[#eaf3ff] text-[#2a4b8d] rounded-xs"
                        >
                          #{kw}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[#eaecf0] flex items-center justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        prefillGenerator({
                          title: item.title,
                          portal: item.portal,
                          articleType: item.articleType,
                          keywords: item.keywords,
                          notes: item.outlineHint
                        })
                      }
                      className="px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs inline-flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>توليد هذه المقالة الآن</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 3. SEO & Archival Keyword Clusters */}
          <section className="space-y-3">
            <h3 className="font-bold text-sm text-[#202122] inline-flex items-center gap-1.5">
              <Hash className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
              <span>مجموعات الكلمات المفتاحية المقترحة للبحث والأرشفة</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeKeywordClusters.map((cluster) => (
                <div
                  key={cluster.clusterName}
                  className="bg-white border border-[#a2a9b1] rounded p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold text-[#14866d]">{cluster.portal}</div>
                      <h4 className="font-bold text-sm text-[#202122] mt-0.5">
                        {cluster.clusterName}
                      </h4>
                      <div className="text-[11px] text-[#54595d]">{cluster.searchIntent}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopyKeywords(cluster.clusterName, cluster.keywords)}
                      className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-[11px] font-semibold text-[#3366cc] inline-flex items-center gap-1 cursor-pointer shrink-0"
                    >
                      {copiedKeyGroup === cluster.clusterName ? (
                        <>
                          <Check className="w-3 h-3 text-[#14866d]" />
                          <span className="text-[#14866d]">نُسخت</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>نسخ الكل</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {cluster.keywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() =>
                          prefillGenerator({
                            title: kw,
                            portal: cluster.portal,
                            keywords: cluster.keywords.slice(0, 5)
                          })
                        }
                        title="انقر لتوليد مقالة حول هذه الكلمة المفتاحية"
                        className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#eaecf0] hover:border-[#3366cc] rounded-xs text-[11px] text-[#202122] hover:text-[#3366cc] transition cursor-pointer"
                      >
                        {kw}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
