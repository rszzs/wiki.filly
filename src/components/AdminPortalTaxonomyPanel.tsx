import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FolderTree,
  GripVertical,
  Layers,
  Link2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Unlink,
  X
} from 'lucide-react';
import {
  Article,
  PORTAL_SUBCATEGORY_SUGGESTIONS,
  PortalTaxonomyRecord,
  TaxonomyCategoryKind,
  WIKI_PORTALS,
  WikiPortal,
  getEffectiveSubcategories
} from '../types/encyclopedia';

interface AdminPortalTaxonomyPanelProps {
  articles: Article[];
  portalTaxonomy: Partial<Record<WikiPortal, PortalTaxonomyRecord>>;
  onLinkCategoryToPortal: (payload: {
    portal: WikiPortal;
    categoryName: string;
    categoryKind: TaxonomyCategoryKind;
    alsoSyncArticles: boolean;
  }) => Promise<void> | void;
  onUnlinkCategoryFromPortal: (payload: {
    portal: WikiPortal;
    categoryName: string;
    categoryKind: TaxonomyCategoryKind;
  }) => Promise<void> | void;
  onFilterPagesByPortal?: (portal: WikiPortal) => void;
}

interface DragPayload {
  source: 'category' | 'portal';
  categoryName?: string;
  categoryKind?: TaxonomyCategoryKind;
  portal?: WikiPortal;
}

interface CategoryItemRow {
  name: string;
  kind: TaxonomyCategoryKind;
  articleCount: number;
  linkedPortals: WikiPortal[];
  articlePortals: WikiPortal[];
}

export function AdminPortalTaxonomyPanel({
  articles,
  portalTaxonomy,
  onLinkCategoryToPortal,
  onUnlinkCategoryFromPortal,
  onFilterPagesByPortal
}: AdminPortalTaxonomyPanelProps) {
  const [selectedPortalFilter, setSelectedPortalFilter] = useState<WikiPortal | 'الكل'>('الكل');
  const [kindFilter, setKindFilter] = useState<'all' | 'main' | 'sub' | 'unlinked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [alsoSyncArticles, setAlsoSyncArticles] = useState(false);

  // Quick-add custom category/subcategory (available immediately to drag onto any portal)
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryKind, setNewCategoryKind] = useState<TaxonomyCategoryKind>('main');
  const [customDraftCategories, setCustomDraftCategories] = useState<
    Array<{ name: string; kind: TaxonomyCategoryKind }>
  >([]);

  // Drag-and-drop & busy visual states
  const [activeDrag, setActiveDrag] = useState<DragPayload | null>(null);
  const [dragOverPortal, setDragOverPortal] = useState<WikiPortal | null>(null);
  const [dragOverCategoryKey, setDragOverCategoryKey] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [quickLinkOpenKey, setQuickLinkOpenKey] = useState<string | null>(null);
  const [recentActionMessage, setRecentActionMessage] = useState<string | null>(null);

  // بناء خريطة الروابط الفعّالة لكل بوابة (المخزنة في Firestore + المستنتجة من المقالات + الاقتراحات الافتراضية)
  const portalEffectiveMap = useMemo(() => {
    const map = {} as Record<
      WikiPortal,
      {
        mainCategories: Array<{
          name: string;
          articleCount: number;
          isExplicit: boolean;
        }>;
        subcategories: Array<{
          name: string;
          articleCount: number;
          isExplicit: boolean;
        }>;
        articleCount: number;
      }
    >;

    for (const portalMeta of WIKI_PORTALS) {
      const pId = portalMeta.id;
      const portalArticles = articles.filter((a) => a.portal === pId);
      const savedRecord = portalTaxonomy[pId];

      const mainCounts = new Map<string, number>();
      const subCounts = new Map<string, number>();
      for (const art of portalArticles) {
        for (const cat of art.categories) {
          const clean = cat.trim();
          if (clean) mainCounts.set(clean, (mainCounts.get(clean) ?? 0) + 1);
        }
        for (const sub of getEffectiveSubcategories(art)) {
          const clean = sub.trim();
          if (clean) subCounts.set(clean, (subCounts.get(clean) ?? 0) + 1);
        }
      }

      const explicitMains = new Set(savedRecord?.mainCategories ?? []);
      const explicitSubs = new Set(
        savedRecord ? savedRecord.subcategories : PORTAL_SUBCATEGORY_SUGGESTIONS[pId] ?? []
      );

      const allMainNames = Array.from(new Set([...explicitMains, ...mainCounts.keys()])).sort(
        (a, b) => (mainCounts.get(b) ?? 0) - (mainCounts.get(a) ?? 0) || a.localeCompare(b, 'ar')
      );
      const allSubNames = Array.from(new Set([...explicitSubs, ...subCounts.keys()])).sort(
        (a, b) => (subCounts.get(b) ?? 0) - (subCounts.get(a) ?? 0) || a.localeCompare(b, 'ar')
      );

      map[pId] = {
        mainCategories: allMainNames.map((name) => ({
          name,
          articleCount: mainCounts.get(name) ?? 0,
          isExplicit: explicitMains.has(name)
        })),
        subcategories: allSubNames.map((name) => ({
          name,
          articleCount: subCounts.get(name) ?? 0,
          isExplicit: explicitSubs.has(name)
        })),
        articleCount: portalArticles.length
      };
    }

    return map;
  }, [articles, portalTaxonomy]);

  // بناء جدول جميع التصنيفات الرئيسية والفرعية مع البوابات المرتبطة بها
  const allCategoryRows = useMemo<CategoryItemRow[]>(() => {
    const mainArticlesCount = new Map<string, number>();
    const mainArticlePortals = new Map<string, Set<WikiPortal>>();
    const subArticlesCount = new Map<string, number>();
    const subArticlePortals = new Map<string, Set<WikiPortal>>();

    for (const art of articles) {
      for (const cat of art.categories) {
        const clean = cat.trim();
        if (!clean) continue;
        mainArticlesCount.set(clean, (mainArticlesCount.get(clean) ?? 0) + 1);
        if (!mainArticlePortals.has(clean)) mainArticlePortals.set(clean, new Set());
        mainArticlePortals.get(clean)?.add(art.portal);
      }
      for (const sub of getEffectiveSubcategories(art)) {
        const clean = sub.trim();
        if (!clean) continue;
        subArticlesCount.set(clean, (subArticlesCount.get(clean) ?? 0) + 1);
        if (!subArticlePortals.has(clean)) subArticlePortals.set(clean, new Set());
        subArticlePortals.get(clean)?.add(art.portal);
      }
    }

    const mainLinkedPortals = new Map<string, Set<WikiPortal>>();
    const subLinkedPortals = new Map<string, Set<WikiPortal>>();

    for (const portalMeta of WIKI_PORTALS) {
      const pId = portalMeta.id;
      const eff = portalEffectiveMap[pId];
      for (const m of eff.mainCategories) {
        if (!mainLinkedPortals.has(m.name)) mainLinkedPortals.set(m.name, new Set());
        mainLinkedPortals.get(m.name)?.add(pId);
      }
      for (const s of eff.subcategories) {
        if (!subLinkedPortals.has(s.name)) subLinkedPortals.set(s.name, new Set());
        subLinkedPortals.get(s.name)?.add(pId);
      }
    }

    // إدراج المسودات المضافة حديثاً قبل ربطها ببوابة
    for (const draft of customDraftCategories) {
      if (draft.kind === 'main' && !mainLinkedPortals.has(draft.name)) {
        mainLinkedPortals.set(draft.name, new Set());
      }
      if (draft.kind === 'sub' && !subLinkedPortals.has(draft.name)) {
        subLinkedPortals.set(draft.name, new Set());
      }
    }

    const rows: CategoryItemRow[] = [];

    for (const [name, portalsSet] of mainLinkedPortals.entries()) {
      rows.push({
        name,
        kind: 'main',
        articleCount: mainArticlesCount.get(name) ?? 0,
        linkedPortals: Array.from(portalsSet),
        articlePortals: Array.from(mainArticlePortals.get(name) ?? [])
      });
    }

    for (const [name, portalsSet] of subLinkedPortals.entries()) {
      rows.push({
        name,
        kind: 'sub',
        articleCount: subArticlesCount.get(name) ?? 0,
        linkedPortals: Array.from(portalsSet),
        articlePortals: Array.from(subArticlePortals.get(name) ?? [])
      });
    }

    return rows.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'main' ? -1 : 1;
      if (b.articleCount !== a.articleCount) return b.articleCount - a.articleCount;
      return a.name.localeCompare(b.name, 'ar');
    });
  }, [articles, portalEffectiveMap, customDraftCategories]);

  const filteredCategoryRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allCategoryRows.filter((row) => {
      if (selectedPortalFilter !== 'الكل' && !row.linkedPortals.includes(selectedPortalFilter)) {
        return false;
      }
      if (kindFilter === 'main' && row.kind !== 'main') return false;
      if (kindFilter === 'sub' && row.kind !== 'sub') return false;
      if (kindFilter === 'unlinked' && row.linkedPortals.length > 0) return false;
      if (q && !row.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allCategoryRows, selectedPortalFilter, kindFilter, searchQuery]);

  const totalMainCount = useMemo(
    () => allCategoryRows.filter((r) => r.kind === 'main').length,
    [allCategoryRows]
  );
  const totalSubCount = useMemo(
    () => allCategoryRows.filter((r) => r.kind === 'sub').length,
    [allCategoryRows]
  );

  const triggerLink = async (
    portal: WikiPortal,
    categoryName: string,
    categoryKind: TaxonomyCategoryKind
  ) => {
    const key = `${portal}::${categoryKind}::${categoryName}`;
    setBusyKey(key);
    setQuickLinkOpenKey(null);
    try {
      await onLinkCategoryToPortal({
        portal,
        categoryName,
        categoryKind,
        alsoSyncArticles
      });
      setCustomDraftCategories((prev) =>
        prev.filter((item) => !(item.name === categoryName && item.kind === categoryKind))
      );
      const portalShort = WIKI_PORTALS.find((p) => p.id === portal)?.shortLabel ?? portal;
      setRecentActionMessage(
        `تم ربط ${categoryKind === 'main' ? 'التصنيف الرئيسي' : 'التصنيف الفرعي'} «${categoryName}» ببوابة «${portalShort}».`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const triggerUnlink = async (
    portal: WikiPortal,
    categoryName: string,
    categoryKind: TaxonomyCategoryKind
  ) => {
    const key = `unlink::${portal}::${categoryKind}::${categoryName}`;
    setBusyKey(key);
    try {
      await onUnlinkCategoryFromPortal({
        portal,
        categoryName,
        categoryKind
      });
      const portalShort = WIKI_PORTALS.find((p) => p.id === portal)?.shortLabel ?? portal;
      setRecentActionMessage(
        `تم فك ربط «${categoryName}» عن بوابة «${portalShort}».`
      );
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddDraftCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCategoryName.trim();
    if (cleaned.length < 2) return;

    const alreadyExists = allCategoryRows.some(
      (r) => r.name === cleaned && r.kind === newCategoryKind
    );
    if (!alreadyExists) {
      setCustomDraftCategories((prev) => [{ name: cleaned, kind: newCategoryKind }, ...prev]);
    }
    setNewCategoryName('');
    setKindFilter(newCategoryKind);
    setSelectedPortalFilter('الكل');
    setRecentActionMessage(
      `أُضيف ${newCategoryKind === 'main' ? 'التصنيف الرئيسي' : 'التصنيف الفرعي'} «${cleaned}» — اسحبه الآن وأفلته فوق البوابة المطلوبة لربطه.`
    );
  };

  // HTML5 Drag & Drop Handlers
  const handleStartCategoryDrag = (
    e: React.DragEvent,
    categoryName: string,
    categoryKind: TaxonomyCategoryKind
  ) => {
    const payload: DragPayload = {
      source: 'category',
      categoryName,
      categoryKind
    };
    setActiveDrag(payload);
    e.dataTransfer.effectAllowed = 'link';
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.setData('text/plain', categoryName);
  };

  const handleStartPortalDrag = (e: React.DragEvent, portal: WikiPortal) => {
    const payload: DragPayload = {
      source: 'portal',
      portal
    };
    setActiveDrag(payload);
    e.dataTransfer.effectAllowed = 'link';
    e.dataTransfer.setData('application/json', JSON.stringify(payload));
    e.dataTransfer.setData('text/plain', portal);
  };

  const handleDragEnd = () => {
    setActiveDrag(null);
    setDragOverPortal(null);
    setDragOverCategoryKey(null);
  };

  const parseDropPayload = (e: React.DragEvent): DragPayload | null => {
    if (activeDrag) return activeDrag;
    try {
      const raw = e.dataTransfer.getData('application/json');
      if (!raw) return null;
      return JSON.parse(raw) as DragPayload;
    } catch {
      return null;
    }
  };

  const handleDropOnPortal = (e: React.DragEvent, targetPortal: WikiPortal) => {
    e.preventDefault();
    setDragOverPortal(null);
    const payload = parseDropPayload(e);
    setActiveDrag(null);
    if (payload?.source === 'category' && payload.categoryName && payload.categoryKind) {
      void triggerLink(targetPortal, payload.categoryName, payload.categoryKind);
    }
  };

  const handleDropOnCategory = (
    e: React.DragEvent,
    categoryName: string,
    categoryKind: TaxonomyCategoryKind
  ) => {
    e.preventDefault();
    setDragOverCategoryKey(null);
    const payload = parseDropPayload(e);
    setActiveDrag(null);
    if (payload?.source === 'portal' && payload.portal) {
      void triggerLink(payload.portal, categoryName, categoryKind);
    }
  };

  return (
    <section
      aria-label="إدارة وربط البوابات والتصنيفات الرئيسية والفرعية"
      className="space-y-4"
    >
      {/* الترويسة وشريط المساعدة والتزامن */}
      <div className="bg-white border border-[#a2a9b1] rounded p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <FolderTree className="w-5 h-5 text-[#3366cc]" aria-hidden="true" />
            <h2 className="wiki-title text-xl sm:text-2xl font-bold text-[#202122]">
              البوابات والتصنيفات الرئيسية والفرعية (سحب وإفلات)
            </h2>
          </div>
          <p className="text-xs text-[#54595d] leading-relaxed">
            اسحب أي <strong>تصنيف رئيسي أو فرعي</strong> من الجدول الأيسر وأفلته فوق أي{' '}
            <strong>بوابة</strong> في الجدول الأيمن لربطهما فوراً في قاعدة البيانات (أو اسحب البوابة فوق التصنيف).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
          <label className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#f8f9fa] border border-[#c8ccd1] rounded cursor-pointer select-none">
            <input
              type="checkbox"
              checked={alsoSyncArticles}
              onChange={(e) => setAlsoSyncArticles(e.target.checked)}
              className="accent-[#3366cc] cursor-pointer"
            />
            <span className="font-medium text-[#202122]">
              نقل مقالات التصنيف للبوابة عند الإفلات
            </span>
          </label>
        </div>
      </div>

      {/* تنبيه فوري لآخر عملية ربط أو فك ربط */}
      {recentActionMessage && (
        <div
          role="status"
          className="bg-[#eefaf5] border border-[#9fd5c8] rounded-xs px-3.5 py-2.5 text-xs text-[#0b3e33] flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#14866d] shrink-0" aria-hidden="true" />
            <span className="font-medium">{recentActionMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setRecentActionMessage(null)}
            aria-label="إغلاق الرسالة"
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* الجدولان المتجاوران: جدول البوابات (يمين) + جدول التصنيفات الرئيسية والفرعية (يسار) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* الجدول الأول: البوابات وما يندرج تحتها من تصنيفات رئيسية وفرعية */}
        <div className="xl:col-span-7 bg-white border border-[#a2a9b1] rounded overflow-hidden">
          <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Compass className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
              <span className="font-bold text-sm text-[#202122]">
                جدول البوابات والتصنيفات المندرجة تحتها
              </span>
              <span className="font-mono-tabular text-[11px] text-[#54595d]">
                ({WIKI_PORTALS.length} بوابات)
              </span>
            </div>
            {selectedPortalFilter !== 'الكل' && (
              <button
                type="button"
                onClick={() => setSelectedPortalFilter('الكل')}
                className="text-[11px] font-semibold text-[#3366cc] hover:underline cursor-pointer"
              >
                إلغاء تحديد البوابة
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-[#f8f9fa] border-b border-[#eaecf0] text-[11px] text-[#54595d]">
                  <th className="py-2.5 px-3 font-semibold w-[28%]">البوابة</th>
                  <th className="py-2.5 px-3 font-semibold w-[36%]">التصنيفات الرئيسية</th>
                  <th className="py-2.5 px-3 font-semibold w-[36%]">التصنيفات الفرعية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaecf0]">
                {WIKI_PORTALS.map((portalMeta) => {
                  const pId = portalMeta.id;
                  const data = portalEffectiveMap[pId];
                  const isDropTarget =
                    dragOverPortal === pId && activeDrag?.source === 'category';
                  const isSelected = selectedPortalFilter === pId;

                  return (
                    <tr
                      key={pId}
                      draggable
                      onDragStart={(e) => handleStartPortalDrag(e, pId)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => {
                        if (activeDrag?.source === 'category' || !activeDrag) {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'link';
                          if (dragOverPortal !== pId) setDragOverPortal(pId);
                        }
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                          setDragOverPortal((prev) => (prev === pId ? null : prev));
                        }
                      }}
                      onDrop={(e) => handleDropOnPortal(e, pId)}
                      className={`align-top transition-colors ${
                        isDropTarget
                          ? 'bg-[#eaf3ff] ring-2 ring-inset ring-[#3366cc]'
                          : isSelected
                            ? 'bg-[#f4f8ff]'
                            : 'hover:bg-[#f8f9fa]'
                      }`}
                    >
                      {/* عمود البوابة */}
                      <td className="py-3 px-3">
                        <div className="flex items-start gap-2">
                          <span
                            title="اسحب هذه البوابة وأفلتها فوق تصنيف في الجدول المجاور"
                            className="mt-0.5 text-[#a2a9b1] hover:text-[#3366cc] cursor-grab active:cursor-grabbing shrink-0"
                          >
                            <GripVertical className="w-4 h-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 space-y-1">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedPortalFilter((prev) => (prev === pId ? 'الكل' : pId))
                              }
                              className={`text-right font-bold text-xs hover:underline cursor-pointer block ${
                                isSelected ? 'text-[#3366cc]' : 'text-[#202122]'
                              }`}
                            >
                              {portalMeta.shortLabel}
                            </button>
                            <div className="text-[10.5px] text-[#54595d] leading-snug">
                              {portalMeta.description}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[10.5px] text-[#54595d] font-mono-tabular">
                              <span>{data.articleCount} مقالة</span>
                              {onFilterPagesByPortal && (
                                <button
                                  type="button"
                                  onClick={() => onFilterPagesByPortal(pId)}
                                  className="text-[#3366cc] hover:underline font-sans cursor-pointer"
                                >
                                  عرض الصفحات ←
                                </button>
                              )}
                            </div>
                            {isDropTarget && (
                              <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#3366cc] text-white text-[10.5px] font-bold">
                                <Link2 className="w-3 h-3" aria-hidden="true" />
                                <span>أفلت هنا للربط</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* عمود التصنيفات الرئيسية المندرجة تحت البوابة */}
                      <td className="py-3 px-3">
                        {data.mainCategories.length === 0 ? (
                          <div className="text-[11px] text-[#72777d] border border-dashed border-[#c8ccd1] rounded px-2.5 py-2 text-center">
                            اسحب تصنيفاً رئيسياً وأفلته هنا
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {data.mainCategories.map((cat) => {
                              const unlinkBusy =
                                busyKey === `unlink::${pId}::main::${cat.name}`;
                              return (
                                <span
                                  key={cat.name}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#eaf3ff] border border-[#b7cff5] text-[#2a4b8d] text-[11px] font-medium"
                                >
                                  <span>{cat.name}</span>
                                  {cat.articleCount > 0 && (
                                    <span className="font-mono-tabular text-[10px] opacity-75">
                                      ({cat.articleCount})
                                    </span>
                                  )}
                                  {cat.isExplicit && (
                                    <button
                                      type="button"
                                      disabled={unlinkBusy}
                                      onClick={() => triggerUnlink(pId, cat.name, 'main')}
                                      title={`فك ربط «${cat.name}» عن بوابة ${portalMeta.shortLabel}`}
                                      className="hover:text-[#d33] p-0.5 cursor-pointer disabled:opacity-50"
                                    >
                                      {unlinkBusy ? (
                                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                      ) : (
                                        <X className="w-2.5 h-2.5" aria-hidden="true" />
                                      )}
                                    </button>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      {/* عمود التصنيفات الفرعية المندرجة تحت البوابة */}
                      <td className="py-3 px-3">
                        {data.subcategories.length === 0 ? (
                          <div className="text-[11px] text-[#72777d] border border-dashed border-[#c8ccd1] rounded px-2.5 py-2 text-center">
                            اسحب تصنيفاً فرعياً وأفلته هنا
                          </div>
                        ) : (
                          <div className="flex flex-wrap gap-1.5">
                            {data.subcategories.map((sub) => {
                              const unlinkBusy =
                                busyKey === `unlink::${pId}::sub::${sub.name}`;
                              return (
                                <span
                                  key={sub.name}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#eefaf5] border border-[#9fd5c8] text-[#0e6b57] text-[11px] font-medium"
                                >
                                  <span>{sub.name}</span>
                                  {sub.articleCount > 0 && (
                                    <span className="font-mono-tabular text-[10px] opacity-75">
                                      ({sub.articleCount})
                                    </span>
                                  )}
                                  {sub.isExplicit && (
                                    <button
                                      type="button"
                                      disabled={unlinkBusy}
                                      onClick={() => triggerUnlink(pId, sub.name, 'sub')}
                                      title={`فك ربط «${sub.name}» عن بوابة ${portalMeta.shortLabel}`}
                                      className="hover:text-[#d33] p-0.5 cursor-pointer disabled:opacity-50"
                                    >
                                      {unlinkBusy ? (
                                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                      ) : (
                                        <X className="w-2.5 h-2.5" aria-hidden="true" />
                                      )}
                                    </button>
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* الجدول الثاني: جدول التصنيفات الرئيسية والفرعية القابلة للسحب والإفلات */}
        <div className="xl:col-span-5 bg-white border border-[#a2a9b1] rounded overflow-hidden flex flex-col">
          <div className="bg-[#f8f9fa] border-b border-[#eaecf0] px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
                <span className="font-bold text-sm text-[#202122]">
                  جدول التصنيفات الرئيسية والفرعية
                </span>
                <span className="font-mono-tabular text-[11px] text-[#54595d]">
                  ({filteredCategoryRows.length})
                </span>
              </div>
              <span className="text-[10.5px] text-[#54595d] inline-flex items-center gap-1">
                <GripVertical className="w-3 h-3 text-[#3366cc]" aria-hidden="true" />
                <span>اسحب للربط</span>
              </span>
            </div>

            {/* البحث + أزرار تصفية نوع التصنيف */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search
                  className="w-3.5 h-3.5 text-[#54595d] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث في التصنيفات..."
                  className="w-full pr-8 pl-2.5 py-1.5 text-xs bg-white border border-[#c8ccd1] rounded focus:outline-none focus:border-[#3366cc]"
                />
              </div>

              <div className="inline-flex items-center bg-white border border-[#c8ccd1] rounded overflow-hidden text-[11px] shrink-0">
                {(
                  [
                    { id: 'all', label: 'الكل' },
                    { id: 'main', label: `رئيسي (${totalMainCount})` },
                    { id: 'sub', label: `فرعي (${totalSubCount})` }
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setKindFilter(tab.id)}
                    className={`px-2.5 py-1.5 transition cursor-pointer ${
                      kindFilter === tab.id
                        ? 'bg-[#3366cc] text-white font-bold'
                        : 'text-[#54595d] hover:bg-[#f8f9fa]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* إضافة تصنيف جديد للسحب والربط */}
            <form onSubmit={handleAddDraftCategory} className="flex items-center gap-1.5 pt-0.5">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="أضف تصنيفاً رئيسياً أو فرعياً جديداً للربط..."
                maxLength={100}
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-[#c8ccd1] rounded focus:outline-none focus:border-[#3366cc]"
              />
              <select
                value={newCategoryKind}
                onChange={(e) => setNewCategoryKind(e.target.value as TaxonomyCategoryKind)}
                aria-label="نوع التصنيف الجديد"
                className="px-2 py-1.5 text-[11px] bg-white border border-[#c8ccd1] rounded"
              >
                <option value="main">رئيسي</option>
                <option value="sub">فرعي</option>
              </select>
              <button
                type="submit"
                disabled={newCategoryName.trim().length < 2}
                className="px-2.5 py-1.5 bg-[#14866d] hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold rounded inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>إضافة</span>
              </button>
            </form>
          </div>

          <div className="max-h-[540px] overflow-y-auto">
            <table className="w-full text-right text-xs border-collapse">
              <thead className="sticky top-0 z-10 bg-[#f8f9fa] border-b border-[#eaecf0] text-[11px] text-[#54595d]">
                <tr>
                  <th className="py-2 px-3 font-semibold">التصنيف (اسحب للربط)</th>
                  <th className="py-2 px-2.5 font-semibold w-16">النوع</th>
                  <th className="py-2 px-3 font-semibold">البوابات المرتبطة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eaecf0]">
                {filteredCategoryRows.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 px-4 text-center text-[#54595d] text-xs">
                      لا توجد تصنيفات مطابقة لخيارات البحث الحالية.
                    </td>
                  </tr>
                ) : (
                  filteredCategoryRows.map((row) => {
                    const rowKey = `${row.kind}::${row.name}`;
                    const isDropTarget =
                      dragOverCategoryKey === rowKey && activeDrag?.source === 'portal';
                    const isQuickOpen = quickLinkOpenKey === rowKey;
                    const availablePortalsToLink = WIKI_PORTALS.filter(
                      (p) => !row.linkedPortals.includes(p.id)
                    );

                    return (
                      <tr
                        key={rowKey}
                        draggable
                        onDragStart={(e) => handleStartCategoryDrag(e, row.name, row.kind)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => {
                          if (activeDrag?.source === 'portal') {
                            e.preventDefault();
                            e.dataTransfer.dropEffect = 'link';
                            if (dragOverCategoryKey !== rowKey) {
                              setDragOverCategoryKey(rowKey);
                            }
                          }
                        }}
                        onDragLeave={(e) => {
                          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                            setDragOverCategoryKey((prev) => (prev === rowKey ? null : prev));
                          }
                        }}
                        onDrop={(e) => handleDropOnCategory(e, row.name, row.kind)}
                        className={`align-top transition-colors ${
                          isDropTarget
                            ? 'bg-[#eefaf5] ring-2 ring-inset ring-[#14866d]'
                            : 'hover:bg-[#f8f9fa]'
                        }`}
                      >
                        <td className="py-2.5 px-3">
                          <div className="flex items-start gap-1.5">
                            <span
                              title="اسحب وأفلت فوق أي بوابة في الجدول الأيمن"
                              className="mt-0.5 text-[#a2a9b1] hover:text-[#3366cc] cursor-grab active:cursor-grabbing shrink-0"
                            >
                              <GripVertical className="w-3.5 h-3.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <div className="font-semibold text-[#202122] leading-snug">
                                {row.name}
                              </div>
                              <div className="text-[10.5px] text-[#54595d] font-mono-tabular">
                                {row.articleCount > 0
                                  ? `${row.articleCount} مقالة`
                                  : 'جديد (جاهز للربط)'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-2.5 px-2.5 whitespace-nowrap">
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                              row.kind === 'main'
                                ? 'bg-[#eaf3ff] border-[#b7cff5] text-[#2a4b8d]'
                                : 'bg-[#eefaf5] border-[#9fd5c8] text-[#0e6b57]'
                            }`}
                          >
                            {row.kind === 'main' ? 'رئيسي' : 'فرعي'}
                          </span>
                        </td>

                        <td className="py-2.5 px-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-1">
                              {row.linkedPortals.length === 0 ? (
                                <span className="text-[10.5px] text-[#ac6600] inline-flex items-center gap-1">
                                  <Unlink className="w-3 h-3" aria-hidden="true" />
                                  <span>غير مرتبط ببوابة</span>
                                </span>
                              ) : (
                                row.linkedPortals.map((pId) => {
                                  const pShort =
                                    WIKI_PORTALS.find((p) => p.id === pId)?.shortLabel ?? pId;
                                  return (
                                    <span
                                      key={pId}
                                      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#f8f9fa] border border-[#c8ccd1] text-[10.5px] text-[#202122]"
                                    >
                                      <span>{pShort}</span>
                                    </span>
                                  );
                                })
                              )}

                              {availablePortalsToLink.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setQuickLinkOpenKey((prev) => (prev === rowKey ? null : rowKey))
                                  }
                                  className="px-1.5 py-0.5 rounded border border-dashed border-[#3366cc]/60 text-[#3366cc] hover:bg-[#eaf3ff] text-[10px] font-bold inline-flex items-center gap-0.5 cursor-pointer"
                                  title="ربط سريع ببوابة"
                                >
                                  <Plus className="w-2.5 h-2.5" aria-hidden="true" />
                                  <span>ربط</span>
                                </button>
                              )}
                            </div>

                            {isQuickOpen && availablePortalsToLink.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-1 border-t border-[#eaecf0]">
                                {availablePortalsToLink.map((portalMeta) => {
                                  const isBusy =
                                    busyKey === `${portalMeta.id}::${row.kind}::${row.name}`;
                                  return (
                                    <button
                                      key={portalMeta.id}
                                      type="button"
                                      disabled={isBusy}
                                      onClick={() =>
                                        triggerLink(portalMeta.id, row.name, row.kind)
                                      }
                                      className="px-2 py-0.5 rounded bg-[#eaf3ff] hover:bg-[#3366cc] text-[#2a4b8d] hover:text-white text-[10px] font-semibold transition inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    >
                                      {isBusy ? (
                                        <Loader2 className="w-2.5 h-2.5 animate-spin" />
                                      ) : (
                                        <Sparkles className="w-2.5 h-2.5" aria-hidden="true" />
                                      )}
                                      <span>{portalMeta.shortLabel}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
