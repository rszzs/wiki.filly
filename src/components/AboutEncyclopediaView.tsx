import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  FilePlus2,
  Globe,
  Languages,
  Library,
  Scale,
  ShieldCheck,
  Users
} from 'lucide-react';
import { FEYLI_DICTIONARY_METADATA } from '../data/feyliDictionaryData';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getSiteBrand,
  translatePortalDescription,
  translatePortalLabel
} from '../i18n/translations';
import {
  Article,
  PLACE_HISTORICAL_ERAS,
  SystemSettings,
  WIKI_PORTALS,
  WikiPortal
} from '../types/encyclopedia';
import {
  getDirectoryPath,
  getHomePath,
  getPortalPath,
  shouldHandleClientNavigation
} from '../utils/routes';

interface AboutEncyclopediaViewProps {
  articles: Article[];
  mediaGalleryCount: number;
  settings: SystemSettings;
  onNavigateHome: () => void;
  onOpenDirectory: () => void;
  onSelectPortal: (portal: WikiPortal) => void;
  onOpenNewArticle: () => void;
}

export function AboutEncyclopediaView({
  articles,
  mediaGalleryCount,
  settings,
  onNavigateHome,
  onOpenDirectory,
  onSelectPortal,
  onOpenNewArticle
}: AboutEncyclopediaViewProps) {
  const { lang, isEn, isRtl, toggleLang } = useLanguage();
  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);

  const BackArrow = isRtl ? ArrowRight : ArrowLeft;

  const metrics = [
    {
      label: isEn ? 'Documented Articles' : 'مقالة موثّقة',
      value: String(articles.length),
      note: isEn ? 'Peer-reviewed encyclopedia entries' : 'مواد موسوعية خاضعة للتدقيق'
    },
    {
      label: isEn ? 'Specialized Portals' : 'بوابات متخصصة',
      value: String(WIKI_PORTALS.length),
      note: isEn ? 'History, clans, cities, law & arts' : 'تاريخ، عشائر، مدن، وثائق وفنون'
    },
    {
      label: isEn ? 'Feyli Lexicon Entries' : 'مفردة في القاموس الفيلي',
      value: `${FEYLI_DICTIONARY_METADATA.totalWords}`,
      note: isEn
        ? `Across 14 fields + ${FEYLI_DICTIONARY_METADATA.totalProverbs} proverbs`
        : `في 14 حقلاً + ${FEYLI_DICTIONARY_METADATA.totalProverbs} مثلاً شعبياً`
    },
    {
      label: isEn ? 'Historical Eras Mapped' : 'حقبة تاريخية مصنّفة',
      value: String(PLACE_HISTORICAL_ERAS.length),
      note: isEn ? 'Pre-Islamic to contemporary era' : 'من ما قبل الإسلام إلى العصر الحديث'
    }
  ];

  const editorialPrinciples = isEn
    ? [
        {
          icon: Scale,
          title: 'Archival Neutrality & Precision',
          body: 'Every biography, tribal lineage, city chronicle, and legal record is written in a measured, encyclopedic tone anchored in verifiable historical sources and primary documentation.'
        },
        {
          icon: Languages,
          title: 'Trilingual Cultural Preservation',
          body: 'Wiki Feyli bridges Arabic scholarship, English international accessibility, and Southern Kurdish (Feyli / Ilami) dialect vocabulary so researchers and diaspora youth alike can explore the archive.'
        },
        {
          icon: ShieldCheck,
          title: 'Structured Editorial Review',
          body: 'Community contributions and edit proposals pass through transparent revision histories, word-level diffs, talk pages, and designated editorial review to protect historical integrity.'
        },
        {
          icon: Users,
          title: 'Open Collaborative Memory',
          body: 'Historians, linguists, families, and community members are invited to contribute verified entries, citations, and regional records across all nine portals.'
        }
      ]
    : [
        {
          icon: Scale,
          title: 'الحياد التوثيقي والدقة المرجعية',
          body: 'تُكتب كل سيرة وتوثيق عشائري وتاريخ مدينة ووثيقة قانونية بأسلوب موسوعي رصين مستند إلى المصادر الأولية والدراسات الأكاديمية المحكّمة.'
        },
        {
          icon: Languages,
          title: 'حفظ التراث بثلاث لغات (العربية، الإنكليزية، والفيلية)',
          body: 'تجمع ويكي فيلي بين التوثيق العربي الرصين، والواجهة الإنكليزية للباحثين وأبناء المهجر، ومعجم اللهجة الكردية الجنوبية (الفيلية) لصون الذاكرة اللغوية.'
        },
        {
          icon: ShieldCheck,
          title: 'مراجعة تحريرية شفافة وسجل تعديلات',
          body: 'تخضع مقترحات التعديل والمقالات الجديدة لمسار مراجعة منظم يشمل سجل النسخ، مقارنة الفروقات النصية، وصفحات النقاش لحماية دقة المحتوى.'
        },
        {
          icon: Users,
          title: 'مساهمة مفتوحة لحفظ الذاكرة الجمعية',
          body: 'نرحّب بمساهمات الباحثين والكتّاب وأبناء الجالية في توثيق الأعلام والأسر والمدن والأمثال الشعبية وإثراء البوابات التسع بمصادر موثّقة.'
        }
      ];

  return (
    <div className="space-y-6">
      {/* Breadcrumb bar */}
      <nav
        aria-label={isEn ? 'Breadcrumb' : 'مسار التنقل'}
        className="border-b border-[#a2a9b1] pb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#54595d]"
      >
        <div className="flex items-center gap-2">
          <a
            href={getHomePath()}
            onClick={(e) => {
              if (shouldHandleClientNavigation(e)) {
                e.preventDefault();
                onNavigateHome();
              }
            }}
            className="text-[#3366cc] hover:underline inline-flex items-center gap-1"
          >
            <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{lang === 'en' ? 'Main Page' : lang === 'sdh' ? 'پەڕەی سەرەکی' : 'الصفحة الرئيسية'}</span>
          </a>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-[#202122]">
            {lang === 'en'
              ? 'About Wiki Feyli & Editorial Charter'
              : lang === 'sdh'
                ? 'دەربارەی ویکی فیلی و ڕێباز بەڵگەنامەسازی'
                : 'عن ويكي فيلي ومنهجية التوثيق'}
          </span>
        </div>

        <button
          type="button"
          onClick={toggleLang}
          className="text-[#3366cc] hover:underline inline-flex items-center gap-1 font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Globe className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {lang === 'ar'
              ? 'کوردیی خوارگ (فیلی)'
              : lang === 'sdh'
                ? 'Read in English'
                : 'اقرأ بالعربية'}
          </span>
        </button>
      </nav>

      {/* Hero Editorial Charter */}
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-5 sm:p-7 space-y-4">
        <div className="text-xs text-[#54595d] font-medium">
          {lang === 'en'
            ? 'Institutional Charter · Trilingual Digital Archive · Arabic / Southern Kurdish (Feyli) / English'
            : lang === 'sdh'
              ? 'پەیماننامەی سەرنووسەری · ئەرشیڤی دیجیتاڵی سێ‌زمانە · عەرەبی / کوردیی خوارگ (فیلی) / ئینگلیزی'
              : 'الميثاق التحريري · أرشيف رقمي ثلاثي اللغة · العربية / الكردية الجنوبية (الفيلية) / الإنكليزية'}
        </div>
        <h1 className="wiki-title text-2xl sm:text-4xl font-bold text-[#202122] leading-tight max-w-3xl">
          {lang === 'en'
            ? `About ${brand.name} — Preserving Feyli Kurdish History, Language & Memory`
            : lang === 'sdh'
              ? `دەربارەی ${brand.name} — پاراستن و بەڵگەنامەکردنی مێژوو و زمان و کەلەپووری کوردی فیلی`
              : `عن ${brand.name} — توثيق تاريخ ولغة وتراث الأكراد الفيليين`}
        </h1>
        <p className="text-[15px] leading-relaxed text-[#202122] max-w-3xl">
          {lang === 'en'
            ? 'Wiki Feyli is an open, scholarly digital encyclopedia dedicated to documenting the history, biographies, tribal genealogies, historic cities, legal archives, martyrs, oral arts, and Southern Kurdish (Feyli) language across Iraq, Iran, and the global diaspora.'
            : lang === 'sdh'
              ? 'ویکی فیلی موسوعەیەگ دیجیتاڵی ئازاد و زانستییە ئەڕا پاراستن و بەڵگەنامەکردنی مێژووی کوردەیل فیلی، ژیاننامەی کەسایەتییەیل و پێشەنگەیل، ڕەچەڵەک عەشیرەتەیل، شارەیل و بازاڕەیل مێژوویی، بەڵگەنامەیل یاسایی، تۆمار شەهیدەیل و فەرهەنگ زمان کوردیی خوارگ (فیلی) لە عێراق و ئێران و دەرەوەی وڵات.'
              : 'ويكي فيلي هي موسوعة رقمية توثيقية حرة مكرّسة لحفظ وتوثيق تاريخ الأكراد الفيليين، سير أعلامهم وروادهم، أنساب عشائرهم، مدنهم وأسواقهم التاريخية، وثائقهم القانونية، سجل شهدائهم، فنونهم الشفوية، ومعجم لهجتهم الكردية الفيلية في العراق وإيران والشتات.'}
        </p>

        <div className="pt-2 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenNewArticle}
            className="px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs inline-flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Contribute a New Article' : 'ساهم بمقالة جديدة'}</span>
          </button>
          <a
            href={getDirectoryPath()}
            onClick={(e) => {
              if (shouldHandleClientNavigation(e)) {
                e.preventDefault();
                onOpenDirectory();
              }
            }}
            className="px-4 py-2 bg-white hover:bg-[#eaf3ff] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded-xs inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
          >
            <Library className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
            <span>{isEn ? 'Browse Full Directory' : 'تصفح دليل المقالات الكامل'}</span>
          </a>
        </div>
      </section>

      {/* Live Archive Metrics Strip */}
      <section aria-label={isEn ? 'Archive Metrics' : 'إحصاءات الأرشيف'}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="bg-white border border-[#c8ccd1] rounded-xs p-4 space-y-1"
            >
              <div className="font-mono-tabular text-2xl sm:text-3xl font-bold text-[#3366cc]">
                {m.value}
              </div>
              <div className="text-xs font-bold text-[#202122]">{m.label}</div>
              <div className="text-[11px] text-[#54595d] leading-snug">{m.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Editorial Principles */}
      <section className="space-y-3">
        <h2 className="wiki-title text-xl font-bold text-[#202122] border-b border-[#eaecf0] pb-1.5">
          {isEn ? 'Editorial Standards & Methodology' : 'المعايير التحريرية ومنهجية التوثيق'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {editorialPrinciples.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white border border-[#c8ccd1] rounded-xs p-4 flex items-start gap-3"
              >
                <div className="w-8 h-8 rounded-xs bg-[#eaf3ff] border border-[#b7cff5] flex items-center justify-center shrink-0 mt-0.5">
                  <Icon className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#202122]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-[#54595d]">{item.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Curatorial Guide to the 9 Portals */}
      <section className="space-y-3">
        <div className="flex items-center justify-between border-b border-[#eaecf0] pb-1.5">
          <h2 className="wiki-title text-xl font-bold text-[#202122] flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
            <span>
              {isEn ? 'Guide to the Nine Encyclopedia Portals' : 'دليل بوابات الموسوعة التسع'}
            </span>
          </h2>
          <span className="text-xs font-mono-tabular text-[#54595d]">
            {WIKI_PORTALS.length} {isEn ? 'Portals' : 'بوابات'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {WIKI_PORTALS.map((portal, idx) => {
            const count =
              portal.id === 'القاموس والأمثال'
                ? `${FEYLI_DICTIONARY_METADATA.totalWords} ${isEn ? 'words' : 'مفردة'}`
                : portal.id === 'بوابة الفيديو والصور'
                  ? `${mediaGalleryCount} ${isEn ? 'items' : 'مادة'}`
                  : `${articles.filter((a) => a.portal === portal.id).length} ${
                      isEn ? 'articles' : 'مقالة'
                    }`;
            return (
              <a
                key={portal.id}
                href={getPortalPath(portal.id)}
                onClick={(e) => {
                  if (shouldHandleClientNavigation(e)) {
                    e.preventDefault();
                    onSelectPortal(portal.id);
                  }
                }}
                className="bg-white hover:bg-[#f8f9fa] border border-[#c8ccd1] hover:border-[#3366cc] rounded-xs p-4 space-y-1.5 transition block"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-[#54595d]">
                  <span className="font-mono-tabular">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="font-mono-tabular">{count}</span>
                </div>
                <div className="font-bold text-sm text-[#3366cc]">
                  {translatePortalLabel(portal.id, lang)}
                </div>
                <p className="text-xs text-[#54595d] leading-relaxed">
                  {translatePortalDescription(portal.id, lang, portal.description)}
                </p>
              </a>
            );
          })}
        </div>
      </section>

      {/* Citation & Verification Checklist */}
      <section className="bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs p-5 space-y-3">
        <h2 className="wiki-title text-lg font-bold text-[#202122] flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
          <span>
            {isEn ? 'How to Cite & Contribute Effectively' : 'إرشادات الاستشهاد والمساهمة التوثيقية'}
          </span>
        </h2>
        <ul className="space-y-2 text-xs text-[#202122] leading-relaxed">
          {(isEn
            ? [
                'Use the built-in "Cite Article" button inside any encyclopedia entry to copy an academic citation instantly.',
                'Include verifiable sources—books, official gazettes, academic journals, or documented archival testimonies—when proposing new articles or edits.',
                'Link related topics with internal wiki links [[Article Title]] so readers can navigate effortlessly across portals and historical eras.'
              ]
            : [
                'يمكنك استخدام زر «استشهاد بالمقالة» داخل أي صفحة لنسخ صيغة التوثيق الأكاديمي المباشر بضغطة واحدة.',
                'عند اقتراح مقالة جديدة أو تعديل، يُرجى إرفاق مصادر موثّقة (كتب، وثائق رسمية، أبحاث أكاديمية، أو شهادات مؤرشفة).',
                'استخدم الروابط الداخلية بصيغة [[عنوان المقالة]] لربط الأعلام والعشائر والمدن والوثائق ضمن شبكة معرفية متكاملة.'
              ]
          ).map((line) => (
            <li key={line} className="flex items-start gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#14866d] shrink-0 mt-0.5" aria-hidden="true" />
              <span>{line}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
