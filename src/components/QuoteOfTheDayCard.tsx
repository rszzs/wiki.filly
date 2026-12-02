import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Pin,
  Quote,
  RotateCcw,
  Save,
  X
} from 'lucide-react';
import {
  DEFAULT_HERITAGE_QUOTES,
  selectQuoteOfTheDay
} from '../data/heritageQuotes';
import {
  HERITAGE_QUOTE_THEMES,
  HeritageQuote,
  HeritageQuoteTheme
} from '../types/encyclopedia';
import { getTodayDateKey } from '../utils/analytics';
import { useLanguage } from '../i18n/LanguageContext';
import { getQuoteEnglish } from '../i18n/dictionaryEnglish';
import { translateQuoteTheme } from '../i18n/translations';

interface QuoteOfTheDayCardProps {
  quotes: HeritageQuote[];
  isAdminSession: boolean;
  activeMemberName: string;
  onSaveQuote?: (payload: {
    id?: string;
    text: string;
    originalText: string;
    author: string;
    source: string;
    theme: HeritageQuoteTheme;
    isActive: boolean;
    isPinned: boolean;
    scheduledDate: string;
  }) => Promise<void> | void;
}

const MODE_LABELS_AR = {
  scheduled: 'مجدول لتاريخ اليوم',
  pinned: 'مختار لليوم من هيئة التحرير',
  'daily-rotation': 'تحديث يومي تلقائي'
} as const;

const MODE_LABELS_EN = {
  scheduled: 'Scheduled for today',
  pinned: "Editors' pick for today",
  'daily-rotation': 'Daily heritage rotation'
} as const;

export function QuoteOfTheDayCard({
  quotes,
  isAdminSession,
  activeMemberName,
  onSaveQuote
}: QuoteOfTheDayCardProps) {
  const { lang, isEn, isRtl } = useLanguage();
  const todayDateKey = getTodayDateKey();
  const selection = useMemo(
    () => selectQuoteOfTheDay(quotes.length > 0 ? quotes : DEFAULT_HERITAGE_QUOTES, todayDateKey),
    [quotes, todayDateKey]
  );

  const [browseOffset, setBrowseOffset] = useState<number>(0);
  const [copied, setCopied] = useState<boolean>(false);

  // محرر سريع مباشر للمشرفين من الصفحة الرئيسية
  const [isEditorOpen, setIsEditorOpen] = useState<boolean>(false);
  const [editorMode, setEditorMode] = useState<'edit-current' | 'create-new'>('edit-current');
  const [draftText, setDraftText] = useState<string>('');
  const [draftOriginalText, setDraftOriginalText] = useState<string>('');
  const [draftAuthor, setDraftAuthor] = useState<string>('');
  const [draftSource, setDraftSource] = useState<string>('');
  const [draftTheme, setDraftTheme] = useState<HeritageQuoteTheme>('أدب وشعر');
  const [draftScheduledDate, setDraftScheduledDate] = useState<string>('');
  const [draftPinned, setDraftPinned] = useState<boolean>(true);
  const [formError, setFormError] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const formattedToday = useMemo(() => {
    try {
      const [y, m, d] = todayDateKey.split('-').map((n) => Number.parseInt(n, 10));
      return new Intl.DateTimeFormat(isEn ? 'en-US' : 'ar', {
        weekday: 'long',
        day: 'numeric',
        month: 'long'
      }).format(new Date(y, m - 1, d));
    } catch {
      return todayDateKey;
    }
  }, [todayDateKey, isEn]);

  if (!selection) return null;

  const pool = selection.activePool;
  const totalCount = pool.length;
  const displayedIndex =
    totalCount > 0
      ? (((selection.activeIndex + browseOffset) % totalCount) + totalCount) % totalCount
      : 0;
  const displayedQuote = pool[displayedIndex] ?? selection.quote;
  const enQuote = isEn ? getQuoteEnglish(displayedQuote.id) : undefined;
  const displayedText = enQuote?.text ?? displayedQuote.text;
  const displayedAuthor = enQuote?.author ?? displayedQuote.author;
  const displayedSource = enQuote?.source ?? displayedQuote.source;
  const isViewingTodayQuote = displayedQuote.id === selection.quote.id && browseOffset === 0;
  const modeLabels = isEn ? MODE_LABELS_EN : MODE_LABELS_AR;

  const handleCopy = async () => {
    const attribution = displayedSource
      ? `${displayedAuthor} — ${displayedSource}`
      : displayedAuthor;
    const textToCopy = isEn
      ? `"${displayedText}"\n— ${attribution}`
      : `«${displayedText}»\n— ${attribution}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const openQuickEditor = (mode: 'edit-current' | 'create-new') => {
    setEditorMode(mode);
    setFormError('');
    if (mode === 'edit-current') {
      setDraftText(displayedQuote.text);
      setDraftOriginalText(displayedQuote.originalText ?? '');
      setDraftAuthor(displayedQuote.author);
      setDraftSource(displayedQuote.source);
      setDraftTheme(displayedQuote.theme);
      setDraftScheduledDate(displayedQuote.scheduledDate ?? '');
      setDraftPinned(displayedQuote.isPinned);
    } else {
      setDraftText('');
      setDraftOriginalText('');
      setDraftAuthor('');
      setDraftSource('');
      setDraftTheme('أدب وشعر');
      setDraftScheduledDate('');
      setDraftPinned(true);
    }
    setIsEditorOpen(true);
  };

  const handleSubmitQuickEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSaveQuote || isSaving) return;

    const cleanText = draftText.trim();
    const cleanAuthor = draftAuthor.trim();
    if (cleanText.length < 5) {
      setFormError('يرجى كتابة نص اقتباس لا يقل عن 5 أحرف.');
      return;
    }
    if (cleanAuthor.length < 2) {
      setFormError('يرجى كتابة اسم القائل أو الإسناد التراثي.');
      return;
    }

    setFormError('');
    setIsSaving(true);
    try {
      await onSaveQuote({
        id: editorMode === 'edit-current' ? displayedQuote.id : undefined,
        text: cleanText,
        originalText: draftOriginalText.trim(),
        author: cleanAuthor,
        source: draftSource.trim(),
        theme: draftTheme,
        isActive: true,
        isPinned: draftPinned,
        scheduledDate: draftScheduledDate.trim()
      });
      setBrowseOffset(0);
      setIsEditorOpen(false);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section
      aria-label={isEn ? 'Quote of the Day from Feyli Heritage' : 'اقتباس اليوم من التراث الفيلي'}
      className="border border-[#e2c98d] bg-white rounded-xs overflow-hidden"
    >
      {/* Header */}
      <div className="bg-[#fef9e7] border-b border-[#e2c98d] px-3.5 py-2 flex items-center justify-between gap-2">
        <h2 className="wiki-title text-[18px] leading-[1.35] font-bold text-[#613900] flex items-center gap-2">
          <Quote className="w-4 h-4 text-[#ac6600] shrink-0" aria-hidden="true" />
          <span>{isEn ? 'Quote of the Day' : 'اقتباس اليوم'}</span>
        </h2>

        <div className="flex items-center gap-2.5 text-xs shrink-0">
          <span className="text-[#8a5300] hidden sm:inline whitespace-nowrap">
            {formattedToday}
          </span>
          {isAdminSession && onSaveQuote && (
            <button
              type="button"
              onClick={() =>
                isEditorOpen ? setIsEditorOpen(false) : openQuickEditor('edit-current')
              }
              className="text-[#3366cc] hover:underline font-semibold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isEditorOpen ? (
                <>
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Close Editor' : 'إغلاق المحرر'}</span>
                </>
              ) : (
                <>
                  <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEn ? 'Update Quote' : 'تحديث الاقتباس'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Quote Body */}
      <div className="p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#54595d]">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-semibold text-[#613900]">
              {isEn ? 'Feyli Heritage' : 'التراث الفيلي'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{translateQuoteTheme(displayedQuote.theme, lang)}</span>
            {isViewingTodayQuote && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  {selection.mode === 'pinned' && (
                    <Pin className="w-3 h-3 text-[#ac6600]" aria-hidden="true" />
                  )}
                  <span>{modeLabels[selection.mode]}</span>
                </span>
              </>
            )}
          </div>

          {!isViewingTodayQuote && (
            <button
              type="button"
              onClick={() => setBrowseOffset(0)}
              className="text-[#3366cc] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>{isEn ? "Back to Today's Quote" : 'العودة لاقتباس اليوم'}</span>
            </button>
          )}
        </div>

        <figure className="py-2 border-y border-[#eaecf0] space-y-2.5">
          <blockquote className="font-editorial text-[19px] sm:text-[21px] leading-[1.85] text-[#202122]">
            {isEn ? `“${displayedText}”` : `«${displayedText}»`}
          </blockquote>

          {displayedQuote.originalText?.trim() && (
            <p
              dir="rtl"
              className="text-[12.5px] leading-[1.65] text-[#54595d] font-editorial"
            >
              {displayedQuote.originalText}
            </p>
          )}

          <figcaption className="pt-1 text-xs leading-[1.6] text-[#202122]">
            <span className="font-bold">— {displayedAuthor}</span>
            {displayedSource && (
              <>
                <span className="text-[#a2a9b1] mx-1.5" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#54595d]">{displayedSource}</span>
              </>
            )}
          </figcaption>
        </figure>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5">
            {totalCount > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setBrowseOffset((prev) => prev - 1)}
                  aria-label={isEn ? 'Previous quote' : 'الاقتباس السابق'}
                  className="px-2 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-[#202122] inline-flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isRtl ? (
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isEn ? 'Prev' : 'السابق'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBrowseOffset((prev) => prev + 1)}
                  aria-label={isEn ? 'Next quote' : 'الاقتباس التالي'}
                  className="px-2 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-[#202122] inline-flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{isEn ? 'Next' : 'التالي'}</span>
                  {isRtl ? (
                    <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
                <span className="font-mono-tabular text-[11px] text-[#54595d] mx-1">
                  {displayedIndex + 1} / {totalCount}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded-xs text-[#3366cc] font-semibold inline-flex items-center gap-1 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#14866d]" aria-hidden="true" />
                <span className="text-[#14866d]">{isEn ? 'Copied' : 'تم النسخ'}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Copy Quote' : 'نسخ الاقتباس'}</span>
              </>
            )}
          </button>
        </div>

        {/* محرر التحديث الفوري للمشرفين فقط */}
        {isAdminSession && isEditorOpen && onSaveQuote && (
          <form
            onSubmit={handleSubmitQuickEdit}
            className="mt-3 pt-3.5 border-t border-[#c8ccd1] bg-[#f8f9fa] -mx-4 -mb-4 px-4 py-4 space-y-3 text-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-[#202122]">
                تحديث اقتباس اليوم ({activeMemberName})
              </span>
              <div className="inline-flex items-center bg-white border border-[#c8ccd1] rounded-xs overflow-hidden">
                <button
                  type="button"
                  onClick={() => openQuickEditor('edit-current')}
                  className={`px-2.5 py-1 transition whitespace-nowrap shrink-0 cursor-pointer ${
                    editorMode === 'edit-current'
                      ? 'bg-[#3366cc] text-white font-bold'
                      : 'text-[#202122] hover:bg-[#f8f9fa]'
                  }`}
                >
                  تعديل الحالي
                </button>
                <button
                  type="button"
                  onClick={() => openQuickEditor('create-new')}
                  className={`px-2.5 py-1 border-r border-[#eaecf0] transition whitespace-nowrap shrink-0 cursor-pointer ${
                    editorMode === 'create-new'
                      ? 'bg-[#3366cc] text-white font-bold'
                      : 'text-[#202122] hover:bg-[#f8f9fa]'
                  }`}
                >
                  اقتباس جديد
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="quick-quote-text" className="block font-semibold text-[#202122] mb-1">
                نص الاقتباس *
              </label>
              <textarea
                id="quick-quote-text"
                rows={3}
                maxLength={1200}
                required
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder="اكتب الاقتباس أو المثل أو البيت الشعري من التراث الفيلي..."
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs leading-relaxed"
              />
            </div>

            <div>
              <label
                htmlFor="quick-quote-original"
                className="block font-semibold text-[#202122] mb-1"
              >
                النص الفيلي الأصلي أو ملاحظة لغوية (اختياري)
              </label>
              <input
                id="quick-quote-original"
                type="text"
                maxLength={600}
                value={draftOriginalText}
                onChange={(e) => setDraftOriginalText(e.target.value)}
                placeholder="مثال: النص باللهجة الفيلية أو سياق القصيدة..."
                className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="quick-quote-author"
                  className="block font-semibold text-[#202122] mb-1"
                >
                  القائل أو الإسناد *
                </label>
                <input
                  id="quick-quote-author"
                  type="text"
                  maxLength={160}
                  required
                  value={draftAuthor}
                  onChange={(e) => setDraftAuthor(e.target.value)}
                  placeholder="مثال: غلام رضا خان أركوازي / مثل شعبي فيلي"
                  className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="quick-quote-theme"
                  className="block font-semibold text-[#202122] mb-1"
                >
                  المحور التراثي
                </label>
                <select
                  id="quick-quote-theme"
                  value={draftTheme}
                  onChange={(e) => setDraftTheme(e.target.value as HeritageQuoteTheme)}
                  className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs"
                >
                  {HERITAGE_QUOTE_THEMES.map((theme) => (
                    <option key={theme} value={theme}>
                      {theme}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="quick-quote-source"
                  className="block font-semibold text-[#202122] mb-1"
                >
                  المصدر أو المنطقة (اختياري)
                </label>
                <input
                  id="quick-quote-source"
                  type="text"
                  maxLength={240}
                  value={draftSource}
                  onChange={(e) => setDraftSource(e.target.value)}
                  placeholder="مثال: ديوان الشاعر / تراث خانقين ومندلي"
                  className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs"
                />
              </div>

              <div>
                <label
                  htmlFor="quick-quote-date"
                  className="block font-semibold text-[#202122] mb-1"
                >
                  جدولة ليوم محدد (اختياري)
                </label>
                <input
                  id="quick-quote-date"
                  type="date"
                  value={draftScheduledDate}
                  onChange={(e) => setDraftScheduledDate(e.target.value)}
                  className="w-full p-2 bg-white border border-[#a2a9b1] rounded-xs font-mono-tabular"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-[#202122] cursor-pointer">
              <input
                type="checkbox"
                checked={draftPinned}
                onChange={(e) => setDraftPinned(e.target.checked)}
              />
              <span>تثبيت هذا الاقتباس فوراً كـ «اقتباس اليوم» في الصفحة الرئيسية</span>
            </label>

            {formError && <p className="text-[#d33] font-semibold">{formError}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="px-3 py-1.5 bg-white hover:bg-[#eaecf0] border border-[#a2a9b1] text-[#202122] rounded-xs whitespace-nowrap shrink-0 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-3.5 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-60 text-white font-bold rounded-xs inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ ونشر الاقتباس'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
