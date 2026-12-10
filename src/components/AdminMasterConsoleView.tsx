import React, { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  GraduationCap,
  KeyRound,
  LayoutGrid,
  Plus,
  Save,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { FIREBASE_AUTH_PROVIDERS_URL } from '../lib/firebase';
import {
  AccountInvite,
  AccountStatus,
  Course,
  CourseQuota,
  NormalizedRole,
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  UserProfile,
} from '../types/lms';
import { KNOWN_TEST_ACCOUNTS } from '../data/mockAccounts';

interface AdminMasterConsoleViewProps {
  currentUserId?: string;
  allUsers: UserProfile[];
  accountInvites: AccountInvite[];
  courses: Course[];
  courseQuotas: Record<string, CourseQuota>;
  onProvisionAccount: (input: {
    displayName: string;
    email: string;
    password: string;
    role: NormalizedRole;
    department: string;
  }) => Promise<{ status: 'created_with_auth' | 'invite_queued' | 'error'; message: string }>;
  onUpdateAccount: (
    targetUser: UserProfile,
    nextRole: NormalizedRole,
    nextStatus: AccountStatus,
    nextDepartment: string
  ) => Promise<void>;
  onDeleteInvite: (inviteId: string) => Promise<void>;
  onUpdateCourseQuota: (course: Course, nextMaxQuota: number) => Promise<boolean>;
}

const ALL_ROLES: NormalizedRole[] = [
  'admin_master',
  'dosen',
  'instruktur',
  'mahasiswa',
  'pelajar',
];

const FEATURE_MATRIX: Array<{
  role: NormalizedRole;
  portalName: string;
  target: string;
  features: string;
  subscriptionNote: string;
}> = [
  {
    role: 'pelajar',
    portalName: 'Portal Pelajar',
    target: 'Siswa sekolah & pembelajar umum',
    features: 'Dashboard progres, unduh materi, kuis modul & ujian akhir, pengingat ujian, sertifikat PDF ber-QR, forum',
    subscriptionNote: 'Akses penuh gratis katalog & sertifikat',
  },
  {
    role: 'mahasiswa',
    portalName: 'Portal Akademik Mahasiswa',
    target: 'Mahasiswa perguruan tinggi ITG',
    features: 'Ringkasan SKS ekuivalen, simulasi IPK kuis, jadwal UTS/UAS, unduh transkrip & sertifikat PDF resmi',
    subscriptionNote: 'Akses akademik penuh institusi',
  },
  {
    role: 'dosen',
    portalName: 'Workspace Dosen',
    target: 'Dosen institusi & pembina HIPMI',
    features: 'Terbit mata kuliah & kuis tanpa batas, AI Quiz Generator ✨, penilaian tugas mahasiswa, event Meet',
    subscriptionNote: 'Bebas biaya (Institusional)',
  },
  {
    role: 'instruktur',
    portalName: 'Studio Pengajar & Mentor',
    target: 'Pengajar kursus & mentor bisnis HIPMI',
    features: 'Studio Instruktur & kuota kelas tak terbatas, susun modul/kuis, analitik peserta, penilaian tugas',
    subscriptionNote: 'Akses penuh gratis (Tanpa langganan)',
  },
  {
    role: 'admin_master',
    portalName: 'Konsol Admin Master',
    target: 'Pengendali utama sistem LIK Academy',
    features: 'Penerbitan akun peran, kendali kuota kelas, manajemen hak akses, suspensi akun, analitik global',
    subscriptionNote: 'Hak akses otoritas penuh',
  },
];

export const AdminMasterConsoleView: React.FC<AdminMasterConsoleViewProps> = ({
  currentUserId,
  allUsers,
  accountInvites,
  courses,
  courseQuotas,
  onProvisionAccount,
  onUpdateAccount,
  onDeleteInvite,
  onUpdateCourseQuota,
}) => {
  const [activeTab, setActiveTab] = useState<'quotas' | 'users' | 'provision' | 'policy'>('quotas');
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<NormalizedRole | 'all'>('all');

  // Account creation form state
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<NormalizedRole>('dosen');
  const [department, setDepartment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [provisionResult, setProvisionResult] = useState<{
    status: 'created_with_auth' | 'invite_queued' | 'error';
    message: string;
  } | null>(null);

  // Course quotas state
  const [quotaDrafts, setQuotaDrafts] = useState<Record<string, string>>({});
  const [savingQuotaId, setSavingQuotaId] = useState<string | null>(null);
  const [editingDepts, setEditingDepts] = useState<Record<string, string>>({});

  const handleSaveQuota = async (course: Course) => {
    const fallbackQuota = courseQuotas[course.id]?.maxQuota ?? course.maxQuota ?? 50;
    const rawVal = quotaDrafts[course.id];
    const parsed = rawVal !== undefined ? Number(rawVal) : fallbackQuota;
    if (!Number.isFinite(parsed) || parsed < 1) return;
    setSavingQuotaId(course.id);
    try {
      await onUpdateCourseQuota(course, parsed);
    } finally {
      setSavingQuotaId(null);
    }
  };

  // Merge Firestore users with standard known test accounts if not yet populated
  const displayUsers = useMemo(() => {
    const map = new Map<string, UserProfile>();
    allUsers.forEach((u) => map.set(u.uid, u));

    Object.values(KNOWN_TEST_ACCOUNTS).forEach((mock) => {
      if (!map.has(mock.uid)) {
        map.set(mock.uid, {
          uid: mock.uid,
          displayName: mock.displayName,
          photoURL: '',
          role: mock.role,
          subscriptionTier: mock.role === 'instruktur' ? 'pro' : 'none',
          accountStatus: 'active',
          department: mock.department,
          createdBy: 'system',
        });
      }
    });

    return Array.from(map.values());
  }, [allUsers]);

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      total: displayUsers.length,
      dosen: 0,
      instruktur: 0,
      mahasiswa: 0,
      pelajar: 0,
      admin_master: 0,
    };
    displayUsers.forEach((u) => {
      const r = u.role as string;
      map[r] = (map[r] || 0) + 1;
    });
    return map;
  }, [displayUsers]);

  const filteredUsers = useMemo(() => {
    let list = displayUsers;
    if (roleFilter !== 'all') {
      list = list.filter((u) => u.role === roleFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (u) =>
          u.displayName.toLowerCase().includes(q) ||
          (u.department && u.department.toLowerCase().includes(q)) ||
          u.role.toLowerCase().includes(q)
      );
    }
    return list;
  }, [displayUsers, roleFilter, searchQuery]);

  const handleProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setProvisionResult(null);
    const res = await onProvisionAccount({
      displayName,
      email,
      password,
      role,
      department,
    });
    setProvisionResult(res);
    setSubmitting(false);
    if (res.status !== 'error') {
      setDisplayName('');
      setEmail('');
      setPassword('');
      setDepartment('');
    }
  };

  const totalSeats = courses.reduce((sum, c) => {
    const q = courseQuotas[c.id];
    return sum + (q?.maxQuota ?? c.maxQuota ?? 50);
  }, 0);

  const totalEnrolled = courses.reduce((sum, c) => {
    const q = courseQuotas[c.id];
    return sum + (q?.enrolledCount ?? 0);
  }, 0);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Premium Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 p-6 sm:p-8 text-white shadow-xl border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Otoritas Tertinggi Admin Master</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
              Konsol Kendali Ekosistem HIPMI PT ITG
            </h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Kelola batas kuota pendaftaran kelas, terbitkan akun instruktur &amp; dosen, serta pantau seluruh data civitas akademika dalam satu ruang kendali terintegrasi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveTab('provision')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-all shadow-md active:scale-95"
            >
              <UserPlus className="w-4 h-4" />
              Terbitkan Akun Baru
            </button>
            <button
              onClick={() => setActiveTab('quotas')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs backdrop-blur-xs border border-white/20 transition-all active:scale-95"
            >
              <BookOpen className="w-4 h-4" />
              Kelola Kuota Kelas
            </button>
          </div>
        </div>

        {/* Ambient glow accent */}
        <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      </section>

      {/* 4-Stat Metric Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Total Akun Terdaftar</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">{counts.total}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            {counts.admin_master} Admin Master
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs hover:border-emerald-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Tenaga Pengajar</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <GraduationCap className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {counts.dosen + counts.instruktur}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {counts.dosen} Dosen · {counts.instruktur} Mentor
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs hover:border-indigo-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Peserta Belajar</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {counts.mahasiswa + counts.pelajar}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {counts.mahasiswa} Mahasiswa · {counts.pelajar} Pelajar
          </p>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Kapasitas Kuota Kelas</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {totalEnrolled} <span className="text-sm font-normal text-slate-500">/ {totalSeats}</span>
          </p>
          <p className="text-[11px] text-emerald-600 font-medium mt-1">
            {Math.max(0, totalSeats - totalEnrolled)} kursi tersedia
          </p>
        </div>
      </section>

      {/* Navigation Tabs Bar */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl overflow-x-auto">
        <button
          onClick={() => setActiveTab('quotas')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'quotas'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
          <span>Manajemen Kuota Kelas ({courses.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'users'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Users className="w-3.5 h-3.5 text-blue-600" />
          <span>Direktori Akun &amp; Peran ({counts.total})</span>
        </button>

        <button
          onClick={() => setActiveTab('provision')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'provision'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5 text-indigo-600" />
          <span>Penerbitan Akun Baru</span>
        </button>

        <button
          onClick={() => setActiveTab('policy')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'policy'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Shield className="w-3.5 h-3.5 text-slate-600" />
          <span>Kebijakan Hak Akses Peran</span>
        </button>
      </div>

      {/* TAB 1: MANAJEMEN KUOTA KELAS */}
      {activeTab === 'quotas' && (
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Kapasitas &amp; Batas Kuota Seluruh Mata Kuliah
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Sistem pendaftaran peserta menggunakan kuota real-time otomatis. Anda dapat menambah atau membatasi kapasitas kursi kelas di bawah ini.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 font-semibold border border-emerald-200">
                Pendaftaran Otomatis Aktif
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {courses.map((course) => {
              const q = courseQuotas[course.id];
              const currentMax = q?.maxQuota ?? course.maxQuota ?? 50;
              const enrolledCount = q?.enrolledCount ?? 0;
              const remainingSeats = Math.max(0, currentMax - enrolledCount);
              const isFull = enrolledCount >= currentMax;
              const draftVal = quotaDrafts[course.id] ?? String(currentMax);
              const isBusy = savingQuotaId === course.id;
              const percentage = Math.min(100, Math.round((enrolledCount / currentMax) * 100));

              return (
                <div
                  key={course.id}
                  className="border border-slate-200 rounded-xl p-5 hover:border-emerald-300 hover:shadow-sm transition-all flex flex-col justify-between gap-4 bg-slate-50/30"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded bg-slate-200 text-slate-700">
                        {course.category} · {course.level}
                      </span>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                          isFull
                            ? 'bg-red-50 text-red-700 border border-red-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}
                      >
                        {isFull ? 'Penuh' : `Tersisa ${remainingSeats} Kursi`}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base leading-snug">
                      {course.title}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Pengampu: <span className="font-medium text-slate-700">{course.instructorName}</span>
                    </p>

                    {/* Progress visual bar */}
                    <div className="space-y-1 pt-1">
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>Keterisian Kelas</span>
                        <span className="font-semibold text-slate-700">{enrolledCount} / {currentMax} Mahasiswa ({percentage}%)</span>
                      </div>
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${
                            isFull ? 'bg-red-500' : percentage > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-slate-200/70">
                    <div className="flex items-center gap-2">
                      <label htmlFor={`quota-in-${course.id}`} className="text-xs font-medium text-slate-600">
                        Ubah Batas:
                      </label>
                      <input
                        id={`quota-in-${course.id}`}
                        type="number"
                        min={Math.max(1, enrolledCount)}
                        max={5000}
                        value={draftVal}
                        onChange={(e) =>
                          setQuotaDrafts((prev) => ({ ...prev, [course.id]: e.target.value }))
                        }
                        className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-mono font-bold text-slate-900 text-center focus:border-emerald-500 focus:outline-none"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleSaveQuota(course)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs transition-colors disabled:opacity-50 shadow-xs"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {isBusy ? 'Menyimpan...' : 'Simpan Kuota'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: DIREKTORI PENGGUNA & KONTROL STATUS */}
      {activeTab === 'users' && (
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 space-y-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Direktori Pengguna &amp; Manajemen Peran
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Pantau hak akses setiap pengguna, ubah departemen, atau tangguhkan akses akun jika diperlukan.
              </p>
            </div>

            {/* Search Input */}
            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama, prodi, atau peran..."
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none bg-slate-50 focus:bg-white"
              />
            </div>
          </div>

          {/* Filter Chips */}
          <div className="flex flex-wrap items-center gap-1.5 pb-2">
            <button
              onClick={() => setRoleFilter('all')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                roleFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Semua ({displayUsers.length})
            </button>
            {ALL_ROLES.map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  roleFilter === r
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {ROLE_LABELS[r]} ({counts[r] || 0})
              </button>
            ))}
          </div>

          {filteredUsers.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl">
              <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-xs text-slate-500 font-medium">Tidak ada akun yang sesuai dengan pencarian atau filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-semibold">
                    <th className="py-3 px-4">Nama Pengguna</th>
                    <th className="py-3 px-4">Fakultas / Unit / Prodi</th>
                    <th className="py-3 px-4">Peran Sistem</th>
                    <th className="py-3 px-4">Status Akun</th>
                    <th className="py-3 px-4 text-right">Opsi Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((u) => {
                    const normalized = u.role as NormalizedRole;
                    const isSelf = u.uid === currentUserId || u.role === 'admin_master';
                    const deptValue =
                      editingDepts[u.uid] !== undefined ? editingDepts[u.uid] : u.department || '';

                    return (
                      <tr key={u.uid} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-700 text-white flex items-center justify-center font-bold text-xs shrink-0">
                              {u.displayName.slice(0, 1).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">
                                {u.displayName} {isSelf ? '(Anda)' : ''}
                              </p>
                              <p className="text-[11px] text-slate-400 font-mono truncate">
                                UID: {u.uid.slice(0, 14)}...
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <input
                            type="text"
                            value={deptValue}
                            onChange={(e) =>
                              setEditingDepts((prev) => ({ ...prev, [u.uid]: e.target.value }))
                            }
                            onBlur={() => {
                              if (deptValue !== (u.department || '')) {
                                void onUpdateAccount(
                                  u,
                                  normalized,
                                  u.accountStatus || 'active',
                                  deptValue
                                );
                              }
                            }}
                            placeholder="Isi fakultas/unit..."
                            className="w-48 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                          />
                        </td>
                        <td className="py-3.5 px-4">
                          <select
                            disabled={isSelf}
                            value={normalized}
                            onChange={(e) =>
                              void onUpdateAccount(
                                u,
                                e.target.value as NormalizedRole,
                                u.accountStatus || 'active',
                                deptValue
                              )
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 disabled:opacity-60 focus:border-blue-500 focus:outline-none"
                          >
                            {ALL_ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              u.accountStatus === 'suspended'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full ${u.accountStatus === 'suspended' ? 'bg-red-500' : 'bg-emerald-500'}`} />
                            {u.accountStatus === 'suspended' ? 'Ditangguhkan' : 'Aktif'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {!isSelf && (
                            <button
                              onClick={() =>
                                void onUpdateAccount(
                                  u,
                                  normalized,
                                  u.accountStatus === 'suspended' ? 'active' : 'suspended',
                                  deptValue
                                )
                              }
                              className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                                u.accountStatus === 'suspended'
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-red-50 hover:text-red-700 hover:border-red-200'
                              }`}
                            >
                              {u.accountStatus === 'suspended' ? 'Aktifkan Akun' : 'Tangguhkan'}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PENERBITAN AKUN BARU */}
      {activeTab === 'provision' && (
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm max-w-3xl">
          <div className="flex items-start gap-4 pb-4 border-b border-slate-100">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <UserPlus className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Penerbitan Akun Baru (Dosen, Mentor &amp; Mahasiswa)
              </h2>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Buat kredensial akun langsung. Pengguna dapat masuk menggunakan email dan kata sandi yang Anda tentukan, atau langsung menggunakan Google OAuth dengan email yang sama.
              </p>
            </div>
          </div>

          {provisionResult && (
            <div
              className={`rounded-xl border p-4 text-xs leading-relaxed space-y-2 ${
                provisionResult.status === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-900'
              }`}
            >
              <div className="flex items-center gap-2 font-bold">
                {provisionResult.status === 'error' ? <ShieldAlert className="w-4 h-4 text-red-600" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                <span>{provisionResult.message}</span>
              </div>
            </div>
          )}

          <form onSubmit={(e) => void handleProvisionSubmit(e)} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap &amp; Gelar
                </label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Contoh: Dr. Andi Wijaya, M.Kom."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Alamat Email Resmi
                </label>
                <input
                  type="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@kampus.ac.id"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Peran Pengguna
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as NormalizedRole)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-medium text-slate-900 focus:border-emerald-600 focus:outline-none"
                >
                  {ALL_ROLES.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Fakultas / Program Studi / Divisi
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="Contoh: Teknik Informatika / HIPMI Muda"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Kata Sandi Awal (Min. 6 Karakter)
              </label>
              <input
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Buat kata sandi sementara untuk pengguna..."
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-all shadow-md active:scale-95 disabled:opacity-50"
              >
                {submitting ? 'Memproses Penerbitan...' : `Terbitkan Akun ${ROLE_LABELS[role]}`}
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 4: KEBIJAKAN HAK AKSES PERAN */}
      {activeTab === 'policy' && (
        <section className="bg-white border border-slate-200/80 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Kebijakan Isolasi &amp; Matriks Fitur Per Peran
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Untuk menjaga integritas akademik dan kerahasiaan evaluasi, setiap peran hanya dapat melihat ruang kerja dan menu yang diotorisasi.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURE_MATRIX.map((mat) => (
              <div
                key={mat.role}
                className="border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-3 bg-slate-50/40"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-bold text-sm text-slate-900">{ROLE_LABELS[mat.role]}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {mat.portalName}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mb-2">Sasaran: {mat.target}</p>
                  <p className="text-xs text-slate-700 leading-relaxed bg-white p-2.5 rounded-lg border border-slate-100">
                    {mat.features}
                  </p>
                </div>
                <div className="pt-2 border-t border-slate-200/60 text-[11px] text-slate-500">
                  <span>Kebijakan Biaya: <strong>{mat.subscriptionNote}</strong></span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
