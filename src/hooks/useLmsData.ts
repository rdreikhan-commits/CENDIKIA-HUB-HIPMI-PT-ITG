import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  STARTER_ASSIGNMENTS,
  STARTER_COURSES,
  STARTER_INSTRUCTOR_IDS,
  STARTER_MATERIALS,
  STARTER_MODULE_QUIZZES,
  STARTER_QUIZZES,
  getInitialEvents,
  getInitialExamSchedules,
  getInitialNewsArticles,
} from '../data/starterData';
import {
  ADMIN_EMAIL,
  OperationType,
  auth,
  db,
  handleFirestoreError,
  provisionerAuth,
} from '../lib/firebase';
import {
  AccountInvite,
  AccountStatus,
  AiGeneratedQuestion,
  ApiKeyRecord,
  Assignment,
  AssignmentSubmission,
  AttendanceSource,
  CertificateRecord,
  CertificateVerificationRecord,
  Course,
  CourseQuota,
  Enrollment,
  EnrollmentStatus,
  EventAttendanceStatus,
  EventCategory,
  EventItem,
  EventRegistration,
  ExamSchedule,
  ForumReply,
  ForumThread,
  Material,
  MaterialFileType,
  MeetingPlatform,
  ModuleQuizResult,
  NewsArticle,
  NewsCategory,
  NormalizedRole,
  NotificationItem,
  PaymentMethod,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  SubscriptionInvoice,
  SubscriptionPlan,
  SyncLog,
  UserPrivateInfo,
  UserProfile,
  UserSubscription,
  VALIDATION_LIMITS,
  normalizeRole,
} from '../types/lms';
import { KNOWN_TEST_ACCOUNTS } from '../data/mockAccounts';
import { buildCertificateIdentifiers } from '../utils/certificateUtils';
import {
  PersistedLmsSnapshot,
  loadIndexedDbSnapshot,
  loadPersistedLmsSnapshot,
  savePersistedLmsSnapshot,
} from '../utils/localPersistence';
import { sendBrowserPushNotification } from '../utils/pushNotifications';

function buildDefaultForumThreads(nowIso: string): ForumThread[] {
  return [
    {
      id: 'thread-demo-1',
      authorId: 'mock_mahasiswa_fauzan',
      authorName: 'Fauzan Adhitia',
      authorRole: 'mahasiswa',
      courseId: 'course-bisnis-hipmi',
      courseTitle: 'Bisnis dari Nol sampai Expert BY HIPMI',
      title: 'Tips Menyusun Pitch Deck untuk Presentasi Tenant LIK ITG',
      body: 'Apakah teman-teman atau mentor HIPMI punya saran metrik utama yang wajib ada di slide traction untuk UMKM rintisan?',
      status: 'resolved',
      upvotes: 4,
      upvoterIds: ['starter-instructor-hipmi'],
      replyCount: 1,
      bestReplyId: 'reply-demo-1',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
    {
      id: 'thread-demo-2',
      authorId: 'starter-instructor-1',
      authorName: 'Dr. Raka Pratama, S.T., M.Kom',
      authorRole: 'dosen',
      courseId: 'course-web-modern',
      courseTitle: 'Arsitektur Web Modern & Sistem Terdistribusi',
      title: 'Diskusi Modul 2: Strategi Caching & Optimasi Latensi',
      body: 'Silakan bagikan kendala atau hasil eksperimen cache-aside yang sudah dicoba pada tugas praktik Modul 2.',
      status: 'open',
      upvotes: 2,
      upvoterIds: [],
      replyCount: 0,
      bestReplyId: '',
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
    },
  ];
}

function buildDefaultForumReplies(nowIso: string): Record<string, ForumReply[]> {
  return {
    'thread-demo-1': [
      {
        id: 'reply-demo-1',
        threadId: 'thread-demo-1',
        authorId: 'starter-instructor-hipmi',
        authorName: 'Hendra Wijaya, MBA',
        authorRole: 'instruktur',
        body: 'Fokuskan pada 3 hal: validasi masalah nyata pelanggan, unit economics sederhana (CAC vs margin), dan bukti repeat order awal.',
        isBestAnswer: true,
        createdAtIso: nowIso,
      },
    ],
  };
}

function buildDefaultFauzanEventReg(): EventRegistration {
  return {
    id: 'reg-mock-past-1',
    userId: 'mock_mahasiswa_fauzan',
    userName: 'Fauzan Adhitia',
    eventId: 'evt-past-orientation',
    courseId: 'course-bisnis-hipmi',
    hostId: 'starter-instructor-hipmi',
    eventTitle: 'Webinar Orientasi Akademik & Inkubasi Bisnis Mahasiswa HIPMI-PT ITG',
    status: 'attending',
    attendanceSource: 'auto_meet_join',
    joinedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    syncedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    feedbackRating: 5,
    feedbackComment:
      'Sangat menginspirasi! Penjelasan alur inkubasi bisnis kampus sangat jelas dan aplikatif.',
    registeredAtIso: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
  };
}

export function emailToInviteKey(email: string): string {
  return email.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function useLmsData() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [mockUser, setMockUser] = useState<User | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('cendekia_mock_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [mockProfile, setMockProfile] = useState<UserProfile | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = localStorage.getItem('cendekia_mock_profile');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);

  const snapshotRef = useRef<PersistedLmsSnapshot>(loadPersistedLmsSnapshot());
  const hydratedMockUidRef = useRef<string | null>(null);

  const [customCourses, setCustomCourses] = useState<Course[]>(
    () => snapshotRef.current.customCourses
  );
  const [ownCourses, setOwnCourses] = useState<Course[]>(() =>
    mockUser
      ? snapshotRef.current.customCourses.filter((c) => c.instructorId === mockUser.uid)
      : []
  );
  const [courseQuotas, setCourseQuotas] = useState<Record<string, CourseQuota>>(
    () => snapshotRef.current.courseQuotas
  );
  const [materialsByCourse, setMaterialsByCourse] = useState<Record<string, Material[]>>(() => ({
    ...STARTER_MATERIALS,
    ...snapshotRef.current.materialsByCourse,
  }));
  const [customQuizzes, setCustomQuizzes] = useState<Quiz[]>(
    () => snapshotRef.current.customQuizzes
  );

  const [studentEnrollments, setStudentEnrollments] = useState<Enrollment[]>(() =>
    mockUser ? snapshotRef.current.enrollmentsByUser[mockUser.uid] || [] : []
  );
  const [ownInstructorEnrollments, setOwnInstructorEnrollments] = useState<Enrollment[]>([]);
  const [starterEnrollments, setStarterEnrollments] = useState<Enrollment[]>([]);
  const [allAdminEnrollments, setAllAdminEnrollments] = useState<Enrollment[]>([]);

  const [studentAttempts, setStudentAttempts] = useState<QuizAttempt[]>(() =>
    mockUser ? snapshotRef.current.attemptsByUser[mockUser.uid] || [] : []
  );
  const [instructorAttempts, setInstructorAttempts] = useState<QuizAttempt[]>([]);
  const [starterAttempts, setStarterAttempts] = useState<QuizAttempt[]>([]);

  const [customExams, setCustomExams] = useState<ExamSchedule[]>(
    () => snapshotRef.current.customExams
  );
  const [customEvents, setCustomEvents] = useState<EventItem[]>(
    () => snapshotRef.current.customEvents
  );
  const [customNewsArticles, setCustomNewsArticles] = useState<NewsArticle[]>(() =>
    snapshotRef.current.newsArticles && snapshotRef.current.newsArticles.length > 0
      ? snapshotRef.current.newsArticles
      : getInitialNewsArticles()
  );
  const [userEventRegs, setUserEventRegs] = useState<EventRegistration[]>(() => {
    if (mockUser && snapshotRef.current.eventRegsByUser[mockUser.uid]) {
      return snapshotRef.current.eventRegsByUser[mockUser.uid];
    }
    if (!mockUser || mockUser.uid === 'mock_mahasiswa_fauzan') {
      return [buildDefaultFauzanEventReg()];
    }
    return [];
  });
  const [hostEventRegs, setHostEventRegs] = useState<EventRegistration[]>([]);
  const [adminEventRegs, setAdminEventRegs] = useState<EventRegistration[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    mockUser ? snapshotRef.current.notificationsByUser[mockUser.uid] || [] : []
  );
  const [forumThreads, setForumThreads] = useState<ForumThread[]>(() =>
    snapshotRef.current.forumThreads.length > 0
      ? snapshotRef.current.forumThreads
      : buildDefaultForumThreads(new Date().toISOString())
  );
  const [repliesByThread, setRepliesByThread] = useState<Record<string, ForumReply[]>>(() =>
    Object.keys(snapshotRef.current.repliesByThread).length > 0
      ? snapshotRef.current.repliesByThread
      : buildDefaultForumReplies(new Date().toISOString())
  );

  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [invoices, setInvoices] = useState<SubscriptionInvoice[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [accountInvites, setAccountInvites] = useState<AccountInvite[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>(() =>
    mockUser ? snapshotRef.current.certificatesByUser[mockUser.uid] || [] : []
  );
  const backfilledCertIdsRef = useRef<Set<string>>(new Set());
  const backfilledVerifyCodesRef = useRef<Set<string>>(new Set());

  // Assignments & Task Submissions state
  const [assignmentsByCourse, setAssignmentsByCourse] = useState<Record<string, Assignment[]>>(() => {
    try {
      const raw = localStorage.getItem('cendekia_assignments_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        return { ...STARTER_ASSIGNMENTS, ...parsed };
      }
    } catch {
      // Ignore parse errors
    }
    return { ...STARTER_ASSIGNMENTS };
  });

  const [assignmentSubmissions, setAssignmentSubmissions] = useState<AssignmentSubmission[]>(() => {
    try {
      const raw = localStorage.getItem('cendekia_submissions_v1');
      if (raw) {
        return JSON.parse(raw);
      }
    } catch {
      // Ignore parse errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('cendekia_assignments_v1', JSON.stringify(assignmentsByCourse));
    } catch {
      // Storage quota or private mode
    }
  }, [assignmentsByCourse]);

  useEffect(() => {
    try {
      localStorage.setItem('cendekia_submissions_v1', JSON.stringify(assignmentSubmissions));
    } catch {
      // Storage quota or private mode
    }
  }, [assignmentSubmissions]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 4500);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Ensure user profile, Admin Master bootstrap, legacy migration, and invite claiming
  useEffect(() => {
    if (!authReady || !user) {
      setProfile(null);
      setPrivateInfo(null);
      return;
    }

    const uid = user.uid;
    const userRef = doc(db, 'users', uid);
    const privRef = doc(db, 'users', uid, 'private', 'info');

    const ensureProfile = async () => {
      try {
        let pendingSignup: { role?: string; department?: string; displayName?: string } | null =
          null;
        try {
          const raw = sessionStorage.getItem('cendekia_pending_signup');
          if (raw) {
            pendingSignup = JSON.parse(raw);
            sessionStorage.removeItem('cendekia_pending_signup');
          }
        } catch {
          // Ignore storage parsing errors
        }

        const isMasterEmail =
          user.email?.toLowerCase() === ADMIN_EMAIL && Boolean(user.emailVerified);
        const inviteKey = user.email ? emailToInviteKey(user.email) : '';
        const inviteRef = inviteKey ? doc(db, 'accountInvites', inviteKey) : null;

        let inviteData: Omit<AccountInvite, 'id' | 'createdAtIso' | 'updatedAtIso'> | null = null;
        if (inviteRef && user.emailVerified) {
          try {
            const inviteSnap = await getDoc(inviteRef);
            if (inviteSnap.exists()) {
              inviteData = inviteSnap.data() as Omit<
                AccountInvite,
                'id' | 'createdAtIso' | 'updatedAtIso'
              >;
            }
          } catch {
            // Invite lookup unavailable or unverified
          }
        }

        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const chosenRole =
            pendingSignup?.role === 'mahasiswa' ? 'mahasiswa' : 'pelajar';
          const initialRole = isMasterEmail ? 'admin_master' : chosenRole;
          const displayName = (
            pendingSignup?.displayName ||
            inviteData?.displayName ||
            user.displayName ||
            user.email?.split('@')[0] ||
            'Pembelajar'
          ).slice(0, 100);
          const department = (
            pendingSignup?.department ||
            (isMasterEmail ? 'Administrasi Pusat' : '')
          ).slice(0, 100);

          await setDoc(userRef, {
            uid,
            displayName,
            photoURL: (user.photoURL || '').slice(0, 500),
            role: initialRole,
            subscriptionTier: 'none',
            accountStatus: 'active',
            department,
            createdBy: isMasterEmail ? 'system' : 'self',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          if (
            !isMasterEmail &&
            inviteRef &&
            inviteData &&
            inviteData.accountStatus !== 'suspended' &&
            inviteData.role !== initialRole
          ) {
            await updateDoc(userRef, {
              role: inviteData.role,
              department: inviteData.department || department,
              updatedAt: serverTimestamp(),
            });
            await updateDoc(inviteRef, {
              claimedByUid: uid,
              accountStatus: 'claimed',
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          const existingData = snap.data() as UserProfile;
          const isLegacyDoc = existingData.accountStatus === undefined;
          const normalizedExisting = normalizeRole(existingData.role);

          if (isMasterEmail && (existingData.role !== 'admin_master' || isLegacyDoc)) {
            await updateDoc(userRef, {
              role: 'admin_master',
              accountStatus: 'active',
              department: existingData.department || 'Administrasi Pusat',
              createdBy: existingData.createdBy || 'system',
              updatedAt: serverTimestamp(),
            });
          } else if (isLegacyDoc) {
            await updateDoc(userRef, {
              role: normalizedExisting,
              accountStatus: 'active',
              department: existingData.department || '',
              createdBy: existingData.createdBy || 'self',
              updatedAt: serverTimestamp(),
            });
          } else if (
            inviteRef &&
            inviteData &&
            inviteData.accountStatus === 'pending' &&
            inviteData.role !== normalizedExisting
          ) {
            await updateDoc(userRef, {
              role: inviteData.role,
              department: inviteData.department || existingData.department || '',
              updatedAt: serverTimestamp(),
            });
            await updateDoc(inviteRef, {
              claimedByUid: uid,
              accountStatus: 'claimed',
              updatedAt: serverTimestamp(),
            });
          }
        }

        const privSnap = await getDoc(privRef);
        if (!privSnap.exists()) {
          await setDoc(privRef, {
            email: (user.email || '').slice(0, 254),
            pushEnabled: false,
            reminderLeadMinutes: 30,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
      }
    };

    void ensureProfile();

    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setProfile(snap.data() as UserProfile);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    );

    const unsubPriv = onSnapshot(
      privRef,
      (snap) => {
        if (snap.exists()) {
          setPrivateInfo(snap.data() as UserPrivateInfo);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}/private/info`)
    );

    return () => {
      unsubProfile();
      unsubPriv();
    };
  }, [authReady, user]);

  // Restore any oversized attachments (e.g. uploaded PPTX/PDF DataURLs) from IndexedDB on mount
  useEffect(() => {
    let active = true;
    void loadIndexedDbSnapshot().then((idbSnap) => {
      if (!active || !idbSnap || user) return;
      const mergedMaterials: Record<string, Material[]> = {};
      for (const [cid, list] of Object.entries(idbSnap.materialsByCourse)) {
        if (list.some((m) => m.attachmentUrl)) {
          mergedMaterials[cid] = list;
        }
      }
      if (Object.keys(mergedMaterials).length > 0) {
        setMaterialsByCourse((prev) => ({
          ...prev,
          ...mergedMaterials,
        }));
      }
      if (idbSnap.newsArticles && idbSnap.newsArticles.length > 0) {
        snapshotRef.current = {
          ...snapshotRef.current,
          newsArticles: idbSnap.newsArticles,
        };
        setCustomNewsArticles(idbSnap.newsArticles);
      }
    });
    return () => {
      active = false;
    };
  }, [user]);

  // Core Firestore listeners (when Firebase-authenticated) or persisted local hydration (when in Demo mode)
  useEffect(() => {
    if (!authReady) {
      return;
    }

    if (!user) {
      if (mockUser) {
        const snap = snapshotRef.current;
        const nowIso = new Date().toISOString();
        const uid = mockUser.uid;
        const mockRole = normalizeRole(mockProfile?.role);

        setCustomCourses(snap.customCourses);
        setOwnCourses(snap.customCourses.filter((c) => c.instructorId === uid));
        setCourseQuotas(snap.courseQuotas);
        setMaterialsByCourse({ ...STARTER_MATERIALS, ...snap.materialsByCourse });
        setCustomQuizzes(snap.customQuizzes);
        setCustomExams(snap.customExams);
        setCustomEvents(snap.customEvents);
        setCustomNewsArticles(
          snap.newsArticles && snap.newsArticles.length > 0
            ? snap.newsArticles
            : getInitialNewsArticles()
        );

        setForumThreads(
          snap.forumThreads.length > 0 ? snap.forumThreads : buildDefaultForumThreads(nowIso)
        );
        setRepliesByThread(
          Object.keys(snap.repliesByThread).length > 0
            ? snap.repliesByThread
            : buildDefaultForumReplies(nowIso)
        );

        setStudentEnrollments(snap.enrollmentsByUser[uid] || []);
        setStudentAttempts(snap.attemptsByUser[uid] || []);
        setCertificates(snap.certificatesByUser[uid] || []);
        setNotifications(snap.notificationsByUser[uid] || []);

        const savedRegs = snap.eventRegsByUser[uid];
        if (savedRegs) {
          setUserEventRegs(savedRegs);
        } else if (uid === 'mock_mahasiswa_fauzan') {
          setUserEventRegs([buildDefaultFauzanEventReg()]);
        } else {
          setUserEventRegs([]);
        }

        if (mockRole === 'dosen' || mockRole === 'instruktur' || mockRole === 'admin_master') {
          const demoEnrollments: Enrollment[] = [
            {
              id: 'demo_enr_fauzan_bisnis',
              userId: 'mock_mahasiswa_fauzan',
              userName: 'Fauzan Adhitia',
              courseId: 'course-bisnis-hipmi',
              instructorId: 'starter-instructor-hipmi',
              completedMaterialIds: ['hipmi-1-1', 'hipmi-1-2', 'hipmi-1-3', 'hipmi-1-4'],
              downloadedMaterialIds: ['hipmi-1-1'],
              bestQuizScore: 88,
              progressPercent: 45,
              status: 'in_progress',
              enrolledAtIso: nowIso,
              updatedAtIso: nowIso,
            },
            {
              id: 'demo_enr_alya_bisnis',
              userId: 'demo_mhs_alya',
              userName: 'Alya Putri',
              courseId: 'course-bisnis-hipmi',
              instructorId: 'starter-instructor-hipmi',
              completedMaterialIds: ['hipmi-1-1', 'hipmi-1-2'],
              downloadedMaterialIds: [],
              bestQuizScore: 82,
              progressPercent: 25,
              status: 'in_progress',
              enrolledAtIso: nowIso,
              updatedAtIso: nowIso,
            },
            {
              id: 'demo_enr_bima_web',
              userId: 'demo_mhs_bima',
              userName: 'Bima Pratama',
              courseId: 'course-web-modern',
              instructorId: 'starter-instructor-1',
              completedMaterialIds: ['web-1-1'],
              downloadedMaterialIds: [],
              bestQuizScore: 76,
              progressPercent: 20,
              status: 'in_progress',
              enrolledAtIso: nowIso,
              updatedAtIso: nowIso,
            },
          ];
          const persistedEnrollmentsMap = new Map<string, Enrollment>();
          for (const dEnr of demoEnrollments) {
            persistedEnrollmentsMap.set(`${dEnr.userId}_${dEnr.courseId}`, dEnr);
          }
          for (const list of Object.values(snap.enrollmentsByUser)) {
            for (const enr of list) {
              persistedEnrollmentsMap.set(`${enr.userId}_${enr.courseId}`, enr);
            }
          }
          setStarterEnrollments(Array.from(persistedEnrollmentsMap.values()));

          const demoHostRegs: EventRegistration[] = [
            {
              id: 'mock_mahasiswa_fauzan_evt-past-orientation',
              userId: 'mock_mahasiswa_fauzan',
              userName: 'Fauzan Adhitia',
              eventId: 'evt-past-orientation',
              courseId: 'course-bisnis-hipmi',
              hostId: 'starter-instructor-hipmi',
              eventTitle: 'Webinar Orientasi Akademik & Inkubasi Bisnis Mahasiswa HIPMI-PT ITG',
              status: 'attending',
              attendanceSource: 'auto_meet_join',
              joinedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
              syncedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
              feedbackRating: 5,
              feedbackComment: 'Sangat menginspirasi!',
              registeredAtIso: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
              updatedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            },
            {
              id: 'demo_mhs_alya_evt-past-orientation',
              userId: 'demo_mhs_alya',
              userName: 'Alya Putri',
              eventId: 'evt-past-orientation',
              courseId: 'course-bisnis-hipmi',
              hostId: 'starter-instructor-hipmi',
              eventTitle: 'Webinar Orientasi Akademik & Inkubasi Bisnis Mahasiswa HIPMI-PT ITG',
              status: 'attending',
              attendanceSource: 'auto_meet_join',
              joinedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
              syncedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
              feedbackRating: 0,
              feedbackComment: '',
              registeredAtIso: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
              updatedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
            },
          ];
          const persistedHostRegMap = new Map<string, EventRegistration>();
          for (const hr of demoHostRegs) {
            persistedHostRegMap.set(`${hr.userId}_${hr.eventId}`, hr);
          }
          for (const list of Object.values(snap.eventRegsByUser)) {
            for (const reg of list) {
              persistedHostRegMap.set(`${reg.userId}_${reg.eventId}`, reg);
            }
          }
          setHostEventRegs(Array.from(persistedHostRegMap.values()));

          const persistedAttemptsMap = new Map<string, QuizAttempt>();
          persistedAttemptsMap.set('demo_att_fauzan_1', {
            id: 'demo_att_fauzan_1',
            userId: 'mock_mahasiswa_fauzan',
            userName: 'Fauzan Adhitia',
            courseId: 'course-bisnis-hipmi',
            quizId: 'quiz-bisnis-hipmi',
            instructorId: 'starter-instructor-hipmi',
            score: 88,
            passed: true,
            correctCount: 13,
            totalQuestions: 15,
            durationSeconds: 420,
            answers: [],
            wrongQuestionIndices: [],
            createdAtIso: nowIso,
          });
          for (const list of Object.values(snap.attemptsByUser)) {
            for (const att of list) {
              persistedAttemptsMap.set(att.id, att);
            }
          }
          setStarterAttempts(Array.from(persistedAttemptsMap.values()));
        } else {
          setStarterEnrollments([]);
          setHostEventRegs([]);
          setStarterAttempts([]);
        }

        hydratedMockUidRef.current = uid;
      } else {
        hydratedMockUidRef.current = null;
        setStudentEnrollments([]);
        setOwnInstructorEnrollments([]);
        setStarterEnrollments([]);
        setAllAdminEnrollments([]);
        setStudentAttempts([]);
        setInstructorAttempts([]);
        setStarterAttempts([]);
        setUserEventRegs([]);
        setHostEventRegs([]);
        setAdminEventRegs([]);
        setNotifications([]);
        setCertificates([]);
      }
      setSubscription(null);
      setInvoices([]);
      setApiKeys([]);
      setSyncLogs([]);
      backfilledCertIdsRef.current.clear();
      backfilledVerifyCodesRef.current.clear();
      return;
    }

    hydratedMockUidRef.current = null;

    const uid = user.uid;

    const unsubPublishedCourses = onSnapshot(
      query(collection(db, 'courses'), where('published', '==', true)),
      (snap) => {
        setCustomCourses(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'courses')
    );

    const unsubOwnCourses = onSnapshot(
      query(collection(db, 'courses'), where('instructorId', '==', uid)),
      (snap) => {
        setOwnCourses(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'courses')
    );

    const unsubCourseQuotas = onSnapshot(
      collection(db, 'courseQuotas'),
      (snap) => {
        const nextMap: Record<string, CourseQuota> = {};
        snap.docs.forEach((d) => {
          const raw = d.data();
          nextMap[d.id] = {
            courseId: raw.courseId || d.id,
            instructorId: raw.instructorId || '',
            maxQuota: typeof raw.maxQuota === 'number' ? raw.maxQuota : 50,
            enrolledCount: typeof raw.enrolledCount === 'number' ? raw.enrolledCount : 0,
            updatedAtIso: toIsoString(raw.updatedAt),
          };
        });
        setCourseQuotas(nextMap);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'courseQuotas')
    );

    const unsubQuizzes = onSnapshot(
      collection(db, 'quizzes'),
      (snap) => {
        setCustomQuizzes(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Quiz, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'quizzes')
    );

    const unsubStudentEnrollments = onSnapshot(
      query(collection(db, 'enrollments'), where('userId', '==', uid)),
      (snap) => {
        setStudentEnrollments(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: raw.userId,
              userName: raw.userName,
              courseId: raw.courseId,
              instructorId: raw.instructorId,
              completedMaterialIds: raw.completedMaterialIds || [],
              downloadedMaterialIds: raw.downloadedMaterialIds || [],
              bestQuizScore: raw.bestQuizScore || 0,
              progressPercent: raw.progressPercent || 0,
              status: (raw.status || 'in_progress') as EnrollmentStatus,
              reviewedBy: raw.reviewedBy || '',
              reviewNote: raw.reviewNote || '',
              enrolledAtIso: toIsoString(raw.enrolledAt),
              updatedAtIso: toIsoString(raw.updatedAt),
            } as Enrollment;
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'enrollments')
    );

    const unsubInstructorEnrollments = onSnapshot(
      query(collection(db, 'enrollments'), where('instructorId', '==', uid)),
      (snap) => {
        setOwnInstructorEnrollments(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: raw.userId,
              userName: raw.userName,
              courseId: raw.courseId,
              instructorId: raw.instructorId,
              completedMaterialIds: raw.completedMaterialIds || [],
              downloadedMaterialIds: raw.downloadedMaterialIds || [],
              bestQuizScore: raw.bestQuizScore || 0,
              progressPercent: raw.progressPercent || 0,
              status: (raw.status || 'in_progress') as EnrollmentStatus,
              reviewedBy: raw.reviewedBy || '',
              reviewNote: raw.reviewNote || '',
              enrolledAtIso: toIsoString(raw.enrolledAt),
              updatedAtIso: toIsoString(raw.updatedAt),
            } as Enrollment;
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'enrollments')
    );

    const unsubStudentAttempts = onSnapshot(
      query(collection(db, 'quizAttempts'), where('userId', '==', uid)),
      (snap) => {
        setStudentAttempts(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: raw.userId,
              userName: raw.userName,
              courseId: raw.courseId,
              quizId: raw.quizId,
              instructorId: raw.instructorId,
              score: raw.score,
              passed: raw.passed,
              correctCount: raw.correctCount,
              totalQuestions: raw.totalQuestions,
              durationSeconds: raw.durationSeconds,
              answers: raw.answers || [],
              wrongQuestionIndices: raw.wrongQuestionIndices || [],
              createdAtIso: toIsoString(raw.createdAt),
            } as QuizAttempt;
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'quizAttempts')
    );

    const unsubInstructorAttempts = onSnapshot(
      query(collection(db, 'quizAttempts'), where('instructorId', '==', uid)),
      (snap) => {
        setInstructorAttempts(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: raw.userId,
              userName: raw.userName,
              courseId: raw.courseId,
              quizId: raw.quizId,
              instructorId: raw.instructorId,
              score: raw.score,
              passed: raw.passed,
              correctCount: raw.correctCount,
              totalQuestions: raw.totalQuestions,
              durationSeconds: raw.durationSeconds,
              answers: raw.answers || [],
              wrongQuestionIndices: raw.wrongQuestionIndices || [],
              createdAtIso: toIsoString(raw.createdAt),
            } as QuizAttempt;
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'quizAttempts')
    );

    const unsubExams = onSnapshot(
      collection(db, 'examSchedules'),
      (snap) => {
        setCustomExams(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExamSchedule, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'examSchedules')
    );

    const unsubEvents = onSnapshot(
      collection(db, 'events'),
      (snap) => {
        setCustomEvents(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventItem, 'id'>) }))
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'events')
    );

    const unsubNewsArticles = onSnapshot(
      collection(db, 'newsArticles'),
      (snap) => {
        const remote = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<NewsArticle, 'id'>),
        }));
        const merged = new Map<string, NewsArticle>();
        for (const item of getInitialNewsArticles()) merged.set(item.id, item);
        for (const item of remote) merged.set(item.id, item);
        setCustomNewsArticles(Array.from(merged.values()));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'newsArticles')
    );

    const unsubUserEventRegs = onSnapshot(
      query(collection(db, 'eventRegistrations'), where('userId', '==', uid)),
      (snap) => {
        const items = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: raw.userId,
            userName: raw.userName,
            eventId: raw.eventId,
            hostId: raw.hostId,
            eventTitle: raw.eventTitle,
            status: (raw.status || 'registered') as EventAttendanceStatus,
            feedbackRating: raw.feedbackRating || 0,
            feedbackComment: raw.feedbackComment || '',
            registeredAtIso: toIsoString(raw.registeredAt),
            updatedAtIso: toIsoString(raw.updatedAt),
          } as EventRegistration;
        });
        const defaultReg: EventRegistration = {
          id: 'reg-mock-past-1',
          userId: 'mock_mahasiswa_fauzan',
          userName: 'Fauzan Adhitia',
          eventId: 'evt-past-orientation',
          hostId: 'starter-instructor-hipmi',
          eventTitle: 'Webinar Orientasi Akademik & Inkubasi Bisnis Mahasiswa HIPMI-PT ITG',
          status: 'attending',
          feedbackRating: 5,
          feedbackComment: 'Sangat menginspirasi! Penjelasan alur inkubasi bisnis kampus sangat jelas dan aplikatif.',
          registeredAtIso: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
          updatedAtIso: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        };
        const map = new Map<string, EventRegistration>();
        if (uid === 'mock_mahasiswa_fauzan') {
          map.set(defaultReg.eventId, defaultReg);
        }
        for (const it of items) {
          map.set(it.eventId, it);
        }
        setUserEventRegs(Array.from(map.values()));
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'eventRegistrations')
    );

    const unsubHostEventRegs = onSnapshot(
      query(collection(db, 'eventRegistrations'), where('hostId', '==', uid)),
      (snap) => {
        setHostEventRegs(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: raw.userId,
              userName: raw.userName,
              eventId: raw.eventId,
              courseId: raw.courseId || undefined,
              hostId: raw.hostId,
              eventTitle: raw.eventTitle,
              status: (raw.status || 'registered') as EventAttendanceStatus,
              attendanceSource: raw.attendanceSource as AttendanceSource | undefined,
              joinedAtIso: raw.joinedAtIso || undefined,
              syncedAtIso: raw.syncedAtIso || undefined,
              feedbackRating: raw.feedbackRating || 0,
              feedbackComment: raw.feedbackComment || '',
              registeredAtIso: toIsoString(raw.registeredAt),
              updatedAtIso: toIsoString(raw.updatedAt),
            } as EventRegistration;
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'eventRegistrations')
    );

    const unsubNotifications = onSnapshot(
      query(collection(db, 'notifications'), where('userId', '==', uid)),
      (snap) => {
        const items = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: raw.userId,
            examId: raw.examId || '',
            title: raw.title,
            body: raw.body,
            type: raw.type,
            read: Boolean(raw.read),
            createdAtIso: toIsoString(raw.createdAt),
          } as NotificationItem;
        });
        items.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setNotifications(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'notifications')
    );

    const unsubForum = onSnapshot(
      collection(db, 'forumThreads'),
      (snap) => {
        const items = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            authorId: raw.authorId,
            authorName: raw.authorName,
            authorRole: raw.authorRole,
            courseId: raw.courseId,
            courseTitle: raw.courseTitle,
            title: raw.title,
            body: raw.body,
            status: raw.status,
            upvotes: raw.upvotes || 0,
            upvoterIds: raw.upvoterIds || [],
            replyCount: raw.replyCount || 0,
            bestReplyId: raw.bestReplyId || '',
            createdAtIso: toIsoString(raw.createdAt),
            updatedAtIso: toIsoString(raw.updatedAt),
          } as ForumThread;
        });
        items.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setForumThreads(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'forumThreads')
    );

    const unsubSub = onSnapshot(
      doc(db, 'subscriptions', uid),
      (snap) => {
        if (snap.exists()) {
          setSubscription(snap.data() as UserSubscription);
        } else {
          setSubscription(null);
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `subscriptions/${uid}`)
    );

    const unsubInvoices = onSnapshot(
      collection(db, 'subscriptions', uid, 'invoices'),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: raw.userId,
            invoiceNumber: raw.invoiceNumber,
            planName: raw.planName,
            amount: raw.amount,
            paymentMethod: raw.paymentMethod,
            status: raw.status,
            createdAtIso: toIsoString(raw.createdAt),
          } as SubscriptionInvoice;
        });
        list.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setInvoices(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, `subscriptions/${uid}/invoices`)
    );

    const unsubKeys = onSnapshot(
      query(collection(db, 'apiKeys'), where('userId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: raw.userId,
            label: raw.label,
            keyPrefix: raw.keyPrefix,
            keyToken: raw.keyToken,
            scope: raw.scope,
            active: Boolean(raw.active),
            createdAtIso: toIsoString(raw.createdAt),
          } as ApiKeyRecord;
        });
        list.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setApiKeys(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'apiKeys')
    );

    const unsubLogs = onSnapshot(
      query(collection(db, 'syncLogs'), where('userId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: raw.userId,
            endpoint: raw.endpoint,
            direction: raw.direction,
            targetSystem: raw.targetSystem,
            recordsSynced: raw.recordsSynced,
            status: raw.status,
            createdAtIso: toIsoString(raw.createdAt),
          } as SyncLog;
        });
        list.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setSyncLogs(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'syncLogs')
    );

    const unsubCertificates = onSnapshot(
      query(collection(db, 'certificates'), where('userId', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            certificateNumber: raw.certificateNumber,
            verificationCode: raw.verificationCode,
            userId: raw.userId,
            recipientName: raw.recipientName,
            recipientRole: normalizeRole(raw.recipientRole),
            department: raw.department || raw.recipientDepartment || '',
            courseId: raw.courseId,
            courseTitle: raw.courseTitle,
            courseCategory: raw.courseCategory,
            courseLevel: raw.courseLevel,
            instructorId: raw.instructorId,
            instructorName: raw.instructorName,
            totalMaterials: raw.totalMaterials || 1,
            completedMaterials: raw.completedMaterials || 1,
            bestQuizScore: typeof raw.bestQuizScore === 'number' ? raw.bestQuizScore : (raw.quizScore ?? 0),
            totalAssignments: typeof raw.totalAssignments === 'number' ? raw.totalAssignments : undefined,
            completedAssignments: typeof raw.completedAssignments === 'number' ? raw.completedAssignments : undefined,
            totalModuleQuizzes: typeof raw.totalModuleQuizzes === 'number' ? raw.totalModuleQuizzes : undefined,
            passedModuleQuizzes: typeof raw.passedModuleQuizzes === 'number' ? raw.passedModuleQuizzes : undefined,
            predicate: raw.predicate || undefined,
            completedModuleTitles: Array.isArray(raw.completedModuleTitles) ? raw.completedModuleTitles : undefined,
            issuedAtIso: toIsoString(raw.issuedAt),
          } as CertificateRecord;
        });
        list.sort((a, b) => b.issuedAtIso.localeCompare(a.issuedAtIso));
        setCertificates(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'certificates')
    );

    return () => {
      unsubPublishedCourses();
      unsubOwnCourses();
      unsubCourseQuotas();
      unsubQuizzes();
      unsubStudentEnrollments();
      unsubInstructorEnrollments();
      unsubStudentAttempts();
      unsubInstructorAttempts();
      unsubExams();
      unsubEvents();
      unsubNewsArticles();
      unsubUserEventRegs();
      unsubHostEventRegs();
      unsubNotifications();
      unsubForum();
      unsubSub();
      unsubInvoices();
      unsubKeys();
      unsubLogs();
      unsubCertificates();
    };
  }, [authReady, user, mockUser]);

  // Combined courses, materials, quizzes, exams, events
  const courses = useMemo(() => {
    const map = new Map<string, Course>();
    for (const c of STARTER_COURSES) map.set(c.id, c);
    for (const c of customCourses) map.set(c.id, c);
    for (const c of ownCourses) map.set(c.id, c);
    return Array.from(map.values());
  }, [customCourses, ownCourses]);

  const allQuizzesByCourse = useMemo(() => {
    const map: Record<string, Quiz> = { ...STARTER_QUIZZES };
    for (const q of customQuizzes) {
      map[q.courseId] = q;
    }
    return map;
  }, [customQuizzes]);

  const examSchedules = useMemo(() => {
    const base = getInitialExamSchedules();
    const map = new Map<string, ExamSchedule>();
    for (const e of base) map.set(e.id, e);
    for (const e of customExams) map.set(e.id, e);
    return Array.from(map.values()).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  }, [customExams]);

  const detectMeetingPlatform = (url: string, explicit?: MeetingPlatform): MeetingPlatform => {
    if (explicit) return explicit;
    return url.toLowerCase().includes('zoom.us') ? 'Zoom' : 'Google Meet';
  };

  const events = useMemo(() => {
    const base = getInitialEvents();
    const map = new Map<string, EventItem>();
    for (const ev of base) {
      map.set(ev.id, {
        ...ev,
        platform: detectMeetingPlatform(ev.meetUrl, ev.platform),
        isMandatory: ev.isMandatory ?? ev.courseId !== 'general',
      });
    }
    for (const ev of customEvents) {
      map.set(ev.id, {
        ...ev,
        platform: detectMeetingPlatform(ev.meetUrl, ev.platform),
        isMandatory: ev.isMandatory ?? ev.courseId !== 'general',
      });
    }
    return Array.from(map.values()).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  }, [customEvents]);

  // Automatically register enrolled students into all Zoom / Google Meet sessions for their enrolled courses
  const effectiveUserEventRegs = useMemo(() => {
    const activeActor = user || mockUser;
    const map = new Map<string, EventRegistration>();
    for (const r of userEventRegs) {
      map.set(r.eventId, r);
    }
    if (!activeActor) return Array.from(map.values());

    const activeEnrollments = studentEnrollments.filter(
      (e) => e.status === 'in_progress' || e.status === 'completed'
    );
    const enrollmentByCourseId = new Map<string, Enrollment>();
    for (const enr of activeEnrollments) {
      enrollmentByCourseId.set(enr.courseId, enr);
    }

    for (const ev of events) {
      const enr = enrollmentByCourseId.get(ev.courseId);
      if (!enr) continue;
      if (!map.has(ev.id)) {
        const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(ev.hostId)
          ? ev.hostId
          : 'starter-host';
        map.set(ev.id, {
          id: `${activeActor.uid}_${ev.id}`,
          userId: activeActor.uid,
          userName: (profile?.displayName || activeActor.displayName || enr.userName || 'Mahasiswa').slice(0, 100),
          eventId: ev.id,
          courseId: ev.courseId,
          hostId: cleanHostId,
          eventTitle: ev.title,
          status: 'registered',
          attendanceSource: 'auto_course_enroll',
          feedbackRating: 0,
          feedbackComment: '',
          registeredAtIso: enr.enrolledAtIso,
          updatedAtIso: enr.updatedAtIso,
        });
      } else {
        const existing = map.get(ev.id)!;
        if (!existing.courseId) {
          map.set(ev.id, { ...existing, courseId: ev.courseId });
        }
      }
    }

    return Array.from(map.values());
  }, [user, mockUser, profile, userEventRegs, studentEnrollments, events]);

  const instructorEnrollments = useMemo(() => {
    const map = new Map<string, Enrollment>();
    for (const e of ownInstructorEnrollments) map.set(e.id, e);
    for (const e of starterEnrollments) map.set(e.id, e);
    return Array.from(map.values()).sort((a, b) => {
      if (a.status === 'pending_approval' && b.status !== 'pending_approval') return -1;
      if (b.status === 'pending_approval' && a.status !== 'pending_approval') return 1;
      return b.updatedAtIso.localeCompare(a.updatedAtIso);
    });
  }, [ownInstructorEnrollments, starterEnrollments]);

  const allInstructorEnrollments = useMemo(() => {
    const map = new Map<string, Enrollment>();
    for (const e of studentEnrollments) map.set(e.id, e);
    for (const e of instructorEnrollments) map.set(e.id, e);
    for (const e of allAdminEnrollments) map.set(e.id, e);
    return Array.from(map.values());
  }, [studentEnrollments, instructorEnrollments, allAdminEnrollments]);

  // Unified host attendance view: merges persisted attendance records + auto-enrolled students from course enrollments
  const allHostEventRegistrations = useMemo(() => {
    const map = new Map<string, EventRegistration>();
    for (const r of effectiveUserEventRegs) map.set(`${r.userId}_${r.eventId}`, r);
    for (const r of hostEventRegs) map.set(`${r.userId}_${r.eventId}`, r);
    for (const r of adminEventRegs) map.set(`${r.userId}_${r.eventId}`, r);

    const activeEnrollments = allInstructorEnrollments.filter(
      (e) => e.status === 'in_progress' || e.status === 'completed'
    );
    for (const ev of events) {
      if (!ev.courseId || ev.courseId === 'general') continue;
      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(ev.hostId)
        ? ev.hostId
        : 'starter-host';
      for (const enr of activeEnrollments) {
        if (enr.courseId !== ev.courseId) continue;
        const compositeKey = `${enr.userId}_${ev.id}`;
        if (!map.has(compositeKey)) {
          map.set(compositeKey, {
            id: compositeKey,
            userId: enr.userId,
            userName: enr.userName,
            eventId: ev.id,
            courseId: ev.courseId,
            hostId: cleanHostId,
            eventTitle: ev.title,
            status: 'registered',
            attendanceSource: 'auto_course_enroll',
            feedbackRating: 0,
            feedbackComment: '',
            registeredAtIso: enr.enrolledAtIso,
            updatedAtIso: enr.updatedAtIso,
          });
        }
      }
    }
    return Array.from(map.values());
  }, [effectiveUserEventRegs, hostEventRegs, adminEventRegs, allInstructorEnrollments, events]);

  const allInstructorAttempts = useMemo(() => {
    const map = new Map<string, QuizAttempt>();
    for (const a of studentAttempts) map.set(a.id, a);
    for (const a of instructorAttempts) map.set(a.id, a);
    for (const a of starterAttempts) map.set(a.id, a);
    return Array.from(map.values());
  }, [studentAttempts, instructorAttempts, starterAttempts]);

  // Keep Express REST API sync bridge updated
  useEffect(() => {
    const syncBridge = async () => {
      try {
        await fetch('/api/v1/internal/sync-bridge', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            keys: apiKeys.map((k) => ({
              id: k.id,
              userId: k.userId,
              label: k.label,
              keyToken: k.keyToken,
              scope: k.scope,
              active: k.active,
            })),
            courses: courses.map((c) => ({
              id: c.id,
              title: c.title,
              category: c.category,
              level: c.level,
              instructorName: c.instructorName,
              materialCount: c.materialCount,
              published: c.published,
            })),
            enrollments: allInstructorEnrollments,
            quizAttempts: allInstructorAttempts,
          }),
        });
      } catch {
        // Ignore network errors while offline
      }
    };
    void syncBridge();
  }, [apiKeys, courses, allInstructorEnrollments, allInstructorAttempts]);

  const loadCourseMaterials = useCallback(
    (courseId: string) => {
      if (STARTER_MATERIALS[courseId]) {
        setMaterialsByCourse((prev) => ({
          ...prev,
          [courseId]:
            prev[courseId] && prev[courseId].length > 0
              ? prev[courseId]
              : STARTER_MATERIALS[courseId],
        }));
        return () => {};
      }
      if (!user) return () => {};
      return onSnapshot(
        collection(db, 'courses', courseId, 'materials'),
        (snap) => {
          const items = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as Omit<Material, 'id'>) }))
            .sort((a, b) => a.orderIndex - b.orderIndex);
          setMaterialsByCourse((prev) => ({ ...prev, [courseId]: items }));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `courses/${courseId}/materials`)
      );
    },
    [user]
  );

  const loadThreadReplies = useCallback(
    (threadId: string) => {
      if (!user) return () => {};
      return onSnapshot(
        collection(db, 'forumThreads', threadId, 'replies'),
        (snap) => {
          const items = snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              threadId: raw.threadId,
              authorId: raw.authorId,
              authorName: raw.authorName,
              authorRole: raw.authorRole,
              body: raw.body,
              isBestAnswer: Boolean(raw.isBestAnswer),
              createdAtIso: toIsoString(raw.createdAt),
            } as ForumReply;
          });
          items.sort((a, b) => a.createdAtIso.localeCompare(b.createdAtIso));
          setRepliesByThread((prev) => ({ ...prev, [threadId]: items }));
        },
        (error) => handleFirestoreError(error, OperationType.LIST, `forumThreads/${threadId}/replies`)
      );
    },
    [user]
  );

  const activeUser = user || mockUser;
  const activeProfile = profile || mockProfile;

  const isMasterEmail = Boolean(
    (activeUser?.email?.toLowerCase() === ADMIN_EMAIL && (activeUser?.emailVerified || mockUser !== null))
  );
  const actualRole: NormalizedRole = isMasterEmail
    ? 'admin_master'
    : normalizeRole(activeProfile?.role);
  const isAdminMaster = actualRole === 'admin_master';
  const effectiveRole: NormalizedRole = actualRole;

  const isAdmin = isAdminMaster;
  const isInstructor =
    effectiveRole === 'instruktur' ||
    effectiveRole === 'dosen' ||
    effectiveRole === 'admin_master';
  const canManageExams = isInstructor;
  const canAccessApi = false;

  // Institutional starter-course ACC queue & quiz analytics listener for Dosen accounts
  useEffect(() => {
    if (mockUser && !user) {
      return;
    }
    if (!authReady || !user || actualRole !== 'dosen') {
      setStarterEnrollments([]);
      setStarterAttempts([]);
      return;
    }

    const starterInstructorList = [...STARTER_INSTRUCTOR_IDS];

    const unsubStarterEnrollments = onSnapshot(
      query(collection(db, 'enrollments'), where('instructorId', 'in', starterInstructorList)),
      (snap) => {
        setStarterEnrollments(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: raw.userId,
              userName: raw.userName,
              courseId: raw.courseId,
              instructorId: raw.instructorId,
              completedMaterialIds: raw.completedMaterialIds || [],
              downloadedMaterialIds: raw.downloadedMaterialIds || [],
              bestQuizScore: raw.bestQuizScore || 0,
              progressPercent: raw.progressPercent || 0,
              status: (raw.status || 'in_progress') as EnrollmentStatus,
              reviewedBy: raw.reviewedBy || '',
              reviewNote: raw.reviewNote || '',
              enrolledAtIso: toIsoString(raw.enrolledAt),
              updatedAtIso: toIsoString(raw.updatedAt),
            } as Enrollment;
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'enrollments')
    );

    const unsubStarterAttempts = onSnapshot(
      query(collection(db, 'quizAttempts'), where('instructorId', 'in', starterInstructorList)),
      (snap) => {
        setStarterAttempts(
          snap.docs.map((d) => {
            const raw = d.data();
            return {
              id: d.id,
              userId: raw.userId,
              userName: raw.userName,
              courseId: raw.courseId,
              quizId: raw.quizId,
              instructorId: raw.instructorId,
              score: raw.score,
              passed: raw.passed,
              correctCount: raw.correctCount,
              totalQuestions: raw.totalQuestions,
              durationSeconds: raw.durationSeconds,
              answers: raw.answers || [],
              wrongQuestionIndices: raw.wrongQuestionIndices || [],
              createdAtIso: toIsoString(raw.createdAt),
            } as QuizAttempt;
          })
        );
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'quizAttempts')
    );

    return () => {
      unsubStarterEnrollments();
      unsubStarterAttempts();
    };
  }, [authReady, user, actualRole]);

  // Admin Master directory, invite queue, and all-enrollments ACC queue listeners
  useEffect(() => {
    if (!authReady || !user || !isMasterEmail) {
      setAllUsers([]);
      setAccountInvites([]);
      setAllAdminEnrollments([]);
      return;
    }

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const items = snap.docs.map((d) => {
          const raw = d.data() as UserProfile;
          return {
            ...raw,
            uid: raw.uid || d.id,
            role: normalizeRole(raw.role),
            accountStatus: raw.accountStatus || 'active',
            department: raw.department || '',
            createdBy: raw.createdBy || 'self',
          };
        });
        items.sort((a, b) => a.displayName.localeCompare(b.displayName));
        setAllUsers(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'users')
    );

    const unsubInvites = onSnapshot(
      collection(db, 'accountInvites'),
      (snap) => {
        const items = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            email: raw.email,
            displayName: raw.displayName,
            role: normalizeRole(raw.role),
            department: raw.department || '',
            accountStatus: raw.accountStatus || 'pending',
            createdBy: raw.createdBy || '',
            claimedByUid: raw.claimedByUid || '',
            createdAtIso: toIsoString(raw.createdAt),
            updatedAtIso: toIsoString(raw.updatedAt),
          } as AccountInvite;
        });
        items.sort((a, b) => b.createdAtIso.localeCompare(a.createdAtIso));
        setAccountInvites(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'accountInvites')
    );

    const unsubAllEnrollments = onSnapshot(
      collection(db, 'enrollments'),
      (snap) => {
        const items = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: raw.userId,
            userName: raw.userName,
            courseId: raw.courseId,
            instructorId: raw.instructorId,
            completedMaterialIds: raw.completedMaterialIds || [],
            downloadedMaterialIds: raw.downloadedMaterialIds || [],
            bestQuizScore: raw.bestQuizScore || 0,
            progressPercent: raw.progressPercent || 0,
            status: (raw.status || 'in_progress') as EnrollmentStatus,
            reviewedBy: raw.reviewedBy || '',
            reviewNote: raw.reviewNote || '',
            enrolledAtIso: toIsoString(raw.enrolledAt),
            updatedAtIso: toIsoString(raw.updatedAt),
          } as Enrollment;
        });
        items.sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
        setAllAdminEnrollments(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'enrollments')
    );

    const unsubAllEventRegs = onSnapshot(
      collection(db, 'eventRegistrations'),
      (snap) => {
        const items = snap.docs.map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            userId: raw.userId,
            userName: raw.userName,
            eventId: raw.eventId,
            hostId: raw.hostId,
            eventTitle: raw.eventTitle,
            status: (raw.status || 'registered') as EventAttendanceStatus,
            feedbackRating: raw.feedbackRating || 0,
            feedbackComment: raw.feedbackComment || '',
            registeredAtIso: toIsoString(raw.registeredAt),
            updatedAtIso: toIsoString(raw.updatedAt),
          } as EventRegistration;
        });
        items.sort((a, b) => b.updatedAtIso.localeCompare(a.updatedAtIso));
        setAdminEventRegs(items);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'eventRegistrations')
    );

    return () => {
      unsubUsers();
      unsubInvites();
      unsubAllEnrollments();
      unsubAllEventRegs();
    };
  }, [authReady, user, isMasterEmail]);

  const getCourseQuotaInfo = useCallback(
    (course: Course) => {
      const q = courseQuotas[course.id];
      const maxQuota = q?.maxQuota ?? course.maxQuota ?? 50;
      const enrolledCount = q?.enrolledCount ?? 0;
      const remainingSeats = Math.max(0, maxQuota - enrolledCount);
      return {
        maxQuota,
        enrolledCount,
        remainingSeats,
        isFull: enrolledCount >= maxQuota,
      };
    },
    [courseQuotas]
  );

  const autoEnrollCourseEvents = useCallback(
    async (course: Course, actorUid: string, actorName: string, persistFirestore: boolean): Promise<number> => {
      const courseEvents = events.filter((ev) => ev.courseId === course.id);
      if (courseEvents.length === 0) return 0;
      const nowIso = new Date().toISOString();

      setUserEventRegs((prev) => {
        const next = [...prev];
        for (const ev of courseEvents) {
          if (next.some((r) => r.eventId === ev.id)) continue;
          const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(ev.hostId)
            ? ev.hostId
            : 'starter-host';
          next.unshift({
            id: `${actorUid}_${ev.id}`,
            userId: actorUid,
            userName: actorName,
            eventId: ev.id,
            courseId: course.id,
            hostId: cleanHostId,
            eventTitle: ev.title.slice(0, 140),
            status: 'registered',
            attendanceSource: 'auto_course_enroll',
            syncedAtIso: nowIso,
            feedbackRating: 0,
            feedbackComment: '',
            registeredAtIso: nowIso,
            updatedAtIso: nowIso,
          });
        }
        return next;
      });

      if (persistFirestore) {
        await Promise.all(
          courseEvents.map(async (ev) => {
            const regId = `${actorUid}_${ev.id}`;
            const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(ev.hostId)
              ? ev.hostId
              : 'starter-host';
            try {
              await setDoc(
                doc(db, 'eventRegistrations', regId),
                {
                  userId: actorUid,
                  userName: actorName,
                  eventId: ev.id,
                  courseId: course.id,
                  hostId: cleanHostId,
                  eventTitle: ev.title.slice(0, 140),
                  status: 'registered',
                  attendanceSource: 'auto_course_enroll',
                  syncedAtIso: nowIso,
                  feedbackRating: 0,
                  feedbackComment: '',
                  registeredAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              );
            } catch {
              // Ignore offline / permission fallback
            }
          })
        );
      }
      return courseEvents.length;
    },
    [events]
  );

  // Actions
  const enrollCourse = useCallback(
    async (course: Course) => {
      const activeUser = user || mockUser;
      if (!activeUser) {
        showToast('Silakan masuk terlebih dahulu untuk mendaftar kelas.');
        return;
      }
      const enrollmentId = `${activeUser.uid}_${course.id}`;
      const enrollmentRef = doc(db, 'enrollments', enrollmentId);
      const quotaRef = doc(db, 'courseQuotas', course.id);
      const existing = studentEnrollments.find((e) => e.courseId === course.id);
      if (existing && (existing.status === 'in_progress' || existing.status === 'completed')) {
        showToast(`Anda sudah terdaftar di kelas "${course.title}".`);
        return;
      }

      // If mock user or local mode without live Firebase auth
      if (!user && mockUser) {
        const newEnr: Enrollment = {
          id: enrollmentId,
          userId: mockUser.uid,
          userName: profile?.displayName || mockUser.displayName || 'Mahasiswa',
          courseId: course.id,
          instructorId: course.instructorId,
          completedMaterialIds: [],
          downloadedMaterialIds: [],
          bestQuizScore: 0,
          progressPercent: 0,
          status: 'in_progress',
          reviewedBy: '',
          reviewNote: '',
          enrolledAtIso: new Date().toISOString(),
          updatedAtIso: new Date().toISOString(),
        };
        setStudentEnrollments((prev) => {
          const exists = prev.some((e) => e.courseId === course.id);
          return exists ? prev : [newEnr, ...prev];
        });
        setCourseQuotas((prev) => {
          const q = prev[course.id];
          return {
            ...prev,
            [course.id]: {
              courseId: course.id,
              instructorId: course.instructorId,
              maxQuota: q?.maxQuota || course.maxQuota || 50,
              enrolledCount: (q?.enrolledCount || 0) + 1,
              updatedAtIso: new Date().toISOString(),
            },
          };
        });
        const enrolledSessions = await autoEnrollCourseEvents(
          course,
          mockUser.uid,
          profile?.displayName || mockUser.displayName || 'Mahasiswa',
          false
        );
        showToast(
          enrolledSessions > 0
            ? `Berhasil mendaftar ke "${course.title}"! ${enrolledSessions} sesi Zoom/Google Meet kelas otomatis terjadwal wajib.`
            : `Berhasil mendaftar ke "${course.title}"! Anda dapat langsung mulai belajar dari Modul 1.`
        );
        return;
      }

      const defaultMaxQuota = Math.min(5000, Math.max(1, course.maxQuota || 50));

      try {
        await runTransaction(db, async (tx) => {
          const [quotaSnap, enrSnap] = await Promise.all([
            tx.get(quotaRef),
            tx.get(enrollmentRef),
          ]);

          if (enrSnap.exists()) {
            const currentStatus = enrSnap.data().status as EnrollmentStatus;
            if (currentStatus === 'in_progress' || currentStatus === 'completed') {
              return;
            }
          }

          if (quotaSnap.exists()) {
            const qData = quotaSnap.data();
            const currentCount = Number(qData.enrolledCount || 0);
            const maxQuota = Number(qData.maxQuota || defaultMaxQuota);
            if (currentCount >= maxQuota) {
              throw new Error(`QUOTA_FULL:${currentCount}/${maxQuota}`);
            }
            tx.update(quotaRef, {
              enrolledCount: currentCount + 1,
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(quotaRef, {
              courseId: course.id,
              instructorId: course.instructorId,
              maxQuota: defaultMaxQuota,
              enrolledCount: 1,
              updatedAt: serverTimestamp(),
            });
          }

          if (enrSnap.exists()) {
            tx.update(enrollmentRef, {
              status: 'in_progress',
              reviewNote: '',
              updatedAt: serverTimestamp(),
            });
          } else {
            tx.set(enrollmentRef, {
              userId: activeUser.uid,
              userName: (profile?.displayName || activeUser.displayName || 'Siswa').slice(0, 100),
              courseId: course.id,
              instructorId: course.instructorId,
              completedMaterialIds: [],
              downloadedMaterialIds: [],
              bestQuizScore: 0,
              progressPercent: 0,
              status: 'in_progress',
              reviewedBy: '',
              reviewNote: '',
              enrolledAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        });

        // Also update local state optimistically
        setStudentEnrollments((prev) => {
          const exists = prev.some((e) => e.courseId === course.id);
          if (exists) return prev;
          const optimisticEnr: Enrollment = {
            id: enrollmentId,
            userId: activeUser.uid,
            userName: (profile?.displayName || activeUser.displayName || 'Siswa').slice(0, 100),
            courseId: course.id,
            instructorId: course.instructorId,
            completedMaterialIds: [],
            downloadedMaterialIds: [],
            bestQuizScore: 0,
            progressPercent: 0,
            status: 'in_progress',
            reviewedBy: '',
            reviewNote: '',
            enrolledAtIso: new Date().toISOString(),
            updatedAtIso: new Date().toISOString(),
          };
          return [optimisticEnr, ...prev];
        });

        const enrolledSessions = await autoEnrollCourseEvents(
          course,
          activeUser.uid,
          (profile?.displayName || activeUser.displayName || 'Siswa').slice(0, 100),
          true
        );
        showToast(
          enrolledSessions > 0
            ? `Berhasil mendaftar ke "${course.title}"! ${enrolledSessions} sesi Zoom/Google Meet kelas otomatis terjadwal wajib.`
            : `Berhasil mendaftar ke "${course.title}"! Anda dapat langsung mulai belajar dari Modul 1.`
        );
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('QUOTA_FULL:')) {
          const ratio = error.message.replace('QUOTA_FULL:', '');
          showToast(
            `Kuota peserta untuk "${course.title}" sudah penuh (${ratio}). Hubungi dosen/instruktur jika kuota ditambah.`
          );
          return;
        }
        
        // Optimistic fallback for local dev / offline mode
        setStudentEnrollments((prev) => {
          const exists = prev.some((e) => e.courseId === course.id);
          if (exists) return prev;
          const fallbackEnr: Enrollment = {
            id: enrollmentId,
            userId: activeUser.uid,
            userName: (profile?.displayName || activeUser.displayName || 'Siswa').slice(0, 100),
            courseId: course.id,
            instructorId: course.instructorId,
            completedMaterialIds: [],
            downloadedMaterialIds: [],
            bestQuizScore: 0,
            progressPercent: 0,
            status: 'in_progress',
            reviewedBy: '',
            reviewNote: '',
            enrolledAtIso: new Date().toISOString(),
            updatedAtIso: new Date().toISOString(),
          };
          return [fallbackEnr, ...prev];
        });
        const enrolledSessions = await autoEnrollCourseEvents(
          course,
          activeUser.uid,
          (profile?.displayName || activeUser.displayName || 'Siswa').slice(0, 100),
          false
        );
        showToast(
          enrolledSessions > 0
            ? `Berhasil mendaftar ke "${course.title}"! ${enrolledSessions} sesi Zoom/Google Meet kelas otomatis terjadwal wajib.`
            : `Berhasil mendaftar ke "${course.title}"! Anda dapat langsung mulai belajar dari Modul 1.`
        );
      }
    },
    [user, mockUser, profile, studentEnrollments, autoEnrollCourseEvents, showToast]
  );

  const updateCourseQuota = useCallback(
    async (course: Course, nextMaxQuota: number) => {
      const activeUid = user?.uid || mockUser?.uid;
      if (!activeUid) return false;
      const canManageStarter =
        (actualRole === 'dosen' || actualRole === 'instruktur') &&
        (STARTER_INSTRUCTOR_IDS as readonly string[]).includes(course.instructorId);
      if (!isAdminMaster && course.instructorId !== activeUid && !canManageStarter) {
        showToast('Anda tidak memiliki izin mengubah kuota kelas ini.');
        return false;
      }

      const cleanQuota = Math.min(5000, Math.max(1, Math.round(nextMaxQuota)));
      const existingQuota = courseQuotas[course.id];
      const fallbackActiveCount = allInstructorEnrollments.filter(
        (e) =>
          e.courseId === course.id &&
          (e.status === 'in_progress' || e.status === 'completed')
      ).length;
      const currentEnrolled = existingQuota?.enrolledCount ?? fallbackActiveCount;

      if (cleanQuota < currentEnrolled) {
        showToast(
          `Kuota minimal adalah ${currentEnrolled} karena sudah ada ${currentEnrolled} peserta terdaftar.`
        );
        return false;
      }

      if (!user && mockUser) {
        setCourseQuotas((prev) => ({
          ...prev,
          [course.id]: {
            courseId: course.id,
            instructorId: course.instructorId,
            maxQuota: cleanQuota,
            enrolledCount: currentEnrolled,
            updatedAtIso: new Date().toISOString(),
          },
        }));
        setCustomCourses((prev) =>
          prev.map((c) => (c.id === course.id ? { ...c, maxQuota: cleanQuota } : c))
        );
        showToast(`Kuota kelas "${course.title}" diperbarui menjadi ${cleanQuota} peserta.`);
        return true;
      }

      const quotaRef = doc(db, 'courseQuotas', course.id);

      try {
        if (existingQuota) {
          await updateDoc(quotaRef, {
            maxQuota: cleanQuota,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(quotaRef, {
            courseId: course.id,
            instructorId: course.instructorId,
            maxQuota: cleanQuota,
            enrolledCount: currentEnrolled,
            updatedAt: serverTimestamp(),
          });
        }

        if (!course.isStarter) {
          await updateDoc(doc(db, 'courses', course.id), {
            maxQuota: cleanQuota,
            updatedAt: serverTimestamp(),
          }).catch(() => {
            // Starter or non-owned courses only update courseQuotas
          });
        }

        showToast(`Kuota kelas "${course.title}" diperbarui menjadi ${cleanQuota} peserta.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `courseQuotas/${course.id}`);
        return false;
      }
    },
    [user, mockUser, actualRole, isAdminMaster, courseQuotas, allInstructorEnrollments, showToast]
  );

  // Auto-backfill digital certificates & public QR verification records
  useEffect(() => {
    if (!authReady || !user || !profile) return;

    const uid = user.uid;
    const recipientName =
      (profile.displayName || user.displayName || 'Pembelajar').trim().slice(0, 100) ||
      'Pembelajar';

    // 1. Backfill missing certificates for 100%-completed approved enrollments
    if (courses.length > 0 && studentEnrollments.length > 0) {
      studentEnrollments.forEach((enr) => {
        if (enr.status !== 'in_progress' && enr.status !== 'completed') return;
        const course = courses.find((c) => c.id === enr.courseId);
        if (!course) return;
        const effectiveTotal = Math.max(1, course.materialCount || 1);
        if (enr.completedMaterialIds.length < effectiveTotal) return;
        const courseQuiz = allQuizzesByCourse[course.id];
        if (courseQuiz && (enr.bestQuizScore || 0) < courseQuiz.passingScore) return;
        if (certificates.some((c) => c.courseId === course.id)) return;
        if (backfilledCertIdsRef.current.has(enr.id)) return;

        backfilledCertIdsRef.current.add(enr.id);
        const ids = buildCertificateIdentifiers(uid, course.id);
        const batch = writeBatch(db);
        const certTitle = (course.title.trim() || 'Kursus').slice(0, 140);
        const certCategory = (course.category.trim() || 'Umum').slice(0, 60);
        const certInstructor = (course.instructorName.trim() || 'Instruktur').slice(0, 100);
        const dept = (profile.department || '').trim().slice(0, 100);

        batch.set(doc(db, 'certificates', enr.id), {
          certificateNumber: ids.certificateNumber,
          verificationCode: ids.verificationCode,
          userId: uid,
          recipientName,
          recipientRole: actualRole,
          department: dept,
          courseId: course.id,
          courseTitle: certTitle,
          courseCategory: certCategory,
          courseLevel: course.level,
          instructorId: course.instructorId,
          instructorName: certInstructor,
          totalMaterials: effectiveTotal,
          completedMaterials: enr.completedMaterialIds.length,
          bestQuizScore: enr.bestQuizScore || 0,
          issuedAt: serverTimestamp(),
        });

        batch.set(doc(db, 'certificateVerifications', ids.verificationCode), {
          certificateNumber: ids.certificateNumber,
          verificationCode: ids.verificationCode,
          recipientName,
          recipientRole: actualRole,
          department: dept,
          courseId: course.id,
          courseTitle: certTitle,
          courseCategory: certCategory,
          courseLevel: course.level,
          instructorName: certInstructor,
          totalMaterials: effectiveTotal,
          completedMaterials: enr.completedMaterialIds.length,
          bestQuizScore: enr.bestQuizScore || 0,
          status: 'valid',
          issuedAt: serverTimestamp(),
        });

        void batch.commit().catch((err) => {
          backfilledCertIdsRef.current.delete(enr.id);
          handleFirestoreError(err, OperationType.CREATE, `certificates/${enr.id}`);
        });
      });
    }

    // 2. Ensure public QR verification doc exists for already-issued certificates
    certificates.forEach((cert) => {
      if (backfilledVerifyCodesRef.current.has(cert.verificationCode)) return;
      backfilledVerifyCodesRef.current.add(cert.verificationCode);
      const verRef = doc(db, 'certificateVerifications', cert.verificationCode);
      void getDoc(verRef)
        .then((snap) => {
          if (!snap.exists()) {
            return setDoc(verRef, {
              certificateNumber: cert.certificateNumber,
              verificationCode: cert.verificationCode,
              recipientName: cert.recipientName,
              recipientRole: cert.recipientRole,
              department: cert.department || '',
              courseId: cert.courseId,
              courseTitle: cert.courseTitle,
              courseCategory: cert.courseCategory,
              courseLevel: cert.courseLevel,
              instructorName: cert.instructorName,
              totalMaterials: cert.totalMaterials,
              completedMaterials: cert.completedMaterials,
              bestQuizScore: cert.bestQuizScore,
              status: 'valid',
              issuedAt: serverTimestamp(),
            });
          }
        })
        .catch(() => {
          backfilledVerifyCodesRef.current.delete(cert.verificationCode);
        });
    });
  }, [authReady, user, profile, actualRole, courses, studentEnrollments, certificates]);

  const recordMaterialProgress = useCallback(
    async (
      course: Course,
      materialId: string,
      markDownloaded: boolean,
      totalMaterials: number
    ) => {
      const activeUser = user || mockUser;
      if (!activeUser) return;
      const enrollmentId = `${activeUser.uid}_${course.id}`;
      const ref = doc(db, 'enrollments', enrollmentId);
      const existing = studentEnrollments.find((e) => e.courseId === course.id);

      if (!existing || (existing.status !== 'in_progress' && existing.status !== 'completed')) {
        showToast(
          'Silakan daftar ke kelas ini terlebih dahulu sebelum mempelajari modul.'
        );
        return;
      }

      const completed = Array.from(
        new Set([...existing.completedMaterialIds, materialId])
      ).slice(0, 200);
      const downloaded = markDownloaded
        ? Array.from(new Set([...existing.downloadedMaterialIds, materialId])).slice(0, 200)
        : existing.downloadedMaterialIds;

      const bestScore = existing.bestQuizScore || 0;
      const effectiveTotal = Math.max(1, totalMaterials || course.materialCount || 1);
      const progressPercent = Math.min(100, Math.round((completed.length / effectiveTotal) * 100));
      const completedAllMaterials = completed.length >= effectiveTotal;
      const status = completedAllMaterials ? 'completed' : 'in_progress';
      const existingCert = certificates.find((c) => c.courseId === course.id);
      const hasCourseEvaluation = Boolean(
        allQuizzesByCourse[course.id] ||
          (STARTER_MODULE_QUIZZES[course.id] && STARTER_MODULE_QUIZZES[course.id].length > 0)
      );
      const shouldIssueCertificate =
        completedAllMaterials && !hasCourseEvaluation && !existingCert;

      const recipientName =
        (profile?.displayName || activeUser.displayName || 'Pembelajar').trim().slice(0, 100) ||
        'Pembelajar';

      // Optimistically update local state so next module unlocks instantly
      setStudentEnrollments((prev) =>
        prev.map((e) => {
          if (e.courseId === course.id) {
            return {
              ...e,
              completedMaterialIds: completed,
              downloadedMaterialIds: downloaded,
              progressPercent,
              status,
              updatedAtIso: new Date().toISOString(),
            };
          }
          return e;
        })
      );

      if (!user && mockUser) {
        if (shouldIssueCertificate) {
          const ids = buildCertificateIdentifiers(mockUser.uid, course.id);
          const newCert: CertificateRecord = {
            id: enrollmentId,
            certificateNumber: ids.certificateNumber,
            verificationCode: ids.verificationCode,
            userId: mockUser.uid,
            recipientName,
            recipientRole: actualRole,
            department: (profile?.department || '').trim().slice(0, 100),
            courseId: course.id,
            courseTitle: (course.title.trim() || 'Kursus').slice(0, 140),
            courseCategory: (course.category.trim() || 'Umum').slice(0, 60),
            courseLevel: course.level,
            instructorId: course.instructorId,
            instructorName: (course.instructorName.trim() || 'Instruktur').slice(0, 100),
            totalMaterials: effectiveTotal,
            completedMaterials: completed.length,
            bestQuizScore: bestScore,
            issuedAtIso: new Date().toISOString(),
          };
          setCertificates((prev) => [newCert, ...prev]);
          showToast(
            `Selamat! 100% materi selesai — sertifikat digital & QR verifikasi "${course.title}" telah diterbitkan otomatis.`
          );
        }
        return;
      }

      try {
        const batch = writeBatch(db);
        batch.update(ref, {
          completedMaterialIds: completed,
          downloadedMaterialIds: downloaded,
          bestQuizScore: bestScore,
          progressPercent,
          status,
          updatedAt: serverTimestamp(),
        });

        if (shouldIssueCertificate) {
          backfilledCertIdsRef.current.add(enrollmentId);
          const ids = buildCertificateIdentifiers(activeUser.uid, course.id);
          backfilledVerifyCodesRef.current.add(ids.verificationCode);
          const certTitle = (course.title.trim() || 'Kursus').slice(0, 140);
          const certCategory = (course.category.trim() || 'Umum').slice(0, 60);
          const certInstructor = (course.instructorName.trim() || 'Instruktur').slice(0, 100);
          const dept = (profile?.department || '').trim().slice(0, 100);

          batch.set(doc(db, 'certificates', enrollmentId), {
            certificateNumber: ids.certificateNumber,
            verificationCode: ids.verificationCode,
            userId: activeUser.uid,
            recipientName,
            recipientRole: actualRole,
            department: dept,
            courseId: course.id,
            courseTitle: certTitle,
            courseCategory: certCategory,
            courseLevel: course.level,
            instructorId: course.instructorId,
            instructorName: certInstructor,
            totalMaterials: effectiveTotal,
            completedMaterials: completed.length,
            bestQuizScore: bestScore,
            issuedAt: serverTimestamp(),
          });

          batch.set(doc(db, 'certificateVerifications', ids.verificationCode), {
            certificateNumber: ids.certificateNumber,
            verificationCode: ids.verificationCode,
            recipientName,
            recipientRole: actualRole,
            department: dept,
            courseId: course.id,
            courseTitle: certTitle,
            courseCategory: certCategory,
            courseLevel: course.level,
            instructorName: certInstructor,
            totalMaterials: effectiveTotal,
            completedMaterials: completed.length,
            bestQuizScore: bestScore,
            status: 'valid',
            issuedAt: serverTimestamp(),
          });

          const notifRef = doc(collection(db, 'notifications'));
          batch.set(notifRef, {
            userId: activeUser.uid,
            examId: '',
            title: `Sertifikat Digital Terbit: ${course.title}`.slice(0, 140),
            body: `Selamat! Anda telah menyelesaikan 100% materi pada kursus "${course.title}". QR Code & pratinjau sertifikat kini tersedia di Profil Anda.`.slice(
              0,
              500
            ),
            type: 'certificate_issued',
            read: false,
            createdAt: serverTimestamp(),
          });
        }

        await batch.commit();

        if (shouldIssueCertificate) {
          showToast(
            `Selamat! 100% materi selesai — sertifikat digital & QR verifikasi "${course.title}" telah diterbitkan otomatis.`
          );
        }
      } catch (error) {
        if (shouldIssueCertificate) {
          backfilledCertIdsRef.current.delete(enrollmentId);
        }
        handleFirestoreError(error, OperationType.WRITE, `enrollments/${enrollmentId}`);
      }
    },
    [user, profile, actualRole, studentEnrollments, certificates, showToast]
  );

  const recordModuleQuizResult = useCallback(
    async (
      course: Course,
      chapterNumber: number,
      quizId: string,
      answers: number[],
      totalQuestions: number,
      correctCount: number,
      score: number,
      passed: boolean
    ) => {
      const activeUser = user || mockUser;
      if (!activeUser) return;
      const existing = studentEnrollments.find((e) => e.courseId === course.id);
      if (!existing) return;

      const result: ModuleQuizResult = {
        quizId,
        chapterNumber,
        score,
        passed,
        correctCount,
        totalQuestions,
        answers,
        completedAtIso: new Date().toISOString(),
      };

      const nextResults: Record<string, ModuleQuizResult> = {
        ...(existing.moduleQuizResults || {}),
        [quizId]: result,
      };

      setStudentEnrollments((prev) =>
        prev.map((e) =>
          e.courseId === course.id
            ? {
                ...e,
                moduleQuizResults: nextResults,
                updatedAtIso: new Date().toISOString(),
              }
            : e
        )
      );

      if (passed) {
        showToast(
          `Selamat! Anda menyelesaikan Kuis Modul ${chapterNumber} (Skor ${score}/100 · ${correctCount}/${totalQuestions} benar).`
        );
      } else {
        showToast(
          `Skor Kuis Modul ${chapterNumber}: ${score}/100 (${correctCount}/${totalQuestions} benar). Silakan pelajari pembahasan dan ulangi untuk lanjut.`
        );
      }

      if (user) {
        const enrollmentId = `${activeUser.uid}_${course.id}`;
        await updateDoc(doc(db, 'enrollments', enrollmentId), {
          moduleQuizResults: nextResults,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [user, mockUser, studentEnrollments, showToast]
  );

  const submitQuizAttempt = useCallback(
    async (
      course: Course,
      quiz: Quiz,
      answers: number[],
      durationSeconds: number,
      totalMaterials: number
    ) => {
      const activeUser = user || mockUser;
      if (!activeUser) return null;
      const existing = studentEnrollments.find((e) => e.courseId === course.id);
      if (!existing || (existing.status !== 'in_progress' && existing.status !== 'completed')) {
        showToast('Silakan daftar ke kelas ini terlebih dahulu sebelum mengerjakan kuis.');
        return null;
      }

      let correctCount = 0;
      const wrongQuestionIndices: number[] = [];

      quiz.questions.forEach((q, idx) => {
        if (answers[idx] === q.correctIndex) {
          correctCount += 1;
        } else {
          wrongQuestionIndices.push(idx);
        }
      });

      const totalQuestions = quiz.questions.length;
      const score = Math.round((correctCount / totalQuestions) * 100);
      const passed = score >= quiz.passingScore;
      const userName = (profile?.displayName || activeUser.displayName || 'Siswa').slice(0, 100);
      const bestQuizScore = Math.max(existing.bestQuizScore || 0, score);
      const completed = existing.completedMaterialIds || [];
      const downloaded = existing.downloadedMaterialIds || [];
      const effectiveTotal = Math.max(1, totalMaterials || course.materialCount || 1);
      const materialPct = Math.min(100, Math.round((completed.length / effectiveTotal) * 100));
      const progressPercent = Math.max(existing.progressPercent || 0, materialPct);
      const status: EnrollmentStatus =
        passed && completed.length >= effectiveTotal ? 'completed' : existing.status;

      // Update local state immediately so feedback and certificate are instant
      const optimisticAttempt: QuizAttempt = {
        id: `att-${Date.now()}`,
        userId: activeUser.uid,
        userName,
        courseId: course.id,
        quizId: quiz.id,
        instructorId: course.instructorId,
        score,
        passed,
        correctCount,
        totalQuestions,
        durationSeconds,
        answers,
        wrongQuestionIndices,
        createdAtIso: new Date().toISOString(),
      };
      setStudentAttempts((prev) => [optimisticAttempt, ...prev]);
      setStudentEnrollments((prev) =>
        prev.map((e) =>
          e.courseId === course.id
            ? {
                ...e,
                bestQuizScore,
                progressPercent,
                status,
                updatedAtIso: new Date().toISOString(),
              }
            : e
        )
      );

      // Compute enriched certification details (modules, module quizzes, assignments, predicate)
      const courseAssignments = assignmentsByCourse[course.id] || [];
      const completedAssignmentsCount = courseAssignments.filter((a) =>
        assignmentSubmissions.some((s) => s.assignmentId === a.id && s.userId === activeUser.uid)
      ).length;
      const courseModQuizzes = STARTER_MODULE_QUIZZES[course.id] || [];
      const passedModQuizzesCount = courseModQuizzes.filter(
        (mq) => existing.moduleQuizResults?.[mq.id]?.passed
      ).length;
      const completedModuleTitles = Array.from(
        new Set(
          (STARTER_MATERIALS[course.id] || materialsByCourse[course.id] || [])
            .map((m) => m.chapterTitle)
            .filter((t): t is string => Boolean(t))
        )
      );
      const predicate =
        bestQuizScore >= 90
          ? 'Sangat Memuaskan'
          : bestQuizScore >= 80
            ? 'Memuaskan'
            : 'Lulus Kompeten';

      const enrollmentId = `${activeUser.uid}_${course.id}`;
      const existingCert = certificates.find((c) => c.courseId === course.id);
      const canIssueCert = passed && completed.length >= effectiveTotal;

      if (canIssueCert) {
        const ids = existingCert
          ? {
              certificateNumber: existingCert.certificateNumber,
              verificationCode: existingCert.verificationCode,
            }
          : buildCertificateIdentifiers(activeUser.uid, course.id);

        const enrichedCert: CertificateRecord = {
          id: existingCert?.id || enrollmentId,
          certificateNumber: ids.certificateNumber,
          verificationCode: ids.verificationCode,
          userId: activeUser.uid,
          recipientName: userName,
          recipientRole: actualRole,
          department: (profile?.department || '').trim().slice(0, 100),
          courseId: course.id,
          courseTitle: (course.title.trim() || 'Kursus').slice(0, 140),
          courseCategory: (course.category.trim() || 'Umum').slice(0, 60),
          courseLevel: course.level,
          instructorId: course.instructorId,
          instructorName: (course.instructorName.trim() || 'Instruktur').slice(0, 100),
          totalMaterials: effectiveTotal,
          completedMaterials: completed.length,
          bestQuizScore,
          totalAssignments: courseAssignments.length,
          completedAssignments: completedAssignmentsCount,
          totalModuleQuizzes: courseModQuizzes.length,
          passedModuleQuizzes: passedModQuizzesCount,
          predicate,
          completedModuleTitles,
          issuedAtIso: existingCert?.issuedAtIso || new Date().toISOString(),
        };

        setCertificates((prev) => {
          const idx = prev.findIndex((c) => c.courseId === course.id);
          if (idx >= 0) {
            const copy = [...prev];
            copy[idx] = enrichedCert;
            return copy;
          }
          return [enrichedCert, ...prev];
        });

        showToast(
          `Selamat! Anda lulus Ujian Komprehensif Akhir (${score}/100) — Sertifikat Digital PDF & QR "${course.title}" telah diterbitkan!`
        );
      } else if (!passed) {
        showToast(
          `Nilai Ujian Akhir Anda ${score}/100 (KKM ${quiz.passingScore}). Pelajari pembahasan dan coba lagi untuk memperoleh sertifikat.`
        );
      }

      if (!user) {
        return { score, passed, correctCount, totalQuestions, wrongQuestionIndices };
      }

      try {
        await addDoc(collection(db, 'quizAttempts'), {
          userId: activeUser.uid,
          userName,
          courseId: course.id,
          quizId: quiz.id,
          instructorId: course.instructorId,
          score,
          passed,
          correctCount,
          totalQuestions,
          durationSeconds,
          answers,
          wrongQuestionIndices,
          createdAt: serverTimestamp(),
        });

        await updateDoc(doc(db, 'enrollments', enrollmentId), {
          completedMaterialIds: completed,
          downloadedMaterialIds: downloaded,
          bestQuizScore,
          progressPercent,
          status,
          updatedAt: serverTimestamp(),
        });

        if (canIssueCert) {
          const ids = existingCert
            ? {
                certificateNumber: existingCert.certificateNumber,
                verificationCode: existingCert.verificationCode,
              }
            : buildCertificateIdentifiers(activeUser.uid, course.id);
          const certPayload = {
            certificateNumber: ids.certificateNumber,
            verificationCode: ids.verificationCode,
            userId: activeUser.uid,
            recipientName: userName,
            recipientRole: actualRole,
            department: (profile?.department || '').trim().slice(0, 100),
            courseId: course.id,
            courseTitle: (course.title.trim() || 'Kursus').slice(0, 140),
            courseCategory: (course.category.trim() || 'Umum').slice(0, 60),
            courseLevel: course.level,
            instructorId: course.instructorId,
            instructorName: (course.instructorName.trim() || 'Instruktur').slice(0, 100),
            totalMaterials: effectiveTotal,
            completedMaterials: completed.length,
            bestQuizScore,
            totalAssignments: courseAssignments.length,
            completedAssignments: completedAssignmentsCount,
            totalModuleQuizzes: courseModQuizzes.length,
            passedModuleQuizzes: passedModQuizzesCount,
            predicate,
            completedModuleTitles,
            issuedAt: serverTimestamp(),
          };
          await setDoc(doc(db, 'certificates', enrollmentId), certPayload, { merge: true });
          await setDoc(
            doc(db, 'certificateVerifications', ids.verificationCode),
            {
              ...certPayload,
              status: 'valid',
            },
            { merge: true }
          );
        }

        await addDoc(collection(db, 'notifications'), {
          userId: activeUser.uid,
          examId: '',
          title: `Hasil Ujian: ${quiz.title}`,
          body: `Nilai Anda ${score}/100 (${passed ? 'Lulus' : 'Perlu Mengulang'}).`,
          type: 'quiz_result',
          read: false,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Fallback already applied optimistically above
      }

      return { score, passed, correctCount, totalQuestions, wrongQuestionIndices };
    },
    [
      user,
      mockUser,
      profile,
      actualRole,
      studentEnrollments,
      certificates,
      assignmentsByCourse,
      assignmentSubmissions,
      materialsByCourse,
      showToast,
    ]
  );

  const checkoutSubscription = useCallback(
    async (plan: SubscriptionPlan, paymentMethod: PaymentMethod) => {
      if (!user) return;
      const uid = user.uid;
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const subRef = doc(db, 'subscriptions', uid);
      const userRef = doc(db, 'users', uid);

      try {
        const batch = writeBatch(db);
        if (subscription) {
          batch.update(subRef, {
            planId: plan.id,
            planName: plan.name,
            priceMonthly: plan.priceMonthly,
            paymentMethod,
            status: 'active',
            maxCourses: plan.maxCourses,
            expiresAt,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(subRef, {
            userId: uid,
            planId: plan.id,
            planName: plan.name,
            priceMonthly: plan.priceMonthly,
            paymentMethod,
            status: 'active',
            maxCourses: plan.maxCourses,
            expiresAt,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        batch.update(userRef, {
          role: isAdminMaster ? 'admin_master' : 'instruktur',
          subscriptionTier: plan.id,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();

        await addDoc(collection(db, 'subscriptions', uid, 'invoices'), {
          userId: uid,
          invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
          planName: plan.name,
          amount: plan.priceMonthly,
          paymentMethod: paymentMethod.toUpperCase(),
          status: 'paid',
          createdAt: serverTimestamp(),
        });

        await addDoc(collection(db, 'notifications'), {
          userId: uid,
          examId: '',
          title: `Langganan ${plan.name} Aktif`,
          body: `Studio Instruktur terbuka. Anda dapat mengelola hingga ${plan.maxCourses} kursus.`,
          type: 'subscription',
          read: false,
          createdAt: serverTimestamp(),
        });

        showToast(`Paket ${plan.name} berhasil diaktifkan! Studio Instruktur kini terbuka.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `subscriptions/${uid}`);
      }
    },
    [user, subscription, showToast]
  );

  const createInstructorCourse = useCallback(
    async (input: {
      title: string;
      subtitle: string;
      description: string;
      category: string;
      level: 'Dasar' | 'Menengah' | 'Mahir';
      maxQuota: number;
      materialTitle: string;
      materialSummary: string;
      materialContent: string;
      materialContentHtml?: string;
      materialFileType: MaterialFileType;
      materialDeadlineAt?: string;
      materialVideoUrl?: string;
      attachmentUrl?: string;
      attachmentName?: string;
      attachmentMimeType?: string;
      attachmentSizeLabel?: string;
      quizTitle: string;
      questionPrompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      const uid = activeActor.uid;
      const courseId = `course-${Date.now()}`;
      const materialId = `mat-${Date.now()}`;
      const quizId = `quiz-${Date.now()}`;
      const instructorName = (profile?.displayName || activeActor.displayName || 'Instruktur').slice(0, 100);
      const safeQuota = Math.min(5000, Math.max(1, Math.round(input.maxQuota || 40)));

      const thumbnailMap: Record<string, string> = {
        Teknologi: '/src/assets/images/course_web_engineering_1794918362759.jpg',
        Desain: '/src/assets/images/course_uiux_design_1794918360952.jpg',
        Bisnis: '/src/assets/images/course_business_analytics_1794918362482.jpg',
        Sains: '/src/assets/images/course_science_biotech_1794918363562.jpg',
      };

      const ext =
        input.materialFileType === 'PPTX' || input.materialFileType === 'Slide'
          ? 'pptx'
          : input.materialFileType === 'DOCX'
            ? 'docx'
            : input.materialFileType === 'PDF'
              ? 'pdf'
              : input.materialFileType === 'Worksheet'
                ? 'csv'
                : 'md';
      const safeFileName =
        input.attachmentName ||
        `${input.materialTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 40)}.${ext}`;

      if (!user && mockUser) {
        const newCourse: Course = {
          id: courseId,
          title: input.title.trim().slice(0, 140),
          subtitle: input.subtitle.trim().slice(0, 220),
          description: input.description.trim().slice(0, 2000),
          category: input.category.trim().slice(0, 60),
          level: input.level,
          thumbnailUrl: thumbnailMap[input.category] || thumbnailMap.Teknologi,
          instructorId: uid,
          instructorName,
          published: true,
          materialCount: 1,
          maxQuota: safeQuota,
        };
        const newMaterial: Material = {
          id: materialId,
          courseId,
          instructorId: uid,
          title: input.materialTitle.trim().slice(0, 140),
          summary: input.materialSummary.trim().slice(0, 400),
          contentMarkdown: input.materialContent.trim().slice(0, 15000),
          contentHtml: input.materialContentHtml,
          fileName: safeFileName,
          fileType: input.materialFileType,
          fileSizeLabel: input.attachmentSizeLabel || '120 KB',
          orderIndex: 1,
          chapterNumber: 1,
          chapterTitle: '01. Pengenalan & Konsep Dasar',
          durationMinutes: 25,
          videoUrl: input.materialVideoUrl?.trim() || undefined,
          deadlineAt: input.materialDeadlineAt?.trim() || undefined,
          attachmentUrl: input.attachmentUrl,
          attachmentName: input.attachmentName,
          attachmentMimeType: input.attachmentMimeType,
          attachmentSizeLabel: input.attachmentSizeLabel,
        };
        const newQuiz: Quiz = {
          id: quizId,
          courseId,
          instructorId: uid,
          title: input.quizTitle.trim().slice(0, 140),
          description: `Evaluasi pemahaman untuk kursus ${input.title.trim().slice(0, 100)}.`,
          durationMinutes: 10,
          passingScore: 70,
          questions: [
            {
              id: `q-${Date.now()}`,
              prompt: input.questionPrompt.trim(),
              options: input.options.map((o) => o.trim()),
              correctIndex: input.correctIndex,
              explanation: input.explanation.trim(),
            },
          ],
        };
        setCustomCourses((prev) => [newCourse, ...prev]);
        setOwnCourses((prev) => [newCourse, ...prev]);
        setCourseQuotas((prev) => ({
          ...prev,
          [courseId]: {
            courseId,
            instructorId: uid,
            maxQuota: safeQuota,
            enrolledCount: 0,
            updatedAtIso: new Date().toISOString(),
          },
        }));
        setMaterialsByCourse((prev) => ({ ...prev, [courseId]: [newMaterial] }));
        setCustomQuizzes((prev) => [newQuiz, ...prev]);
        showToast(`Kursus "${input.title}" berhasil diterbitkan ke katalog!`);
        return courseId;
      }

      try {
        await setDoc(doc(db, 'courses', courseId), {
          title: input.title.trim().slice(0, 140),
          subtitle: input.subtitle.trim().slice(0, 220),
          description: input.description.trim().slice(0, 2000),
          category: input.category.trim().slice(0, 60),
          level: input.level,
          thumbnailUrl: thumbnailMap[input.category] || thumbnailMap.Teknologi,
          instructorId: uid,
          instructorName,
          published: true,
          materialCount: 1,
          maxQuota: safeQuota,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await setDoc(doc(db, 'courseQuotas', courseId), {
          courseId,
          instructorId: uid,
          maxQuota: safeQuota,
          enrolledCount: 0,
          updatedAt: serverTimestamp(),
        });

        const ext =
          input.materialFileType === 'PDF'
            ? 'pdf'
            : input.materialFileType === 'Worksheet'
              ? 'csv'
              : 'md';
        const safeFileName = `${input.materialTitle
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 40)}.${ext}`;

        const materialPayload: Record<string, unknown> = {
          courseId,
          instructorId: uid,
          title: input.materialTitle.trim().slice(0, 140),
          summary: input.materialSummary.trim().slice(0, 400),
          contentMarkdown: input.materialContent.trim().slice(0, 15000),
          fileName: safeFileName,
          fileType: input.materialFileType,
          fileSizeLabel: '120 KB',
          orderIndex: 1,
          chapterNumber: 1,
          chapterTitle: '01. Pengenalan & Konsep Dasar',
          durationMinutes: 25,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (input.materialDeadlineAt && input.materialDeadlineAt.trim()) {
          materialPayload.deadlineAt = input.materialDeadlineAt.trim().slice(0, 64);
        }

        await setDoc(doc(db, 'courses', courseId, 'materials', materialId), materialPayload);

        await setDoc(doc(db, 'quizzes', quizId), {
          courseId,
          instructorId: uid,
          title: input.quizTitle.trim().slice(0, 140),
          description: `Evaluasi pemahaman untuk kursus ${input.title.trim().slice(0, 100)}.`,
          durationMinutes: 10,
          passingScore: 70,
          questions: [
            {
              id: `q-${Date.now()}`,
              prompt: input.questionPrompt.trim(),
              options: input.options.map((o) => o.trim()),
              correctIndex: input.correctIndex,
              explanation: input.explanation.trim(),
            },
          ],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        showToast(`Kursus "${input.title}" berhasil diterbitkan ke katalog!`);
        return courseId;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}`);
      }
    },
    [user, mockUser, profile, showToast]
  );

  const addCourseMaterial = useCallback(
    async (
      course: Course,
      input: {
        title: string;
        summary: string;
        contentMarkdown: string;
        contentHtml?: string;
        fileType: MaterialFileType;
        durationMinutes: number;
        deadlineAt?: string;
        videoUrl?: string;
        chapterNumber?: number;
        chapterTitle?: string;
        attachmentUrl?: string;
        attachmentName?: string;
        attachmentMimeType?: string;
        attachmentSizeLabel?: string;
      }
    ) => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      const canManageStarter =
        (actualRole === 'dosen' || actualRole === 'instruktur') &&
        (STARTER_INSTRUCTOR_IDS as readonly string[]).includes(course.instructorId);
      if (!isAdminMaster && course.instructorId !== activeActor.uid && !canManageStarter) {
        showToast('Anda tidak memiliki izin menambah modul di kelas ini.');
        return false;
      }

      const existingMats = materialsByCourse[course.id] || [];
      const nextOrder = Math.min(
        200,
        Math.max(existingMats.length, course.materialCount || 0) + 1
      );
      const materialId = `mat-${Date.now()}`;
      const ext =
        input.fileType === 'PPTX' || input.fileType === 'Slide'
          ? 'pptx'
          : input.fileType === 'DOCX'
            ? 'docx'
            : input.fileType === 'PDF'
              ? 'pdf'
              : input.fileType === 'Worksheet'
                ? 'csv'
                : 'md';
      const safeFileName =
        input.attachmentName ||
        `${input.title
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .slice(0, 40)}.${ext}`;

      if (!user && mockUser) {
        const newMat: Material = {
          id: materialId,
          courseId: course.id,
          instructorId: activeActor.uid,
          title: input.title.trim().slice(0, 140),
          summary: input.summary.trim().slice(0, 400),
          contentMarkdown: input.contentMarkdown.trim().slice(0, 15000),
          contentHtml: input.contentHtml,
          fileName: safeFileName,
          fileType: input.fileType,
          fileSizeLabel: input.attachmentSizeLabel || '140 KB',
          orderIndex: nextOrder,
          chapterNumber: input.chapterNumber,
          chapterTitle: input.chapterTitle?.trim() || undefined,
          durationMinutes: Math.max(1, Math.min(600, input.durationMinutes)),
          videoUrl: input.videoUrl?.trim() || undefined,
          deadlineAt: input.deadlineAt?.trim() || undefined,
          attachmentUrl: input.attachmentUrl,
          attachmentName: input.attachmentName,
          attachmentMimeType: input.attachmentMimeType,
          attachmentSizeLabel: input.attachmentSizeLabel,
        };
        setMaterialsByCourse((prev) => ({
          ...prev,
          [course.id]: [...(prev[course.id] || []), newMat],
        }));
        setCustomCourses((prev) =>
          prev.map((c) => (c.id === course.id ? { ...c, materialCount: nextOrder } : c))
        );
        setOwnCourses((prev) =>
          prev.map((c) => (c.id === course.id ? { ...c, materialCount: nextOrder } : c))
        );
        showToast(`Materi #${nextOrder} "${input.title}" berhasil ditambahkan ke "${course.title}".`);
        return true;
      }

      const matPayload: Record<string, unknown> = {
        courseId: course.id,
        instructorId: activeActor.uid,
        title: input.title.trim().slice(0, 140),
        summary: input.summary.trim().slice(0, 400),
        contentMarkdown: input.contentMarkdown.trim().slice(0, 15000),
        fileName: safeFileName,
        fileType: input.fileType,
        fileSizeLabel: '140 KB',
        orderIndex: nextOrder,
        durationMinutes: Math.max(1, Math.min(600, input.durationMinutes)),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (input.videoUrl && input.videoUrl.trim()) {
        matPayload.videoUrl = input.videoUrl.trim().slice(0, 500);
      }
      if (input.chapterNumber !== undefined) {
        matPayload.chapterNumber = input.chapterNumber;
      }
      if (input.chapterTitle && input.chapterTitle.trim()) {
        matPayload.chapterTitle = input.chapterTitle.trim().slice(0, 140);
      }
      if (input.deadlineAt && input.deadlineAt.trim()) {
        matPayload.deadlineAt = input.deadlineAt.trim().slice(0, 64);
      }

      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'courses', course.id, 'materials', materialId), matPayload);
        batch.update(doc(db, 'courses', course.id), {
          materialCount: nextOrder,
          updatedAt: serverTimestamp(),
        });
        await batch.commit();
        showToast(`Modul #${nextOrder} berhasil ditambahkan ke "${course.title}".`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `courses/${course.id}/materials`);
        return false;
      }
    },
    [user, mockUser, isAdminMaster, materialsByCourse, showToast]
  );

  const updateCourse = useCallback(
    async (
      courseId: string,
      updates: {
        title?: string;
        subtitle?: string;
        description?: string;
        category?: string;
        level?: 'Dasar' | 'Menengah' | 'Mahir';
        maxQuota?: number;
      }
    ) => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      if (!user && mockUser) {
        const applyUpdates = (list: Course[]) =>
          list.map((c) =>
            c.id === courseId
              ? {
                  ...c,
                  title: updates.title ? updates.title.trim().slice(0, 140) : c.title,
                  subtitle: updates.subtitle ? updates.subtitle.trim().slice(0, 220) : c.subtitle,
                  description: updates.description ? updates.description.trim().slice(0, 2000) : c.description,
                  category: updates.category ? updates.category.trim().slice(0, 50) : c.category,
                  level: updates.level || c.level,
                  maxQuota:
                    typeof updates.maxQuota === 'number'
                      ? Math.max(5, Math.min(500, updates.maxQuota))
                      : c.maxQuota,
                }
              : c
          );
        setCustomCourses(applyUpdates);
        setOwnCourses(applyUpdates);
        showToast('Data kursus berhasil diperbarui!');
        return true;
      }
      try {
        const payload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updates.title) payload.title = updates.title.trim().slice(0, 140);
        if (updates.subtitle) payload.subtitle = updates.subtitle.trim().slice(0, 220);
        if (updates.description) payload.description = updates.description.trim().slice(0, 2000);
        if (updates.category) payload.category = updates.category.trim().slice(0, 50);
        if (updates.level) payload.level = updates.level;
        if (typeof updates.maxQuota === 'number') {
          payload.maxQuota = Math.max(5, Math.min(500, updates.maxQuota));
        }

        await updateDoc(doc(db, 'courses', courseId), payload);
        showToast('Data kursus berhasil diperbarui!');
        return true;
      } catch (err) {
        showToast('Gagal memperbarui kursus. Pastikan Anda memiliki izin.');
        return false;
      }
    },
    [user, showToast]
  );

  const deleteCourse = useCallback(
    async (courseId: string) => {
      if (!user && mockUser) {
        setCustomCourses((prev) => prev.filter((c) => c.id !== courseId));
        setOwnCourses((prev) => prev.filter((c) => c.id !== courseId));
        showToast('Kursus berhasil dihapus.');
        return true;
      }
      if (!user) return false;
      try {
        await deleteDoc(doc(db, 'courses', courseId));
        showToast('Kursus berhasil dihapus.');
        return true;
      } catch (err) {
        showToast('Gagal menghapus kursus.');
        return false;
      }
    },
    [user, showToast]
  );

  const updateMaterial = useCallback(
    async (
      courseId: string,
      materialId: string,
      updates: {
        title?: string;
        summary?: string;
        contentMarkdown?: string;
        contentHtml?: string;
        videoUrl?: string;
        fileType?: MaterialFileType;
        durationMinutes?: number;
        deadlineAt?: string;
        chapterNumber?: number;
        chapterTitle?: string;
        attachmentUrl?: string;
        attachmentName?: string;
        attachmentMimeType?: string;
        attachmentSizeLabel?: string;
      }
    ) => {
      if (!user && mockUser) {
        setMaterialsByCourse((prev) => ({
          ...prev,
          [courseId]: (prev[courseId] || []).map((m) =>
            m.id === materialId
              ? {
                  ...m,
                  title: updates.title ? updates.title.trim().slice(0, 140) : m.title,
                  summary: updates.summary ? updates.summary.trim().slice(0, 400) : m.summary,
                  contentMarkdown: updates.contentMarkdown
                    ? updates.contentMarkdown.trim().slice(0, 15000)
                    : m.contentMarkdown,
                  contentHtml: updates.contentHtml !== undefined ? updates.contentHtml : m.contentHtml,
                  videoUrl: updates.videoUrl !== undefined ? updates.videoUrl.trim() : m.videoUrl,
                  fileType: updates.fileType || m.fileType,
                  durationMinutes: updates.durationMinutes
                    ? Math.max(1, Math.min(600, updates.durationMinutes))
                    : m.durationMinutes,
                  deadlineAt: updates.deadlineAt !== undefined ? updates.deadlineAt : m.deadlineAt,
                  chapterNumber:
                    updates.chapterNumber !== undefined ? updates.chapterNumber : m.chapterNumber,
                  chapterTitle:
                    updates.chapterTitle !== undefined
                      ? updates.chapterTitle.trim().slice(0, 140) || undefined
                      : m.chapterTitle,
                  attachmentUrl: updates.attachmentUrl !== undefined ? updates.attachmentUrl : m.attachmentUrl,
                  attachmentName: updates.attachmentName !== undefined ? updates.attachmentName : m.attachmentName,
                  attachmentMimeType:
                    updates.attachmentMimeType !== undefined ? updates.attachmentMimeType : m.attachmentMimeType,
                  attachmentSizeLabel:
                    updates.attachmentSizeLabel !== undefined ? updates.attachmentSizeLabel : m.attachmentSizeLabel,
                }
              : m
          ),
        }));
        showToast('Modul materi berhasil diperbarui!');
        return true;
      }
      if (!user) return false;
      try {
        const payload: Record<string, unknown> = {
          updatedAt: serverTimestamp(),
        };
        if (updates.title) payload.title = updates.title.trim().slice(0, 140);
        if (updates.summary) payload.summary = updates.summary.trim().slice(0, 400);
        if (updates.contentMarkdown) payload.contentMarkdown = updates.contentMarkdown.trim().slice(0, 15000);
        if (updates.videoUrl !== undefined) payload.videoUrl = updates.videoUrl.trim().slice(0, 500);
        if (updates.fileType) payload.fileType = updates.fileType;
        if (updates.chapterNumber !== undefined) payload.chapterNumber = updates.chapterNumber;
        if (updates.chapterTitle !== undefined) {
          payload.chapterTitle = updates.chapterTitle.trim().slice(0, 140);
        }
        if (updates.durationMinutes) {
          payload.durationMinutes = Math.max(1, Math.min(600, updates.durationMinutes));
        }
        if (updates.deadlineAt !== undefined) {
          payload.deadlineAt = updates.deadlineAt ? updates.deadlineAt.trim().slice(0, 64) : '';
        }

        await updateDoc(doc(db, 'courses', courseId, 'materials', materialId), payload);
        showToast('Modul materi berhasil diperbarui!');
        return true;
      } catch (err) {
        showToast('Gagal memperbarui modul materi.');
        return false;
      }
    },
    [user, showToast]
  );

  const deleteMaterial = useCallback(
    async (courseId: string, materialId: string) => {
      if (!user && mockUser) {
        setMaterialsByCourse((prev) => ({
          ...prev,
          [courseId]: (prev[courseId] || []).filter((m) => m.id !== materialId),
        }));
        showToast('Modul materi berhasil dihapus.');
        return true;
      }
      if (!user) return false;
      try {
        await deleteDoc(doc(db, 'courses', courseId, 'materials', materialId));
        showToast('Modul materi berhasil dihapus.');
        return true;
      } catch (err) {
        showToast('Gagal menghapus modul materi.');
        return false;
      }
    },
    [user, showToast]
  );

  const addQuizQuestion = useCallback(
    async (quizId: string, question: Omit<QuizQuestion, 'id'>) => {
      if (!user && mockUser) {
        const targetQuiz = Object.values(allQuizzesByCourse).find((q) => q.id === quizId);
        if (!targetQuiz) return false;
        const newQ: QuizQuestion = {
          id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          prompt: question.prompt.trim(),
          options: question.options.map((o) => o.trim()),
          correctIndex: question.correctIndex,
          explanation: question.explanation.trim(),
        };
        setCustomQuizzes((prev) => {
          const exists = prev.some((q) => q.id === quizId);
          if (exists) {
            return prev.map((q) =>
              q.id === quizId ? { ...q, questions: [...q.questions, newQ] } : q
            );
          }
          return [{ ...targetQuiz, questions: [...targetQuiz.questions, newQ] }, ...prev];
        });
        showToast('Soal kuis baru berhasil ditambahkan!');
        return true;
      }
      if (!user) return false;
      try {
        const quizRef = doc(db, 'quizzes', quizId);
        const snap = await getDoc(quizRef);
        if (!snap.exists()) return false;
        const currentData = snap.data() as Quiz;
        const newQuestions = [
          ...(currentData.questions || []),
          {
            id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            prompt: question.prompt.trim(),
            options: question.options.map((o) => o.trim()),
            correctIndex: question.correctIndex,
            explanation: question.explanation.trim(),
          },
        ];
        await updateDoc(quizRef, {
          questions: newQuestions,
          updatedAt: serverTimestamp(),
        });
        showToast('Soal kuis baru berhasil ditambahkan!');
        return true;
      } catch (err) {
        showToast('Gagal menambahkan soal kuis.');
        return false;
      }
    },
    [user, mockUser, allQuizzesByCourse, showToast]
  );

  const deleteQuizQuestion = useCallback(
    async (quizId: string, questionId: string) => {
      if (!user && mockUser) {
        const targetQuiz = Object.values(allQuizzesByCourse).find((q) => q.id === quizId);
        if (!targetQuiz) return false;
        if (targetQuiz.questions.length <= 1) {
          showToast('Kuis harus memiliki minimal 1 butir soal evaluasi.');
          return false;
        }
        const filtered = targetQuiz.questions.filter((q) => q.id !== questionId);
        setCustomQuizzes((prev) => {
          const exists = prev.some((q) => q.id === quizId);
          if (exists) {
            return prev.map((q) => (q.id === quizId ? { ...q, questions: filtered } : q));
          }
          return [{ ...targetQuiz, questions: filtered }, ...prev];
        });
        showToast('Soal kuis berhasil dihapus.');
        return true;
      }
      if (!user) return false;
      try {
        const quizRef = doc(db, 'quizzes', quizId);
        const snap = await getDoc(quizRef);
        if (!snap.exists()) return false;
        const currentData = snap.data() as Quiz;
        if ((currentData.questions || []).length <= 1) {
          showToast('Kuis harus memiliki minimal 1 butir soal evaluasi.');
          return false;
        }
        const filtered = currentData.questions.filter((q) => q.id !== questionId);
        await updateDoc(quizRef, {
          questions: filtered,
          updatedAt: serverTimestamp(),
        });
        showToast('Soal kuis berhasil dihapus.');
        return true;
      } catch (err) {
        showToast('Gagal menghapus soal kuis.');
        return false;
      }
    },
    [user, mockUser, allQuizzesByCourse, showToast]
  );

  const createCourseAssignment = useCallback(
    async (
      courseId: string,
      input: {
        title: string;
        description: string;
        dueDateIso: string;
        maxScore: number;
        submissionFormat: 'link_or_file' | 'pitch_deck' | 'code_repo';
      }
    ) => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      const newAsg: Assignment = {
        id: `asg-${Date.now()}`,
        courseId,
        instructorId: activeActor.uid,
        title: input.title.trim().slice(0, 140),
        description: input.description.trim().slice(0, 1000),
        dueDateIso: input.dueDateIso,
        maxScore: Math.min(100, Math.max(10, input.maxScore)),
        submissionFormat: input.submissionFormat,
        createdAtIso: new Date().toISOString(),
      };
      setAssignmentsByCourse((prev) => ({
        ...prev,
        [courseId]: [...(prev[courseId] || []), newAsg],
      }));
      showToast('Penugasan proyek praktik baru berhasil diterbitkan!');
      return true;
    },
    [user, mockUser, showToast]
  );

  const submitAssignment = useCallback(
    async (courseId: string, assignmentId: string, workUrl: string, notes: string) => {
      const activeUser = user || mockUser;
      if (!activeUser) {
        showToast('Silakan masuk terlebih dahulu untuk mengumpulkan tugas.');
        return false;
      }
      const existingIdx = assignmentSubmissions.findIndex(
        (s) => s.assignmentId === assignmentId && s.userId === activeUser.uid
      );
      const submission: AssignmentSubmission = {
        id: existingIdx >= 0 ? assignmentSubmissions[existingIdx].id : `sub-${Date.now()}`,
        assignmentId,
        courseId,
        userId: activeUser.uid,
        userName: profile?.displayName || activeUser.displayName || activeUser.email || 'Mahasiswa',
        userEmail: activeUser.email || undefined,
        workUrl: workUrl.trim(),
        notes: notes.trim(),
        submittedAtIso: new Date().toISOString(),
        status: 'submitted',
      };
      setAssignmentSubmissions((prev) => {
        if (existingIdx >= 0) {
          const next = [...prev];
          next[existingIdx] = submission;
          return next;
        }
        return [submission, ...prev];
      });
      showToast('Tugas proyek praktik berhasil dikumpulkan!');
      return true;
    },
    [user, mockUser, profile, assignmentSubmissions, showToast]
  );

  const gradeAssignment = useCallback(
    async (
      submissionId: string,
      score: number,
      feedback: string,
      status: 'reviewed' | 'needs_revision' = 'reviewed'
    ) => {
      if (!user && !mockUser) return false;
      setAssignmentSubmissions((prev) =>
        prev.map((sub) => {
          if (sub.id !== submissionId) return sub;
          return {
            ...sub,
            score: Math.min(100, Math.max(0, score)),
            feedback: feedback.trim(),
            status,
            gradedAtIso: new Date().toISOString(),
            gradedBy: profile?.displayName || 'Dosen/Instruktur',
          };
        })
      );
      showToast('Nilai dan umpan balik tugas berhasil disimpan!');
      return true;
    },
    [user, mockUser, profile, showToast]
  );

  const askAiMentor = useCallback(
    async (params: {
      question: string;
      courseTitle?: string;
      materialTitle?: string;
      materialSummary?: string;
      history?: Array<{ sender: 'user' | 'assistant'; text: string }>;
    }) => {
      try {
        const resp = await fetch('/api/v1/ai/ask-mentor', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await resp.json();
        if (data.success && data.answer) {
          return {
            success: true,
            answer: data.answer as string,
            provider: data.provider as string,
          };
        }
        return {
          success: false,
          answer: data.message || 'Maaf, Mentor AI sedang sibuk. Silakan coba kembali nanti.',
        };
      } catch {
        return {
          success: false,
          answer: 'Koneksi ke Mentor AI terganggu. Silakan periksa jaringan Anda.',
        };
      }
    },
    []
  );

  const generateAiQuiz = useCallback(
    async (params: { materialTitle: string; materialContent: string; count?: number }) => {
      try {
        const resp = await fetch('/api/v1/ai/generate-quiz', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(params),
        });
        const data = await resp.json();
        if (data.success && Array.isArray(data.questions)) {
          return { success: true, questions: data.questions as AiGeneratedQuestion[] };
        }
        return { success: false, questions: [] };
      } catch {
        return { success: false, questions: [] };
      }
    },
    []
  );

  const createExamSchedule = useCallback(
    async (input: {
      courseId: string;
      courseTitle: string;
      title: string;
      scheduledAt: string;
      durationMinutes: number;
    }) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      if (!user && mockUser) {
        const newExam: ExamSchedule = {
          id: `exam-${Date.now()}`,
          courseId: input.courseId,
          courseTitle: input.courseTitle.slice(0, 140),
          instructorId: activeActor.uid,
          title: input.title.trim().slice(0, 140),
          scheduledAt: input.scheduledAt,
          durationMinutes: input.durationMinutes,
        };
        setCustomExams((prev) => [newExam, ...prev]);
        showToast(`Jadwal ujian "${input.title}" berhasil dipublikasikan.`);
        return;
      }
      try {
        await addDoc(collection(db, 'examSchedules'), {
          courseId: input.courseId,
          courseTitle: input.courseTitle.slice(0, 140),
          instructorId: activeActor.uid,
          title: input.title.trim().slice(0, 140),
          scheduledAt: input.scheduledAt,
          durationMinutes: input.durationMinutes,
          createdAt: serverTimestamp(),
        });
        showToast(`Jadwal ujian "${input.title}" berhasil dipublikasikan.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'examSchedules');
      }
    },
    [user, mockUser, showToast]
  );

  const createEventSession = useCallback(
    async (input: {
      title: string;
      description: string;
      category: EventCategory;
      platform?: MeetingPlatform;
      courseId: string;
      courseTitle: string;
      facilitatorName: string;
      meetUrl: string;
      scheduledAt: string;
      durationMinutes: number;
      capacity: number;
    }): Promise<boolean> => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      const cleanUrl = input.meetUrl.trim();
      if (!/^https:\/\/.+/.test(cleanUrl)) {
        showToast('Tautan Zoom / Google Meet harus diawali dengan https:// (mis. https://meet.google.com/... atau https://zoom.us/j/...).');
        return false;
      }
      const platform = detectMeetingPlatform(cleanUrl, input.platform);
      const eventId = `evt-${Date.now()}`;
      const hostName = (profile?.displayName || activeActor.displayName || 'Pengajar').slice(0, 100);
      if (!user && mockUser) {
        const newEv: EventItem = {
          id: eventId,
          title: input.title.trim().slice(0, 140),
          description: input.description.trim().slice(0, 1000),
          category: input.category,
          platform,
          isMandatory: (input.courseId || 'general') !== 'general',
          courseId: (input.courseId || 'general').slice(0, 128),
          courseTitle: (input.courseTitle || 'Program Umum LIK Academy').slice(0, 140),
          hostId: activeActor.uid,
          hostName,
          facilitatorName: (input.facilitatorName.trim() || hostName).slice(0, 100),
          meetUrl: cleanUrl.slice(0, 500),
          scheduledAt: input.scheduledAt.slice(0, 64),
          durationMinutes: Math.max(10, Math.min(480, input.durationMinutes)),
          capacity: Math.max(1, Math.min(5000, input.capacity)),
        };
        setCustomEvents((prev) => [newEv, ...prev]);
        showToast(`Sesi ${platform} "${input.title}" berhasil dibuat (peserta mata kuliah otomatis terdaftar).`);
        return true;
      }
      try {
        await setDoc(doc(db, 'events', eventId), {
          title: input.title.trim().slice(0, 140),
          description: input.description.trim().slice(0, 1000),
          category: input.category,
          platform,
          isMandatory: (input.courseId || 'general') !== 'general',
          courseId: (input.courseId || 'general').slice(0, 128),
          courseTitle: (input.courseTitle || 'Program Umum LIK Academy').slice(0, 140),
          hostId: activeActor.uid,
          hostName,
          facilitatorName: (input.facilitatorName.trim() || hostName).slice(0, 100),
          meetUrl: cleanUrl.slice(0, 500),
          scheduledAt: input.scheduledAt.slice(0, 64),
          durationMinutes: Math.max(10, Math.min(480, input.durationMinutes)),
          capacity: Math.max(1, Math.min(5000, input.capacity)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Sesi ${platform} "${input.title}" berhasil dipublikasikan.`);
        return true;
      } catch {
        // Fallback for local mock accounts
        const newEv: EventItem = {
          id: eventId,
          title: input.title.trim().slice(0, 140),
          description: input.description.trim().slice(0, 1000),
          category: input.category,
          platform,
          isMandatory: (input.courseId || 'general') !== 'general',
          courseId: (input.courseId || 'general').slice(0, 128),
          courseTitle: (input.courseTitle || 'Program Umum LIK Academy').slice(0, 140),
          hostId: activeActor.uid,
          hostName,
          facilitatorName: (input.facilitatorName.trim() || hostName).slice(0, 100),
          meetUrl: cleanUrl.slice(0, 500),
          scheduledAt: input.scheduledAt.slice(0, 64),
          durationMinutes: Math.max(10, Math.min(480, input.durationMinutes)),
          capacity: Math.max(1, Math.min(5000, input.capacity)),
        };
        setCustomEvents((prev) => [newEv, ...prev]);
        showToast(`Sesi ${platform} "${input.title}" berhasil dibuat.`);
        return true;
      }
    },
    [user, mockUser, profile, showToast]
  );

  const newsArticles = useMemo(() => {
    return [...customNewsArticles].sort((a, b) => {
      if (Boolean(a.pinned) !== Boolean(b.pinned)) {
        return a.pinned ? -1 : 1;
      }
      return b.publishedAtIso.localeCompare(a.publishedAtIso);
    });
  }, [customNewsArticles]);

  const createNewsArticle = useCallback(
    async (input: {
      title: string;
      category: NewsCategory;
      summary: string;
      contentHtml: string;
      imageUrl?: string;
      imageName?: string;
      winnerNames?: string;
      achievementLabel?: string;
      pinned?: boolean;
    }): Promise<boolean> => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      const cleanTitle = input.title.trim().slice(0, 160);
      if (!cleanTitle) {
        showToast('Judul artikel tidak boleh kosong.');
        return false;
      }
      const nowIso = new Date().toISOString();
      const authorName = (
        profile?.displayName ||
        mockProfile?.displayName ||
        activeActor.displayName ||
        'Admin LIK ITG'
      ).slice(0, 100);
      const articleId = `news-${Date.now()}`;
      const articleData: NewsArticle = {
        id: articleId,
        title: cleanTitle,
        category: input.category,
        summary: input.summary.trim().slice(0, 260) || cleanTitle,
        contentHtml: input.contentHtml.trim() || `<p>${cleanTitle}</p>`,
        imageUrl: input.imageUrl?.trim() || undefined,
        winnerNames: input.winnerNames?.trim().slice(0, 180) || undefined,
        achievementLabel: input.achievementLabel?.trim().slice(0, 80) || undefined,
        authorId: activeActor.uid,
        authorName,
        pinned: Boolean(input.pinned),
        publishedAtIso: nowIso,
        updatedAtIso: nowIso,
      };

      setCustomNewsArticles((prev) => [articleData, ...prev]);

      if (!user && mockUser) {
        showToast(`Artikel "${cleanTitle}" berhasil diterbitkan.`);
        return true;
      }
      try {
        await setDoc(doc(db, 'newsArticles', articleId), {
          ...articleData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Artikel "${cleanTitle}" berhasil diterbitkan.`);
        return true;
      } catch {
        showToast(`Artikel "${cleanTitle}" disimpan lokal.`);
        return true;
      }
    },
    [user, mockUser, profile, mockProfile, showToast]
  );

  const updateNewsArticle = useCallback(
    async (
      articleId: string,
      updates: {
        title: string;
        category: NewsCategory;
        summary: string;
        contentHtml: string;
        imageUrl?: string;
        imageName?: string;
        winnerNames?: string;
        achievementLabel?: string;
        pinned?: boolean;
      }
    ): Promise<boolean> => {
      const cleanTitle = updates.title.trim().slice(0, 160);
      if (!cleanTitle) {
        showToast('Judul artikel tidak boleh kosong.');
        return false;
      }
      const nowIso = new Date().toISOString();
      let updatedTarget: NewsArticle | null = null;
      setCustomNewsArticles((prev) =>
        prev.map((item): NewsArticle => {
          if (item.id !== articleId) return item;
          const nextItem: NewsArticle = {
            ...item,
            title: cleanTitle,
            category: updates.category,
            summary: updates.summary.trim().slice(0, 260) || cleanTitle,
            contentHtml: updates.contentHtml.trim() || `<p>${cleanTitle}</p>`,
            imageUrl: updates.imageUrl?.trim() || undefined,
            winnerNames: updates.winnerNames?.trim().slice(0, 180) || undefined,
            achievementLabel: updates.achievementLabel?.trim().slice(0, 80) || undefined,
            pinned: Boolean(updates.pinned),
            updatedAtIso: nowIso,
          };
          updatedTarget = nextItem;
          return nextItem;
        })
      );

      if (!user && mockUser) {
        showToast(`Artikel "${cleanTitle}" diperbarui.`);
        return true;
      }
      try {
        if (updatedTarget) {
          await setDoc(
            doc(db, 'newsArticles', articleId),
            {
              ...(updatedTarget as NewsArticle),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
        showToast(`Artikel "${cleanTitle}" diperbarui.`);
        return true;
      } catch {
        showToast(`Artikel "${cleanTitle}" diperbarui secara lokal.`);
        return true;
      }
    },
    [user, mockUser, showToast]
  );

  const togglePinNewsArticle = useCallback(
    async (articleId: string) => {
      const target = customNewsArticles.find((a) => a.id === articleId);
      if (!target) return;
      const nextPinned = !target.pinned;
      await updateNewsArticle(articleId, {
        title: target.title,
        category: target.category,
        summary: target.summary,
        contentHtml: target.contentHtml,
        imageUrl: target.imageUrl,
        winnerNames: target.winnerNames,
        achievementLabel: target.achievementLabel,
        pinned: nextPinned,
      });
    },
    [customNewsArticles, updateNewsArticle]
  );

  const deleteNewsArticle = useCallback(
    async (articleId: string): Promise<boolean> => {
      setCustomNewsArticles((prev) => prev.filter((item) => item.id !== articleId));
      if (!user && mockUser) {
        showToast('Artikel dihapus.');
        return true;
      }
      try {
        await deleteDoc(doc(db, 'newsArticles', articleId));
        showToast('Artikel dihapus.');
        return true;
      } catch {
        showToast('Artikel dihapus dari daftar lokal.');
        return true;
      }
    },
    [user, mockUser, showToast]
  );

  const markEventAttending = useCallback(
    async (event: EventItem) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      const regId = `${activeActor.uid}_${event.id}`;
      const existing = effectiveUserEventRegs.find((r) => r.eventId === event.id);
      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(event.hostId)
        ? event.hostId
        : 'starter-host';
      const userName = (profile?.displayName || activeActor.displayName || 'Pembelajar').slice(0, 100);
      const platform = detectMeetingPlatform(event.meetUrl, event.platform);
      const attendanceSource: AttendanceSource =
        platform === 'Zoom' ? 'auto_zoom_join' : 'auto_meet_join';
      const nowIso = new Date().toISOString();

      const updatedRecord: EventRegistration = {
        id: regId,
        userId: activeActor.uid,
        userName,
        eventId: event.id,
        courseId: event.courseId,
        hostId: cleanHostId,
        eventTitle: event.title.slice(0, 140),
        status: 'attending',
        attendanceSource,
        joinedAtIso: existing?.joinedAtIso || nowIso,
        syncedAtIso: nowIso,
        feedbackRating: existing?.feedbackRating || 0,
        feedbackComment: existing?.feedbackComment || '',
        registeredAtIso: existing?.registeredAtIso || nowIso,
        updatedAtIso: nowIso,
      };

      const applyLocalAttendance = () => {
        setUserEventRegs((prev) => [updatedRecord, ...prev.filter((r) => r.eventId !== event.id)]);
        setHostEventRegs((prev) => [
          updatedRecord,
          ...prev.filter((r) => !(r.eventId === event.id && r.userId === activeActor.uid)),
        ]);
      };

      if (!user && mockUser) {
        applyLocalAttendance();
        showToast(`Absensi otomatis tercatat (Hadir via ${platform}) · Membuka "${event.title}".`);
        return;
      }
      try {
        await setDoc(
          doc(db, 'eventRegistrations', regId),
          {
            userId: activeActor.uid,
            userName,
            eventId: event.id,
            courseId: event.courseId,
            hostId: cleanHostId,
            eventTitle: event.title.slice(0, 140),
            status: 'attending',
            attendanceSource,
            joinedAtIso: existing?.joinedAtIso || nowIso,
            syncedAtIso: nowIso,
            feedbackRating: existing?.feedbackRating || 0,
            feedbackComment: existing?.feedbackComment || '',
            registeredAt: existing ? undefined : serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        applyLocalAttendance();
        showToast(`Absensi otomatis tercatat (Hadir via ${platform}) · Membuka "${event.title}".`);
      } catch {
        applyLocalAttendance();
        showToast(`Absensi otomatis tercatat (Hadir via ${platform}) · Membuka "${event.title}".`);
      }
    },
    [user, mockUser, profile, effectiveUserEventRegs, showToast]
  );

  const updateEventAttendanceStatus = useCallback(
    async (params: {
      event: EventItem;
      userId: string;
      userName: string;
      status: EventAttendanceStatus;
    }): Promise<boolean> => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      const canManage =
        isAdminMaster || actualRole === 'dosen' || actualRole === 'instruktur';
      if (!canManage) {
        showToast('Hanya Dosen atau Instruktur yang dapat mengubah status absensi.');
        return false;
      }

      const { event, userId, userName, status } = params;
      const regId = `${userId}_${event.id}`;
      const existing = allHostEventRegistrations.find(
        (r) => r.eventId === event.id && r.userId === userId
      );
      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(event.hostId)
        ? event.hostId
        : 'starter-host';
      const nowIso = new Date().toISOString();

      const nextReg: EventRegistration = {
        id: existing?.id || regId,
        userId,
        userName: userName.slice(0, 100),
        eventId: event.id,
        courseId: event.courseId,
        hostId: cleanHostId,
        eventTitle: event.title.slice(0, 140),
        status,
        attendanceSource: 'manual_instructor',
        joinedAtIso:
          status === 'attending' ? existing?.joinedAtIso || nowIso : existing?.joinedAtIso,
        syncedAtIso: nowIso,
        feedbackRating: existing?.feedbackRating || 0,
        feedbackComment: existing?.feedbackComment || '',
        registeredAtIso: existing?.registeredAtIso || nowIso,
        updatedAtIso: nowIso,
      };

      const applyLocal = () => {
        setHostEventRegs((prev) => [
          nextReg,
          ...prev.filter((r) => !(r.eventId === event.id && r.userId === userId)),
        ]);
        if (activeActor.uid === userId) {
          setUserEventRegs((prev) => [nextReg, ...prev.filter((r) => r.eventId !== event.id)]);
        }
      };

      if (!user && mockUser) {
        applyLocal();
        const label =
          status === 'attending'
            ? 'Hadir'
            : status === 'absent'
              ? 'Tidak Hadir'
              : 'Terdaftar (Wajib)';
        showToast(`Status absensi ${userName} diperbarui menjadi ${label}.`);
        return true;
      }

      try {
        await setDoc(
          doc(db, 'eventRegistrations', regId),
          {
            userId,
            userName: userName.slice(0, 100),
            eventId: event.id,
            courseId: event.courseId,
            hostId: cleanHostId,
            eventTitle: event.title.slice(0, 140),
            status,
            attendanceSource: 'manual_instructor',
            joinedAtIso: nextReg.joinedAtIso || null,
            syncedAtIso: nowIso,
            feedbackRating: nextReg.feedbackRating,
            feedbackComment: nextReg.feedbackComment,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        applyLocal();
        showToast(`Status absensi ${userName} berhasil diperbarui.`);
        return true;
      } catch {
        applyLocal();
        showToast(`Status absensi ${userName} diperbarui.`);
        return true;
      }
    },
    [user, mockUser, isAdminMaster, actualRole, allHostEventRegistrations, showToast]
  );

  const syncSessionAttendance = useCallback(
    async (event: EventItem): Promise<boolean> => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      const canManage =
        isAdminMaster || actualRole === 'dosen' || actualRole === 'instruktur';
      if (!canManage) {
        showToast('Hanya Dosen atau Instruktur yang dapat menyinkronkan absensi sesi.');
        return false;
      }
      const nowIso = new Date().toISOString();
      const enrolledInCourse = allInstructorEnrollments.filter(
        (e) =>
          e.courseId === event.courseId &&
          (e.status === 'in_progress' || e.status === 'completed')
      );
      const existingRows = allHostEventRegistrations.filter((r) => r.eventId === event.id);
      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(event.hostId)
        ? event.hostId
        : 'starter-host';
      const mergedMap = new Map<string, EventRegistration>();

      for (const r of existingRows) {
        mergedMap.set(r.userId, {
          ...r,
          courseId: r.courseId || event.courseId,
          syncedAtIso: nowIso,
          updatedAtIso: nowIso,
        });
      }
      for (const enr of enrolledInCourse) {
        if (!mergedMap.has(enr.userId)) {
          mergedMap.set(enr.userId, {
            id: `${enr.userId}_${event.id}`,
            userId: enr.userId,
            userName: enr.userName,
            eventId: event.id,
            courseId: event.courseId,
            hostId: cleanHostId,
            eventTitle: event.title.slice(0, 140),
            status: 'registered',
            attendanceSource: 'instructor_sync',
            syncedAtIso: nowIso,
            feedbackRating: 0,
            feedbackComment: '',
            registeredAtIso: enr.enrolledAtIso,
            updatedAtIso: nowIso,
          });
        }
      }

      const syncedList = Array.from(mergedMap.values());
      setHostEventRegs((prev) => [
        ...syncedList,
        ...prev.filter((r) => r.eventId !== event.id),
      ]);

      if (user) {
        await Promise.all(
          syncedList.map((row) =>
            setDoc(
              doc(db, 'eventRegistrations', `${row.userId}_${event.id}`),
              {
                userId: row.userId,
                userName: row.userName,
                eventId: event.id,
                courseId: event.courseId,
                hostId: cleanHostId,
                eventTitle: event.title.slice(0, 140),
                status: row.status,
                attendanceSource: row.attendanceSource || 'instructor_sync',
                syncedAtIso: nowIso,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            ).catch(() => undefined)
          )
        );
      }

      const presentCount = syncedList.filter((r) => r.status === 'attending').length;
      showToast(
        `Sinkronisasi absensi ${detectMeetingPlatform(event.meetUrl, event.platform)} selesai: ${presentCount}/${syncedList.length} mahasiswa tercatat hadir.`
      );
      return true;
    },
    [
      user,
      mockUser,
      isAdminMaster,
      actualRole,
      allInstructorEnrollments,
      allHostEventRegistrations,
      showToast,
    ]
  );

  const submitEventFeedback = useCallback(
    async (event: EventItem, rating: number, comment: string): Promise<boolean> => {
      const activeActor = user || mockUser;
      if (!activeActor) return false;
      const regId = `${activeActor.uid}_${event.id}`;
      const existing = userEventRegs.find((r) => r.eventId === event.id);
      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(event.hostId)
        ? event.hostId
        : 'starter-host';
      const safeRating = Math.max(1, Math.min(5, Math.round(rating)));
      const safeComment = comment.trim().slice(0, 500);
      const userName = (profile?.displayName || activeActor.displayName || 'Pembelajar').slice(0, 100);

      if (!user && mockUser) {
        const fallbackReg: EventRegistration = {
          id: regId,
          userId: activeActor.uid,
          userName,
          eventId: event.id,
          hostId: cleanHostId,
          eventTitle: event.title.slice(0, 140),
          status: existing?.status || 'attending',
          feedbackRating: safeRating,
          feedbackComment: safeComment,
          registeredAtIso: existing?.registeredAtIso || new Date().toISOString(),
          updatedAtIso: new Date().toISOString(),
        };
        setUserEventRegs((prev) => [fallbackReg, ...prev.filter((r) => r.eventId !== event.id)]);
        showToast('Terima kasih! Umpan balik sesi berhasil disimpan.');
        return true;
      }

      try {
        if (existing) {
          await updateDoc(doc(db, 'eventRegistrations', regId), {
            feedbackRating: safeRating,
            feedbackComment: safeComment,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'eventRegistrations', regId), {
            userId: activeActor.uid,
            userName,
            eventId: event.id,
            hostId: cleanHostId,
            eventTitle: event.title.slice(0, 140),
            status: 'attending',
            feedbackRating: safeRating,
            feedbackComment: safeComment,
            registeredAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showToast('Terima kasih! Umpan balik sesi berhasil disimpan.');
        return true;
      } catch {
        // Fallback for local mock accounts
        const fallbackReg: EventRegistration = {
          id: regId,
          userId: activeActor.uid,
          userName,
          eventId: event.id,
          hostId: cleanHostId,
          eventTitle: event.title.slice(0, 140),
          status: existing?.status || 'attending',
          feedbackRating: safeRating,
          feedbackComment: safeComment,
          registeredAtIso: existing?.registeredAtIso || new Date().toISOString(),
          updatedAtIso: new Date().toISOString(),
        };
        setUserEventRegs((prev) => {
          const filtered = prev.filter((r) => r.eventId !== event.id);
          return [fallbackReg, ...filtered];
        });
        showToast('Terima kasih! Umpan balik sesi berhasil disimpan.');
        return true;
      }
    },
    [user, mockUser, profile, userEventRegs, showToast]
  );

  const triggerExamReminder = useCallback(
    async (exam: ExamSchedule, leadMinutes: number) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      const notifTitle = `Pengingat Ujian: ${exam.title}`;
      const notifBody = `Kursus "${exam.courseTitle}" dijadwalkan ${new Date(exam.scheduledAt).toLocaleString('id-ID')}. Pengingat disetel ${leadMinutes} menit sebelumnya.`;

      if (!user && mockUser) {
        const newNotif: NotificationItem = {
          id: `notif-${Date.now()}`,
          userId: activeActor.uid,
          examId: exam.id,
          title: notifTitle.slice(0, 140),
          body: notifBody.slice(0, 500),
          type: 'exam_reminder',
          read: false,
          createdAtIso: new Date().toISOString(),
        };
        setNotifications((prev) => [newNotif, ...prev]);
        const pushed = await sendBrowserPushNotification(notifTitle, notifBody);
        showToast(
          pushed
            ? 'Notifikasi push browser PWA dan pengingat aplikasi berhasil dikirim!'
            : 'Pengingat jadwal ujian ditambahkan ke lonceng notifikasi aplikasi.'
        );
        return;
      }

      try {
        await addDoc(collection(db, 'notifications'), {
          userId: activeActor.uid,
          examId: exam.id,
          title: notifTitle.slice(0, 140),
          body: notifBody.slice(0, 500),
          type: 'exam_reminder',
          read: false,
          createdAt: serverTimestamp(),
        });

        const pushed = await sendBrowserPushNotification(notifTitle, notifBody);
        showToast(
          pushed
            ? 'Notifikasi push browser PWA dan pengingat aplikasi berhasil dikirim!'
            : 'Pengingat jadwal ujian ditambahkan ke lonceng notifikasi aplikasi.'
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'notifications');
      }
    },
    [user, mockUser, showToast]
  );

  const markNotificationRead = useCallback(
    async (notifId: string) => {
      if (!user && mockUser) {
        setNotifications((prev) => prev.map((n) => (n.id === notifId ? { ...n, read: true } : n)));
        return;
      }
      try {
        await updateDoc(doc(db, 'notifications', notifId), { read: true });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
      }
    },
    [user, mockUser]
  );

  const updatePushPreferences = useCallback(
    async (pushEnabled: boolean, reminderLeadMinutes: number) => {
      if (!user && mockUser) {
        setPrivateInfo({
          email: mockUser.email || '',
          pushEnabled,
          reminderLeadMinutes,
        });
        showToast(`Preferensi pengingat diperbarui (${reminderLeadMinutes} menit sebelumnya).`);
        return;
      }
      if (!user) return;
      try {
        await updateDoc(doc(db, 'users', user.uid, 'private', 'info'), {
          email: (user.email || '').slice(0, 254),
          pushEnabled,
          reminderLeadMinutes,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}/private/info`);
      }
    },
    [user, mockUser, showToast]
  );

  const createForumThread = useCallback(
    async (input: { courseId: string; courseTitle: string; title: string; body: string }) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      const authorName = (profile?.displayName || activeActor.displayName || 'Pembelajar').slice(0, 100);
      if (!user && mockUser) {
        const nowIso = new Date().toISOString();
        const newThread: ForumThread = {
          id: `thread-${Date.now()}`,
          authorId: activeActor.uid,
          authorName,
          authorRole: actualRole,
          courseId: input.courseId,
          courseTitle: input.courseTitle.slice(0, 140),
          title: input.title.trim().slice(0, 180),
          body: input.body.trim().slice(0, 3000),
          status: 'open',
          upvotes: 0,
          upvoterIds: [],
          replyCount: 0,
          bestReplyId: '',
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
        };
        setForumThreads((prev) => [newThread, ...prev]);
        showToast('Utas diskusi baru berhasil dipublikasikan.');
        return;
      }
      try {
        await addDoc(collection(db, 'forumThreads'), {
          authorId: activeActor.uid,
          authorName,
          authorRole: actualRole,
          courseId: input.courseId,
          courseTitle: input.courseTitle.slice(0, 140),
          title: input.title.trim().slice(0, 180),
          body: input.body.trim().slice(0, 3000),
          status: 'open',
          upvotes: 0,
          upvoterIds: [],
          replyCount: 0,
          bestReplyId: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast('Utas diskusi baru berhasil dipublikasikan.');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'forumThreads');
      }
    },
    [user, mockUser, profile, actualRole, showToast]
  );

  const toggleUpvoteThread = useCallback(
    async (thread: ForumThread) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      const already = thread.upvoterIds.includes(activeActor.uid);
      const nextIds = already
        ? thread.upvoterIds.filter((id) => id !== activeActor.uid)
        : [...thread.upvoterIds, activeActor.uid].slice(0, 100);
      if (!user && mockUser) {
        setForumThreads((prev) =>
          prev.map((t) =>
            t.id === thread.id
              ? {
                  ...t,
                  upvotes: already ? Math.max(0, t.upvotes - 1) : t.upvotes + 1,
                  upvoterIds: nextIds,
                }
              : t
          )
        );
        return;
      }
      try {
        await updateDoc(doc(db, 'forumThreads', thread.id), {
          upvotes: already ? Math.max(0, thread.upvotes - 1) : thread.upvotes + 1,
          upvoterIds: nextIds,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `forumThreads/${thread.id}`);
      }
    },
    [user, mockUser]
  );

  const addForumReply = useCallback(
    async (thread: ForumThread, body: string) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      const authorName = (profile?.displayName || activeActor.displayName || 'Pembelajar').slice(0, 100);
      if (!user && mockUser) {
        const newReply: ForumReply = {
          id: `reply-${Date.now()}`,
          threadId: thread.id,
          authorId: activeActor.uid,
          authorName,
          authorRole: actualRole,
          body: body.trim().slice(0, 2500),
          isBestAnswer: false,
          createdAtIso: new Date().toISOString(),
        };
        setRepliesByThread((prev) => ({
          ...prev,
          [thread.id]: [...(prev[thread.id] || []), newReply],
        }));
        setForumThreads((prev) =>
          prev.map((t) => (t.id === thread.id ? { ...t, replyCount: t.replyCount + 1 } : t))
        );
        return;
      }
      try {
        await addDoc(collection(db, 'forumThreads', thread.id, 'replies'), {
          threadId: thread.id,
          authorId: activeActor.uid,
          authorName,
          authorRole: actualRole,
          body: body.trim().slice(0, 2500),
          isBestAnswer: false,
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'forumThreads', thread.id), {
          replyCount: thread.replyCount + 1,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `forumThreads/${thread.id}/replies`);
      }
    },
    [user, mockUser, profile, actualRole]
  );

  const markBestReply = useCallback(
    async (thread: ForumThread, replyId: string) => {
      const activeActor = user || mockUser;
      if (!activeActor || thread.authorId !== activeActor.uid) return;
      if (!user && mockUser) {
        setRepliesByThread((prev) => ({
          ...prev,
          [thread.id]: (prev[thread.id] || []).map((r) => ({
            ...r,
            isBestAnswer: r.id === replyId,
          })),
        }));
        setForumThreads((prev) =>
          prev.map((t) =>
            t.id === thread.id ? { ...t, status: 'resolved', bestReplyId: replyId } : t
          )
        );
        showToast('Jawaban terbaik ditandai dan diskusi selesai.');
        return;
      }
      try {
        await updateDoc(doc(db, 'forumThreads', thread.id, 'replies', replyId), {
          isBestAnswer: true,
        });
        await updateDoc(doc(db, 'forumThreads', thread.id), {
          status: 'resolved',
          bestReplyId: replyId,
          updatedAt: serverTimestamp(),
        });
        showToast('Jawaban terbaik ditandai dan diskusi selesai.');
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `forumThreads/${thread.id}/replies/${replyId}`
        );
      }
    },
    [user, mockUser, showToast]
  );

  const createApiKey = useCallback(
    async (label: string, scope: 'read' | 'read_write') => {
      if (!user) return;
      const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(12)))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
      const keyToken = `ck_live_${randomHex}`;
      const keyPrefix = keyToken.slice(0, 15);
      try {
        await addDoc(collection(db, 'apiKeys'), {
          userId: user.uid,
          label: label.trim().slice(0, 80),
          keyPrefix,
          keyToken,
          scope,
          active: true,
          createdAt: serverTimestamp(),
        });
        showToast(`API Key "${label}" berhasil dibuat.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'apiKeys');
      }
    },
    [user, showToast]
  );

  const toggleApiKey = useCallback(async (key: ApiKeyRecord) => {
    try {
      await updateDoc(doc(db, 'apiKeys', key.id), { active: !key.active });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `apiKeys/${key.id}`);
    }
  }, []);

  const deleteApiKey = useCallback(
    async (keyId: string) => {
      try {
        await deleteDoc(doc(db, 'apiKeys', keyId));
        showToast('API Key dihapus.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `apiKeys/${keyId}`);
      }
    },
    [showToast]
  );

  const recordSyncLog = useCallback(
    async (input: {
      endpoint: string;
      direction: 'inbound' | 'outbound';
      targetSystem: string;
      recordsSynced: number;
      status: 'success' | 'failed';
    }) => {
      if (!user) return;
      try {
        await addDoc(collection(db, 'syncLogs'), {
          userId: user.uid,
          endpoint: input.endpoint.slice(0, 160),
          direction: input.direction,
          targetSystem: input.targetSystem.slice(0, 80),
          recordsSynced: input.recordsSynced,
          status: input.status,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'syncLogs');
      }
    },
    [user]
  );

  const provisionAccount = useCallback(
    async (input: {
      displayName: string;
      email: string;
      password: string;
      role: NormalizedRole;
      department: string;
    }): Promise<{ status: 'created_with_auth' | 'invite_queued' | 'error'; message: string }> => {
      const activeActor = user || mockUser;
      if (!activeActor || !isAdminMaster) {
        return { status: 'error', message: 'Hanya Admin Master yang dapat membuat akun.' };
      }

      const cleanEmail = input.email.trim().toLowerCase().slice(0, 254);
      const cleanName = input.displayName.trim().slice(0, 100);
      const cleanDept = input.department.trim().slice(0, 100);
      const inviteKey = emailToInviteKey(cleanEmail);

      if (!user && mockUser) {
        const nowIso = new Date().toISOString();
        const newUid = `demo_${Date.now()}`;
        setAllUsers((prev) => [
          {
            uid: newUid,
            displayName: cleanName,
            photoURL: '',
            role: input.role,
            subscriptionTier: 'none',
            accountStatus: 'active',
            department: cleanDept,
            createdBy: activeActor.uid,
          },
          ...prev,
        ]);
        setAccountInvites((prev) => [
          {
            id: inviteKey,
            email: cleanEmail,
            displayName: cleanName,
            role: input.role,
            department: cleanDept,
            accountStatus: 'claimed',
            createdBy: activeActor.uid,
            claimedByUid: newUid,
            createdAtIso: nowIso,
            updatedAtIso: nowIso,
          },
          ...prev,
        ]);
        const msg = `Akun ${cleanName} (${cleanEmail}) berhasil diterbitkan sebagai ${input.role.toUpperCase()}.`;
        showToast(msg);
        return { status: 'created_with_auth', message: msg };
      }

      const inviteRef = doc(db, 'accountInvites', inviteKey);

      try {
        await setDoc(inviteRef, {
          email: cleanEmail,
          displayName: cleanName,
          role: input.role,
          department: cleanDept,
          accountStatus: 'pending',
          createdBy: activeActor.uid,
          claimedByUid: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `accountInvites/${inviteKey}`);
      }

      if (input.password.trim().length >= 6) {
        try {
          const cred = await createUserWithEmailAndPassword(
            provisionerAuth,
            cleanEmail,
            input.password.trim()
          );
          const newUid = cred.user.uid;
          await updateProfile(cred.user, { displayName: cleanName });
          try {
            await sendEmailVerification(cred.user);
          } catch {
            // Ignore verification email rate limit
          }

          await setDoc(doc(db, 'users', newUid), {
            uid: newUid,
            displayName: cleanName,
            photoURL: '',
            role: input.role,
            subscriptionTier: 'none',
            accountStatus: 'active',
            department: cleanDept,
            createdBy: activeActor.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          await setDoc(doc(db, 'users', newUid, 'private', 'info'), {
            email: cleanEmail,
            pushEnabled: false,
            reminderLeadMinutes: 30,
            updatedAt: serverTimestamp(),
          });

          await updateDoc(inviteRef, {
            claimedByUid: newUid,
            accountStatus: 'claimed',
            updatedAt: serverTimestamp(),
          });

          await signOut(provisionerAuth);
          const msg = `Akun ${cleanName} (${cleanEmail}) berhasil dibuat langsung sebagai ${input.role.toUpperCase()}.`;
          showToast(msg);
          return { status: 'created_with_auth', message: msg };
        } catch (err) {
          await signOut(provisionerAuth).catch(() => {});
          const code = (err as { code?: string })?.code || '';
          if (code === 'auth/operation-not-allowed') {
            const msg =
              'Akun peran disimpan di antrean undangan. Karena Email/Password Auth belum diaktifkan di Firebase Console, pengguna dapat langsung masuk via Google OAuth dengan email tersebut dan perannya akan aktif otomatis.';
            showToast(msg);
            return { status: 'invite_queued', message: msg };
          }
          if (code === 'auth/email-already-in-use') {
            const msg =
              'Email sudah terdaftar di Firebase Auth. Penugasan peran baru telah disiapkan dan akan diterapkan saat pengguna masuk berikutnya.';
            showToast(msg);
            return { status: 'invite_queued', message: msg };
          }
          const msg = err instanceof Error ? err.message : 'Gagal membuat kredensial.';
          return { status: 'error', message: msg };
        }
      }

      const msg = `Penugasan peran ${input.role.toUpperCase()} untuk ${cleanEmail} disimpan. Saat masuk via Google OAuth, peran langsung diterapkan.`;
      showToast(msg);
      return { status: 'invite_queued', message: msg };
    },
    [user, mockUser, isAdminMaster, showToast]
  );

  const updateAccountRoleAndStatus = useCallback(
    async (
      targetUser: UserProfile,
      nextRole: NormalizedRole,
      nextStatus: AccountStatus,
      nextDepartment: string
    ) => {
      const activeActor = user || mockUser;
      if (!activeActor || !isAdminMaster) return;
      const cleanDept = nextDepartment.trim().slice(0, 100);
      if (!user && mockUser) {
        setAllUsers((prev) => {
          const exists = prev.some((u) => u.uid === targetUser.uid);
          if (exists) {
            return prev.map((u) =>
              u.uid === targetUser.uid
                ? { ...u, role: nextRole, accountStatus: nextStatus, department: cleanDept }
                : u
            );
          }
          return [
            {
              ...targetUser,
              role: nextRole,
              accountStatus: nextStatus,
              department: cleanDept,
            },
            ...prev,
          ];
        });
        showToast(`Peran & status akun ${targetUser.displayName} diperbarui.`);
        return;
      }
      try {
        await updateDoc(doc(db, 'users', targetUser.uid), {
          role: nextRole,
          accountStatus: nextStatus,
          department: cleanDept,
          createdBy: targetUser.createdBy || activeActor.uid,
          updatedAt: serverTimestamp(),
        });
        showToast(`Peran & status akun ${targetUser.displayName} diperbarui.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
      }
    },
    [user, mockUser, isAdminMaster, showToast]
  );

  const deleteAccountInvite = useCallback(
    async (inviteId: string) => {
      const activeActor = user || mockUser;
      if (!activeActor || !isAdminMaster) return;
      if (!user && mockUser) {
        setAccountInvites((prev) => prev.filter((inv) => inv.id !== inviteId));
        showToast('Antrean undangan akun dihapus.');
        return;
      }
      try {
        await deleteDoc(doc(db, 'accountInvites', inviteId));
        showToast('Antrean undangan akun dihapus.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `accountInvites/${inviteId}`);
      }
    },
    [user, mockUser, isAdminMaster, showToast]
  );

  const updateOwnProfile = useCallback(
    async (displayName: string, department: string) => {
      const activeActor = user || mockUser;
      if (!activeActor) return;
      const cleanName = displayName.trim().slice(0, 100);
      const cleanDept = department.trim().slice(0, 100);
      if (!cleanName) return;
      if (!user && mockUser) {
        setMockProfile((prev) => {
          const updated: UserProfile = {
            ...(prev || {
              uid: activeActor.uid,
              displayName: cleanName,
              photoURL: '',
              role: actualRole,
              subscriptionTier: 'none',
            }),
            displayName: cleanName,
            department: cleanDept,
          };
          try {
            localStorage.setItem('cendekia_mock_profile', JSON.stringify(updated));
          } catch {
            // Ignore storage errors
          }
          return updated;
        });
        setCertificates((prev) =>
          prev.map((c) => (c.userId === activeActor.uid ? { ...c, recipientName: cleanName } : c))
        );
        showToast('Profil dan nama pada sertifikat digital berhasil diperbarui.');
        return;
      }
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', activeActor.uid), {
          displayName: cleanName,
          department: cleanDept,
          updatedAt: serverTimestamp(),
        });
        for (const cert of certificates) {
          if (cert.userId === activeActor.uid && cert.recipientName !== cleanName) {
            batch.update(doc(db, 'certificates', cert.id), {
              recipientName: cleanName,
            });
            const verRef = doc(db, 'certificateVerifications', cert.verificationCode);
            const verSnap = await getDoc(verRef);
            if (verSnap.exists()) {
              batch.update(verRef, {
                recipientName: cleanName,
              });
            }
          }
        }
        await batch.commit();
        showToast('Profil dan nama pada sertifikat digital berhasil diperbarui.');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${activeActor.uid}`);
      }
    },
    [user, mockUser, actualRole, certificates, showToast]
  );

  const verifyCertificateByCode = useCallback(
    async (rawCode: string): Promise<CertificateVerificationRecord | null> => {
      const cleanCode = rawCode.trim().toUpperCase();
      if (
        !cleanCode ||
        cleanCode.length < 8 ||
        cleanCode.length > 64 ||
        !VALIDATION_LIMITS.ID_REGEX.test(cleanCode)
      ) {
        return null;
      }
      const localCert = certificates.find((c) => c.verificationCode === cleanCode);
      try {
        const snap = await getDoc(doc(db, 'certificateVerifications', cleanCode));
        if (!snap.exists()) {
          if (localCert) {
            return {
              certificateNumber: localCert.certificateNumber,
              verificationCode: localCert.verificationCode,
              recipientName: localCert.recipientName,
              recipientRole: localCert.recipientRole,
              department: localCert.department,
              courseId: localCert.courseId,
              courseTitle: localCert.courseTitle,
              courseCategory: localCert.courseCategory,
              courseLevel: localCert.courseLevel,
              instructorName: localCert.instructorName,
              totalMaterials: localCert.totalMaterials,
              completedMaterials: localCert.completedMaterials,
              bestQuizScore: localCert.bestQuizScore,
              totalAssignments: localCert.totalAssignments,
              completedAssignments: localCert.completedAssignments,
              totalModuleQuizzes: localCert.totalModuleQuizzes,
              passedModuleQuizzes: localCert.passedModuleQuizzes,
              predicate: localCert.predicate,
              status: 'valid',
              issuedAtIso: localCert.issuedAtIso,
            };
          }
          return null;
        }
        const raw = snap.data();
        return {
          certificateNumber: raw.certificateNumber,
          verificationCode: raw.verificationCode,
          recipientName: raw.recipientName,
          recipientRole: normalizeRole(raw.recipientRole),
          department: raw.department || '',
          courseId: raw.courseId,
          courseTitle: raw.courseTitle,
          courseCategory: raw.courseCategory,
          courseLevel: raw.courseLevel,
          instructorName: raw.instructorName,
          totalMaterials: raw.totalMaterials || 1,
          completedMaterials: raw.completedMaterials || 1,
          bestQuizScore: raw.bestQuizScore || 0,
          totalAssignments: raw.totalAssignments,
          completedAssignments: raw.completedAssignments,
          totalModuleQuizzes: raw.totalModuleQuizzes,
          passedModuleQuizzes: raw.passedModuleQuizzes,
          predicate: raw.predicate,
          status: raw.status === 'revoked' ? 'revoked' : 'valid',
          issuedAtIso: toIsoString(raw.issuedAt),
        };
      } catch {
        if (localCert) {
          return {
            certificateNumber: localCert.certificateNumber,
            verificationCode: localCert.verificationCode,
            recipientName: localCert.recipientName,
            recipientRole: localCert.recipientRole,
            department: localCert.department,
            courseId: localCert.courseId,
            courseTitle: localCert.courseTitle,
            courseCategory: localCert.courseCategory,
            courseLevel: localCert.courseLevel,
            instructorName: localCert.instructorName,
            totalMaterials: localCert.totalMaterials,
            completedMaterials: localCert.completedMaterials,
            bestQuizScore: localCert.bestQuizScore,
            totalAssignments: localCert.totalAssignments,
            completedAssignments: localCert.completedAssignments,
            totalModuleQuizzes: localCert.totalModuleQuizzes,
            passedModuleQuizzes: localCert.passedModuleQuizzes,
            predicate: localCert.predicate,
            status: 'valid',
            issuedAtIso: localCert.issuedAtIso,
          };
        }
        return null;
      }
    },
    [certificates]
  );

  const loginAsMockUser = useCallback((email: string) => {
    const config = KNOWN_TEST_ACCOUNTS[email.trim().toLowerCase()];
    if (!config) return false;
    const dummyUser = {
      uid: config.uid,
      email: config.email,
      displayName: config.displayName,
      emailVerified: true,
      photoURL: '',
    } as unknown as User;
    const dummyProfile: UserProfile = {
      uid: config.uid,
      displayName: config.displayName,
      photoURL: '',
      role: config.role,
      subscriptionTier: config.role === 'instruktur' ? 'pro' : 'none',
      department: config.department,
      accountStatus: 'active',
      createdBy: 'system',
    };
    setMockUser(dummyUser);
    setMockProfile(dummyProfile);
    try {
      localStorage.setItem('cendekia_mock_user', JSON.stringify(dummyUser));
      localStorage.setItem('cendekia_mock_profile', JSON.stringify(dummyProfile));
    } catch {
      // Ignore storage errors
    }
    showToast(`Berhasil masuk sebagai ${config.displayName} (${config.role.toUpperCase()})`);
    return true;
  }, [showToast]);

  const logout = useCallback(async () => {
    hydratedMockUidRef.current = null;
    setMockUser(null);
    setMockProfile(null);
    try {
      localStorage.removeItem('cendekia_mock_user');
      localStorage.removeItem('cendekia_mock_profile');
      localStorage.removeItem('lik_academy_nav_v1');
    } catch {
      // Ignore storage errors
    }
    await signOut(auth);
    showToast('Anda telah keluar dari akun.');
  }, [showToast]);

  // Continuously persist local/demo LMS data across refreshes (localStorage + IndexedDB)
  useEffect(() => {
    if (user || !mockUser || hydratedMockUidRef.current !== mockUser.uid) {
      return;
    }
    const uid = mockUser.uid;
    const prev = snapshotRef.current;

    const modifiedMaterials: Record<string, Material[]> = {};
    for (const [cid, list] of Object.entries(materialsByCourse)) {
      const starterList = STARTER_MATERIALS[cid];
      if (!starterList || JSON.stringify(list) !== JSON.stringify(starterList)) {
        modifiedMaterials[cid] = list;
      }
    }

    const nextEventRegsByUser: Record<string, EventRegistration[]> = {
      ...prev.eventRegsByUser,
      [uid]: userEventRegs,
    };
    for (const hReg of hostEventRegs) {
      const existingList = nextEventRegsByUser[hReg.userId] || [];
      nextEventRegsByUser[hReg.userId] = [
        hReg,
        ...existingList.filter((r) => r.eventId !== hReg.eventId),
      ];
    }

    const nextSnapshot: PersistedLmsSnapshot = {
      version: 1,
      updatedAtIso: new Date().toISOString(),
      customCourses,
      courseQuotas,
      materialsByCourse: modifiedMaterials,
      customQuizzes,
      customExams,
      customEvents,
      enrollmentsByUser: {
        ...prev.enrollmentsByUser,
        [uid]: studentEnrollments,
      },
      attemptsByUser: {
        ...prev.attemptsByUser,
        [uid]: studentAttempts,
      },
      eventRegsByUser: nextEventRegsByUser,
      certificatesByUser: {
        ...prev.certificatesByUser,
        [uid]: certificates,
      },
      notificationsByUser: {
        ...prev.notificationsByUser,
        [uid]: notifications,
      },
      forumThreads,
      repliesByThread,
      newsArticles: customNewsArticles,
    };

    snapshotRef.current = nextSnapshot;
    savePersistedLmsSnapshot(nextSnapshot);
  }, [
    user,
    mockUser,
    customCourses,
    courseQuotas,
    materialsByCourse,
    customQuizzes,
    customExams,
    customEvents,
    customNewsArticles,
    studentEnrollments,
    studentAttempts,
    userEventRegs,
    hostEventRegs,
    certificates,
    notifications,
    forumThreads,
    repliesByThread,
  ]);

  return {
    user: activeUser,
    authReady,
    profile: activeProfile,
    loginAsMockUser,
    privateInfo,
    actualRole,
    effectiveRole,
    isAdmin,
    isAdminMaster,
    isInstructor,
    canManageExams,
    canAccessApi,
    allUsers,
    accountInvites,
    certificates,
    courses,
    courseQuotas,
    getCourseQuotaInfo,
    materialsByCourse,
    allQuizzesByCourse,
    moduleQuizzesByCourse: STARTER_MODULE_QUIZZES,
    studentEnrollments,
    instructorEnrollments,
    allAdminEnrollments,
    allInstructorEnrollments,
    studentAttempts,
    allInstructorAttempts,
    examSchedules,
    events,
    newsArticles,
    eventRegistrations: effectiveUserEventRegs,
    allHostEventRegistrations,
    notifications,
    forumThreads,
    repliesByThread,
    subscription,
    invoices,
    apiKeys,
    syncLogs,
    toastMessage,
    showToast,
    assignmentsByCourse,
    assignmentSubmissions,
    submitAssignment,
    gradeAssignment,
    createCourseAssignment,
    updateCourse,
    deleteCourse,
    updateMaterial,
    deleteMaterial,
    addQuizQuestion,
    deleteQuizQuestion,
    askAiMentor,
    generateAiQuiz,
    loadCourseMaterials,
    loadThreadReplies,
    enrollCourse,
    updateCourseQuota,
    recordMaterialProgress,
    recordModuleQuizResult,
    submitQuizAttempt,
    checkoutSubscription,
    createInstructorCourse,
    addCourseMaterial,
    createExamSchedule,
    createEventSession,
    createNewsArticle,
    updateNewsArticle,
    togglePinNewsArticle,
    deleteNewsArticle,
    markEventAttending,
    updateEventAttendanceStatus,
    syncSessionAttendance,
    submitEventFeedback,
    triggerExamReminder,
    markNotificationRead,
    updatePushPreferences,
    createForumThread,
    toggleUpvoteThread,
    addForumReply,
    markBestReply,
    createApiKey,
    toggleApiKey,
    deleteApiKey,
    recordSyncLog,
    provisionAccount,
    updateAccountRoleAndStatus,
    deleteAccountInvite,
    updateOwnProfile,
    verifyCertificateByCode,
    logout,
  };
}
