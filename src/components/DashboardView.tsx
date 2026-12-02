import React, { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FilePlus2,
  Film,
  FolderTree,
  GitPullRequest,
  Image as ImageIcon,
  Lock,
  MapPin,
  Network,
  Plus,
  Quote,
  RotateCcw,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Trash2,
  Upload,
  UserCheck,
  UserCog,
  Users,
  XCircle
} from 'lucide-react';
import {
  AccentTone,
  Article,
  ArticleMetricRecord,
  ArticleSnapshot,
  HeritageQuote,
  HeritageQuoteTheme,
  MEDIA_SUBCATEGORIES,
  MediaGalleryItem,
  MediaSubcategory,
  MediaType,
  MemberAccount,
  PendingRevision,
  PortalTaxonomyRecord,
  ProtectionLevel,
  RegisteredUserRecord,
  SystemSettings,
  TaxonomyCategoryKind,
  UserAccountRole,
  UserAccountStatus,
  WIKI_PORTALS,
  WikiPortal,
  evaluateArticleStubStatus
} from '../types/encyclopedia';
import { buildDiffComparison } from '../utils/diff';
import { isPlacePortalArticle, resolvePlaceGeoProfile } from '../utils/placeGeoClassifier';
import { extractYoutubeId, sanitizeImageUrl, validateMediaUrl } from '../utils/storage';
import { AdminAiArticleAgentPanel } from './AdminAiArticleAgentPanel';
import { AdminAnalyticsPanel } from './AdminAnalyticsPanel';
import { AdminPortalTaxonomyPanel } from './AdminPortalTaxonomyPanel';
import { AdminQuotesPanel } from './AdminQuotesPanel';
import { ArticleViewsChart } from './ArticleViewsChart';
import { PortraitMedallion, SmartExternalImage } from './PortraitMedallion';
import { SitemapView } from './SitemapView';

type AdminSection =
  | 'overview'
  | 'ai-agent'
  | 'contributions'
  | 'taxonomy'
  | 'pages'
  | 'media'
  | 'quotes'
  | 'sitemap'
  | 'accounts'
  | 'settings';

interface DashboardViewProps {
  articles: Article[];
  articleMetrics: Record<string, ArticleMetricRecord>;
  heritageQuotes: HeritageQuote[];
  portalTaxonomy: Partial<Record<WikiPortal, PortalTaxonomyRecord>>;
  pendingRevisions: PendingRevision[];
  reviewLog: PendingRevision[];
  members: MemberAccount[];
  registeredUsers?: RegisteredUserRecord[];
  activeMemberName: string;
  adminEmail?: string | null;
  onSignOut?: () => void;
  settings: SystemSettings;
  onExitAdmin: () => void;
  onChangeActiveMember: (name: string) => void;
  onAddMember: (payload: {
    name: string;
    roleTitle: string;
    specialty: string;
  }) => void;
  onToggleMemberStatus: (memberId: string) => void;
  onRemoveMember: (memberId: string) => void;
  onToggleRegisteredUserStatus?: (uid: string, nextStatus: UserAccountStatus) => void;
  onChangeRegisteredUserRole?: (uid: string, nextRole: UserAccountRole) => void;
  onOpenArticle: (articleId: string) => void;
  onOpenPageControl: (articleId: string) => void;
  onToggleArticleStub: (articleId: string, nextIsStub: boolean) => void;
  onOpenNewArticle: () => void;
  onApproveRevision: (revisionId: string) => void;
  onRejectRevision: (revisionId: string, reason: string) => void;
  onUpdateSettings: (next: SystemSettings) => void;
  onSaveHeritageQuote: (payload: {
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
  onPinHeritageQuote: (quoteId: string, pin: boolean) => Promise<void> | void;
  onToggleHeritageQuoteActive: (quoteId: string, isActive: boolean) => Promise<void> | void;
  onDeleteHeritageQuote: (quoteId: string) => Promise<void> | void;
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
  onExportJson: () => void;
  onImportJson: (rawText: string) => void;
  onResetDefaults: () => void;
  mediaGalleryItems?: MediaGalleryItem[];
  onSaveMediaItem?: (item: Omit<MediaGalleryItem, 'id'> & { id?: string }) => Promise<void> | void;
  onDeleteMediaItem?: (mediaId: string) => Promise<void> | void;
  getAuthToken: () => Promise<string | null>;
  onPublishGeneratedArticle: (payload: {
    snapshot: ArticleSnapshot;
    author: string;
    accentTone: AccentTone;
    designatedApprovers: string[];
    protectionLevel: ProtectionLevel;
    publishDirectly: boolean;
  }) => Promise<void> | void;
  onOpenDirectoryFromAdmin?: () => void;
  onOpenSearchFromAdmin?: () => void;
  onNavigateAboutFromAdmin?: () => void;
  onNavigateLegalFromAdmin?: () => void;
  onSelectPortalFromAdmin?: (portal: WikiPortal) => void;
}

const PROTECTION_LABELS: Record<ProtectionLevel, string> = {
  'semi-protected': 'محمية جزئياً',
  'strict-review': 'مراجعة مشددة',
  open: 'مفتوحة'
};

export function DashboardView({
  articles,
  articleMetrics,
  heritageQuotes,
  portalTaxonomy,
  pendingRevisions,
  reviewLog,
  members,
  registeredUsers = [],
  activeMemberName,
  adminEmail,
  onSignOut,
  settings,
  onExitAdmin,
  onChangeActiveMember,
  onAddMember,
  onToggleMemberStatus,
  onRemoveMember,
  onToggleRegisteredUserStatus,
  onChangeRegisteredUserRole,
  onOpenArticle,
  onOpenPageControl,
  onToggleArticleStub,
  onOpenNewArticle,
  onApproveRevision,
  onRejectRevision,
  onUpdateSettings,
  onSaveHeritageQuote,
  onPinHeritageQuote,
  onToggleHeritageQuoteActive,
  onDeleteHeritageQuote,
  onLinkCategoryToPortal,
  onUnlinkCategoryFromPortal,
  onExportJson,
  onImportJson,
  onResetDefaults,
  mediaGalleryItems = [],
  onSaveMediaItem,
  onDeleteMediaItem,
  getAuthToken,
  onPublishGeneratedArticle,
  onOpenDirectoryFromAdmin,
  onOpenSearchFromAdmin,
  onNavigateAboutFromAdmin,
  onNavigateLegalFromAdmin,
  onSelectPortalFromAdmin
}: DashboardViewProps) {
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [selectedRevisionId, setSelectedRevisionId] = useState<string | null>(
    pendingRevisions[0]?.id ?? null
  );
  const [portalFilter, setPortalFilter] = useState<string>('الكل');
  const [stubFilter, setStubFilter] = useState<'all' | 'stub' | 'complete'>('all');
  const [selectedChartArticleId, setSelectedChartArticleId] = useState<string>(
    articles[0]?.id ?? ''
  );
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reasonError, setReasonError] = useState('');

  const selectedChartArticle = useMemo(() => {
    if (articles.length === 0) return null;
    const found = articles.find((a) => a.id === selectedChartArticleId);
    if (found) return found;
    return (
      [...articles].sort(
        (a, b) =>
          (articleMetrics[b.id]?.totalViews ?? 0) - (articleMetrics[a.id]?.totalViews ?? 0)
      )[0] ?? articles[0]
    );
  }, [articles, selectedChartArticleId, articleMetrics]);

  // Account creation form
  const [newAccName, setNewAccName] = useState('');
  const [newAccRole, setNewAccRole] = useState('عضو مراجع');
  const [newAccSpecialty, setNewAccSpecialty] = useState('');
  const [userSearchQuery, setUserSearchQuery] = useState('');

  const filteredRegisteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase();
    if (!q) return registeredUsers;
    return registeredUsers.filter(
      (u) =>
        u.displayName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
    );
  }, [registeredUsers, userSearchQuery]);

  // System settings form
  const [formSettings, setFormSettings] = useState<SystemSettings>(settings);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Media gallery admin form
  const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaType, setMediaType] = useState<MediaType>('image');
  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaSubcategory, setMediaSubcategory] = useState<MediaSubcategory>(
    'صور تاريخية ووثائقية'
  );
  const [mediaArticleId, setMediaArticleId] = useState('');
  const [mediaSource, setMediaSource] = useState('');
  const [mediaDate, setMediaDate] = useState('');
  const [mediaDesc, setMediaDesc] = useState('');
  const [mediaError, setMediaError] = useState('');

  const figuresCount = useMemo(
    () => articles.filter((a) => a.portal === 'الشخصيات والأعلام').length,
    [articles]
  );

  const martyrsCount = useMemo(
    () => articles.filter((a) => a.portal === 'بوابة الشهداء').length,
    [articles]
  );

  // Latest edits across all articles + reviewLog
  const latestEdits = useMemo(() => {
    const historyEvents = articles.flatMap((art) =>
      art.history.map((rev) => ({
        id: `${art.id}-${rev.id}`,
        articleId: art.id,
        articleName: art.name,
        portal: art.portal,
        author: rev.author,
        approver: rev.approver ?? 'هيئة التحرير',
        summary: rev.summary,
        timestamp: rev.timestamp,
        status: rev.status ?? 'approved'
      }))
    );
    return historyEvents
      .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
      .slice(0, 8);
  }, [articles]);

  const activeRevision = useMemo(() => {
    if (pendingRevisions.length === 0) return null;
    return (
      pendingRevisions.find((r) => r.id === selectedRevisionId) ?? pendingRevisions[0]
    );
  }, [pendingRevisions, selectedRevisionId]);

  const diffItems = useMemo(() => {
    if (!activeRevision) return [];
    return buildDiffComparison(
      activeRevision.originalData,
      activeRevision.proposedData
    ).filter((d) => d.hasChanges);
  }, [activeRevision]);

  const stubEvalMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof evaluateArticleStubStatus>>();
    articles.forEach((a) => map.set(a.id, evaluateArticleStubStatus(a)));
    return map;
  }, [articles]);

  const stubArticlesCount = useMemo(
    () => articles.filter((a) => stubEvalMap.get(a.id)?.isStub).length,
    [articles, stubEvalMap]
  );

  const completeArticlesCount = articles.length - stubArticlesCount;

  const filteredPages = useMemo(() => {
    return articles.filter((a) => {
      if (portalFilter !== 'الكل' && a.portal !== portalFilter) return false;
      const isStub = stubEvalMap.get(a.id)?.isStub ?? false;
      if (stubFilter === 'stub' && !isStub) return false;
      if (stubFilter === 'complete' && isStub) return false;
      return true;
    });
  }, [articles, portalFilter, stubFilter, stubEvalMap]);

  const handleConfirmReject = (revId: string) => {
    const trimmed = rejectionReason.trim();
    if (!trimmed) {
      setReasonError('يرجى كتابة سبب واضح للرفض.');
      return;
    }
    onRejectRevision(revId, trimmed);
    setRejectingId(null);
    setRejectionReason('');
    setReasonError('');
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccName.trim()) return;
    onAddMember({
      name: newAccName.trim(),
      roleTitle: newAccRole,
      specialty: newAccSpecialty.trim() || 'التوثيق العام'
    });
    setNewAccName('');
    setNewAccSpecialty('');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onImportJson(reader.result);
      }
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const proposedImgUrl = activeRevision
    ? sanitizeImageUrl(activeRevision.proposedData.imageUrl)
    : '';

  return (
    <div className="min-h-screen flex flex-col bg-[#f8f9fa] text-[#202122]">
      {/* الشريط العلوي الإداري الخاص برابط /admin */}
      <header className="sticky top-0 z-40 bg-white border-b border-[#a2a9b1] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded bg-[#3366cc] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="font-editorial text-xl font-bold text-[#202122] leading-tight">
              لوحة إدارة {settings.siteName}
            </div>
            <div className="text-[11px] text-[#54595d] font-mono-tabular">
              /admin · الإدارة المركزية وإشراف الأعضاء
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 text-xs bg-[#f8f9fa] border border-[#eaecf0] rounded px-2.5 py-1">
            <span className="text-[#54595d]">الحساب النشط:</span>
            <select
              value={activeMemberName}
              onChange={(e) => onChangeActiveMember(e.target.value)}
              aria-label="تبديل حساب المشرف النشط"
              className="bg-transparent font-bold text-[#202122] focus:outline-none"
            >
              {members
                .filter((m) => m.status === 'active')
                .map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
            </select>
          </div>

          {adminEmail && (
            <span className="hidden lg:inline text-[11px] font-mono-tabular text-[#54595d]" dir="ltr">
              {adminEmail}
            </span>
          )}

          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="px-3 py-1.5 bg-white hover:bg-red-50 text-[#d33] border border-[#a2a9b1] text-xs font-bold rounded cursor-pointer"
            >
              تسجيل الخروج
            </button>
          )}

          <button
            type="button"
            onClick={onExitAdmin}
            className="px-3.5 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] text-xs font-bold rounded inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>العودة إلى الموسوعة</span>
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1440px] w-full mx-auto flex flex-col lg:flex-row">
        {/* الواجهة الجانبية للتنقل السريع (Admin Quick Navigation Sidebar) */}
        <aside className="w-full lg:w-64 bg-white border-b lg:border-b-0 lg:border-l border-[#eaecf0] p-4 shrink-0 space-y-6">
          <nav aria-label="تنقل لوحة الإدارة" className="space-y-1 text-xs">
            <div className="text-[11px] font-bold text-[#54595d] px-2 pb-1.5 border-b border-[#eaecf0] mb-2">
              التنقل الإداري السريع
            </div>

            <button
              type="button"
              onClick={() => setActiveSection('overview')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'overview'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4" aria-hidden="true" />
                <span>إحصائيات الموسوعة</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('ai-agent')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'ai-agent'
                  ? 'bg-[#1a365d] text-white font-bold shadow-xs'
                  : 'text-[#1a365d] bg-[#eaf3ff]/70 hover:bg-[#eaf3ff] border border-[#c8d8f5] font-semibold'
              }`}
            >
              <span className="flex items-center gap-2">
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                <span>وكيل التوليد الذكي</span>
              </span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-xs font-bold ${
                  activeSection === 'ai-agent'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#3366cc] text-white'
                }`}
              >
                AI
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('contributions')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'contributions'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <GitPullRequest className="w-4 h-4" aria-hidden="true" />
                <span>مراجعة المساهمات</span>
              </span>
              {pendingRevisions.length > 0 && (
                <span
                  className={`font-mono-tabular px-1.5 py-0.5 rounded-xs text-[11px] ${
                    activeSection === 'contributions'
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 text-amber-900 font-bold'
                  }`}
                >
                  {pendingRevisions.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('taxonomy')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'taxonomy'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <FolderTree className="w-4 h-4" aria-hidden="true" />
                <span>البوابات والتصنيفات</span>
              </span>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {WIKI_PORTALS.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveSection('pages');
              }}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'pages' && stubFilter !== 'stub'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>الصفحات والبوابات</span>
              </span>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {articles.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setStubFilter('stub');
                setPortalFilter('الكل');
                setActiveSection('pages');
              }}
              className={`w-full text-right px-3 py-2 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'pages' && stubFilter === 'stub'
                  ? 'bg-[#ac6600] text-white font-bold'
                  : 'text-[#613900] bg-amber-50/70 hover:bg-amber-100/80 border border-amber-200/80'
              }`}
            >
              <span className="flex items-center gap-2">
                <Sprout className="w-4 h-4" aria-hidden="true" />
                <span>مقالات البذرة</span>
              </span>
              <span
                className={`font-mono-tabular px-1.5 py-0.5 rounded-xs text-[11px] ${
                  activeSection === 'pages' && stubFilter === 'stub'
                    ? 'bg-white/20 text-white'
                    : 'bg-amber-200/80 text-amber-950 font-bold'
                }`}
              >
                {stubArticlesCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('media')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'media'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Film className="w-4 h-4" aria-hidden="true" />
                <span>الفيديو والصور</span>
              </span>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {mediaGalleryItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('quotes')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'quotes'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Quote className="w-4 h-4" aria-hidden="true" />
                <span>اقتباس اليوم</span>
              </span>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {heritageQuotes.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('sitemap')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'sitemap'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Network className="w-4 h-4" aria-hidden="true" />
                <span>خريطة الموقع والأرشفة</span>
              </span>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {articles.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('accounts')}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'accounts'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <UserCog className="w-4 h-4" aria-hidden="true" />
                <span>إدارة الحسابات</span>
              </span>
              <span className="font-mono-tabular text-[11px] opacity-80">
                {members.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                setFormSettings(settings);
                setActiveSection('settings');
              }}
              className={`w-full text-right px-3 py-2.5 rounded flex items-center justify-between gap-2 transition cursor-pointer ${
                activeSection === 'settings'
                  ? 'bg-[#3366cc] text-white font-bold'
                  : 'text-[#202122] hover:bg-[#f8f9fa]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Settings className="w-4 h-4" aria-hidden="true" />
                <span>إعدادات النظام العام</span>
              </span>
            </button>
          </nav>

          {/* اختصارات سريعة */}
          <div className="pt-4 border-t border-[#eaecf0] space-y-2 text-xs">
            <button
              type="button"
              onClick={onOpenNewArticle}
              className="w-full px-3 py-2 bg-[#14866d] hover:bg-emerald-800 text-white font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" aria-hidden="true" />
              <span>إنشاء صفحة جديدة</span>
            </button>
          </div>
        </aside>

        {/* منطقة العمل الإدارية الرئيسية */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          {/* 1. نظرة عامة وإحصائيات الموسوعة */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="wiki-title text-3xl font-bold text-[#202122]">
                    إحصائيات الموسوعة والنشاط العام
                  </h1>
                  <p className="text-xs text-[#54595d] mt-1">
                    ملخص فوري لعدد الأعلام والمقالات، المساهمات المعلقة تحت الإشراف، وآخر التعديلات المعتمدة.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('ai-agent')}
                  className="px-4 py-2 bg-[#1a365d] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded flex items-center gap-2 shadow-xs cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" aria-hidden="true" />
                  <span>فتح وكيل توليد المقالات والرادار الذكي</span>
                </button>
              </div>

              {/* بطاقات الإحصائيات */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                <div className="bg-white border border-[#a2a9b1] rounded p-4">
                  <div className="text-xs text-[#54595d]">عدد الأعلام والمقالات</div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#202122] mt-1">
                    {articles.length}
                  </div>
                  <div className="text-[11px] text-[#3366cc] mt-1">
                    منها {figuresCount} شخصية وعلم فيلي
                  </div>
                </div>

                <div className="bg-white border border-[#a2a9b1] rounded p-4">
                  <div className="text-xs text-[#54595d]">بوابة الشهداء والوسائط</div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#ba0000] mt-1">
                    {martyrsCount}
                    <span className="text-sm font-normal text-[#54595d] mx-1">/</span>
                    <span className="text-[#3366cc]">{mediaGalleryItems.length}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('media')}
                    className="text-[11px] text-[#3366cc] font-semibold hover:underline mt-1 cursor-pointer"
                  >
                    إدارة معرض الفيديو والصور ←
                  </button>
                </div>

                <div className="bg-[#fef9e7] border border-[#e2c98d] rounded p-4">
                  <div className="text-xs text-[#613900] flex items-center gap-1 font-semibold">
                    <Sprout className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
                    <span>مقالات بذرة (تحتاج إثراءً)</span>
                  </div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#9a5b00] mt-1">
                    {stubArticlesCount}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setStubFilter('stub');
                      setPortalFilter('الكل');
                      setActiveSection('pages');
                    }}
                    className="text-[11px] text-[#9a5b00] font-semibold hover:underline mt-1 cursor-pointer"
                  >
                    تصفية مقالات البذرة ←
                  </button>
                </div>

                <div className="bg-white border border-[#a2a9b1] rounded p-4">
                  <div className="text-xs text-[#54595d]">المساهمات المعلقة</div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#ac6600] mt-1">
                    {pendingRevisions.length}
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSection('contributions')}
                    className="text-[11px] text-[#3366cc] hover:underline mt-1 cursor-pointer"
                  >
                    الانتقال للمراجعة ←
                  </button>
                </div>

                <div className="bg-white border border-[#a2a9b1] rounded p-4">
                  <div className="text-xs text-[#54595d]">آخر التعديلات المسجلة</div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#14866d] mt-1">
                    {latestEdits.length}
                  </div>
                  <div className="text-[11px] text-[#54595d] mt-1">
                    {reviewLog.length} قرار مراجعة في هذه الدورة
                  </div>
                </div>

                <div className="bg-white border border-[#a2a9b1] rounded p-4">
                  <div className="text-xs text-[#54595d]">حسابات المشرفين النشطة</div>
                  <div className="font-mono-tabular text-3xl font-bold text-[#3366cc] mt-1">
                    {members.filter((m) => m.status === 'active').length}
                  </div>
                  <div className="text-[11px] text-[#54595d] mt-1">
                    من أصل {members.length} حساب مسجل
                  </div>
                </div>
              </div>

              {/* لوحة الإحصائيات البصرية التفاعلية (Recharts — أكثر المقالات زيارةً وتفاعلاً خلال الشهر الماضي) */}
              <AdminAnalyticsPanel
                articles={articles}
                articleMetrics={articleMetrics}
                pendingRevisions={pendingRevisions}
                reviewLog={reviewLog}
                onOpenArticle={onOpenArticle}
              />

              {/* رسم بياني للمشاهدات اليومية لكل مقالة خلال آخر 7 أيام (حصرياً في لوحة التحكم) */}
              {selectedChartArticle && (
                <div className="space-y-2.5">
                  <div className="bg-white border border-[#a2a9b1] rounded px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="text-xs font-bold text-[#202122] flex items-center gap-1.5">
                        <BarChart3 className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                        <span>فحص مشاهدات مقالة محددة خلال آخر 7 أيام</span>
                      </div>
                      <p className="text-[11px] text-[#54595d]">
                        اختر أي مقالة من الموسوعة لمتابعة اتجاه مشاهداتها اليومية وفتح معاينتها الإدارية.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="اختيار المقالة لعرض إحصائيات آخر 7 أيام"
                        value={selectedChartArticle.id}
                        onChange={(e) => setSelectedChartArticleId(e.target.value)}
                        className="px-3 py-1.5 bg-[#f8f9fa] border border-[#a2a9b1] rounded text-xs font-semibold text-[#202122] min-w-[220px]"
                      >
                        {articles.map((art) => (
                          <option key={art.id} value={art.id}>
                            {art.name} ({art.portal})
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onOpenArticle(selectedChartArticle.id)}
                        className="px-3 py-1.5 bg-white hover:bg-[#eaf3ff] border border-[#a2a9b1] text-[#3366cc] text-xs font-bold rounded inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>معاينة المقالة والوسم السريع</span>
                      </button>
                    </div>
                  </div>

                  <ArticleViewsChart
                    articleId={selectedChartArticle.id}
                    articleName={selectedChartArticle.name}
                    metric={articleMetrics[selectedChartArticle.id] ?? null}
                  />
                </div>
              )}

              {/* جدولا البوابات والتصنيفات المتجاوران مع السحب والإفلات لربط العناصر */}
              <AdminPortalTaxonomyPanel
                articles={articles}
                portalTaxonomy={portalTaxonomy}
                onLinkCategoryToPortal={onLinkCategoryToPortal}
                onUnlinkCategoryFromPortal={onUnlinkCategoryFromPortal}
                onFilterPagesByPortal={(portal) => {
                  setPortalFilter(portal);
                  setStubFilter('all');
                  setActiveSection('pages');
                }}
              />

              {/* توزيع المقالات على البوابات + آخر التعديلات */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-5 bg-white border border-[#a2a9b1] rounded overflow-hidden">
                  <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] font-bold text-sm">
                    توزيع المحتوى حسب البوابات
                  </div>
                  <div className="p-4 space-y-3 text-xs">
                    {WIKI_PORTALS.map((portal) => {
                      const count = articles.filter((a) => a.portal === portal.id).length;
                      const pct = Math.round((count / Math.max(articles.length, 1)) * 100);
                      return (
                        <div key={portal.id} className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-[#202122]">
                              بوابة {portal.shortLabel}
                            </span>
                            <span className="font-mono-tabular text-[#54595d]">
                              {count} ({pct}%)
                            </span>
                          </div>
                          <div className="w-full h-2 bg-[#eaecf0] rounded-xs overflow-hidden">
                            <div
                              className="h-full bg-[#3366cc]"
                              style={{ width: `${Math.max(pct, 4)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="lg:col-span-7 bg-white border border-[#a2a9b1] rounded overflow-hidden">
                  <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] flex items-center justify-between">
                    <span className="font-bold text-sm flex items-center gap-2">
                      <Activity className="w-4 h-4 text-[#14866d]" aria-hidden="true" />
                      <span>آخر التعديلات المعتمدة في الموسوعة</span>
                    </span>
                  </div>
                  <div className="divide-y divide-[#eaecf0] text-xs">
                    {latestEdits.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#f8f9fa]"
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenArticle(ev.articleId)}
                              className="font-bold text-[#3366cc] hover:underline cursor-pointer"
                            >
                              {ev.articleName}
                            </button>
                            <span className="text-[#a2a9b1]">·</span>
                            <span className="text-[#54595d]">{ev.portal}</span>
                          </div>
                          <div className="text-[#202122]">{ev.summary}</div>
                          <div className="text-[11px] text-[#54595d]">
                            بواسطة: <strong>{ev.author}</strong> · اعتُمِد من:{' '}
                            <strong>{ev.approver}</strong>
                          </div>
                        </div>
                        <span className="font-mono-tabular text-[11px] text-[#54595d] shrink-0">
                          {ev.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 2. مراجعة المساهمات المعلقة تحت إشراف الأعضاء */}
          {activeSection === 'contributions' && (
            <div className="space-y-6">
              <div>
                <h1 className="wiki-title text-3xl font-bold text-[#202122]">
                  مراجعة المساهمات وطلبات التسجيل
                </h1>
                <p className="text-xs text-[#54595d] mt-1">
                  فحص الفروقات على مستوى الكلمات وتأكيد الموافقة أو الرفض باسم العضو المشرف النشط ({activeMemberName}).
                </p>
              </div>

              <section className="border border-amber-300 rounded overflow-hidden bg-white">
                <div className="bg-amber-50 px-4 py-3 border-b border-amber-200 flex items-center justify-between text-xs">
                  <span className="font-bold text-amber-950 flex items-center gap-2">
                    <Clock className="w-4 h-4 text-amber-700" aria-hidden="true" />
                    <span>قائمة الانتظار ({pendingRevisions.length})</span>
                  </span>
                  <span className="text-emerald-900 font-semibold">
                    العضو المراجع: {activeMemberName}
                  </span>
                </div>

                {pendingRevisions.length === 0 ? (
                  <div className="p-10 text-center space-y-2">
                    <CheckCircle2 className="w-8 h-8 text-[#14866d] mx-auto" />
                    <div className="font-bold text-sm">لا توجد مساهمات معلقة حالياً</div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-12">
                    <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-l border-[#eaecf0] divide-y divide-[#eaecf0] max-h-[540px] overflow-y-auto">
                      {pendingRevisions.map((rev) => (
                        <button
                          key={rev.id}
                          type="button"
                          onClick={() => {
                            setSelectedRevisionId(rev.id);
                            setRejectingId(null);
                            setReasonError('');
                          }}
                          className={`w-full text-right p-3.5 transition cursor-pointer block ${
                            activeRevision?.id === rev.id
                              ? 'bg-[#eaf3ff]'
                              : 'hover:bg-[#f8f9fa]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[11px]">
                            <span
                              className={`font-bold ${
                                rev.type === 'new_article'
                                  ? 'text-[#3366cc]'
                                  : 'text-[#ac6600]'
                              }`}
                            >
                              {rev.type === 'new_article' ? 'تسجيل صفحة جديدة' : 'تعديل مقترح'}
                            </span>
                            <span className="font-mono-tabular text-[#54595d]">
                              {rev.submittedAt}
                            </span>
                          </div>
                          <div className="font-editorial text-lg font-bold text-[#202122] mt-1">
                            {rev.articleName}
                          </div>
                          <p className="text-xs text-[#54595d] line-clamp-2 mt-0.5">
                            {rev.summary}
                          </p>
                          <div className="text-[11px] text-[#54595d] mt-1">
                            المساهم: <strong>{rev.author}</strong>
                          </div>
                        </button>
                      ))}
                    </div>

                    {activeRevision && (
                      <div className="lg:col-span-8 p-4 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#eaecf0] pb-3">
                          <div>
                            <h2 className="font-editorial text-2xl font-bold text-[#202122]">
                              {activeRevision.articleName}
                            </h2>
                            <div className="text-xs text-[#54595d] mt-1">
                              المساهم: <strong>{activeRevision.author}</strong> ·{' '}
                              {activeRevision.summary}
                            </div>
                          </div>
                          {activeRevision.type === 'edit' && (
                            <button
                              type="button"
                              onClick={() => onOpenArticle(activeRevision.articleId)}
                              className="text-xs text-[#3366cc] hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <span>عرض الصفحة</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>

                        {proposedImgUrl && (
                          <div className="bg-[#f8f9fa] border border-[#eaecf0] rounded p-3 flex items-center gap-3">
                            <div className="w-16 h-16 rounded border border-[#a2a9b1] bg-white overflow-hidden flex items-center justify-center shrink-0">
                              <SmartExternalImage
                                imageUrl={proposedImgUrl}
                                alt="معاينة الصورة المقترحة"
                                className="w-full h-full object-cover block"
                                fallback={
                                  <span className="text-[10px] text-[#54595d] text-center px-1">
                                    تعذر العرض
                                  </span>
                                }
                              />
                            </div>
                            <div className="text-xs min-w-0">
                              <div className="font-bold">صورة مرفقة عبر رابط:</div>
                              <div className="text-[#54595d] truncate font-mono-tabular" dir="ltr">
                                {proposedImgUrl}
                              </div>
                            </div>
                          </div>
                        )}

                        <div className="space-y-3 max-h-[340px] overflow-y-auto">
                          {diffItems.map((item) => (
                            <div
                              key={item.key}
                              className="border border-[#eaecf0] rounded p-3 bg-[#f8f9fa] space-y-1.5"
                            >
                              <div className="text-xs font-bold text-[#3366cc]">{item.label}</div>
                              <div className="text-xs leading-relaxed whitespace-pre-wrap bg-white p-2.5 rounded border border-[#eaecf0]">
                                {item.tokens.map((tok, idx) =>
                                  tok.type === 'added' ? (
                                    <ins key={idx} className="diff-ins">
                                      {tok.text}
                                    </ins>
                                  ) : tok.type === 'removed' ? (
                                    <del key={idx} className="diff-del">
                                      {tok.text}
                                    </del>
                                  ) : (
                                    <span key={idx}>{tok.text}</span>
                                  )
                                )}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="pt-3 border-t border-[#eaecf0] space-y-3">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setRejectingId(
                                  rejectingId === activeRevision.id ? null : activeRevision.id
                                );
                                setReasonError('');
                              }}
                              className="px-3.5 py-1.5 bg-white hover:bg-red-50 text-[#d33] border border-red-300 font-bold text-xs rounded flex items-center gap-1.5 cursor-pointer"
                            >
                              <XCircle className="w-4 h-4" />
                              <span>رفض المساهمة</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onApproveRevision(activeRevision.id)}
                              className="px-4 py-1.5 bg-[#14866d] hover:bg-emerald-800 text-white font-bold text-xs rounded flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {activeRevision.type === 'new_article'
                                  ? 'تأكيد الموافقة وإنشاء الصفحة'
                                  : 'تأكيد الموافقة ونشر التعديل'}
                              </span>
                            </button>
                          </div>

                          {rejectingId === activeRevision.id && (
                            <div className="bg-red-50/50 border border-red-200 rounded p-3 space-y-2 text-xs">
                              <textarea
                                rows={2}
                                value={rejectionReason}
                                onChange={(e) => {
                                  setRejectionReason(e.target.value);
                                  if (reasonError) setReasonError('');
                                }}
                                placeholder="اكتب سبب الرفض ليظهر في السجل..."
                                className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
                              />
                              {reasonError && (
                                <p className="text-[#d33] flex items-center gap-1">
                                  <AlertCircle className="w-3.5 h-3.5" />
                                  <span>{reasonError}</span>
                                </p>
                              )}
                              <div className="flex justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setRejectingId(null)}
                                  className="px-3 py-1 text-[#54595d] cursor-pointer"
                                >
                                  إلغاء
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleConfirmReject(activeRevision.id)}
                                  className="px-3.5 py-1 bg-[#d33] text-white font-bold rounded cursor-pointer"
                                >
                                  تأكيد الرفض
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </section>

              {reviewLog.length > 0 && (
                <section className="bg-white border border-[#a2a9b1] rounded overflow-hidden">
                  <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] font-bold text-sm">
                    سجل القرارات السابقة ({reviewLog.length})
                  </div>
                  <div className="divide-y divide-[#eaecf0] text-xs">
                    {reviewLog.map((item) => (
                      <div key={item.id} className="p-3.5 flex flex-wrap justify-between gap-2">
                        <div>
                          <span
                            className={`font-bold ${
                              item.status === 'approved' ? 'text-[#14866d]' : 'text-[#d33]'
                            }`}
                          >
                            {item.status === 'approved' ? 'معتمد' : 'مرفوض'}
                          </span>{' '}
                          — <strong>{item.articleName}</strong> ({item.summary})
                          {item.rejectionReason && (
                            <div className="text-[#d33] mt-0.5">
                              سبب الرفض: {item.rejectionReason}
                            </div>
                          )}
                        </div>
                        <div className="font-mono-tabular text-[#54595d]">
                          {item.reviewedBy} · {item.reviewedAt}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* 2.5 إدارة البوابات والتصنيفات الرئيسية والفرعية (سحب وإفلات) */}
          {activeSection === 'taxonomy' && (
            <div className="space-y-5">
              <div>
                <h1 className="wiki-title text-3xl font-bold text-[#202122]">
                  إدارة البوابات والتصنيفات
                </h1>
                <p className="text-xs text-[#54595d] mt-1">
                  عرض شامل للبوابات وما يندرج تحتها من تصنيفات رئيسية وفرعية في جدولين متجاورين مع دعم السحب والإفلات المباشر لربط العناصر وحفظها في قاعدة البيانات.
                </p>
              </div>

              <AdminPortalTaxonomyPanel
                articles={articles}
                portalTaxonomy={portalTaxonomy}
                onLinkCategoryToPortal={onLinkCategoryToPortal}
                onUnlinkCategoryFromPortal={onUnlinkCategoryFromPortal}
                onFilterPagesByPortal={(portal) => {
                  setPortalFilter(portal);
                  setStubFilter('all');
                  setActiveSection('pages');
                }}
              />
            </div>
          )}

          {/* 3. إدارة الصفحات والبوابات */}
          {activeSection === 'pages' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="wiki-title text-3xl font-bold text-[#202122]">
                    إدارة الصفحات والبوابات
                  </h1>
                  <p className="text-xs text-[#54595d] mt-1">
                    لكل صفحة مسجلة في ويكي فيلي لوحة تحكم مستقلة لإدارة صورتها، مشرفيها، ومستوى حمايتها.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* فلتر وسم البذرة وحالة الاكتمال */}
                  <div
                    role="group"
                    aria-label="تصفية حسب وسم البذرة"
                    className="inline-flex items-center bg-white border border-[#a2a9b1] rounded overflow-hidden text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => setStubFilter('all')}
                      className={`px-3 py-2 font-medium transition cursor-pointer ${
                        stubFilter === 'all'
                          ? 'bg-[#3366cc] text-white font-bold'
                          : 'text-[#202122] hover:bg-[#f8f9fa]'
                      }`}
                    >
                      الكل ({articles.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setStubFilter('stub')}
                      className={`px-3 py-2 font-medium border-r border-[#eaecf0] inline-flex items-center gap-1 transition cursor-pointer ${
                        stubFilter === 'stub'
                          ? 'bg-[#ac6600] text-white font-bold'
                          : 'text-[#613900] hover:bg-[#fef9e7]'
                      }`}
                    >
                      <Sprout className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>بذرة ({stubArticlesCount})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStubFilter('complete')}
                      className={`px-3 py-2 font-medium border-r border-[#eaecf0] transition cursor-pointer ${
                        stubFilter === 'complete'
                          ? 'bg-[#14866d] text-white font-bold'
                          : 'text-[#14866d] hover:bg-emerald-50'
                      }`}
                    >
                      مكتملة ({completeArticlesCount})
                    </button>
                  </div>

                  <select
                    value={portalFilter}
                    onChange={(e) => setPortalFilter(e.target.value)}
                    aria-label="تصفية حسب البوابة"
                    className="p-2 text-xs bg-white border border-[#a2a9b1] rounded"
                  >
                    <option value="الكل">جميع البوابات ({articles.length})</option>
                    {WIKI_PORTALS.map((p) => (
                      <option key={p.id} value={p.id}>
                        بوابة {p.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {stubFilter === 'stub' && (
                <div className="bg-[#fef9e7] border border-[#e2c98d] rounded-xs p-3 text-xs text-[#613900] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sprout className="w-4 h-4 text-[#ac6600] shrink-0" aria-hidden="true" />
                    <span>
                      يتم عرض <strong>المقالات الموسومة كـ «بذرة»</strong> ({filteredPages.length}{' '}
                      مقالة) — وهي المقالات القصيرة أو غير المكتملة التي يظهر أعلى صفحتها تنبيه يشجع الزوار على إثرائها.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setStubFilter('all')}
                    className="text-[#3366cc] hover:underline font-semibold cursor-pointer"
                  >
                    عرض جميع المقالات
                  </button>
                </div>
              )}

              <div className="bg-white border border-[#a2a9b1] rounded overflow-x-auto">
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#f8f9fa] border-b border-[#eaecf0] text-[#54595d]">
                      <th className="py-2.5 px-4 font-semibold">الصفحة / الشخصية</th>
                      <th className="py-2.5 px-3 font-semibold">البوابة</th>
                      <th className="py-2.5 px-3 font-semibold">الحالة / الوسم</th>
                      <th className="py-2.5 px-3 font-semibold">الحماية</th>
                      <th className="py-2.5 px-3 font-semibold">الأعضاء المشرفون</th>
                      <th className="py-2.5 px-4 font-semibold text-left">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#eaecf0]">
                    {filteredPages.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-[#54595d]">
                          لا توجد مقالات مطابقة لخيارات التصفية الحالية.
                        </td>
                      </tr>
                    ) : (
                      filteredPages.map((art) => {
                        const evalInfo =
                          stubEvalMap.get(art.id) ?? evaluateArticleStubStatus(art);
                        const placeGeo = isPlacePortalArticle(art)
                          ? resolvePlaceGeoProfile(art)
                          : null;
                        return (
                          <tr key={art.id} className="hover:bg-[#f8f9fa]">
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-2.5">
                                <PortraitMedallion
                                  articleId={art.id}
                                  initials={art.initials}
                                  name={art.name}
                                  tone={art.accentTone}
                                  imageUrl={art.imageUrl}
                                  size="sm"
                                />
                                <div className="min-w-0">
                                  <div className="font-editorial text-base font-bold text-[#202122]">
                                    {art.name}
                                  </div>
                                  <div className="text-[11px] text-[#54595d]">{art.field}</div>
                                  {placeGeo && (
                                    <div className="text-[10px] text-[#14866d] mt-0.5 flex flex-wrap items-center gap-1">
                                      <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                                      <span>{placeGeo.historicalAdminDivision}</span>
                                      <span aria-hidden="true" className="text-[#a2a9b1]">
                                        ·
                                      </span>
                                      <span className="text-[#3366cc]">
                                        {placeGeo.historicalEra}
                                      </span>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">{art.portal}</td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              {evalInfo.isStub ? (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-[#fef9e7] border border-[#e2c98d] text-[#8a5300] font-bold text-[11px]">
                                    <Sprout className="w-3 h-3 text-[#ac6600]" aria-hidden="true" />
                                    <span>بذرة</span>
                                  </span>
                                  <div className="text-[10px] text-[#54595d] font-mono-tabular">
                                    {evalInfo.reason === 'manual' ? 'يدوي' : 'تلقائي'} ·{' '}
                                    {evalInfo.wordCount} كلمة
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs bg-emerald-50 border border-emerald-200 text-[#14866d] font-bold text-[11px]">
                                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                                    <span>مكتملة</span>
                                  </span>
                                  <div className="text-[10px] text-[#54595d] font-mono-tabular">
                                    {evalInfo.wordCount} كلمة
                                  </div>
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1">
                                <Lock className="w-3 h-3 text-[#3366cc]" />
                                {PROTECTION_LABELS[art.protectionLevel]}
                              </span>
                            </td>
                            <td className="py-3 px-3 text-[11px] text-[#54595d] max-w-xs">
                              {art.designatedApprovers.join(' · ')}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onToggleArticleStub(art.id, !evalInfo.isStub)}
                                  title={
                                    evalInfo.isStub
                                      ? 'إزالة وسم البذرة واعتماد المقالة كمكتملة'
                                      : 'وسم هذه المقالة كـ «بذرة» تحتاج إثراءً'
                                  }
                                  className={`px-2 py-1 border rounded inline-flex items-center gap-1 cursor-pointer transition ${
                                    evalInfo.isStub
                                      ? 'bg-emerald-50 hover:bg-emerald-100 text-[#14866d] border-emerald-300'
                                      : 'bg-[#fef9e7] hover:bg-amber-100 text-[#8a5300] border-[#e2c98d]'
                                  }`}
                                >
                                  <Sprout className="w-3 h-3" aria-hidden="true" />
                                  <span>{evalInfo.isStub ? 'اعتماد كمكتملة' : 'وسم كبذرة'}</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenArticle(art.id)}
                                  className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded cursor-pointer"
                                >
                                  عرض
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onOpenPageControl(art.id)}
                                  className="px-2.5 py-1 bg-[#3366cc] hover:bg-[#2a4b8d] text-white rounded inline-flex items-center gap-1 cursor-pointer"
                                >
                                  <Settings className="w-3 h-3" />
                                  <span>تحكم الصفحة</span>
                                </button>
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
          )}

          {/* 3.4 إدارة معرض الفيديو والصور (بوابة الفيديو والصور) */}
          {activeSection === 'media' && (
            <div className="space-y-6">
              <div>
                <h1 className="wiki-title text-3xl font-bold text-[#202122]">
                  إدارة بوابة الفيديو والصور
                </h1>
                <p className="text-xs text-[#54595d] mt-1">
                  إضافة وتعديل وحذف الصور التاريخية ومقاطع الفيديو والتقارير الوثائقية المرتبطة بمقالات الموسوعة عبر رابط مباشر أو رابط يوتيوب.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <section className="lg:col-span-5 bg-white border border-[#a2a9b1] rounded p-4 space-y-3 text-xs">
                  <div className="font-bold text-sm text-[#202122] border-b border-[#eaecf0] pb-2 flex items-center justify-between">
                    <span>
                      {editingMediaId ? 'تعديل مادة وسائطية' : 'إضافة صورة أو فيديو جديد'}
                    </span>
                    {editingMediaId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMediaId(null);
                          setMediaTitle('');
                          setMediaUrl('');
                          setMediaDesc('');
                          setMediaSource('');
                          setMediaDate('');
                          setMediaArticleId('');
                          setMediaError('');
                        }}
                        className="text-[11px] text-[#54595d] hover:underline cursor-pointer"
                      >
                        إلغاء التعديل
                      </button>
                    )}
                  </div>

                  {mediaError && (
                    <div className="p-2.5 bg-red-50 border border-red-200 text-[#d33] rounded">
                      {mediaError}
                    </div>
                  )}

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!onSaveMediaItem) return;
                      if (mediaTitle.trim().length < 2) {
                        setMediaError('يرجى إدخال عنوان المادة الصورية أو المرئية.');
                        return;
                      }
                      const urlCheck = validateMediaUrl(mediaUrl, mediaType);
                      if (!urlCheck.valid || !urlCheck.sanitized) {
                        setMediaError(urlCheck.error ?? 'يرجى إدخال رابط صورة أو فيديو صحيح.');
                        return;
                      }
                      setMediaError('');
                      const ytId = mediaType === 'video' ? extractYoutubeId(urlCheck.sanitized) : null;
                      await onSaveMediaItem({
                        ...(editingMediaId ? { id: editingMediaId } : {}),
                        title: mediaTitle.trim(),
                        description: mediaDesc.trim() || mediaTitle.trim(),
                        mediaType,
                        url: urlCheck.sanitized,
                        ...(ytId
                          ? { thumbnailUrl: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` }
                          : mediaType === 'image'
                            ? { thumbnailUrl: urlCheck.sanitized }
                            : {}),
                        subcategory: mediaSubcategory,
                        ...(mediaArticleId ? { articleId: mediaArticleId } : {}),
                        sourceLabel: mediaSource.trim() || 'أرشيف ويكي فيلي',
                        displayDate: mediaDate.trim() || new Date().toISOString().slice(0, 10),
                        createdBy: activeMemberName
                      });
                      setEditingMediaId(null);
                      setMediaTitle('');
                      setMediaUrl('');
                      setMediaDesc('');
                      setMediaSource('');
                      setMediaDate('');
                      setMediaArticleId('');
                    }}
                    className="space-y-3"
                  >
                    <div>
                      <span className="block font-semibold mb-1">نوع المادة</span>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setMediaType('image')}
                          className={`py-2 px-3 rounded border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            mediaType === 'image'
                              ? 'bg-[#eaf3ff] border-[#3366cc] text-[#2a4b8d]'
                              : 'bg-white border-[#a2a9b1] text-[#54595d]'
                          }`}
                        >
                          <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>صورة أرشيفية</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMediaType('video')}
                          className={`py-2 px-3 rounded border font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                            mediaType === 'video'
                              ? 'bg-[#eaf3ff] border-[#3366cc] text-[#2a4b8d]'
                              : 'bg-white border-[#a2a9b1] text-[#54595d]'
                          }`}
                        >
                          <Film className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>مقطع فيديو</span>
                        </button>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="adm-media-title" className="block font-semibold mb-1">
                        العنوان *
                      </label>
                      <input
                        id="adm-media-title"
                        type="text"
                        required
                        value={mediaTitle}
                        onChange={(e) => setMediaTitle(e.target.value)}
                        placeholder="مثال: خانقين التاريخية — جسر الوند القديم"
                        className="w-full p-2 border border-[#a2a9b1] rounded"
                      />
                    </div>

                    <div>
                      <label htmlFor="adm-media-url" className="block font-semibold mb-1">
                        {mediaType === 'video'
                          ? 'رابط الفيديو (YouTube أو MP4) *'
                          : 'رابط الصورة المباشر أو Google Drive / أصل محلي *'}
                      </label>
                      <input
                        id="adm-media-url"
                        type="text"
                        dir="ltr"
                        required
                        value={mediaUrl}
                        onChange={(e) => {
                          setMediaUrl(e.target.value);
                          if (mediaError) setMediaError('');
                        }}
                        placeholder={
                          mediaType === 'video'
                            ? 'https://www.youtube.com/watch?v=...'
                            : 'https://example.com/photo.jpg أو /assets/media/...'
                        }
                        className="w-full p-2 border border-[#a2a9b1] rounded"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="adm-media-sub" className="block font-semibold mb-1">
                          التصنيف الفرعي
                        </label>
                        <select
                          id="adm-media-sub"
                          value={mediaSubcategory}
                          onChange={(e) => setMediaSubcategory(e.target.value as MediaSubcategory)}
                          className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
                        >
                          {MEDIA_SUBCATEGORIES.map((sub) => (
                            <option key={sub} value={sub}>
                              {sub}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="adm-media-art" className="block font-semibold mb-1">
                          المقالة المرتبطة (اختياري)
                        </label>
                        <select
                          id="adm-media-art"
                          value={mediaArticleId}
                          onChange={(e) => setMediaArticleId(e.target.value)}
                          className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
                        >
                          <option value="">بدون ربط محدد</option>
                          {articles.map((art) => (
                            <option key={art.id} value={art.id}>
                              {art.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label htmlFor="adm-media-src" className="block font-semibold mb-1">
                          المصدر / الأرشيف
                        </label>
                        <input
                          id="adm-media-src"
                          type="text"
                          value={mediaSource}
                          onChange={(e) => setMediaSource(e.target.value)}
                          placeholder="أرشيف ويكي فيلي"
                          className="w-full p-2 border border-[#a2a9b1] rounded"
                        />
                      </div>
                      <div>
                        <label htmlFor="adm-media-date" className="block font-semibold mb-1">
                          تاريخ / حقبة المادة
                        </label>
                        <input
                          id="adm-media-date"
                          type="text"
                          value={mediaDate}
                          onChange={(e) => setMediaDate(e.target.value)}
                          placeholder="مثال: سبعينيات القرن العشرين"
                          className="w-full p-2 border border-[#a2a9b1] rounded"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="adm-media-desc" className="block font-semibold mb-1">
                        الوصف التوثيقي
                      </label>
                      <textarea
                        id="adm-media-desc"
                        rows={2}
                        value={mediaDesc}
                        onChange={(e) => setMediaDesc(e.target.value)}
                        placeholder="شرح تاريخي أو توثيقي مختصر للصورة أو الفيديو..."
                        className="w-full p-2 border border-[#a2a9b1] rounded"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={!onSaveMediaItem}
                      className="w-full py-2 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-50 text-white font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {editingMediaId ? 'حفظ تعديلات المادة' : 'نشر في بوابة الفيديو والصور'}
                      </span>
                    </button>
                  </form>
                </section>

                <section className="lg:col-span-7 bg-white border border-[#a2a9b1] rounded overflow-hidden">
                  <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] font-bold text-sm flex items-center justify-between">
                    <span>المواد المسجلة في المعرض ({mediaGalleryItems.length})</span>
                  </div>
                  <div className="divide-y divide-[#eaecf0] text-xs max-h-[620px] overflow-y-auto">
                    {mediaGalleryItems.length === 0 ? (
                      <div className="p-8 text-center text-[#54595d]">
                        لا توجد مواد في معرض الفيديو والصور حتى الآن.
                      </div>
                    ) : (
                      mediaGalleryItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#f8f9fa]"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className="w-16 h-12 rounded-xs border border-[#c8ccd1] bg-[#f8f9fa] overflow-hidden flex items-center justify-center shrink-0">
                              {item.mediaType === 'image' || item.thumbnailUrl ? (
                                <SmartExternalImage
                                  imageUrl={item.thumbnailUrl || item.url}
                                  alt={item.title}
                                  className="w-full h-full object-cover block"
                                  fallback={
                                    item.mediaType === 'video' ? (
                                      <Film className="w-5 h-5 text-[#3366cc]" aria-hidden="true" />
                                    ) : (
                                      <ImageIcon
                                        className="w-5 h-5 text-[#54595d]"
                                        aria-hidden="true"
                                      />
                                    )
                                  }
                                />
                              ) : (
                                <Film className="w-5 h-5 text-[#3366cc]" aria-hidden="true" />
                              )}
                            </div>
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-bold text-[#202122] truncate">{item.title}</div>
                              <div className="text-[11px] text-[#54595d]">
                                {item.mediaType === 'video' ? 'فيديو' : 'صورة'} · {item.subcategory}{' '}
                                · {item.sourceLabel}
                              </div>
                              <div
                                className="text-[10px] text-[#72777d] font-mono-tabular truncate"
                                dir="ltr"
                              >
                                {item.url}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMediaId(item.id);
                                setMediaTitle(item.title);
                                setMediaType(item.mediaType);
                                setMediaUrl(item.url);
                                setMediaSubcategory(item.subcategory);
                                setMediaArticleId(item.articleId ?? '');
                                setMediaSource(item.sourceLabel);
                                setMediaDate(item.displayDate);
                                setMediaDesc(item.description);
                                setMediaError('');
                              }}
                              className="px-2.5 py-1 bg-white hover:bg-[#eaf3ff] text-[#3366cc] border border-[#a2a9b1] rounded cursor-pointer"
                            >
                              تعديل
                            </button>
                            {onDeleteMediaItem && (
                              <button
                                type="button"
                                onClick={() => void onDeleteMediaItem(item.id)}
                                aria-label={`حذف ${item.title}`}
                                className="p-1.5 text-[#54595d] hover:text-[#d33] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* 3.5 إدارة اقتباس اليوم من التراث الفيلي */}
          {activeSection === 'quotes' && (
            <AdminQuotesPanel
              quotes={heritageQuotes}
              activeMemberName={activeMemberName}
              onSaveQuote={onSaveHeritageQuote}
              onPinQuote={onPinHeritageQuote}
              onToggleQuoteActive={onToggleHeritageQuoteActive}
              onDeleteQuote={onDeleteHeritageQuote}
            />
          )}

          {/* 4. إدارة الحسابات والأعضاء المشرفين */}
          {activeSection === 'accounts' && (
            <div className="space-y-6">
              <div>
                <h1 className="wiki-title text-3xl font-bold text-[#202122]">
                  إدارة حسابات المشرفين والأعضاء
                </h1>
                <p className="text-xs text-[#54595d] mt-1">
                  إضافة وتفعيل وتعليق حسابات الأعضاء المشرفين على تأكيد المساهمات في ويكي فيلي.
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-8 bg-white border border-[#a2a9b1] rounded overflow-hidden">
                  <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] font-bold text-sm flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#3366cc]" />
                    <span>قائمة الحسابات ({members.length})</span>
                  </div>
                  <div className="divide-y divide-[#eaecf0] text-xs">
                    {members.map((mem) => {
                      const isCurrent = mem.name === activeMemberName;
                      return (
                        <div
                          key={mem.id}
                          className="p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <UserCheck
                                className={`w-4 h-4 ${
                                  mem.status === 'active'
                                    ? 'text-[#14866d]'
                                    : 'text-[#54595d]'
                                }`}
                              />
                              <span className="font-bold text-sm text-[#202122]">
                                {mem.name}
                              </span>
                              <span className="text-[11px] text-[#3366cc] font-semibold">
                                · {mem.roleTitle}
                              </span>
                              {mem.status === 'suspended' && (
                                <span className="text-[11px] text-[#d33] font-bold">
                                  (موقوف)
                                </span>
                              )}
                            </div>
                            <div className="text-[#54595d]">
                              التخصص: {mem.specialty} · تاريخ الانضمام: {mem.joinedAt}
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {mem.status === 'active' && (
                              <button
                                type="button"
                                onClick={() => onChangeActiveMember(mem.name)}
                                className={`px-2.5 py-1 rounded border font-semibold cursor-pointer ${
                                  isCurrent
                                    ? 'bg-[#14866d] text-white border-[#14866d]'
                                    : 'bg-white hover:bg-[#eaf3ff] text-[#3366cc] border-[#a2a9b1]'
                                }`}
                              >
                                {isCurrent ? 'الحساب النشط' : 'استخدام للمراجعة'}
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onToggleMemberStatus(mem.id)}
                              className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-gray-100 border border-[#a2a9b1] rounded cursor-pointer"
                            >
                              {mem.status === 'active' ? 'تعليق' : 'تفعيل'}
                            </button>
                            {members.length > 1 && (
                              <button
                                type="button"
                                onClick={() => onRemoveMember(mem.id)}
                                aria-label={`حذف حساب ${mem.name}`}
                                className="p-1.5 text-[#54595d] hover:text-[#d33] cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="lg:col-span-4 bg-white border border-[#a2a9b1] rounded p-4 space-y-4 text-xs self-start">
                  <h2 className="font-bold text-sm text-[#202122] border-b border-[#eaecf0] pb-2">
                    إنشاء حساب مشرف جديد
                  </h2>
                  <form onSubmit={handleCreateAccount} className="space-y-3">
                    <div>
                      <label htmlFor="acc-name" className="block font-semibold mb-1">
                        الاسم الكامل *
                      </label>
                      <input
                        id="acc-name"
                        type="text"
                        required
                        value={newAccName}
                        onChange={(e) => setNewAccName(e.target.value)}
                        placeholder="مثال: أ. سرمد الفيلي"
                        className="w-full p-2 border border-[#a2a9b1] rounded"
                      />
                    </div>
                    <div>
                      <label htmlFor="acc-role" className="block font-semibold mb-1">
                        الصلاحية / الدور
                      </label>
                      <select
                        id="acc-role"
                        value={newAccRole}
                        onChange={(e) => setNewAccRole(e.target.value)}
                        className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
                      >
                        <option value="مدير النظام">مدير النظام</option>
                        <option value="مشرف بوابة">مشرف بوابة</option>
                        <option value="عضو مراجع">عضو مراجع</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="acc-spec" className="block font-semibold mb-1">
                        التخصص / البوابة
                      </label>
                      <input
                        id="acc-spec"
                        type="text"
                        value={newAccSpecialty}
                        onChange={(e) => setNewAccSpecialty(e.target.value)}
                        placeholder="العشائر، الأماكن، الفنون..."
                        className="w-full p-2 border border-[#a2a9b1] rounded"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold rounded flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>إضافة الحساب</span>
                    </button>
                  </form>
                </section>
              </div>

              {/* قاعدة بيانات المستخدمين المسجلين (/users) */}
              <section className="bg-white border border-[#a2a9b1] rounded overflow-hidden">
                <div className="bg-[#f8f9fa] px-4 py-3 border-b border-[#eaecf0] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 font-bold text-sm text-[#202122]">
                    <UserCog className="w-4 h-4 text-[#3366cc]" />
                    <span>المستخدمون المسجلون في قاعدة البيانات ({registeredUsers.length})</span>
                  </div>
                  <input
                    type="search"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="بحث بالاسم أو البريد..."
                    className="px-2.5 py-1.5 text-xs bg-white border border-[#a2a9b1] rounded w-full sm:w-64 focus:outline-none focus:border-[#3366cc]"
                  />
                </div>

                {filteredRegisteredUsers.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#54595d]">
                    {registeredUsers.length === 0
                      ? 'لا يوجد مستخدمون مسجلون في قاعدة البيانات بعد. سيظهر هنا كل مستخدم يسجّل بالبريد والرمز أو عبر Google تلقائياً.'
                      : 'لا توجد نتائج مطابقة لبحثك.'}
                  </div>
                ) : (
                  <div className="divide-y divide-[#eaecf0] text-xs">
                    {filteredRegisteredUsers.map((usr) => (
                      <div
                        key={usr.uid}
                        className="p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <UserCheck
                              className={`w-4 h-4 shrink-0 ${
                                usr.status === 'active' ? 'text-[#14866d]' : 'text-[#54595d]'
                              }`}
                            />
                            <span className="font-bold text-sm text-[#202122]">
                              {usr.displayName}
                            </span>
                            <span
                              dir="ltr"
                              className="font-mono-tabular text-[11px] text-[#54595d]"
                            >
                              {usr.email}
                            </span>
                            <span className="text-[11px] px-1.5 py-0.5 border border-[#c8ccd1] bg-[#f8f9fa] rounded-xs text-[#202122]">
                              {usr.authProvider === 'google' ? 'Google' : 'بريد ورمز'}
                            </span>
                            <span
                              className={`text-[11px] font-semibold ${
                                usr.emailVerified ? 'text-[#14866d]' : 'text-[#ac6600]'
                              }`}
                            >
                              {usr.emailVerified ? '· بريد مفعّل' : '· بانتظار التفعيل'}
                            </span>
                            {usr.status === 'suspended' && (
                              <span className="text-[11px] text-[#d33] font-bold">(موقوف)</span>
                            )}
                          </div>
                          <div className="text-[#54595d] text-[11px]">
                            تاريخ التسجيل: {usr.joinedAt || '—'} · آخر دخول: {usr.lastLoginAt || '—'}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {onChangeRegisteredUserRole && (
                            <select
                              aria-label={`دور المستخدم ${usr.displayName}`}
                              value={usr.role}
                              onChange={(e) =>
                                onChangeRegisteredUserRole(
                                  usr.uid,
                                  e.target.value as UserAccountRole
                                )
                              }
                              className="px-2 py-1 bg-white border border-[#a2a9b1] rounded text-xs"
                            >
                              <option value="contributor">مساهم</option>
                              <option value="editor">محرر</option>
                              <option value="admin">مدير</option>
                            </select>
                          )}
                          {onToggleRegisteredUserStatus && (
                            <button
                              type="button"
                              onClick={() =>
                                onToggleRegisteredUserStatus(
                                  usr.uid,
                                  usr.status === 'active' ? 'suspended' : 'active'
                                )
                              }
                              className="px-2.5 py-1 bg-[#f8f9fa] hover:bg-gray-100 border border-[#a2a9b1] rounded cursor-pointer"
                            >
                              {usr.status === 'active' ? 'تعليق' : 'تفعيل'}
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* 5. إعدادات النظام العام */}
          {activeSection === 'settings' && (
            <div className="space-y-6 max-w-3xl">
              <div>
                <h1 className="wiki-title text-3xl font-bold text-[#202122]">
                  إعدادات النظام العام
                </h1>
                <p className="text-xs text-[#54595d] mt-1">
                  ضبط هوية موسوعة ويكي فيلي، سياسة إشراف الأعضاء، الروابط الصورية، والنسخ الاحتياطي.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateSettings(formSettings);
                }}
                className="bg-white border border-[#a2a9b1] rounded p-5 space-y-4 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="set-name" className="block font-bold mb-1">
                      اسم الموسوعة
                    </label>
                    <input
                      id="set-name"
                      type="text"
                      value={formSettings.siteName}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, siteName: e.target.value })
                      }
                      className="w-full p-2 border border-[#a2a9b1] rounded"
                    />
                  </div>
                  <div>
                    <label htmlFor="set-sub" className="block font-bold mb-1">
                      الوصف التعريفي أسفل الشعار
                    </label>
                    <input
                      id="set-sub"
                      type="text"
                      value={formSettings.siteSubtitle}
                      onChange={(e) =>
                        setFormSettings({ ...formSettings, siteSubtitle: e.target.value })
                      }
                      className="w-full p-2 border border-[#a2a9b1] rounded"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="set-banner" className="block font-bold mb-1">
                    إعلان شريطي عام للموسوعة (اختياري)
                  </label>
                  <input
                    id="set-banner"
                    type="text"
                    value={formSettings.announcementBanner}
                    onChange={(e) =>
                      setFormSettings({
                        ...formSettings,
                        announcementBanner: e.target.value
                      })
                    }
                    placeholder="يظهر أسفل الترويسة في الصفحات العامة عند كتابة نص هنا..."
                    className="w-full p-2 border border-[#a2a9b1] rounded"
                  />
                </div>

                <div>
                  <label htmlFor="set-prot" className="block font-bold mb-1">
                    مستوى الحماية الافتراضي للصفحات الجديدة
                  </label>
                  <select
                    id="set-prot"
                    value={formSettings.defaultProtectionLevel}
                    onChange={(e) =>
                      setFormSettings({
                        ...formSettings,
                        defaultProtectionLevel: e.target.value as ProtectionLevel
                      })
                    }
                    className="w-full p-2 bg-white border border-[#a2a9b1] rounded"
                  >
                    <option value="semi-protected">محمية جزئياً (بموافقة الأعضاء)</option>
                    <option value="strict-review">مراجعة مشددة</option>
                    <option value="open">مساهمة مفتوحة مع التوثيق</option>
                  </select>
                </div>

                <div className="space-y-2 pt-2 border-t border-[#eaecf0]">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.requireMemberApproval}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          requireMemberApproval: e.target.checked
                        })
                      }
                    />
                    <span>إخضاع جميع المساهمات والتسجيلات الجديدة لموافقة الأعضاء المشرفين</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formSettings.allowImageUrls}
                      onChange={(e) =>
                        setFormSettings({
                          ...formSettings,
                          allowImageUrls: e.target.checked
                        })
                      }
                    />
                    <span>السماح بإضافة الصور الشخصية والتوثيقية عبر رابط خارجي (URL)</span>
                  </label>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white font-bold rounded cursor-pointer"
                  >
                    حفظ إعدادات النظام
                  </button>
                </div>
              </form>

              {/* النسخ الاحتياطي للبيانات */}
              <div className="bg-white border border-[#a2a9b1] rounded p-5 space-y-4 text-xs">
                <h2 className="font-bold text-sm text-[#202122]">
                  النسخ الاحتياطي وإدارة قاعدة البيانات المحلية
                </h2>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={onExportJson}
                    className="px-3.5 py-2 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#a2a9b1] rounded font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>تصدير نسخة كاملة (JSON)</span>
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3.5 py-2 bg-[#f8f9fa] hover:bg-[#eaf3ff] border border-[#a2a9b1] rounded font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>استيراد ملف JSON</span>
                  </button>

                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="px-3.5 py-2 text-[#d33] border border-red-200 hover:bg-red-50 rounded font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>استعادة البيانات الافتراضية</span>
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 px-3 py-1.5 rounded">
                      <button
                        type="button"
                        onClick={() => {
                          onResetDefaults();
                          setConfirmReset(false);
                        }}
                        className="text-[#d33] font-bold hover:underline cursor-pointer"
                      >
                        تأكيد الاستعادة
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="text-[#54595d] cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* وكيل توليد المقالات والدراسات ورادار المقالات الناقصة والكلمات المفتاحية */}
          {activeSection === 'ai-agent' && (
            <AdminAiArticleAgentPanel
              articles={articles}
              activeMemberName={activeMemberName}
              getAuthToken={getAuthToken}
              onPublishGeneratedArticle={onPublishGeneratedArticle}
              onOpenArticle={onOpenArticle}
            />
          )}

          {/* خريطة الموقع الديناميكية وفهرس الأرشفة (محمية للمشرفين فقط) */}
          {activeSection === 'sitemap' && (
            <div className="bg-white border border-[#a2a9b1] rounded p-4 sm:p-6">
              <SitemapView
                articles={articles}
                onNavigateHome={onExitAdmin}
                onOpenDirectory={() => onOpenDirectoryFromAdmin?.()}
                onOpenSearch={() => onOpenSearchFromAdmin?.()}
                onNavigateAbout={() => onNavigateAboutFromAdmin?.()}
                onNavigateLegal={() => onNavigateLegalFromAdmin?.()}
                onSelectPortal={(portal) => onSelectPortalFromAdmin?.(portal)}
                onSelectArticle={onOpenArticle}
              />
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
