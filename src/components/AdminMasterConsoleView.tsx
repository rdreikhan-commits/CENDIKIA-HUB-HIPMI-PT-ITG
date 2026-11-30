import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  KeyRound,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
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
  'dosen',
  'instruktur',
  'mahasiswa',
  'pelajar',
  'staff',
  'admin_master',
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
    features: 'Dashboard progres, unduh materi, kuis daring, pengingat ujian, sertifikat, forum',
    subscriptionNote: 'Opsional upgrade ke Instruktur',
  },
  {
    role: 'mahasiswa',
    portalName: 'Portal Akademik Mahasiswa',
    target: 'Mahasiswa perguruan tinggi',
    features: 'Ringkasan SKS ekuivalen, simulasi IPK kuis, jadwal UTS/UAS, unduh transkrip akademik',
    subscriptionNote: 'Akses akademik penuh',
  },
  {
    role: 'dosen',
    portalName: 'Workspace Dosen',
    target: 'Dosen institusi / kampus resmi',
    features: 'Terbit mata kuliah & kuis tanpa batas langganan, analitik kelas, jadwal ujian, API Siakad',
    subscriptionNote: 'Bebas biaya langganan (Institusional)',
  },
  {
    role: 'instruktur',
    portalName: 'Studio Kreator Instruktur',
    target: 'Pengajar kursus independen',
    features: 'Studio Instruktur sesuai kuota paket bulanan, analitik peserta, katalog & forum',
    subscriptionNote: 'Menggunakan paket bulanan (Pemula/Pro/Enterprise)',
  },
  {
    role: 'staff',
    portalName: 'Panel Staf Akademik',
    target: 'Operator & admin operasional kampus',
    features: 'Penjadwalan ujian terpusat, moderasi forum diskusi, integrasi sinkronisasi REST API',
    subscriptionNote: 'Tidak perlu langganan',
  },
  {
    role: 'admin_master',
    portalName: 'Konsol Admin Master',
    target: 'Pengendali utama sistem',
    features: 'Buat akun semua peran, atur kuota kelas institusional, ubah hak akses & suspensi akun',
    subscriptionNote: 'Hak akses penuh',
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

  const [roleFilter, setRoleFilter] = useState<NormalizedRole | 'all'>('all');
  const [editingDepts, setEditingDepts] = useState<Record<string, string>>({});
  const [quotaDrafts, setQuotaDrafts] = useState<Record<string, string>>({});
  const [savingQuotaId, setSavingQuotaId] = useState<string | null>(null);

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

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      total: allUsers.length,
      dosen: 0,
      instruktur: 0,
      mahasiswa: 0,
      pelajar: 0,
      staff: 0,
      admin_master: 0,
    };
    allUsers.forEach((u) => {
      const r = u.role as string;
      map[r] = (map[r] || 0) + 1;
    });
    return map;
  }, [allUsers]);

  const filteredUsers = useMemo(() => {
    if (roleFilter === 'all') return allUsers;
    return allUsers.filter((u) => u.role === roleFilter);
  }, [allUsers, roleFilter]);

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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700 mb-1.5">
            <ShieldCheck className="w-4 h-4" />
            <span>Otoritas Admin Master</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Konsol Admin Master & Manajemen Akun Peran
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Buat akun baru untuk Dosen, Instruktur, Mahasiswa, Pelajar, dan Staf Akademik, atur kapasitas kuota seluruh kelas, serta kelola kebijakan peran yang terisolasi.
          </p>
        </div>
      </div>

      {/* 4-Column Summary Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Akun Terdaftar</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">{counts.total}</p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {counts.admin_master} Admin Master · {counts.staff} Staf
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Tenaga Pengajar</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.dosen + counts.instruktur}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {counts.dosen} Dosen · {counts.instruktur} Instruktur
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Peserta Belajar</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {counts.mahasiswa + counts.pelajar}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {counts.mahasiswa} Mahasiswa · {counts.pelajar} Pelajar
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Antrean Undangan</span>
            <KeyRound className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
            {accountInvites.filter((i) => i.accountStatus === 'pending').length}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Dari total {accountInvites.length} penugasan
          </p>
        </div>
      </section>

      {/* Account Provisioning Form */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-200">
          <UserPlus className="w-5 h-5 text-blue-600" />
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Buat Akun Baru (Dosen, Instruktur, Mahasiswa, Pelajar & Lainnya)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Jika kata sandi diisi (min. 6 karakter), kredensial Firebase Auth dibuat langsung tanpa mengeluarkan sesi Anda. Jika dikosongkan, peran otomatis aktif saat pengguna masuk via Google OAuth.
            </p>
          </div>
        </div>

        {provisionResult && (
          <div
            className={`rounded-lg border p-3.5 text-xs leading-relaxed space-y-2 ${
              provisionResult.status === 'error'
                ? 'border-red-200 bg-red-50 text-red-800'
                : provisionResult.status === 'created_with_auth'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-blue-200 bg-blue-50 text-blue-900'
            }`}
          >
            <p>{provisionResult.message}</p>
            {provisionResult.status === 'invite_queued' &&
              provisionResult.message.includes('Firebase Console') && (
                <a
                  href={FIREBASE_AUTH_PROVIDERS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-blue-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 transition-colors"
                >
                  <span>Aktifkan Email/Password di Firebase Console</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
          </div>
        )}

        <form onSubmit={(e) => void handleProvisionSubmit(e)} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Dr. Andi Wijaya, M.Kom."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Alamat Email
              </label>
              <input
                type="email"
                required
                maxLength={254}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="dosen@kampus.ac.id"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Peran Akun
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as NormalizedRole)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Fakultas / Jurusan / Sekolah / Unit
              </label>
              <input
                type="text"
                maxLength={100}
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Contoh: Fakultas Ilmu Komputer"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Kata Sandi Awal (Opsional, min. 6 karakter)
              </label>
              <input
                type="password"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kosongkan untuk login Google OAuth"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                {submitting ? 'Membuat Akun...' : `Buat Akun ${ROLE_LABELS[role]}`}
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-500">
            Hak akses {ROLE_LABELS[role]}: {ROLE_DESCRIPTIONS[role]}
          </p>
        </form>
      </section>

      {/* Account Directory */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Direktori Akun Aktif & Kontrol Peran
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah peran pengguna secara langsung atau tangguhkan akses akun bila diperlukan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              onClick={() => setRoleFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                roleFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Semua ({allUsers.length})
            </button>
            {ALL_ROLES.map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  roleFilter === r
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ROLE_LABELS[r]} ({counts[r] || 0})
              </button>
            ))}
          </div>
        </div>

        {filteredUsers.length === 0 ? (
          <p className="text-xs text-slate-500 py-8 text-center border border-dashed border-slate-200 rounded-lg">
            Belum ada akun pada filter peran ini.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Pengguna</th>
                  <th className="py-2.5 pr-4 font-medium">Unit / Prodi</th>
                  <th className="py-2.5 pr-4 font-medium">Peran</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => {
                  const normalized = u.role as NormalizedRole;
                  const isSelf = u.uid === currentUserId;
                  const deptValue =
                    editingDepts[u.uid] !== undefined ? editingDepts[u.uid] : u.department || '';
                  return (
                    <tr key={u.uid} className="hover:bg-slate-50/60">
                      <td className="py-3 pr-4">
                        <p className="font-semibold text-slate-900">
                          {u.displayName} {isSelf ? '(Anda)' : ''}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">
                          UID {u.uid.slice(0, 10)} · Sumber: {u.createdBy || 'self'}
                        </p>
                      </td>
                      <td className="py-3 pr-4">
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
                          placeholder="Tambahkan unit..."
                          className="w-40 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-800"
                        />
                      </td>
                      <td className="py-3 pr-4">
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
                          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-800 disabled:opacity-60"
                        >
                          {ALL_ROLES.map((r) => (
                            <option key={r} value={r}>
                              {ROLE_LABELS[r]}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`font-medium ${
                            u.accountStatus === 'suspended'
                              ? 'text-red-600'
                              : 'text-emerald-700'
                          }`}
                        >
                          {u.accountStatus === 'suspended' ? 'Ditangguhkan' : 'Aktif'}
                        </span>
                      </td>
                      <td className="py-3 text-right">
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
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                              u.accountStatus === 'suspended'
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {u.accountStatus === 'suspended' ? 'Aktifkan' : 'Tangguhkan'}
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

      {/* Pending / Claimed Account Invites */}
      {accountInvites.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Antrean Penugasan & Undangan Akun
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Akun yang berstatus Menunggu akan langsung memperoleh peran yang ditentukan saat login menggunakan email terkait.
            </p>
          </div>
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
            {accountInvites.map((inv) => (
              <div
                key={inv.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">
                    {inv.displayName} · <span className="font-mono text-slate-600">{inv.email}</span>
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    Peran: <strong className="text-slate-800">{ROLE_LABELS[inv.role]}</strong>
                    {inv.department ? ` · ${inv.department}` : ''} · Status:{' '}
                    <span
                      className={
                        inv.accountStatus === 'claimed'
                          ? 'text-emerald-700 font-medium'
                          : 'text-amber-700 font-medium'
                      }
                    >
                      {inv.accountStatus === 'claimed' ? 'Sudah Aktif' : 'Menunggu Login Pertama'}
                    </span>
                  </p>
                </div>
                <button
                  onClick={() => void onDeleteInvite(inv.id)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:text-red-600 hover:border-red-200 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Admin Master Course Quota Management */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Manajemen Kuota Seluruh Kelas
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pendaftaran kelas berjalan otomatis berbasis kuota tanpa ACC manual. Sesuaikan batas kursi tiap mata kuliah di bawah ini.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5 tabular-nums whitespace-nowrap">
            {courses.length} Total Kelas
          </span>
        </div>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          {courses.map((course) => {
            const q = courseQuotas[course.id];
            const currentMax = q?.maxQuota ?? course.maxQuota ?? 50;
            const enrolledCount = q?.enrolledCount ?? 0;
            const remainingSeats = Math.max(0, currentMax - enrolledCount);
            const isFull = enrolledCount >= currentMax;
            const draftVal = quotaDrafts[course.id] ?? String(currentMax);
            const isBusy = savingQuotaId === course.id;

            return (
              <div
                key={course.id}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span>{course.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{course.instructorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className={isFull ? 'text-red-600 font-medium' : 'text-emerald-700 font-medium'}>
                      {isFull ? 'Kuota Penuh' : `Sisa ${remainingSeats} kursi`}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-slate-900">{course.title}</p>
                  <p className="text-xs text-slate-600 tabular-nums">
                    Terisi: <strong className="font-mono text-slate-900">{enrolledCount}</strong> /{' '}
                    <strong className="font-mono text-slate-900">{currentMax}</strong> peserta
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <label className="text-xs text-slate-600" htmlFor={`admin-quota-${course.id}`}>
                    Kuota:
                  </label>
                  <input
                    id={`admin-quota-${course.id}`}
                    type="number"
                    min={Math.max(1, enrolledCount)}
                    max={5000}
                    value={draftVal}
                    onChange={(e) =>
                      setQuotaDrafts((prev) => ({ ...prev, [course.id]: e.target.value }))
                    }
                    className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-900 font-mono tabular-nums"
                  />
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleSaveQuota(course)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors disabled:opacity-50 whitespace-nowrap"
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

      {/* Isolated Single-Portal Role Feature Matrix */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Kebijakan Isolasi Portal Per Peran
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Setiap akun hanya dapat mengakses satu portal khusus sesuai peran yang ditetapkan saat masuk untuk menjaga fokus dan keamanan.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2.5 pr-4 font-medium">Peran & Portal</th>
                <th className="py-2.5 pr-4 font-medium">Sasaran Pengguna</th>
                <th className="py-2.5 pr-4 font-medium">Fitur Eksklusif Portal</th>
                <th className="py-2.5 font-medium">Kebijakan Langganan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {FEATURE_MATRIX.map((row) => (
                <tr key={row.role} className="hover:bg-slate-50/60">
                  <td className="py-3 pr-4">
                    <p className="font-semibold text-slate-900">{ROLE_LABELS[row.role]}</p>
                    <p className="text-[11px] text-slate-500">{row.portalName}</p>
                  </td>
                  <td className="py-3 pr-4 text-slate-700">{row.target}</td>
                  <td className="py-3 pr-4 text-slate-600 max-w-md leading-relaxed">
                    {row.features}
                  </td>
                  <td className="py-3 text-slate-600">{row.subscriptionNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
