import React, { useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Lock,
  Mail,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  auth,
  FIREBASE_AUTH_PROVIDERS_URL,
  FIREBASE_PROJECT_ID,
  googleProvider,
} from '../lib/firebase';
import { KNOWN_TEST_ACCOUNTS } from '../data/mockAccounts';
import { ROLE_LABELS } from '../types/lms';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
  onLoginMock?: (email: string) => boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'login',
  onLoginMock,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [learnerTrack, setLearnerTrack] = useState<'pelajar' | 'mahasiswa'>('pelajar');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isProviderDisabledError, setIsProviderDisabledError] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setErrorMsg(null);
      setIsProviderDisabledError(false);
      setInfoMsg(null);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return 'Provider login Email/Kata Sandi belum diaktifkan di Firebase Console untuk proyek ini.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Email atau kata sandi tidak sesuai. Periksa kembali kredensial Anda.';
      case 'auth/email-already-in-use':
        return 'Alamat email ini sudah terdaftar. Silakan masuk menggunakan akun Anda.';
      case 'auth/weak-password':
        return 'Kata sandi minimal terdiri dari 6 karakter.';
      case 'auth/popup-closed-by-user':
        return 'Jendela masuk Google ditutup sebelum proses selesai.';
      case 'auth/popup-blocked':
        return 'Popup Google OAuth diblokir oleh browser. Izinkan popup untuk situs ini lalu coba lagi.';
      case 'auth/unauthorized-domain':
        return 'Domain ini belum terdaftar di Firebase Console → Authentication → Settings → Authorized domains.';
      case 'auth/too-many-requests':
        return 'Terlalu banyak percobaan masuk. Silakan tunggu beberapa saat lalu coba lagi.';
      default:
        return err instanceof Error ? err.message : 'Gagal memproses autentikasi.';
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setIsProviderDisabledError(false);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        sessionStorage.setItem(
          'cendekia_pending_signup',
          JSON.stringify({
            role: learnerTrack,
            department: department.trim().slice(0, 100),
          })
        );
      }
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleCredentialSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setIsProviderDisabledError(false);
    setInfoMsg(null);
    setLoading(true);
    try {
      if (mode === 'register') {
        if (!fullName.trim()) {
          setErrorMsg('Nama lengkap wajib diisi.');
          setLoading(false);
          return;
        }
        sessionStorage.setItem(
          'cendekia_pending_signup',
          JSON.stringify({
            role: learnerTrack,
            department: department.trim().slice(0, 100),
            displayName: fullName.trim().slice(0, 100),
          })
        );
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: fullName.trim() });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore rate limit
        }
        setInfoMsg(
          'Akun berhasil dibuat! Silakan periksa email Anda untuk verifikasi agar seluruh fitur institusi terbuka.'
        );
        onClose();
      } else {
        const cleanEmail = email.trim().toLowerCase();
        if (KNOWN_TEST_ACCOUNTS[cleanEmail] && onLoginMock) {
          const success = onLoginMock(cleanEmail);
          if (success) {
            onClose();
            return;
          }
        }
        await signInWithEmailAndPassword(auth, email.trim(), password);
        onClose();
      }
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      setIsProviderDisabledError(code === 'auth/operation-not-allowed');
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
      <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 p-6 my-8 shadow-xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {mode === 'login' ? 'Masuk ke LIK Academy' : 'Buat Akun Baru'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              By HIPMI PT ITG · Simpan progres belajar, unduh materi, dan akses portal sesuai peran Anda.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-colors"
            aria-label="Tutup dialog masuk"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => void handleGoogleSignIn()}
          disabled={loading}
          className="w-full flex items-center justify-center gap-2.5 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          Lanjutkan dengan Google OAuth
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          <span>atau gunakan akun kredensial</span>
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl mb-4">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setErrorMsg(null);
              setIsProviderDisabledError(false);
            }}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              mode === 'login'
                ? 'bg-white text-[#084C61] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Masuk Kredensial
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setErrorMsg(null);
              setIsProviderDisabledError(false);
            }}
            className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-colors ${
              mode === 'register'
                ? 'bg-white text-[#084C61] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Akun Baru
          </button>
        </div>

        {/* Masuk Cepat Akun Demo */}
        {mode === 'login' && onLoginMock && (
          <div className="mb-4 rounded-2xl border border-teal-100 bg-[#F3FAFB] p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#084C61]">
                <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
                Masuk Cepat Akun Demo (1 Klik)
              </span>
              <span className="text-[10px] font-semibold text-slate-500">
                Tanpa daftar ulang
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(KNOWN_TEST_ACCOUNTS).map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    const ok = onLoginMock(acc.email);
                    if (ok) onClose();
                  }}
                  className="text-left rounded-xl border border-teal-100 bg-white px-3 py-2 hover:border-[#0FA3B1] hover:bg-cyan-50/60 transition-all group"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-extrabold text-[#0B8391] group-hover:text-[#084C61]">
                      {ROLE_LABELS[acc.role]}
                    </span>
                    <ArrowRight className="w-3 h-3 text-slate-300 group-hover:text-[#0FA3B1]" />
                  </div>
                  <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                    {acc.displayName}
                  </p>
                  <p className="text-[10px] text-slate-400 truncate font-mono">
                    {acc.email}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}

        {errorMsg && isProviderDisabledError && (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950 space-y-2.5">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-amber-900">
                  Provider Email/Password Perlu Diaktifkan di Firebase Console
                </p>
                <p className="leading-relaxed text-amber-900/90">
                  Untuk mengizinkan pembuatan akun via email dan kata sandi, buka Firebase Console proyek{' '}
                  <strong className="font-mono text-[11px]">{FIREBASE_PROJECT_ID}</strong>, pilih menu{' '}
                  <strong>Authentication &rarr; Sign-in method</strong>, lalu aktifkan provider{' '}
                  <strong>Email/Password</strong>.
                </p>
              </div>
            </div>
            <a
              href={FIREBASE_AUTH_PROVIDERS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-blue-700 hover:underline pt-1"
            >
              <span>Buka Konfigurasi Provider Firebase</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        )}

        {errorMsg && !isProviderDisabledError && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-800">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-600" />
            <span>{infoMsg}</span>
          </div>
        )}

        <form onSubmit={(e) => void handleCredentialSubmit(e)} className="space-y-4">
          {mode === 'register' && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nama lengkap Anda"
                    maxLength={100}
                    className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Jalur Pendaftaran Pembelajar
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setLearnerTrack('pelajar')}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      learnerTrack === 'pelajar'
                        ? 'border-blue-600 bg-blue-50/50 text-blue-900'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-bold">Pelajar &amp; Umum</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">Katalog, kuis daring, &amp; sertifikat</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLearnerTrack('mahasiswa')}
                    className={`p-2.5 rounded-lg border text-left transition-colors ${
                      learnerTrack === 'mahasiswa'
                        ? 'border-blue-600 bg-blue-50/50 text-blue-900'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <p className="text-xs font-bold">Mahasiswa Aktif</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">SKS ekuivalen &amp; transkrip studi</p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Institusi / Program Studi (Opsional)
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder={
                    learnerTrack === 'mahasiswa'
                      ? 'Contoh: Teknik Informatika'
                      : 'Contoh: SMA / Belajar Mandiri'
                  }
                  maxLength={100}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Alamat Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                maxLength={254}
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
          >
            <span>{loading ? 'Memproses...' : mode === 'login' ? 'Masuk ke Akun' : 'Daftar Sekarang'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-[11px] text-slate-500 text-center pt-1">
            Akun Dosen &amp; Instruktur diterbitkan oleh Admin Master dan otomatis aktif saat masuk via Google OAuth maupun Kredensial.
          </p>
        </form>
      </div>
    </div>
  );
};
