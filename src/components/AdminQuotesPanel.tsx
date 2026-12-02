import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Edit3,
  PauseCircle,
  Pin,
  PinOff,
  PlayCircle,
  Plus,
  Quote,
  Save,
  Trash2,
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

interface AdminQuotesPanelProps {
  quotes: HeritageQuote[];
  activeMemberName: string;
  onSaveQuote: (payload: {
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
  onPinQuote: (quoteId: string, pin: boolean) => Promise<void> | void;
  onToggleQuoteActive: (quoteId: string, isActive: boolean) => Promise<void> | void;
  onDeleteQuote: (quoteId: string) => Promise<void> | void;
}

export function AdminQuotesPanel({
  quotes,
  activeMemberName,
  onSaveQuote,
  onPinQuote,
  onToggleQuoteActive,
  onDeleteQuote
}: AdminQuotesPanelProps) {
  const todayDateKey = getTodayDateKey();
  const effectiveQuotes = quotes.length > 0 ? quotes : DEFAULT_HERITAGE_QUOTES;
  const currentSelection = useMemo(
    () => selectQuoteOfTheDay(effectiveQuotes, todayDateKey),
    [effectiveQuotes, todayDateKey]
  );

  const [editingId, setEditingId] = useState<string | null>(null);
  const [text, setText] = useState<string>('');
  const [originalText, setOriginalText] = useState<string>('');
  const [author, setAuthor] = useState<string>('');
  const [source, setSource] = useState<string>('');
  const [theme, setTheme] = useState<HeritageQuoteTheme>('أدب وشعر');
  const [scheduledDate, setScheduledDate] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [isPinned, setIsPinned] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [themeFilter, setThemeFilter] = useState<string>('الكل');

  const filteredQuotes = useMemo(() => {
    if (themeFilter === 'الكل') return effectiveQuotes;
    return effectiveQuotes.filter((q) => q.theme === themeFilter);
  }, [effectiveQuotes, themeFilter]);

  const activeQuotesCount = useMemo(
    () => effectiveQuotes.filter((q) => q.isActive).length,
    [effectiveQuotes]
  );

  const resetForm = () => {
    setEditingId(null);
    setText('');
    setOriginalText('');
    setAuthor('');
    setSource('');
    setTheme('أدب وشعر');
    setScheduledDate('');
    setIsActive(true);
    setIsPinned(false);
    setFormError('');
  };

  const handleStartEdit = (quote: HeritageQuote) => {
    setEditingId(quote.id);
    setText(quote.text);
    setOriginalText(quote.originalText ?? '');
    setAuthor(quote.author);
    setSource(quote.source);
    setTheme(quote.theme);
    setScheduledDate(quote.scheduledDate ?? '');
    setIsActive(quote.isActive);
    setIsPinned(quote.isPinned);
    setFormError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanText = text.trim();
    const cleanAuthor = author.trim();
    if (cleanText.length < 5) {
      setFormError('نص الاقتباس يجب أن يكون 5 أحرف على الأقل.');
      return;
    }
    if (cleanAuthor.length < 2) {
      setFormError('يرجى إدخال اسم القائل أو الإسناد التراثي.');
      return;
    }

    setFormError('');
    setIsSubmitting(true);
    try {
      await onSaveQuote({
        id: editingId ?? undefined,
        text: cleanText,
        originalText: originalText.trim(),
        author: cleanAuthor,
        source: source.trim(),
        theme,
        isActive,
        isPinned,
        scheduledDate: scheduledDate.trim()
      });
      resetForm();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="wiki-title text-3xl font-bold text-[#202122]">
            إدارة «اقتباس اليوم» من التراث الفيلي
          </h1>
          <p className="text-xs text-[#54595d] mt-1">
            أضف وعدّل الاقتباسات والأمثال والأبيات الفيلية، أو ثبّت اقتباساً محدداً أو جدوله ليوم معين، بينما تتبدل الاقتباسات المفعّلة دورياً كل يوم تلقائياً.
          </p>
        </div>

        <div className="text-xs text-[#54595d] font-mono-tabular">
          المجموع: <strong className="text-[#202122]">{effectiveQuotes.length}</strong> · في التدوير
          اليومي: <strong className="text-[#14866d]">{activeQuotesCount}</strong>
        </div>
      </div>

      {/* معاينة الاقتباس المعروض حالياً على الصفحة الرئيسية */}
      {currentSelection && (
        <section className="bg-[#fef9e7] border border-[#e2c98d] rounded p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-[#613900]">
              <Quote className="w-4 h-4 text-[#ac6600]" aria-hidden="true" />
              <span>الاقتباس المعروض حالياً في الصفحة الرئيسية ({todayDateKey})</span>
            </div>
            <div className="flex items-center gap-3 text-[#8a5300]">
              <span>
                آلية العرض:{' '}
                <strong>
                  {currentSelection.mode === 'scheduled'
                    ? 'مجدول لتاريخ اليوم'
                    : currentSelection.mode === 'pinned'
                      ? 'مثبّت يدوياً من المشرف'
                      : 'تدوير يومي تلقائي'}
                </strong>
              </span>
              {currentSelection.mode === 'pinned' && (
                <button
                  type="button"
                  onClick={() => onPinQuote(currentSelection.quote.id, false)}
                  className="text-[#3366cc] hover:underline font-semibold inline-flex items-center gap-1 cursor-pointer"
                >
                  <PinOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>إلغاء التثبيت والعودة للتدوير التلقائي</span>
                </button>
              )}
            </div>
          </div>

          <blockquote className="font-editorial text-xl leading-[1.8] text-[#202122]">
            «{currentSelection.quote.text}»
          </blockquote>
          <div className="text-xs text-[#54595d]">
            <strong className="text-[#202122]">— {currentSelection.quote.author}</strong>
            {currentSelection.quote.source ? ` · ${currentSelection.quote.source}` : ''} ·{' '}
            <span>{currentSelection.quote.theme}</span>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* مكتبة الاقتباسات التراثية */}
        <section className="lg:col-span-7 bg-white border border-[#a2a9b1] rounded overflow-hidden">
          <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-sm text-[#202122]">
              مكتبة الاقتباسات الفيلية ({filteredQuotes.length})
            </span>

            <select
              value={themeFilter}
              onChange={(e) => setThemeFilter(e.target.value)}
              aria-label="تصفية الاقتباسات حسب المحور"
              className="px-2.5 py-1 text-xs bg-white border border-[#a2a9b1] rounded"
            >
              <option value="الكل">كل المحاور ({effectiveQuotes.length})</option>
              {HERITAGE_QUOTE_THEMES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-[#eaecf0]">
            {filteredQuotes.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#54595d]">
                لا توجد اقتباسات ضمن هذا المحور حالياً.
              </div>
            ) : (
              filteredQuotes.map((q) => {
                const isLiveToday = currentSelection?.quote.id === q.id;
                const isBeingEdited = editingId === q.id;

                return (
                  <article
                    key={q.id}
                    className={`p-4 space-y-2.5 text-xs transition ${
                      isBeingEdited ? 'bg-[#eaf3ff]' : 'hover:bg-[#f8f9fa]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#54595d]">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-bold text-[#202122]">{q.theme}</span>
                        <span aria-hidden="true">·</span>
                        <span className={q.isActive ? 'text-[#14866d] font-semibold' : 'text-[#72777d]'}>
                          {q.isActive ? 'مفعّل في التدوير اليومي' : 'موقوف مؤقتاً'}
                        </span>
                        {q.isPinned && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#ac6600] font-bold inline-flex items-center gap-1">
                              <Pin className="w-3 h-3" aria-hidden="true" />
                              <span>مثبّت لليوم</span>
                            </span>
                          </>
                        )}
                        {q.scheduledDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#3366cc] font-mono-tabular inline-flex items-center gap-1">
                              <Calendar className="w-3 h-3" aria-hidden="true" />
                              <span>مجدول: {q.scheduledDate}</span>
                            </span>
                          </>
                        )}
                        {isLiveToday && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#14866d] font-bold inline-flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                              <span>معروض الآن</span>
                            </span>
                          </>
                        )}
                      </div>

                      <span className="font-mono-tabular">{q.updatedAtDisplay}</span>
                    </div>

                    <blockquote className="font-editorial text-lg leading-[1.75] text-[#202122]">
                      «{q.text}»
                    </blockquote>

                    {q.originalText?.trim() && (
                      <p className="text-[12px] text-[#54595d] font-editorial">{q.originalText}</p>
                    )}

                    <div className="text-[#54595d]">
                      <strong className="text-[#202122]">— {q.author}</strong>
                      {q.source ? ` · ${q.source}` : ''}
                    </div>

                    <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] text-[#54595d]">
                        آخر تحديث بواسطة: {q.updatedBy}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPinQuote(q.id, !q.isPinned)}
                          className={`px-2.5 py-1 border rounded inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                            q.isPinned
                              ? 'bg-[#fef9e7] border-[#e2c98d] text-[#613900] font-bold'
                              : 'bg-white hover:bg-[#fef9e7] border-[#c8ccd1] text-[#202122]'
                          }`}
                        >
                          {q.isPinned ? (
                            <>
                              <PinOff className="w-3 h-3" aria-hidden="true" />
                              <span>إلغاء التثبيت</span>
                            </>
                          ) : (
                            <>
                              <Pin className="w-3 h-3 text-[#ac6600]" aria-hidden="true" />
                              <span>تثبيت لليوم</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onToggleQuoteActive(q.id, !q.isActive)}
                          className="px-2.5 py-1 bg-white hover:bg-[#f8f9fa] border border-[#c8ccd1] rounded text-[#202122] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {q.isActive ? (
                            <>
                              <PauseCircle className="w-3 h-3 text-[#54595d]" aria-hidden="true" />
                              <span>إيقاف</span>
                            </>
                          ) : (
                            <>
                              <PlayCircle className="w-3 h-3 text-[#14866d]" aria-hidden="true" />
                              <span>تفعيل</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleStartEdit(q)}
                          className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] border border-[#c8ccd1] rounded text-[#3366cc] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" aria-hidden="true" />
                          <span>تعديل</span>
                        </button>

                        {effectiveQuotes.length > 1 && (
                          <button
                            type="button"
                            onClick={() => onDeleteQuote(q.id)}
                            aria-label={`حذف اقتباس ${q.author}`}
                            className="p-1.5 text-[#54595d] hover:text-[#d33] cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* نموذج إضافة أو تعديل اقتباس تراثي */}
        <section className="lg:col-span-5 bg-white border border-[#a2a9b1] rounded p-4 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-[#eaecf0] pb-2.5">
            <h2 className="font-bold text-sm text-[#202122] flex items-center gap-1.5">
              {editingId ? (
                <>
                  <Edit3 className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                  <span>تعديل الاقتباس المحدد</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
                  <span>إضافة اقتباس تراثي جديد</span>
                </>
              )}
            </h2>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-[#54595d] hover:text-[#202122] inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إلغاء التعديل</span>
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="admin-quote-text" className="block font-bold text-[#202122] mb-1">
                نص الاقتباس *
              </label>
              <textarea
                id="admin-quote-text"
                rows={4}
                maxLength={1200}
                required
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="اكتب حكمة، مثلاً شعبياً، أو بيتاً شعرياً من التراث الفيلي..."
                className="w-full p-2.5 border border-[#a2a9b1] rounded leading-relaxed"
              />
            </div>

            <div>
              <label htmlFor="admin-quote-orig" className="block font-bold text-[#202122] mb-1">
                النص باللهجة الفيلية أو ملاحظة توضيحية (اختياري)
              </label>
              <input
                id="admin-quote-orig"
                type="text"
                maxLength={600}
                value={originalText}
                onChange={(e) => setOriginalText(e.target.value)}
                placeholder="مثال: النص الأصلي بالفيلي أو شرح موجز للمناسبة..."
                className="w-full p-2 border border-[#a2a9b1] rounded"
              />
            </div>

            <div>
              <label htmlFor="admin-quote-author" className="block font-bold text-[#202122] mb-1">
                القائل / الإسناد *
              </label>
              <input
                id="admin-quote-author"
                type="text"
                maxLength={160}
                required
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="مثال: غلام رضا خان أركوازي، أو مثل شعبي فيلي متوارث"
                className="w-full p-2 border border-[#a2a9b1] rounded"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="admin-quote-source" className="block font-bold text-[#202122] mb-1">
                  المصدر أو المنطقة
                </label>
                <input
                  id="admin-quote-source"
                  type="text"
                  maxLength={240}
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="مثال: تراث خانقين ومندلي"
                  className="w-full p-2 border border-[#a2a9b1] rounded"
                />
              </div>

              <div>
                <label htmlFor="admin-quote-theme" className="block font-bold text-[#202122] mb-1">
                  المحور التراثي
                </label>
                <select
                  id="admin-quote-theme"
                  value={theme}
                  onChange={(e) => setTheme(e.target.value as HeritageQuoteTheme)}
                  className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
                >
                  {HERITAGE_QUOTE_THEMES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="admin-quote-date" className="block font-bold text-[#202122] mb-1">
                تاريخ الجدولة المحدد (اختياري — يُترك فارغاً للتدوير اليومي الدوري)
              </label>
              <input
                id="admin-quote-date"
                type="date"
                value={scheduledDate}
                onChange={(e) => setScheduledDate(e.target.value)}
                className="w-full p-2 border border-[#a2a9b1] rounded font-mono-tabular"
              />
            </div>

            <div className="space-y-2 pt-2 border-t border-[#eaecf0]">
              <label className="flex items-center gap-2 cursor-pointer text-[#202122]">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                <span>تضمين هذا الاقتباس ضمن التدوير اليومي التلقائي</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-[#202122]">
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                />
                <span>تثبيت كـ «اقتباس اليوم» مباشرة في الصفحة الرئيسية الآن</span>
              </label>
            </div>

            {formError && <p className="text-[#d33] font-semibold">{formError}</p>}

            <div className="pt-1 flex items-center justify-between gap-2">
              <span className="text-[11px] text-[#54595d]">
                التوقيع: <strong>{activeMemberName}</strong>
              </span>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-60 text-white font-bold rounded inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isSubmitting
                    ? 'جارٍ الحفظ...'
                    : editingId
                      ? 'حفظ التعديلات'
                      : 'إضافة إلى المكتبة'}
                </span>
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
