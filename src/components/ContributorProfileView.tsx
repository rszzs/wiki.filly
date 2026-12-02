import React, { useMemo, useState } from 'react';
import {
  User,
  Clock,
  CheckCircle2,
  XCircle,
  FilePlus2,
  LogIn,
  ArrowLeft,
  ArrowRight,
  FileEdit
} from 'lucide-react';
import { Article, PendingRevision, WikiPortal } from '../types/encyclopedia';
import { useLanguage } from '../i18n/LanguageContext';
import { translatePortalLabel } from '../i18n/translations';
import {
  ContributionStatusFilter,
  MyContributionsChartsPanel,
  UnifiedUserContribution
} from './MyContributionsChartsPanel';

interface ContributorProfileViewProps {
  currentUser: {
    uid: string;
    displayName?: string | null;
    email?: string | null;
    photoURL?: string | null;
  } | null;
  activeMemberName: string;
  isModerator: boolean;
  articles: Article[];
  pendingRevisions: PendingRevision[];
  reviewLog: PendingRevision[];
  onSignIn: () => void;
  onSelectArticle: (id: string) => void;
  onProposeNewArticle: () => void;
  onGoHome: () => void;
}

export const ContributorProfileView: React.FC<ContributorProfileViewProps> = ({
  currentUser,
  activeMemberName,
  isModerator,
  articles,
  pendingRevisions,
  reviewLog,
  onSignIn,
  onSelectArticle,
  onProposeNewArticle,
  onGoHome
}) => {
  const { lang, isEn, dir } = useLanguage();
  const BackArrow = isEn ? ArrowLeft : ArrowRight;
  const [statusFilter, setStatusFilter] = useState<ContributionStatusFilter>('all');

  const userIdentifiers = useMemo(() => {
    const ids = new Set<string>();
    if (currentUser?.displayName?.trim()) ids.add(currentUser.displayName.trim().toLowerCase());
    if (currentUser?.email?.trim()) ids.add(currentUser.email.trim().toLowerCase());
    if (activeMemberName?.trim() && isModerator) ids.add(activeMemberName.trim().toLowerCase());
    return ids;
  }, [currentUser, activeMemberName, isModerator]);

  const matchesCurrentUser = (authorName?: string | null): boolean => {
    const authorNorm = (authorName || '').trim().toLowerCase();
    if (!authorNorm || userIdentifiers.size === 0) return false;
    for (const id of userIdentifiers) {
      if (authorNorm === id || authorNorm.includes(id) || id.includes(authorNorm)) {
        return true;
      }
    }
    return false;
  };

  const articlePortalMap = useMemo(() => {
    const map = new Map<string, WikiPortal>();
    for (const art of articles) {
      map.set(art.id, art.portal);
    }
    return map;
  }, [articles]);

  // Combine pendingRevisions, reviewLog, AND published article.history revisions authored by the current user
  const myContributions = useMemo<UnifiedUserContribution[]>(() => {
    if (userIdentifiers.size === 0) return [];

    const result: UnifiedUserContribution[] = [];
    const seenIds = new Set<string>();
    const seenArticleSummaryKeys = new Set<string>();

    // 1) Submissions queue + editorial review log
    for (const rev of [...pendingRevisions, ...reviewLog]) {
      if (seenIds.has(rev.id)) continue;
      if (!matchesCurrentUser(rev.author)) continue;
      seenIds.add(rev.id);

      const portal: WikiPortal =
        rev.proposedData?.portal ?? articlePortalMap.get(rev.articleId) ?? 'المقالات والدراسات';

      const dedupKey = `${rev.articleId}::${rev.summary.trim().toLowerCase()}`;
      seenArticleSummaryKeys.add(dedupKey);

      result.push({
        id: rev.id,
        articleId: rev.articleId,
        articleName: rev.articleName,
        portal,
        type: rev.type,
        status: rev.status,
        summary: rev.summary,
        submittedAt: rev.submittedAt,
        rejectionReason: rev.rejectionReason,
        source: 'submission'
      });
    }

    // 2) Published revisions recorded directly in article.history (e.g., direct publishes or historical approvals)
    for (const art of articles) {
      const historyList = art.history ?? [];
      historyList.forEach((hist, idx) => {
        if (seenIds.has(hist.id)) return;
        if (!matchesCurrentUser(hist.author)) return;

        const dedupKey = `${art.id}::${(hist.summary || '').trim().toLowerCase()}`;
        if (seenArticleSummaryKeys.has(dedupKey)) return;

        seenIds.add(hist.id);
        seenArticleSummaryKeys.add(dedupKey);

        result.push({
          id: `hist-${art.id}-${hist.id}`,
          articleId: art.id,
          articleName: art.name,
          portal: hist.snapshot?.portal ?? art.portal,
          type: idx === historyList.length - 1 ? 'new_article' : 'edit',
          status: hist.status === 'rejected' ? 'rejected' : 'approved',
          summary: hist.summary,
          submittedAt: hist.timestamp,
          rejectionReason: hist.rejectReason,
          source: 'article_history'
        });
      });
    }

    return result.sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''));
  }, [pendingRevisions, reviewLog, articles, articlePortalMap, userIdentifiers]);

  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    const articleSet = new Set<string>();
    for (const item of myContributions) {
      articleSet.add(item.articleId);
      if (item.status === 'pending') pending += 1;
      else if (item.status === 'approved') approved += 1;
      else if (item.status === 'rejected') rejected += 1;
    }
    return {
      total: myContributions.length,
      uniqueArticles: articleSet.size,
      pending,
      approved,
      rejected
    };
  }, [myContributions]);

  const filteredContributions = useMemo(() => {
    if (statusFilter === 'all') return myContributions;
    return myContributions.filter((item) => item.status === statusFilter);
  }, [myContributions, statusFilter]);

  return (
    <div dir={dir} className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="border-b border-[#A2A9B1] dark:border-slate-700 pb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[12px] text-[#54595D] dark:text-slate-400 font-medium">
            {isEn ? 'Contributor Workspace' : 'مساحة المساهم والتتبع التحريري'}
          </p>
          <h1 className="wiki-title text-[24px] sm:text-[28px] font-bold text-[#202122] dark:text-slate-100 mt-1">
            {isEn ? 'My Contributions' : 'مساهماتي وسجل التعديلات'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onProposeNewArticle}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xs bg-[#3366CC] hover:bg-[#2A4B8D] text-white text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Propose Article' : 'اقترح مقالة جديدة'}</span>
          </button>
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xs border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-[#F8F9FA] dark:hover:bg-slate-700 text-[13px] font-medium text-[#202122] dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BackArrow className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isEn ? 'Home' : 'الرئيسية'}</span>
          </button>
        </div>
      </div>

      {!currentUser ? (
        <div className="rounded-xs border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-900 p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#EAF3FF] dark:bg-slate-800 text-[#3366CC] dark:text-blue-400 flex items-center justify-center mx-auto">
            <User className="w-6 h-6" aria-hidden="true" />
          </div>
          <h2 className="text-[18px] font-bold text-[#202122] dark:text-slate-100">
            {isEn
              ? 'Sign in to view your My Contributions dashboard and charts'
              : 'سجّل دخولك لعرض لوحة مساهماتي والرسوم البيانية التحليلية'}
          </h2>
          <p className="text-[14px] text-[#54595D] dark:text-slate-400 max-w-md mx-auto leading-6">
            {isEn
              ? 'Signing in with Google displays interactive charts of articles you contributed to, your approved vs. pending ratio, and reviewer notes on every revision.'
              : 'يتيح لك تسجيل الدخول عبر Google استعراض الرسوم البيانية التفاعلية لعدد المقالات التي ساهمت بها، ونسبة التعديلات المعتمدة مقابل المعلقة، وملاحظات المراجعين.'}
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xs bg-[#3366CC] hover:bg-[#2A4B8D] text-white text-[14px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" aria-hidden="true" />
            <span>{isEn ? 'Sign in with Google' : 'تسجيل الدخول بحساب Google'}</span>
          </button>
        </div>
      ) : (
        <>
          {/* Profile Identity Strip */}
          <div className="rounded-xs border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-900 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              {currentUser.photoURL ? (
                <img
                  src={currentUser.photoURL}
                  alt={currentUser.displayName || 'Contributor'}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-full border border-[#C8CCD1] dark:border-slate-700 object-cover shrink-0"
                />
              ) : (
                <div className="w-12 h-12 rounded-full bg-[#EAF3FF] dark:bg-slate-800 text-[#3366CC] dark:text-blue-400 flex items-center justify-center font-bold text-lg shrink-0">
                  {(currentUser.displayName || 'U').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-[16.5px] font-bold text-[#202122] dark:text-slate-100 truncate">
                  {currentUser.displayName || activeMemberName}
                </h2>
                <p className="text-[12.5px] text-[#54595D] dark:text-slate-400 truncate">
                  {currentUser.email || ''}{' '}
                  {isModerator
                    ? isEn
                      ? '· Editorial Reviewer'
                      : '· مشرف ومراجع تحريري'
                    : isEn
                      ? '· Community Contributor'
                      : '· مساهم في الموسوعة'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-5 text-center border-t sm:border-t-0 pt-3 sm:pt-0 border-[#EAECF0] dark:border-slate-800 w-full sm:w-auto justify-around sm:justify-end">
              <div>
                <div className="font-mono-tabular text-[20px] font-bold text-[#3366CC] dark:text-blue-400">
                  {stats.uniqueArticles}
                </div>
                <div className="text-[11.5px] text-[#54595D] dark:text-slate-400">
                  {isEn ? 'Articles' : 'مقالات'}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-[20px] font-bold text-[#14866d] dark:text-emerald-400">
                  {stats.approved}
                </div>
                <div className="text-[11.5px] text-[#54595D] dark:text-slate-400">
                  {isEn ? 'Approved' : 'معتمد'}
                </div>
              </div>
              <div>
                <div className="font-mono-tabular text-[20px] font-bold text-[#b45309] dark:text-amber-400">
                  {stats.pending}
                </div>
                <div className="text-[11.5px] text-[#54595D] dark:text-slate-400">
                  {isEn ? 'Pending' : 'قيد المراجعة'}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Recharts "My Contributions" Analytics Panel */}
          <MyContributionsChartsPanel
            contributions={myContributions}
            articles={articles}
            activeStatusFilter={statusFilter}
            onSelectStatusFilter={setStatusFilter}
            onSelectArticle={onSelectArticle}
            onProposeNewArticle={onProposeNewArticle}
          />

          {/* Detailed Submissions & Revisions Log */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <h3 className="text-[15px] font-bold text-[#202122] dark:text-slate-100">
                {isEn ? 'Submitted Revisions & Proposals' : 'سجل التعديلات والمقترحات المرسلة'}{' '}
                <span className="font-mono-tabular text-xs font-medium text-[#54595d] dark:text-slate-400">
                  ({filteredContributions.length})
                </span>
              </h3>

              {myContributions.length > 0 && (
                <div
                  role="tablist"
                  aria-label={isEn ? 'Filter contributions by status' : 'تصفية المساهمات حسب الحالة'}
                  className="inline-flex items-center gap-0.5 p-0.5 bg-[#f8f9fa] dark:bg-slate-800 border border-[#c8ccd1] dark:border-slate-700 rounded-xs overflow-x-auto no-scrollbar"
                >
                  {(
                    [
                      { id: 'all', ar: `الكل (${stats.total})`, en: `All (${stats.total})` },
                      {
                        id: 'approved',
                        ar: `معتمد (${stats.approved})`,
                        en: `Approved (${stats.approved})`
                      },
                      {
                        id: 'pending',
                        ar: `معلق (${stats.pending})`,
                        en: `Pending (${stats.pending})`
                      },
                      ...(stats.rejected > 0
                        ? [
                            {
                              id: 'rejected' as const,
                              ar: `مرفوض (${stats.rejected})`,
                              en: `Rejected (${stats.rejected})`
                            }
                          ]
                        : [])
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={statusFilter === tab.id}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`px-2.5 py-1 text-[11.5px] font-semibold rounded-xs transition cursor-pointer whitespace-nowrap font-mono-tabular ${
                        statusFilter === tab.id
                          ? 'bg-[#3366cc] text-white'
                          : 'text-[#202122] dark:text-slate-200 hover:bg-white dark:hover:bg-slate-700'
                      }`}
                    >
                      {isEn ? tab.en : tab.ar}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {filteredContributions.length === 0 ? (
              <div className="rounded-xs border border-[#EAECF0] dark:border-slate-800 bg-[#F8F9FA] dark:bg-slate-900/50 p-6 text-center space-y-2.5">
                <FileEdit className="w-7 h-7 text-[#A2A9B1] mx-auto" aria-hidden="true" />
                <p className="text-[14px] font-semibold text-[#202122] dark:text-slate-100">
                  {myContributions.length === 0
                    ? isEn
                      ? 'You have not submitted any edits or new articles yet.'
                      : 'لم تُرسل أي تعديلات أو مقالات مقترحة بعد.'
                    : isEn
                      ? 'No contributions match the selected status filter.'
                      : 'لا توجد مساهمات مطابقة للحالة المحددة حالياً.'}
                </p>
                <p className="text-[13px] text-[#54595D] dark:text-slate-400">
                  {myContributions.length === 0
                    ? isEn
                      ? 'Open any article and click "Edit", or propose a brand-new documented topic.'
                      : 'يمكنك فتح أي مقالة والنقر على «تعديل»، أو اقتراح موضوع موثّق جديد للموسوعة.'
                    : isEn
                      ? 'Select "All" above to view your complete contribution history.'
                      : 'اختر «الكل» أعلاه لعرض سجل مساهماتك الكامل.'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EAECF0] dark:divide-slate-800 rounded-xs border border-[#C8CCD1] dark:border-slate-700 bg-white dark:bg-slate-900">
                {filteredContributions.map((rev) => {
                  const statusLabel =
                    rev.status === 'approved'
                      ? isEn
                        ? 'Approved'
                        : 'معتمد ومنشور'
                      : rev.status === 'rejected'
                        ? isEn
                          ? 'Returned / Rejected'
                          : 'مرفوض مع ملاحظة'
                        : isEn
                          ? 'Pending Review'
                          : 'قيد المراجعة';

                  const StatusIcon =
                    rev.status === 'approved'
                      ? CheckCircle2
                      : rev.status === 'rejected'
                        ? XCircle
                        : Clock;

                  const statusColor =
                    rev.status === 'approved'
                      ? 'text-[#14866d] dark:text-emerald-400'
                      : rev.status === 'rejected'
                        ? 'text-red-700 dark:text-red-400'
                        : 'text-[#b45309] dark:text-amber-400';

                  return (
                    <div key={rev.id} className="p-4 sm:p-5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2 min-w-0 text-[12px]">
                          <span className={`inline-flex items-center gap-1.5 font-semibold ${statusColor}`}>
                            <StatusIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{statusLabel}</span>
                          </span>
                          <span className="text-[#C8CCD1] dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#54595D] dark:text-slate-400">
                            {rev.type === 'new_article'
                              ? isEn
                                ? 'New Article Proposal'
                                : 'مقترح مقالة جديدة'
                              : isEn
                                ? 'Article Edit'
                                : 'تعديل مقالة'}
                          </span>
                          <span className="text-[#C8CCD1] dark:text-slate-700" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-[#54595D] dark:text-slate-400">
                            {translatePortalLabel(rev.portal, lang)}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-[12px] text-[#54595D] dark:text-slate-400">
                          {rev.submittedAt}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectArticle(rev.articleId)}
                          className="wiki-title text-[16px] font-bold text-[#3366CC] dark:text-blue-400 hover:underline text-start cursor-pointer"
                        >
                          {rev.articleName}
                        </button>
                      </div>

                      {rev.summary && (
                        <p className="text-[13px] text-[#3B3E42] dark:text-slate-300 leading-relaxed">
                          {rev.summary}
                        </p>
                      )}

                      {rev.rejectionReason && (
                        <div className="rounded-xs border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-[12.5px] text-red-900 dark:text-red-200">
                          <strong>{isEn ? 'Reviewer note: ' : 'ملاحظة المراجع: '}</strong>
                          {rev.rejectionReason}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
