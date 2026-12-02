import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import { BarChart3, ChevronDown, ChevronUp, Eye, TrendingUp } from 'lucide-react';
import { ArticleMetricRecord } from '../types/encyclopedia';
import {
  ArticleSevenDayViewPoint,
  buildArticleSevenDayViews
} from '../utils/analytics';

interface ArticleViewsChartProps {
  articleId: string;
  articleName: string;
  metric?: ArticleMetricRecord | null;
}

type ChartMode = 'area' | 'bar';

interface TooltipPayloadEntry {
  value?: number;
  payload?: ArticleSevenDayViewPoint;
}

function SevenDayViewsTooltip({
  active,
  payload
}: {
  active?: boolean;
  payload?: TooltipPayloadEntry[];
}) {
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div
      dir="rtl"
      className="bg-white border border-[#a2a9b1] rounded shadow-md px-3 py-2 text-xs text-right space-y-1"
    >
      <div className="font-bold text-[#202122] flex items-center justify-between gap-3">
        <span>
          {point.weekdayLabel}، {point.shortLabel}
        </span>
        {point.isToday && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-xs bg-[#eaf3ff] text-[#3366cc] font-semibold">
            اليوم
          </span>
        )}
      </div>
      <div className="text-[10px] font-mono-tabular text-[#54595d]">{point.date}</div>
      <div className="border-t border-[#eaecf0] pt-1 space-y-0.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#3366cc] font-semibold">المشاهدات اليومية:</span>
          <span className="font-mono-tabular font-bold text-[#202122]">{point.views}</span>
        </div>
        {point.interactions > 0 && (
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#14866d] font-semibold">تفاعل وتحرير:</span>
            <span className="font-mono-tabular font-bold text-[#202122]">
              {point.interactions}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export function ArticleViewsChart({
  articleId,
  articleName,
  metric
}: ArticleViewsChartProps) {
  const [chartMode, setChartMode] = useState<ChartMode>('area');
  const [isCollapsed, setIsCollapsed] = useState(false);

  const summary = useMemo(() => buildArticleSevenDayViews(metric), [metric]);
  const gradientId = useMemo(
    () => `article-views-grad-${articleId.replace(/[^a-zA-Z0-9_-]/g, '') || 'entry'}`,
    [articleId]
  );

  const maxDailyViews = useMemo(
    () => Math.max(1, ...summary.days.map((d) => d.views)),
    [summary.days]
  );

  return (
    <section
      aria-label="إحصائيات مشاهدات المقالة خلال آخر 7 أيام"
      className="mt-6 bg-[#f8f9fa] border border-[#c8ccd1] rounded-xs overflow-hidden"
    >
      {/* شريط العنوان وعناصر التحكم */}
      <div className="px-4 py-3 border-b border-[#eaecf0] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xs bg-[#eaf3ff] border border-[#b7cff5] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-bold text-[#202122] flex items-center gap-2 flex-wrap">
              <span>مشاهدات المقالة خلال آخر 7 أيام</span>
              <span className="font-mono-tabular text-[11px] font-semibold px-1.5 py-0.5 rounded-xs bg-white border border-[#c8ccd1] text-[#3366cc]">
                {summary.totalViews7d} مشاهدة
              </span>
            </h3>
            <p className="text-[11px] text-[#54595d] truncate">
              مؤشر يومي لمساعدة المحررين على قياس اهتمام القراء بمقالة «{articleName}»
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 text-[11px]">
          {!isCollapsed && (
            <div
              className="inline-flex rounded-xs border border-[#c8ccd1] bg-white overflow-hidden"
              role="group"
              aria-label="نمط الرسم البياني"
            >
              <button
                type="button"
                onClick={() => setChartMode('area')}
                aria-pressed={chartMode === 'area'}
                className={`px-2.5 py-1 font-semibold transition cursor-pointer ${
                  chartMode === 'area'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#54595d] hover:bg-[#f8f9fa]'
                }`}
              >
                منحنى
              </button>
              <button
                type="button"
                onClick={() => setChartMode('bar')}
                aria-pressed={chartMode === 'bar'}
                className={`px-2.5 py-1 font-semibold border-r border-[#c8ccd1] transition cursor-pointer ${
                  chartMode === 'bar'
                    ? 'bg-[#3366cc] text-white'
                    : 'text-[#54595d] hover:bg-[#f8f9fa]'
                }`}
              >
                أعمدة
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setIsCollapsed((v) => !v)}
            aria-expanded={!isCollapsed}
            className="inline-flex items-center gap-1 px-2 py-1 bg-white hover:bg-[#eaf3ff] text-[#54595d] border border-[#c8ccd1] rounded-xs font-medium transition cursor-pointer"
          >
            <span>{isCollapsed ? 'إظهار' : 'طيّ'}</span>
            {isCollapsed ? (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {!isCollapsed && (
        <div className="p-4 space-y-4">
          {/* مؤشرات رقمية موجزة للمحررين */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="bg-white border border-[#eaecf0] rounded-xs px-3 py-2">
              <div className="text-[11px] text-[#54595d] flex items-center gap-1">
                <Eye className="w-3 h-3 text-[#3366cc]" aria-hidden="true" />
                <span>آخر 7 أيام</span>
              </div>
              <div className="font-mono-tabular text-base font-bold text-[#202122] mt-0.5">
                {summary.totalViews7d}
              </div>
            </div>

            <div className="bg-white border border-[#eaecf0] rounded-xs px-3 py-2">
              <div className="text-[11px] text-[#54595d]">مشاهدات اليوم</div>
              <div className="font-mono-tabular text-base font-bold text-[#3366cc] mt-0.5">
                {summary.todayViews}
              </div>
            </div>

            <div className="bg-white border border-[#eaecf0] rounded-xs px-3 py-2">
              <div className="text-[11px] text-[#54595d]">المتوسط اليومي</div>
              <div className="font-mono-tabular text-base font-bold text-[#202122] mt-0.5">
                {summary.dailyAverage}
              </div>
            </div>

            <div className="bg-white border border-[#eaecf0] rounded-xs px-3 py-2">
              <div className="text-[11px] text-[#54595d] flex items-center gap-1">
                <TrendingUp className="w-3 h-3 text-[#14866d]" aria-hidden="true" />
                <span>أعلى يوم</span>
              </div>
              <div className="text-xs font-bold text-[#202122] mt-1 truncate">
                {summary.peakDay ? (
                  <>
                    <span>{summary.peakDay.shortLabel}</span>{' '}
                    <span className="font-mono-tabular text-[#14866d]">
                      ({summary.peakDay.views})
                    </span>
                  </>
                ) : (
                  <span className="text-[#54595d] font-normal">لا توجد ذروة بعد</span>
                )}
              </div>
            </div>
          </div>

          {/* الرسم البياني التفاعلي عبر Recharts */}
          <div className="bg-white border border-[#eaecf0] rounded-xs p-3">
            <div dir="ltr" className="w-full h-[210px]">
              <ResponsiveContainer width="100%" height="100%">
                {chartMode === 'area' ? (
                  <AreaChart
                    data={summary.days}
                    margin={{ top: 10, right: 14, left: -12, bottom: 2 }}
                  >
                    <defs>
                      <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#3366cc" stopOpacity={0.32} />
                        <stop offset="95%" stopColor="#3366cc" stopOpacity={0.03} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(162, 169, 177, 0.35)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="axisLabel"
                      tick={{ fontSize: 11, fill: '#7a828e' }}
                      axisLine={{ stroke: 'rgba(162, 169, 177, 0.45)' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      domain={[0, Math.max(3, maxDailyViews + 1)]}
                      tick={{ fontSize: 11, fill: '#7a828e' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip content={<SevenDayViewsTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="views"
                      name="المشاهدات"
                      stroke="#3366cc"
                      strokeWidth={2.2}
                      fill={`url(#${gradientId})`}
                      dot={{ r: 3.5, fill: '#3366cc', strokeWidth: 1.5, stroke: '#ffffff' }}
                      activeDot={{ r: 5, fill: '#3366cc', stroke: '#ffffff', strokeWidth: 2 }}
                    />
                  </AreaChart>
                ) : (
                  <BarChart
                    data={summary.days}
                    margin={{ top: 10, right: 14, left: -12, bottom: 2 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(162, 169, 177, 0.35)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="axisLabel"
                      tick={{ fontSize: 11, fill: '#7a828e' }}
                      axisLine={{ stroke: 'rgba(162, 169, 177, 0.45)' }}
                      tickLine={false}
                    />
                    <YAxis
                      allowDecimals={false}
                      domain={[0, Math.max(3, maxDailyViews + 1)]}
                      tick={{ fontSize: 11, fill: '#7a828e' }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<SevenDayViewsTooltip />}
                      cursor={{ fill: 'rgba(51, 102, 204, 0.08)' }}
                    />
                    <Bar
                      dataKey="views"
                      name="المشاهدات"
                      fill="#3366cc"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={36}
                    />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>

            <div className="mt-2 pt-2 border-t border-[#eaecf0] flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#54595d]">
              <span>
                إجمالي المشاهدات المسجّلة للمقالة:{' '}
                <strong className="font-mono-tabular text-[#202122]">
                  {summary.allTimeViews}
                </strong>
              </span>
              {summary.lastVisitedAt && (
                <span className="font-mono-tabular">
                  آخر زيارة مسجّلة: {summary.lastVisitedAt}
                </span>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
