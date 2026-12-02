import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import {
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  FilePlus2,
  PieChart as PieChartIcon,
  RotateCcw
} from 'lucide-react';
import { Article, WikiPortal } from '../types/encyclopedia';
import { useLanguage } from '../i18n/LanguageContext';
import { translatePortalLabel } from '../i18n/translations';

export type ContributionStatusFilter = 'all' | 'approved' | 'pending' | 'rejected';

export interface UnifiedUserContribution {
  id: string;
  articleId: string;
  articleName: string;
  portal: WikiPortal;
  type: 'edit' | 'new_article';
  status: 'pending' | 'approved' | 'rejected';
  summary: string;
  submittedAt: string;
  rejectionReason?: string;
  source: 'submission' | 'article_history';
}

interface MyContributionsChartsPanelProps {
  contributions: UnifiedUserContribution[];
  articles: Article[];
  activeStatusFilter: ContributionStatusFilter;
  onSelectStatusFilter: (status: ContributionStatusFilter) => void;
  onSelectArticle: (articleId: string) => void;
  onProposeNewArticle: () => void;
}

interface StatusSliceDatum {
  key: 'approved' | 'pending' | 'rejected';
  name: string;
  value: number;
  percent: number;
  color: string;
}

interface PortalBarDatum {
  portalId: WikiPortal;
  label: string;
  fullLabel: string;
  articlesCount: number;
  approvedEdits: number;
  pendingEdits: number;
}

interface TimelineBarDatum {
  periodKey: string;
  label: string;
  approved: number;
  pending: number;
  articlesCount: number;
}

interface StatusTooltipProps {
  active?: boolean;
  payload?: Array<{ payload?: StatusSliceDatum }>;
  isEn: boolean;
}

function StatusDonutTooltip({ active, payload, isEn }: StatusTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  if (!item) return null;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded-xs shadow-md px-3 py-2 text-xs space-y-1"
    >
      <div className="font-bold text-[#202122] dark:text-slate-100 flex items-center gap-1.5">
        <span
          className="w-2.5 h-2.5 rounded-xs inline-block shrink-0"
          style={{ backgroundColor: item.color }}
          aria-hidden="true"
        />
        <span>{item.name}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[#54595d] dark:text-slate-400">
        <span>{isEn ? 'Count:' : 'العدد:'}</span>
        <span className="font-mono-tabular font-bold text-[#202122] dark:text-slate-100">
          {item.value}
        </span>
      </div>
      <div className="flex items-center justify-between gap-4 text-[#54595d] dark:text-slate-400">
        <span>{isEn ? 'Share:' : 'النسبة:'}</span>
        <span className="font-mono-tabular font-bold text-[#202122] dark:text-slate-100">
          {item.percent}%
        </span>
      </div>
    </div>
  );
}

interface ActivityTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number;
    color?: string;
    payload?: { fullLabel?: string; label?: string; articlesCount?: number };
  }>;
  isEn: boolean;
}

function ActivityBarTooltip({ active, payload, isEn }: ActivityTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="bg-white dark:bg-slate-900 border border-[#a2a9b1] dark:border-slate-700 rounded-xs shadow-md p-3 text-xs space-y-1.5 max-w-[240px]"
    >
      <div className="font-bold text-[#202122] dark:text-slate-100 leading-snug">
        {row.fullLabel || row.label}
      </div>
      <div className="border-t border-[#eaecf0] dark:border-slate-800 pt-1.5 space-y-1">
        {payload.map((entry, idx) => (
          <div key={idx} className="flex items-center justify-between gap-4">
            <span className="font-medium" style={{ color: entry.color }}>
              {entry.name}:
            </span>
            <span className="font-mono-tabular font-bold text-[#202122] dark:text-slate-100">
              {entry.value ?? 0}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function extractPeriodKey(rawDate: string): { key: string; label: string } {
  const match = (rawDate || '').match(/(\d{4})[-/](\d{1,2})/);
  if (match) {
    const year = match[1];
    const month = match[2].padStart(2, '0');
    return { key: `${year}-${month}`, label: `${year}/${month}` };
  }
  return { key: '0000-00', label: 'أخرى' };
}

function shortenLabel(text: string, max = 14): string {
  const clean = text.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max - 1)}…`;
}

export function MyContributionsChartsPanel({
  contributions,
  articles,
  activeStatusFilter,
  onSelectStatusFilter,
  onSelectArticle,
  onProposeNewArticle
}: MyContributionsChartsPanelProps) {
  const { lang, isEn } = useLanguage();
  const [chartTab, setChartTab] = useState<'portals' | 'timeline'>('portals');

  const articleMap = useMemo(() => {
    const map = new Map<string, Article>();
    for (const art of articles) {
      map.set(art.id, art);
    }
    return map;
  }, [articles]);

  const metrics = useMemo(() => {
    const uniqueArticleIds = new Set<string>();
    const newArticleIds = new Set<string>();
    let approved = 0;
    let pending = 0;
    let rejected = 0;

    for (const item of contributions) {
      uniqueArticleIds.add(item.articleId);
      if (item.type === 'new_article') {
        newArticleIds.add(item.articleId);
      }
      if (item.status === 'approved') approved += 1;
      else if (item.status === 'pending') pending += 1;
      else rejected += 1;
    }

    const total = contributions.length;
    const approvedPlusPending = approved + pending;
    const approvalRate =
      approvedPlusPending > 0 ? Math.round((approved / approvedPlusPending) * 100) : 0;
    const pendingRate =
      approvedPlusPending > 0 ? Math.round((pending / approvedPlusPending) * 100) : 0;

    return {
      total,
      uniqueArticlesCount: uniqueArticleIds.size,
      newArticlesCount: newArticleIds.size,
      editedExistingCount: Math.max(0, uniqueArticleIds.size - newArticleIds.size),
      approved,
      pending,
      rejected,
      approvalRate,
      pendingRate
    };
  }, [contributions]);

  const statusChartData = useMemo<StatusSliceDatum[]>(() => {
    const denom = Math.max(metrics.total, 1);
    const slices: StatusSliceDatum[] = [
      {
        key: 'approved',
        name: isEn ? 'Approved Edits' : 'تعديلات معتمدة',
        value: metrics.approved,
        percent: Math.round((metrics.approved / denom) * 100),
        color: '#14866d'
      },
      {
        key: 'pending',
        name: isEn ? 'Pending Review' : 'تعديلات معلقة',
        value: metrics.pending,
        percent: Math.round((metrics.pending / denom) * 100),
        color: '#d97706'
      }
    ];
    if (metrics.rejected > 0) {
      slices.push({
        key: 'rejected',
        name: isEn ? 'Returned / Rejected' : 'مرفوضة للمراجعة',
        value: metrics.rejected,
        percent: Math.round((metrics.rejected / denom) * 100),
        color: '#b32424'
      });
    }
    return slices.filter((s) => s.value > 0);
  }, [metrics, isEn]);

  const portalChartData = useMemo<PortalBarDatum[]>(() => {
    const buckets = new Map<
      WikiPortal,
      { articleIds: Set<string>; approvedEdits: number; pendingEdits: number }
    >();

    for (const item of contributions) {
      const portal = item.portal;
      const existing = buckets.get(portal) ?? {
        articleIds: new Set<string>(),
        approvedEdits: 0,
        pendingEdits: 0
      };
      existing.articleIds.add(item.articleId);
      if (item.status === 'approved') existing.approvedEdits += 1;
      else if (item.status === 'pending') existing.pendingEdits += 1;
      buckets.set(portal, existing);
    }

    return Array.from(buckets.entries())
      .map(([portalId, data]) => {
        const fullLabel = translatePortalLabel(portalId, lang);
        return {
          portalId,
          label: shortenLabel(fullLabel, isEn ? 15 : 14),
          fullLabel,
          articlesCount: data.articleIds.size,
          approvedEdits: data.approvedEdits,
          pendingEdits: data.pendingEdits
        };
      })
      .sort(
        (a, b) =>
          b.articlesCount - a.articlesCount ||
          b.approvedEdits + b.pendingEdits - (a.approvedEdits + a.pendingEdits)
      );
  }, [contributions, lang, isEn]);

  const timelineChartData = useMemo<TimelineBarDatum[]>(() => {
    const buckets = new Map<
      string,
      { label: string; approved: number; pending: number; articleIds: Set<string> }
    >();

    for (const item of contributions) {
      const { key, label } = extractPeriodKey(item.submittedAt);
      const current = buckets.get(key) ?? {
        label: key === '0000-00' ? (isEn ? 'Other' : 'أخرى') : label,
        approved: 0,
        pending: 0,
        articleIds: new Set<string>()
      };
      current.articleIds.add(item.articleId);
      if (item.status === 'approved') current.approved += 1;
      else if (item.status === 'pending') current.pending += 1;
      buckets.set(key, current);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-8)
      .map(([periodKey, bucket]) => ({
        periodKey,
        label: bucket.label,
        approved: bucket.approved,
        pending: bucket.pending,
        articlesCount: bucket.articleIds.size
      }));
  }, [contributions, isEn]);

  const topContributedArticles = useMemo(() => {
    const map = new Map<
      string,
      {
        articleId: string;
        articleName: string;
        portal: WikiPortal;
        approved: number;
        pending: number;
        existsInWiki: boolean;
      }
    >();

    for (const item of contributions) {
      const prev = map.get(item.articleId) ?? {
        articleId: item.articleId,
        articleName: item.articleName,
        portal: item.portal,
        approved: 0,
        pending: 0,
        existsInWiki: articleMap.has(item.articleId)
      };
      if (item.status === 'approved') prev.approved += 1;
      else if (item.status === 'pending') prev.pending += 1;
      map.set(item.articleId, prev);
    }

    return Array.from(map.values())
      .sort((a, b) => b.approved + b.pending - (a.approved + a.pending))
      .slice(0, 6);
  }, [contributions, articleMap]);

  return (
    <section
      aria-label={isEn ? 'My Contributions Analytics Panel' : 'لوحة إحصاءات مساهماتي'}
      className="bg-white dark:bg-slate-900 border border-[#c8ccd1] dark:border-slate-700 rounded-xs overflow-hidden"
    >
      {/* Panel Header */}
      <div className="bg-[#f8f9fa] dark:bg-slate-800/70 border-b border-[#c8ccd1] dark:border-slate-700 px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="wiki-title text-lg sm:text-xl font-bold text-[#202122] dark:text-slate-100 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#3366cc] shrink-0" aria-hidden="true" />
            <span>{isEn ? 'My Contributions Dashboard' : 'لوحة «مساهماتي» التحليلية'}</span>
          </h2>
          <p className="text-xs text-[#54595d] dark:text-slate-400 mt-0.5">
            {isEn
              ? 'Interactive summary of articles you contributed to and the ratio of approved versus pending edits.'
              : 'ملخص تفاعلي لعدد المقالات التي ساهمت بها، ونسبة التعديلات المعتمدة مقابل المعلقة عبر البوابات.'}
          </p>
        </div>

        {activeStatusFilter !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectStatusFilter('all')}
            className="px-2.5 py-1.5 bg-white dark:bg-slate-900 hover:bg-[#eaf3ff] dark:hover:bg-slate-800 text-[#3366cc] dark:text-blue-400 border border-[#a2a9b1] dark:border-slate-600 rounded-xs text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Show all statuses' : 'عرض جميع الحالات'}</span>
          </button>
        )}
      </div>

      {/* 4-Column Tabular KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-x-reverse border-b border-[#eaecf0] dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#54595d] dark:text-slate-400">
            {isEn ? 'Articles Contributed' : 'المقالات التي ساهمت بها'}
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-[#3366cc] dark:text-blue-400">
            {metrics.uniqueArticlesCount}
          </div>
          <div className="text-[11px] text-[#54595d] dark:text-slate-400 font-mono-tabular">
            {isEn
              ? `${metrics.newArticlesCount} new · ${metrics.editedExistingCount} edited`
              : `${metrics.newArticlesCount} جديدة · ${metrics.editedExistingCount} مُعدّلة`}
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#54595d] dark:text-slate-400">
            {isEn ? 'Total Revisions' : 'إجمالي التعديلات والمساهمات'}
          </div>
          <div className="font-mono-tabular text-2xl font-bold text-[#202122] dark:text-slate-100">
            {metrics.total}
          </div>
          <div className="text-[11px] text-[#54595d] dark:text-slate-400">
            {isEn ? 'Published & submitted log' : 'في السجل التحريري والمراجعة'}
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#54595d] dark:text-slate-400">
            {isEn ? 'Approved Ratio' : 'نسبة التعديلات المعتمدة'}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-bold text-[#14866d] dark:text-emerald-400">
              {metrics.approvalRate}%
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#54595d] dark:text-slate-400">
              ({metrics.approved})
            </span>
          </div>
          <div className="text-[11px] text-[#14866d] dark:text-emerald-400">
            {isEn ? 'Approved & published' : 'تعديلات معتمدة ومنشورة'}
          </div>
        </div>

        <div className="p-4 space-y-1">
          <div className="text-[11px] font-semibold text-[#54595d] dark:text-slate-400">
            {isEn ? 'Pending Ratio' : 'نسبة التعديلات المعلقة'}
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono-tabular text-2xl font-bold text-[#b45309] dark:text-amber-400">
              {metrics.pendingRate}%
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-[#54595d] dark:text-slate-400">
              ({metrics.pending})
            </span>
          </div>
          <div className="text-[11px] text-[#54595d] dark:text-slate-400">
            {isEn ? 'Awaiting editorial review' : 'بانتظار اعتماد المشرفين'}
          </div>
        </div>
      </div>

      {metrics.total === 0 ? (
        <div className="p-8 text-center space-y-3 bg-[#fcfcfc] dark:bg-slate-900">
          <div className="w-11 h-11 rounded-xs bg-[#eaf3ff] dark:bg-slate-800 text-[#3366cc] dark:text-blue-400 flex items-center justify-center mx-auto">
            <PieChartIcon className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="space-y-1 max-w-md mx-auto">
            <h3 className="text-sm font-bold text-[#202122] dark:text-slate-100">
              {isEn
                ? 'Your interactive charts will appear after your first contribution'
                : 'ستظهر الرسوم البيانية التفاعلية فور إرسال أول مساهمة لك'}
            </h3>
            <p className="text-xs text-[#54595d] dark:text-slate-400 leading-relaxed">
              {isEn
                ? 'Once you propose a new article or edit an existing entry, this panel will automatically visualize your contributed articles by portal and your approved vs. pending approval ratio.'
                : 'بمجرد اقتراح مقالة جديدة أو تعديل مقالة قائمة، ستعرض هذه اللوحة تلقائياً توزيع المقالات التي ساهمت بها ونسبة التعديلات المعتمدة مقابل المعلقة.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onProposeNewArticle}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs transition cursor-pointer whitespace-nowrap"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Propose Your First Article' : 'اقترح أول مقالة لك'}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#eaecf0] dark:divide-slate-800">
          {/* Chart 1: Approved vs Pending Ratio Donut Chart (Recharts PieChart) */}
          <div className="lg:col-span-5 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div>
              <h3 className="text-sm font-bold text-[#202122] dark:text-slate-100">
                {isEn ? 'Approved vs. Pending Edits Ratio' : 'نسبة التعديلات المعتمدة مقابل المعلقة'}
              </h3>
              <p className="text-[11px] text-[#54595d] dark:text-slate-400 mt-0.5">
                {isEn
                  ? 'Click any slice or status row to filter the contributions list below.'
                  : 'انقر على أي شريحة أو حالة لتصفية سجل المساهمات أدناه.'}
              </p>
            </div>

            <div className="relative h-[220px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={86}
                    paddingAngle={statusChartData.length > 1 ? 3 : 0}
                    strokeWidth={1.5}
                    onClick={(entry) => {
                      const sliceKey = (entry as { key?: ContributionStatusFilter })?.key;
                      if (sliceKey) {
                        onSelectStatusFilter(activeStatusFilter === sliceKey ? 'all' : sliceKey);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    {statusChartData.map((entry) => (
                      <Cell
                        key={entry.key}
                        fill={entry.color}
                        opacity={
                          activeStatusFilter === 'all' || activeStatusFilter === entry.key
                            ? 1
                            : 0.35
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<StatusDonutTooltip isEn={isEn} />} />
                </PieChart>
              </ResponsiveContainer>

              {/* Center Metric Callout */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-tabular text-2xl font-bold text-[#202122] dark:text-slate-100 leading-none">
                  {metrics.approvalRate}%
                </span>
                <span className="text-[10.5px] font-semibold text-[#54595d] dark:text-slate-400 mt-1">
                  {isEn ? 'Approved' : 'نسبة الاعتماد'}
                </span>
              </div>
            </div>

            {/* Interactive Explicit Status Breakdown (Color + Text + Bar) */}
            <div className="space-y-2 pt-2 border-t border-[#eaecf0] dark:border-slate-800">
              {[
                {
                  key: 'approved' as const,
                  label: isEn ? 'Approved Edits' : 'التعديلات المعتمدة',
                  count: metrics.approved,
                  pct: Math.round((metrics.approved / Math.max(metrics.total, 1)) * 100),
                  color: '#14866d',
                  icon: CheckCircle2
                },
                {
                  key: 'pending' as const,
                  label: isEn ? 'Pending Review' : 'التعديلات المعلقة',
                  count: metrics.pending,
                  pct: Math.round((metrics.pending / Math.max(metrics.total, 1)) * 100),
                  color: '#d97706',
                  icon: Clock
                }
              ].map((row) => {
                const Icon = row.icon;
                const isActive = activeStatusFilter === row.key;
                return (
                  <button
                    key={row.key}
                    type="button"
                    onClick={() => onSelectStatusFilter(isActive ? 'all' : row.key)}
                    className={`w-full text-start px-2.5 py-2 rounded-xs border transition cursor-pointer space-y-1.5 ${
                      isActive
                        ? 'bg-[#eaf3ff] dark:bg-slate-800 border-[#3366cc]'
                        : 'bg-[#fcfcfc] dark:bg-slate-900/60 border-[#eaecf0] dark:border-slate-800 hover:border-[#a2a9b1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#202122] dark:text-slate-100">
                        <Icon className="w-3.5 h-3.5 shrink-0" style={{ color: row.color }} aria-hidden="true" />
                        <span>{row.label}</span>
                      </span>
                      <span className="font-mono-tabular font-bold text-[#202122] dark:text-slate-100">
                        {row.count} ({row.pct}%)
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-[#eaecf0] dark:bg-slate-800 rounded-xs overflow-hidden">
                      <div
                        className={`h-full w-full ${isEn ? 'origin-left' : 'origin-right'} transition-transform duration-200`}
                        style={{
                          backgroundColor: row.color,
                          transform: `scaleX(${row.pct / 100})`
                        }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Chart 2: Contributed Articles by Portal & Activity Timeline (Recharts BarChart) */}
          <div className="lg:col-span-7 p-4 sm:p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div>
                <h3 className="text-sm font-bold text-[#202122] dark:text-slate-100">
                  {chartTab === 'portals'
                    ? isEn
                      ? 'Contributed Articles & Edits by Portal'
                      : 'المقالات والتعديلات المساهم بها حسب البوابة'
                    : isEn
                      ? 'Monthly Contribution Activity'
                      : 'النشاط الزمني للتعديلات المعتمدة والمعلقة'}
                </h3>
                <p className="text-[11px] text-[#54595d] dark:text-slate-400 mt-0.5">
                  {chartTab === 'portals'
                    ? isEn
                      ? 'Compares unique articles contributed alongside approved and pending revisions per portal.'
                      : 'يقارن عدد المقالات التي ساهمت بها مقابل التعديلات المعتمدة والمعلقة في كل بوابة.'
                    : isEn
                      ? 'Tracks approved and pending contributions over time.'
                      : 'يتتبع مسار التعديلات المعتمدة والمعلقة خلال الفترات الزمنية.'}
                </p>
              </div>

              <div
                role="tablist"
                aria-label={isEn ? 'Chart breakdown mode' : 'نمط الرسم البياني'}
                className="inline-flex items-center gap-0.5 p-0.5 bg-[#f8f9fa] dark:bg-slate-800 border border-[#c8ccd1] dark:border-slate-700 rounded-xs shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartTab === 'portals'}
                  onClick={() => setChartTab('portals')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs transition cursor-pointer whitespace-nowrap ${
                    chartTab === 'portals'
                      ? 'bg-[#3366cc] text-white'
                      : 'text-[#202122] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  {isEn ? 'By Portal' : 'حسب البوابة'}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={chartTab === 'timeline'}
                  onClick={() => setChartTab('timeline')}
                  className={`px-2.5 py-1 text-[11px] font-semibold rounded-xs transition cursor-pointer whitespace-nowrap ${
                    chartTab === 'timeline'
                      ? 'bg-[#3366cc] text-white'
                      : 'text-[#202122] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700'
                  }`}
                >
                  {isEn ? 'Timeline' : 'النشاط الزمني'}
                </button>
              </div>
            </div>

            <div className="h-[240px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                {chartTab === 'portals' ? (
                  <BarChart
                    data={portalChartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                    barGap={4}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#54595d' }}
                      axisLine={{ stroke: '#c8ccd1' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#54595d' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ActivityBarTooltip isEn={isEn} />} />
                    <Bar
                      dataKey="articlesCount"
                      name={isEn ? 'Articles Contributed' : 'المقالات المساهم بها'}
                      fill="#3366cc"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="approvedEdits"
                      name={isEn ? 'Approved Edits' : 'تعديلات معتمدة'}
                      fill="#14866d"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={28}
                    />
                    <Bar
                      dataKey="pendingEdits"
                      name={isEn ? 'Pending Edits' : 'تعديلات معلقة'}
                      fill="#d97706"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={28}
                    />
                  </BarChart>
                ) : (
                  <BarChart
                    data={timelineChartData}
                    margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
                    barGap={4}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="label"
                      tick={{ fontSize: 11, fill: '#54595d' }}
                      axisLine={{ stroke: '#c8ccd1' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      tick={{ fontSize: 11, fill: '#54595d' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<ActivityBarTooltip isEn={isEn} />} />
                    <Bar
                      dataKey="approved"
                      name={isEn ? 'Approved Edits' : 'تعديلات معتمدة'}
                      stackId="edits"
                      fill="#14866d"
                      radius={[0, 0, 0, 0]}
                      maxBarSize={32}
                    />
                    <Bar
                      dataKey="pending"
                      name={isEn ? 'Pending Edits' : 'تعديلات معلقة'}
                      stackId="edits"
                      fill="#d97706"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={32}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>

            {/* Clean Explicit Legend + Top Contributed Articles Quick Strip */}
            <div className="space-y-3 pt-2 border-t border-[#eaecf0] dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[#54595d] dark:text-slate-400">
                {chartTab === 'portals' && (
                  <span className="inline-flex items-center gap-1.5 text-[#202122] dark:text-slate-200 font-medium">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#3366cc] inline-block" aria-hidden="true" />
                    <span>{isEn ? 'Articles Contributed' : 'المقالات المساهم بها'}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 text-[#202122] dark:text-slate-200 font-medium">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#14866d] inline-block" aria-hidden="true" />
                  <span>{isEn ? 'Approved Edits' : 'تعديلات معتمدة'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#202122] dark:text-slate-200 font-medium">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#d97706] inline-block" aria-hidden="true" />
                  <span>{isEn ? 'Pending Edits' : 'تعديلات معلقة'}</span>
                </span>
              </div>

              {topContributedArticles.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-[#202122] dark:text-slate-200">
                    {isEn ? 'Most Active Contributed Articles' : 'أبرز المقالات التي ساهمت بها'}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {topContributedArticles.map((art) => (
                      <button
                        key={art.articleId}
                        type="button"
                        onClick={() => onSelectArticle(art.articleId)}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-[#f8f9fa] dark:bg-slate-800/70 hover:bg-[#eaf3ff] dark:hover:bg-slate-800 border border-[#eaecf0] dark:border-slate-700 rounded-xs text-start transition cursor-pointer min-w-0"
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <BookOpen className="w-3 h-3 text-[#3366cc] shrink-0" aria-hidden="true" />
                          <span className="text-xs font-semibold text-[#202122] dark:text-slate-100 truncate">
                            {art.articleName}
                          </span>
                        </span>
                        <span className="font-mono-tabular text-[11px] text-[#54595d] dark:text-slate-400 whitespace-nowrap shrink-0">
                          {art.approved > 0 ? `${art.approved}✓` : ''}
                          {art.approved > 0 && art.pending > 0 ? ' · ' : ''}
                          {art.pending > 0 ? `${art.pending}⏳` : ''}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
