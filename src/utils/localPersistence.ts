import {
  CertificateRecord,
  Course,
  CourseQuota,
  Enrollment,
  EventItem,
  EventRegistration,
  ExamSchedule,
  ForumReply,
  ForumThread,
  Material,
  NewsArticle,
  NotificationItem,
  Quiz,
  QuizAttempt,
} from '../types/lms';

const LOCAL_STORAGE_KEY = 'lik_academy_persisted_v1';
const IDB_NAME = 'lik_academy_storage_db';
const IDB_STORE = 'snapshots';
const IDB_KEY = 'main';
const MAX_LOCAL_DATA_URL_LEN = 160_000;

export interface PersistedLmsSnapshot {
  version: 1;
  updatedAtIso: string;
  customCourses: Course[];
  courseQuotas: Record<string, CourseQuota>;
  materialsByCourse: Record<string, Material[]>;
  customQuizzes: Quiz[];
  customExams: ExamSchedule[];
  customEvents: EventItem[];
  newsArticles: NewsArticle[];
  enrollmentsByUser: Record<string, Enrollment[]>;
  attemptsByUser: Record<string, QuizAttempt[]>;
  eventRegsByUser: Record<string, EventRegistration[]>;
  certificatesByUser: Record<string, CertificateRecord[]>;
  notificationsByUser: Record<string, NotificationItem[]>;
  forumThreads: ForumThread[];
  repliesByThread: Record<string, ForumReply[]>;
}

export function createEmptySnapshot(): PersistedLmsSnapshot {
  return {
    version: 1,
    updatedAtIso: new Date().toISOString(),
    customCourses: [],
    courseQuotas: {},
    materialsByCourse: {},
    customQuizzes: [],
    customExams: [],
    customEvents: [],
    newsArticles: [],
    enrollmentsByUser: {},
    attemptsByUser: {},
    eventRegsByUser: {},
    certificatesByUser: {},
    notificationsByUser: {},
    forumThreads: [],
    repliesByThread: {},
  };
}

export function loadPersistedLmsSnapshot(): PersistedLmsSnapshot {
  if (typeof window === 'undefined') return createEmptySnapshot();
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return createEmptySnapshot();
    const parsed = JSON.parse(raw) as Partial<PersistedLmsSnapshot>;
    return {
      ...createEmptySnapshot(),
      ...parsed,
      version: 1,
    };
  } catch {
    return createEmptySnapshot();
  }
}

function trimOversizedAttachmentsForLocalStorage(
  snapshot: PersistedLmsSnapshot
): PersistedLmsSnapshot {
  const nextMaterials: Record<string, Material[]> = {};
  for (const [courseId, mats] of Object.entries(snapshot.materialsByCourse)) {
    nextMaterials[courseId] = mats.map((m) =>
      m.attachmentUrl &&
      m.attachmentUrl.startsWith('data:') &&
      m.attachmentUrl.length > MAX_LOCAL_DATA_URL_LEN
        ? { ...m, attachmentUrl: undefined }
        : m
    );
  }
  return {
    ...snapshot,
    materialsByCourse: nextMaterials,
    newsArticles: snapshot.newsArticles.map((n) =>
      n.imageUrl &&
      n.imageUrl.startsWith('data:') &&
      n.imageUrl.length > MAX_LOCAL_DATA_URL_LEN
        ? { ...n, imageUrl: undefined }
        : n
    ),
  };
}

function openPersistenceDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function loadIndexedDbSnapshot(): Promise<PersistedLmsSnapshot | null> {
  const db = await openPersistenceDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const getReq = store.get(IDB_KEY);
      getReq.onsuccess = () => {
        const val = getReq.result as Partial<PersistedLmsSnapshot> | undefined;
        resolve(val ? { ...createEmptySnapshot(), ...val, version: 1 } : null);
      };
      getReq.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export function savePersistedLmsSnapshot(snapshot: PersistedLmsSnapshot): void {
  if (typeof window === 'undefined') return;
  const payload: PersistedLmsSnapshot = {
    ...snapshot,
    version: 1,
    updatedAtIso: new Date().toISOString(),
  };

  // 1. Fast synchronous write to localStorage
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    try {
      // Fallback: strip only oversized DataURL attachments so all structured data still saves
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify(trimOversizedAttachmentsForLocalStorage(payload))
      );
    } catch {
      // Ignore storage quota errors
    }
  }

  // 2. Full mirror to IndexedDB (supports large PPTX/PDF DataURLs)
  void openPersistenceDb().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
    } catch {
      // Ignore IndexedDB write errors
    }
  });
}
