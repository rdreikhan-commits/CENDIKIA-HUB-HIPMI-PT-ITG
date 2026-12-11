export type NormalizedRole =
  | 'pelajar'
  | 'mahasiswa'
  | 'instruktur'
  | 'dosen'
  | 'staff'
  | 'admin_master';
export type UserRole = NormalizedRole | 'student' | 'instructor';
export type AccountStatus = 'active' | 'suspended';
export type InviteStatus = 'pending' | 'claimed' | 'suspended';
export type SubscriptionTier = 'none' | 'starter' | 'pro' | 'enterprise';
export type CourseLevel = 'Dasar' | 'Menengah' | 'Mahir';
export type MaterialFileType = 'PDF' | 'Markdown' | 'Worksheet' | 'Slide' | 'PPTX' | 'DOCX';
export type PaymentMethod = 'free' | 'qris' | 'va_bca' | 'card' | 'ewallet';
export type NotificationType =
  | 'exam_reminder'
  | 'quiz_result'
  | 'forum_reply'
  | 'subscription'
  | 'certificate_issued'
  | 'enrollment_approved'
  | 'enrollment_rejected';
export type EnrollmentStatus = 'pending_approval' | 'in_progress' | 'completed' | 'rejected';

export const ROLE_LABELS: Record<NormalizedRole, string> = {
  pelajar: 'Pelajar',
  mahasiswa: 'Mahasiswa',
  instruktur: 'Instruktur',
  dosen: 'Dosen',
  staff: 'Staf Akademik',
  admin_master: 'Admin Master',
};

export const ROLE_DESCRIPTIONS: Record<NormalizedRole, string> = {
  pelajar: 'Akses kursus universal, unduh modul belajar, kuis daring, pengingat ujian, dan sertifikat.',
  mahasiswa: 'Portal akademik dengan ringkasan mata kuliah, SKS ekuivalen, IPK kuis, jadwal UTS/UAS, dan transkrip.',
  instruktur: 'Kreator kursus independen dengan paket langganan bulanan, Studio Instruktur, dan analitik.',
  dosen: 'Pengajar institusional resmi tanpa batas langganan, manajemen kelas/ujian, dan integrasi Siakad.',
  staff: 'Operator operasional untuk penjadwalan ujian, moderasi forum, dan sinkronisasi API eksternal.',
  admin_master: 'Pengendali penuh sistem untuk membuat akun dosen, instruktur, mahasiswa, pelajar, dan manajemen peran.',
};

export function normalizeRole(role?: string | null): NormalizedRole {
  switch (role) {
    case 'student':
    case 'pelajar':
      return 'pelajar';
    case 'mahasiswa':
      return 'mahasiswa';
    case 'instructor':
    case 'instruktur':
      return 'instruktur';
    case 'dosen':
      return 'dosen';
    case 'staff':
      return 'staff';
    case 'admin_master':
      return 'admin_master';
    default:
      return 'pelajar';
  }
}

export const VALIDATION_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  DISPLAY_NAME_MAX: 100,
  DEPARTMENT_MAX: 100,
  COURSE_TITLE_MIN: 3,
  COURSE_TITLE_MAX: 140,
  COURSE_SUBTITLE_MAX: 220,
  COURSE_DESC_MAX: 2000,
  MATERIAL_TITLE_MAX: 140,
  MATERIAL_SUMMARY_MAX: 400,
  MATERIAL_CONTENT_MAX: 15000,
  QUIZ_TITLE_MAX: 140,
  QUIZ_DESC_MAX: 500,
  MAX_QUESTIONS: 20,
  THREAD_TITLE_MIN: 4,
  THREAD_TITLE_MAX: 180,
  THREAD_BODY_MIN: 6,
  THREAD_BODY_MAX: 3000,
  REPLY_BODY_MIN: 2,
  REPLY_BODY_MAX: 2500,
  API_LABEL_MAX: 80,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  role: UserRole;
  subscriptionTier: SubscriptionTier;
  accountStatus?: AccountStatus;
  department?: string;
  createdBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccountInvite {
  id: string;
  email: string;
  displayName: string;
  role: NormalizedRole;
  department: string;
  accountStatus: InviteStatus;
  createdBy: string;
  claimedByUid: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface UserPrivateInfo {
  email: string;
  pushEnabled: boolean;
  reminderLeadMinutes: number;
  updatedAt?: unknown;
}

export interface SubscriptionPlan {
  id: 'starter' | 'pro' | 'enterprise';
  name: string;
  targetAudience: string;
  priceMonthly: number;
  maxCourses: number;
  maxStudentsLabel: string;
  analyticsLevel: string;
  apiAccessLabel: string;
  highlights: string[];
}

export interface UserSubscription {
  userId: string;
  planId: 'starter' | 'pro' | 'enterprise';
  planName: string;
  priceMonthly: number;
  paymentMethod: PaymentMethod;
  status: 'active' | 'cancelled';
  maxCourses: number;
  expiresAt: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SubscriptionInvoice {
  id: string;
  userId: string;
  invoiceNumber: string;
  planName: string;
  amount: number;
  paymentMethod: string;
  status: 'paid';
  createdAtIso: string;
}

export interface Course {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  category: string;
  level: CourseLevel;
  thumbnailUrl: string;
  instructorId: string;
  instructorName: string;
  published: boolean;
  materialCount: number;
  maxQuota?: number;
  isStarter?: boolean;
}

export interface CourseQuota {
  courseId: string;
  instructorId: string;
  maxQuota: number;
  enrolledCount: number;
  updatedAtIso: string;
}

export interface Material {
  id: string;
  courseId: string;
  instructorId: string;
  title: string;
  summary: string;
  contentMarkdown: string;
  fileName: string;
  fileType: MaterialFileType;
  fileSizeLabel: string;
  orderIndex: number;
  durationMinutes: number;
  deadlineAt?: string;
  videoUrl?: string;
  chapterNumber?: number;
  chapterTitle?: string;
  subPartCode?: string;
  requiredAssignmentId?: string;
  attachmentUrl?: string;
  attachmentName?: string;
  attachmentMimeType?: string;
  attachmentSizeLabel?: string;
  contentHtml?: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ModuleQuiz {
  id: string;
  courseId: string;
  chapterNumber: number;
  title: string;
  description: string;
  passingScore: number;
  questions: QuizQuestion[];
}

export interface ModuleQuizResult {
  quizId: string;
  chapterNumber: number;
  score: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  answers: number[];
  completedAtIso: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  instructorId: string;
  title: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  questions: QuizQuestion[];
}

export interface QuizAttempt {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  quizId: string;
  instructorId: string;
  score: number;
  passed: boolean;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  answers: number[];
  wrongQuestionIndices: number[];
  createdAtIso: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  instructorId: string;
  completedMaterialIds: string[];
  downloadedMaterialIds: string[];
  moduleQuizResults?: Record<string, ModuleQuizResult>;
  bestQuizScore: number;
  progressPercent: number;
  status: EnrollmentStatus;
  reviewedBy?: string;
  reviewNote?: string;
  enrolledAtIso: string;
  updatedAtIso: string;
}

export interface ExamSchedule {
  id: string;
  courseId: string;
  courseTitle: string;
  instructorId: string;
  title: string;
  scheduledAt: string;
  durationMinutes: number;
}

export interface NotificationItem {
  id: string;
  userId: string;
  examId: string;
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  createdAtIso: string;
}

export interface ForumThread {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  courseId: string;
  courseTitle: string;
  title: string;
  body: string;
  status: 'open' | 'resolved';
  upvotes: number;
  upvoterIds: string[];
  replyCount: number;
  bestReplyId: string;
  createdAtIso: string;
  updatedAtIso: string;
}

export interface ForumReply {
  id: string;
  threadId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  isBestAnswer: boolean;
  createdAtIso: string;
}

export interface ApiKeyRecord {
  id: string;
  userId: string;
  label: string;
  keyPrefix: string;
  keyToken: string;
  scope: 'read' | 'read_write';
  active: boolean;
  createdAtIso: string;
}

export interface SyncLog {
  id: string;
  userId: string;
  endpoint: string;
  direction: 'inbound' | 'outbound';
  targetSystem: string;
  recordsSynced: number;
  status: 'success' | 'failed';
  createdAtIso: string;
}

export interface CertificateRecord {
  id: string;
  certificateNumber: string;
  verificationCode: string;
  userId: string;
  recipientName: string;
  recipientRole: NormalizedRole;
  department: string;
  courseId: string;
  courseTitle: string;
  courseCategory: string;
  courseLevel: CourseLevel;
  instructorId: string;
  instructorName: string;
  totalMaterials: number;
  completedMaterials: number;
  bestQuizScore: number;
  totalAssignments?: number;
  completedAssignments?: number;
  totalModuleQuizzes?: number;
  passedModuleQuizzes?: number;
  predicate?: string;
  completedModuleTitles?: string[];
  issuedAtIso: string;
}

export interface CertificateVerificationRecord {
  certificateNumber: string;
  verificationCode: string;
  recipientName: string;
  recipientRole: NormalizedRole;
  department: string;
  courseId: string;
  courseTitle: string;
  courseCategory: string;
  courseLevel: CourseLevel;
  instructorName: string;
  totalMaterials: number;
  completedMaterials: number;
  bestQuizScore: number;
  totalAssignments?: number;
  completedAssignments?: number;
  totalModuleQuizzes?: number;
  passedModuleQuizzes?: number;
  predicate?: string;
  status: 'valid' | 'revoked';
  issuedAtIso: string;
}

export type EventCategory =
  | 'Webinar'
  | 'Live Class (ILT)'
  | 'Mentoring'
  | 'Konsultasi'
  | 'Workshop';

export type MeetingPlatform = 'Google Meet' | 'Zoom';

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  platform?: MeetingPlatform;
  isMandatory?: boolean;
  courseId: string;
  courseTitle: string;
  hostId: string;
  hostName: string;
  facilitatorName: string;
  meetUrl: string;
  scheduledAt: string;
  durationMinutes: number;
  capacity: number;
  isStarter?: boolean;
}

export type EventAttendanceStatus = 'registered' | 'attending' | 'absent';

export type AttendanceSource =
  | 'auto_meet_join'
  | 'auto_zoom_join'
  | 'auto_course_enroll'
  | 'instructor_sync'
  | 'manual_instructor';

export interface EventRegistration {
  id: string;
  userId: string;
  userName: string;
  eventId: string;
  courseId?: string;
  hostId: string;
  eventTitle: string;
  status: EventAttendanceStatus;
  attendanceSource?: AttendanceSource;
  joinedAtIso?: string;
  syncedAtIso?: string;
  feedbackRating: number;
  feedbackComment: string;
  registeredAtIso: string;
  updatedAtIso: string;
}

export type AppView =
  | 'lik_profile'
  | 'dashboard'
  | 'catalog'
  | 'course_detail'
  | 'events'
  | 'exams'
  | 'forum'
  | 'news'
  | 'subscription'
  | 'instructor_studio'
  | 'analytics'
  | 'api_console'
  | 'admin_console'
  | 'profile';

export type NewsCategory = 'Prestasi & Juara' | 'Info & Pengumuman' | 'Liputan Kegiatan';

export interface NewsArticle {
  id: string;
  title: string;
  category: NewsCategory;
  summary: string;
  contentHtml: string;
  imageUrl?: string;
  winnerNames?: string;
  achievementLabel?: string;
  pinned?: boolean;
  authorId: string;
  authorName: string;
  publishedAtIso: string;
  updatedAtIso: string;
  isStarter?: boolean;
}

export interface Assignment {
  id: string;
  courseId: string;
  instructorId: string;
  title: string;
  description: string;
  dueDateIso: string;
  maxScore: number;
  submissionFormat: 'link_or_file' | 'pitch_deck' | 'code_repo';
  createdAtIso: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  courseId: string;
  userId: string;
  userName: string;
  userEmail?: string;
  workUrl: string;
  notes: string;
  submittedAtIso: string;
  score?: number;
  status: 'submitted' | 'reviewed' | 'needs_revision';
  feedback?: string;
  gradedAtIso?: string;
  gradedBy?: string;
}

export interface AiChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface AiGeneratedQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}
