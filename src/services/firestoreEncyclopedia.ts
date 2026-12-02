import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch
} from 'firebase/firestore';
import { NEW_PROFILE_ARTICLE_IDS } from '../data/feyliProfilesData';
import { FEYLI_CLANS_REPORT_ARTICLE_IDS } from '../data/feyliClansReportData';
import { FEYLI_V2_NEW_ARTICLE_IDS } from '../data/feyliV2Dataset';
import { FEYLI_EXPANSION_ARTICLES } from '../data/feyliExpansionArticles';
import { FEYLI_WEB_STUDIES_IDS } from '../data/feyliWebStudiesData';
import {
  DEFAULT_MEMBERS,
  DEFAULT_SYSTEM_SETTINGS,
  INITIAL_ARTICLES,
  INITIAL_PENDING_REVISIONS
} from '../data/initialEncyclopedia';
import { OperationType, db, handleFirestoreError } from '../firebase';
import { DEFAULT_HERITAGE_QUOTES } from '../data/heritageQuotes';
import { DEFAULT_MEDIA_GALLERY_ITEMS } from './wikiDataAdapter';
import {
  AccentTone,
  Article,
  ArticleDailyBucket,
  ArticleMetricRecord,
  ArticleSnapshot,
  ArticleType,
  EncyclopediaState,
  HERITAGE_QUOTE_THEMES,
  HeritageQuote,
  HeritageQuoteTheme,
  MEDIA_SUBCATEGORIES,
  MediaGalleryItem,
  MediaSubcategory,
  MemberAccount,
  PendingRevision,
  PortalTaxonomyRecord,
  ProtectionLevel,
  RegisteredUserRecord,
  RevisionSnapshot,
  SystemSettings,
  TalkMessage,
  TaxonomyCategoryKind,
  UserAccountRole,
  UserAccountStatus,
  UserAuthProvider,
  WIKI_PORTALS,
  WikiPortal,
  formatPersonLifespan,
  getEffectiveSubcategories,
  inferArticleType,
  isOfficialWikiPortal,
  migratePortalName,
  migrateSubcategoriesForPortal
} from '../types/encyclopedia';
import {
  MAX_IMAGE_URL_LENGTH,
  computeInitials,
  sanitizeImageUrl,
  validateMediaUrl
} from '../utils/storage';

export const BOOTSTRAPPED_ADMIN_EMAILS = ['new.gov.iq@gmail.com', 's3nabarqe@gmail.com'];
const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

const VALID_PORTALS: WikiPortal[] = WIKI_PORTALS.map((p) => p.id);

const VALID_PROTECTIONS: ProtectionLevel[] = ['semi-protected', 'strict-review', 'open'];
const VALID_ACCENTS: AccentTone[] = ['lapis', 'bronze', 'forest', 'terracotta'];
const VALID_ARTICLE_TYPES: ArticleType[] = ['person', 'place', 'general'];

const LEGACY_DOC_DIRECTOR_NAME = 'د. كاظم حبيب (مدير التوثيق)';
const CURRENT_DOC_DIRECTOR_NAME = 'رعد صباح (مدير التوثيق)';

function normalizeSupervisorName(value: string): string {
  return value === LEGACY_DOC_DIRECTOR_NAME ? CURRENT_DOC_DIRECTOR_NAME : value;
}

function normalizeSupervisorList(list: string[]): string[] {
  return Array.from(new Set(list.map((item) => normalizeSupervisorName(item))));
}

function normalizeRevisionHistoryNames(history: RevisionSnapshot[]): RevisionSnapshot[] {
  return history.map((rev) => ({
    ...rev,
    author: normalizeSupervisorName(rev.author),
    ...(rev.approver ? { approver: normalizeSupervisorName(rev.approver) } : {})
  }));
}

function clampStr(val: unknown, maxLen: number, fallback = ''): string {
  const s = typeof val === 'string' ? val.trim() : fallback;
  return s.length > maxLen ? s.slice(0, maxLen) : s;
}

function clampMinMax(val: unknown, minLen: number, maxLen: number, fallback: string): string {
  const s = clampStr(val, maxLen, fallback);
  return s.length >= minLen ? s : fallback.slice(0, maxLen);
}

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 120);
  if (cleaned.length >= 2 && ID_REGEX.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function sanitizeArticleSnapshot(
  snap: ArticleSnapshot,
  articleId?: string
): ArticleSnapshot {
  const portal: WikiPortal = migratePortalName(snap.portal, {
    id: articleId,
    name: snap.name,
    subtitle: snap.subtitle,
    articleType: snap.articleType,
    categories: snap.categories
  });

  const articleType: ArticleType =
    snap.articleType && VALID_ARTICLE_TYPES.includes(snap.articleType)
      ? snap.articleType
      : inferArticleType({ ...snap, portal });

  const cleanBirthDate = articleType === 'person' ? clampStr(snap.birthDate, 80) : '';
  const cleanDeathDate = articleType === 'person' ? clampStr(snap.deathDate, 80) : '';
  const cleanBirthDeath =
    articleType === 'person'
      ? clampStr(
          formatPersonLifespan({
            birthDate: cleanBirthDate,
            deathDate: cleanDeathDate,
            birthDeath: snap.birthDeath
          }),
          160
        )
      : '';
  const cleanBirthplace = articleType === 'person' ? clampStr(snap.birthplace, 240) : '';
  const cleanClanAffiliation =
    articleType === 'person' ? clampStr(snap.clanAffiliation, 160) : '';

  const cleanGeographicLocation =
    articleType === 'place' ? clampStr(snap.geographicLocation, 300) : '';
  const cleanAdministrativeRegion =
    articleType === 'place' ? clampStr(snap.administrativeRegion, 240) : '';
  const cleanHistoricalAdminDivision =
    articleType === 'place' || portal === 'المدن والمعالم والأسواق'
      ? clampStr(snap.historicalAdminDivision, 200)
      : '';
  const cleanCoordinates =
    articleType === 'place' || portal === 'المدن والمعالم والأسواق'
      ? clampStr(snap.coordinates, 80)
      : '';
  const cleanPopulationEstimate =
    articleType === 'place' ? clampStr(snap.populationEstimate, 160) : '';
  const cleanRelatedClans = articleType === 'place' ? clampStr(snap.relatedClans, 400) : '';
  const cleanHistoricalEra =
    articleType === 'general' || articleType === 'place' || portal === 'المدن والمعالم والأسواق'
      ? clampStr(snap.historicalEra, 160)
      : '';

  const result: ArticleSnapshot = {
    name: clampMinMax(snap.name, 2, 200, 'مقالة بدون عنوان'),
    subtitle: clampStr(snap.subtitle, 300),
    portal,
    articleType,
    summary: clampMinMax(snap.summary, 5, 8000, 'نص تعريفي موسوعي'),
    field: clampMinMax(snap.field, 2, 200, 'التراث الفيلي'),
    activeYears: clampStr(snap.activeYears, 160),
    birthDate: cleanBirthDate,
    deathDate: cleanDeathDate,
    birthDeath: cleanBirthDeath,
    birthplace: cleanBirthplace,
    clanAffiliation: cleanClanAffiliation,
    geographicLocation: cleanGeographicLocation,
    administrativeRegion: cleanAdministrativeRegion,
    historicalAdminDivision: cleanHistoricalAdminDivision,
    coordinates: cleanCoordinates,
    populationEstimate: cleanPopulationEstimate,
    relatedClans: cleanRelatedClans,
    historicalEra: cleanHistoricalEra,
    notableWorks: clampStr(snap.notableWorks, 400),
    categories: (Array.isArray(snap.categories) ? snap.categories : [])
      .map((c) => clampStr(c, 100))
      .filter(Boolean)
      .slice(0, 20),
    sections: (Array.isArray(snap.sections) ? snap.sections : [])
      .slice(0, 40)
      .map((s, idx) => ({
        id: sanitizeFirestoreId(s.id || `sec-${idx + 1}`, 'sec'),
        title: clampStr(s.title, 200, `قسم ${idx + 1}`) || `قسم ${idx + 1}`,
        content: clampStr(s.content, 16000)
      })),
    references: (Array.isArray(snap.references) ? snap.references : [])
      .slice(0, 60)
      .map((r, idx) => ({
        id: typeof r.id === 'number' ? r.id : idx + 1,
        text: clampStr(r.text, 1000)
      }))
  };

  result.subcategories = migrateSubcategoriesForPortal(
    portal,
    Array.isArray(snap.subcategories) ? snap.subcategories : undefined,
    {
      id: articleId,
      name: result.name,
      subtitle: result.subtitle,
      field: result.field,
      categories: result.categories
    }
  )
    .map((s) => clampStr(s, 100))
    .filter(Boolean)
    .slice(0, 20);

  if (typeof snap.isStub === 'boolean') {
    result.isStub = snap.isStub;
  }

  if (typeof snap.needsSources === 'boolean') {
    result.needsSources = snap.needsSources;
  }

  if (typeof snap.isFeatured === 'boolean') {
    result.isFeatured = snap.isFeatured;
  }

  if (Array.isArray(snap.infoboxRows) && snap.infoboxRows.length > 0) {
    result.infoboxRows = snap.infoboxRows.slice(0, 20).map((row) => ({
      label: clampStr(row.label, 100),
      value: clampStr(row.value, 1000)
    }));
  }

  const safeImg = sanitizeImageUrl(snap.imageUrl);
  if (safeImg && safeImg.length <= MAX_IMAGE_URL_LENGTH) {
    result.imageUrl = safeImg;
  } else if (snap.imageUrl !== undefined) {
    result.imageUrl = '';
  }

  if (typeof snap.imageCaption === 'string') {
    result.imageCaption = clampStr(snap.imageCaption, 300);
  }

  return result;
}

function sanitizeHistoryList(
  history: RevisionSnapshot[],
  articleId?: string
): RevisionSnapshot[] {
  return (Array.isArray(history) ? history : []).slice(-100).map((rev, idx) => {
    const cleaned: RevisionSnapshot = {
      id: sanitizeFirestoreId(rev.id || `rev-${idx + 1}`, 'rev'),
      timestamp: clampStr(rev.timestamp, 32),
      author: clampStr(rev.author, 120, 'هيئة التحرير') || 'هيئة التحرير',
      summary: clampStr(rev.summary, 500),
      snapshot: sanitizeArticleSnapshot(rev.snapshot, articleId)
    };
    if (rev.approver) cleaned.approver = clampStr(rev.approver, 120);
    if (rev.status) cleaned.status = rev.status;
    if (rev.rejectReason) cleaned.rejectReason = clampStr(rev.rejectReason, 500);
    return cleaned;
  });
}

function buildArticleCreateDoc(article: Article) {
  const id = sanitizeFirestoreId(article.id, 'entry');
  const cleanSnap = sanitizeArticleSnapshot(article, id);
  return {
    ...cleanSnap,
    id,
    initials: clampStr(article.initials || computeInitials(cleanSnap.name), 16) || 'ف',
    accentTone: VALID_ACCENTS.includes(article.accentTone) ? article.accentTone : 'lapis',
    updatedAt: clampStr(article.updatedAt, 32),
    protectionLevel: VALID_PROTECTIONS.includes(article.protectionLevel)
      ? article.protectionLevel
      : 'semi-protected',
    designatedApprovers: (Array.isArray(article.designatedApprovers)
      ? article.designatedApprovers
      : []
    )
      .map((a) => clampStr(a, 120))
      .filter(Boolean)
      .slice(0, 20),
    history: sanitizeHistoryList(article.history, id),
    createdAt: serverTimestamp(),
    updatedAtServer: serverTimestamp()
  };
}

function formatFirestoreTimestamp(ts: unknown, fallback = ''): string {
  if (ts instanceof Timestamp) {
    const d = ts.toDate();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${y}-${m}-${day} ${hh}:${mm}`;
  }
  return typeof ts === 'string' ? ts : fallback;
}

export async function checkIsUserAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email && BOOTSTRAPPED_ADMIN_EMAILS.includes(user.email)) return true;

  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
    return false;
  }
}

let activeSeedPromise: Promise<boolean> | null = null;

export async function seedInitialFirestoreDataIfEmpty(adminUser: User): Promise<boolean> {
  if (activeSeedPromise) {
    return activeSeedPromise;
  }

  activeSeedPromise = (async () => {
    try {
      const existingArticles = await getDocs(collection(db, 'articles'));
      if (!existingArticles.empty) {
        return false;
      }

      // Batch 1: Core parent documents (/articles, /members, /settings/global)
      const coreBatch = writeBatch(db);

      for (const art of INITIAL_ARTICLES) {
        const id = sanitizeFirestoreId(art.id, 'entry');
        coreBatch.set(doc(db, 'articles', id), buildArticleCreateDoc({ ...art, id }));
      }

      for (const mem of DEFAULT_MEMBERS) {
        const memId = sanitizeFirestoreId(mem.id, 'mem');
        coreBatch.set(doc(db, 'members', memId), {
          id: memId,
          name: clampMinMax(mem.name, 2, 120, 'مشرف تحرير'),
          roleTitle: clampMinMax(mem.roleTitle, 2, 100, 'مشرف'),
          specialty: clampMinMax(mem.specialty, 2, 160, 'التراث الفيلي'),
          status: mem.status === 'suspended' ? 'suspended' : 'active',
          joinedAt: clampStr(mem.joinedAt, 32),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      coreBatch.set(doc(db, 'settings', 'global'), {
        siteName: clampMinMax(DEFAULT_SYSTEM_SETTINGS.siteName, 2, 120, 'ويكي فيلي'),
        siteSubtitle: clampStr(DEFAULT_SYSTEM_SETTINGS.siteSubtitle, 300),
        requireMemberApproval: Boolean(DEFAULT_SYSTEM_SETTINGS.requireMemberApproval),
        allowImageUrls: Boolean(DEFAULT_SYSTEM_SETTINGS.allowImageUrls),
        defaultProtectionLevel: DEFAULT_SYSTEM_SETTINGS.defaultProtectionLevel,
        announcementBanner: clampStr(DEFAULT_SYSTEM_SETTINGS.announcementBanner, 600),
        updatedAt: serverTimestamp()
      });

      await coreBatch.commit();

      // Batch 2: Dependent documents referencing /articles/{id} (/talkMessages and /pendingRevisions)
      const secondaryBatch = writeBatch(db);
      let secondaryCount = 0;

      for (const art of INITIAL_ARTICLES) {
        const id = sanitizeFirestoreId(art.id, 'entry');
        for (const msg of art.talkMessages) {
          const msgId = sanitizeFirestoreId(msg.id, 'talk');
          secondaryBatch.set(doc(db, 'articles', id, 'talkMessages', msgId), {
            author: clampMinMax(msg.author, 1, 120, 'باحث'),
            authorUid: adminUser.uid,
            role: msg.role === 'moderator' ? 'moderator' : 'visitor',
            topic: clampStr(msg.topic, 200),
            text: clampMinMax(msg.text, 2, 4000, 'ملاحظة توثيقية'),
            displayTimestamp: clampStr(msg.createdAt, 32),
            createdAt: serverTimestamp()
          });
          secondaryCount += 1;
        }
      }

      for (const rev of INITIAL_PENDING_REVISIONS) {
        const revId = sanitizeFirestoreId(rev.id, 'pend');
        secondaryBatch.set(doc(db, 'pendingRevisions', revId), {
          id: revId,
          type: rev.type,
          articleId: sanitizeFirestoreId(rev.articleId, 'entry'),
          articleName: clampMinMax(rev.articleName, 2, 200, 'مقالة موسوعية'),
          author: clampMinMax(rev.author, 1, 120, 'باحث مساهم'),
          authorUid: adminUser.uid,
          summary: clampMinMax(rev.summary, 2, 500, 'مساهمة توثيقية'),
          submittedAt: clampStr(rev.submittedAt, 32),
          status: 'pending',
          proposedData: sanitizeArticleSnapshot(rev.proposedData),
          ...(rev.originalData ? { originalData: sanitizeArticleSnapshot(rev.originalData) } : {}),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        secondaryCount += 1;
      }

      if (secondaryCount > 0) {
        await secondaryBatch.commit();
      }

      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'articles');
    } finally {
      activeSeedPromise = null;
    }
  })();

  return activeSeedPromise;
}

export const BUILT_IN_SYNC_ARTICLE_IDS: string[] = [
  'haj-abdul-rahim-al-feyli',
  'arkawazi-tribe',
  'raad-sabah-zangana',
  'sabah-zangana',
  'commercial-movement-baghdad',
  'feyli-martyrs-memorial',
  ...NEW_PROFILE_ARTICLE_IDS,
  ...FEYLI_CLANS_REPORT_ARTICLE_IDS,
  ...FEYLI_V2_NEW_ARTICLE_IDS,
  ...FEYLI_EXPANSION_ARTICLES.map((a) => a.id),
  ...FEYLI_WEB_STUDIES_IDS
];

export const BUILT_IN_REFRESH_ARTICLE_IDS: string[] = [
  'haj-abdul-rahim-al-feyli',
  'sabah-zangana',
  'feyli-historical-displacement',
  'feyli-language-dictionary',
  'leyla-qasim',
  'commercial-movement-baghdad',
  'feyli-martyrs-memorial'
];

export async function syncMissingBuiltInArticlesForAdmin(
  existingIds: string[]
): Promise<number> {
  const missing = INITIAL_ARTICLES.filter(
    (art) => BUILT_IN_SYNC_ARTICLE_IDS.includes(art.id) && !existingIds.includes(art.id)
  );
  if (missing.length === 0) return 0;

  const batch = writeBatch(db);
  for (const art of missing) {
    const id = sanitizeFirestoreId(art.id, 'entry');
    batch.set(doc(db, 'articles', id), buildArticleCreateDoc({ ...art, id }));
  }

  try {
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'articles');
  }
}

export async function syncUpdatedBuiltInArticlesForAdmin(
  existingArticles: Article[]
): Promise<number> {
  const existingById = new Map(existingArticles.map((art) => [art.id, art]));
  const toRefresh = INITIAL_ARTICLES.filter((builtIn) => {
    if (!BUILT_IN_REFRESH_ARTICLE_IDS.includes(builtIn.id)) return false;
    const current = existingById.get(builtIn.id);
    if (!current) return false;
    return (current.updatedAt || '') < (builtIn.updatedAt || '');
  });

  if (toRefresh.length === 0) return 0;

  const batch = writeBatch(db);
  for (const builtIn of toRefresh) {
    const id = sanitizeFirestoreId(builtIn.id, 'entry');
    const cleanSnap = sanitizeArticleSnapshot(builtIn, id);
    const existingArt = existingById.get(builtIn.id);
    const mergedHistory = sanitizeHistoryList(
      [
        ...(existingArt?.history ?? []),
        ...builtIn.history.filter(
          (rev) => !(existingArt?.history ?? []).some((e) => e.id === rev.id)
        )
      ],
      id
    );

    batch.update(doc(db, 'articles', id), {
      ...cleanSnap,
      initials: clampStr(builtIn.initials || computeInitials(cleanSnap.name), 16) || 'ف',
      updatedAt: clampStr(builtIn.updatedAt, 32),
      history: mergedHistory,
      updatedAtServer: serverTimestamp()
    });
  }

  try {
    await batch.commit();
    return toRefresh.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'articles');
  }
}

export async function migrateLegacyFirestorePortalsForAdmin(): Promise<number> {
  let migratedCount = 0;

  try {
    const [articlesSnap, taxonomySnap] = await Promise.all([
      getDocs(collection(db, 'articles')),
      getDocs(collection(db, 'portalTaxonomy'))
    ]);

    const pendingUpdates: Array<() => void> = [];
    let batch = writeBatch(db);
    let opsInBatch = 0;

    const commitBatchIfNeeded = async (force = false) => {
      if (opsInBatch >= 400 || (force && opsInBatch > 0)) {
        await batch.commit();
        batch = writeBatch(db);
        opsInBatch = 0;
      }
    };

    for (const docSnap of articlesSnap.docs) {
      const d = docSnap.data() as Record<string, unknown>;
      const artId = String(d.id ?? docSnap.id);
      const rawPortal = typeof d.portal === 'string' ? d.portal : '';
      const rawType = VALID_ARTICLE_TYPES.includes(d.articleType as ArticleType)
        ? (d.articleType as ArticleType)
        : undefined;
      const targetPortal = migratePortalName(rawPortal, {
        id: artId,
        name: String(d.name ?? ''),
        subtitle: String(d.subtitle ?? ''),
        articleType: rawType,
        categories: Array.isArray(d.categories) ? (d.categories as string[]) : []
      });
      const rawSubs = Array.isArray(d.subcategories) ? (d.subcategories as string[]) : [];
      const targetSubs = migrateSubcategoriesForPortal(targetPortal, rawSubs, {
        id: artId,
        name: String(d.name ?? ''),
        subtitle: String(d.subtitle ?? ''),
        field: String(d.field ?? ''),
        categories: Array.isArray(d.categories) ? (d.categories as string[]) : []
      })
        .map((s) => clampStr(s, 100))
        .filter(Boolean)
        .slice(0, 20);

      const rawHistory = Array.isArray(d.history) ? (d.history as RevisionSnapshot[]) : [];
      const hasLegacyHistoryPortal = rawHistory.some(
        (rev) => !rev?.snapshot || !isOfficialWikiPortal(rev.snapshot.portal)
      );
      const needsPortalUpdate = !isOfficialWikiPortal(rawPortal) || rawPortal !== targetPortal;
      const needsSubsUpdate =
        rawSubs.length === 0 || rawSubs.join('|') !== targetSubs.join('|');

      if (needsPortalUpdate || needsSubsUpdate || hasLegacyHistoryPortal) {
        const updatePayload: Record<string, unknown> = {
          portal: targetPortal,
          subcategories: targetSubs,
          updatedAtServer: serverTimestamp()
        };
        if (hasLegacyHistoryPortal) {
          updatePayload.history = sanitizeHistoryList(rawHistory, artId);
        }
        batch.update(doc(db, 'articles', docSnap.id), updatePayload);
        opsInBatch += 1;
        migratedCount += 1;
        await commitBatchIfNeeded(false);
      }
    }

    for (const docSnap of taxonomySnap.docs) {
      const d = docSnap.data() as Record<string, unknown>;
      const rawPortal = typeof d.portal === 'string' ? d.portal : '';
      if (!isOfficialWikiPortal(rawPortal)) {
        const targetPortal = migratePortalName(rawPortal);
        batch.update(doc(db, 'portalTaxonomy', docSnap.id), {
          portal: targetPortal,
          updatedAtDisplay: new Date().toISOString().slice(0, 10),
          updatedAt: serverTimestamp()
        });
        opsInBatch += 1;
        migratedCount += 1;
        await commitBatchIfNeeded(false);
      }
    }

    void pendingUpdates;
    await commitBatchIfNeeded(true);
    return migratedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'articles');
  }
}

export async function migrateSupervisorNameInFirestore(): Promise<number> {
  let updatedCount = 0;

  try {
    const batch = writeBatch(db);

    const membersSnap = await getDocs(collection(db, 'members'));
    membersSnap.docs.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      if (d.name === LEGACY_DOC_DIRECTOR_NAME) {
        batch.update(doc(db, 'members', docSnap.id), {
          name: CURRENT_DOC_DIRECTOR_NAME,
          updatedAt: serverTimestamp()
        });
        updatedCount += 1;
      }
    });

    const articlesSnap = await getDocs(collection(db, 'articles'));
    articlesSnap.docs.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      const rawApprovers = Array.isArray(d.designatedApprovers)
        ? (d.designatedApprovers as string[])
        : [];
      const rawHistory = Array.isArray(d.history) ? (d.history as RevisionSnapshot[]) : [];

      const hasLegacyApprover = rawApprovers.some((name) => name === LEGACY_DOC_DIRECTOR_NAME);
      const hasLegacyHistory = rawHistory.some(
        (rev) =>
          rev.author === LEGACY_DOC_DIRECTOR_NAME || rev.approver === LEGACY_DOC_DIRECTOR_NAME
      );

      if (hasLegacyApprover || hasLegacyHistory) {
        const updatePayload: Record<string, unknown> = {
          updatedAtServer: serverTimestamp()
        };
        if (hasLegacyApprover) {
          updatePayload.designatedApprovers = normalizeSupervisorList(rawApprovers).slice(0, 20);
        }
        if (hasLegacyHistory) {
          updatePayload.history = sanitizeHistoryList(normalizeRevisionHistoryNames(rawHistory));
        }
        batch.update(doc(db, 'articles', docSnap.id), updatePayload);
        updatedCount += 1;
      }
    });

    const reviewLogSnap = await getDocs(collection(db, 'reviewLog'));
    reviewLogSnap.docs.forEach((docSnap) => {
      const d = docSnap.data() as Record<string, unknown>;
      const hasLegacyReviewer = d.reviewedBy === LEGACY_DOC_DIRECTOR_NAME;
      const hasLegacyAuthor = d.author === LEGACY_DOC_DIRECTOR_NAME;
      if (hasLegacyReviewer || hasLegacyAuthor) {
        batch.update(doc(db, 'reviewLog', docSnap.id), {
          ...(hasLegacyReviewer ? { reviewedBy: CURRENT_DOC_DIRECTOR_NAME } : {}),
          ...(hasLegacyAuthor ? { author: CURRENT_DOC_DIRECTOR_NAME } : {}),
          updatedAt: serverTimestamp()
        });
        updatedCount += 1;
      }
    });

    if (updatedCount > 0) {
      await batch.commit();
    }
    return updatedCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'members');
  }
}

export function subscribePublicArticles(
  onData: (articles: Article[], isEmpty: boolean) => void
): () => void {
  const path = 'articles';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty) {
        onData([], true);
        return;
      }
      const list: Article[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const artId = String(d.id ?? docSnap.id);
        const rawType = VALID_ARTICLE_TYPES.includes(d.articleType as ArticleType)
          ? (d.articleType as ArticleType)
          : undefined;
        const rawCategories = Array.isArray(d.categories) ? (d.categories as string[]) : [];
        const portal = migratePortalName(typeof d.portal === 'string' ? d.portal : undefined, {
          id: artId,
          name: String(d.name ?? ''),
          subtitle: String(d.subtitle ?? ''),
          articleType: rawType,
          categories: rawCategories
        });
        const subcategories = migrateSubcategoriesForPortal(
          portal,
          Array.isArray(d.subcategories) ? (d.subcategories as string[]) : undefined,
          {
            id: artId,
            name: String(d.name ?? ''),
            subtitle: String(d.subtitle ?? ''),
            field: String(d.field ?? ''),
            categories: rawCategories
          }
        );
        const resolvedType = inferArticleType({
          articleType: rawType,
          portal,
          name: String(d.name ?? ''),
          subtitle: String(d.subtitle ?? ''),
          birthDate: typeof d.birthDate === 'string' ? d.birthDate : '',
          deathDate: typeof d.deathDate === 'string' ? d.deathDate : '',
          birthDeath: String(d.birthDeath ?? ''),
          geographicLocation:
            typeof d.geographicLocation === 'string' ? d.geographicLocation : '',
          administrativeRegion:
            typeof d.administrativeRegion === 'string' ? d.administrativeRegion : '',
          coordinates: typeof d.coordinates === 'string' ? d.coordinates : ''
        });

        return {
          id: artId,
          name: String(d.name ?? ''),
          subtitle: String(d.subtitle ?? ''),
          portal,
          articleType: resolvedType,
          summary: String(d.summary ?? ''),
          field: String(d.field ?? ''),
          activeYears: String(d.activeYears ?? ''),
          birthDate: typeof d.birthDate === 'string' ? d.birthDate : '',
          deathDate: typeof d.deathDate === 'string' ? d.deathDate : '',
          birthDeath: String(d.birthDeath ?? ''),
          birthplace: String(d.birthplace ?? ''),
          clanAffiliation: typeof d.clanAffiliation === 'string' ? d.clanAffiliation : '',
          geographicLocation:
            typeof d.geographicLocation === 'string'
              ? d.geographicLocation
              : resolvedType === 'place'
                ? String(d.birthplace ?? '')
                : '',
          administrativeRegion:
            typeof d.administrativeRegion === 'string' ? d.administrativeRegion : '',
          historicalAdminDivision:
            typeof d.historicalAdminDivision === 'string' ? d.historicalAdminDivision : '',
          coordinates: typeof d.coordinates === 'string' ? d.coordinates : '',
          populationEstimate:
            typeof d.populationEstimate === 'string' ? d.populationEstimate : '',
          relatedClans: typeof d.relatedClans === 'string' ? d.relatedClans : '',
          historicalEra:
            typeof d.historicalEra === 'string'
              ? d.historicalEra
              : resolvedType === 'general'
                ? String(d.birthDeath ?? '')
                : '',
          notableWorks: String(d.notableWorks ?? ''),
          infoboxRows: Array.isArray(d.infoboxRows)
            ? (d.infoboxRows as Article['infoboxRows'])
            : undefined,
          imageUrl: typeof d.imageUrl === 'string' ? d.imageUrl : '',
          imageCaption: typeof d.imageCaption === 'string' ? d.imageCaption : '',
          categories: rawCategories,
          subcategories,
          ...(typeof d.isStub === 'boolean' ? { isStub: d.isStub } : {}),
          ...(typeof d.needsSources === 'boolean' ? { needsSources: d.needsSources } : {}),
          ...(typeof d.isFeatured === 'boolean' ? { isFeatured: d.isFeatured } : {}),
          sections: Array.isArray(d.sections) ? (d.sections as Article['sections']) : [],
          references: Array.isArray(d.references)
            ? (d.references as Article['references'])
            : [],
          initials: String(d.initials ?? 'ف'),
          accentTone: (VALID_ACCENTS.includes(d.accentTone as AccentTone)
            ? d.accentTone
            : 'lapis') as AccentTone,
          updatedAt: String(d.updatedAt ?? ''),
          protectionLevel: (VALID_PROTECTIONS.includes(d.protectionLevel as ProtectionLevel)
            ? d.protectionLevel
            : 'semi-protected') as ProtectionLevel,
          designatedApprovers: Array.isArray(d.designatedApprovers)
            ? normalizeSupervisorList(d.designatedApprovers as string[])
            : [],
          talkMessages: [],
          history: Array.isArray(d.history)
            ? normalizeRevisionHistoryNames(d.history as RevisionSnapshot[])
            : []
        };
      });
      onData(list, false);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeGlobalSettings(onData: (settings: SystemSettings) => void): () => void {
  const path = 'settings/global';
  return onSnapshot(
    doc(db, 'settings', 'global'),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(DEFAULT_SYSTEM_SETTINGS);
        return;
      }
      const d = docSnap.data() as Record<string, unknown>;
      onData({
        siteName: String(d.siteName ?? DEFAULT_SYSTEM_SETTINGS.siteName),
        siteSubtitle: String(d.siteSubtitle ?? DEFAULT_SYSTEM_SETTINGS.siteSubtitle),
        requireMemberApproval:
          typeof d.requireMemberApproval === 'boolean'
            ? d.requireMemberApproval
            : DEFAULT_SYSTEM_SETTINGS.requireMemberApproval,
        allowImageUrls:
          typeof d.allowImageUrls === 'boolean'
            ? d.allowImageUrls
            : DEFAULT_SYSTEM_SETTINGS.allowImageUrls,
        defaultProtectionLevel: VALID_PROTECTIONS.includes(
          d.defaultProtectionLevel as ProtectionLevel
        )
          ? (d.defaultProtectionLevel as ProtectionLevel)
          : DEFAULT_SYSTEM_SETTINGS.defaultProtectionLevel,
        announcementBanner: String(d.announcementBanner ?? '')
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export function subscribeArticleTalkMessages(
  articleId: string,
  onData: (messages: TalkMessage[]) => void
): () => void {
  const safeArticleId = sanitizeFirestoreId(articleId, 'entry');
  const path = `articles/${safeArticleId}/talkMessages`;
  const q = query(collection(db, 'articles', safeArticleId, 'talkMessages'), orderBy('createdAt', 'asc'));

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: TalkMessage[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          id: docSnap.id,
          author: normalizeSupervisorName(String(d.author ?? 'باحث')),
          role: d.role === 'moderator' ? 'moderator' : 'visitor',
          topic: typeof d.topic === 'string' ? d.topic : '',
          text: String(d.text ?? ''),
          createdAt:
            typeof d.displayTimestamp === 'string' && d.displayTimestamp
              ? d.displayTimestamp
              : formatFirestoreTimestamp(d.createdAt)
        };
      });
      onData(msgs);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePendingRevisions(
  user: User | null,
  isAdmin: boolean,
  onData: (revisions: PendingRevision[]) => void
): () => void {
  if (!user || !user.emailVerified) {
    onData([]);
    return () => {};
  }

  const path = 'pendingRevisions';
  const q = isAdmin
    ? query(collection(db, path), where('status', '==', 'pending'))
    : query(collection(db, path), where('authorUid', '==', user.uid));

  return onSnapshot(
    q,
    (snapshot) => {
      const list: PendingRevision[] = snapshot.docs
        .map((docSnap) => {
          const d = docSnap.data() as Record<string, unknown>;
          return {
            id: String(d.id ?? docSnap.id),
            type: d.type === 'new_article' ? 'new_article' : 'edit',
            articleId: String(d.articleId ?? ''),
            articleName: String(d.articleName ?? ''),
            author: normalizeSupervisorName(String(d.author ?? '')),
            summary: String(d.summary ?? ''),
            submittedAt: String(d.submittedAt ?? ''),
            status: (d.status ?? 'pending') as PendingRevision['status'],
            proposedData: d.proposedData as ArticleSnapshot,
            originalData: d.originalData as ArticleSnapshot | undefined,
            rejectionReason:
              typeof d.rejectionReason === 'string' ? d.rejectionReason : undefined,
            reviewedAt: typeof d.reviewedAt === 'string' ? d.reviewedAt : undefined,
            reviewedBy:
              typeof d.reviewedBy === 'string'
                ? normalizeSupervisorName(d.reviewedBy)
                : undefined,
            accentTone: d.accentTone as AccentTone | undefined,
            designatedApprovers: Array.isArray(d.designatedApprovers)
              ? normalizeSupervisorList(d.designatedApprovers as string[])
              : undefined,
            protectionLevel: d.protectionLevel as ProtectionLevel | undefined
          } satisfies PendingRevision;
        })
        .filter((r) => r.status === 'pending');

      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminReviewLog(
  isAdmin: boolean,
  onData: (log: PendingRevision[]) => void
): () => void {
  if (!isAdmin) {
    onData([]);
    return () => {};
  }
  const path = 'reviewLog';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const items: PendingRevision[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          id: String(d.id ?? docSnap.id),
          type: d.type === 'new_article' ? 'new_article' : 'edit',
          articleId: String(d.articleId ?? ''),
          articleName: String(d.articleName ?? ''),
          author: normalizeSupervisorName(String(d.author ?? '')),
          summary: String(d.summary ?? ''),
          submittedAt: String(d.submittedAt ?? ''),
          status: (d.status ?? 'approved') as PendingRevision['status'],
          proposedData: d.proposedData as ArticleSnapshot,
          originalData: d.originalData as ArticleSnapshot | undefined,
          rejectionReason:
            typeof d.rejectionReason === 'string' ? d.rejectionReason : undefined,
          reviewedAt: typeof d.reviewedAt === 'string' ? d.reviewedAt : undefined,
          reviewedBy:
            typeof d.reviewedBy === 'string' ? normalizeSupervisorName(d.reviewedBy) : undefined
        };
      });
      items.sort((a, b) => (b.reviewedAt ?? '').localeCompare(a.reviewedAt ?? ''));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAdminMembers(
  isAdmin: boolean,
  onData: (members: MemberAccount[]) => void
): () => void {
  if (!isAdmin) {
    onData(DEFAULT_MEMBERS);
    return () => {};
  }
  const path = 'members';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty) {
        onData(DEFAULT_MEMBERS);
        return;
      }
      const list: MemberAccount[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          id: String(d.id ?? docSnap.id),
          name: normalizeSupervisorName(String(d.name ?? '')),
          roleTitle: String(d.roleTitle ?? ''),
          specialty: String(d.specialty ?? ''),
          status: d.status === 'suspended' ? 'suspended' : 'active',
          joinedAt: String(d.joinedAt ?? '')
        };
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

function sanitizeDailyBuckets(raw: unknown): ArticleDailyBucket[] {
  if (!Array.isArray(raw)) return [];
  const map = new Map<string, ArticleDailyBucket>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const date = typeof rec.date === 'string' ? rec.date.slice(0, 10) : '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    const views =
      typeof rec.views === 'number' && Number.isFinite(rec.views)
        ? Math.max(0, Math.floor(rec.views))
        : 0;
    const interactions =
      typeof rec.interactions === 'number' && Number.isFinite(rec.interactions)
        ? Math.max(0, Math.floor(rec.interactions))
        : 0;
    const existing = map.get(date);
    if (existing) {
      existing.views += views;
      existing.interactions += interactions;
    } else {
      map.set(date, { date, views, interactions });
    }
  }
  return Array.from(map.values())
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-35);
}

export function subscribeAdminArticleMetrics(
  isAdmin: boolean,
  onData: (metrics: Record<string, ArticleMetricRecord>) => void
): () => void {
  if (!isAdmin) {
    onData({});
    return () => {};
  }
  const path = 'articleMetrics';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const next: Record<string, ArticleMetricRecord> = {};
      snapshot.docs.forEach((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const articleId = String(d.articleId ?? docSnap.id);
        next[articleId] = {
          articleId,
          totalViews:
            typeof d.totalViews === 'number' && Number.isFinite(d.totalViews)
              ? Math.max(0, Math.floor(d.totalViews))
              : 0,
          totalInteractions:
            typeof d.totalInteractions === 'number' && Number.isFinite(d.totalInteractions)
              ? Math.max(0, Math.floor(d.totalInteractions))
              : 0,
          dailyBuckets: sanitizeDailyBuckets(d.dailyBuckets),
          lastVisitedAt: typeof d.lastVisitedAt === 'string' ? d.lastVisitedAt : ''
        };
      });
      onData(next);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeArticleMetricById(
  articleId: string,
  onData: (metric: ArticleMetricRecord | null) => void
): () => void {
  const safeId = sanitizeFirestoreId(articleId, 'entry');
  return onSnapshot(
    doc(db, 'articleMetrics', safeId),
    (docSnap) => {
      if (!docSnap.exists()) {
        onData(null);
        return;
      }
      const d = docSnap.data() as Record<string, unknown>;
      onData({
        articleId: String(d.articleId ?? docSnap.id),
        totalViews:
          typeof d.totalViews === 'number' && Number.isFinite(d.totalViews)
            ? Math.max(0, Math.floor(d.totalViews))
            : 0,
        totalInteractions:
          typeof d.totalInteractions === 'number' && Number.isFinite(d.totalInteractions)
            ? Math.max(0, Math.floor(d.totalInteractions))
            : 0,
        dailyBuckets: sanitizeDailyBuckets(d.dailyBuckets),
        lastVisitedAt: typeof d.lastVisitedAt === 'string' ? d.lastVisitedAt : ''
      });
    },
    () => {
      // الاعتماد الهادئ على الإحصاءات المحلية عند تعذر القراءة السحابية
      onData(null);
    }
  );
}

export async function recordArticleMetricInFirestore(
  articleId: string,
  kind: 'view' | 'interaction',
  dateKey: string,
  timestamp: string
): Promise<void> {
  const safeId = sanitizeFirestoreId(articleId, 'entry');
  const safeDate = /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
    ? dateKey
    : new Date().toISOString().slice(0, 10);
  const ref = doc(db, 'articleMetrics', safeId);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        articleId: safeId,
        totalViews: kind === 'view' ? 1 : 0,
        totalInteractions: kind === 'interaction' ? 1 : 0,
        dailyBuckets: [
          {
            date: safeDate,
            views: kind === 'view' ? 1 : 0,
            interactions: kind === 'interaction' ? 1 : 0
          }
        ],
        lastVisitedAt: clampStr(timestamp, 32),
        updatedAt: serverTimestamp()
      });
      return;
    }

    const existing = snap.data() as Record<string, unknown>;
    const currentViews =
      typeof existing.totalViews === 'number' && Number.isFinite(existing.totalViews)
        ? Math.max(0, Math.floor(existing.totalViews))
        : 0;
    const currentInteractions =
      typeof existing.totalInteractions === 'number' &&
      Number.isFinite(existing.totalInteractions)
        ? Math.max(0, Math.floor(existing.totalInteractions))
        : 0;

    const buckets = sanitizeDailyBuckets(existing.dailyBuckets);
    const existingBucket = buckets.find((b) => b.date === safeDate);
    if (existingBucket) {
      if (kind === 'view') existingBucket.views += 1;
      else existingBucket.interactions += 1;
    } else {
      buckets.push({
        date: safeDate,
        views: kind === 'view' ? 1 : 0,
        interactions: kind === 'interaction' ? 1 : 0
      });
    }

    const boundedBuckets = buckets
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-35);

    await updateDoc(ref, {
      totalViews: Math.min(10000000, currentViews + (kind === 'view' ? 1 : 0)),
      totalInteractions: Math.min(
        10000000,
        currentInteractions + (kind === 'interaction' ? 1 : 0)
      ),
      dailyBuckets: boundedBuckets,
      lastVisitedAt: clampStr(timestamp, 32),
      updatedAt: serverTimestamp()
    });
  } catch {
    // تجاهل أخطاء تسجيل الإحصاء بصمت حتى لا يتأثر تصفح القارئ
  }
}

/* ---------------- Firestore Mutation Operations ---------------- */

export async function createPendingRevisionInFirestore(
  revision: PendingRevision,
  authorUid: string
): Promise<void> {
  const revId = sanitizeFirestoreId(revision.id, 'pend');
  const path = `pendingRevisions/${revId}`;
  try {
    const payload: Record<string, unknown> = {
      id: revId,
      type: revision.type,
      articleId: sanitizeFirestoreId(revision.articleId, 'entry'),
      articleName: clampMinMax(revision.articleName, 2, 200, 'مقالة موسوعية'),
      author: clampMinMax(revision.author, 1, 120, 'باحث مساهم'),
      authorUid,
      summary: clampMinMax(revision.summary, 2, 500, 'مساهمة توثيقية'),
      submittedAt: clampStr(revision.submittedAt, 32),
      status: 'pending',
      proposedData: sanitizeArticleSnapshot(revision.proposedData),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    if (revision.originalData) {
      payload.originalData = sanitizeArticleSnapshot(revision.originalData);
    }
    if (revision.accentTone && VALID_ACCENTS.includes(revision.accentTone)) {
      payload.accentTone = revision.accentTone;
    }
    if (Array.isArray(revision.designatedApprovers)) {
      payload.designatedApprovers = revision.designatedApprovers
        .map((a) => clampStr(a, 120))
        .filter(Boolean)
        .slice(0, 20);
    }
    if (revision.protectionLevel && VALID_PROTECTIONS.includes(revision.protectionLevel)) {
      payload.protectionLevel = revision.protectionLevel;
    }

    await setDoc(doc(db, 'pendingRevisions', revId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createArticleInFirestore(article: Article): Promise<void> {
  const id = sanitizeFirestoreId(article.id, 'entry');
  const path = `articles/${id}`;
  try {
    await setDoc(doc(db, 'articles', id), buildArticleCreateDoc({ ...article, id }));
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function publishArticleEditInFirestore(
  articleId: string,
  proposedData: ArticleSnapshot,
  newHistory: RevisionSnapshot[],
  updatedAtDate: string
): Promise<void> {
  const id = sanitizeFirestoreId(articleId, 'entry');
  const path = `articles/${id}`;
  const cleanSnap = sanitizeArticleSnapshot(proposedData, id);
  try {
    await updateDoc(doc(db, 'articles', id), {
      ...cleanSnap,
      initials: clampStr(computeInitials(cleanSnap.name), 16) || 'ف',
      updatedAt: clampStr(updatedAtDate, 32),
      history: sanitizeHistoryList(newHistory, id),
      updatedAtServer: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateArticleControlsInFirestore(
  articleId: string,
  payload: {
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
    updatedAt: string;
  }
): Promise<void> {
  const id = sanitizeFirestoreId(articleId, 'entry');
  const path = `articles/${id}`;
  const safePortal = VALID_PORTALS.includes(payload.portal)
    ? payload.portal
    : migratePortalName(payload.portal, { id });
  try {
    await updateDoc(doc(db, 'articles', id), {
      portal: safePortal,
      protectionLevel: VALID_PROTECTIONS.includes(payload.protectionLevel)
        ? payload.protectionLevel
        : 'semi-protected',
      designatedApprovers: payload.designatedApprovers
        .map((a) => clampStr(a, 120))
        .filter(Boolean)
        .slice(0, 20),
      imageUrl: (() => {
        const safe = sanitizeImageUrl(payload.imageUrl);
        return safe.length <= MAX_IMAGE_URL_LENGTH ? safe : '';
      })(),
      imageCaption: clampStr(payload.imageCaption, 300),
      categories: payload.categories
        .map((c) => clampStr(c, 100))
        .filter(Boolean)
        .slice(0, 20),
      ...(Array.isArray(payload.subcategories)
        ? {
            subcategories: Array.from(
              new Set(
                payload.subcategories
                  .map((s) => clampStr(s, 100))
                  .filter(Boolean)
              )
            ).slice(0, 20)
          }
        : {}),
      ...(typeof payload.isStub === 'boolean' ? { isStub: payload.isStub } : {}),
      ...(typeof payload.historicalEra === 'string'
        ? { historicalEra: clampStr(payload.historicalEra, 160) }
        : {}),
      ...(typeof payload.historicalAdminDivision === 'string'
        ? { historicalAdminDivision: clampStr(payload.historicalAdminDivision, 200) }
        : {}),
      ...(typeof payload.coordinates === 'string'
        ? { coordinates: clampStr(payload.coordinates, 80) }
        : {}),
      ...(typeof payload.geographicLocation === 'string'
        ? { geographicLocation: clampStr(payload.geographicLocation, 300) }
        : {}),
      ...(typeof payload.administrativeRegion === 'string'
        ? { administrativeRegion: clampStr(payload.administrativeRegion, 240) }
        : {}),
      updatedAt: clampStr(payload.updatedAt, 32),
      updatedAtServer: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateArticleStubStatusInFirestore(
  articleId: string,
  isStub: boolean,
  updatedAt: string
): Promise<void> {
  const id = sanitizeFirestoreId(articleId, 'entry');
  const path = `articles/${id}`;
  try {
    await updateDoc(doc(db, 'articles', id), {
      isStub: Boolean(isStub),
      updatedAt: clampStr(updatedAt, 32),
      updatedAtServer: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateArticleQuickTagsInFirestore(
  articleId: string,
  patch: {
    isStub?: boolean;
    needsSources?: boolean;
    isFeatured?: boolean;
  },
  updatedAt: string
): Promise<void> {
  const id = sanitizeFirestoreId(articleId, 'entry');
  const path = `articles/${id}`;
  const updatePayload: Record<string, unknown> = {
    updatedAt: clampStr(updatedAt, 32),
    updatedAtServer: serverTimestamp()
  };

  if (typeof patch.isStub === 'boolean') {
    updatePayload.isStub = patch.isStub;
  }
  if (typeof patch.needsSources === 'boolean') {
    updatePayload.needsSources = patch.needsSources;
  }
  if (typeof patch.isFeatured === 'boolean') {
    updatePayload.isFeatured = patch.isFeatured;
  }

  try {
    await updateDoc(doc(db, 'articles', id), updatePayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteArticleInFirestore(articleId: string): Promise<void> {
  const id = sanitizeFirestoreId(articleId, 'entry');
  const path = `articles/${id}`;
  try {
    await deleteDoc(doc(db, 'articles', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function approveRevisionInFirestore(params: {
  revision: PendingRevision;
  existingArticle?: Article;
  approverName: string;
  timestamp: string;
  revEntryId: string;
}): Promise<void> {
  const { revision, existingArticle, approverName, timestamp, revEntryId } = params;
  const revId = sanitizeFirestoreId(revision.id, 'pend');
  const articleId = sanitizeFirestoreId(revision.articleId, 'entry');
  const todayDate = timestamp.slice(0, 10);
  const path = `pendingRevisions/${revId}`;

  try {
    const revDocSnap = await getDoc(doc(db, 'pendingRevisions', revId));
    const authorUid =
      (revDocSnap.exists() ? (revDocSnap.data().authorUid as string) : undefined) ??
      'system';

    const batch = writeBatch(db);
    const cleanProposed = sanitizeArticleSnapshot(revision.proposedData, articleId);

    if (revision.type === 'new_article' || !existingArticle) {
      const createdArticle: Article = {
        ...cleanProposed,
        id: articleId,
        initials: computeInitials(cleanProposed.name),
        accentTone: revision.accentTone ?? 'lapis',
        updatedAt: todayDate,
        protectionLevel: revision.protectionLevel ?? 'semi-protected',
        designatedApprovers: revision.designatedApprovers ?? [approverName],
        talkMessages: [],
        history: [
          {
            id: revEntryId,
            timestamp,
            author: revision.author,
            approver: approverName,
            summary: revision.summary,
            status: 'approved',
            snapshot: cleanProposed
          }
        ]
      };
      batch.set(doc(db, 'articles', articleId), buildArticleCreateDoc(createdArticle));
    } else {
      const nextHistory: RevisionSnapshot[] = [
        ...existingArticle.history,
        {
          id: revEntryId,
          timestamp,
          author: revision.author,
          approver: approverName,
          summary: revision.summary,
          status: 'approved',
          snapshot: cleanProposed
        }
      ];
      batch.update(doc(db, 'articles', articleId), {
        ...cleanProposed,
        initials: clampStr(computeInitials(cleanProposed.name), 16) || 'ف',
        updatedAt: todayDate,
        history: sanitizeHistoryList(nextHistory, articleId),
        updatedAtServer: serverTimestamp()
      });
    }

    batch.update(doc(db, 'pendingRevisions', revId), {
      status: 'approved',
      reviewedAt: clampStr(timestamp, 32),
      reviewedBy: clampStr(approverName, 120),
      updatedAt: serverTimestamp()
    });

    const logPayload: Record<string, unknown> = {
      id: revId,
      type: revision.type,
      articleId,
      articleName: clampStr(revision.articleName, 200),
      author: clampStr(revision.author, 120),
      authorUid,
      summary: clampStr(revision.summary, 500),
      submittedAt: clampStr(revision.submittedAt, 32),
      status: 'approved',
      proposedData: cleanProposed,
      reviewedAt: clampStr(timestamp, 32),
      reviewedBy: clampStr(approverName, 120),
      createdAt: revDocSnap.exists() ? revDocSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (revision.originalData) {
      logPayload.originalData = sanitizeArticleSnapshot(revision.originalData);
    }

    batch.set(doc(db, 'reviewLog', revId), logPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function rejectRevisionInFirestore(params: {
  revision: PendingRevision;
  reason: string;
  reviewedBy: string;
  timestamp: string;
}): Promise<void> {
  const { revision, reason, reviewedBy, timestamp } = params;
  const revId = sanitizeFirestoreId(revision.id, 'pend');
  const path = `pendingRevisions/${revId}`;

  try {
    const revDocSnap = await getDoc(doc(db, 'pendingRevisions', revId));
    const authorUid =
      (revDocSnap.exists() ? (revDocSnap.data().authorUid as string) : undefined) ??
      'system';

    const batch = writeBatch(db);
    batch.update(doc(db, 'pendingRevisions', revId), {
      status: 'rejected',
      rejectionReason: clampStr(reason, 500),
      reviewedAt: clampStr(timestamp, 32),
      reviewedBy: clampStr(reviewedBy, 120),
      updatedAt: serverTimestamp()
    });

    const logPayload: Record<string, unknown> = {
      id: revId,
      type: revision.type,
      articleId: sanitizeFirestoreId(revision.articleId, 'entry'),
      articleName: clampStr(revision.articleName, 200),
      author: clampStr(revision.author, 120),
      authorUid,
      summary: clampStr(revision.summary, 500),
      submittedAt: clampStr(revision.submittedAt, 32),
      status: 'rejected',
      proposedData: sanitizeArticleSnapshot(revision.proposedData),
      rejectionReason: clampStr(reason, 500),
      reviewedAt: clampStr(timestamp, 32),
      reviewedBy: clampStr(reviewedBy, 120),
      createdAt: revDocSnap.exists() ? revDocSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp()
    };
    if (revision.originalData) {
      logPayload.originalData = sanitizeArticleSnapshot(revision.originalData);
    }

    batch.set(doc(db, 'reviewLog', revId), logPayload);
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function addTalkMessageInFirestore(params: {
  articleId: string;
  author: string;
  authorUid: string;
  role: 'visitor' | 'moderator';
  topic: string;
  text: string;
  displayTimestamp: string;
}): Promise<void> {
  const articleId = sanitizeFirestoreId(params.articleId, 'entry');
  const msgId = `talk-${Date.now()}`;
  const path = `articles/${articleId}/talkMessages/${msgId}`;
  try {
    await setDoc(doc(db, 'articles', articleId, 'talkMessages', msgId), {
      author: clampMinMax(params.author, 1, 120, 'باحث زائر'),
      authorUid: params.authorUid,
      role: params.role,
      topic: clampStr(params.topic, 200),
      text: clampMinMax(params.text, 2, 4000, 'ملاحظة'),
      displayTimestamp: clampStr(params.displayTimestamp, 32),
      createdAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function addMemberInFirestore(member: MemberAccount): Promise<void> {
  const memId = sanitizeFirestoreId(member.id, 'mem');
  const path = `members/${memId}`;
  try {
    await setDoc(doc(db, 'members', memId), {
      id: memId,
      name: clampStr(member.name, 120),
      roleTitle: clampStr(member.roleTitle, 100),
      specialty: clampStr(member.specialty, 160),
      status: member.status === 'suspended' ? 'suspended' : 'active',
      joinedAt: clampStr(member.joinedAt, 32),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleMemberStatusInFirestore(
  memberId: string,
  nextStatus: 'active' | 'suspended'
): Promise<void> {
  const memId = sanitizeFirestoreId(memberId, 'mem');
  const path = `members/${memId}`;
  try {
    await updateDoc(doc(db, 'members', memId), {
      status: nextStatus,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeMemberInFirestore(memberId: string): Promise<void> {
  const memId = sanitizeFirestoreId(memberId, 'mem');
  const path = `members/${memId}`;
  try {
    await deleteDoc(doc(db, 'members', memId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveSystemSettingsInFirestore(settings: SystemSettings): Promise<void> {
  const path = 'settings/global';
  try {
    await setDoc(doc(db, 'settings', 'global'), {
      siteName: clampStr(settings.siteName, 120, 'ويكي فيلي') || 'ويكي فيلي',
      siteSubtitle: clampStr(settings.siteSubtitle, 300),
      requireMemberApproval: Boolean(settings.requireMemberApproval),
      allowImageUrls: Boolean(settings.allowImageUrls),
      defaultProtectionLevel: VALID_PROTECTIONS.includes(settings.defaultProtectionLevel)
        ? settings.defaultProtectionLevel
        : 'semi-protected',
      announcementBanner: clampStr(settings.announcementBanner, 600),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncStateToFirestore(
  nextState: EncyclopediaState,
  adminUid: string
): Promise<void> {
  const path = 'articles';
  try {
    const [existingArtSnaps, existingMemSnaps, existingPendSnaps] = await Promise.all([
      getDocs(collection(db, 'articles')),
      getDocs(collection(db, 'members')),
      getDocs(collection(db, 'pendingRevisions'))
    ]);

    const existingArtCreated = new Map<string, unknown>();
    existingArtSnaps.forEach((d) => existingArtCreated.set(d.id, d.data().createdAt));

    const existingMemCreated = new Map<string, unknown>();
    existingMemSnaps.forEach((d) => existingMemCreated.set(d.id, d.data().createdAt));

    const existingPendCreated = new Map<string, unknown>();
    existingPendSnaps.forEach((d) => existingPendCreated.set(d.id, d.data().createdAt));

    const batch = writeBatch(db);

    for (const art of nextState.articles) {
      const id = sanitizeFirestoreId(art.id, 'entry');
      const docPayload = buildArticleCreateDoc({ ...art, id });
      const prevCreated = existingArtCreated.get(id);
      if (prevCreated) {
        docPayload.createdAt = prevCreated as typeof docPayload.createdAt;
      }
      batch.set(doc(db, 'articles', id), docPayload);
    }

    for (const mem of nextState.members) {
      const memId = sanitizeFirestoreId(mem.id, 'mem');
      batch.set(doc(db, 'members', memId), {
        id: memId,
        name: clampStr(mem.name, 120),
        roleTitle: clampStr(mem.roleTitle, 100),
        specialty: clampStr(mem.specialty, 160),
        status: mem.status === 'suspended' ? 'suspended' : 'active',
        joinedAt: clampStr(mem.joinedAt, 32),
        createdAt: existingMemCreated.get(memId) ?? serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    for (const rev of nextState.pendingRevisions) {
      const revId = sanitizeFirestoreId(rev.id, 'pend');
      batch.set(doc(db, 'pendingRevisions', revId), {
        id: revId,
        type: rev.type,
        articleId: sanitizeFirestoreId(rev.articleId, 'entry'),
        articleName: clampStr(rev.articleName, 200),
        author: clampStr(rev.author, 120),
        authorUid: adminUid,
        summary: clampStr(rev.summary, 500),
        submittedAt: clampStr(rev.submittedAt, 32),
        status: 'pending',
        proposedData: sanitizeArticleSnapshot(rev.proposedData),
        ...(rev.originalData ? { originalData: sanitizeArticleSnapshot(rev.originalData) } : {}),
        createdAt: existingPendCreated.get(revId) ?? serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    batch.set(doc(db, 'settings', 'global'), {
      siteName: clampStr(nextState.settings.siteName, 120),
      siteSubtitle: clampStr(nextState.settings.siteSubtitle, 300),
      requireMemberApproval: Boolean(nextState.settings.requireMemberApproval),
      allowImageUrls: Boolean(nextState.settings.allowImageUrls),
      defaultProtectionLevel: nextState.settings.defaultProtectionLevel,
      announcementBanner: clampStr(nextState.settings.announcementBanner, 600),
      updatedAt: serverTimestamp()
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/* ---------------- اقتباس اليوم من التراث الفيلي (/dailyQuotes) ---------------- */

const DATE_KEY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeQuoteTheme(raw: unknown): HeritageQuoteTheme {
  return HERITAGE_QUOTE_THEMES.includes(raw as HeritageQuoteTheme)
    ? (raw as HeritageQuoteTheme)
    : 'أدب وشعر';
}

function sanitizeScheduledDate(raw: unknown): string {
  const s = clampStr(raw, 16);
  return DATE_KEY_REGEX.test(s) ? s : '';
}

export function subscribeDailyQuotes(
  onData: (quotes: HeritageQuote[], isEmpty: boolean) => void
): () => void {
  const path = 'dailyQuotes';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty) {
        onData([], true);
        return;
      }
      const list: HeritageQuote[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          id: String(d.id ?? docSnap.id),
          text: String(d.text ?? ''),
          originalText: typeof d.originalText === 'string' ? d.originalText : '',
          author: String(d.author ?? ''),
          source: String(d.source ?? ''),
          theme: sanitizeQuoteTheme(d.theme),
          isActive: typeof d.isActive === 'boolean' ? d.isActive : true,
          isPinned: typeof d.isPinned === 'boolean' ? d.isPinned : false,
          scheduledDate: sanitizeScheduledDate(d.scheduledDate),
          updatedBy: normalizeSupervisorName(String(d.updatedBy ?? 'هيئة التحرير')),
          updatedAtDisplay: String(d.updatedAtDisplay ?? '')
        };
      });
      list.sort((a, b) => {
        if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
        return b.updatedAtDisplay.localeCompare(a.updatedAtDisplay) || a.id.localeCompare(b.id);
      });
      onData(list, false);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

let activeQuoteSeedPromise: Promise<boolean> | null = null;

export async function seedDefaultQuotesIfEmpty(): Promise<boolean> {
  if (activeQuoteSeedPromise) {
    return activeQuoteSeedPromise;
  }

  activeQuoteSeedPromise = (async () => {
    try {
      const existingSnap = await getDocs(collection(db, 'dailyQuotes'));
      if (!existingSnap.empty) return false;

      const batch = writeBatch(db);
      for (const q of DEFAULT_HERITAGE_QUOTES) {
        const id = sanitizeFirestoreId(q.id, 'quote');
        batch.set(doc(db, 'dailyQuotes', id), {
          id,
          text: clampMinMax(q.text, 5, 1200, 'اقتباس من التراث الفيلي'),
          originalText: clampStr(q.originalText ?? '', 600),
          author: clampMinMax(q.author, 2, 160, 'التراث الفيلي'),
          source: clampStr(q.source, 240),
          theme: sanitizeQuoteTheme(q.theme),
          isActive: Boolean(q.isActive),
          isPinned: Boolean(q.isPinned),
          scheduledDate: sanitizeScheduledDate(q.scheduledDate),
          updatedBy: clampMinMax(q.updatedBy, 1, 120, 'هيئة التحرير'),
          updatedAtDisplay: clampStr(q.updatedAtDisplay, 32),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'dailyQuotes');
    } finally {
      activeQuoteSeedPromise = null;
    }
  })();

  return activeQuoteSeedPromise;
}

export async function syncMissingDefaultQuotesForAdmin(
  existingQuotes: HeritageQuote[]
): Promise<number> {
  const existingIds = new Set(existingQuotes.map((q) => q.id));
  const missing = DEFAULT_HERITAGE_QUOTES.filter((q) => !existingIds.has(q.id));
  if (missing.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const q of missing) {
      const safeId = sanitizeFirestoreId(q.id, 'quote');
      batch.set(doc(db, 'dailyQuotes', safeId), {
        id: safeId,
        text: clampMinMax(q.text, 5, 1200, 'اقتباس من التراث الفيلي'),
        originalText: clampStr(q.originalText ?? '', 600),
        author: clampMinMax(q.author, 2, 160, 'التراث الفيلي'),
        source: clampStr(q.source, 240),
        theme: sanitizeQuoteTheme(q.theme),
        isActive: Boolean(q.isActive),
        isPinned: Boolean(q.isPinned),
        scheduledDate: sanitizeScheduledDate(q.scheduledDate),
        updatedBy: clampMinMax(q.updatedBy, 1, 120, 'هيئة التحرير'),
        updatedAtDisplay: clampStr(q.updatedAtDisplay, 32),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'dailyQuotes');
  }
}

export async function upsertHeritageQuoteInFirestore(params: {
  quote: Omit<HeritageQuote, 'id'> & { id?: string };
  existingQuotes: HeritageQuote[];
}): Promise<string> {
  const { quote, existingQuotes } = params;
  const isEditing = Boolean(quote.id && existingQuotes.some((q) => q.id === quote.id));
  const quoteId = sanitizeFirestoreId(quote.id || `quote-${Date.now()}`, 'quote');
  const path = `dailyQuotes/${quoteId}`;

  const cleanText = clampMinMax(quote.text, 5, 1200, 'اقتباس من التراث الفيلي');
  const cleanOriginal = clampStr(quote.originalText ?? '', 600);
  const cleanAuthor = clampMinMax(quote.author, 2, 160, 'التراث الفيلي');
  const cleanSource = clampStr(quote.source, 240);
  const cleanTheme = sanitizeQuoteTheme(quote.theme);
  const cleanIsActive = Boolean(quote.isActive);
  const cleanIsPinned = Boolean(quote.isPinned);
  const cleanScheduledDate = sanitizeScheduledDate(quote.scheduledDate);
  const cleanUpdatedBy = clampMinMax(quote.updatedBy, 1, 120, 'هيئة التحرير');
  const cleanUpdatedAtDisplay = clampStr(quote.updatedAtDisplay, 32);

  try {
    const batch = writeBatch(db);

    // إذا تم تثبيت هذا الاقتباس لليوم، أزل التثبيت عن بقية الاقتباسات تلقائياً لضمان وضوح اقتباس اليوم
    if (cleanIsPinned) {
      for (const other of existingQuotes) {
        if (other.id !== quoteId && other.isPinned) {
          const otherId = sanitizeFirestoreId(other.id, 'quote');
          batch.update(doc(db, 'dailyQuotes', otherId), {
            isPinned: false,
            updatedBy: cleanUpdatedBy,
            updatedAtDisplay: cleanUpdatedAtDisplay,
            updatedAt: serverTimestamp()
          });
        }
      }
    }

    if (isEditing) {
      batch.update(doc(db, 'dailyQuotes', quoteId), {
        text: cleanText,
        originalText: cleanOriginal,
        author: cleanAuthor,
        source: cleanSource,
        theme: cleanTheme,
        isActive: cleanIsActive,
        isPinned: cleanIsPinned,
        scheduledDate: cleanScheduledDate,
        updatedBy: cleanUpdatedBy,
        updatedAtDisplay: cleanUpdatedAtDisplay,
        updatedAt: serverTimestamp()
      });
    } else {
      batch.set(doc(db, 'dailyQuotes', quoteId), {
        id: quoteId,
        text: cleanText,
        originalText: cleanOriginal,
        author: cleanAuthor,
        source: cleanSource,
        theme: cleanTheme,
        isActive: cleanIsActive,
        isPinned: cleanIsPinned,
        scheduledDate: cleanScheduledDate,
        updatedBy: cleanUpdatedBy,
        updatedAtDisplay: cleanUpdatedAtDisplay,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    await batch.commit();
    return quoteId;
  } catch (error) {
    handleFirestoreError(error, isEditing ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function pinHeritageQuoteInFirestore(params: {
  quoteId: string;
  pin: boolean;
  existingQuotes: HeritageQuote[];
  updatedBy: string;
  updatedAtDisplay: string;
}): Promise<void> {
  const { quoteId, pin, existingQuotes, updatedBy, updatedAtDisplay } = params;
  const safeId = sanitizeFirestoreId(quoteId, 'quote');
  const path = `dailyQuotes/${safeId}`;
  const cleanUpdatedBy = clampMinMax(updatedBy, 1, 120, 'هيئة التحرير');
  const cleanDate = clampStr(updatedAtDisplay, 32);

  try {
    const batch = writeBatch(db);
    if (pin) {
      for (const other of existingQuotes) {
        if (other.id !== safeId && other.isPinned) {
          batch.update(doc(db, 'dailyQuotes', sanitizeFirestoreId(other.id, 'quote')), {
            isPinned: false,
            updatedBy: cleanUpdatedBy,
            updatedAtDisplay: cleanDate,
            updatedAt: serverTimestamp()
          });
        }
      }
    }

    batch.update(doc(db, 'dailyQuotes', safeId), {
      isPinned: Boolean(pin),
      ...(pin ? { isActive: true } : {}),
      updatedBy: cleanUpdatedBy,
      updatedAtDisplay: cleanDate,
      updatedAt: serverTimestamp()
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleHeritageQuoteActiveInFirestore(params: {
  quoteId: string;
  isActive: boolean;
  updatedBy: string;
  updatedAtDisplay: string;
}): Promise<void> {
  const safeId = sanitizeFirestoreId(params.quoteId, 'quote');
  const path = `dailyQuotes/${safeId}`;
  try {
    await updateDoc(doc(db, 'dailyQuotes', safeId), {
      isActive: Boolean(params.isActive),
      ...(!params.isActive ? { isPinned: false } : {}),
      updatedBy: clampMinMax(params.updatedBy, 1, 120, 'هيئة التحرير'),
      updatedAtDisplay: clampStr(params.updatedAtDisplay, 32),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHeritageQuoteInFirestore(quoteId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(quoteId, 'quote');
  const path = `dailyQuotes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'dailyQuotes', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------------- ربط البوابات والتصنيفات الرئيسية والفرعية (/portalTaxonomy) ---------------- */

export function getPortalTaxonomyDocId(portal: WikiPortal): string {
  const found = WIKI_PORTALS.find((p) => p.id === portal);
  return sanitizeFirestoreId(found ? found.slug : 'portal', 'portal');
}

function normalizeTaxonomyList(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const item of list) {
    const str = clampStr(item, 100);
    if (str && !seen.has(str)) {
      seen.add(str);
      clean.push(str);
      if (clean.length >= 40) break;
    }
  }
  return clean;
}

export function subscribePortalTaxonomy(
  onData: (records: Record<WikiPortal, PortalTaxonomyRecord>) => void
): () => void {
  return onSnapshot(
    collection(db, 'portalTaxonomy'),
    (snap) => {
      const result = {} as Record<WikiPortal, PortalTaxonomyRecord>;
      for (const docSnap of snap.docs) {
        const d = docSnap.data();
        const portal =
          typeof d.portal === 'string' ? migratePortalName(d.portal) : null;
        if (!portal) continue;
        const existing = result[portal];
        const nextMain = normalizeTaxonomyList(d.mainCategories);
        const nextSub = normalizeTaxonomyList(d.subcategories);
        result[portal] = {
          id: typeof d.id === 'string' && d.id ? d.id : docSnap.id,
          portal,
          mainCategories: existing
            ? Array.from(new Set([...existing.mainCategories, ...nextMain])).slice(0, 40)
            : nextMain,
          subcategories: existing
            ? Array.from(new Set([...existing.subcategories, ...nextSub])).slice(0, 40)
            : nextSub,
          updatedBy: typeof d.updatedBy === 'string' ? d.updatedBy : 'هيئة التحرير',
          updatedAtDisplay: typeof d.updatedAtDisplay === 'string' ? d.updatedAtDisplay : ''
        };
      }
      onData(result);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'portalTaxonomy');
    }
  );
}

export async function upsertPortalTaxonomyInFirestore(params: {
  portal: WikiPortal;
  mainCategories: string[];
  subcategories: string[];
  updatedBy: string;
  updatedAtDisplay: string;
}): Promise<void> {
  const docId = getPortalTaxonomyDocId(params.portal);
  const path = `portalTaxonomy/${docId}`;
  const docRef = doc(db, 'portalTaxonomy', docId);
  const cleanMain = normalizeTaxonomyList(params.mainCategories);
  const cleanSub = normalizeTaxonomyList(params.subcategories);
  const cleanUpdatedBy = clampMinMax(params.updatedBy, 1, 120, 'هيئة التحرير');
  const cleanDate = clampStr(params.updatedAtDisplay, 32);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        portal: params.portal,
        mainCategories: cleanMain,
        subcategories: cleanSub,
        updatedBy: cleanUpdatedBy,
        updatedAtDisplay: cleanDate,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(docRef, {
        id: docId,
        portal: params.portal,
        mainCategories: cleanMain,
        subcategories: cleanSub,
        updatedBy: cleanUpdatedBy,
        updatedAtDisplay: cleanDate,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function batchReassignCategoryArticlesPortalInFirestore(params: {
  articles: Article[];
  categoryName: string;
  categoryKind: TaxonomyCategoryKind;
  targetPortal: WikiPortal;
  updatedAt: string;
}): Promise<number> {
  const { articles, categoryName, categoryKind, targetPortal, updatedAt } = params;
  const matching = articles.filter((art) => {
    if (art.portal === targetPortal) return false;
    if (categoryKind === 'main') {
      return art.categories.includes(categoryName);
    }
    return getEffectiveSubcategories(art).includes(categoryName);
  });

  if (matching.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    const cleanDate = clampStr(updatedAt, 32);
    for (const art of matching) {
      const safeId = sanitizeFirestoreId(art.id, 'entry');
      batch.update(doc(db, 'articles', safeId), {
        portal: targetPortal,
        updatedAt: cleanDate,
        updatedAtServer: serverTimestamp()
      });
    }
    await batch.commit();
    return matching.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, 'articles');
  }
}

/* ---------------- بوابة الفيديو والصور (/mediaGallery) ---------------- */

function sanitizeMediaSubcategory(raw: unknown): MediaSubcategory {
  return MEDIA_SUBCATEGORIES.includes(raw as MediaSubcategory)
    ? (raw as MediaSubcategory)
    : 'صور تاريخية ووثائقية';
}

export function subscribeMediaGallery(
  onData: (items: MediaGalleryItem[], isEmpty: boolean) => void
): () => void {
  const path = 'mediaGallery';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      if (snapshot.empty) {
        onData([], true);
        return;
      }
      const list: MediaGalleryItem[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        return {
          id: String(d.id ?? docSnap.id),
          title: String(d.title ?? ''),
          description: String(d.description ?? ''),
          mediaType: d.mediaType === 'video' ? 'video' : 'image',
          url: String(d.url ?? ''),
          ...(typeof d.thumbnailUrl === 'string' && d.thumbnailUrl
            ? { thumbnailUrl: d.thumbnailUrl }
            : {}),
          subcategory: sanitizeMediaSubcategory(d.subcategory),
          ...(typeof d.articleId === 'string' && d.articleId
            ? { articleId: d.articleId }
            : {}),
          sourceLabel: String(d.sourceLabel ?? ''),
          displayDate: String(d.displayDate ?? ''),
          createdBy: normalizeSupervisorName(String(d.createdBy ?? 'هيئة التحرير'))
        };
      });
      list.sort((a, b) => b.displayDate.localeCompare(a.displayDate) || a.id.localeCompare(b.id));
      onData(list, false);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

let activeMediaSeedPromise: Promise<boolean> | null = null;

export async function seedDefaultMediaGalleryIfEmpty(createdBy: string): Promise<boolean> {
  if (activeMediaSeedPromise) {
    return activeMediaSeedPromise;
  }

  activeMediaSeedPromise = (async () => {
    try {
      const existingSnap = await getDocs(collection(db, 'mediaGallery'));
      if (!existingSnap.empty) return false;

      const batch = writeBatch(db);
      for (const item of DEFAULT_MEDIA_GALLERY_ITEMS) {
        const id = sanitizeFirestoreId(item.id, 'media');
        batch.set(doc(db, 'mediaGallery', id), {
          id,
          title: clampMinMax(item.title, 2, 200, 'مادة أرشيفية'),
          description: clampStr(item.description, 1000),
          mediaType: item.mediaType === 'video' ? 'video' : 'image',
          url: clampMinMax(item.url, 1, MAX_IMAGE_URL_LENGTH, '/assets/media/shorja-archive-plate.svg'),
          thumbnailUrl: clampStr(item.thumbnailUrl ?? item.url, MAX_IMAGE_URL_LENGTH),
          subcategory: sanitizeMediaSubcategory(item.subcategory),
          articleId: item.articleId ? sanitizeFirestoreId(item.articleId, 'entry') : '',
          sourceLabel: clampStr(item.sourceLabel, 200),
          displayDate: clampStr(item.displayDate, 64),
          createdBy: clampMinMax(createdBy || item.createdBy, 1, 120, 'هيئة التحرير'),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      await batch.commit();
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'mediaGallery');
    } finally {
      activeMediaSeedPromise = null;
    }
  })();

  return activeMediaSeedPromise;
}

export async function upsertMediaGalleryItemInFirestore(params: {
  item: Omit<MediaGalleryItem, 'id'> & { id?: string };
  existingItems: MediaGalleryItem[];
}): Promise<string> {
  const { item, existingItems } = params;
  const isEditing = Boolean(item.id && existingItems.some((m) => m.id === item.id));
  const mediaId = sanitizeFirestoreId(item.id || `media-${Date.now()}`, 'media');
  const path = `mediaGallery/${mediaId}`;

  const urlCheck = validateMediaUrl(item.url, item.mediaType);
  if (!urlCheck.valid || !urlCheck.sanitized) {
    throw new Error(urlCheck.error ?? 'رابط الوسائط غير صالح');
  }

  const safeThumb = sanitizeImageUrl(item.thumbnailUrl);
  const cleanTitle = clampMinMax(item.title, 2, 200, 'مادة أرشيفية');
  const cleanDesc = clampStr(item.description, 1000);
  const cleanType = item.mediaType === 'video' ? 'video' : 'image';
  const cleanSub = sanitizeMediaSubcategory(item.subcategory);
  const cleanArticleId = item.articleId ? sanitizeFirestoreId(item.articleId, 'entry') : '';
  const cleanSource = clampStr(item.sourceLabel, 200);
  const cleanDate = clampStr(item.displayDate, 64);
  const cleanCreatedBy = clampMinMax(item.createdBy, 1, 120, 'هيئة التحرير');

  try {
    if (isEditing) {
      await updateDoc(doc(db, 'mediaGallery', mediaId), {
        title: cleanTitle,
        description: cleanDesc,
        mediaType: cleanType,
        url: clampMinMax(urlCheck.sanitized, 1, MAX_IMAGE_URL_LENGTH, urlCheck.sanitized),
        thumbnailUrl: clampStr(safeThumb, MAX_IMAGE_URL_LENGTH),
        subcategory: cleanSub,
        articleId: cleanArticleId,
        sourceLabel: cleanSource,
        displayDate: cleanDate,
        updatedAt: serverTimestamp()
      });
    } else {
      await setDoc(doc(db, 'mediaGallery', mediaId), {
        id: mediaId,
        title: cleanTitle,
        description: cleanDesc,
        mediaType: cleanType,
        url: clampMinMax(urlCheck.sanitized, 1, MAX_IMAGE_URL_LENGTH, urlCheck.sanitized),
        thumbnailUrl: clampStr(safeThumb, MAX_IMAGE_URL_LENGTH),
        subcategory: cleanSub,
        articleId: cleanArticleId,
        sourceLabel: cleanSource,
        displayDate: cleanDate,
        createdBy: cleanCreatedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    return mediaId;
  } catch (error) {
    handleFirestoreError(error, isEditing ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteMediaGalleryItemInFirestore(mediaId: string): Promise<void> {
  const safeId = sanitizeFirestoreId(mediaId, 'media');
  const path = `mediaGallery/${safeId}`;
  try {
    await deleteDoc(doc(db, 'mediaGallery', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* ---------------- قاعدة بيانات المستخدمين المسجلين (/users) ---------------- */

function inferUserAuthProvider(user: User): UserAuthProvider {
  const hasGoogle = user.providerData?.some((p) => p?.providerId === 'google.com');
  return hasGoogle ? 'google' : 'password';
}

function formatIsoDisplayMinute(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export async function upsertUserProfileInFirestore(
  user: User,
  options?: {
    displayName?: string;
    timestamp?: string;
    isAdmin?: boolean;
  }
): Promise<void> {
  const uid = user.uid;
  const email = typeof user.email === 'string' ? user.email.trim() : '';
  if (!uid || uid.length < 6 || !ID_REGEX.test(uid) || email.length < 5 || email.length > 200) {
    return;
  }

  const ref = doc(db, 'users', uid);
  const path = `users/${uid}`;
  const emailPrefix = email.split('@')[0]?.trim() || 'مساهم فيلي';
  const rawName = options?.displayName?.trim() || user.displayName?.trim() || emailPrefix;
  const displayName = clampMinMax(rawName, 2, 120, 'مساهم فيلي');
  const authProvider = inferUserAuthProvider(user);
  const nowDisplay = clampStr(options?.timestamp || formatIsoDisplayMinute(), 32);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid,
        displayName,
        email,
        role: options?.isAdmin ? 'admin' : 'contributor',
        status: 'active',
        authProvider,
        emailVerified: Boolean(user.emailVerified),
        joinedAt: nowDisplay,
        lastLoginAt: nowDisplay,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      return;
    }

    const existing = snap.data() as Record<string, unknown>;
    const existingName =
      typeof existing.displayName === 'string' && existing.displayName.trim().length >= 2
        ? existing.displayName.trim()
        : displayName;
    const nextDisplayName = clampMinMax(
      options?.displayName?.trim() || user.displayName?.trim() || existingName,
      2,
      120,
      'مساهم فيلي'
    );

    await updateDoc(ref, {
      displayName: nextDisplayName,
      email,
      emailVerified: Boolean(user.emailVerified),
      authProvider,
      lastLoginAt: nowDisplay,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeRegisteredUsers(
  isAdmin: boolean,
  onData: (users: RegisteredUserRecord[]) => void
): () => void {
  if (!isAdmin) {
    onData([]);
    return () => {};
  }
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    (snapshot) => {
      const list: RegisteredUserRecord[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data() as Record<string, unknown>;
        const role: UserAccountRole =
          d.role === 'admin' || d.role === 'editor' ? d.role : 'contributor';
        const status: UserAccountStatus = d.status === 'suspended' ? 'suspended' : 'active';
        const authProvider: UserAuthProvider = d.authProvider === 'google' ? 'google' : 'password';
        return {
          uid: String(d.uid ?? docSnap.id),
          displayName: String(d.displayName ?? ''),
          email: String(d.email ?? ''),
          role,
          status,
          authProvider,
          emailVerified: Boolean(d.emailVerified),
          joinedAt: String(d.joinedAt ?? ''),
          lastLoginAt: String(d.lastLoginAt ?? '')
        };
      });
      list.sort((a, b) =>
        (b.lastLoginAt || b.joinedAt).localeCompare(a.lastLoginAt || a.joinedAt)
      );
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function updateRegisteredUserStatusInFirestore(
  uid: string,
  status: UserAccountStatus
): Promise<void> {
  const safeUid = sanitizeFirestoreId(uid, 'usr');
  const path = `users/${safeUid}`;
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      status: status === 'suspended' ? 'suspended' : 'active',
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateRegisteredUserRoleInFirestore(
  uid: string,
  role: UserAccountRole
): Promise<void> {
  const safeUid = sanitizeFirestoreId(uid, 'usr');
  const safeRole: UserAccountRole =
    role === 'admin' || role === 'editor' ? role : 'contributor';
  const path = `users/${safeUid}`;
  try {
    await updateDoc(doc(db, 'users', safeUid), {
      role: safeRole,
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
