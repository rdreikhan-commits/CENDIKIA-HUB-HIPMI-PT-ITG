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
  STARTER_COURSES,
  STARTER_INSTRUCTOR_IDS,
  STARTER_MATERIALS,
  STARTER_QUIZZES,
  getInitialEvents,
  getInitialExamSchedules,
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
  ApiKeyRecord,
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
  NormalizedRole,
  NotificationItem,
  PaymentMethod,
  Quiz,
  QuizAttempt,
  SubscriptionInvoice,
  SubscriptionPlan,
  SyncLog,
  UserPrivateInfo,
  UserProfile,
  UserSubscription,
  VALIDATION_LIMITS,
  normalizeRole,
} from '../types/lms';
import { buildCertificateIdentifiers } from '../utils/certificateUtils';
import { sendBrowserPushNotification } from '../utils/pushNotifications';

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
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);

  const [customCourses, setCustomCourses] = useState<Course[]>([]);
  const [ownCourses, setOwnCourses] = useState<Course[]>([]);
  const [courseQuotas, setCourseQuotas] = useState<Record<string, CourseQuota>>({});
  const [materialsByCourse, setMaterialsByCourse] = useState<Record<string, Material[]>>({});
  const [customQuizzes, setCustomQuizzes] = useState<Quiz[]>([]);

  const [studentEnrollments, setStudentEnrollments] = useState<Enrollment[]>([]);
  const [ownInstructorEnrollments, setOwnInstructorEnrollments] = useState<Enrollment[]>([]);
  const [starterEnrollments, setStarterEnrollments] = useState<Enrollment[]>([]);
  const [allAdminEnrollments, setAllAdminEnrollments] = useState<Enrollment[]>([]);

  const [studentAttempts, setStudentAttempts] = useState<QuizAttempt[]>([]);
  const [instructorAttempts, setInstructorAttempts] = useState<QuizAttempt[]>([]);
  const [starterAttempts, setStarterAttempts] = useState<QuizAttempt[]>([]);

  const [customExams, setCustomExams] = useState<ExamSchedule[]>([]);
  const [customEvents, setCustomEvents] = useState<EventItem[]>([]);
  const [userEventRegs, setUserEventRegs] = useState<EventRegistration[]>([]);
  const [hostEventRegs, setHostEventRegs] = useState<EventRegistration[]>([]);
  const [adminEventRegs, setAdminEventRegs] = useState<EventRegistration[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [forumThreads, setForumThreads] = useState<ForumThread[]>([]);
  const [repliesByThread, setRepliesByThread] = useState<Record<string, ForumReply[]>>({});

  const [subscription, setSubscription] = useState<UserSubscription | null>(null);
  const [invoices, setInvoices] = useState<SubscriptionInvoice[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyRecord[]>([]);
  const [syncLogs, setSyncLogs] = useState<SyncLog[]>([]);

  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [accountInvites, setAccountInvites] = useState<AccountInvite[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const backfilledCertIdsRef = useRef<Set<string>>(new Set());
  const backfilledVerifyCodesRef = useRef<Set<string>>(new Set());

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

  // Core Firestore listeners (only when authenticated)
  useEffect(() => {
    if (!authReady || !user) {
      setCustomCourses([]);
      setOwnCourses([]);
      setCourseQuotas({});
      setCustomQuizzes([]);
      setStudentEnrollments([]);
      setOwnInstructorEnrollments([]);
      setStarterEnrollments([]);
      setAllAdminEnrollments([]);
      setStudentAttempts([]);
      setInstructorAttempts([]);
      setStarterAttempts([]);
      setCustomExams([]);
      setCustomEvents([]);
      setUserEventRegs([]);
      setHostEventRegs([]);
      setAdminEventRegs([]);
      setNotifications([]);
      setForumThreads([]);
      setSubscription(null);
      setInvoices([]);
      setApiKeys([]);
      setSyncLogs([]);
      setCertificates([]);
      backfilledCertIdsRef.current.clear();
      backfilledVerifyCodesRef.current.clear();
      return;
    }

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

    const unsubUserEventRegs = onSnapshot(
      query(collection(db, 'eventRegistrations'), where('userId', '==', uid)),
      (snap) => {
        setUserEventRegs(
          snap.docs.map((d) => {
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
          })
        );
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
              hostId: raw.hostId,
              eventTitle: raw.eventTitle,
              status: (raw.status || 'registered') as EventAttendanceStatus,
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
            department: raw.department || '',
            courseId: raw.courseId,
            courseTitle: raw.courseTitle,
            courseCategory: raw.courseCategory,
            courseLevel: raw.courseLevel,
            instructorId: raw.instructorId,
            instructorName: raw.instructorName,
            totalMaterials: raw.totalMaterials || 1,
            completedMaterials: raw.completedMaterials || 1,
            bestQuizScore: raw.bestQuizScore || 0,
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
  }, [authReady, user]);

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

  const events = useMemo(() => {
    const base = getInitialEvents();
    const map = new Map<string, EventItem>();
    for (const ev of base) map.set(ev.id, ev);
    for (const ev of customEvents) map.set(ev.id, ev);
    return Array.from(map.values()).sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt));
  }, [customEvents]);

  const allHostEventRegistrations = useMemo(() => {
    const map = new Map<string, EventRegistration>();
    for (const r of userEventRegs) map.set(r.id, r);
    for (const r of hostEventRegs) map.set(r.id, r);
    for (const r of adminEventRegs) map.set(r.id, r);
    return Array.from(map.values());
  }, [userEventRegs, hostEventRegs, adminEventRegs]);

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
          [courseId]: STARTER_MATERIALS[courseId],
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

  const isMasterEmail = Boolean(
    user?.email?.toLowerCase() === ADMIN_EMAIL && user?.emailVerified
  );
  const actualRole: NormalizedRole = isMasterEmail
    ? 'admin_master'
    : normalizeRole(profile?.role);
  const isAdminMaster = actualRole === 'admin_master';
  const effectiveRole: NormalizedRole = actualRole;

  const isAdmin = isAdminMaster;
  const isInstructor =
    effectiveRole === 'instruktur' ||
    effectiveRole === 'dosen' ||
    effectiveRole === 'admin_master' ||
    subscription?.status === 'active';
  const canManageExams = isInstructor || effectiveRole === 'staff';
  const canAccessApi = isInstructor || effectiveRole === 'staff';

  // Institutional starter-course ACC queue & quiz analytics listener for Dosen accounts
  useEffect(() => {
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

  // Actions
  const enrollCourse = useCallback(
    async (course: Course) => {
      if (!user) return;
      const enrollmentId = `${user.uid}_${course.id}`;
      const enrollmentRef = doc(db, 'enrollments', enrollmentId);
      const quotaRef = doc(db, 'courseQuotas', course.id);
      const existing = studentEnrollments.find((e) => e.courseId === course.id);
      if (existing && (existing.status === 'in_progress' || existing.status === 'completed')) {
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
              userId: user.uid,
              userName: (profile?.displayName || user.displayName || 'Siswa').slice(0, 100),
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

        showToast(
          `Berhasil mendaftar ke "${course.title}"! Anda dapat langsung mulai belajar dari Modul 1.`
        );
      } catch (error) {
        if (error instanceof Error && error.message.startsWith('QUOTA_FULL:')) {
          const ratio = error.message.replace('QUOTA_FULL:', '');
          showToast(
            `Kuota peserta untuk "${course.title}" sudah penuh (${ratio}). Hubungi dosen/instruktur jika kuota ditambah.`
          );
          return;
        }
        handleFirestoreError(error, OperationType.WRITE, `enrollments/${enrollmentId}`);
      }
    },
    [user, profile, studentEnrollments, showToast]
  );

  const updateCourseQuota = useCallback(
    async (course: Course, nextMaxQuota: number) => {
      if (!user) return false;
      const canManageStarter =
        actualRole === 'dosen' &&
        (STARTER_INSTRUCTOR_IDS as readonly string[]).includes(course.instructorId);
      if (!isAdminMaster && course.instructorId !== user.uid && !canManageStarter) {
        showToast('Anda tidak memiliki izin mengubah kuota kelas ini.');
        return false;
      }

      const cleanQuota = Math.min(5000, Math.max(1, Math.round(nextMaxQuota)));
      const quotaRef = doc(db, 'courseQuotas', course.id);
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
    [user, actualRole, isAdminMaster, courseQuotas, allInstructorEnrollments, showToast]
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
      if (!user) return;
      const enrollmentId = `${user.uid}_${course.id}`;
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
      ).slice(0, 50);
      const downloaded = markDownloaded
        ? Array.from(new Set([...existing.downloadedMaterialIds, materialId])).slice(0, 50)
        : existing.downloadedMaterialIds;

      const bestScore = existing.bestQuizScore || 0;
      const effectiveTotal = Math.max(1, totalMaterials || course.materialCount || 1);
      const progressPercent = Math.min(100, Math.round((completed.length / effectiveTotal) * 100));
      const completedAllMaterials = completed.length >= effectiveTotal;
      const status = completedAllMaterials ? 'completed' : 'in_progress';
      const existingCert = certificates.find((c) => c.courseId === course.id);
      const shouldIssueCertificate = completedAllMaterials && !existingCert;

      const recipientName =
        (profile?.displayName || user.displayName || 'Pembelajar').trim().slice(0, 100) ||
        'Pembelajar';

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
          const ids = buildCertificateIdentifiers(user.uid, course.id);
          backfilledVerifyCodesRef.current.add(ids.verificationCode);
          const certTitle = (course.title.trim() || 'Kursus').slice(0, 140);
          const certCategory = (course.category.trim() || 'Umum').slice(0, 60);
          const certInstructor = (course.instructorName.trim() || 'Instruktur').slice(0, 100);
          const dept = (profile?.department || '').trim().slice(0, 100);

          batch.set(doc(db, 'certificates', enrollmentId), {
            certificateNumber: ids.certificateNumber,
            verificationCode: ids.verificationCode,
            userId: user.uid,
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
            userId: user.uid,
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

  const submitQuizAttempt = useCallback(
    async (
      course: Course,
      quiz: Quiz,
      answers: number[],
      durationSeconds: number,
      totalMaterials: number
    ) => {
      if (!user) return null;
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
      const userName = (profile?.displayName || user.displayName || 'Siswa').slice(0, 100);

      try {
        await addDoc(collection(db, 'quizAttempts'), {
          userId: user.uid,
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

        const enrollmentId = `${user.uid}_${course.id}`;
        const enrollmentRef = doc(db, 'enrollments', enrollmentId);
        const completed = existing.completedMaterialIds || [];
        const downloaded = existing.downloadedMaterialIds || [];
        const bestQuizScore = Math.max(existing.bestQuizScore || 0, score);
        const effectiveTotal = Math.max(1, totalMaterials || course.materialCount || 1);
        const materialPct = Math.min(100, Math.round((completed.length / effectiveTotal) * 100));
        const progressPercent = Math.max(existing.progressPercent || 0, materialPct);
        const status =
          completed.length >= effectiveTotal || progressPercent >= 100
            ? 'completed'
            : 'in_progress';

        await updateDoc(enrollmentRef, {
          completedMaterialIds: completed,
          downloadedMaterialIds: downloaded,
          bestQuizScore,
          progressPercent,
          status,
          updatedAt: serverTimestamp(),
        });

        const existingCert = certificates.find((c) => c.courseId === course.id);
        if (existingCert && bestQuizScore > existingCert.bestQuizScore) {
          await updateDoc(doc(db, 'certificates', existingCert.id), {
            bestQuizScore,
          });
          const verRef = doc(db, 'certificateVerifications', existingCert.verificationCode);
          const verSnap = await getDoc(verRef);
          if (verSnap.exists()) {
            await updateDoc(verRef, { bestQuizScore });
          }
        }

        await addDoc(collection(db, 'notifications'), {
          userId: user.uid,
          examId: '',
          title: `Hasil Kuis: ${quiz.title}`,
          body: `Nilai Anda ${score}/100 (${passed ? 'Lulus' : 'Perlu Mengulang'}).`,
          type: 'quiz_result',
          read: false,
          createdAt: serverTimestamp(),
        });

        return { score, passed, correctCount, totalQuestions, wrongQuestionIndices };
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'quizAttempts');
      }
    },
    [user, profile, studentEnrollments, certificates, showToast]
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
      materialFileType: 'PDF' | 'Markdown' | 'Worksheet' | 'Slide';
      materialDeadlineAt?: string;
      quizTitle: string;
      questionPrompt: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }) => {
      if (!user) return;
      const uid = user.uid;
      const courseId = `course-${Date.now()}`;
      const materialId = `mat-${Date.now()}`;
      const quizId = `quiz-${Date.now()}`;
      const instructorName = (profile?.displayName || user.displayName || 'Instruktur').slice(0, 100);
      const safeQuota = Math.min(5000, Math.max(1, Math.round(input.maxQuota || 40)));

      const thumbnailMap: Record<string, string> = {
        Teknologi: '/src/assets/images/course_web_engineering_1794918362759.jpg',
        Desain: '/src/assets/images/course_uiux_design_1794918360952.jpg',
        Bisnis: '/src/assets/images/course_business_analytics_1794918362482.jpg',
        Sains: '/src/assets/images/course_science_biotech_1794918363562.jpg',
      };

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
    [user, profile, showToast]
  );

  const addCourseMaterial = useCallback(
    async (
      course: Course,
      input: {
        title: string;
        summary: string;
        contentMarkdown: string;
        fileType: MaterialFileType;
        durationMinutes: number;
        deadlineAt?: string;
      }
    ) => {
      if (!user) return false;
      if (course.isStarter) {
        showToast('Modul tambahan hanya dapat ditambahkan pada kursus buatan Anda.');
        return false;
      }
      if (!isAdminMaster && course.instructorId !== user.uid) return false;

      const existingMats = materialsByCourse[course.id] || [];
      const nextOrder = Math.min(
        200,
        Math.max(existingMats.length, course.materialCount || 0) + 1
      );
      const materialId = `mat-${Date.now()}`;
      const ext =
        input.fileType === 'PDF'
          ? 'pdf'
          : input.fileType === 'Worksheet'
            ? 'csv'
            : 'md';
      const safeFileName = `${input.title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 40)}.${ext}`;

      const matPayload: Record<string, unknown> = {
        courseId: course.id,
        instructorId: user.uid,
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
    [user, isAdminMaster, materialsByCourse, showToast]
  );

  const createExamSchedule = useCallback(
    async (input: {
      courseId: string;
      courseTitle: string;
      title: string;
      scheduledAt: string;
      durationMinutes: number;
    }) => {
      if (!user) return;
      try {
        await addDoc(collection(db, 'examSchedules'), {
          courseId: input.courseId,
          courseTitle: input.courseTitle.slice(0, 140),
          instructorId: user.uid,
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
    [user, showToast]
  );

  const createEventSession = useCallback(
    async (input: {
      title: string;
      description: string;
      category: EventCategory;
      courseId: string;
      courseTitle: string;
      facilitatorName: string;
      meetUrl: string;
      scheduledAt: string;
      durationMinutes: number;
      capacity: number;
    }): Promise<boolean> => {
      if (!user) return false;
      const cleanUrl = input.meetUrl.trim();
      if (!/^https:\/\/.+/.test(cleanUrl)) {
        showToast('Tautan Google Meet harus diawali dengan https:// (mis. https://meet.google.com/...).');
        return false;
      }
      const eventId = `evt-${Date.now()}`;
      const hostName = (profile?.displayName || user.displayName || 'Pengajar').slice(0, 100);
      try {
        await setDoc(doc(db, 'events', eventId), {
          title: input.title.trim().slice(0, 140),
          description: input.description.trim().slice(0, 1000),
          category: input.category,
          courseId: (input.courseId || 'general').slice(0, 128),
          courseTitle: (input.courseTitle || 'Program Umum CendekiaHub').slice(0, 140),
          hostId: user.uid,
          hostName,
          facilitatorName: (input.facilitatorName.trim() || hostName).slice(0, 100),
          meetUrl: cleanUrl.slice(0, 500),
          scheduledAt: input.scheduledAt.slice(0, 64),
          durationMinutes: Math.max(10, Math.min(480, input.durationMinutes)),
          capacity: Math.max(1, Math.min(5000, input.capacity)),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Event & Link Google Meet "${input.title}" berhasil dipublikasikan.`);
        return true;
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `events/${eventId}`);
        return false;
      }
    },
    [user, profile, showToast]
  );

  const registerForEvent = useCallback(
    async (event: EventItem) => {
      if (!user) return;
      const regId = `${user.uid}_${event.id}`;
      const existing = userEventRegs.find((r) => r.eventId === event.id);
      if (existing) return;

      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(event.hostId)
        ? event.hostId
        : 'starter-host';
      try {
        await setDoc(doc(db, 'eventRegistrations', regId), {
          userId: user.uid,
          userName: (profile?.displayName || user.displayName || 'Pembelajar').slice(0, 100),
          eventId: event.id,
          hostId: cleanHostId,
          eventTitle: event.title.slice(0, 140),
          status: 'registered',
          feedbackRating: 0,
          feedbackComment: '',
          registeredAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        showToast(`Anda terdaftar di sesi "${event.title}".`);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `eventRegistrations/${regId}`);
      }
    },
    [user, profile, userEventRegs, showToast]
  );

  const markEventAttending = useCallback(
    async (event: EventItem) => {
      if (!user) return;
      const regId = `${user.uid}_${event.id}`;
      const existing = userEventRegs.find((r) => r.eventId === event.id);
      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(event.hostId)
        ? event.hostId
        : 'starter-host';
      try {
        if (existing) {
          if (existing.status !== 'attending') {
            await updateDoc(doc(db, 'eventRegistrations', regId), {
              status: 'attending',
              updatedAt: serverTimestamp(),
            });
          }
        } else {
          await setDoc(doc(db, 'eventRegistrations', regId), {
            userId: user.uid,
            userName: (profile?.displayName || user.displayName || 'Pembelajar').slice(0, 100),
            eventId: event.id,
            hostId: cleanHostId,
            eventTitle: event.title.slice(0, 140),
            status: 'attending',
            feedbackRating: 0,
            feedbackComment: '',
            registeredAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        showToast(`Kehadiran tercatat (Attending) · Membuka Google Meet untuk "${event.title}".`);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `eventRegistrations/${regId}`);
      }
    },
    [user, profile, userEventRegs, showToast]
  );

  const submitEventFeedback = useCallback(
    async (event: EventItem, rating: number, comment: string): Promise<boolean> => {
      if (!user) return false;
      const regId = `${user.uid}_${event.id}`;
      const existing = userEventRegs.find((r) => r.eventId === event.id);
      const cleanHostId = VALIDATION_LIMITS.ID_REGEX.test(event.hostId)
        ? event.hostId
        : 'starter-host';
      const safeRating = Math.max(1, Math.min(5, Math.round(rating)));
      const safeComment = comment.trim().slice(0, 500);

      try {
        if (existing) {
          await updateDoc(doc(db, 'eventRegistrations', regId), {
            feedbackRating: safeRating,
            feedbackComment: safeComment,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(doc(db, 'eventRegistrations', regId), {
            userId: user.uid,
            userName: (profile?.displayName || user.displayName || 'Pembelajar').slice(0, 100),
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
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `eventRegistrations/${regId}`);
        return false;
      }
    },
    [user, profile, userEventRegs, showToast]
  );

  const triggerExamReminder = useCallback(
    async (exam: ExamSchedule, leadMinutes: number) => {
      if (!user) return;
      const notifTitle = `Pengingat Ujian: ${exam.title}`;
      const notifBody = `Kursus "${exam.courseTitle}" dijadwalkan ${new Date(exam.scheduledAt).toLocaleString('id-ID')}. Pengingat disetel ${leadMinutes} menit sebelumnya.`;

      try {
        await addDoc(collection(db, 'notifications'), {
          userId: user.uid,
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
    [user, showToast]
  );

  const markNotificationRead = useCallback(async (notifId: string) => {
    try {
      await updateDoc(doc(db, 'notifications', notifId), { read: true });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `notifications/${notifId}`);
    }
  }, []);

  const updatePushPreferences = useCallback(
    async (pushEnabled: boolean, reminderLeadMinutes: number) => {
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
    [user]
  );

  const createForumThread = useCallback(
    async (input: { courseId: string; courseTitle: string; title: string; body: string }) => {
      if (!user) return;
      try {
        await addDoc(collection(db, 'forumThreads'), {
          authorId: user.uid,
          authorName: (profile?.displayName || user.displayName || 'Pembelajar').slice(0, 100),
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
    [user, profile, actualRole, showToast]
  );

  const toggleUpvoteThread = useCallback(
    async (thread: ForumThread) => {
      if (!user) return;
      const already = thread.upvoterIds.includes(user.uid);
      const nextIds = already
        ? thread.upvoterIds.filter((id) => id !== user.uid)
        : [...thread.upvoterIds, user.uid].slice(0, 100);
      try {
        await updateDoc(doc(db, 'forumThreads', thread.id), {
          upvotes: nextIds.length,
          upvoterIds: nextIds,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `forumThreads/${thread.id}`);
      }
    },
    [user]
  );

  const addForumReply = useCallback(
    async (thread: ForumThread, body: string) => {
      if (!user) return;
      try {
        await addDoc(collection(db, 'forumThreads', thread.id, 'replies'), {
          threadId: thread.id,
          authorId: user.uid,
          authorName: (profile?.displayName || user.displayName || 'Pembelajar').slice(0, 100),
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
    [user, profile, actualRole]
  );

  const markBestReply = useCallback(
    async (thread: ForumThread, replyId: string) => {
      if (!user || thread.authorId !== user.uid) return;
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
    [user, showToast]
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
      if (!user || !isAdminMaster) {
        return { status: 'error', message: 'Hanya Admin Master yang dapat membuat akun.' };
      }

      const cleanEmail = input.email.trim().toLowerCase().slice(0, 254);
      const cleanName = input.displayName.trim().slice(0, 100);
      const cleanDept = input.department.trim().slice(0, 100);
      const inviteKey = emailToInviteKey(cleanEmail);
      const inviteRef = doc(db, 'accountInvites', inviteKey);

      try {
        await setDoc(inviteRef, {
          email: cleanEmail,
          displayName: cleanName,
          role: input.role,
          department: cleanDept,
          accountStatus: 'pending',
          createdBy: user.uid,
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
            createdBy: user.uid,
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
    [user, isAdminMaster, showToast]
  );

  const updateAccountRoleAndStatus = useCallback(
    async (
      targetUser: UserProfile,
      nextRole: NormalizedRole,
      nextStatus: AccountStatus,
      nextDepartment: string
    ) => {
      if (!user || !isAdminMaster) return;
      try {
        await updateDoc(doc(db, 'users', targetUser.uid), {
          role: nextRole,
          accountStatus: nextStatus,
          department: nextDepartment.trim().slice(0, 100),
          createdBy: targetUser.createdBy || user.uid,
          updatedAt: serverTimestamp(),
        });
        showToast(`Peran & status akun ${targetUser.displayName} diperbarui.`);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${targetUser.uid}`);
      }
    },
    [user, isAdminMaster, showToast]
  );

  const deleteAccountInvite = useCallback(
    async (inviteId: string) => {
      if (!user || !isAdminMaster) return;
      try {
        await deleteDoc(doc(db, 'accountInvites', inviteId));
        showToast('Antrean undangan akun dihapus.');
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `accountInvites/${inviteId}`);
      }
    },
    [user, isAdminMaster, showToast]
  );

  const updateOwnProfile = useCallback(
    async (displayName: string, department: string) => {
      if (!user) return;
      const cleanName = displayName.trim().slice(0, 100);
      const cleanDept = department.trim().slice(0, 100);
      if (!cleanName) return;
      try {
        const batch = writeBatch(db);
        batch.update(doc(db, 'users', user.uid), {
          displayName: cleanName,
          department: cleanDept,
          updatedAt: serverTimestamp(),
        });
        for (const cert of certificates) {
          if (cert.userId === user.uid && cert.recipientName !== cleanName) {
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
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user, certificates, showToast]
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
      try {
        const snap = await getDoc(doc(db, 'certificateVerifications', cleanCode));
        if (!snap.exists()) return null;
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
          status: raw.status === 'revoked' ? 'revoked' : 'valid',
          issuedAtIso: toIsoString(raw.issuedAt),
        };
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.GET,
          `certificateVerifications/${cleanCode}`
        );
        return null;
      }
    },
    []
  );

  const logout = useCallback(async () => {
    await signOut(auth);
    showToast('Anda telah keluar dari akun.');
  }, [showToast]);

  return {
    user,
    authReady,
    profile,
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
    studentEnrollments,
    instructorEnrollments,
    allAdminEnrollments,
    allInstructorEnrollments,
    studentAttempts,
    allInstructorAttempts,
    examSchedules,
    events,
    eventRegistrations: userEventRegs,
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
    loadCourseMaterials,
    loadThreadReplies,
    enrollCourse,
    updateCourseQuota,
    recordMaterialProgress,
    submitQuizAttempt,
    checkoutSubscription,
    createInstructorCourse,
    addCourseMaterial,
    createExamSchedule,
    createEventSession,
    registerForEvent,
    markEventAttending,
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
