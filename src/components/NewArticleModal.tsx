import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  FilePlus2,
  Image as ImageIcon,
  MapPin,
  Plus,
  Sprout,
  Tag,
  Tags,
  Trash2,
  User,
  Users,
  X
} from 'lucide-react';
import {
  AccentTone,
  Article,
  ArticleSnapshot,
  ArticleType,
  MemberAccount,
  PLACE_HISTORICAL_ERAS,
  PORTAL_SUBCATEGORY_SUGGESTIONS,
  ProtectionLevel,
  SystemSettings,
  WIKI_PORTALS,
  WikiPortal,
  formatPersonLifespan,
  getPlaceLocationSummary
} from '../types/encyclopedia';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getSiteBrand,
  translateCategory,
  translateHistoricalEra,
  translatePortalLabel,
  translateSubcategory
} from '../i18n/translations';
import { suggestCategoriesFromSummary } from '../utils/categorySuggester';
import { validateImageUrl } from '../utils/storage';
import { inferDraftMetadataFromTitle } from '../utils/wikiAutoLinker';
import { ImageLoadStatus, SmartExternalImage } from './PortraitMedallion';

interface NewArticleModalProps {
  isOpen: boolean;
  initialDraftTitle?: string;
  initialPortal?: WikiPortal;
  isAdminSession: boolean;
  isSignedIn?: boolean;
  userDisplayName?: string | null;
  onSignIn?: () => void;
  existingArticles?: Article[];
  members: MemberAccount[];
  activeMemberName: string;
  settings: SystemSettings;
  onClose: () => void;
  onSubmitNewArticle: (payload: {
    snapshot: ArticleSnapshot;
    author: string;
    accentTone: AccentTone;
    designatedApprovers: string[];
    protectionLevel: ProtectionLevel;
    publishDirectly: boolean;
  }) => void;
}

export function NewArticleModal({
  isOpen,
  initialDraftTitle = '',
  initialPortal,
  isAdminSession,
  isSignedIn = true,
  userDisplayName,
  onSignIn,
  existingArticles = [],
  members,
  activeMemberName,
  settings,
  onClose,
  onSubmitNewArticle
}: NewArticleModalProps) {
  const { lang, isRtl } = useLanguage();
  const isEn = lang === 'en';
  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);
  const [entryType, setEntryType] = useState<ArticleType>('person');
  const [templatePreset, setTemplatePreset] = useState<'person' | 'place' | 'clan' | 'topic'>('person');

  const [name, setName] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [portal, setPortal] = useState<WikiPortal>(initialPortal ?? 'المقالات والدراسات');
  const [field, setField] = useState('');
  const [activeYears, setActiveYears] = useState('');
  const [notableWorks, setNotableWorks] = useState('');

  // حقول خاصة بـ «شخصية» فقط
  const [birthDate, setBirthDate] = useState('');
  const [deathDate, setDeathDate] = useState('');
  const [birthplace, setBirthplace] = useState('');
  const [clanAffiliation, setClanAffiliation] = useState('');

  // حقول خاصة بـ «منطقة» فقط
  const [geographicLocation, setGeographicLocation] = useState('');
  const [administrativeRegion, setAdministrativeRegion] = useState('');
  const [coordinates, setCoordinates] = useState('');
  const [populationEstimate, setPopulationEstimate] = useState('');
  const [relatedClans, setRelatedClans] = useState('');

  // حقل خاص بـ «موضوع عام / عشيرة / حدث» فقط
  const [historicalEra, setHistoricalEra] = useState('');
  const [infoboxRows, setInfoboxRows] = useState<Array<{ label: string; value: string }>>([]);

  const [imageUrl, setImageUrl] = useState('');
  const [imageCaption, setImageCaption] = useState('');
  const [categoriesText, setCategoriesText] = useState('');
  const [subcategoriesText, setSubcategoriesText] = useState('');
  const [approversText, setApproversText] = useState(
    () => members[0]?.name ?? activeMemberName
  );
  const [protectionLevel, setProtectionLevel] = useState<ProtectionLevel>(
    settings.defaultProtectionLevel
  );
  const [summary, setSummary] = useState('');
  const [sectionTitle, setSectionTitle] = useState('النبذة والتاريخ');
  const [sectionContent, setSectionContent] = useState('');
  const [references, setReferences] = useState<string[]>(['']);
  const [author, setAuthor] = useState('');
  const [accentTone, setAccentTone] = useState<AccentTone>('lapis');
  const [isStubFlag, setIsStubFlag] = useState(false);
  const [publishDirectly, setPublishDirectly] = useState(true);
  const [error, setError] = useState('');
  const [previewStatus, setPreviewStatus] = useState<ImageLoadStatus>('idle');

  const imageValidation = useMemo(() => validateImageUrl(imageUrl), [imageUrl]);
  const safePreviewUrl = settings.allowImageUrls ? imageValidation.sanitized : '';

  const keywordSuggestions = useMemo(
    () =>
      suggestCategoriesFromSummary({
        summary,
        title: name,
        subtitle,
        field,
        articleType: entryType,
        portal,
        existingArticles
      }),
    [summary, name, subtitle, field, entryType, portal, existingArticles]
  );

  useEffect(() => {
    if (!safePreviewUrl) {
      setPreviewStatus('idle');
    }
  }, [safePreviewUrl]);

  useEffect(() => {
    if (isOpen) {
      setProtectionLevel(settings.defaultProtectionLevel);
      setError('');
      const prefill = initialDraftTitle.trim();
      if (prefill) {
        const inferred = inferDraftMetadataFromTitle(prefill);
        const resolvedPortal = initialPortal ?? inferred.portal;
        setName(prefill);
        setEntryType(inferred.articleType);
        setPortal(resolvedPortal);
        if (inferred.articleType === 'person') {
          setTemplatePreset('person');
          setField('الأدب والثقافة والعلوم');
          setSectionTitle('النشأة والمسيرة');
          setAccentTone('lapis');
        } else if (inferred.articleType === 'place') {
          setTemplatePreset('place');
          setField('الجغرافيا التاريخية والمدن');
          setSectionTitle('الموقع الجغرافي والتاريخ');
          setAccentTone('forest');
        } else if (resolvedPortal === 'العشائر والأنساب') {
          setTemplatePreset('clan');
          setField('العشائر والأنساب الفيلية');
          setSectionTitle('الأصل والموطن والتفرعات');
          setAccentTone('bronze');
        } else {
          setTemplatePreset('topic');
          setField('التراث والتاريخ الفيلي');
          setSectionTitle('النبذة والتاريخ');
          setAccentTone('bronze');
        }
      } else if (initialPortal === 'المدن والمعالم والأسواق') {
        setEntryType('place');
        setTemplatePreset('place');
        setPortal('المدن والمعالم والأسواق');
        setField('الجغرافيا التاريخية والمدن');
        setSectionTitle('الموقع الجغرافي والتاريخ');
        setAccentTone('forest');
      } else if (initialPortal === 'العشائر والأنساب') {
        setEntryType('general');
        setTemplatePreset('clan');
        setPortal('العشائر والأنساب');
        setField('العشائر والأنساب الفيلية');
        setSectionTitle('الأصل والموطن والتفرعات');
        setAccentTone('bronze');
      } else if (
        initialPortal &&
        initialPortal !== 'الشخصيات والأعلام' &&
        initialPortal !== 'بوابة الشهداء'
      ) {
        setEntryType('general');
        setTemplatePreset('topic');
        setPortal(initialPortal);
        setField('التراث والتاريخ الفيلي');
        setSectionTitle('النبذة والتاريخ');
        setAccentTone('bronze');
      } else {
        setEntryType('person');
        setTemplatePreset('person');
        setPortal(initialPortal ?? 'الشخصيات والأعلام');
        setField('الأدب والثقافة والعلوم');
        setSectionTitle('النشأة والمسيرة');
        setAccentTone('lapis');
      }
    }
  }, [isOpen, initialDraftTitle, initialPortal, settings.defaultProtectionLevel]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const DEFAULT_FIELDS = [
    '',
    'الأدب والثقافة والعلوم',
    'الجغرافيا التاريخية والمدن',
    'العشائر والأنساب الفيلية',
    'التراث والتاريخ الفيلي'
  ];
  const DEFAULT_SECTION_TITLES = [
    '',
    'النشأة والمسيرة',
    'الموقع الجغرافي والتاريخ',
    'الأصل والموطن والتفرعات',
    'النبذة والتاريخ'
  ];

  const handleSelectTemplate = (preset: 'person' | 'place' | 'clan' | 'topic') => {
    setTemplatePreset(preset);
    setError('');
    if (preset === 'person') {
      setEntryType('person');
      if (!initialPortal) setPortal('الشخصيات والأعلام');
      setField((prev) => (DEFAULT_FIELDS.includes(prev) ? 'الأدب والثقافة والعلوم' : prev));
      setSectionTitle((prev) => (DEFAULT_SECTION_TITLES.includes(prev) ? 'النشأة والمسيرة' : prev));
      setAccentTone('lapis');
    } else if (preset === 'place') {
      setEntryType('place');
      if (!initialPortal) setPortal('المدن والمعالم والأسواق');
      setField((prev) => (DEFAULT_FIELDS.includes(prev) ? 'الجغرافيا التاريخية والمدن' : prev));
      setSectionTitle((prev) =>
        DEFAULT_SECTION_TITLES.includes(prev) ? 'الموقع الجغرافي والتاريخ' : prev
      );
      setAccentTone('forest');
    } else if (preset === 'clan') {
      setEntryType('general');
      if (!initialPortal) setPortal('العشائر والأنساب');
      setField((prev) => (DEFAULT_FIELDS.includes(prev) ? 'العشائر والأنساب الفيلية' : prev));
      setSectionTitle((prev) =>
        DEFAULT_SECTION_TITLES.includes(prev) ? 'الأصل والموطن والتفرعات' : prev
      );
      setAccentTone('bronze');
    } else {
      setEntryType('general');
      if (!initialPortal) setPortal('المقالات والدراسات');
      setField((prev) => (DEFAULT_FIELDS.includes(prev) ? 'التراث والتاريخ الفيلي' : prev));
      setSectionTitle((prev) => (DEFAULT_SECTION_TITLES.includes(prev) ? 'النبذة والتاريخ' : prev));
      setAccentTone('bronze');
    }
  };

  const resetFormFields = () => {
    setEntryType('person');
    setTemplatePreset('person');
    setPortal(initialPortal ?? 'الشخصيات والأعلام');
    setName('');
    setSubtitle('');
    setField('');
    setActiveYears('');
    setNotableWorks('');
    setBirthDate('');
    setDeathDate('');
    setBirthplace('');
    setClanAffiliation('');
    setGeographicLocation('');
    setAdministrativeRegion('');
    setCoordinates('');
    setPopulationEstimate('');
    setRelatedClans('');
    setHistoricalEra('');
    setInfoboxRows([]);
    setImageUrl('');
    setImageCaption('');
    setCategoriesText('');
    setSubcategoriesText('');
    setSummary('');
    setSectionTitle('النبذة والتاريخ');
    setSectionContent('');
    setReferences(['']);
    setIsStubFlag(false);
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!entryType) {
      setError(
        isEn
          ? 'Please select an article type first (Person, Place, or Clan / Topic).'
          : 'يرجى تحديد نوع المقال أولاً (شخصية أو منطقة أو موضوع عام).'
      );
      return;
    }
    if (!isSignedIn) {
      setError(
        isEn
          ? 'Please sign in with Google first to submit an article.'
          : 'يرجى تسجيل الدخول عبر Google أولاً لإرسال المقال.'
      );
      return;
    }
    if (name.trim().length < 2 || field.trim().length < 2 || summary.trim().length < 5) {
      setError(
        isEn
          ? 'Please fill in the required fields: title and field (at least 2 characters) and summary (at least 5 characters).'
          : 'يرجى تعبئة الحقول الأساسية: العنوان والمجال (حرفان على الأقل) والمقدمة التعريفية (5 أحرف على الأقل).'
      );
      return;
    }

    if (settings.allowImageUrls && !imageValidation.valid) {
      setError(
        imageValidation.error ??
          (isEn
            ? 'Invalid image URL. Please enter a URL starting with https:// or http://.'
            : 'رابط الصورة غير صالح. يرجى إدخال رابط يبدأ بـ https:// أو http://.')
      );
      return;
    }

    const parsedCats = categoriesText
      .split(/[،,]/)
      .map((c) => c.trim())
      .filter(Boolean);
    if (parsedCats.length === 0) {
      parsedCats.push(field.trim());
    }

    const parsedSubcats = Array.from(
      new Set(
        subcategoriesText
          .split(/[،,]/)
          .map((s) => s.trim())
          .filter(Boolean)
      )
    ).slice(0, 20);

    const parsedApprovers = approversText
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const cleanedRefs = references
      .map((r) => r.trim())
      .filter(Boolean)
      .map((text, idx) => ({ id: idx + 1, text }));

    const sections = sectionContent.trim()
      ? [
          {
            id: `sec-${Date.now()}`,
            title: sectionTitle.trim() || 'التفاصيل والتوثيق',
            content: sectionContent.trim()
          }
        ]
      : [];

    const trimmedName = name.trim();
    const trimmedSubtitle = subtitle.trim() || `${field.trim()} — ${portal}`;
    const trimmedField = field.trim();
    const trimmedActiveYears = activeYears.trim() || 'غير محدد';
    const trimmedNotableWorks = notableWorks.trim() || 'قيد التوثيق';

    const shouldPublishDirectly =
      isAdminSession && (publishDirectly || !settings.requireMemberApproval);

    const cleanedInfoboxRows = infoboxRows
      .map((row) => ({ label: row.label.trim(), value: row.value.trim() }))
      .filter((row) => row.label && row.value);

    const snapshot: ArticleSnapshot = {
      name: trimmedName,
      subtitle: trimmedSubtitle,
      portal,
      articleType: entryType,
      field: trimmedField,
      activeYears: trimmedActiveYears,
      notableWorks: trimmedNotableWorks,
      // تعبئة الحقول المخصصة حسب نوع المقال بدقة
      birthDate: entryType === 'person' ? birthDate.trim() : '',
      deathDate: entryType === 'person' ? deathDate.trim() : '',
      birthDeath:
        entryType === 'person'
          ? formatPersonLifespan({ birthDate: birthDate.trim(), deathDate: deathDate.trim() }) ||
            'غير محدد'
          : '',
      birthplace:
        entryType === 'person'
          ? birthplace.trim() || 'غير محدد'
          : entryType === 'place'
            ? getPlaceLocationSummary({
                geographicLocation: geographicLocation.trim(),
                administrativeRegion: administrativeRegion.trim()
              }) || 'غير محدد'
            : '',
      clanAffiliation: entryType === 'person' ? clanAffiliation.trim() : '',
      geographicLocation: entryType === 'place' ? geographicLocation.trim() : '',
      administrativeRegion: entryType === 'place' ? administrativeRegion.trim() : '',
      coordinates: entryType === 'place' ? coordinates.trim() : '',
      populationEstimate: entryType === 'place' ? populationEstimate.trim() : '',
      relatedClans: entryType === 'place' ? relatedClans.trim() : '',
      historicalEra:
        entryType === 'general' || entryType === 'place' ? historicalEra.trim() : '',
      ...(cleanedInfoboxRows.length > 0 ? { infoboxRows: cleanedInfoboxRows } : {}),
      imageUrl: safePreviewUrl,
      imageCaption: imageCaption.trim() || `${trimmedName} — ${trimmedSubtitle}`,
      summary: summary.trim(),
      categories: parsedCats,
      subcategories: parsedSubcats,
      ...(isStubFlag ? { isStub: true } : {}),
      sections,
      references: cleanedRefs
    };

    onSubmitNewArticle({
      author:
        author.trim() ||
        (isAdminSession ? activeMemberName : userDisplayName || 'باحث مساهم'),
      accentTone,
      designatedApprovers:
        parsedApprovers.length > 0 ? parsedApprovers : [activeMemberName],
      protectionLevel,
      publishDirectly: shouldPublishDirectly,
      snapshot
    });

    resetFormFields();
    onClose();
  };

  const isPerson = entryType === 'person';
  const isPlace = entryType === 'place';
  const isGeneral = entryType === 'general';

  const selectedMainCategories = categoriesText
    .split(/[،,]/)
    .map((c) => c.trim())
    .filter(Boolean);

  const toggleMainCategory = (cat: string) => {
    const exists = selectedMainCategories.includes(cat);
    const next = exists
      ? selectedMainCategories.filter((item) => item !== cat)
      : [...selectedMainCategories, cat];
    setCategoriesText(next.join('، '));
  };

  const selectedNewSubcats = subcategoriesText
    .split(/[،,]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const toggleNewSubcategory = (sub: string) => {
    const exists = selectedNewSubcats.includes(sub);
    const next = exists
      ? selectedNewSubcats.filter((item) => item !== sub)
      : [...selectedNewSubcats, sub];
    setSubcategoriesText(next.join('، '));
  };

  const unappliedSuggestedCategories = keywordSuggestions.categories.filter(
    (item) => !selectedMainCategories.includes(item.label)
  );
  const unappliedSuggestedSubcategories = keywordSuggestions.subcategories.filter(
    (item) => !selectedNewSubcats.includes(item.label)
  );
  const totalUnappliedSuggestions =
    unappliedSuggestedCategories.length + unappliedSuggestedSubcategories.length;

  const applyAllSuggestedCategories = () => {
    if (unappliedSuggestedCategories.length > 0) {
      const nextCats = Array.from(
        new Set([
          ...selectedMainCategories,
          ...unappliedSuggestedCategories.map((item) => item.label)
        ])
      );
      setCategoriesText(nextCats.join('، '));
    }
    if (unappliedSuggestedSubcategories.length > 0) {
      const nextSubs = Array.from(
        new Set([
          ...selectedNewSubcats,
          ...unappliedSuggestedSubcategories.map((item) => item.label)
        ])
      );
      setSubcategoriesText(nextSubs.join('، '));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-0 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-article-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 sm:rounded-xs border-0 sm:border border-[#a2a9b1] dark:border-slate-700 max-w-3xl w-full h-full sm:h-auto sm:max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        <div className="bg-[#f8f9fa] dark:bg-slate-800/80 px-4 sm:px-5 py-3.5 border-b border-[#c8ccd1] dark:border-slate-700 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2
              id="new-article-modal-title"
              className="wiki-title text-lg sm:text-xl font-bold text-[#202122] dark:text-slate-100 flex items-center gap-2"
            >
              <FilePlus2
                className={`w-5 h-5 shrink-0 ${
                  initialDraftTitle.trim() ? 'text-[#ba0000]' : 'text-[#3366cc]'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">
                {initialDraftTitle.trim()
                  ? isEn
                    ? `Write requested page: ${initialDraftTitle.trim()}`
                    : `كتابة الصفحة المطلوبة: ${initialDraftTitle.trim()}`
                  : isEn
                    ? `Add New Article to ${brand.name}`
                    : `إضافة مقال جديد في ${brand.name}`}
              </span>
            </h2>
            <p className="text-[11.5px] text-[#54595d] dark:text-slate-400 mt-0.5">
              {initialDraftTitle.trim()
                ? isEn
                  ? 'Opened from a red link; once published, all references across the encyclopedia automatically turn blue.'
                  : 'تم فتح النموذج من رابط أحمر؛ فور نشر هذه المقالة ستتحول روابطها تلقائياً إلى اللون الأزرق في جميع صفحات الموسوعة.'
                : isEn
                  ? 'Choose an article template below to tailor the Infobox and documentation fields automatically.'
                  : 'اختر قالب المقال المناسب أدناه لتخصيص حقول بطاقة البيانات الموسوعية تلقائياً.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close dialog' : 'إغلاق النافذة'}
            className="w-9 h-9 flex items-center justify-center text-[#54595d] hover:text-[#202122] dark:text-slate-400 dark:hover:text-white rounded-xs hover:bg-[#eaecf0] dark:hover:bg-slate-700 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 text-xs">
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-[#d33] dark:text-red-300 rounded-xs">
                {error}
              </div>
            )}

            {/* الخطوة 1: اختيار قالب المقال */}
            <div className="bg-[#f8f9fa] dark:bg-slate-800/50 border border-[#c8ccd1] dark:border-slate-700 rounded-xs p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-xs sm:text-sm text-[#202122] dark:text-slate-100">
                  {isEn ? '1. Article Template *' : '1. قالب المقال *'}
                </span>
                <span className="text-[11px] text-[#54595d] dark:text-slate-400">
                  {isEn ? 'Fields update automatically' : 'تتكيّف الحقول تلقائياً'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    {
                      id: 'person' as const,
                      titleAr: 'شخصية / علم',
                      titleEn: 'Person',
                      descAr: 'أعلام، شعراء، مؤرخون، شهداء',
                      descEn: 'Biographies, poets, pioneers',
                      icon: User
                    },
                    {
                      id: 'place' as const,
                      titleAr: 'مدينة أو قرية',
                      titleEn: 'City / Place',
                      descAr: 'مدن، قرى، أسواق، ومعالم',
                      descEn: 'Cities, villages, landmarks',
                      icon: MapPin
                    },
                    {
                      id: 'clan' as const,
                      titleAr: 'عشيرة أو قبيلة',
                      titleEn: 'Clan / Tribe',
                      descAr: 'عشائر، فروع، وأنساب فيلية',
                      descEn: 'Tribes, clans & lineages',
                      icon: Users
                    },
                    {
                      id: 'topic' as const,
                      titleAr: 'موضوع أو دراسة',
                      titleEn: 'Study / Topic',
                      descAr: 'تاريخ، وثائق، فنون، وتراث',
                      descEn: 'History, documents & arts',
                      icon: BookOpen
                    }
                  ] as const
                ).map((tpl) => {
                  const Icon = tpl.icon;
                  const active = templatePreset === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      aria-pressed={active}
                      className={`p-2.5 sm:p-3 rounded-xs border transition cursor-pointer flex flex-col gap-1 ${
                        isRtl ? 'text-right' : 'text-left'
                      } ${
                        active
                          ? 'bg-[#eaf3ff] dark:bg-slate-800 border-[#3366cc] ring-1 ring-[#3366cc]'
                          : 'bg-white dark:bg-slate-900 border-[#c8ccd1] dark:border-slate-700 hover:border-[#3366cc]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1.5 font-bold text-xs text-[#202122] dark:text-slate-100">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-[#3366cc]' : 'text-[#54595d] dark:text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="truncate">{isEn ? tpl.titleEn : tpl.titleAr}</span>
                        </span>
                        {active && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <p className="text-[10.5px] text-[#54595d] dark:text-slate-400 leading-snug">
                        {isEn ? tpl.descEn : tpl.descAr}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* الخطوة 2: حقول البيانات المخصصة للقالب المختار */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#eaecf0] dark:border-slate-800 pb-2">
                <h3 className="font-bold text-sm text-[#3366cc] dark:text-blue-400">
                  {templatePreset === 'person'
                    ? isEn
                      ? '2. Biographical Details'
                      : '2. بيانات الشخصية'
                    : templatePreset === 'place'
                      ? isEn
                        ? '2. City, Village or Landmark Details'
                        : '2. بيانات المدينة أو القرية أو المعلم'
                      : templatePreset === 'clan'
                        ? isEn
                          ? '2. Clan & Lineage Details'
                          : '2. بيانات العشيرة أو القبيلة'
                        : isEn
                          ? '2. Study or Topic Details'
                          : '2. بيانات الموضوع أو الدراسة'}
                </h3>
                <span className="text-[11px] text-[#54595d] dark:text-slate-400">
                  {isEn ? 'Fields marked with (*) are required' : 'الحقول المميزة بـ (*) مطلوبة'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-name" className="block font-bold mb-1">
                    {isPerson
                      ? isEn
                        ? 'Full name *'
                        : 'الاسم الكامل للشخصية *'
                      : isPlace
                        ? isEn
                          ? 'City or region name *'
                          : 'اسم المنطقة أو المدينة *'
                        : isEn
                          ? 'Article / Topic title *'
                          : 'عنوان المقالة / الموضوع *'}
                  </label>
                  <input
                    id="new-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={
                      isPerson
                        ? isEn
                          ? 'e.g., Dr. Jafar al-Feyli, Poet Gholamreza Khan...'
                          : 'مثال: د. جعفر الفيلي، الشاعر غلام رضا خان...'
                        : isPlace
                          ? isEn
                            ? 'e.g., Khanaqin District, Mandali, Qazaniya...'
                            : 'مثال: قضاء خانقين، مندلي، ناحية قزانية...'
                          : isEn
                            ? 'e.g., Arkawazi Tribe, Horeh Vocal Art...'
                            : 'مثال: عشيرة الأركوازي، فن الهوره...'
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>

                <div>
                  <label htmlFor="new-portal" className="block font-bold mb-1">
                    {isEn ? 'Encyclopedia Portal *' : 'البوابة في ويكي فيلي *'}
                  </label>
                  <select
                    id="new-portal"
                    value={portal}
                    onChange={(e) => setPortal(e.target.value as WikiPortal)}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  >
                    {WIKI_PORTALS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {isEn ? `${translatePortalLabel(p.id, lang)} Portal` : `بوابة ${p.shortLabel}`}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="new-subtitle" className="block font-bold mb-1">
                    {isPerson
                      ? isEn
                        ? 'Role / Academic or professional title'
                        : 'الصفة / اللقب العلمي أو المهني'
                      : isPlace
                        ? isEn
                          ? 'Geographic designation (district, village, quarter...)'
                          : 'الصفة الجغرافية (قضاء، قرية، محلة...)'
                        : isEn
                          ? 'Short subtitle / definition'
                          : 'الوصف المختصر / التعريف'}
                  </label>
                  <input
                    id="new-subtitle"
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder={
                      isPerson
                        ? isEn
                          ? 'e.g., Classical poet / Educator / Journalist'
                          : 'مثال: شاعر كلاسيكي / عالم نفس وتربوي / إعلامي'
                        : isPlace
                          ? isEn
                            ? 'e.g., Historic border city along the Alwand River'
                            : 'مثال: مدينة حدودية تاريخية على ضفاف نهر الوند'
                          : isEn
                            ? 'e.g., Historic Feyli Kurdish tribe'
                            : 'مثال: عشيرة كردية فيلية عريقة'
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>

                <div>
                  <label htmlFor="new-field" className="block font-bold mb-1">
                    {isPerson
                      ? isEn
                        ? 'Specialization / Field *'
                        : 'التخصص / المجال *'
                      : isPlace
                        ? isEn
                          ? 'Geographic Classification / Field *'
                          : 'التصنيف الجغرافي / المجال *'
                        : isEn
                          ? 'Field / Subject Classification *'
                          : 'المجال / التصنيف الموضوعي *'}
                  </label>
                  <input
                    id="new-field"
                    type="text"
                    required
                    value={field}
                    onChange={(e) => setField(e.target.value)}
                    placeholder={
                      isPerson
                        ? isEn
                          ? 'e.g., Literature & Poetry, Science, Media...'
                          : 'مثال: الأدب والشعر، العلوم والتربية، الإعلام...'
                        : isPlace
                          ? isEn
                            ? 'e.g., Historical Geography & Cities'
                            : 'مثال: الجغرافيا التاريخية والمدن'
                          : isEn
                            ? 'Tribes, Arts, Historical Events...'
                            : 'العشائر، الفنون، الأحداث التاريخية...'
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
              </div>

              {/* إضافة صورة عن طريق رابط (بشكل بارز أعلى النموذج) */}
              {settings.allowImageUrls && (
                <div className="bg-[#f4f8ff] border border-[#b7cff5] rounded p-3.5 space-y-3">
                  <div className="font-bold text-[#202122] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                      <span>
                        {isPerson
                          ? isEn
                            ? 'Portrait Image URL (optional)'
                            : 'رابط الصورة الشخصية (Image URL — اختياري)'
                          : isPlace
                            ? isEn
                              ? 'City or Landmark Image URL (optional)'
                              : 'رابط صورة المنطقة أو المعلم (Image URL — اختياري)'
                            : isEn
                              ? 'Article Image URL (optional)'
                              : 'رابط صورة المقالة (Image URL — اختياري)'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="new-image-url" className="block font-semibold mb-1">
                          {isEn ? 'Image URL' : 'رابط الصورة'}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            id="new-image-url"
                            type="text"
                            inputMode="url"
                            dir="ltr"
                            value={imageUrl}
                            onChange={(e) => {
                              setImageUrl(e.target.value);
                              if (error) setError('');
                            }}
                            placeholder={
                              isEn
                                ? 'https://example.com/photo.jpg or Wikimedia / Drive link'
                                : 'https://example.com/photo.jpg أو رابط Google Drive / Wikimedia'
                            }
                            className={`flex-1 p-2 bg-white border rounded focus:outline-none ${
                              imageUrl.trim() && !imageValidation.valid
                                ? 'border-[#d33] focus:border-[#d33]'
                                : 'border-[#a2a9b1] focus:border-[#3366cc]'
                            }`}
                          />
                          {imageUrl && (
                            <button
                              type="button"
                              onClick={() => setImageUrl('')}
                              className="px-2.5 py-2 bg-white hover:bg-gray-100 text-[#54595d] border border-[#a2a9b1] rounded cursor-pointer shrink-0"
                            >
                              {isEn ? 'Clear' : 'مسح'}
                            </button>
                          )}
                        </div>
                        {imageUrl.trim() && !imageValidation.valid && (
                          <p className="text-[11px] text-[#d33] mt-1">{imageValidation.error}</p>
                        )}
                        {imageValidation.valid && imageValidation.transformedNote && (
                          <p className="text-[11px] text-[#3366cc] mt-1">
                            {imageValidation.transformedNote}
                          </p>
                        )}
                      </div>
                      <div>
                        <label htmlFor="new-image-caption" className="block font-semibold mb-1">
                          {isEn ? 'Image caption' : 'وصف / تعليق الصورة'}
                        </label>
                        <input
                          id="new-image-caption"
                          type="text"
                          value={imageCaption}
                          onChange={(e) => setImageCaption(e.target.value)}
                          placeholder={
                            isEn
                              ? 'Caption displayed under the image in the Infobox'
                              : 'وصف يظهر أسفل الصورة في صندوق المعلومات'
                          }
                          className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                        />
                      </div>
                    </div>
                    {safePreviewUrl && (
                      <div className="flex items-center gap-3 pt-1 bg-white border border-[#eaecf0] rounded p-2.5">
                        <div className="w-16 h-16 rounded border border-[#a2a9b1] bg-[#f8f9fa] overflow-hidden flex items-center justify-center shrink-0">
                          <SmartExternalImage
                            imageUrl={safePreviewUrl}
                            alt={isEn ? 'Image preview' : 'معاينة الصورة'}
                            onStatusChange={setPreviewStatus}
                            className="w-full h-full object-cover block"
                            fallback={
                              <ImageIcon className="w-6 h-6 text-[#a2a9b1]" aria-hidden="true" />
                            }
                          />
                        </div>
                        <div className="space-y-1 min-w-0">
                          {previewStatus === 'loaded' && (
                            <div className="text-[#14866d] text-[11px] font-medium">
                              {isEn
                                ? 'Image loaded successfully and ready for display.'
                                : 'تم تحميل الصورة بنجاح وجاهزة للعرض في المقال.'}
                            </div>
                          )}
                          {previewStatus === 'loading' && (
                            <div className="text-[#54595d] text-[11px]">
                              {isEn
                                ? 'Testing and loading image preview...'
                                : 'جارٍ اختبار وتحميل معاينة الصورة من الرابط...'}
                            </div>
                          )}
                          {previewStatus === 'error' && (
                            <div className="text-[#ac6600] text-[11px] leading-relaxed">
                              {isEn
                                ? 'Unable to load preview from this URL (it may not be a direct image link). Right-click the image and choose "Copy image address".'
                                : 'تعذّر تحميل معاينة الصورة من هذا الرابط (قد يكون رابط صفحة ويب وليس رابط صورة مباشر أو محمياً من العرض الخارجي). انقر بالزر الأيمن على الصورة واختر «نسخ عنوان الصورة».'}
                            </div>
                          )}
                          <div
                            className="text-[10px] text-[#54595d] font-mono-tabular truncate"
                            dir="ltr"
                          >
                            {safePreviewUrl}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* حقول مخصصة للمقالات من نوع «شخصية» فقط: الميلاد والوفاة والموطن والعشيرة */}
                {isPerson && (
                  <>
                    <div>
                      <label htmlFor="new-birthDate" className="block font-bold mb-1">
                        {isEn ? 'Date of Birth' : 'تاريخ الميلاد'}
                      </label>
                      <input
                        id="new-birthDate"
                        type="text"
                        value={birthDate}
                        onChange={(e) => setBirthDate(e.target.value)}
                        placeholder={isEn ? 'e.g., 1938 or 15 March 1938' : 'مثال: 1938 أو 15 آذار 1938'}
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>

                    <div>
                      <label htmlFor="new-deathDate" className="block font-bold mb-1">
                        {isEn ? 'Date of Death (optional)' : 'تاريخ الوفاة (اختياري)'}
                      </label>
                      <input
                        id="new-deathDate"
                        type="text"
                        value={deathDate}
                        onChange={(e) => setDeathDate(e.target.value)}
                        placeholder={isEn ? 'Leave empty if living — e.g., 2014' : 'اتركه فارغاً للأحياء — مثال: 2014'}
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>

                    <div>
                      <label htmlFor="new-birthplace" className="block font-bold mb-1">
                        {isEn ? 'Birthplace & Upbringing' : 'مكان الميلاد والنشأة'}
                      </label>
                      <input
                        id="new-birthplace"
                        type="text"
                        value={birthplace}
                        onChange={(e) => setBirthplace(e.target.value)}
                        placeholder={isEn ? 'e.g., Khanaqin / Baghdad / Mandali / Ilam' : 'مثال: خانقين / بغداد / مندلي / إيلام'}
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>

                    <div>
                      <label htmlFor="new-clanAffiliation" className="block font-bold mb-1">
                        {isEn ? 'Tribal / Family Affiliation (optional)' : 'الانتماء العشائري / العائلي (اختياري)'}
                      </label>
                      <input
                        id="new-clanAffiliation"
                        type="text"
                        value={clanAffiliation}
                        onChange={(e) => setClanAffiliation(e.target.value)}
                        placeholder={isEn ? 'e.g., Arkawazi / Zangana / Kalhor' : 'مثال: عشيرة الأركوازي / الزنكنة / الكلهور'}
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>
                  </>
                )}

                {/* حقول مخصصة للمقالات من نوع «منطقة» فقط: الموقع الجغرافي والإقليم والإحداثيات */}
                {isPlace && (
                  <>
                    <div>
                      <label htmlFor="new-geographicLocation" className="block font-bold mb-1">
                        {isEn ? 'Geographic Location' : 'الموقع الجغرافي'}
                      </label>
                      <input
                        id="new-geographicLocation"
                        type="text"
                        value={geographicLocation}
                        onChange={(e) => setGeographicLocation(e.target.value)}
                        placeholder={
                          isEn
                            ? 'e.g., Eastern Iraq on the banks of Alwand River, Zagros foothills'
                            : 'مثال: شرق العراق على ضفاف نهر الوند، سفوح زاغروس'
                        }
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>

                    <div>
                      <label htmlFor="new-administrativeRegion" className="block font-bold mb-1">
                        {isEn ? 'Governorate / Region / Country' : 'المحافظة / الإقليم / الدولة'}
                      </label>
                      <input
                        id="new-administrativeRegion"
                        type="text"
                        value={administrativeRegion}
                        onChange={(e) => setAdministrativeRegion(e.target.value)}
                        placeholder={isEn ? 'e.g., Diyala Governorate, Iraq' : 'مثال: محافظة ديالى، العراق'}
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>

                    <div>
                      <label htmlFor="new-coordinates" className="block font-bold mb-1">
                        {isEn ? 'Geographic Coordinates (optional)' : 'الإحداثيات الجغرافية (اختياري)'}
                      </label>
                      <input
                        id="new-coordinates"
                        type="text"
                        dir="ltr"
                        value={coordinates}
                        onChange={(e) => setCoordinates(e.target.value)}
                        placeholder="34.3483° N, 45.3906° E"
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>

                    <div>
                      <label htmlFor="new-populationEstimate" className="block font-bold mb-1">
                        {isEn ? 'Population Estimate (optional)' : 'التقدير السكاني (اختياري)'}
                      </label>
                      <input
                        id="new-populationEstimate"
                        type="text"
                        value={populationEstimate}
                        onChange={(e) => setPopulationEstimate(e.target.value)}
                        placeholder={isEn ? 'e.g., approx. 150,000 inhabitants' : 'مثال: نحو 150,000 نسمة'}
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="new-place-historicalEra" className="block font-bold mb-1">
                        {isEn
                          ? 'Historical Era of City or Landmark'
                          : 'الحقبة التاريخية للمدينة أو المعلم (historicalEra)'}
                      </label>
                      <select
                        id="new-place-historicalEra"
                        value={
                          (PLACE_HISTORICAL_ERAS as readonly string[]).includes(historicalEra)
                            ? historicalEra
                            : ''
                        }
                        onChange={(e) => setHistoricalEra(e.target.value)}
                        className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      >
                        <option value="">
                          {isEn
                            ? 'Auto-detect by historical location'
                            : 'تحديد تلقائي حسب الموقع التاريخي'}
                        </option>
                        {PLACE_HISTORICAL_ERAS.map((era) => (
                          <option key={era} value={era}>
                            {translateHistoricalEra(era, lang)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor="new-relatedClans" className="block font-bold mb-1">
                        {isEn
                          ? 'Associated Tribes & Notable Figures (optional)'
                          : 'العشائر والأعلام المرتبطة بالمنطقة (اختياري)'}
                      </label>
                      <input
                        id="new-relatedClans"
                        type="text"
                        value={relatedClans}
                        onChange={(e) => setRelatedClans(e.target.value)}
                        placeholder={
                          isEn
                            ? 'e.g., Arkawazi, Surmeri, Bajalan, Kalhor...'
                            : 'مثال: الأركوازي، السورميري، باجلان، الكلهور...'
                        }
                        className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                      />
                    </div>
                  </>
                )}

                {/* حقل مخصص للموضوعات العامة والعشائر والأحداث */}
                {isGeneral && (
                  <div className="sm:col-span-2">
                    <label htmlFor="new-historicalEra" className="block font-bold mb-1">
                      {isEn ? 'Historical Era / Chronological Depth' : 'الحقبة التاريخية / العمق الزمني'}
                    </label>
                    <input
                      id="new-historicalEra"
                      type="text"
                      value={historicalEra}
                      onChange={(e) => setHistoricalEra(e.target.value)}
                      placeholder={
                        isEn
                          ? 'e.g., Spanning from medieval eras to the present'
                          : 'مثال: ممتدة منذ العصور الوسطى حتى العصر الحاضر'
                      }
                      className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="new-activeYears" className="block font-bold mb-1">
                    {isPerson
                      ? isEn
                        ? 'Active Years / Career'
                        : 'سنوات النشاط / المسيرة'
                      : isPlace
                        ? isEn
                          ? 'Historical Continuity / Current Status'
                          : 'الامتداد التاريخي / الوضع الحالي'
                        : isEn
                          ? 'Era / Chronological Span'
                          : 'الحقبة / سنوات الامتداد'}
                  </label>
                  <input
                    id="new-activeYears"
                    type="text"
                    value={activeYears}
                    onChange={(e) => setActiveYears(e.target.value)}
                    placeholder={
                      isPerson
                        ? isEn
                          ? 'e.g., 1962 – 2014 or Contemporary scholar'
                          : 'مثال: 1962 – 2014 أو باحث معاصر'
                        : isPlace
                          ? isEn
                            ? 'e.g., Continuously inhabited for centuries'
                            : 'مثال: مدينة قائمة ومأهولة منذ قرون'
                          : isEn
                            ? 'e.g., Spanning across centuries'
                            : 'مثال: ممتدة عبر العصور'
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>

                <div>
                  <label htmlFor="new-works" className="block font-bold mb-1">
                    {isPerson
                      ? isEn
                        ? 'Notable Works, Achievements & Roles'
                        : 'أبرز المؤلفات أو الإنجازات والمناصب'
                      : isPlace
                        ? isEn
                          ? 'Key Landmarks, Rivers & Villages'
                          : 'أبرز المعالم والأنهار والقرى التابعة'
                        : isEn
                          ? 'Key Milestones / Highlights'
                          : 'أبرز المعالم / المحطات'}
                  </label>
                  <input
                    id="new-works"
                    type="text"
                    value={notableWorks}
                    onChange={(e) => setNotableWorks(e.target.value)}
                    placeholder={
                      isPerson
                        ? isEn
                          ? 'e.g., Poetry collections, research studies, academic posts...'
                          : 'مثال: الدواوين الشعرية، الأبحاث، المناصب العلمية...'
                        : isPlace
                          ? isEn
                            ? 'e.g., Alwand River, palm groves, surrounding villages...'
                            : 'مثال: نهر الوند، بساتين النخيل، القرى المحيطة...'
                          : isEn
                            ? 'Major related works or milestones...'
                            : 'أهم الأعمال أو المعالم المرتبطة...'
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
              </div>

              {/* صفوف إضافية لبطاقة المعلومات (Infobox) */}
              <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-[#202122]">
                      {isEn
                        ? 'Additional Infobox Rows (optional)'
                        : 'صفوف بطاقة المعلومات الجانبية (Infobox — اختياري)'}
                    </div>
                    <p className="text-[11px] text-[#54595d]">
                      {isEn
                        ? 'Add custom metadata fields (e.g., Language, Institution, Decree Number, Founded) for the sidebar card.'
                        : 'أضف حقولاً مخصصة (مثل: الديانة، اللغة، المؤسسة، رقم القرار، تاريخ التأسيس) لتظهر في بطاقة البيانات.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setInfoboxRows((prev) => [...prev, { label: '', value: '' }])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Add Infobox Field' : 'إضافة حقل لبطاقة المعلومات'}</span>
                  </button>
                </div>

                {infoboxRows.length > 0 && (
                  <div className="space-y-2">
                    {infoboxRows.map((row, idx) => (
                      <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                        <input
                          type="text"
                          value={row.label}
                          onChange={(e) => {
                            const next = [...infoboxRows];
                            next[idx] = { ...next[idx], label: e.target.value };
                            setInfoboxRows(next);
                          }}
                          placeholder={isEn ? 'Field label (e.g., Institution)' : 'اسم الحقل (مثلاً: الدار / المؤسسة)'}
                          className="sm:col-span-5 p-1.5 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                        />
                        <input
                          type="text"
                          value={row.value}
                          onChange={(e) => {
                            const next = [...infoboxRows];
                            next[idx] = { ...next[idx], value: e.target.value };
                            setInfoboxRows(next);
                          }}
                          placeholder={isEn ? 'Documented value' : 'القيمة أو المعلومة التوثيقية'}
                          className="sm:col-span-6 p-1.5 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setInfoboxRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={isEn ? 'Delete infobox row' : 'حذف صف بطاقة المعلومات'}
                          className="sm:col-span-1 p-1.5 text-[#54595d] hover:text-[#d33] cursor-pointer flex items-center justify-center"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="new-summary" className="block font-bold mb-1">
                  {isEn
                    ? 'Lead Introduction / Summary * (use [1] to cite the first reference)'
                    : 'المقدمة التعريفية / ملخص المقال * (استخدم [1] للإحالة إلى المرجع الأول)'}
                </label>
                <textarea
                  id="new-summary"
                  rows={3}
                  required
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder={
                    isPerson
                      ? isEn
                        ? 'Write a documented biographical lead summary...'
                        : 'اكتب نبذة تعريفية موثقة عن الشخصية ومسيرتها... (تُستخلص منها اقتراحات التصنيف تلقائياً)'
                      : isPlace
                        ? isEn
                          ? 'Write a documented geographic and historical summary...'
                          : 'اكتب نبذة جغرافية وتاريخية موثقة عن المنطقة... (تُستخلص منها اقتراحات التصنيف تلقائياً)'
                        : isEn
                          ? 'Write a concise, well-sourced encyclopedic summary...'
                          : 'نبذة موسوعية مركزة وموثقة... (تُستخلص منها اقتراحات التصنيف تلقائياً)'
                  }
                  className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                />
              </div>

              {/* لوحة اقتراح التصنيفات تلقائياً بناءً على الكلمات المفتاحية في ملخص المقال */}
              <div className="bg-[#f4f8ff] border border-[#b7cff5] rounded p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-[#202122] flex items-center gap-1.5">
                    <Tags className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                    <span>
                      {isEn
                        ? 'Smart Category Suggestions from Summary'
                        : 'اقتراحات التصنيف التلقائية من ملخص المقال'}
                    </span>
                  </div>
                  {totalUnappliedSuggestions > 0 && (
                    <button
                      type="button"
                      onClick={applyAllSuggestedCategories}
                      className="inline-flex items-center gap-1 px-2.5 py-1 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-[11px] font-bold rounded transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>
                        {isEn
                          ? `Add all suggestions (${totalUnappliedSuggestions})`
                          : `إضافة كل المقترحات (${totalUnappliedSuggestions})`}
                      </span>
                    </button>
                  )}
                </div>

                {summary.trim().length < 8 ? (
                  <p className="text-[11px] text-[#54595d]">
                    {isEn
                      ? 'Write a lead summary above to automatically analyze keywords and suggest relevant categories.'
                      : 'اكتب ملخص المقال أعلاه ليتم تحليل الكلمات المفتاحية واقتراح التصنيفات الرئيسية والفرعية المناسبة تلقائياً.'}
                  </p>
                ) : keywordSuggestions.categories.length === 0 &&
                  keywordSuggestions.subcategories.length === 0 ? (
                  <p className="text-[11px] text-[#54595d]">
                    {isEn
                      ? 'No distinct taxonomy keywords detected yet — add city, clan, field, or era details in the summary.'
                      : 'لم تُرصد كلمات مفتاحية تصنيفية واضحة بعد — أضف تفاصيل مثل المجال أو المدينة أو العشيرة أو الحقبة في الملخص لظهور الاقتراحات.'}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {keywordSuggestions.extractedKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#54595d]">
                        <span className="font-semibold text-[#202122]">
                          {isEn ? 'Detected keywords:' : 'الكلمات المفتاحية المرصودة:'}
                        </span>
                        {keywordSuggestions.extractedKeywords.map((kw) => (
                          <span
                            key={kw}
                            className="inline-flex items-center gap-1 px-1.5 py-0.5 bg-white border border-[#d6e2f5] text-[#2a4b8d] rounded text-[10px]"
                          >
                            <Tag className="w-2.5 h-2.5" aria-hidden="true" />
                            <span>{kw}</span>
                          </span>
                        ))}
                      </div>
                    )}

                    {keywordSuggestions.categories.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-semibold text-[#2a4b8d]">
                          {isEn
                            ? 'Suggested primary categories (click to toggle):'
                            : 'تصنيفات رئيسية مقترحة (انقر للإضافة أو الإزالة):'}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {keywordSuggestions.categories.map((item) => {
                            const active = selectedMainCategories.includes(item.label);
                            return (
                              <button
                                key={item.label}
                                type="button"
                                onClick={() => toggleMainCategory(item.label)}
                                title={
                                  item.matchedKeywords.length > 0
                                    ? isEn
                                      ? `Suggested from: ${item.matchedKeywords.join(', ')}`
                                      : `مقترح بناءً على: ${item.matchedKeywords.join('، ')}`
                                    : undefined
                                }
                                className={`px-2.5 py-1 text-[11px] rounded border transition cursor-pointer ${
                                  active
                                    ? 'bg-[#3366cc] text-white border-[#3366cc] font-bold'
                                    : 'bg-white text-[#202122] border-[#a7c1ec] hover:border-[#3366cc] hover:text-[#3366cc]'
                                }`}
                              >
                                {active ? '✓ ' : '+ '}
                                {translateCategory(item.label, lang)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {keywordSuggestions.subcategories.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-[#d6e2f5]">
                        <div className="text-[11px] font-semibold text-[#14866d]">
                          {isEn
                            ? 'Suggested subcategories from summary:'
                            : 'تصنيفات فرعية مقترحة من الملخص:'}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {keywordSuggestions.subcategories.map((item) => {
                            const active = selectedNewSubcats.includes(item.label);
                            return (
                              <button
                                key={item.label}
                                type="button"
                                onClick={() => toggleNewSubcategory(item.label)}
                                title={
                                  item.matchedKeywords.length > 0
                                    ? isEn
                                      ? `Suggested from: ${item.matchedKeywords.join(', ')}`
                                      : `مقترح بناءً على: ${item.matchedKeywords.join('، ')}`
                                    : undefined
                                }
                                className={`px-2 py-0.5 text-[11px] rounded border transition cursor-pointer ${
                                  active
                                    ? 'bg-[#14866d] text-white border-[#14866d] font-bold'
                                    : 'bg-white text-[#14866d] border-[#9fd5c8] hover:border-[#14866d] hover:bg-[#e8f5f1]'
                                }`}
                              >
                                {active ? '✓ ' : '+ '}
                                {translateSubcategory(item.label, lang)}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {keywordSuggestions.suggestedPortal && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#d6e2f5] text-[11px]">
                        <span className="text-[#54595d]">
                          {isEn ? 'Based on keywords, this article may also fit ' : 'وفق الكلمات المفتاحية، قد يكون المقال مناسباً أيضاً لـ '}
                          <strong className="text-[#202122]">
                            {isEn
                              ? `${translatePortalLabel(keywordSuggestions.suggestedPortal, lang)} Portal`
                              : `بوابة ${keywordSuggestions.suggestedPortal}`}
                          </strong>
                          .
                        </span>
                        <button
                          type="button"
                          onClick={() => setPortal(keywordSuggestions.suggestedPortal!)}
                          className="text-[#3366cc] hover:underline font-bold cursor-pointer"
                        >
                          {isEn ? 'Switch Portal' : 'تبديل البوابة'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="new-cats" className="block font-bold mb-1">
                    {isEn ? 'Primary Categories (comma-separated)' : 'التصنيفات الرئيسية (مفصولة بفاصلة)'}
                  </label>
                  <input
                    id="new-cats"
                    type="text"
                    value={categoriesText}
                    onChange={(e) => setCategoriesText(e.target.value)}
                    placeholder={
                      isPerson
                        ? isEn
                          ? 'Khanaqin figures, Poets, Literature & History'
                          : 'أعلام خانقين، شعراء، أدب وتاريخ'
                        : isPlace
                          ? isEn
                            ? 'Cities & Landmarks, Diyala Governorate, Feyli Cities'
                            : 'المدن والمعالم والأسواق، محافظة ديالى، حواضر فيلية'
                          : isEn
                            ? 'Tribes of Iraq, Feyli Heritage'
                            : 'عشائر العراق، تراث فيلي'
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
                <div>
                  <label htmlFor="new-protection" className="block font-bold mb-1">
                    {isEn ? 'Article Editorial Moderation' : 'نظام إشراف المقال'}
                  </label>
                  <select
                    id="new-protection"
                    value={protectionLevel}
                    onChange={(e) => setProtectionLevel(e.target.value as ProtectionLevel)}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  >
                    <option value="semi-protected">
                      {isEn ? 'Semi-protected (Member Review)' : 'محمية جزئياً (بموافقة الأعضاء)'}
                    </option>
                    <option value="strict-review">
                      {isEn ? 'Strict Review (Dual Approval)' : 'مراجعة مشددة (اعتماد مزدوج)'}
                    </option>
                    <option value="open">
                      {isEn ? 'Open Contribution with Citations' : 'مساهمة مفتوحة مع التوثيق'}
                    </option>
                  </select>
                </div>
              </div>

              {/* التصنيفات الفرعية مع اقتراحات تفاعلية حسب البوابة */}
              <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded p-3 space-y-2">
                <label htmlFor="new-subcats" className="block font-bold text-[#14866d]">
                  {isEn ? 'Subcategories (optional — comma-separated)' : 'التصنيفات الفرعية (اختياري — مفصولة بفاصلة)'}
                </label>
                <input
                  id="new-subcats"
                  type="text"
                  value={subcategoriesText}
                  onChange={(e) => setSubcategoriesText(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Add specific subcategories or pick from suggestions below...'
                      : 'أضف تصنيفات فرعية دقيقة أو اختر من الاقتراحات أدناه...'
                  }
                  className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#14866d]"
                />
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[#54595d]">
                    {isEn
                      ? `${translatePortalLabel(portal, lang)} suggestions:`
                      : `اقتراحات بوابة ${portal}:`}
                  </span>
                  {PORTAL_SUBCATEGORY_SUGGESTIONS[portal].map((sub) => {
                    const active = selectedNewSubcats.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleNewSubcategory(sub)}
                        className={`px-2 py-0.5 text-[11px] rounded border transition cursor-pointer ${
                          active
                            ? 'bg-[#e8f5f1] text-[#14866d] border-[#14866d] font-bold'
                            : 'bg-white text-[#54595d] border-[#c8ccd1] hover:border-[#14866d] hover:text-[#14866d]'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {translateSubcategory(sub, lang)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {isAdminSession && (
                <div>
                  <label htmlFor="new-approvers" className="block font-bold mb-1">
                    {isEn
                      ? 'Assigned Editorial Reviewers'
                      : 'الأعضاء المشرفون المعينون على هذا المقال'}
                  </label>
                  <input
                    id="new-approvers"
                    type="text"
                    value={approversText}
                    onChange={(e) => setApproversText(e.target.value)}
                    placeholder={isEn ? 'Separate reviewer names with commas' : 'افصل بفاصلة بين أسماء المشرفين'}
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="new-sec-title" className="block font-bold mb-1">
                    {isEn ? 'First Section Heading' : 'عنوان القسم الأول'}
                  </label>
                  <input
                    id="new-sec-title"
                    type="text"
                    value={sectionTitle}
                    onChange={(e) => setSectionTitle(e.target.value)}
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="new-sec-body" className="block font-bold mb-1">
                    {isEn ? 'First Section Body' : 'نص القسم الأول'}
                  </label>
                  <textarea
                    id="new-sec-body"
                    rows={3}
                    value={sectionContent}
                    onChange={(e) => setSectionContent(e.target.value)}
                    placeholder={
                      isPerson
                        ? isEn
                          ? 'Details of upbringing, education, academic or creative milestones...'
                          : 'تفاصيل النشأة، التعليم، المحطات العلمية أو الإبداعية...'
                        : isPlace
                          ? isEn
                            ? 'Details of geography, history, villages and landmarks...'
                            : 'تفاصيل الموقع الجغرافي، التاريخ، القرى والمعالم...'
                          : isEn
                            ? 'Detailed encyclopedic text for the first section...'
                            : 'تفاصيل ومعلومات القسم الأول...'
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold">
                    {isEn ? 'References & Sources' : 'المراجع والمصادر'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReferences([...references, ''])}
                    className="inline-flex items-center gap-1 text-[#3366cc] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{isEn ? 'Add Reference' : 'إضافة مرجع'}</span>
                  </button>
                </div>
                {references.map((refVal, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <span className="font-mono-tabular text-[#54595d] w-7">[{idx + 1}]</span>
                    <input
                      type="text"
                      value={refVal}
                      onChange={(e) => {
                        const next = [...references];
                        next[idx] = e.target.value;
                        setReferences(next);
                      }}
                      placeholder={
                        isEn
                          ? 'Book title, archival record, or URL...'
                          : 'بيانات الكتاب أو الوثيقة أو الرابط...'
                      }
                      className="flex-1 p-1.5 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                    />
                    {references.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setReferences(references.filter((_, i) => i !== idx))}
                        aria-label={isEn ? 'Remove reference' : 'حذف المرجع'}
                        className="p-1 text-[#54595d] hover:text-[#d33] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#eaecf0]">
                <div>
                  <label htmlFor="new-author" className="block font-bold mb-1">
                    {isEn ? 'Contributor / Author Name' : 'اسم المساهم / كاتب المقال'}
                  </label>
                  <input
                    id="new-author"
                    type="text"
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    placeholder={
                      isAdminSession
                        ? activeMemberName
                        : userDisplayName || (isEn ? 'Your name or researcher title' : 'اسمك أو صفتك البحثية')
                    }
                    className="w-full p-2 border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
                <div>
                  <label htmlFor="new-tone" className="block font-bold mb-1">
                    {isEn
                      ? 'Fallback Emblem Tone (when no image is set)'
                      : 'لون الشعار الاحتياطي (عند عدم وجود صورة)'}
                  </label>
                  <select
                    id="new-tone"
                    value={accentTone}
                    onChange={(e) => setAccentTone(e.target.value as AccentTone)}
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded focus:outline-none focus:border-[#3366cc]"
                  >
                    <option value="lapis">{isEn ? 'Encyclopedic Blue' : 'أزرق موسوعي'}</option>
                    <option value="bronze">{isEn ? 'Heritage Bronze' : 'برونزي تراثي'}</option>
                    <option value="forest">{isEn ? 'Olive Forest' : 'أخضر زيتي'}</option>
                    <option value="terracotta">{isEn ? 'Terracotta Clay' : 'بني طيني'}</option>
                  </select>
                </div>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-[#613900] bg-[#fef9e7] border border-[#e2c98d] p-2.5 rounded cursor-pointer">
                <input
                  type="checkbox"
                  checked={isStubFlag}
                  onChange={(e) => setIsStubFlag(e.target.checked)}
                  className="mt-0.5 rounded border-[#c7a75b] text-[#ac6600]"
                />
                <span>
                  <strong className="inline-flex items-center gap-1">
                    <Sprout className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
                    <span>
                      {isEn
                        ? 'Mark article as a "Stub" (short entry needing expansion)'
                        : 'وسم المقالة كـ «بذرة» (مقالة قصيرة تحتاج إثراءً)'}
                    </span>
                  </strong>
                  <span className="block text-[11px] text-[#7a4b00] mt-0.5">
                    {isEn
                      ? 'Displays a top notice inviting contributors to expand the article (short entries are also tagged automatically).'
                      : 'يُظهر تنبيهاً مرئياً أعلى المقالة لتشجيع الزوار على تطويرها (كما تُوسم المقالات القصيرة تلقائياً كبذرة).'}
                  </span>
                </span>
              </label>

              {isAdminSession && (
                <label className="flex items-center gap-2 text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 p-2.5 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishDirectly}
                    onChange={(e) => setPublishDirectly(e.target.checked)}
                    className="rounded border-emerald-400 text-[#14866d]"
                  />
                  <span>
                    {isEn
                      ? `Approve and publish directly as supervisor (${activeMemberName})`
                      : `تأكيد الموافقة ونشر المقال مباشرة باسم المشرف (${activeMemberName})`}
                  </span>
                </label>
              )}

              {!isSignedIn && onSignIn && (
                <div className="bg-blue-50 border border-[#a7d7f9] rounded p-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-[#202122]">
                    {isEn
                      ? 'To document and submit this article to the database, please sign in with Google first.'
                      : 'لتوثيق المقال وإرساله إلى قاعدة البيانات، يرجى تسجيل الدخول بحساب Google أولاً.'}
                  </span>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold rounded cursor-pointer shrink-0"
                  >
                    {isEn ? 'Sign in with Google' : 'تسجيل الدخول عبر Google'}
                  </button>
                </div>
              )}

              {isSignedIn && userDisplayName && !isAdminSession && (
                <div className="text-[11px] text-[#54595d] dark:text-slate-400">
                  {isEn ? 'Signed in as: ' : 'مسجل حالياً باسم: '}
                  <strong className="text-[#202122] dark:text-slate-100">{userDisplayName}</strong>
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#f8f9fa] dark:bg-slate-800/80 px-4 sm:px-5 py-3 border-t border-[#c8ccd1] dark:border-slate-700 flex items-center justify-end gap-2 shrink-0 text-xs">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-600 rounded-xs text-[#202122] dark:text-slate-100 hover:bg-[#eaecf0] dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap"
            >
              {isEn ? 'Cancel' : 'إلغاء'}
            </button>
            <button
              type="submit"
              disabled={!isSignedIn}
              className={`px-5 py-2 font-bold rounded-xs whitespace-nowrap ${
                isSignedIn
                  ? 'bg-[#3366cc] hover:bg-[#2a4b8d] text-white cursor-pointer'
                  : 'bg-[#eaecf0] text-[#72777d] cursor-not-allowed'
              }`}
            >
              {isAdminSession && (publishDirectly || !settings.requireMemberApproval)
                ? isEn
                  ? 'Publish Article & Activate Controls'
                  : 'نشر المقال وتفعيل لوحة تحكمه'
                : isEn
                  ? 'Submit Article for Review'
                  : 'إرسال المقال لمراجعة الأعضاء'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
