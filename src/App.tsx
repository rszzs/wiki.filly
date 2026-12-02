import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Globe,
  Info,
  Loader2,
  LogIn,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  X
} from 'lucide-react';
import { ArticleTab, ArticleView } from './components/ArticleView';
import { AuthModal, AuthModalMode } from './components/AuthModal';
import { BackToTopButton } from './components/BackToTopButton';
import { stripWikitext } from './components/CitationText';
import { GlobalLinkPreview } from './components/GlobalLinkPreview';
import { Header, PublicPage } from './components/Header';
import { HomePageView } from './components/HomePageView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { NotFoundView } from './components/NotFoundView';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallPrompt';
import { WikiLinkPreview } from './components/WikiLinkTooltip';
import { WikiSidebar } from './components/WikiSidebar';
import { FEYLI_EXPANSION_ARTICLES } from './data/feyliExpansionArticles';
import { ARCHIVAL_ARTICLE_IMAGES } from './data/initialEncyclopedia';
import {
  DEFAULT_HERITAGE_QUOTES,
  DEFAULT_MEMBERS,
  DEFAULT_SYSTEM_SETTINGS,
  INITIAL_ARTICLES
} from './data/seedData';
import { useBookmarks } from './hooks/useBookmarks';
import { SUPPORTED_LANGUAGES, useLanguage } from './i18n/LanguageContext';
import { getLocalizedArticle } from './i18n/articleTranslations';
import {
  getSiteBrand,
  t3,
  translateCategory,
  translateSubcategory
} from './i18n/translations';
import {
  DEFAULT_SOCIAL_PREVIEW_IMAGE,
  resolvePreviewThumbnail
} from './utils/previewThumbnails';

const DashboardView = lazy(() =>
  import('./components/DashboardView').then((mod) => ({ default: mod.DashboardView }))
);
const DirectoryView = lazy(() =>
  import('./components/DirectoryView').then((mod) => ({ default: mod.DirectoryView }))
);
const AdvancedSearchView = lazy(() =>
  import('./components/AdvancedSearchView').then((mod) => ({ default: mod.AdvancedSearchView }))
);
const AboutEncyclopediaView = lazy(() =>
  import('./components/AboutEncyclopediaView').then((mod) => ({ default: mod.AboutEncyclopediaView }))
);
const LegalPoliciesView = lazy(() =>
  import('./components/LegalPoliciesView').then((mod) => ({ default: mod.LegalPoliciesView }))
);
const ContributorProfileView = lazy(() =>
  import('./components/ContributorProfileView').then((mod) => ({ default: mod.ContributorProfileView }))
);
const SitemapView = lazy(() =>
  import('./components/SitemapView').then((mod) => ({ default: mod.SitemapView }))
);
const NewArticleModal = lazy(() =>
  import('./components/NewArticleModal').then((mod) => ({ default: mod.NewArticleModal }))
);
import { auth, googleProvider } from './firebase';
import { wikiStore } from './services/wikiStore';
import {
  BUILT_IN_REFRESH_ARTICLE_IDS,
  BUILT_IN_SYNC_ARTICLE_IDS,
  addMemberInFirestore,
  addTalkMessageInFirestore,
  approveRevisionInFirestore,
  batchReassignCategoryArticlesPortalInFirestore,
  checkIsUserAdmin,
  createArticleInFirestore,
  createPendingRevisionInFirestore,
  deleteArticleInFirestore,
  deleteHeritageQuoteInFirestore,
  deleteMediaGalleryItemInFirestore,
  migrateLegacyFirestorePortalsForAdmin,
  migrateSupervisorNameInFirestore,
  pinHeritageQuoteInFirestore,
  publishArticleEditInFirestore,
  recordArticleMetricInFirestore,
  rejectRevisionInFirestore,
  removeMemberInFirestore,
  saveSystemSettingsInFirestore,
  seedDefaultMediaGalleryIfEmpty,
  seedDefaultQuotesIfEmpty,
  seedInitialFirestoreDataIfEmpty,
  subscribeAdminArticleMetrics,
  subscribeAdminMembers,
  subscribeAdminReviewLog,
  subscribeArticleMetricById,
  subscribeArticleTalkMessages,
  subscribeDailyQuotes,
  subscribeGlobalSettings,
  subscribeMediaGallery,
  subscribePendingRevisions,
  subscribePortalTaxonomy,
  subscribePublicArticles,
  subscribeRegisteredUsers,
  syncMissingBuiltInArticlesForAdmin,
  syncMissingDefaultQuotesForAdmin,
  syncStateToFirestore,
  syncUpdatedBuiltInArticlesForAdmin,
  toggleHeritageQuoteActiveInFirestore,
  toggleMemberStatusInFirestore,
  updateArticleControlsInFirestore,
  updateArticleQuickTagsInFirestore,
  updateArticleStubStatusInFirestore,
  updateRegisteredUserRoleInFirestore,
  updateRegisteredUserStatusInFirestore,
  upsertHeritageQuoteInFirestore,
  upsertMediaGalleryItemInFirestore,
  upsertPortalTaxonomyInFirestore,
  upsertUserProfileInFirestore
} from './services/firestoreEncyclopedia';
import { DEFAULT_MEDIA_GALLERY_ITEMS } from './services/wikiDataAdapter';
import {
  AccentTone,
  Article,
  ArticleMetricRecord,
  ArticleSnapshot,
  EncyclopediaState,
  HeritageQuote,
  HeritageQuoteTheme,
  MediaGalleryItem,
  MemberAccount,
  PORTAL_SUBCATEGORY_SUGGESTIONS,
  PendingRevision,
  PortalTaxonomyRecord,
  ProtectionLevel,
  QuickEditorialTagKey,
  RegisteredUserRecord,
  SystemSettings,
  TalkMessage,
  TaxonomyCategoryKind,
  UserAccountRole,
  UserAccountStatus,
  WikiPortal,
  evaluateArticleStubStatus,
  getEffectiveSubcategories,
  inferArticleType
} from './types/encyclopedia';
import {
  getTodayDateKey,
  loadLocalArticleMetrics,
  mergeArticleMetrics,
  recordLocalArticleEvent
} from './utils/analytics';
import {
  getAboutPath,
  getArticlePath,
  getCategoryPath,
  getContributionsPath,
  getDirectoryPath,
  getHomePath,
  getLegalPath,
  getPortalPath,
  getSearchPath,
  getSitemapPath,
  getSubcategoryPath,
  parseRouteFromLocation,
  pushRoutePath,
  shouldHandleClientNavigation
} from './utils/routes';
import { applySeoMetadata } from './utils/seo';
import {
  computeInitials,
  formatCurrentTimestamp,
  getDefaultState,
  validateImageUrl
} from './utils/storage';
import { buildWikiAutoLinkIndex } from './utils/wikiAutoLinker';

interface NoticeBanner {
  id: number;
  tone: 'success' | 'info' | 'error';
  message: string;
}

const INITIAL_KNOWN_CATEGORIES = Array.from(
  new Set(INITIAL_ARTICLES.flatMap((a) => a.categories))
);

const INITIAL_KNOWN_SUBCATEGORIES = Array.from(
  new Set(INITIAL_ARTICLES.flatMap((a) => getEffectiveSubcategories(a)))
);

const FEYLI_EXPANSION_IDS = new Set(FEYLI_EXPANSION_ARTICLES.map((a) => a.id));

export default function App() {
  const { lang, isEn, isRtl, setLang, toggleLang } = useLanguage();
  // ---------------- حالة المصادقة (Firebase Auth) ----------------
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('wiki_feyli_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    try {
      window.localStorage.setItem('wiki_feyli_theme', isDarkMode ? 'dark' : 'light');
    } catch {
      // ignore storage unavailability
    }
  }, [isDarkMode]);

  const handleToggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  // ---------------- حالة بيانات الموسوعة الحية من Firestore ----------------
  const [articles, setArticles] = useState<Article[]>(INITIAL_ARTICLES);
  const [firestoreArticleIds, setFirestoreArticleIds] = useState<string[]>([]);
  const firestoreArticlesRef = useRef<Article[]>([]);
  const [articlesEmptyInDb, setArticlesEmptyInDb] = useState<boolean>(true);
  const [articlesLoadedFromDb, setArticlesLoadedFromDb] = useState<boolean>(false);
  const [pendingRevisions, setPendingRevisions] = useState<PendingRevision[]>([]);
  const [reviewLog, setReviewLog] = useState<PendingRevision[]>([]);
  const [members, setMembers] = useState<MemberAccount[]>(DEFAULT_MEMBERS);
  const [activeMemberName, setActiveMemberName] = useState<string>(
    DEFAULT_MEMBERS[0]?.name ?? 'رعد صباح (مدير التوثيق)'
  );
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SYSTEM_SETTINGS);
  const [heritageQuotes, setHeritageQuotes] = useState<HeritageQuote[]>(DEFAULT_HERITAGE_QUOTES);
  const firestoreQuotesRef = useRef<HeritageQuote[]>([]);
  const [quotesEmptyInDb, setQuotesEmptyInDb] = useState<boolean>(true);
  const [quotesLoadedFromDb, setQuotesLoadedFromDb] = useState<boolean>(false);
  const [portalTaxonomy, setPortalTaxonomy] = useState<
    Partial<Record<WikiPortal, PortalTaxonomyRecord>>
  >({});
  const [mediaGallery, setMediaGallery] = useState<MediaGalleryItem[]>(
    DEFAULT_MEDIA_GALLERY_ITEMS
  );
  const [mediaEmptyInDb, setMediaEmptyInDb] = useState<boolean>(true);
  const [mediaLoadedFromDb, setMediaLoadedFromDb] = useState<boolean>(false);
  const [activeArticleTalkMessages, setActiveArticleTalkMessages] = useState<TalkMessage[]>([]);
  const [activeArticleFirestoreMetric, setActiveArticleFirestoreMetric] =
    useState<ArticleMetricRecord | null>(null);
  const [firestoreArticleMetrics, setFirestoreArticleMetrics] = useState<
    Record<string, ArticleMetricRecord>
  >({});
  const [localArticleMetrics, setLocalArticleMetrics] = useState<
    Record<string, ArticleMetricRecord>
  >(() => loadLocalArticleMetrics());
  const seedingAttemptedRef = useRef<boolean>(false);
  const refreshAttemptedRef = useRef<boolean>(false);
  const quoteSeedingAttemptedRef = useRef<boolean>(false);
  const mediaSeedingAttemptedRef = useRef<boolean>(false);
  const portalMigrationAttemptedRef = useRef<boolean>(false);
  const supervisorRenameMigratedRef = useRef<boolean>(false);
  const sessionDeletedIdsRef = useRef<Set<string>>(new Set());
  const lastTrackedViewRef = useRef<string>('');
  const [focusedMapArticleId, setFocusedMapArticleId] = useState<string | null>(null);

  const mergedArticleMetrics = useMemo(
    () => mergeArticleMetrics(firestoreArticleMetrics, localArticleMetrics),
    [firestoreArticleMetrics, localArticleMetrics]
  );

  const trackArticleEvent = (articleId: string, kind: 'view' | 'interaction') => {
    if (!articleId) return;
    const dateKey = getTodayDateKey();
    const timestamp = formatCurrentTimestamp();
    const nextLocal = recordLocalArticleEvent(articleId, kind, dateKey, timestamp);
    setLocalArticleMetrics(nextLocal);
    if (firebaseUser?.emailVerified && !articlesEmptyInDb) {
      void recordArticleMetricInFirestore(articleId, kind, dateKey, timestamp);
    }
  };

  // ---------------- حالة التصفح والواجهة المهيّأة من المسار الحالي ----------------
  const initialRouteRef = useRef(
    parseRouteFromLocation(INITIAL_KNOWN_CATEGORIES, INITIAL_KNOWN_SUBCATEGORIES)
  );
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(
    () => initialRouteRef.current.kind === 'admin'
  );
  const [adminInspectingArticle, setAdminInspectingArticle] = useState<boolean>(false);
  const [publicPage, setPublicPage] = useState<PublicPage>(() => {
    const r = initialRouteRef.current;
    if (r.kind === 'article') return 'article';
    if (r.kind === 'directory') return 'directory';
    if (r.kind === 'about') return 'about';
    if (r.kind === 'search') return 'search';
    if (r.kind === 'legal') return 'legal';
    if (r.kind === 'contributions') return 'contributions';
    if (r.kind === 'sitemap') return 'sitemap';
    if (r.kind === 'not-found') return 'not-found';
    return 'home';
  });
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    const r = initialRouteRef.current;
    return r.kind === 'search' ? r.query : '';
  });
  const [notFoundPath, setNotFoundPath] = useState<string>(() => {
    const r = initialRouteRef.current;
    return r.kind === 'not-found' ? r.path : '';
  });
  const [selectedArticleId, setSelectedArticleId] = useState<string>(() => {
    const r = initialRouteRef.current;
    if (r.kind === 'article') return r.articleId;
    return INITIAL_ARTICLES[0]?.id ?? '';
  });
  const [articleTab, setArticleTab] = useState<ArticleTab>(() => {
    const r = initialRouteRef.current;
    return r.kind === 'article' ? r.tab : 'read';
  });
  const [selectedPortal, setSelectedPortal] = useState<WikiPortal | 'الكل'>(() => {
    const r = initialRouteRef.current;
    return r.kind === 'directory' ? r.portal : 'الكل';
  });
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    const r = initialRouteRef.current;
    return r.kind === 'directory' ? r.category : 'الكل';
  });
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>(() => {
    const r = initialRouteRef.current;
    return r.kind === 'directory' ? r.subcategory : 'الكل';
  });
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [draftArticleTitle, setDraftArticleTitle] = useState('');
  const [draftArticlePortal, setDraftArticlePortal] = useState<WikiPortal | undefined>(undefined);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>('signin');
  const [registeredUsers, setRegisteredUsers] = useState<RegisteredUserRecord[]>([]);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isFocusedReading, setIsFocusedReading] = useState(false);
  const [notice, setNotice] = useState<NoticeBanner | null>(null);

  useEffect(() => {
    if (publicPage !== 'article' || articleTab !== 'read' || isAdminRoute) {
      setIsFocusedReading(false);
    }
  }, [publicPage, articleTab, isAdminRoute]);

  const openNewArticleModal = (
    opts?: { initialTitle?: string; initialPortal?: WikiPortal } | string
  ) => {
    if (typeof opts === 'string') {
      setDraftArticleTitle(opts.trim());
      setDraftArticlePortal(undefined);
    } else {
      setDraftArticleTitle(opts?.initialTitle?.trim() ?? '');
      setDraftArticlePortal(opts?.initialPortal);
    }
    setIsNewModalOpen(true);
  };

  const closeNewArticleModal = () => {
    setIsNewModalOpen(false);
    setDraftArticleTitle('');
    setDraftArticlePortal(undefined);
  };

  const notify = (message: string, tone: 'success' | 'info' | 'error' = 'success') => {
    setNotice({ id: Date.now(), tone, message });
  };

  const allKnownCategories = useMemo(
    () => Array.from(new Set(articles.flatMap((a) => a.categories))),
    [articles]
  );

  const allKnownSubcategories = useMemo(
    () => Array.from(new Set(articles.flatMap((a) => getEffectiveSubcategories(a)))),
    [articles]
  );

  // مراقبة تغير المسار (/article/:id, /portal/:slug, /category/:slug, /subcategory/:slug, /directory, /admin)
  useEffect(() => {
    const syncRoute = () => {
      const parsed = parseRouteFromLocation(allKnownCategories, allKnownSubcategories);
      if (parsed.kind === 'admin') {
        setIsAdminRoute(true);
        return;
      }
      setIsAdminRoute(false);
      setAdminInspectingArticle(false);
      if (parsed.kind === 'article') {
        setSelectedArticleId(parsed.articleId);
        setArticleTab(parsed.tab);
        setPublicPage('article');
      } else if (parsed.kind === 'directory') {
        setSelectedPortal(parsed.portal);
        setSelectedCategory(parsed.category);
        setSelectedSubcategory(parsed.subcategory);
        setPublicPage('directory');
      } else if (parsed.kind === 'about') {
        setPublicPage('about');
      } else if (parsed.kind === 'search') {
        setSearchQuery(parsed.query);
        setPublicPage('search');
      } else if (parsed.kind === 'legal') {
        setPublicPage('legal');
      } else if (parsed.kind === 'contributions') {
        setPublicPage('contributions');
      } else if (parsed.kind === 'sitemap') {
        setPublicPage('sitemap');
      } else if (parsed.kind === 'not-found') {
        setNotFoundPath(parsed.path);
        setPublicPage('not-found');
      } else {
        setPublicPage('home');
      }
    };
    const handleHashChange = () => {
      const hash = window.location.hash;
      if (hash && !hash.startsWith('#/')) {
        return;
      }
      syncRoute();
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', handleHashChange);
    };
  }, [allKnownCategories, allKnownSubcategories]);

  // مطابقة اسم التصنيف الرئيسي والفرعي الدقيق عند اكتمال تحميل المقالات من Firestore
  useEffect(() => {
    if (
      isAdminRoute ||
      publicPage !== 'directory' ||
      (selectedCategory === 'الكل' && selectedSubcategory === 'الكل')
    ) {
      return;
    }
    const parsed = parseRouteFromLocation(allKnownCategories, allKnownSubcategories);
    if (parsed.kind === 'directory') {
      if (parsed.category !== selectedCategory) {
        setSelectedCategory(parsed.category);
      }
      if (parsed.subcategory !== selectedSubcategory) {
        setSelectedSubcategory(parsed.subcategory);
      }
    }
  }, [
    allKnownCategories,
    allKnownSubcategories,
    isAdminRoute,
    publicPage,
    selectedCategory,
    selectedSubcategory
  ]);

  // مؤقت إخفاء التنبيهات
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 5500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // مراقبة جلسة المستخدم وصلاحية الإدارة
  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (cancelled) return;
      setFirebaseUser(user);
      setAuthError(null);
      if (user) {
        try {
          const adminFlag = await checkIsUserAdmin(user);
          if (!cancelled) {
            setIsAdmin(adminFlag);
            setAuthReady(true);
          }
          void upsertUserProfileInFirestore(user, {
            isAdmin: adminFlag,
            timestamp: formatCurrentTimestamp()
          }).catch(() => {});
        } catch {
          if (!cancelled) {
            setIsAdmin(false);
            setAuthReady(true);
          }
          void upsertUserProfileInFirestore(user, {
            isAdmin: false,
            timestamp: formatCurrentTimestamp()
          }).catch(() => {});
        }
      } else {
        setIsAdmin(false);
        setAuthReady(true);
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  // اشتراك القراءة العامة للمقالات والإعدادات واقتباسات التراث الفيلي
  useEffect(() => {
    const builtInById = new Map(INITIAL_ARTICLES.map((art) => [art.id, art]));

    const unsubArticles = subscribePublicArticles((docs, isEmpty) => {
      setArticlesEmptyInDb(isEmpty);
      setArticlesLoadedFromDb(true);
      if (isEmpty) {
        firestoreArticlesRef.current = [];
        setFirestoreArticleIds([]);
        setArticles(INITIAL_ARTICLES);
      } else {
        firestoreArticlesRef.current = docs;
        const dbIds = docs.map((d) => d.id);
        setFirestoreArticleIds(dbIds);
        const dbIdSet = new Set(dbIds);
        const upgradedDocs = docs.map((docArt) => {
          let nextArt = docArt;
          if (BUILT_IN_REFRESH_ARTICLE_IDS.includes(docArt.id)) {
            const builtIn = builtInById.get(docArt.id);
            if (builtIn && (docArt.updatedAt || '') < (builtIn.updatedAt || '')) {
              nextArt = {
                ...builtIn,
                talkMessages: docArt.talkMessages
              };
            }
          }
          const archivalImg = ARCHIVAL_ARTICLE_IMAGES[nextArt.id];
          if (archivalImg && !nextArt.imageUrl) {
            nextArt = {
              ...nextArt,
              imageUrl: archivalImg.url,
              imageCaption: nextArt.imageCaption || archivalImg.caption
            };
          } else if (nextArt.imageUrl?.startsWith('/src/assets/images/')) {
            nextArt = {
              ...nextArt,
              imageUrl: nextArt.imageUrl.replace('/src/assets/images/', '/assets/images/')
            };
          }
          return nextArt;
        });
        const pendingBuiltIn = INITIAL_ARTICLES.filter(
          (art) =>
            (BUILT_IN_SYNC_ARTICLE_IDS.includes(art.id) || FEYLI_EXPANSION_IDS.has(art.id)) &&
            !dbIdSet.has(art.id) &&
            !sessionDeletedIdsRef.current.has(art.id)
        );
        setArticles(pendingBuiltIn.length > 0 ? [...pendingBuiltIn, ...upgradedDocs] : upgradedDocs);
      }
    });
    const unsubSettings = subscribeGlobalSettings((nextSettings) => {
      setSettings(nextSettings);
    });
    const unsubQuotes = subscribeDailyQuotes((docs, isEmpty) => {
      setQuotesEmptyInDb(isEmpty);
      setQuotesLoadedFromDb(true);
      if (isEmpty) {
        firestoreQuotesRef.current = [];
        setHeritageQuotes(DEFAULT_HERITAGE_QUOTES);
      } else {
        firestoreQuotesRef.current = docs;
        const dbQuoteIds = new Set(docs.map((q) => q.id));
        const missingDefaults = DEFAULT_HERITAGE_QUOTES.filter((q) => !dbQuoteIds.has(q.id));
        setHeritageQuotes(missingDefaults.length > 0 ? [...docs, ...missingDefaults] : docs);
      }
    });
    return () => {
      unsubArticles();
      unsubSettings();
      unsubQuotes();
    };
  }, []);

  // اشتراك التصنيفات المربوطة بالبوابات عند الحاجة فقط (الدليل أو لوحة الإدارة) لتقليل قراءات Firestore
  useEffect(() => {
    const needsTaxonomy = isAdminRoute || publicPage === 'directory';
    if (!needsTaxonomy) return;
    const unsubTaxonomy = subscribePortalTaxonomy((records) => {
      setPortalTaxonomy(records);
    });
    return () => {
      unsubTaxonomy();
    };
  }, [isAdminRoute, publicPage]);

  // اشتراك معرض الوسائط عند الحاجة فقط (الدليل أو عن الموسوعة أو لوحة الإدارة) لتقليل قراءات Firestore
  useEffect(() => {
    const needsMedia = isAdminRoute || publicPage === 'directory' || publicPage === 'about';
    if (!needsMedia) return;
    const defaultMediaById = new Map(DEFAULT_MEDIA_GALLERY_ITEMS.map((item) => [item.id, item]));
    const unsubMedia = subscribeMediaGallery((docs, isEmpty) => {
      setMediaEmptyInDb(isEmpty);
      setMediaLoadedFromDb(true);
      if (isEmpty) {
        setMediaGallery(DEFAULT_MEDIA_GALLERY_ITEMS);
        return;
      }
      const upgradedMedia = docs.map((item) => {
        const replacement = defaultMediaById.get(item.id);
        if (replacement && item.url.endsWith('.svg')) {
          return {
            ...item,
            url: replacement.url,
            thumbnailUrl: replacement.thumbnailUrl
          };
        }
        return item;
      });
      setMediaGallery(upgradedMedia);
    });
    return () => {
      unsubMedia();
    };
  }, [isAdminRoute, publicPage]);

  // تهيئة معرض الفيديو والصور في Firestore عند دخول المشرف إذا كانت المجموعة فارغة
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin || !mediaLoadedFromDb || !mediaEmptyInDb) {
      return;
    }
    if (mediaSeedingAttemptedRef.current) return;
    mediaSeedingAttemptedRef.current = true;
    void seedDefaultMediaGalleryIfEmpty(activeMemberName).catch(() => {
      mediaSeedingAttemptedRef.current = false;
    });
  }, [authReady, firebaseUser, isAdmin, mediaLoadedFromDb, mediaEmptyInDb, activeMemberName]);

  // تهيئة مكتبة «اقتباس اليوم» في Firestore أو إضافة الأمثال التراثية الجديدة تلقائياً عند دخول المشرف
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin || !quotesLoadedFromDb) {
      return;
    }
    if (quotesEmptyInDb) {
      if (quoteSeedingAttemptedRef.current) return;
      quoteSeedingAttemptedRef.current = true;
      void seedDefaultQuotesIfEmpty().catch(() => {
        quoteSeedingAttemptedRef.current = false;
      });
      return;
    }

    const dbQuoteIds = new Set(firestoreQuotesRef.current.map((q) => q.id));
    const hasMissingQuotes = DEFAULT_HERITAGE_QUOTES.some((q) => !dbQuoteIds.has(q.id));
    if (!hasMissingQuotes || quoteSeedingAttemptedRef.current) return;
    quoteSeedingAttemptedRef.current = true;
    void syncMissingDefaultQuotesForAdmin(firestoreQuotesRef.current).catch(() => {
      quoteSeedingAttemptedRef.current = false;
    });
  }, [authReady, firebaseUser, isAdmin, quotesLoadedFromDb, quotesEmptyInDb, heritageQuotes.length]);

  // تهيئة قاعدة البيانات بالبيانات الأولية أو مزامنة أي مقالات مدمجة جديدة أو محدثة تلقائياً عند دخول المسؤول
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin || !articlesLoadedFromDb) return;

    if (articlesEmptyInDb) {
      if (seedingAttemptedRef.current) return;
      seedingAttemptedRef.current = true;

      seedInitialFirestoreDataIfEmpty(firebaseUser)
        .then((seeded) => {
          if (seeded) {
            notify('تمت تهيئة قاعدة بيانات ويكي فيلي السحابية بالمقالات والسير الذاتية المبدئية بنجاح.');
          }
        })
        .catch(() => {
          seedingAttemptedRef.current = false;
        });
      return;
    }

    const dbIdSet = new Set(firestoreArticleIds);
    const hasMissingBuiltIn = BUILT_IN_SYNC_ARTICLE_IDS.some(
      (id) => !dbIdSet.has(id) && !sessionDeletedIdsRef.current.has(id)
    );
    if (hasMissingBuiltIn && !seedingAttemptedRef.current) {
      seedingAttemptedRef.current = true;
      syncMissingBuiltInArticlesForAdmin([
        ...firestoreArticleIds,
        ...Array.from(sessionDeletedIdsRef.current)
      ])
        .then((syncedCount) => {
          if (syncedCount > 0) {
            notify(
              `تمت مزامنة ${syncedCount} مقالة ومدخلاً جديداً من إصدار ويكي فيلي 2.0 إلى قاعدة البيانات بنجاح.`
            );
          }
        })
        .catch(() => {
          seedingAttemptedRef.current = false;
          notify('تعذرت مزامنة المقالات الجديدة مع قاعدة البيانات السحابية تلقائياً.', 'error');
        });
    }

    const builtInById = new Map(INITIAL_ARTICLES.map((art) => [art.id, art]));
    const hasOutdatedBuiltIn = firestoreArticlesRef.current.some((docArt) => {
      if (!BUILT_IN_REFRESH_ARTICLE_IDS.includes(docArt.id)) return false;
      const builtIn = builtInById.get(docArt.id);
      return Boolean(builtIn && (docArt.updatedAt || '') < (builtIn.updatedAt || ''));
    });
    if (hasOutdatedBuiltIn && !refreshAttemptedRef.current) {
      refreshAttemptedRef.current = true;
      void syncUpdatedBuiltInArticlesForAdmin(firestoreArticlesRef.current)
        .then((refreshedCount) => {
          if (refreshedCount > 0) {
            notify(`تم تحديث ${refreshedCount} مقالة قائمة بأحدث بيانات إصدار ويكي فيلي 2.0.`);
          }
        })
        .catch(() => {
          refreshAttemptedRef.current = false;
        });
    }
  }, [authReady, firebaseUser, isAdmin, articlesLoadedFromDb, articlesEmptyInDb, firestoreArticleIds]);

  // تحديث اسم مدير التوثيق + ترحيل المقالات القديمة إلى هيكلية البوابات التسع مرة واحدة عند دخول المشرف
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin || !articlesLoadedFromDb || articlesEmptyInDb) {
      return;
    }
    const MIGRATION_KEY = 'wiki_feyli_supervisor_migrated_v1';
    try {
      if (window.localStorage.getItem(MIGRATION_KEY) !== '1' && !supervisorRenameMigratedRef.current) {
        supervisorRenameMigratedRef.current = true;
        void migrateSupervisorNameInFirestore()
          .then(() => {
            try {
              window.localStorage.setItem(MIGRATION_KEY, '1');
            } catch {
              // ignore storage unavailability
            }
          })
          .catch(() => {
            supervisorRenameMigratedRef.current = false;
          });
      }
    } catch {
      // ignore storage unavailability
    }

    const PORTAL_MIGRATION_KEY = 'wiki_feyli_9portal_migrated_v1';
    try {
      if (window.localStorage.getItem(PORTAL_MIGRATION_KEY) === '1') return;
    } catch {
      // ignore storage unavailability
    }
    if (portalMigrationAttemptedRef.current) return;
    portalMigrationAttemptedRef.current = true;
    void migrateLegacyFirestorePortalsForAdmin()
      .then((migratedCount) => {
        try {
          window.localStorage.setItem(PORTAL_MIGRATION_KEY, '1');
        } catch {
          // ignore storage unavailability
        }
        if (migratedCount > 0) {
          notify(`تم ترحيل ${migratedCount} مقالة في قاعدة البيانات إلى هيكلية البوابات التسع بنجاح.`);
        }
      })
      .catch(() => {
        portalMigrationAttemptedRef.current = false;
      });
  }, [authReady, firebaseUser, isAdmin, articlesLoadedFromDb, articlesEmptyInDb]);

  // اشتراك المراجعات المعلقة وسجل الإشراف والمشرفين والمستخدمين وإحصائيات المقالات حسب الصلاحية
  useEffect(() => {
    if (!authReady) return;
    const unsubPending = subscribePendingRevisions(firebaseUser, isAdmin, setPendingRevisions);
    const unsubLog = subscribeAdminReviewLog(isAdmin, setReviewLog);
    const unsubMembers = subscribeAdminMembers(isAdmin, setMembers);
    const unsubUsers = subscribeRegisteredUsers(isAdmin, setRegisteredUsers);
    const unsubMetrics = subscribeAdminArticleMetrics(isAdmin, setFirestoreArticleMetrics);
    return () => {
      unsubPending();
      unsubLog();
      unsubMembers();
      unsubUsers();
      unsubMetrics();
    };
  }, [authReady, firebaseUser, isAdmin]);

  // تسجيل زيارة فعلية للمقالة عند قراءتها (مرة واحدة لكل انتقال إلى مقالة)
  useEffect(() => {
    const isReadingArticle =
      (!isAdminRoute && publicPage === 'article') ||
      (isAdminRoute && adminInspectingArticle);
    if (!isReadingArticle || !selectedArticleId) {
      lastTrackedViewRef.current = '';
      return;
    }
    const visitKey = `${selectedArticleId}:${isAdminRoute ? 'admin' : 'public'}`;
    if (lastTrackedViewRef.current === visitKey) return;
    lastTrackedViewRef.current = visitKey;

    const dateKey = getTodayDateKey();
    const timestamp = formatCurrentTimestamp();
    setLocalArticleMetrics(recordLocalArticleEvent(selectedArticleId, 'view', dateKey, timestamp));
    if (firebaseUser?.emailVerified && !articlesEmptyInDb) {
      void recordArticleMetricInFirestore(selectedArticleId, 'view', dateKey, timestamp);
    }
  }, [
    isAdminRoute,
    adminInspectingArticle,
    publicPage,
    selectedArticleId,
    firebaseUser,
    articlesEmptyInDb
  ]);

  // مزامنة اسم المشرف النشط عند تغير قائمة الأعضاء
  useEffect(() => {
    if (members.length === 0) return;
    const currentExists = members.some(
      (m) => m.name === activeMemberName && m.status === 'active'
    );
    if (!currentExists) {
      const firstActive = members.find((m) => m.status === 'active') ?? members[0];
      if (firstActive) {
        setActiveMemberName(firstActive.name);
      }
    }
  }, [members, activeMemberName]);

  const hasExactSelectedArticle = useMemo(() => {
    return articles.some((a) => a.id === selectedArticleId);
  }, [articles, selectedArticleId]);

  const currentArticleBase = useMemo(() => {
    return articles.find((a) => a.id === selectedArticleId) ?? articles[0] ?? null;
  }, [articles, selectedArticleId]);

  const {
    bookmarkedIds,
    isBookmarked,
    toggleBookmark,
    removeBookmark,
    clearBookmarks
  } = useBookmarks();

  // اشتراك رسائل النقاش وإحصاءات المشاهدات للمقالة المفتوحة فعلياً فقط
  useEffect(() => {
    const viewingArticle =
      (!isAdminRoute && publicPage === 'article') ||
      (isAdminRoute && adminInspectingArticle);
    if (!viewingArticle || !currentArticleBase || articlesEmptyInDb) {
      setActiveArticleTalkMessages(currentArticleBase?.talkMessages ?? []);
      setActiveArticleFirestoreMetric(null);
      return;
    }
    const unsubTalk = subscribeArticleTalkMessages(
      currentArticleBase.id,
      setActiveArticleTalkMessages
    );
    const unsubMetric =
      isAdminRoute && adminInspectingArticle
        ? subscribeArticleMetricById(currentArticleBase.id, setActiveArticleFirestoreMetric)
        : () => {};
    if (!(isAdminRoute && adminInspectingArticle)) {
      setActiveArticleFirestoreMetric(null);
    }
    return () => {
      unsubTalk();
      unsubMetric();
    };
  }, [
    currentArticleBase?.id,
    articlesEmptyInDb,
    isAdminRoute,
    adminInspectingArticle,
    publicPage
  ]);

  const currentArticle = useMemo(() => {
    if (!currentArticleBase) return null;
    return {
      ...currentArticleBase,
      talkMessages: articlesEmptyInDb
        ? currentArticleBase.talkMessages
        : activeArticleTalkMessages
    };
  }, [currentArticleBase, articlesEmptyInDb, activeArticleTalkMessages]);

  const relatedArticlesForCurrent = useMemo(() => {
    if (!currentArticleBase) return [];
    const currentCats = new Set(currentArticleBase.categories ?? []);
    const currentSubs = new Set(currentArticleBase.subcategories ?? []);
    return articles
      .filter((candidate) => candidate.id !== currentArticleBase.id)
      .map((candidate) => {
        let score = 0;
        if (candidate.portal === currentArticleBase.portal) score += 5;
        for (const sub of candidate.subcategories ?? []) {
          if (currentSubs.has(sub)) score += 4;
        }
        for (const cat of candidate.categories ?? []) {
          if (currentCats.has(cat)) score += 3;
        }
        if (
          currentArticleBase.articleType &&
          candidate.articleType === currentArticleBase.articleType
        ) {
          score += 1;
        }
        return { candidate, score };
      })
      .filter((entry) => entry.score > 0)
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        return (b.candidate.updatedAt || '').localeCompare(a.candidate.updatedAt || '');
      })
      .slice(0, 4)
      .map((entry) => entry.candidate);
  }, [articles, currentArticleBase]);

  const currentArticleMetric = useMemo<ArticleMetricRecord | null>(() => {
    if (!currentArticleBase) return null;
    const fsForArticle =
      activeArticleFirestoreMetric && activeArticleFirestoreMetric.articleId === currentArticleBase.id
        ? activeArticleFirestoreMetric
        : firestoreArticleMetrics[currentArticleBase.id];
    const locForArticle = localArticleMetrics[currentArticleBase.id];
    if (!fsForArticle && !locForArticle) return null;
    const combined = mergeArticleMetrics(
      fsForArticle ? { [currentArticleBase.id]: fsForArticle } : {},
      locForArticle ? { [currentArticleBase.id]: locForArticle } : {}
    );
    return combined[currentArticleBase.id] ?? null;
  }, [
    currentArticleBase,
    activeArticleFirestoreMetric,
    firestoreArticleMetrics,
    localArticleMetrics
  ]);

  const pendingForCurrentArticle = useMemo(() => {
    if (!currentArticle) return [];
    return pendingRevisions.filter((r) => r.articleId === currentArticle.id);
  }, [pendingRevisions, currentArticle]);

  const existingTitles = useMemo(() => articles.map((a) => a.name), [articles]);

  const directoryFilteredArticles = useMemo(() => {
    return articles.filter((a) => {
      const matchPortal = selectedPortal === 'الكل' || a.portal === selectedPortal;
      const matchCat =
        selectedCategory === 'الكل' || a.categories.includes(selectedCategory);
      const matchSub =
        selectedSubcategory === 'الكل' ||
        getEffectiveSubcategories(a).includes(selectedSubcategory);
      return matchPortal && matchCat && matchSub;
    });
  }, [articles, selectedPortal, selectedCategory, selectedSubcategory]);

  // تحديث وسوم SEO و OpenGraph و Canonical و Schema.org JSON-LD ديناميكياً لكل مسار
  useEffect(() => {
    if (isAdminRoute) {
      applySeoMetadata({ kind: 'admin' }, settings, lang);
      return;
    }
    if (publicPage === 'about') {
      applySeoMetadata({ kind: 'about', articles }, settings, lang);
      return;
    }
    if (publicPage === 'search') {
      applySeoMetadata({ kind: 'search', query: searchQuery }, settings, lang);
      return;
    }
    if (publicPage === 'legal') {
      applySeoMetadata({ kind: 'legal' }, settings, lang);
      return;
    }
    if (publicPage === 'contributions') {
      applySeoMetadata({ kind: 'contributions' }, settings, lang);
      return;
    }
    if (publicPage === 'sitemap') {
      applySeoMetadata({ kind: 'sitemap', articles }, settings, lang);
      return;
    }
    if (publicPage === 'not-found' || (publicPage === 'article' && !hasExactSelectedArticle)) {
      applySeoMetadata(
        { kind: 'not-found', path: notFoundPath || window.location.pathname },
        settings,
        lang
      );
      return;
    }
    if (publicPage === 'article' && currentArticle) {
      applySeoMetadata({ kind: 'article', article: currentArticle }, settings, lang);
      return;
    }
    if (publicPage === 'directory') {
      applySeoMetadata(
        {
          kind: 'directory',
          portal: selectedPortal,
          category: selectedCategory,
          subcategory: selectedSubcategory,
          filteredArticles: directoryFilteredArticles
        },
        settings,
        lang
      );
      return;
    }
    applySeoMetadata({ kind: 'home', articles }, settings, lang);
  }, [
    isAdminRoute,
    publicPage,
    currentArticle,
    hasExactSelectedArticle,
    searchQuery,
    notFoundPath,
    selectedPortal,
    selectedCategory,
    selectedSubcategory,
    directoryFilteredArticles,
    articles,
    settings,
    lang
  ]);

  // ---------------- دوال تسجيل الدخول والتسجيل (بريد ورمز + Google) ----------------
  const mapAuthErrorMessage = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : err instanceof Error
          ? err.message
          : '';
    if (code.includes('operation-not-allowed')) {
      return t3(
        lang,
        'تسجيل الدخول بالبريد والرمز غير مفعّل حالياً في Firebase Console. يرجى تفعيل مزوّد Email/Password من إعدادات Authentication.',
        'چوونە ژوورەوە وە ئیمەیڵ و تێپەڕەوشە لە Firebase چالاک نەکریایە.',
        'Email/Password sign-in is not yet enabled in Firebase Console Authentication providers.'
      );
    }
    if (code.includes('email-already-in-use')) {
      return t3(
        lang,
        'هذا البريد الإلكتروني مسجّل مسبقاً. يرجى تسجيل الدخول به أو استعادة الرمز السري.',
        'ئەم ئیمەیڵە پێشتر تۆمار کریایە. تکایە بچۆ ژوورەوە.',
        'This email is already registered. Please sign in or reset your password.'
      );
    }
    if (
      code.includes('invalid-credential') ||
      code.includes('wrong-password') ||
      code.includes('user-not-found')
    ) {
      return t3(
        lang,
        'البريد الإلكتروني أو الرمز السري غير صحيح.',
        'ئیمەیڵ یا تێپەڕەوشە هەڵەیە.',
        'Invalid email or password.'
      );
    }
    if (code.includes('weak-password')) {
      return t3(
        lang,
        'الرمز السري ضعيف جداً. يرجى اختيار رمز مكوّن من 6 أحرف أو أرقام على الأقل.',
        'تێپەڕەوشەکە زۆر لاوازە. لانی کەم 6 پیت یا ژمارە بنویس.',
        'Password is too weak. Please use at least 6 characters.'
      );
    }
    if (code.includes('invalid-email')) {
      return t3(
        lang,
        'صيغة البريد الإلكتروني غير صحيحة.',
        'شێوەی ئیمەیڵەکە هەڵەیە.',
        'Please enter a valid email address.'
      );
    }
    if (code.includes('too-many-requests')) {
      return t3(
        lang,
        'تم تنفيذ محاولات كثيرة متتالية. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.',
        'هەوڵی زۆر درایە. کەمێگ بوەستە و دووبارە هەوڵ بدە.',
        'Too many attempts. Please wait a moment and try again.'
      );
    }
    if (code.includes('popup-closed-by-user')) {
      return t3(
        lang,
        'تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية.',
        'پەنجەرەی چوونە ژوورەوە داخرا پێش تەواوبوون.',
        'Sign-in popup was closed before completing.'
      );
    }
    return t3(
      lang,
      'تعذر إتمام العملية. يرجى التحقق من البيانات والمحاولة مرة أخرى.',
      'نەتوانریا کردارەکە تەواو بکرێد. دووبارە هەوڵ بدە.',
      'Unable to complete authentication. Please try again.'
    );
  };

  const handleOpenAuthModal = (mode: AuthModalMode = 'signin') => {
    setAuthError(null);
    setAuthModalMode(mode);
    setIsAuthModalOpen(true);
  };

  const handleSignInWithGoogle = async () => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const adminFlag = await checkIsUserAdmin(cred.user);
      await upsertUserProfileInFirestore(cred.user, {
        isAdmin: adminFlag,
        timestamp: formatCurrentTimestamp()
      }).catch(() => {});
      notify('تم تسجيل الدخول بحساب Google وحفظ بياناتك بنجاح.');
    } catch (err) {
      const message = mapAuthErrorMessage(err);
      setAuthError(message);
      notify(message, 'error');
      throw new Error(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignInWithEmail = async (email: string, password: string) => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      const adminFlag = await checkIsUserAdmin(cred.user);
      await upsertUserProfileInFirestore(cred.user, {
        isAdmin: adminFlag,
        timestamp: formatCurrentTimestamp()
      }).catch(() => {});
      notify('تم تسجيل الدخول بالبريد الإلكتروني بنجاح.');
    } catch (err) {
      const message = mapAuthErrorMessage(err);
      setAuthError(message);
      throw new Error(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleRegisterWithEmail = async (
    displayName: string,
    email: string,
    password: string
  ) => {
    if (isSigningIn) return;
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName });
      await upsertUserProfileInFirestore(cred.user, {
        displayName,
        isAdmin: false,
        timestamp: formatCurrentTimestamp()
      });
      await sendEmailVerification(cred.user).catch(() => {});
      setFirebaseUser(auth.currentUser);
      notify(
        'تم إنشاء الحساب وحفظه في قاعدة البيانات بنجاح! أرسلنا رابط تفعيل إلى بريدك الإلكتروني.'
      );
    } catch (err) {
      const message = mapAuthErrorMessage(err);
      setAuthError(message);
      throw new Error(message);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleResetPassword = async (email: string) => {
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, email);
      notify('تم إرسال رابط استعادة الرمز السري إلى بريدك الإلكتروني.', 'info');
    } catch (err) {
      const message = mapAuthErrorMessage(err);
      setAuthError(message);
      throw new Error(message);
    }
  };

  const handleResendVerificationEmail = async () => {
    if (!firebaseUser) return;
    try {
      await sendEmailVerification(firebaseUser);
      notify('تم إعادة إرسال رابط تفعيل البريد الإلكتروني إلى صندوق الوارد.', 'info');
    } catch (err) {
      notify(mapAuthErrorMessage(err), 'error');
    }
  };

  const handleRefreshVerificationStatus = async () => {
    if (!firebaseUser) return;
    try {
      await reload(firebaseUser);
      await firebaseUser.getIdToken(true);
      const refreshedUser = auth.currentUser;
      setFirebaseUser(refreshedUser);
      if (refreshedUser) {
        const adminFlag = await checkIsUserAdmin(refreshedUser);
        setIsAdmin(adminFlag);
        await upsertUserProfileInFirestore(refreshedUser, {
          isAdmin: adminFlag,
          timestamp: formatCurrentTimestamp()
        }).catch(() => {});
        if (refreshedUser.emailVerified) {
          notify('تم تأكيد تفعيل بريدك الإلكتروني بنجاح! يمكنك الآن إرسال المساهمات.');
        } else {
          notify('البريد الإلكتروني لم يُفعّل بعد. يرجى فتح رابط التفعيل في بريدك أولاً.', 'info');
        }
      }
    } catch {
      notify('تعذر تحديث حالة تفعيل الحساب. حاول مرة أخرى.', 'error');
    }
  };

  const handleToggleRegisteredUserStatus = async (
    uid: string,
    nextStatus: UserAccountStatus
  ) => {
    try {
      await updateRegisteredUserStatusInFirestore(uid, nextStatus);
      notify(nextStatus === 'suspended' ? 'تم تعليق حساب المستخدم.' : 'تم تفعيل حساب المستخدم.');
    } catch {
      notify('تعذر تحديث حالة المستخدم في قاعدة البيانات.', 'error');
    }
  };

  const handleChangeRegisteredUserRole = async (uid: string, nextRole: UserAccountRole) => {
    try {
      await updateRegisteredUserRoleInFirestore(uid, nextRole);
      notify('تم تحديث دور المستخدم في قاعدة البيانات.');
    } catch {
      notify('تعذر تحديث دور المستخدم.', 'error');
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setAdminInspectingArticle(false);
      notify('تم تسجيل الخروج من الحساب.', 'info');
    } catch {
      notify('حدث خطأ أثناء تسجيل الخروج.', 'error');
    }
  };

  const handleNavigateHome = () => {
    pushRoutePath(getHomePath());
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setPublicPage('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateAbout = () => {
    pushRoutePath(getAboutPath());
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setPublicPage('about');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSearch = (query = '') => {
    const trimmed = query.trim();
    setSearchQuery(trimmed);
    pushRoutePath(getSearchPath(trimmed));
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setPublicPage('search');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateLegal = () => {
    pushRoutePath(getLegalPath());
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setPublicPage('legal');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateContributions = () => {
    pushRoutePath(getContributionsPath());
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setPublicPage('contributions');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNavigateSitemap = () => {
    pushRoutePath(getSitemapPath());
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setPublicPage('sitemap');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenDirectory = () => {
    setSelectedPortal('الكل');
    setSelectedCategory('الكل');
    setSelectedSubcategory('الكل');
    setPublicPage('directory');
    pushRoutePath(getDirectoryPath());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateExitAdmin = () => {
    handleNavigateHome();
  };

  const handleOpenAdmin = () => {
    pushRoutePath('/admin');
    setIsAdminRoute(true);
    setAdminInspectingArticle(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenArticle = (
    articleId: string,
    tab: ArticleTab = 'read',
    fromAdmin = false
  ) => {
    setSelectedArticleId(articleId);
    setArticleTab(tab);
    if (fromAdmin) {
      setAdminInspectingArticle(true);
    } else {
      setPublicPage('article');
      pushRoutePath(getArticlePath(articleId, tab));
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleArticleTabChange = (tab: ArticleTab) => {
    setArticleTab(tab);
    if (!isAdminRoute && currentArticle) {
      pushRoutePath(getArticlePath(currentArticle.id, tab), true);
    }
  };

  const wikiAutoLinkIndex = useMemo(() => buildWikiAutoLinkIndex(articles), [articles]);

  const resolveWikiLinkHref = useMemo(() => {
    return (targetTitle: string): string | null => {
      const normalized = targetTitle.trim();
      const exactArticle = articles.find((a) => a.name === normalized);
      if (exactArticle) return getArticlePath(exactArticle.id);
      const aliasedId = wikiAutoLinkIndex.aliasToArticleId[normalized];
      if (aliasedId && articles.some((a) => a.id === aliasedId)) {
        return getArticlePath(aliasedId);
      }
      if (articles.some((a) => a.categories.includes(normalized))) {
        return getCategoryPath(normalized);
      }
      if (articles.some((a) => getEffectiveSubcategories(a).includes(normalized))) {
        return getSubcategoryPath(normalized);
      }
      return null;
    };
  }, [articles, wikiAutoLinkIndex]);

  const resolveWikiLinkPreview = useMemo(() => {
    const buildExcerpt = (rawSummary: string, maxLen = 210): string => {
      const clean = stripWikitext(rawSummary);
      if (clean.length <= maxLen) return clean;
      const cut = clean.slice(0, maxLen);
      const lastSpace = cut.lastIndexOf(' ');
      return `${(lastSpace > 120 ? cut.slice(0, lastSpace) : cut).trim()}…`;
    };

    return (targetTitle: string): WikiLinkPreview | null => {
      const normalized = targetTitle.trim();
      if (!normalized) return null;

      const aliasedId = wikiAutoLinkIndex.aliasToArticleId[normalized];
      const matchedArticle =
        articles.find((a) => a.name === normalized) ??
        (aliasedId ? articles.find((a) => a.id === aliasedId) : undefined);

      if (matchedArticle) {
        const stubInfo = evaluateArticleStubStatus(matchedArticle);
        const loc = getLocalizedArticle(matchedArticle, lang);
        return {
          kind: 'article',
          articleId: matchedArticle.id,
          title: loc.name,
          subtitle: loc.subtitle,
          portal: matchedArticle.portal,
          summary: buildExcerpt(loc.summary),
          imageUrl: resolvePreviewThumbnail(matchedArticle.imageUrl, matchedArticle.portal),
          initials: matchedArticle.initials,
          accentTone: matchedArticle.accentTone,
          isStub: stubInfo.isStub,
          isFeatured: Boolean(matchedArticle.isFeatured)
        };
      }

      const categoryArticles = articles.filter((a) => a.categories.includes(normalized));
      if (categoryArticles.length > 0) {
        const firstArt = categoryArticles[0];
        const localizedCat = translateCategory(normalized, lang);
        return {
          kind: 'category',
          title: localizedCat,
          count: categoryArticles.length,
          imageUrl: resolvePreviewThumbnail(firstArt?.imageUrl, firstArt?.portal),
          summary: t3(
            lang,
            `يجمع هذا التصنيف ${categoryArticles.length} ${
              categoryArticles.length === 1 ? 'مقالة موثقة' : 'مقالات موثقة'
            } في ويكي فيلي مرتبطة بموضوع «${normalized}».`,
            `ئێ پۆلێنە ${categoryArticles.length} وتار بەڵگەنامەکریای لە ویکی فیلی دەربارەی «${localizedCat}» کۆ دەکاتەوە.`,
            `This category collects ${categoryArticles.length} documented ${
              categoryArticles.length === 1 ? 'entry' : 'entries'
            } in Wiki Feyli related to "${localizedCat}".`
          ),
          relatedTitles: categoryArticles.slice(0, 3).map((a) => getLocalizedArticle(a, lang).name)
        };
      }

      const subcategoryArticles = articles.filter((a) =>
        getEffectiveSubcategories(a).includes(normalized)
      );
      if (subcategoryArticles.length > 0) {
        const firstArt = subcategoryArticles[0];
        const localizedSub = translateSubcategory(normalized, lang);
        return {
          kind: 'subcategory',
          title: localizedSub,
          count: subcategoryArticles.length,
          imageUrl: resolvePreviewThumbnail(firstArt?.imageUrl, firstArt?.portal),
          summary: t3(
            lang,
            `تصنيف فرعي يضم ${subcategoryArticles.length} ${
              subcategoryArticles.length === 1 ? 'مقالة موثقة' : 'مقالات موثقة'
            } حول «${normalized}» داخل الموسوعة.`,
            `ژێرپۆلێنێگە کە ${subcategoryArticles.length} وتار بەڵگەنامەکریای دەربارەی «${localizedSub}» لە موسوعەدا لە خۆ دەگرێد.`,
            `Subcategory containing ${subcategoryArticles.length} documented ${
              subcategoryArticles.length === 1 ? 'entry' : 'entries'
            } on "${localizedSub}".`
          ),
          relatedTitles: subcategoryArticles
            .slice(0, 3)
            .map((a) => getLocalizedArticle(a, lang).name)
        };
      }

      return {
        kind: 'missing',
        title: normalized,
        imageUrl: DEFAULT_SOCIAL_PREVIEW_IMAGE,
        summary: t3(
          lang,
          `لم تُكتب مقالة مستقلة بعنوان «${normalized}» بعد في ويكي فيلي. انقر للبدء بكتابتها الآن ليتم ربطها تلقائياً باللون الأزرق في جميع المقالات.`,
          `هێشتا وتارێگ سەربەخۆ وە ناو «${normalized}» لە ویکی فیلی نەنووسیایە. کلیک بکە ئەڕا دەستپێکردن و نووسینی ئێستا.`,
          `No standalone article titled "${normalized}" exists in Wiki Feyli yet. Click to start writing it now and automatically link it across all articles.`
        )
      };
    };
  }, [articles, wikiAutoLinkIndex, lang]);

  const handleWikiLinkClick = (targetTitle: string, fromAdmin = false) => {
    const normalized = targetTitle.trim();
    const exactArticle = articles.find((a) => a.name === normalized);
    if (exactArticle) {
      handleOpenArticle(exactArticle.id, 'read', fromAdmin);
      return;
    }

    const aliasedId = wikiAutoLinkIndex.aliasToArticleId[normalized];
    if (aliasedId && articles.some((a) => a.id === aliasedId)) {
      handleOpenArticle(aliasedId, 'read', fromAdmin);
      return;
    }

    if (!fromAdmin) {
      const matchingCategoryArticle = articles.find((a) =>
        a.categories.includes(normalized)
      );
      if (matchingCategoryArticle) {
        handleSelectGlobalCategory(normalized);
        return;
      }
      const matchingSubcategoryArticle = articles.find((a) =>
        getEffectiveSubcategories(a).includes(normalized)
      );
      if (matchingSubcategoryArticle) {
        handleSelectGlobalSubcategory(normalized);
        return;
      }
    }

    openNewArticleModal(normalized);
  };

  const handleSelectPortal = (portal: WikiPortal | 'الكل') => {
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setSelectedPortal(portal);
    setSelectedCategory('الكل');
    setSelectedSubcategory('الكل');
    setFocusedMapArticleId(null);
    setPublicPage('directory');
    pushRoutePath(getPortalPath(portal));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPlaceOnMap = (articleId: string) => {
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setSelectedPortal('المدن والمعالم والأسواق');
    setSelectedCategory('الكل');
    setSelectedSubcategory('الكل');
    setFocusedMapArticleId(articleId);
    setPublicPage('directory');
    pushRoutePath(getPortalPath('المدن والمعالم والأسواق'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGlobalCategory = (category: string) => {
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setSelectedPortal('الكل');
    setSelectedCategory(category);
    setSelectedSubcategory('الكل');
    setPublicPage('directory');
    pushRoutePath(getCategoryPath(category, 'الكل'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDirectoryCategory = (category: string) => {
    setSelectedCategory(category);
    setSelectedSubcategory('الكل');
    setPublicPage('directory');
    pushRoutePath(getCategoryPath(category, selectedPortal));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectGlobalSubcategory = (subcategory: string) => {
    setIsAdminRoute(false);
    setAdminInspectingArticle(false);
    setSelectedPortal('الكل');
    setSelectedCategory('الكل');
    setSelectedSubcategory(subcategory);
    setPublicPage('directory');
    pushRoutePath(getSubcategoryPath(subcategory, 'الكل', 'الكل'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectDirectorySubcategory = (subcategory: string) => {
    setSelectedSubcategory(subcategory);
    setPublicPage('directory');
    pushRoutePath(getSubcategoryPath(subcategory, selectedPortal, selectedCategory));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ---------------- عمليات الإدارة والمشرفين ----------------
  const handleChangeActiveMember = (memberName: string) => {
    setActiveMemberName(memberName);
    notify(`تم التبديل إلى حساب المشرف: ${memberName}`, 'info');
  };

  const handleAddMember = async ({
    name,
    roleTitle,
    specialty
  }: {
    name: string;
    roleTitle: string;
    specialty: string;
  }) => {
    if (!isAdmin) return;
    const newMember: MemberAccount = {
      id: `mem-${Date.now()}`,
      name,
      roleTitle,
      specialty,
      status: 'active',
      joinedAt: formatCurrentTimestamp().slice(0, 10)
    };
    try {
      await addMemberInFirestore(newMember);
      setActiveMemberName(newMember.name);
      notify(`تم إنشاء حساب «${name}» (${roleTitle}) في قاعدة البيانات بنجاح.`);
    } catch {
      notify('تعذر حفظ حساب المشرف الجديد في قاعدة البيانات.', 'error');
    }
  };

  const handleToggleMemberStatus = async (memberId: string) => {
    if (!isAdmin) return;
    const target = members.find((m) => m.id === memberId);
    if (!target) return;

    const activeCount = members.filter((m) => m.status === 'active').length;
    if (target.status === 'active' && activeCount <= 1) {
      notify('يجب الإبقاء على حساب إداري نشط واحد على الأقل.', 'error');
      return;
    }

    const nextStatus: 'active' | 'suspended' =
      target.status === 'active' ? 'suspended' : 'active';
    try {
      await toggleMemberStatusInFirestore(memberId, nextStatus);
      notify(
        nextStatus === 'suspended'
          ? `تم تعليق حساب «${target.name}» مؤقتاً.`
          : `تم تفعيل حساب «${target.name}».`,
        'info'
      );
    } catch {
      notify('تعذر تحديث حالة حساب المشرف.', 'error');
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!isAdmin) return;
    if (members.length <= 1) {
      notify('لا يمكن حذف الحساب الوحيد في النظام.', 'error');
      return;
    }
    const target = members.find((m) => m.id === memberId);
    if (!target) return;

    try {
      await removeMemberInFirestore(memberId);
      notify(`تم حذف حساب «${target.name}».`, 'info');
    } catch {
      notify('تعذر حذف حساب المشرف من قاعدة البيانات.', 'error');
    }
  };

  const handleUpdateSettings = async (nextSettings: SystemSettings) => {
    if (!isAdmin) return;
    try {
      await saveSystemSettingsInFirestore(nextSettings);
      notify('تم حفظ إعدادات النظام العام لويكي فيلي في السحابة بنجاح.');
    } catch {
      notify('تعذر حفظ إعدادات النظام.', 'error');
    }
  };

  // ---------------- إدارة «اقتباس اليوم» من التراث الفيلي ----------------
  const ensureQuotesSeededForAdmin = async (): Promise<boolean> => {
    if (!quotesEmptyInDb) return true;
    try {
      await seedDefaultQuotesIfEmpty();
      quoteSeedingAttemptedRef.current = true;
      return true;
    } catch {
      notify('تعذر تهيئة مكتبة اقتباسات التراث الفيلي في قاعدة البيانات.', 'error');
      return false;
    }
  };

  const handleSaveHeritageQuote = async (payload: {
    id?: string;
    text: string;
    originalText: string;
    author: string;
    source: string;
    theme: HeritageQuoteTheme;
    isActive: boolean;
    isPinned: boolean;
    scheduledDate: string;
  }) => {
    if (!isAdmin || !firebaseUser) return;
    const ready = await ensureQuotesSeededForAdmin();
    if (!ready) return;

    const todayDate = formatCurrentTimestamp().slice(0, 10);
    const isEditing = Boolean(payload.id && heritageQuotes.some((q) => q.id === payload.id));
    try {
      await upsertHeritageQuoteInFirestore({
        quote: {
          ...payload,
          updatedBy: activeMemberName,
          updatedAtDisplay: todayDate
        },
        existingQuotes: heritageQuotes
      });
      notify(
        payload.isPinned
          ? 'تم حفظ الاقتباس وتثبيته كـ «اقتباس اليوم» في الصفحة الرئيسية بنجاح.'
          : isEditing
            ? 'تم تحديث الاقتباس التراثي في قاعدة البيانات بنجاح.'
            : 'تمت إضافة الاقتباس التراثي الجديد إلى مكتبة «اقتباس اليوم» بنجاح.'
      );
    } catch {
      notify('تعذر حفظ الاقتباس في قاعدة البيانات. يرجى المحاولة مرة أخرى.', 'error');
    }
  };

  const handlePinHeritageQuote = async (quoteId: string, pin: boolean) => {
    if (!isAdmin || !firebaseUser) return;
    const ready = await ensureQuotesSeededForAdmin();
    if (!ready) return;

    const todayDate = formatCurrentTimestamp().slice(0, 10);
    try {
      await pinHeritageQuoteInFirestore({
        quoteId,
        pin,
        existingQuotes: heritageQuotes,
        updatedBy: activeMemberName,
        updatedAtDisplay: todayDate
      });
      notify(
        pin
          ? 'تم تثبيت الاقتباس المحدد كـ «اقتباس اليوم» على الصفحة الرئيسية.'
          : 'تم إلغاء التثبيت والعودة إلى التدوير اليومي التلقائي للاقتباسات.',
        'info'
      );
    } catch {
      notify('تعذر تحديث حالة تثبيت الاقتباس.', 'error');
    }
  };

  const handleToggleHeritageQuoteActive = async (quoteId: string, isActive: boolean) => {
    if (!isAdmin || !firebaseUser) return;
    const ready = await ensureQuotesSeededForAdmin();
    if (!ready) return;

    const activeCount = heritageQuotes.filter((q) => q.isActive).length;
    if (!isActive && activeCount <= 1) {
      notify('يجب الإبقاء على اقتباس مفعّل واحد على الأقل للعرض في الصفحة الرئيسية.', 'error');
      return;
    }

    const todayDate = formatCurrentTimestamp().slice(0, 10);
    try {
      await toggleHeritageQuoteActiveInFirestore({
        quoteId,
        isActive,
        updatedBy: activeMemberName,
        updatedAtDisplay: todayDate
      });
      notify(
        isActive
          ? 'تم تفعيل الاقتباس ضمن التدوير اليومي.'
          : 'تم إيقاف الاقتباس مؤقتاً عن التدوير اليومي.',
        'info'
      );
    } catch {
      notify('تعذر تحديث حالة تفعيل الاقتباس.', 'error');
    }
  };

  const handleDeleteHeritageQuote = async (quoteId: string) => {
    if (!isAdmin || !firebaseUser) return;
    if (heritageQuotes.length <= 1) {
      notify('لا يمكن حذف الاقتباس الوحيد المتبقي في المكتبة.', 'error');
      return;
    }
    const ready = await ensureQuotesSeededForAdmin();
    if (!ready) return;

    try {
      await deleteHeritageQuoteInFirestore(quoteId);
      notify('تم حذف الاقتباس من مكتبة التراث الفيلي.', 'info');
    } catch {
      notify('تعذر حذف الاقتباس من قاعدة البيانات.', 'error');
    }
  };

  // ---------------- إدارة معرض الفيديو والصور (بوابة الفيديو والصور) ----------------
  const ensureMediaSeededForAdmin = async (): Promise<boolean> => {
    if (!mediaEmptyInDb) return true;
    try {
      await seedDefaultMediaGalleryIfEmpty(activeMemberName);
      mediaSeedingAttemptedRef.current = true;
      return true;
    } catch {
      notify('تعذر تهيئة معرض الفيديو والصور في قاعدة البيانات.', 'error');
      return false;
    }
  };

  const handleSaveMediaItem = async (
    payload: Omit<MediaGalleryItem, 'id'> & { id?: string }
  ) => {
    if (!isAdmin || !firebaseUser) return;
    const ready = await ensureMediaSeededForAdmin();
    if (!ready) return;

    try {
      await upsertMediaGalleryItemInFirestore({
        item: {
          ...payload,
          createdBy: payload.createdBy || activeMemberName
        },
        existingItems: mediaGallery
      });
      notify(
        payload.id
          ? `تم تحديث مادة «${payload.title}» في بوابة الفيديو والصور.`
          : `تمت إضافة «${payload.title}» إلى بوابة الفيديو والصور بنجاح.`
      );
    } catch {
      notify('تعذر حفظ المادة في بوابة الفيديو والصور.', 'error');
    }
  };

  const handleDeleteMediaItem = async (mediaId: string) => {
    if (!isAdmin || !firebaseUser) return;
    const ready = await ensureMediaSeededForAdmin();
    if (!ready) return;

    try {
      await deleteMediaGalleryItemInFirestore(mediaId);
      notify('تم حذف المادة من معرض الفيديو والصور.', 'info');
    } catch {
      notify('تعذر حذف المادة من معرض الفيديو والصور.', 'error');
    }
  };

  // ---------------- عمليات المساهمات والمقالات ----------------
  const handleSubmitEditProposal = async ({
    articleId,
    proposedData,
    author,
    summary,
    publishDirectly
  }: {
    articleId: string;
    proposedData: ArticleSnapshot;
    author: string;
    summary: string;
    publishDirectly: boolean;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      notify('يرجى تسجيل الدخول بحساب Google الموثق لإرسال التعديل.', 'error');
      return;
    }

    const target = articles.find((a) => a.id === articleId);
    if (!target) return;

    if (articlesEmptyInDb) {
      if (!isAdmin) {
        notify(
          'بانتظار دخول المشرف العام لتهيئة أرشيف المقالات في قاعدة البيانات السحابية.',
          'info'
        );
        return;
      }
      try {
        await seedInitialFirestoreDataIfEmpty(firebaseUser);
        seedingAttemptedRef.current = true;
      } catch {
        notify('تعذر تهيئة أرشيف المقالات في قاعدة البيانات قبل حفظ التعديل.', 'error');
        return;
      }
    }

    const imageCheck = validateImageUrl(proposedData.imageUrl);
    if (settings.allowImageUrls && !imageCheck.valid) {
      notify(imageCheck.error ?? 'رابط الصورة غير صالح.', 'error');
      return;
    }

    const sanitizedProposedData: ArticleSnapshot = {
      ...proposedData,
      imageUrl: settings.allowImageUrls ? imageCheck.sanitized : (target.imageUrl ?? ''),
      imageCaption: settings.allowImageUrls
        ? (proposedData.imageCaption ?? '').trim()
        : (target.imageCaption ?? '')
    };

    const timestamp = formatCurrentTimestamp();
    const todayDate = timestamp.slice(0, 10);

    try {
      if (isAdmin && (publishDirectly || !settings.requireMemberApproval)) {
        const revId = `rev-${Date.now().toString().slice(-5)}`;
        const nextHistory = [
          ...target.history,
          {
            id: revId,
            timestamp,
            author,
            approver: activeMemberName,
            summary,
            status: 'approved' as const,
            snapshot: sanitizedProposedData
          }
        ];
        await publishArticleEditInFirestore(
          articleId,
          sanitizedProposedData,
          nextHistory,
          todayDate
        );
        trackArticleEvent(articleId, 'interaction');
        setArticleTab('read');
        notify('تم اعتماد ونشر التعديل على الصفحة في قاعدة البيانات بنجاح.');
        return;
      }

      const originalSnapshot: ArticleSnapshot = {
        name: target.name,
        subtitle: target.subtitle,
        portal: target.portal,
        articleType: inferArticleType(target),
        summary: target.summary,
        field: target.field,
        activeYears: target.activeYears,
        birthDate: target.birthDate ?? '',
        deathDate: target.deathDate ?? '',
        birthDeath: target.birthDeath,
        birthplace: target.birthplace,
        clanAffiliation: target.clanAffiliation ?? '',
        geographicLocation: target.geographicLocation ?? '',
        administrativeRegion: target.administrativeRegion ?? '',
        coordinates: target.coordinates ?? '',
        populationEstimate: target.populationEstimate ?? '',
        relatedClans: target.relatedClans ?? '',
        historicalEra: target.historicalEra ?? '',
        notableWorks: target.notableWorks,
        ...(target.infoboxRows ? { infoboxRows: target.infoboxRows } : {}),
        imageUrl: target.imageUrl ?? '',
        imageCaption: target.imageCaption ?? '',
        categories: target.categories,
        subcategories: getEffectiveSubcategories(target),
        ...(typeof target.isStub === 'boolean' ? { isStub: target.isStub } : {}),
        ...(typeof target.needsSources === 'boolean'
          ? { needsSources: target.needsSources }
          : {}),
        ...(typeof target.isFeatured === 'boolean' ? { isFeatured: target.isFeatured } : {}),
        sections: target.sections,
        references: target.references
      };

      const newPending: PendingRevision = {
        id: `pend-${Date.now().toString().slice(-5)}`,
        type: 'edit',
        articleId: target.id,
        articleName: sanitizedProposedData.name,
        author,
        summary,
        submittedAt: timestamp,
        status: 'pending',
        originalData: originalSnapshot,
        proposedData: sanitizedProposedData
      };

      await createPendingRevisionInFirestore(newPending, firebaseUser.uid);
      trackArticleEvent(articleId, 'interaction');
      setArticleTab('history');
      notify('تم إرسال مساهمتك إلى قاعدة البيانات! تخضع الآن لمراجعة الأعضاء المشرفين.');
    } catch {
      notify('تعذر حفظ المساهمة في قاعدة البيانات. يرجى المحاولة مرة أخرى.', 'error');
    }
  };

  const handleSubmitNewArticle = async ({
    snapshot,
    author,
    accentTone,
    designatedApprovers,
    protectionLevel,
    publishDirectly
  }: {
    snapshot: ArticleSnapshot;
    author: string;
    accentTone: AccentTone;
    designatedApprovers: string[];
    protectionLevel: ProtectionLevel;
    publishDirectly: boolean;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      notify('يرجى تسجيل الدخول بحساب Google الموثق لإضافة مقالة جديدة.', 'error');
      return;
    }

    const imageCheck = validateImageUrl(snapshot.imageUrl);
    if (settings.allowImageUrls && !imageCheck.valid) {
      notify(imageCheck.error ?? 'رابط الصورة غير صالح.', 'error');
      return;
    }
    const sanitizedSnapshot: ArticleSnapshot = {
      ...snapshot,
      imageUrl: settings.allowImageUrls ? imageCheck.sanitized : ''
    };

    const timestamp = formatCurrentTimestamp();
    const newId = `entry-${Date.now()}`;

    try {
      if (isAdmin && (publishDirectly || !settings.requireMemberApproval)) {
        const newArticle: Article = {
          ...sanitizedSnapshot,
          id: newId,
          initials: computeInitials(sanitizedSnapshot.name),
          accentTone,
          updatedAt: timestamp.slice(0, 10),
          protectionLevel,
          designatedApprovers,
          talkMessages: [],
          history: [
            {
              id: `rev-${Date.now().toString().slice(-5)}`,
              timestamp,
              author,
              approver: activeMemberName,
              summary: 'إنشاء وتوثيق الصفحة وتفعيل لوحة تحكمها المستقلة',
              status: 'approved',
              snapshot: sanitizedSnapshot
            }
          ]
        };

        await createArticleInFirestore(newArticle);
        setSelectedArticleId(newId);
        setArticleTab('read');
        if (isAdminRoute) {
          setAdminInspectingArticle(true);
        } else {
          setPublicPage('article');
          pushRoutePath(getArticlePath(newId, 'read'));
        }
        notify(`تم إنشاء صفحة «${sanitizedSnapshot.name}» في بوابة ${sanitizedSnapshot.portal}.`);
        return;
      }

      const pendingNew: PendingRevision = {
        id: `pend-${Date.now().toString().slice(-5)}`,
        type: 'new_article',
        articleId: newId,
        articleName: sanitizedSnapshot.name,
        author,
        summary: `طلب تسجيل صفحة جديدة في بوابة ${sanitizedSnapshot.portal}`,
        submittedAt: timestamp,
        status: 'pending',
        proposedData: sanitizedSnapshot,
        accentTone,
        designatedApprovers,
        protectionLevel
      };

      await createPendingRevisionInFirestore(pendingNew, firebaseUser.uid);
      notify(
        `تم إرسال مقالة «${snapshot.name}» للمراجعة! ستظهر في بوابة ${snapshot.portal} فور موافقة الأعضاء المشرفين.`
      );
    } catch {
      notify('تعذر حفظ المقالة في قاعدة البيانات. يرجى المحاولة مرة أخرى.', 'error');
    }
  };

  const handleApproveRevision = async (revisionId: string) => {
    if (!isAdmin) return;
    const targetRev = pendingRevisions.find((r) => r.id === revisionId);
    if (!targetRev) return;

    const timestamp = formatCurrentTimestamp();
    const revEntryId = `rev-${Date.now().toString().slice(-5)}`;
    const existingArticle = articles.find((a) => a.id === targetRev.articleId);

    try {
      await approveRevisionInFirestore({
        revision: targetRev,
        existingArticle,
        approverName: activeMemberName,
        timestamp,
        revEntryId
      });

      if (targetRev.type === 'new_article') {
        setSelectedArticleId(targetRev.articleId);
      }

      notify(
        targetRev.type === 'new_article'
          ? `تمت الموافقة على تسجيل «${targetRev.articleName}» ونشرها بتوقيع (${activeMemberName}).`
          : `تم تأكيد الموافقة ونشر تعديلات «${targetRev.articleName}» بتوقيع (${activeMemberName}).`
      );
    } catch {
      notify('تعذر اعتماد المساهمة في قاعدة البيانات.', 'error');
    }
  };

  const handleRejectRevision = async (revisionId: string, reason: string) => {
    if (!isAdmin) return;
    const targetRev = pendingRevisions.find((r) => r.id === revisionId);
    if (!targetRev) return;

    try {
      await rejectRevisionInFirestore({
        revision: targetRev,
        reason,
        reviewedBy: activeMemberName,
        timestamp: formatCurrentTimestamp()
      });
      notify(
        `تم رفض مساهمة «${targetRev.articleName}» وتوثيق السبب في سجل الإشراف.`,
        'info'
      );
    } catch {
      notify('تعذر تسجيل رفض المساهمة.', 'error');
    }
  };

  const handleRollbackRevision = async (
    articleId: string,
    targetSnapshot: ArticleSnapshot,
    revisionLabel: string
  ) => {
    if (!isAdmin || !firebaseUser) return;
    const target = articles.find((a) => a.id === articleId);
    if (!target) return;

    if (articlesEmptyInDb) {
      try {
        await seedInitialFirestoreDataIfEmpty(firebaseUser);
        seedingAttemptedRef.current = true;
      } catch {
        notify('تعذر تهيئة أرشيف المقالات قبل استرجاع النسخة.', 'error');
        return;
      }
    }

    const timestamp = formatCurrentTimestamp();
    const todayDate = timestamp.slice(0, 10);
    const nextHistory = [
      ...target.history,
      {
        id: `rev-${Date.now().toString().slice(-5)}`,
        timestamp,
        author: activeMemberName,
        approver: activeMemberName,
        summary: `استرجاع نسخة ${revisionLabel}`,
        status: 'approved' as const,
        snapshot: targetSnapshot
      }
    ];

    try {
      await publishArticleEditInFirestore(
        articleId,
        targetSnapshot,
        nextHistory,
        todayDate
      );
      trackArticleEvent(articleId, 'interaction');
      setArticleTab('read');
      notify(`تم استرجاع نسخة (${revisionLabel}) لمقالة «${target.name}» بنجاح.`);
    } catch {
      notify('تعذر استرجاع النسخة التاريخية في قاعدة البيانات.', 'error');
    }
  };

  const handleAddTalkMessage = async ({
    articleId,
    author,
    topic,
    text
  }: {
    articleId: string;
    author: string;
    topic: string;
    text: string;
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      notify('يرجى تسجيل الدخول بحساب Google الموثق لإضافة ملاحظة في صفحة النقاش.', 'error');
      return;
    }
    if (articlesEmptyInDb) {
      if (!isAdmin) {
        notify(
          'بانتظار دخول المشرف العام لتهيئة أرشيف المقالات في قاعدة البيانات السحابية.',
          'info'
        );
        return;
      }
      try {
        await seedInitialFirestoreDataIfEmpty(firebaseUser);
        seedingAttemptedRef.current = true;
      } catch {
        notify('تعذر تهيئة أرشيف المقالات في قاعدة البيانات قبل حفظ الملاحظة.', 'error');
        return;
      }
    }

    try {
      await addTalkMessageInFirestore({
        articleId,
        author,
        authorUid: firebaseUser.uid,
        role: isAdminRoute && isAdmin ? 'moderator' : 'visitor',
        topic,
        text,
        displayTimestamp: formatCurrentTimestamp()
      });
      trackArticleEvent(articleId, 'interaction');
      notify('تمت إضافة ملاحظتك إلى صفحة النقاش.');
    } catch {
      notify('تعذر حفظ الملاحظة في صفحة النقاش.', 'error');
    }
  };

  const handleUpdatePageControls = async ({
    articleId,
    portal,
    protectionLevel,
    designatedApprovers,
    imageUrl,
    imageCaption,
    categories,
    subcategories,
    isStub,
    historicalEra,
    historicalAdminDivision,
    coordinates,
    geographicLocation,
    administrativeRegion
  }: {
    articleId: string;
    portal: WikiPortal;
    protectionLevel: ProtectionLevel;
    designatedApprovers: string[];
    imageUrl: string;
    imageCaption: string;
    categories: string[];
    subcategories?: string[];
    isStub?: boolean;
    historicalEra?: string;
    historicalAdminDivision?: string;
    coordinates?: string;
    geographicLocation?: string;
    administrativeRegion?: string;
  }) => {
    if (!isAdmin || !firebaseUser) return;

    if (articlesEmptyInDb) {
      try {
        await seedInitialFirestoreDataIfEmpty(firebaseUser);
        seedingAttemptedRef.current = true;
      } catch {
        notify('تعذر تهيئة أرشيف المقالات في قاعدة البيانات قبل حفظ الإعدادات.', 'error');
        return;
      }
    }

    const imageCheck = validateImageUrl(imageUrl);
    if (settings.allowImageUrls && !imageCheck.valid) {
      notify(imageCheck.error ?? 'رابط الصورة غير صالح.', 'error');
      return;
    }

    const todayDate = formatCurrentTimestamp().slice(0, 10);
    const hasPlaceClassification =
      portal === 'المدن والمعالم والأسواق' ||
      historicalEra !== undefined ||
      historicalAdminDivision !== undefined ||
      coordinates !== undefined;
    try {
      await updateArticleControlsInFirestore(articleId, {
        portal,
        protectionLevel,
        designatedApprovers,
        imageUrl: settings.allowImageUrls ? imageCheck.sanitized : '',
        imageCaption,
        categories,
        subcategories,
        isStub,
        historicalEra,
        historicalAdminDivision,
        coordinates,
        geographicLocation,
        administrativeRegion,
        updatedAt: todayDate
      });
      notify(
        hasPlaceClassification
          ? 'تم حفظ إعدادات تحكم الصفحة وتصنيف الموقع الجغرافي وربطه تلقائياً بخرائط الموقع بنجاح.'
          : 'تم حفظ إعدادات تحكم الصفحة والتصنيفات ووسم البذرة في قاعدة البيانات بنجاح.'
      );
    } catch {
      notify('تعذر حفظ إعدادات تحكم الصفحة.', 'error');
    }
  };

  const handleLinkCategoryToPortal = async (payload: {
    portal: WikiPortal;
    categoryName: string;
    categoryKind: TaxonomyCategoryKind;
    alsoSyncArticles: boolean;
  }) => {
    if (!isAdmin || !firebaseUser) return;

    const cleanName = payload.categoryName.trim();
    if (!cleanName) return;

    const existing = portalTaxonomy[payload.portal];
    const baseMain = existing ? [...existing.mainCategories] : [];
    const baseSub = existing
      ? [...existing.subcategories]
      : [...(PORTAL_SUBCATEGORY_SUGGESTIONS[payload.portal] ?? [])];

    const nextMain =
      payload.categoryKind === 'main'
        ? Array.from(new Set([...baseMain, cleanName]))
        : baseMain;
    const nextSub =
      payload.categoryKind === 'sub'
        ? Array.from(new Set([...baseSub, cleanName]))
        : baseSub;

    const todayDate = formatCurrentTimestamp().slice(0, 10);

    try {
      await upsertPortalTaxonomyInFirestore({
        portal: payload.portal,
        mainCategories: nextMain,
        subcategories: nextSub,
        updatedBy: activeMemberName,
        updatedAtDisplay: todayDate
      });

      let movedCount = 0;
      if (payload.alsoSyncArticles && !articlesEmptyInDb) {
        movedCount = await batchReassignCategoryArticlesPortalInFirestore({
          articles,
          categoryName: cleanName,
          categoryKind: payload.categoryKind,
          targetPortal: payload.portal,
          updatedAt: todayDate
        });
      }

      notify(
        movedCount > 0
          ? `تم ربط «${cleanName}» ببوابة «${payload.portal}» ونقل ${movedCount} مقالة مرتبطة إليها.`
          : `تم ربط «${cleanName}» ببوابة «${payload.portal}» وحفظه في قاعدة البيانات.`
      );
    } catch {
      notify('تعذر حفظ ربط التصنيف بالبوابة في قاعدة البيانات.', 'error');
    }
  };

  const handleUnlinkCategoryFromPortal = async (payload: {
    portal: WikiPortal;
    categoryName: string;
    categoryKind: TaxonomyCategoryKind;
  }) => {
    if (!isAdmin || !firebaseUser) return;

    const existing = portalTaxonomy[payload.portal];
    const baseMain = existing ? [...existing.mainCategories] : [];
    const baseSub = existing
      ? [...existing.subcategories]
      : [...(PORTAL_SUBCATEGORY_SUGGESTIONS[payload.portal] ?? [])];

    const nextMain =
      payload.categoryKind === 'main'
        ? baseMain.filter((c) => c !== payload.categoryName)
        : baseMain;
    const nextSub =
      payload.categoryKind === 'sub'
        ? baseSub.filter((s) => s !== payload.categoryName)
        : baseSub;

    const todayDate = formatCurrentTimestamp().slice(0, 10);

    try {
      await upsertPortalTaxonomyInFirestore({
        portal: payload.portal,
        mainCategories: nextMain,
        subcategories: nextSub,
        updatedBy: activeMemberName,
        updatedAtDisplay: todayDate
      });
      notify(`تم فك ربط «${payload.categoryName}» عن بوابة «${payload.portal}».`);
    } catch {
      notify('تعذر فك ربط التصنيف عن البوابة.', 'error');
    }
  };

  const handleToggleArticleStub = async (articleId: string, nextIsStub: boolean) => {
    if (!isAdmin || !firebaseUser) return;

    if (articlesEmptyInDb) {
      try {
        await seedInitialFirestoreDataIfEmpty(firebaseUser);
        seedingAttemptedRef.current = true;
      } catch {
        notify('تعذر تهيئة أرشيف المقالات قبل تحديث وسم البذرة.', 'error');
        return;
      }
    }

    const target = articles.find((a) => a.id === articleId);
    const todayDate = formatCurrentTimestamp().slice(0, 10);
    try {
      await updateArticleStubStatusInFirestore(articleId, nextIsStub, todayDate);
      notify(
        nextIsStub
          ? `تم وسم مقالة «${target?.name ?? ''}» كـ «بذرة» تحتاج إثراءً.`
          : `تمت إزالة وسم البذرة واعتماد «${target?.name ?? ''}» كمقالة مكتملة.`
      );
    } catch {
      notify('تعذر تحديث حالة وسم البذرة في قاعدة البيانات.', 'error');
    }
  };

  const handleQuickToggleArticleTag = async (
    articleId: string,
    tag: QuickEditorialTagKey,
    nextValue: boolean
  ) => {
    if (!isAdmin || !firebaseUser) return;

    if (articlesEmptyInDb) {
      try {
        await seedInitialFirestoreDataIfEmpty(firebaseUser);
        seedingAttemptedRef.current = true;
      } catch {
        notify('تعذر تهيئة أرشيف المقالات قبل تحديث الوسم السريع.', 'error');
        return;
      }
    }

    const target = articles.find((a) => a.id === articleId);
    const titleLabel = target?.name ? `«${target.name}»` : 'المقالة';
    const todayDate = formatCurrentTimestamp().slice(0, 10);

    try {
      await updateArticleQuickTagsInFirestore(articleId, { [tag]: nextValue }, todayDate);
      trackArticleEvent(articleId, 'interaction');

      const tagMessages: Record<QuickEditorialTagKey, { added: string; removed: string }> = {
        isStub: {
          added: `تم وسم ${titleLabel} كـ «بذرة» وحفظ الحالة في قاعدة البيانات.`,
          removed: `تمت إزالة وسم «بذرة» واعتماد ${titleLabel} كمقالة مكتملة.`
        },
        needsSources: {
          added: `تم وسم ${titleLabel} بأنها «بحاجة لمصادر» وحفظ الحالة في قاعدة البيانات.`,
          removed: `تمت إزالة وسم «بحاجة لمصادر» عن ${titleLabel}.`
        },
        isFeatured: {
          added: `تم اعتماد ${titleLabel} ضمن «المقالات المتميزة» في قاعدة البيانات.`,
          removed: `تمت إزالة وسم «مقالة متميزة» عن ${titleLabel}.`
        }
      };

      notify(nextValue ? tagMessages[tag].added : tagMessages[tag].removed);
    } catch {
      notify('تعذر تحديث وسم المقالة في قاعدة البيانات. يرجى المحاولة مجدداً.', 'error');
    }
  };

  const handleDeleteArticle = async (articleId: string) => {
    if (!isAdmin) return;
    if (articles.length <= 1) {
      notify('لا يمكن حذف الصفحة الوحيدة المتبقية في الموسوعة.', 'error');
      return;
    }
    const target = articles.find((a) => a.id === articleId);
    try {
      sessionDeletedIdsRef.current.add(articleId);
      await deleteArticleInFirestore(articleId);
      setArticles((prev) => prev.filter((a) => a.id !== articleId));
      if (isAdminRoute) {
        setAdminInspectingArticle(false);
      } else {
        setPublicPage('home');
        pushRoutePath(getHomePath());
      }
      notify(`تم حذف صفحة «${target?.name ?? ''}» من الفهرس.`, 'info');
    } catch {
      sessionDeletedIdsRef.current.delete(articleId);
      notify('تعذر حذف المقالة من قاعدة البيانات.', 'error');
    }
  };

  const handleImportJson = async (rawText: string) => {
    if (!isAdmin || !firebaseUser) return;
    const imported = wikiStore.parseImportJson(rawText, articles);
    if (!imported) {
      notify('ملف JSON غير صالح أو لا يطابق بنية بيانات الموسوعة.', 'error');
      return;
    }
    try {
      await syncStateToFirestore(imported, firebaseUser.uid);
      setSelectedArticleId(imported.articles[0]?.id ?? '');
      notify(`تم استيراد ومزامنة ${imported.articles.length} صفحة إلى السحابة بنجاح.`);
    } catch {
      notify('تعذر استيراد البيانات إلى قاعدة البيانات.', 'error');
    }
  };

  const handleResetDefaults = async () => {
    if (!isAdmin || !firebaseUser) return;
    const defaults = getDefaultState();
    try {
      await syncStateToFirestore(defaults, firebaseUser.uid);
      setSelectedArticleId(defaults.articles[0]?.id ?? '');
      setSelectedPortal('الكل');
      setSelectedCategory('الكل');
      setSelectedSubcategory('الكل');
      notify('تمت استعادة البيانات الافتراضية لويكي فيلي في السحابة.', 'info');
    } catch {
      notify('تعذر استعادة البيانات الافتراضية.', 'error');
    }
  };

  const handleExportJson = () => {
    const snapshotState: EncyclopediaState = {
      version: 7,
      articles,
      pendingRevisions,
      reviewLog,
      members,
      activeMemberName,
      userRole: isAdmin ? 'moderator' : 'visitor',
      settings
    };
    wikiStore.exportEncyclopediaBackup(snapshotState);
    notify('تم تصدير النسخة الاحتياطية الكاملة بصيغة JSON.');
  };

  const renderNotice = () =>
    notice && (
      <div
        role="status"
        className={`mb-5 p-3.5 rounded-xs border text-xs flex items-center justify-between shadow-2xs ${
          notice.tone === 'error'
            ? 'bg-red-50 border-[#d33] text-red-950'
            : notice.tone === 'info'
              ? 'bg-blue-50 border-[#3366cc] text-[#202122]'
              : 'bg-emerald-50 border-[#14866d] text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-2.5">
          {notice.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-[#14866d]" />
          ) : (
            <Info className="w-4 h-4 shrink-0 text-[#3366cc]" />
          )}
          <span className="font-medium leading-relaxed">{notice.message}</span>
        </div>
        <button
          type="button"
          onClick={() => setNotice(null)}
          aria-label="إغلاق التنبيه"
          className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );

  const brand = getSiteBrand(lang, settings.siteName, settings.siteSubtitle);
  const BackArrowIcon = isRtl ? ArrowRight : ArrowLeft;

  // ---------------- واجهة الإدارة المستقلة (/admin) ----------------
  if (isAdminRoute) {
    if (!authReady) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa] text-[#202122] p-4">
          <div className="bg-white border border-[#a2a9b1] rounded-md p-6 flex items-center gap-3 text-sm shadow-xs">
            <Loader2 className="w-5 h-5 animate-spin text-[#3366cc]" aria-hidden="true" />
            <span>{isEn ? 'Verifying administrator session…' : 'جارٍ التحقق من جلسة الإدارة...'}</span>
          </div>
        </div>
      );
    }

    if (!firebaseUser) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa] text-[#202122] p-4">
          <div className="max-w-md w-full bg-white border border-[#a2a9b1] rounded-md p-6 sm:p-7 space-y-5 shadow-xs">
            <div className="flex items-center gap-3 border-b border-[#eaecf0] pb-4">
              <div className="w-10 h-10 rounded bg-[#eaf3ff] border border-[#a7d7f9] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5 text-[#3366cc]" aria-hidden="true" />
              </div>
              <div>
                <h1 className="wiki-title text-xl font-bold text-[#202122]">
                  {isEn ? 'Admin Portal Sign In' : 'تسجيل الدخول إلى لوحة الإدارة'}
                </h1>
                <p className="text-xs text-[#54595d]">
                  {brand.name} — {isEn ? 'Editorial Governance Portal (/admin)' : 'بوابة الإشراف المستقلة (/admin)'}
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#54595d]">
              {isEn
                ? 'This portal is reserved for Wiki Feyli editorial supervisors to review pending contributions and manage encyclopedia pages and members. Please sign in with your authorized Google account.'
                : 'هذه البوابة مخصصة لهيئة الإشراف في ويكي فيلي لمراجعة المساهمات المعلقة وإدارة صفحات الموسوعة والأعضاء. يرجى تسجيل الدخول بحساب Google المعتمد.'}
            </p>

            {authError && (
              <div className="p-3 bg-red-50 border border-red-200 text-[#d33] text-xs rounded flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={() => handleOpenAuthModal('signin')}
                disabled={isSigningIn}
                className="w-full py-2.5 px-4 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-60 text-white text-sm font-bold rounded flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSigningIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                )}
                <span>
                  {isEn ? 'Sign in with Email & Password' : 'تسجيل الدخول بالبريد والرمز السري'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => void handleSignInWithGoogle().catch(() => {})}
                disabled={isSigningIn}
                className="w-full py-2.5 px-4 bg-[#f8f9fa] hover:bg-[#eaf3ff] disabled:opacity-60 text-[#202122] border border-[#a2a9b1] text-xs font-bold rounded flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#3366cc]" aria-hidden="true" />
                <span>
                  {isEn ? 'Sign in with Google' : 'تسجيل الدخول عبر Google'}
                </span>
              </button>

              <button
                type="button"
                onClick={navigateExitAdmin}
                className="w-full py-2 px-4 bg-white hover:bg-[#f8f9fa] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BackArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {isEn ? 'Return to Public Encyclopedia' : 'العودة إلى الواجهة العامة للموسوعة'}
                </span>
              </button>
            </div>
          </div>

          <AuthModal
            isOpen={isAuthModalOpen}
            initialMode={authModalMode}
            isBusy={isSigningIn}
            externalError={authError}
            onClose={() => setIsAuthModalOpen(false)}
            onSignInWithEmail={handleSignInWithEmail}
            onRegisterWithEmail={handleRegisterWithEmail}
            onResetPassword={handleResetPassword}
            onSignInWithGoogle={handleSignInWithGoogle}
          />
        </div>
      );
    }

    if (!isAdmin) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#f8f9fa] text-[#202122] p-4">
          <div className="max-w-md w-full bg-white border border-[#a2a9b1] rounded-md p-6 sm:p-7 space-y-5 shadow-xs">
            <div className="flex items-center gap-3 border-b border-[#eaecf0] pb-4">
              <div className="w-10 h-10 rounded bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 text-[#d33]" aria-hidden="true" />
              </div>
              <div>
                <h1 className="wiki-title text-xl font-bold text-[#202122]">
                  {isEn ? 'Unauthorized Account' : 'حساب غير مخوّل للإدارة'}
                </h1>
                <p className="text-xs text-[#54595d]">
                  {isEn ? 'Signed in as: ' : 'تم تسجيل الدخول بـ: '}
                  <span dir="ltr" className="font-mono-tabular font-semibold text-[#202122]">
                    {firebaseUser.email}
                  </span>
                </p>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#54595d]">
              {isEn
                ? 'This account does not have administrative privileges on Wiki Feyli. You can switch to an authorized supervisor account or return to browse and contribute.'
                : 'هذا الحساب لا يمتلك صلاحية الوصول إلى لوحة التحكم الإدارية في ويكي فيلي. يمكنك التبديل إلى حساب المشرف المعتمد أو العودة لتصفح الموسوعة والمساهمة فيها.'}
            </p>

            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full py-2.5 px-4 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded flex items-center justify-center gap-2 cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>
                  {isEn ? 'Sign Out & Switch Account' : 'تسجيل الخروج والتبديل بحساب آخر'}
                </span>
              </button>
              <button
                type="button"
                onClick={navigateExitAdmin}
                className="w-full py-2 px-4 bg-white hover:bg-[#f8f9fa] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BackArrowIcon className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isEn ? 'Return to Encyclopedia' : 'العودة إلى الموسوعة'}</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <>
        {adminInspectingArticle && currentArticle ? (
          <div className="min-h-screen flex flex-col bg-white text-[#202122]">
            <header className="sticky top-0 z-40 bg-[#f8f9fa] border-b border-[#a2a9b1] px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-xs min-w-0">
                <ShieldCheck className="w-4 h-4 text-[#14866d] shrink-0" />
                <span className="font-bold text-[#202122] truncate">
                  {isEn
                    ? `Admin Page Preview & Control (${activeMemberName})`
                    : `معاينة وتحكم الصفحة من وضع الإدارة (${activeMemberName})`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleLang}
                  title={t3(lang, 'تبديل لغة العرض', 'گۆڕینی زمان پیشاندان', 'Switch display language')}
                  className="px-2.5 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                  <span>
                    {SUPPORTED_LANGUAGES.find((item) => item.code === lang)?.shortLabel ?? 'عربي'}
                  </span>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={isDarkMode}
                  onClick={handleToggleDarkMode}
                  title={
                    isDarkMode
                      ? isEn
                        ? 'Switch to light mode'
                        : 'العودة للوضع النهاري'
                      : isEn
                        ? 'Switch to dark mode'
                        : 'تفعيل وضع القراءة الليلي'
                  }
                  className="px-2.5 py-1.5 bg-white hover:bg-[#eaf3ff] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {isDarkMode ? (
                    <Sun className="w-3.5 h-3.5 text-[#ac6600]" aria-hidden="true" />
                  ) : (
                    <Moon className="w-3.5 h-3.5 text-[#3366cc]" aria-hidden="true" />
                  )}
                  <span className="hidden sm:inline">
                    {isDarkMode
                      ? isEn
                        ? 'Light'
                        : 'وضع نهاري'
                      : isEn
                        ? 'Dark'
                        : 'وضع ليلي'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdminInspectingArticle(false)}
                  className="px-3 py-1.5 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <BackArrowIcon className="w-3.5 h-3.5" />
                  <span>
                    {isEn ? 'Back to Admin Dashboard' : 'العودة إلى لوحة الإدارة /admin'}
                  </span>
                </button>
              </div>
            </header>
            <main className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-6">
              {renderNotice()}
              <ArticleView
                key={`admin-${currentArticle.id}-${currentArticle.updatedAt}-${currentArticle.imageUrl ?? ''}`}
                article={currentArticle}
                articleMetric={currentArticleMetric}
                pendingForArticle={pendingForCurrentArticle}
                members={members}
                activeMemberName={activeMemberName}
                activeTab={articleTab}
                isAdminSession={true}
                showPageControlTab={true}
                showViewsChart={true}
                isSignedIn={Boolean(firebaseUser?.emailVerified)}
                userDisplayName={firebaseUser?.displayName || firebaseUser?.email}
                onSignIn={() => handleOpenAuthModal('signin')}
                settings={settings}
                canDeleteArticle={articles.length > 1}
                existingTitles={existingTitles}
                autoLinkIndex={wikiAutoLinkIndex}
                onWikiLinkClick={(title) => handleWikiLinkClick(title, true)}
                resolveWikiLinkHref={resolveWikiLinkHref}
                resolveWikiLinkPreview={resolveWikiLinkPreview}
                onNavigateHome={navigateExitAdmin}
                onTabChange={setArticleTab}
                onSelectPortal={handleSelectPortal}
                onSelectCategory={handleSelectGlobalCategory}
                onSelectSubcategory={handleSelectGlobalSubcategory}
                onOpenPlaceOnMap={handleOpenPlaceOnMap}
                onSubmitEditProposal={handleSubmitEditProposal}
                onApproveRevision={handleApproveRevision}
                onRejectRevision={handleRejectRevision}
                onRollbackRevision={handleRollbackRevision}
                onAddTalkMessage={handleAddTalkMessage}
                onUpdatePageControls={handleUpdatePageControls}
                onQuickToggleTag={handleQuickToggleArticleTag}
                onDeleteArticle={handleDeleteArticle}
              />
            </main>
          </div>
        ) : (
          <div>
            {notice && (
              <div className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:max-w-md z-50">
                {renderNotice()}
              </div>
            )}
            <Suspense
              fallback={
                <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#f8f9fa] text-[#54595d]">
                  <Loader2 className="w-7 h-7 animate-spin text-[#3366cc]" />
                  <span className="text-sm font-medium">
                    {isEn ? 'Loading Editorial Dashboard…' : 'جارٍ تحميل لوحة التحكم والإشراف...'}
                  </span>
                </div>
              }
            >
              <DashboardView
                articles={articles}
                articleMetrics={mergedArticleMetrics}
                heritageQuotes={heritageQuotes}
                portalTaxonomy={portalTaxonomy}
                pendingRevisions={pendingRevisions}
                reviewLog={reviewLog}
                members={members}
                registeredUsers={registeredUsers}
                activeMemberName={activeMemberName}
                adminEmail={firebaseUser.email}
                onSignOut={handleSignOut}
                settings={settings}
                onExitAdmin={navigateExitAdmin}
                onChangeActiveMember={handleChangeActiveMember}
                onAddMember={handleAddMember}
                onToggleMemberStatus={handleToggleMemberStatus}
                onRemoveMember={handleRemoveMember}
                onToggleRegisteredUserStatus={handleToggleRegisteredUserStatus}
                onChangeRegisteredUserRole={handleChangeRegisteredUserRole}
                onOpenArticle={(id) => handleOpenArticle(id, 'read', true)}
                onOpenPageControl={(id) => handleOpenArticle(id, 'control', true)}
                onToggleArticleStub={handleToggleArticleStub}
                onOpenNewArticle={() => openNewArticleModal()}
                onApproveRevision={handleApproveRevision}
                onRejectRevision={handleRejectRevision}
                onUpdateSettings={handleUpdateSettings}
                onSaveHeritageQuote={handleSaveHeritageQuote}
                onPinHeritageQuote={handlePinHeritageQuote}
                onToggleHeritageQuoteActive={handleToggleHeritageQuoteActive}
                onDeleteHeritageQuote={handleDeleteHeritageQuote}
                onLinkCategoryToPortal={handleLinkCategoryToPortal}
                onUnlinkCategoryFromPortal={handleUnlinkCategoryFromPortal}
                onExportJson={handleExportJson}
                onImportJson={handleImportJson}
                onResetDefaults={handleResetDefaults}
                mediaGalleryItems={mediaGallery}
                onSaveMediaItem={handleSaveMediaItem}
                onDeleteMediaItem={handleDeleteMediaItem}
                getAuthToken={async () => (await firebaseUser?.getIdToken()) ?? null}
                onPublishGeneratedArticle={handleSubmitNewArticle}
                onOpenDirectoryFromAdmin={handleOpenDirectory}
                onOpenSearchFromAdmin={() => handleNavigateSearch('')}
                onNavigateAboutFromAdmin={handleNavigateAbout}
                onNavigateLegalFromAdmin={handleNavigateLegal}
                onSelectPortalFromAdmin={(portal) => handleSelectPortal(portal)}
              />
            </Suspense>
          </div>
        )}

        {isNewModalOpen && (
          <Suspense fallback={null}>
            <NewArticleModal
              isOpen={isNewModalOpen}
              initialDraftTitle={draftArticleTitle}
              initialPortal={draftArticlePortal}
              isAdminSession={true}
              isSignedIn={Boolean(firebaseUser?.emailVerified)}
              userDisplayName={firebaseUser?.displayName || firebaseUser?.email}
              onSignIn={() => handleOpenAuthModal('signin')}
              existingArticles={articles}
              members={members}
              activeMemberName={activeMemberName}
              settings={settings}
              onClose={closeNewArticleModal}
              onSubmitNewArticle={handleSubmitNewArticle}
            />
          </Suspense>
        )}
        <OfflineIndicator />
        <GlobalLinkPreview articles={articles} settings={settings} />
      </>
    );
  }

  // ---------------- الواجهة العامة للموسوعة (ويكي فيلي) ----------------
  const focusReadingActive =
    isFocusedReading &&
    publicPage === 'article' &&
    articleTab === 'read' &&
    hasExactSelectedArticle &&
    Boolean(currentArticle);

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#202122]">
      {!focusReadingActive && (
        <Header
          articles={articles}
          settings={settings}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
          onNavigateHome={handleNavigateHome}
          onSelectArticle={(id) => handleOpenArticle(id, 'read')}
          onOpenSearch={(q) => handleNavigateSearch(q ?? '')}
          onOpenNewArticle={(opts) => openNewArticleModal(opts)}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen((v) => !v)}
          bookmarkedIds={bookmarkedIds}
          onRemoveBookmark={removeBookmark}
          onClearBookmarks={clearBookmarks}
          isSignedIn={Boolean(firebaseUser)}
          isEmailVerified={Boolean(firebaseUser?.emailVerified)}
          isAdmin={isAdmin}
          userDisplayName={firebaseUser?.displayName || firebaseUser?.email}
          userEmail={firebaseUser?.email}
          onSignIn={() => handleOpenAuthModal('signin')}
          onSignOut={handleSignOut}
          onResendVerification={handleResendVerificationEmail}
          onRefreshVerification={handleRefreshVerificationStatus}
          onOpenContributions={handleNavigateContributions}
          onOpenAdmin={isAdmin ? handleOpenAdmin : undefined}
        />
      )}

      <div className="max-w-[1440px] w-full mx-auto flex-1 flex relative">
        {!focusReadingActive && (
          <WikiSidebar
            activePage={publicPage}
            articles={articles}
            mediaGalleryCount={mediaGallery.length}
            currentArticle={currentArticle}
            selectedPortal={selectedPortal}
            selectedCategory={selectedCategory}
            selectedSubcategory={selectedSubcategory}
            isMobileOpen={isMobileSidebarOpen}
            onCloseMobile={() => setIsMobileSidebarOpen(false)}
            onNavigate={(page) => {
              if (page === 'home') {
                handleNavigateHome();
              } else if (page === 'directory') {
                handleOpenDirectory();
              } else if (page === 'about') {
                handleNavigateAbout();
              } else if (page === 'search') {
                handleNavigateSearch('');
              } else if (page === 'legal') {
                handleNavigateLegal();
              } else if (page === 'contributions') {
                handleNavigateContributions();
              } else if (page === 'sitemap') {
                handleNavigateSitemap();
              } else {
                setPublicPage(page);
              }
            }}
            onSelectPortal={(portal) => handleSelectPortal(portal)}
            onSelectCategory={(cat) => handleSelectGlobalCategory(cat)}
            onSelectSubcategory={(sub) =>
              selectedCategory !== 'الكل'
                ? handleSelectDirectorySubcategory(sub)
                : handleSelectGlobalSubcategory(sub)
            }
            onSelectArticle={(id) => handleOpenArticle(id, 'read')}
          />
        )}

        <main
          className={`flex-1 min-w-0 px-4 sm:px-6 lg:px-8 bg-white ${
            focusReadingActive ? 'pt-0 pb-12' : 'py-5 sm:py-6'
          }`}
        >
          {renderNotice()}

          {publicPage === 'home' && (
            <HomePageView
              articles={articles}
              mediaGalleryCount={mediaGallery.length}
              heritageQuotes={heritageQuotes}
              settings={settings}
              isAdminSession={isAdmin}
              activeMemberName={activeMemberName}
              onSaveHeritageQuote={isAdmin ? handleSaveHeritageQuote : undefined}
              onOpenArticle={(id) => handleOpenArticle(id, 'read')}
              onSelectPortal={(portal) => handleSelectPortal(portal)}
              onSelectPortalSubcategory={(portal, sub) => {
                setIsAdminRoute(false);
                setAdminInspectingArticle(false);
                setSelectedPortal(portal);
                setSelectedCategory('الكل');
                setSelectedSubcategory(sub);
                setPublicPage('directory');
                pushRoutePath(getSubcategoryPath(sub, portal, 'الكل'));
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onSelectCategory={(cat) => handleSelectGlobalCategory(cat)}
              onSelectSubcategory={(sub) => handleSelectGlobalSubcategory(sub)}
              onOpenDirectory={handleOpenDirectory}
              onOpenAbout={handleNavigateAbout}
              onOpenSearch={(q) => handleNavigateSearch(q ?? '')}
              onOpenNewArticle={(opts) => openNewArticleModal(opts)}
            />
          )}

          <Suspense
            fallback={
              <div className="py-20 flex flex-col items-center justify-center gap-2.5 text-[#54595d]">
                <Loader2 className="w-6 h-6 animate-spin text-[#3366cc]" aria-hidden="true" />
                <span className="text-xs font-medium">
                  {isEn ? 'Loading section…' : 'جارٍ تحميل القسم...'}
                </span>
              </div>
            }
          >
            {publicPage === 'about' && (
              <AboutEncyclopediaView
                articles={articles}
                mediaGalleryCount={mediaGallery.length}
                settings={settings}
                onNavigateHome={handleNavigateHome}
                onOpenDirectory={handleOpenDirectory}
                onSelectPortal={(portal) => handleSelectPortal(portal)}
                onOpenNewArticle={() => openNewArticleModal()}
              />
            )}

            {publicPage === 'search' && (
              <AdvancedSearchView
                articles={articles}
                initialQuery={searchQuery}
                onQueryChange={(q) => {
                  setSearchQuery(q);
                  pushRoutePath(getSearchPath(q), true);
                }}
                onSelectArticle={(id) => handleOpenArticle(id, 'read')}
                onOpenPortal={(portal) => handleSelectPortal(portal)}
                onProposeNewArticle={(title) => openNewArticleModal({ initialTitle: title })}
              />
            )}

            {publicPage === 'legal' && (
              <LegalPoliciesView
                onGoHome={handleNavigateHome}
                onGoAbout={handleNavigateAbout}
              />
            )}

            {publicPage === 'contributions' && (
              <ContributorProfileView
                currentUser={firebaseUser}
                activeMemberName={activeMemberName}
                isModerator={isAdmin}
                articles={articles}
                pendingRevisions={pendingRevisions}
                reviewLog={reviewLog}
                onSignIn={() => handleOpenAuthModal('signin')}
                onSelectArticle={(id) => handleOpenArticle(id, 'read')}
                onProposeNewArticle={() => openNewArticleModal()}
                onGoHome={handleNavigateHome}
              />
            )}

            {publicPage === 'sitemap' && (
              isAdmin ? (
                <SitemapView
                  articles={articles}
                  onNavigateHome={handleNavigateHome}
                  onOpenDirectory={handleOpenDirectory}
                  onOpenSearch={() => handleNavigateSearch('')}
                  onNavigateAbout={handleNavigateAbout}
                  onNavigateLegal={handleNavigateLegal}
                  onSelectPortal={(portal) => handleSelectPortal(portal)}
                  onSelectArticle={(id) => handleOpenArticle(id, 'read')}
                />
              ) : (
                <div className="max-w-lg mx-auto my-12 bg-white border border-[#a2a9b1] rounded p-6 sm:p-8 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-full bg-[#eaf3ff] text-[#1a365d] flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div className="space-y-1.5">
                    <h1 className="wiki-title text-2xl font-bold text-[#202122]">
                      {isEn ? 'Protected Admin Page' : 'صفحة إدارية محمية'}
                    </h1>
                    <p className="text-xs sm:text-sm text-[#54595d] leading-relaxed">
                      {isEn
                        ? 'The interactive Sitemap management page is restricted to verified Wiki Feyli administrators.'
                        : 'صفحة إدارة خريطة الموقع وفهرس الأرشفة محمية ومحصورة بمشرفي موسوعة ويكي فيلي المعتمدين فقط.'}
                    </p>
                  </div>

                  {!firebaseUser ? (
                    <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={isSigningIn}
                        onClick={() => handleOpenAuthModal('signin')}
                        className="px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] disabled:opacity-60 text-white text-xs font-bold rounded-xs inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogIn className="w-4 h-4" aria-hidden="true" />
                        <span>
                          {isEn ? 'Sign in as Administrator' : 'تسجيل الدخول بحساب المشرف'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={handleNavigateHome}
                        className="px-4 py-2 bg-[#f8f9fa] hover:bg-[#eaecf0] text-[#202122] border border-[#a2a9b1] text-xs font-semibold rounded-xs cursor-pointer"
                      >
                        {isEn ? 'Return to Home' : 'العودة إلى الرئيسية'}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 pt-1">
                      <p className="text-xs text-[#b32424] bg-red-50 border border-red-200 rounded-xs px-3 py-2">
                        {isEn
                          ? `The signed-in account (${firebaseUser.email}) does not have administrator privileges.`
                          : `الحساب الحالي (${firebaseUser.email}) لا يملك صلاحية الإشراف للوصول إلى هذه الصفحة.`}
                      </p>
                      <button
                        type="button"
                        onClick={handleNavigateHome}
                        className="px-4 py-2 bg-[#3366cc] hover:bg-[#2a4b8d] text-white text-xs font-bold rounded-xs cursor-pointer"
                      >
                        {isEn ? 'Return to Home' : 'العودة إلى الصفحة الرئيسية'}
                      </button>
                    </div>
                  )}
                </div>
              )
            )}

            {publicPage === 'directory' && (
              <DirectoryView
                articles={articles}
                mediaGalleryItems={mediaGallery}
                activeMemberName={activeMemberName}
                focusedMapArticleId={focusedMapArticleId}
                pendingRevisions={pendingRevisions}
                selectedPortal={selectedPortal}
                onSelectPortal={handleSelectPortal}
                selectedCategory={selectedCategory}
                onSelectCategory={handleSelectDirectoryCategory}
                selectedSubcategory={selectedSubcategory}
                onSelectSubcategory={handleSelectDirectorySubcategory}
                isAdminSession={isAdmin}
                onNavigateHome={handleNavigateHome}
                onOpenArticle={(id) => handleOpenArticle(id, 'read')}
                onOpenPageControl={(id) => handleOpenArticle(id, 'control')}
                onOpenNewArticle={(opts) => openNewArticleModal(opts)}
                onSaveMediaItem={isAdmin ? handleSaveMediaItem : undefined}
                onDeleteMediaItem={isAdmin ? handleDeleteMediaItem : undefined}
              />
            )}
          </Suspense>

          {publicPage === 'not-found' && (
            <NotFoundView
              requestedPath={notFoundPath || window.location.pathname}
              onGoHome={handleNavigateHome}
              onOpenSearch={(q) => handleNavigateSearch(q ?? '')}
              onOpenPortal={(portal) => handleSelectPortal(portal)}
            />
          )}

          {publicPage === 'article' && !hasExactSelectedArticle && (
            <NotFoundView
              requestedPath={window.location.pathname}
              onGoHome={handleNavigateHome}
              onOpenSearch={(q) => handleNavigateSearch(q ?? '')}
              onOpenPortal={(portal) => handleSelectPortal(portal)}
            />
          )}

          {publicPage === 'article' && hasExactSelectedArticle && currentArticle && (
            <ArticleView
              key={`${currentArticle.id}-${currentArticle.updatedAt}-${currentArticle.imageUrl ?? ''}`}
              article={currentArticle}
              articleMetric={null}
              pendingForArticle={pendingForCurrentArticle}
              members={members}
              activeMemberName={activeMemberName}
              activeTab={articleTab}
              isAdminSession={isAdmin}
              showPageControlTab={isAdmin}
              showViewsChart={false}
              isFocusedReading={focusReadingActive}
              onToggleFocusedReading={(next) => {
                setIsFocusedReading(next);
                if (next) setIsMobileSidebarOpen(false);
              }}
              isBookmarked={isBookmarked(currentArticle.id)}
              onToggleBookmark={() => toggleBookmark(currentArticle.id)}
              relatedArticles={relatedArticlesForCurrent}
              onSelectArticle={(id) => handleOpenArticle(id, 'read')}
              isSignedIn={Boolean(firebaseUser?.emailVerified)}
              userDisplayName={firebaseUser?.displayName || firebaseUser?.email}
              onSignIn={() => handleOpenAuthModal('signin')}
              settings={settings}
              canDeleteArticle={isAdmin && articles.length > 1}
              existingTitles={existingTitles}
              autoLinkIndex={wikiAutoLinkIndex}
              onWikiLinkClick={(title) => handleWikiLinkClick(title, false)}
              resolveWikiLinkHref={resolveWikiLinkHref}
              resolveWikiLinkPreview={resolveWikiLinkPreview}
              onNavigateHome={handleNavigateHome}
              onTabChange={handleArticleTabChange}
              onSelectPortal={(portal) => handleSelectPortal(portal)}
              onSelectCategory={handleSelectGlobalCategory}
              onSelectSubcategory={handleSelectGlobalSubcategory}
              onOpenPlaceOnMap={handleOpenPlaceOnMap}
              onSubmitEditProposal={handleSubmitEditProposal}
              onApproveRevision={handleApproveRevision}
              onRejectRevision={handleRejectRevision}
              onRollbackRevision={isAdmin ? handleRollbackRevision : undefined}
              onAddTalkMessage={handleAddTalkMessage}
              onUpdatePageControls={handleUpdatePageControls}
              onQuickToggleTag={undefined}
              onDeleteArticle={handleDeleteArticle}
            />
          )}
        </main>
      </div>

      {!focusReadingActive && (
      <footer className="bg-[#f8f9fa] border-t border-[#eaecf0] mt-10 pt-6 pb-20 lg:pb-6 px-4 sm:px-6 text-xs text-[#54595d]">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-start">
            <span className="font-bold text-[#202122]">{brand.name}</span>
            <span aria-hidden="true" className="mx-2 text-[#c8ccd1]">·</span>
            <span>
              {t3(
                lang,
                'المحتوى متاح بموجب رخصة المشاع الإبداعي CC BY-SA 4.0',
                'ناوەڕۆک وە مۆڵەتی ئازاد CC BY-SA 4.0 بەردەستە',
                'Content available under CC BY-SA 4.0'
              )}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[#3366cc]">
            <a
              href={getAboutPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  handleNavigateAbout();
                }
              }}
              className="hover:underline whitespace-nowrap"
            >
              {t3(lang, 'عن ويكي فيلي', 'دەربارەی ویکی فیلی', 'About & Charter')}
            </a>
            <span aria-hidden="true" className="text-[#c8ccd1]">·</span>
            <a
              href={getLegalPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  handleNavigateLegal();
                }
              }}
              className="hover:underline whitespace-nowrap"
            >
              {t3(lang, 'الخصوصية والرخصة', 'نهێنی و مۆڵەت', 'Privacy & License')}
            </a>
            <span aria-hidden="true" className="text-[#c8ccd1]">·</span>
            <a
              href={getContributionsPath()}
              onClick={(e) => {
                if (shouldHandleClientNavigation(e)) {
                  e.preventDefault();
                  handleNavigateContributions();
                }
              }}
              className="hover:underline whitespace-nowrap"
            >
              {t3(lang, 'مساهماتي', 'بەشدارییەکانم', 'My Contributions')}
            </a>
            <span aria-hidden="true" className="text-[#c8ccd1]">·</span>
            <button
              type="button"
              onClick={() => openNewArticleModal()}
              className="hover:underline cursor-pointer whitespace-nowrap"
            >
              {t3(lang, 'أضف مقالة', 'وتارێگ بنویس', 'Contribute')}
            </button>
            <PWAInstallButton variant="footer" />
            <div
              role="group"
              aria-label={t3(lang, 'اختيار اللغة', 'هەڵبژاردنی زمان', 'Language switcher')}
              className="inline-flex items-center border border-[#c8ccd1] bg-white rounded-xs overflow-hidden"
            >
              <span className="px-1.5 text-[#3366cc] inline-flex items-center" aria-hidden="true">
                <Globe className="w-3 h-3" />
              </span>
              {SUPPORTED_LANGUAGES.map((option) => {
                const isActive = option.code === lang;
                return (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => setLang(option.code)}
                    aria-pressed={isActive}
                    className={`px-2 py-0.5 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap border-s border-[#eaecf0] ${
                      isActive
                        ? 'bg-[#3366cc] text-white'
                        : 'text-[#202122] hover:bg-[#eaf3ff] hover:text-[#3366cc]'
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </footer>
      )}

      {!focusReadingActive && (
        <MobileBottomNav
          activePage={publicPage}
          isDrawerOpen={isMobileSidebarOpen}
          onNavigateHome={() => {
            setIsMobileSidebarOpen(false);
            handleNavigateHome();
          }}
          onOpenDirectory={() => {
            setIsMobileSidebarOpen(false);
            handleOpenDirectory();
          }}
          onOpenSearch={() => {
            setIsMobileSidebarOpen(false);
            handleNavigateSearch('');
          }}
          onToggleDrawer={() => setIsMobileSidebarOpen((v) => !v)}
        />
      )}

      <BackToTopButton compactBottom={focusReadingActive} />

      {isNewModalOpen && (
        <Suspense fallback={null}>
          <NewArticleModal
            isOpen={isNewModalOpen}
            initialDraftTitle={draftArticleTitle}
            initialPortal={draftArticlePortal}
            isAdminSession={isAdmin}
            isSignedIn={Boolean(firebaseUser?.emailVerified)}
            userDisplayName={firebaseUser?.displayName || firebaseUser?.email}
            onSignIn={() => handleOpenAuthModal('signin')}
            existingArticles={articles}
            members={members}
            activeMemberName={activeMemberName}
            settings={settings}
            onClose={closeNewArticleModal}
            onSubmitNewArticle={handleSubmitNewArticle}
          />
        </Suspense>
      )}

      <AuthModal
        isOpen={isAuthModalOpen}
        initialMode={authModalMode}
        isBusy={isSigningIn}
        externalError={authError}
        onClose={() => setIsAuthModalOpen(false)}
        onSignInWithEmail={handleSignInWithEmail}
        onRegisterWithEmail={handleRegisterWithEmail}
        onResetPassword={handleResetPassword}
        onSignInWithGoogle={handleSignInWithGoogle}
      />

      <OfflineIndicator />
      <GlobalLinkPreview articles={articles} settings={settings} />
    </div>
  );
}
