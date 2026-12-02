import {
  Article,
  ArticleType,
  WikiPortal,
  getEffectiveSubcategories
} from '../types/encyclopedia';

export type AutoLinkKind = 'article' | 'category' | 'subcategory' | 'missing';

export interface AutoLinkEntry {
  phrase: string;
  target: string;
  kind: AutoLinkKind;
  suggestedPortal?: WikiPortal;
  suggestedType?: ArticleType;
}

export interface WikiAutoLinkIndex {
  termMap: Map<string, AutoLinkEntry>;
  regex: RegExp | null;
  aliasToArticleId: Record<string, string>;
}

const ARABIC_WORD_CHAR_CLASS = '[\\u0621-\\u064A\\u0671-\\u06D3\\u0660-\\u0669A-Za-z0-9_]';

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function stripRawMarkupForScan(text: string): string {
  return text
    .replace(/\{\|[\s\S]*?\|\}/g, ' ')
    .replace(/\[\[([^\]|]+?)\|([^\]]+?)\]\]/g, ' $2 ')
    .replace(/\[\[([^\]]+?)\]\]/g, ' $1 ')
    .replace(/'''|''/g, ' ')
    .replace(/\[\d+\]/g, ' ')
    .replace(/={2,4}/g, ' ')
    .replace(/https?:\/\/\S+/g, ' ');
}

/**
 * قائمة الكلمات والأعلام والأماكن والعشائر والمصطلحات التاريخية الأساسية في الفضاء الفيلي والعراقي
 * تُربط تلقائياً باللون الأزرق إن كانت صفحتها موجودة، وباللون الأحمر (Red Link) لكتابتها لاحقاً إن لم تُنشأ بعد.
 */
const CURATED_ENCYCLOPEDIA_ENTITIES: Array<{
  phrase: string;
  target?: string;
  portal: WikiPortal;
  type: ArticleType;
}> = [
  // مدن وأقاليم ومواقع جغرافية
  { phrase: 'بغداد', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'محافظة ديالى', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'ديالى', target: 'محافظة ديالى', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'محافظة واسط', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'واسط', target: 'محافظة واسط', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'محافظة ميسان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'ميسان', target: 'محافظة ميسان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'محافظة البصرة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'البصرة', target: 'محافظة البصرة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'محافظة كركوك', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'كركوك', target: 'محافظة كركوك', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'محافظة السليمانية', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'السليمانية', target: 'محافظة السليمانية', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'أربيل', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'حلبجة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'طوزخورماتو', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'الكوت', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'العمارة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'علي الغربي', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'زرباطية', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'جصان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'قزانية', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'جلولاء', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'السعدية', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'المقدادية', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'بعقوبة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'الخالص', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'حوض حمرين', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'الصويرة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'قلعة سكر', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'الديوانية', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'النجف', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'كربلاء', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'سوق الشورجة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'الشورجة', target: 'سوق الشورجة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'عقد الأكراد', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'الكرادة', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'كمب الكيلاني', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'الباب الشرقي', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'محافظة كرمانشاه', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'كرمانشاه', target: 'محافظة كرمانشاه', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'كرمنشاه', target: 'محافظة كرمانشاه', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'لرستان الصغرى', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'لرستان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'بيشكوه', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'ماسبذان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'خوزستان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'شيراز', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'خراسان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'مهران', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'دهلران', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'آبدانان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'قصر شيرين', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'هليلان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'جبال زاغروس', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'زاغروس', target: 'جبال زاغروس', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'جبال كبيركوه', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'كبيركوه', target: 'جبال كبيركوه', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'نهر الوند', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'إقليم كردستان', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'ملبورن', portal: 'المدن والمعالم والأسواق', type: 'place' },

  // قبائل وعشائر وتجمعات لم تُنشأ صفحاتها المستقلة بعد
  { phrase: 'عشيرة بولي', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'القيتول', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'القيطول', target: 'القيتول', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'ميشخاس', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'ورمزيار', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'ريزه وند', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الملخطاوي', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'عشيرة الدوسان', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الدوسان', target: 'عشيرة الدوسان', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'قبيلة الباجلان', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الباجلان', target: 'قبيلة الباجلان', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'قبائل اللك', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'اللك', target: 'قبائل اللك', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'اللر الفيليين', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'اللور', target: 'قبائل اللور', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'قبيلة بني لام', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'بني لام', target: 'قبيلة بني لام', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'البيرانوند', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الدلفان', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'ديركوند', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'عشيرة الزنكنة', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الزنكنة', target: 'عشيرة الزنكنة', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الباوية', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'كلاواي', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'المندلاويون', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'البدراويون', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الجصانيون', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الزرباطيون', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'الكاكائية', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'مجلس عشائر الكرد الفيليين', portal: 'العشائر والأنساب', type: 'general' },

  // شخصيات تاريخية وباحثون ومؤرخون مذكورون في المقالات
  { phrase: 'رضا شاه بهلوي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'رضا شاه', target: 'رضا شاه بهلوي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'كريم خان زند', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'يد الله خان', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'الشيخ عدنان حميد شفي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'محمد أمين زكي بك', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'أوليا جلبي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'محمد خورشيد باشا', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'نجم سلمان مهدي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'ستيفن لونكريك', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'حسين علي رزم آرا', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'مهدي التميمي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'داوود خان كلهر', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'الأمير موسى خميس', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'فرامرز أسدي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'حمد الله المستوفي', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'بيير أوبرلينغ', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'جلبير لازار', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'إسماعيل فتاح', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'حبيب بورجيان', portal: 'الشخصيات والأعلام', type: 'person' },
  { phrase: 'الشيخ فاروق علي بيك عيسى الأركوازي', portal: 'الشخصيات والأعلام', type: 'person' },

  // محطات ووثائق ومصطلحات تاريخية وثقافية
  { phrase: 'سلالة الولاة السلويزيين', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'سلالة الولاة', target: 'سلالة الولاة السلويزيين', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'الأتابكة الخورشيديين', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'معاهدة زهاب', portal: 'الوثائق والقرارات', type: 'general' },
  { phrase: 'بروتوكول القسطنطينية', portal: 'الوثائق والقرارات', type: 'general' },
  { phrase: 'قرار مجلس قيادة الثورة رقم 666', portal: 'الوثائق والقرارات', type: 'general' },
  { phrase: 'الإمارة النخودية', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'غرفة تجارة بغداد', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'موسوعة عشائر العراق', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'شرفنامه', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'تأريخ الفيلية', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'اللهجة الكردية الجنوبية', portal: 'القاموس والأمثال', type: 'general' },
  { phrase: 'اللهجة الفيلية', portal: 'القاموس والأمثال', type: 'general' },
  { phrase: 'الموسوعة الإيرانية', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'المحكمة الجنائية العراقية العليا', portal: 'الوثائق والقرارات', type: 'general' },
  { phrase: 'الحزب الديمقراطي الكردستاني', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'الاتحاد الوطني الكردستاني', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'الحرب العراقية–الإيرانية', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'نظام التوشمال', portal: 'العشائر والأنساب', type: 'general' },
  { phrase: 'سجن أبو غريب', portal: 'بوابة الشهداء', type: 'general' },
  { phrase: 'جامعة بغداد', portal: 'المدن والمعالم والأسواق', type: 'place' },
  { phrase: 'مؤسسة المدى', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'مركز الذاكرة الفيلية للدراسات والتنمية', portal: 'المقالات والدراسات', type: 'general' },
  { phrase: 'العهد الصفوي', portal: 'المقالات والدراسات', type: 'general' }
];

/**
 * بادئات العبارات الاسمية المميزة لاكتشاف الكلمات المكررة ذات القيمة الموسوعية عبر المقالات ديناميكياً
 */
const REPEATED_ENTITY_PREFIX_REGEX =
  /(?:^|[^\u0621-\u064A\u0671-\u06D3])((?:قبيلة|عشيرة|محافظة|قضاء|ناحية|إقليم|إمارة|سلالة|معاهدة|قرار|جامعة|مركز|مؤسسة|جريدة|صحيفة|موسوعة|كتاب|ديوان|مهرجان|اتحاد|مجلس|حزب|مضيق|جبل|جبال|نهر|سوق)\s+(?:[\u0621-\u064A\u0671-\u06D3]{3,18})(?:\s+ال[\u0621-\u064A\u0671-\u06D3]{3,16})?)/g;

const GENERIC_PHRASE_BLACKLIST = new Set([
  'محافظة من',
  'قضاء على',
  'عشيرة من',
  'قبيلة من',
  'قرار من',
  'مركز في',
  'مجلس من',
  'كتاب في',
  'جامعة في',
  'سوق في',
  'إقليم في',
  'عشيرة أخرى',
  'قبيلة أخرى',
  'عشيرة واحدة',
  'قبيلة واحدة',
  'موسوعة أخرى'
]);

/**
 * يستخرج العبارات الاسمية الموسوعية المتكررة عبر أكثر من مقالة (أو 3 مرات على الأقل في الموسوعة)
 * ليتم تحويلها تلقائياً إلى روابط تشعبية (زرقاء إن وُجدت، أو حمراء إن لم تُكتب صفحتها بعد).
 */
function extractRepeatedCorpusPhrases(articles: Article[]): string[] {
  const docCount = new Map<string, Set<string>>();
  const totalCount = new Map<string, number>();

  for (const art of articles) {
    const combined = stripRawMarkupForScan(
      [art.summary, ...art.sections.map((s) => `${s.title} ${s.content}`)].join('\n')
    );

    REPEATED_ENTITY_PREFIX_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = REPEATED_ENTITY_PREFIX_REGEX.exec(combined)) !== null) {
      const phrase = m[1].replace(/\s+/g, ' ').trim();
      if (phrase.length < 7 || phrase.length > 42) continue;
      if (GENERIC_PHRASE_BLACKLIST.has(phrase)) continue;

      let docs = docCount.get(phrase);
      if (!docs) {
        docs = new Set<string>();
        docCount.set(phrase, docs);
      }
      docs.add(art.id);
      totalCount.set(phrase, (totalCount.get(phrase) ?? 0) + 1);
    }
  }

  const repeated: string[] = [];
  for (const [phrase, docs] of docCount.entries()) {
    const count = totalCount.get(phrase) ?? 0;
    if (docs.size >= 2 || count >= 3) {
      repeated.push(phrase);
    }
  }
  return repeated;
}

/**
 * يستنتج نوع المقالة والبوابة الأنسب تلقائياً عند النقر على رابط أحمر لإنشاء مقالته
 */
export function inferDraftMetadataFromTitle(title: string): {
  articleType: ArticleType;
  portal: WikiPortal;
} {
  const t = title.trim();

  if (/(?:شهيد|شهداء|سجن أبو غريب|مقابر|مقبرة|تغييب|المغيبين|ليلى قاسم)/.test(t)) {
    return { articleType: /ليلى قاسم/.test(t) ? 'person' : 'general', portal: 'بوابة الشهداء' };
  }

  if (
    /^(?:الشيخ|الدكتور|د\.|الأستاذ|الأمير|الحاج|السيد)\s+/.test(t) ||
    /(?:خان|باشا|بك|بهلوي|زند|جلبي|المستوفي|المندلاوي|القره لوسي|الزركوشي|الونداوي|الأركوازي|كلهور|كلهر|لونكريك|أوبرلينغ|لازار|بورجيان|مهدي|أسدي|التميمي|رزم آرا)$/.test(
      t
    )
  ) {
    return { articleType: 'person', portal: 'الشخصيات والأعلام' };
  }

  if (
    /^(?:محافظة|قضاء|ناحية|مدينة|إقليم|جبل|جبال|نهر|حوض|سوق|محلة|جامعة)\s+/.test(t) ||
    /^(?:بغداد|ديالى|واسط|ميسان|البصرة|كركوك|السليمانية|أربيل|حلبجة|طوزخورماتو|الكوت|العمارة|علي الغربي|زرباطية|جصان|قزانية|جلولاء|السعدية|المقدادية|بعقوبة|الخالص|الصويرة|قلعة سكر|الديوانية|النجف|كربلاء|الشورجة|عقد الأكراد|الكرادة|كمب الكيلاني|الباب الشرقي|كرمانشاه|لرستان|لرستان الصغرى|بيشكوه|ماسبذان|خوزستان|شيراز|خراسان|مهران|دهلران|آبدانان|قصر شيرين|هليلان|زاغروس|كبيركوه|ملبورن)$/.test(
      t
    )
  ) {
    return { articleType: 'place', portal: 'المدن والمعالم والأسواق' };
  }

  if (
    /^(?:قبيلة|قبائل|عشيرة|عشائر|آل|بني|مجلس عشائر)\s+/.test(t) ||
    /(?:وندي|وند|كوند|القيتول|ميشخاس|ورمزيار|الملخطاوي|الدوسان|الباجلان|اللك|اللور|الزنكنة|الباوية|كلاواي|المندلاويون|البدراويون|الجصانيون|الزرباطيون|التوشمال)/.test(
      t
    )
  ) {
    return { articleType: 'general', portal: 'العشائر والأنساب' };
  }

  if (/^(?:معاهدة|بروتوكول|قرار|المحكمة|قانون|مرسوم)/.test(t)) {
    return { articleType: 'general', portal: 'الوثائق والقرارات' };
  }

  if (/(?:لهجة|اللهجة|قاموس|معجم|مثل\s+|أمثال)/.test(t)) {
    return { articleType: 'general', portal: 'القاموس والأمثال' };
  }

  if (
    /^(?:سلالة|الأتابكة|الإمارة|الحرب|انتفاضة|سياسة|العهد)/.test(t) ||
    /(?:موسوعة|شرفنامه|تأريخ|الكاكائية|موسيقى|هوره|شعر|أدب|حزب|الحزب|الاتحاد|غرفة تجارة|مؤسسة|مركز|جريدة|صحيفة)/.test(
      t
    )
  ) {
    return { articleType: 'general', portal: 'المقالات والدراسات' };
  }

  return { articleType: 'general', portal: 'المقالات والدراسات' };
}

/**
 * يبني فهرس الربط التشعبي التلقائي الكامل للموسوعة (مقالات قائمة + تصنيفات رئيسية وفرعية + مصطلحات مكررة + روابط حمراء)
 */
export function buildWikiAutoLinkIndex(articles: Article[]): WikiAutoLinkIndex {
  const termMap = new Map<string, AutoLinkEntry>();
  const aliasToArticleId: Record<string, string> = {};
  const articleIdByExactName = new Map<string, string>();
  const articleById = new Map<string, Article>();

  for (const art of articles) {
    articleIdByExactName.set(art.name.trim(), art.id);
    articleById.set(art.id, art);
  }

  const registerArticleAlias = (phrase: string, articleId: string) => {
    const cleanPhrase = phrase.trim();
    const targetArt = articleById.get(articleId);
    if (!cleanPhrase || cleanPhrase.length < 3 || !targetArt) return;
    aliasToArticleId[cleanPhrase] = targetArt.id;
    if (!termMap.has(cleanPhrase)) {
      termMap.set(cleanPhrase, {
        phrase: cleanPhrase,
        target: targetArt.name,
        kind: 'article',
        suggestedPortal: targetArt.portal,
        suggestedType: targetArt.articleType
      });
    }
  };

  // 1) جميع المقالات الموجودة فعلياً (روابط زرقاء)
  for (const art of articles) {
    const title = art.name.trim();
    if (title.length >= 2) {
      termMap.set(title, {
        phrase: title,
        target: title,
        kind: 'article',
        suggestedPortal: art.portal,
        suggestedType: art.articleType
      });
    }

    // أسماء مختصرة طبيعية للمقالات القائمة
    const shortWithoutPrefix = title
      .replace(/^(?:الدكتور|الشيخ|قبيلة|عشيرة)\s+/u, '')
      .trim();
    if (
      shortWithoutPrefix &&
      shortWithoutPrefix !== title &&
      shortWithoutPrefix.length >= 4 &&
      !articleIdByExactName.has(shortWithoutPrefix)
    ) {
      registerArticleAlias(shortWithoutPrefix, art.id);
    }
  }

  // مرادفات دقيقة لمقالات قائمة فعلاً في الموسوعة (زرقاء)
  const explicitArticleAliases: Array<[string, string]> = [
    ['الملكشاهي', 'malakshahi-tribe'],
    ['ملك شاهي', 'malakshahi-tribe'],
    ['القره أولوس', 'qaralusi-tribe'],
    ['القره لوسي', 'qaralusi-tribe'],
    ['السورميري', 'suramiri-tribe'],
    ['سويره ميري', 'suramiri-tribe'],
    ['سوره ميري', 'suramiri-tribe'],
    ['بشتكوه', 'pushtkuh-ilam-region'],
    ['إقليم بشتكوه', 'pushtkuh-ilam-region'],
    ['محافظة إيلام', 'pushtkuh-ilam-region'],
    ['إيلام', 'pushtkuh-ilam-region'],
    ['الشوهان', 'shohan-kordali-khezel-tribes'],
    ['الكردالية', 'shohan-kordali-khezel-tribes'],
    ['الخزل', 'shohan-kordali-khezel-tribes'],
    ['الهوره', 'hora-feyli-music-arts'],
    ['الهورة', 'hora-feyli-music-arts'],
    ['فن الهوره', 'hora-feyli-music-arts'],
    ['الچوبي', 'feyli-heritage-and-arts'],
    ['لهجة فيلية', 'feyli-language-dictionary'],
    ['اللهجة الفيلية', 'feyli-language-dictionary'],
    ['اللهجة الكردية الجنوبية', 'feyli-language-dictionary'],
    ['قاموس اللهجة الفيلية', 'feyli-language-dictionary'],
    ['كرد فيليون', 'feyli-kurds-overview'],
    ['الكرد الفيليون', 'feyli-kurds-overview'],
    ['خانقين ومندلي وبدرة', 'khanaqin-mandali-places'],
    ['خانقين', 'khanaqin-mandali-places'],
    ['مندلي', 'khanaqin-mandali-places'],
    ['بدرة', 'khanaqin-mandali-places'],
    ['عشيرة بولي', 'boli-tribe'],
    ['قبيلة بولي', 'boli-tribe'],
    ['القيتول', 'qaytul-tribe'],
    ['القيطول', 'qaytul-tribe'],
    ['ميشخاس', 'mishkhas-warmazyar-rizawand-tribes'],
    ['ورمزيار', 'mishkhas-warmazyar-rizawand-tribes'],
    ['ريزه وند', 'mishkhas-warmazyar-rizawand-tribes'],
    ['الملخطاوي', 'malkhatawi-sayfi-tribes'],
    ['المندلاويون', 'feyli-regional-urban-groups'],
    ['البدراويون', 'feyli-regional-urban-groups'],
    ['الجصانيون', 'feyli-regional-urban-groups'],
    ['الزرباطيون', 'feyli-regional-urban-groups'],
    ['العشائر الكردية السبع', 'arabization-seven-tribes'],
    ['تعريب العشائر السبع', 'arabization-seven-tribes'],
    ['إسقاط الجنسية والتهجير', 'feyli-historical-displacement']
  ];

  for (const [alias, targetId] of explicitArticleAliases) {
    registerArticleAlias(alias, targetId);
  }

  // 2) جميع التصنيفات الرئيسية والفرعية الموجودة في الموسوعة (روابط زرقاء تفتح صفحة التصنيف)
  const categorySet = new Set<string>();
  const subcategorySet = new Set<string>();
  for (const art of articles) {
    for (const cat of art.categories) {
      const clean = cat.trim();
      if (clean.length >= 4) categorySet.add(clean);
    }
    for (const sub of getEffectiveSubcategories(art)) {
      const clean = sub.trim();
      if (clean.length >= 4) subcategorySet.add(clean);
    }
  }

  for (const cat of categorySet) {
    if (!termMap.has(cat)) {
      termMap.set(cat, {
        phrase: cat,
        target: cat,
        kind: 'category'
      });
    }
  }

  for (const sub of subcategorySet) {
    if (!termMap.has(sub)) {
      termMap.set(sub, {
        phrase: sub,
        target: sub,
        kind: 'subcategory'
      });
    }
  }

  // 3) الكيانات الموسوعية المختارة (تظهر باللون الأحمر إذا لم توجد صفحتها بعد، وتتحول للأزرق تلقائياً فور إنشائها)
  for (const entity of CURATED_ENCYCLOPEDIA_ENTITIES) {
    const phrase = entity.phrase.trim();
    const target = (entity.target ?? entity.phrase).trim();
    if (termMap.has(phrase)) continue;

    // إذا كانت الصفحة الهدف قد أُنشئت بالفعل كمقالة، اربطها كمقالة زرقاء
    if (articleIdByExactName.has(target)) {
      registerArticleAlias(phrase, articleIdByExactName.get(target)!);
      continue;
    }

    // وإلا اربطها كرابط أحمر (missing) لكتابتها لاحقاً
    termMap.set(phrase, {
      phrase,
      target,
      kind: 'missing',
      suggestedPortal: entity.portal,
      suggestedType: entity.type
    });
  }

  // 4) الكلمات والعبارات الموسوعية المتكررة ديناميكياً عبر مقالات الموسوعة
  const repeatedPhrases = extractRepeatedCorpusPhrases(articles);
  for (const phrase of repeatedPhrases) {
    if (termMap.has(phrase)) continue;
    if (articleIdByExactName.has(phrase)) continue;
    const inferred = inferDraftMetadataFromTitle(phrase);
    termMap.set(phrase, {
      phrase,
      target: phrase,
      kind: 'missing',
      suggestedPortal: inferred.portal,
      suggestedType: inferred.articleType
    });
  }

  // ترتيب العبارات من الأطول إلى الأقصر لمنع التداخل الجزئي
  const sortedPhrases = Array.from(termMap.keys()).sort((a, b) => b.length - a.length);

  if (sortedPhrases.length === 0) {
    return { termMap, regex: null, aliasToArticleId };
  }

  const alternation = sortedPhrases.map(escapeRegex).join('|');
  // السماح بواو العطف أو حرف جر ملتصق اختياري (و/ف/ب/ك) في بداية الكلمة مع الحفاظ على حدود الكلمة العربية
  const regex = new RegExp(
    `(?<!${ARABIC_WORD_CHAR_CLASS})([وفبك])?(${alternation})(?!${ARABIC_WORD_CHAR_CLASS})`,
    'g'
  );

  return { termMap, regex, aliasToArticleId };
}

/**
 * يستخرج قائمة فريدة بجميع الروابط الحمراء (الصفحات غير المكتوبة بعد) الموجودة داخل مقالة معينة
 * سواء كانت صريحة [[...]] أو مكتشفة تلقائياً عبر الفهرس.
 */
export function collectRedLinksInArticle(
  article: Article,
  index: WikiAutoLinkIndex,
  existingTitlesSet: Set<string>
): string[] {
  const redTargets = new Set<string>();
  const currentTitle = article.name.trim();

  const allText = [
    article.summary,
    ...article.sections.map((s) => `${s.title}\n${s.content}`),
    ...(article.infoboxRows ?? []).map((r) => r.value)
  ].join('\n');

  // 1) الروابط الصريحة [[هدف]] أو [[هدف|نص]]
  const explicitRe = /\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g;
  let em: RegExpExecArray | null;
  while ((em = explicitRe.exec(allText)) !== null) {
    const target = em[1].trim();
    if (!target || target === currentTitle) continue;
    if (existingTitlesSet.has(target)) continue;
    if (index.aliasToArticleId[target]) continue;
    const entry = index.termMap.get(target);
    if (entry && (entry.kind === 'article' || entry.kind === 'category' || entry.kind === 'subcategory')) {
      continue;
    }
    redTargets.add(target);
  }

  // 2) الكلمات المكتشفة تلقائياً في النص العادي
  if (index.regex) {
    const plain = stripRawMarkupForScan(allText);
    const re = new RegExp(index.regex.source, 'g');
    let m: RegExpExecArray | null;
    while ((m = re.exec(plain)) !== null) {
      const matchedPhrase = m[2];
      const entry = index.termMap.get(matchedPhrase);
      if (!entry || entry.kind !== 'missing') continue;
      if (entry.target === currentTitle) continue;
      if (existingTitlesSet.has(entry.target)) continue;
      redTargets.add(entry.target);
    }
  }

  return Array.from(redTargets);
}
