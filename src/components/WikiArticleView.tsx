import React, { useEffect, useMemo, useState } from 'react';
import { List, Maximize2, Minimize2 } from 'lucide-react';
import { PLACE_HISTORICAL_ERAS } from '../types/encyclopedia';
import { PortalId, WikiArticle } from '../types/wiki';
import { PORTALS_CONFIG, getCategoryName, getPortalById } from '../config/portals';
import { wikiStore } from '../services/wikiStore';

export interface WikiArticleViewProps {
  article: WikiArticle | null;
  draftTitle?: string;
  defaultPortalId?: PortalId;
  defaultCategoryId?: string;
  initialMode?: 'read' | 'edit';
  onNavigateArticle: (title: string) => void;
  onNavigatePortal: (portalId: PortalId, categoryId?: string) => void;
  onNavigateHome: () => void;
  onArticleUpdated: (updated: WikiArticle) => void;
}

export const WikiArticleView: React.FC<WikiArticleViewProps> = ({
  article,
  draftTitle = '',
  defaultPortalId = 'articles',
  defaultCategoryId = 'general-history',
  initialMode = 'read',
  onNavigateArticle,
  onNavigatePortal,
  onNavigateHome,
  onArticleUpdated
}) => {
  const [tab, setTab] = useState<'read' | 'edit' | 'history' | 'talk'>(
    article ? initialMode : 'edit'
  );

  // حقول المحرر
  const [title, setTitle] = useState(article?.title || draftTitle);
  const [portalId, setPortalId] = useState<PortalId>(article?.portalId || defaultPortalId);
  const [categoryId, setCategoryId] = useState<string>(
    article?.categoryId || defaultCategoryId
  );
  const [historicalEra, setHistoricalEra] = useState<string>(
    article?.historicalEra || ''
  );
  const [coordinates, setCoordinates] = useState<string>(article?.coordinates || '');
  const [tagsText, setTagsText] = useState(article?.tags.join('، ') || '');
  const [contentMd, setContentMd] = useState(
    article?.content_md ||
      `مقدمة موجزة حول **${draftTitle || 'الموضوع'}**.\n\n## الخلفية التاريخية\nأضف التفاصيل والمعلومات الموثقة هنا.\n\n## المراجع والمصادر\n* المصدر الأول.`
  );
  const [infoboxRows, setInfoboxRows] = useState<Array<{ key: string; value: string }>>(
    article
      ? Object.entries(article.infobox).map(([key, value]) => ({ key, value }))
      : [{ key: 'التصنيف', value: 'موسوعي' }]
  );
  const [editSummary, setEditSummary] = useState('');

  // حقول صفحة النقاش
  const [commentAuthor, setCommentAuthor] = useState('');
  const [commentBody, setCommentBody] = useState('');

  // حالة فهرس المحتويات العائم (التتبع والتصغير/التكبير)
  const [isTocCollapsed, setIsTocCollapsed] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [activeHeadingId, setActiveHeadingId] = useState<string>('');

  useEffect(() => {
    setTab(article ? initialMode : 'edit');
    setTitle(article?.title || draftTitle);
    setPortalId(article?.portalId || defaultPortalId);
    setCategoryId(article?.categoryId || defaultCategoryId);
    setHistoricalEra(article?.historicalEra || '');
    setCoordinates(article?.coordinates || '');
    setTagsText(article?.tags.join('، ') || '');
    setContentMd(
      article?.content_md ||
        `مقدمة موجزة حول **${draftTitle || 'الموضوع'}**.\n\n## الخلفية التاريخية\nأضف التفاصيل والمعلومات الموثقة هنا.\n\n## المراجع والمصادر\n* المصدر الأول.`
    );
    setInfoboxRows(
      article
        ? Object.entries(article.infobox).map(([key, value]) => ({ key, value }))
        : [{ key: 'المجال', value: '' }]
    );
    setEditSummary('');
  }, [article, draftTitle, defaultPortalId, defaultCategoryId, initialMode]);

  const currentPortal = getPortalById(article?.portalId || portalId);

  // استخراج العناوين الفرعية لبناء فهرس المحتويات (TOC)
  const headings = useMemo(
    () =>
      contentMd
        .split('\n')
        .filter((line) => line.startsWith('## '))
        .map((line, idx) => ({
          id: `sec-${idx}`,
          text: line.replace(/^##\s+/, '').trim()
        })),
    [contentMd]
  );

  useEffect(() => {
    if (tab !== 'read' || headings.length === 0) return;
    setActiveHeadingId((prev) =>
      headings.some((h) => h.id === prev) ? prev : headings[0].id
    );

    const resolveActive = () => {
      const els = headings
        .map((h) => document.getElementById(h.id))
        .filter((el): el is HTMLElement => el !== null);
      if (els.length === 0) return;

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 48;
      if (nearBottom) {
        setActiveHeadingId(els[els.length - 1].id);
        return;
      }

      let active = els[0].id;
      for (const el of els) {
        if (el.getBoundingClientRect().top <= 132) {
          active = el.id;
        } else {
          break;
        }
      }
      setActiveHeadingId(active);
    };

    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        resolveActive();
      });
    };

    resolveActive();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [tab, headings]);

  // تحويل نص Markdown وروابط [[...]] إلى عناصر React قابلة للنقر
  const renderRichLine = (text: string) => {
    const parts = text.split(/(\[\[.*?\]\]|\*\*.*?\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('[[') && part.endsWith(']]')) {
        const target = part.slice(2, -2).trim();
        const exists = wikiStore.checkLinkExists(target);
        return (
          <button
            key={idx}
            type="button"
            onClick={() => onNavigateArticle(target)}
            title={
              exists
                ? `الانتقال إلى مقالة: ${target}`
                : 'مقالة غير منشأة بعد — انقر لإنشائها'
            }
            className={`font-medium underline decoration-dotted mx-0.5 cursor-pointer ${
              exists
                ? 'text-[#3366cc] hover:text-[#2a4b8d]'
                : 'text-[#ba0000] hover:text-[#8b0000]'
            }`}
          >
            {target}
          </button>
        );
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={idx}>{part.slice(2, -2)}</strong>;
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const renderArticleContent = () => {
    let secCounter = 0;
    return contentMd.split('\n\n').map((block, index) => {
      const trimmed = block.trim();
      if (!trimmed) return null;

      if (trimmed.startsWith('## ')) {
        const headingText = trimmed.replace(/^##\s+/, '');
        const anchorId = `sec-${secCounter++}`;
        return (
          <h2
            key={index}
            id={anchorId}
            className="wiki-title text-xl font-bold text-[#202122] border-b border-[#eaecf0] pb-1.5 mt-7 mb-3 scroll-mt-24"
          >
            {headingText}
          </h2>
        );
      }

      if (trimmed.startsWith('* ')) {
        const items = trimmed.split('\n').map((l) => l.replace(/^\*\s+/, ''));
        return (
          <ul
            key={index}
            className="list-disc list-inside space-y-1.5 my-3 text-[#202122]"
          >
            {items.map((item, i) => (
              <li key={i}>{renderRichLine(item)}</li>
            ))}
          </ul>
        );
      }

      return (
        <p key={index} className="my-3 leading-8 text-[#202122] text-[15px]">
          {renderRichLine(trimmed)}
        </p>
      );
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !contentMd.trim()) return;

    const infoboxObj: Record<string, string> = {};
    infoboxRows.forEach((row) => {
      if (row.key.trim() && row.value.trim()) {
        infoboxObj[row.key.trim()] = row.value.trim();
      }
    });

    const tags = tagsText
      .split(/[،,]/)
      .map((t) => t.trim())
      .filter(Boolean);

    const saved = wikiStore.saveArticle({
      title,
      portalId,
      categoryId,
      historicalEra: historicalEra.trim() || undefined,
      coordinates: coordinates.trim() || undefined,
      tags,
      infobox: infoboxObj,
      content_md: contentMd,
      editSummary: editSummary || (article ? 'تحديث محتوى المقالة' : 'إنشاء المقالة')
    });

    onArticleUpdated(saved);
    setTab('read');
  };

  const handleRevert = (revId: string) => {
    if (!article) return;
    const reverted = wikiStore.revertRevision(article.slug, revId);
    if (reverted) {
      onArticleUpdated(reverted);
      setTab('read');
    }
  };

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!article || !commentBody.trim()) return;
    const updated = wikiStore.addTalkComment(article.slug, commentAuthor, commentBody);
    if (updated) {
      onArticleUpdated({ ...updated });
      setCommentBody('');
    }
  };

  return (
    <div className="space-y-4">
      {/* شريط مسار التنقل الهرمي: الرئيسية / الباب / التصنيف / المقالة */}
      <nav
        aria-label="مسار التنقل"
        className="flex flex-wrap items-center gap-2 text-xs text-[#54595d] bg-white px-4 py-2.5 rounded-xs border border-[#c8ccd1]"
      >
        <button
          type="button"
          onClick={onNavigateHome}
          className="text-[#3366cc] hover:underline cursor-pointer"
        >
          الرئيسية
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() => onNavigatePortal(currentPortal.id)}
          className="text-[#3366cc] hover:underline font-medium cursor-pointer"
        >
          {currentPortal.icon} {currentPortal.title}
        </button>
        <span aria-hidden="true">/</span>
        <button
          type="button"
          onClick={() =>
            onNavigatePortal(currentPortal.id, article?.categoryId || categoryId)
          }
          className="text-[#3366cc] hover:underline cursor-pointer"
        >
          {getCategoryName(currentPortal.id, article?.categoryId || categoryId)}
        </button>
        <span aria-hidden="true">/</span>
        <span className="font-bold text-[#202122]">
          {article?.title || draftTitle || 'مقالة جديدة'}
        </span>
      </nav>

      {/* شريط التبويبات الموسوعي */}
      <div className="bg-white border border-[#c8ccd1] rounded-xs p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between border-b border-[#eaecf0] pb-3 mb-5 gap-3">
          <div className="flex flex-wrap gap-1.5">
            {article && (
              <button
                type="button"
                onClick={() => setTab('read')}
                className={`px-3 py-1.5 text-xs sm:text-sm rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                  tab === 'read'
                    ? 'bg-[#3366cc] text-white font-bold'
                    : 'text-[#3366cc] hover:bg-[#f8f9fa]'
                }`}
              >
                اقرأ
              </button>
            )}
            <button
              type="button"
              onClick={() => setTab('edit')}
              className={`px-3 py-1.5 text-xs sm:text-sm rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                tab === 'edit'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#3366cc] hover:bg-[#f8f9fa]'
              }`}
            >
              {article ? 'عدّل' : 'إنشاء المقالة'}
            </button>
            {article && (
              <>
                <button
                  type="button"
                  onClick={() => setTab('history')}
                  className={`px-3 py-1.5 text-xs sm:text-sm rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                    tab === 'history'
                      ? 'bg-[#3366cc] text-white font-bold'
                      : 'text-[#3366cc] hover:bg-[#f8f9fa]'
                  }`}
                >
                  تاريخ التعديلات (
                  <span className="font-mono-tabular">{article.revisions.length}</span>)
                </button>
                <button
                  type="button"
                  onClick={() => setTab('talk')}
                  className={`px-3 py-1.5 text-xs sm:text-sm rounded-xs transition cursor-pointer whitespace-nowrap shrink-0 ${
                    tab === 'talk'
                      ? 'bg-[#3366cc] text-white font-bold'
                      : 'text-[#3366cc] hover:bg-[#f8f9fa]'
                  }`}
                >
                  صفحة النقاش (
                  <span className="font-mono-tabular">{article.comments.length}</span>)
                </button>
              </>
            )}
          </div>
          {article && (
            <span className="text-xs text-[#54595d] font-mono-tabular">
              آخر تحديث: {article.updatedAt}
            </span>
          )}
        </div>

        {/* وضع القراءة: تخطيط ثلاثي الأعمدة */}
        {tab === 'read' && article && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* العمود الأيمن: فهرس المحتويات العائم مع التتبع والتصغير/التكبير */}
            <aside className="lg:col-span-3 sticky top-16 lg:top-20 z-20 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs overflow-hidden">
              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border-b border-[#eaecf0]">
                <div className="flex items-center gap-1.5 min-w-0">
                  <List className="w-3.5 h-3.5 text-[#3366cc] shrink-0" aria-hidden="true" />
                  <h4 className="font-bold text-xs sm:text-sm text-[#202122] truncate">
                    محتويات المقالة
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() => setIsTocCollapsed((prev) => !prev)}
                  aria-expanded={!isTocCollapsed}
                  aria-label={isTocCollapsed ? 'تكبير فهرس المحتويات' : 'تصغير فهرس المحتويات'}
                  title={isTocCollapsed ? 'تكبير فهرس المحتويات' : 'تصغير فهرس المحتويات'}
                  className="p-1.5 rounded-xs border border-[#c8ccd1] bg-[#f8f9fa] hover:bg-[#eaf3ff] hover:border-[#3366cc] text-[#202122] hover:text-[#3366cc] transition inline-flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  {isTocCollapsed ? (
                    <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Minimize2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span className="text-[11px] font-semibold">
                    {isTocCollapsed ? 'تكبير' : 'تصغير'}
                  </span>
                </button>
              </div>
              {isTocCollapsed ? (
                <button
                  type="button"
                  onClick={() => setIsTocCollapsed(false)}
                  className="w-full px-3.5 py-2 text-right text-xs text-[#54595d] hover:bg-white transition truncate cursor-pointer"
                >
                  <span className="font-semibold text-[#202122]">القسم الحالي: </span>
                  <span className="text-[#3366cc] font-medium">
                    {headings.find((h) => h.id === activeHeadingId)?.text ||
                      headings[0]?.text ||
                      'المقدمة'}
                  </span>
                </button>
              ) : (
                <div className="p-3 max-h-[calc(100vh-12rem)] overflow-y-auto">
                  {headings.length > 0 ? (
                    <ul className="space-y-1 text-xs sm:text-sm">
                      {headings.map((h, idx) => {
                        const isActive = activeHeadingId === h.id;
                        return (
                          <li key={h.id}>
                            <a
                              href={`#${h.id}`}
                              aria-current={isActive ? 'location' : undefined}
                              onClick={() => setActiveHeadingId(h.id)}
                              className={`flex items-baseline gap-2 px-2 py-1 rounded-xs transition-colors ${
                                isActive
                                  ? 'bg-[#eaf3ff] text-[#202122] font-bold'
                                  : 'text-[#3366cc] hover:bg-white'
                              }`}
                            >
                              <span
                                className={`font-mono-tabular text-[11px] shrink-0 ${
                                  isActive ? 'text-[#3366cc] font-bold' : 'text-[#54595d]'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <span className="leading-snug">{h.text}</span>
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#54595d]">مقالة موجزة بدون عناوين فرعية</p>
                  )}
                </div>
              )}
            </aside>

            {/* العمود الأوسط: متن المقالة */}
            <article className="lg:col-span-6">
              <h1 className="wiki-title text-2xl sm:text-3xl font-bold text-[#202122] border-b border-[#a2a9b1] pb-2 mb-2">
                {article.title}
              </h1>
              <p className="text-xs text-[#54595d] mb-5">
                من ويكي فيلي — {currentPortal.shortTitle} /{' '}
                {getCategoryName(article.portalId, article.categoryId)}
              </p>

              <div>{renderArticleContent()}</div>

              {/* شريط التصنيفات والوسوم في أسفل المقالة */}
              <div className="mt-8 pt-4 border-t border-[#eaecf0] flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs text-[#54595d]">
                <span className="font-bold text-[#202122]">التصنيف:</span>
                <button
                  type="button"
                  onClick={() => onNavigatePortal(article.portalId, article.categoryId)}
                  className="text-[#3366cc] font-semibold hover:underline cursor-pointer"
                >
                  {getCategoryName(article.portalId, article.categoryId)}
                </button>
                {article.tags.map((tag, i) => (
                  <span key={i} className="inline-flex items-center gap-2">
                    <span aria-hidden="true">·</span>
                    <span>#{tag}</span>
                  </span>
                ))}
              </div>
            </article>

            {/* العمود الأيسر: صندوق المعلومات (Infobox) */}
            <aside className="lg:col-span-3 bg-[#f8f9fa] border border-[#a2a9b1] rounded-xs p-4 text-xs sm:text-sm">
              <div className="bg-[#eaecf0] text-[#202122] font-bold text-center py-2 px-3 rounded-xs mb-3">
                {article.title}
              </div>
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-[#eaecf0]">
                    <th className="text-right py-2 text-[#54595d] font-semibold w-2/5">
                      الباب
                    </th>
                    <td className="py-2 font-medium text-[#202122]">
                      {currentPortal.shortTitle}
                    </td>
                  </tr>
                  {article.historicalEra && (
                    <tr className="border-b border-[#eaecf0]">
                      <th className="text-right py-2 text-[#54595d] font-semibold w-2/5 align-top">
                        الحقبة التاريخية
                      </th>
                      <td className="py-2 text-[#3366cc] font-medium">
                        {article.historicalEra}
                      </td>
                    </tr>
                  )}
                  {article.coordinates && (
                    <tr className="border-b border-[#eaecf0]">
                      <th className="text-right py-2 text-[#54595d] font-semibold w-2/5 align-top">
                        الإحداثيات
                      </th>
                      <td dir="ltr" className="py-2 font-mono-tabular text-xs text-[#202122]">
                        {article.coordinates}
                      </td>
                    </tr>
                  )}
                  {Object.entries(article.infobox).map(([k, v]) => (
                    <tr key={k} className="border-b border-[#eaecf0] last:border-none">
                      <th className="text-right py-2 text-[#54595d] font-semibold w-2/5 align-top">
                        {k}
                      </th>
                      <td className="py-2 text-[#202122]">{v}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </aside>
          </div>
        )}

        {/* وضع التحرير والإنشاء */}
        {tab === 'edit' && (
          <form onSubmit={handleSave} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#202122] mb-1">
                  عنوان المقالة
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm focus:outline-none focus:border-[#3366cc]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#202122] mb-1">
                  الباب الرئيسي
                </label>
                <select
                  value={portalId}
                  onChange={(e) => {
                    const nextPortal = e.target.value as PortalId;
                    setPortalId(nextPortal);
                    const firstCat =
                      getPortalById(nextPortal).categories[0]?.id || 'general-history';
                    setCategoryId(firstCat);
                  }}
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm focus:outline-none focus:border-[#3366cc]"
                >
                  {PORTALS_CONFIG.filter((p) => !p.isSpecialView).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#202122] mb-1">
                  التصنيف الفرعي داخل الباب
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm focus:outline-none focus:border-[#3366cc]"
                >
                  {getPortalById(portalId).categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {portalId === 'cities' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-[#202122] mb-1">
                    الحقبة التاريخية
                  </label>
                  <select
                    value={historicalEra}
                    onChange={(e) => setHistoricalEra(e.target.value)}
                    className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm focus:outline-none focus:border-[#3366cc]"
                  >
                    <option value="">اختر الحقبة التاريخية (اختياري)</option>
                    {PLACE_HISTORICAL_ERAS.map((era) => (
                      <option key={era} value={era}>
                        {era}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#202122] mb-1">
                    الإحداثيات الجغرافية (اختياري)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={coordinates}
                    onChange={(e) => setCoordinates(e.target.value)}
                    placeholder="33.7483° N, 45.5553° E"
                    className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm font-mono-tabular focus:outline-none focus:border-[#3366cc]"
                  />
                </div>
              </div>
            )}

            {/* محرر حقول صندوق المعلومات Infobox */}
            <div className="p-4 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs">
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-bold text-[#202122]">
                  بيانات صندوق المعلومات (Infobox)
                </span>
                <button
                  type="button"
                  onClick={() => setInfoboxRows([...infoboxRows, { key: '', value: '' }])}
                  className="text-xs font-semibold text-[#3366cc] hover:underline cursor-pointer"
                >
                  + إضافة حقل جديد
                </button>
              </div>
              <div className="space-y-2">
                {infoboxRows.map((row, idx) => (
                  <div key={idx} className="flex gap-2">
                    <input
                      type="text"
                      placeholder="اسم الحقل (مثل: الموقع)"
                      value={row.key}
                      onChange={(e) => {
                        const copy = [...infoboxRows];
                        copy[idx].key = e.target.value;
                        setInfoboxRows(copy);
                      }}
                      className="w-1/3 px-2.5 py-1.5 text-xs border border-[#a2a9b1] rounded-xs bg-white text-[#202122]"
                    />
                    <input
                      type="text"
                      placeholder="القيمة (مثل: بغداد)"
                      value={row.value}
                      onChange={(e) => {
                        const copy = [...infoboxRows];
                        copy[idx].value = e.target.value;
                        setInfoboxRows(copy);
                      }}
                      className="flex-1 px-2.5 py-1.5 text-xs border border-[#a2a9b1] rounded-xs bg-white text-[#202122]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setInfoboxRows(infoboxRows.filter((_, i) => i !== idx))
                      }
                      className="px-2 text-[#b32424] hover:underline text-xs cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs font-bold text-[#202122]">
                  نص المقالة (يدعم ## للعناوين و [[اسم المقالة]] للروابط الداخلية)
                </label>
              </div>
              <textarea
                rows={11}
                required
                value={contentMd}
                onChange={(e) => setContentMd(e.target.value)}
                className="w-full p-3 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm leading-7 focus:outline-none focus:border-[#3366cc]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#202122] mb-1">
                  الوسوم (مفصولة بفاصلة)
                </label>
                <input
                  type="text"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder="تاريخ، تراث، بغداد"
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm focus:outline-none focus:border-[#3366cc]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#202122] mb-1">
                  ملخص التعديل
                </label>
                <input
                  type="text"
                  required
                  value={editSummary}
                  onChange={(e) => setEditSummary(e.target.value)}
                  placeholder="اذكر بإيجاز ما قمت بإضافته أو تعديله..."
                  className="w-full px-3 py-2 border border-[#a2a9b1] rounded-xs bg-white text-[#202122] text-sm focus:outline-none focus:border-[#3366cc]"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                type="submit"
                className="bg-[#3366cc] hover:bg-[#2a4b8d] text-white px-5 py-2 rounded-xs text-sm font-bold cursor-pointer"
              >
                حفظ ونشر التعديل
              </button>
              {article && (
                <button
                  type="button"
                  onClick={() => setTab('read')}
                  className="px-4 py-2 border border-[#a2a9b1] text-[#202122] hover:bg-[#f8f9fa] rounded-xs text-sm cursor-pointer"
                >
                  إلغاء
                </button>
              )}
            </div>
          </form>
        )}

        {/* وضع سجل التعديلات */}
        {tab === 'history' && article && (
          <div className="space-y-3">
            <h2 className="wiki-title text-lg font-bold text-[#202122] mb-3">
              سجل المراجعات التاريخي لمقالة «{article.title}»
            </h2>
            {article.revisions.map((rev, index) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xs border border-[#c8ccd1] bg-[#f8f9fa] text-sm"
              >
                <div>
                  <span className="font-bold font-mono-tabular text-[#202122]">
                    {rev.timestamp}
                  </span>
                  <span className="mx-2 text-[#a2a9b1]">·</span>
                  <span className="text-[#3366cc] font-medium">{rev.author}</span>
                  <span className="mx-2 text-[#a2a9b1]">·</span>
                  <span
                    className={`font-mono-tabular ${
                      rev.byteDiff >= 0 ? 'text-[#14866d]' : 'text-[#b32424]'
                    }`}
                  >
                    ({rev.byteDiff >= 0 ? `+${rev.byteDiff}` : rev.byteDiff} بايت)
                  </span>
                  <p className="text-[#54595d] text-xs mt-1">ملخص: {rev.summary}</p>
                </div>
                {index > 0 && rev.content_md && (
                  <button
                    type="button"
                    onClick={() => handleRevert(rev.id)}
                    className="px-3 py-1 text-xs border border-[#ac6600] text-[#8a5300] rounded-xs hover:bg-[#fef9e7] cursor-pointer"
                  >
                    استرجاع هذه النسخة
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* وضع صفحة النقاش */}
        {tab === 'talk' && article && (
          <div className="space-y-6">
            <h2 className="wiki-title text-lg font-bold text-[#202122]">
              نقاش المحررين حول «{article.title}»
            </h2>
            <div className="space-y-3">
              {article.comments.length === 0 ? (
                <p className="text-sm text-[#54595d]">
                  لا توجد ملاحظات نقاشية على هذه المقالة بعد.
                </p>
              ) : (
                article.comments.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xs border border-[#c8ccd1] bg-[#f8f9fa]"
                  >
                    <div className="flex justify-between text-xs text-[#54595d] mb-1">
                      <span className="font-bold text-[#202122]">{c.author}</span>
                      <span className="font-mono-tabular">{c.timestamp}</span>
                    </div>
                    <p className="text-sm text-[#202122] leading-6">{c.body}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddComment}
              className="space-y-3 border-t border-[#eaecf0] pt-4"
            >
              <input
                type="text"
                value={commentAuthor}
                onChange={(e) => setCommentAuthor(e.target.value)}
                placeholder="اسمك أو صفتك (اختياري)"
                className="w-full md:w-72 px-3 py-2 text-sm border border-[#a2a9b1] rounded-xs bg-white text-[#202122]"
              />
              <textarea
                rows={3}
                required
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                placeholder="اكتب ملاحظتك حول المصادر أو اقتراح تطوير المقالة..."
                className="w-full p-3 text-sm border border-[#a2a9b1] rounded-xs bg-white text-[#202122]"
              />
              <button
                type="submit"
                className="bg-[#3366cc] hover:bg-[#2a4b8d] text-white px-4 py-2 rounded-xs text-sm font-medium cursor-pointer"
              >
                إضافة تعليق للنقاش
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};
