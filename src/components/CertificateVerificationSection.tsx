import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { CertificateVerificationRecord, ROLE_LABELS } from '../types/lms';

interface CertificateVerificationSectionProps {
  initialCode?: string;
  onVerifyCode: (code: string) => Promise<CertificateVerificationRecord | null>;
  compact?: boolean;
}

export const CertificateVerificationSection: React.FC<CertificateVerificationSectionProps> = ({
  initialCode = '',
  onVerifyCode,
  compact = false,
}) => {
  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [searchedCode, setSearchedCode] = useState<string | null>(null);
  const [result, setResult] = useState<CertificateVerificationRecord | null>(null);

  const runVerification = async (raw: string) => {
    const clean = raw.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setSearchedCode(clean);
    const data = await onVerifyCode(clean);
    setResult(data);
    setLoading(false);
  };

  useEffect(() => {
    const clean = initialCode.trim().toUpperCase();
    if (clean) {
      setCodeInput(clean);
      void runVerification(clean);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialCode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runVerification(codeInput);
  };

  return (
    <div
      className={`bg-white border border-slate-200 rounded-xl ${
        compact ? 'p-5 space-y-5' : 'p-6 sm:p-8 space-y-6'
      }`}
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">
            <QrCode className="w-4 h-4 shrink-0" />
            <span>Portal Verifikasi Keaslian Sertifikat Publik</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Cek Keaslian Sertifikat Digital LIK Academy (By HIPMI PT ITG)
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Pindai QR Code pada sertifikat digital atau masukkan kode verifikasi (contoh:{' '}
            <span className="font-mono text-slate-800">VER-2026-XXXXXX-XXXX</span>) untuk memeriksa keabsahan kelulusan secara langsung.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value)}
            placeholder="Masukkan kode verifikasi (misal: VER-2026-...)"
            maxLength={64}
            className="w-full rounded-lg border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm font-mono text-slate-900 placeholder:font-sans focus:border-blue-600 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !codeInput.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <ShieldCheck className="w-4 h-4" />
          {loading ? 'Memeriksa...' : 'Cek Keaslian'}
        </button>
      </form>

      {searchedCode && !loading && (
        <>
          {result ? (
            <div
              className={`rounded-xl border p-5 sm:p-6 space-y-5 ${
                result.status === 'revoked'
                  ? 'border-red-200 bg-red-50/40'
                  : 'border-emerald-200 bg-emerald-50/40'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                <div className="flex items-center gap-3">
                  {result.status === 'revoked' ? (
                    <ShieldAlert className="w-6 h-6 text-red-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" />
                  )}
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {result.status === 'revoked'
                        ? 'Sertifikat Telah Dicabut'
                        : 'Sertifikat Resmi Terverifikasi Asli'}
                    </p>
                    <p className="text-xs text-slate-600 font-mono tabular-nums mt-0.5">
                      No. {result.certificateNumber} · Kode {result.verificationCode}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 whitespace-nowrap">
                    <Award className="w-4 h-4" />
                    {result.completedMaterials}/{result.totalMaterials} Bagian (100%)
                  </span>
                  {result.predicate && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {result.predicate}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
                <div>
                  <p className="text-slate-500">Pemilik Sertifikat</p>
                  <p className="text-sm font-bold text-slate-900 mt-0.5">{result.recipientName}</p>
                  <p className="text-slate-600 mt-0.5">
                    {ROLE_LABELS[result.recipientRole] || 'Pembelajar'}
                    {result.department ? ` · ${result.department}` : ''}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Kursus / Mata Kuliah</p>
                  <p className="text-sm font-semibold text-blue-700 mt-0.5">
                    {result.courseTitle}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {result.courseCategory} · Tingkat {result.courseLevel}
                  </p>
                </div>

                <div>
                  <p className="text-slate-500">Pengajar & Evaluasi</p>
                  <p className="text-sm font-semibold text-slate-900 mt-0.5">
                    {result.instructorName}
                  </p>
                  <p className="text-slate-600 mt-0.5 tabular-nums">
                    Diterbitkan{' '}
                    {new Date(result.issuedAtIso).toLocaleDateString('id-ID', {
                      dateStyle: 'long',
                    })}
                    {result.bestQuizScore > 0 ? ` · Ujian Akhir ${result.bestQuizScore}/100` : ''}
                  </p>
                  {((result.totalModuleQuizzes ?? 0) > 0 || (result.totalAssignments ?? 0) > 0) && (
                    <p className="text-emerald-700 font-medium mt-1">
                      {(result.totalModuleQuizzes ?? 0) > 0 &&
                        `Kuis Modul ${result.passedModuleQuizzes ?? 0}/${result.totalModuleQuizzes} Lulus`}
                      {(result.totalModuleQuizzes ?? 0) > 0 &&
                        (result.totalAssignments ?? 0) > 0 &&
                        ' · '}
                      {(result.totalAssignments ?? 0) > 0 &&
                        `Tugas ${result.completedAssignments ?? 0}/${result.totalAssignments} Selesai`}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-5 flex items-start gap-3 text-xs text-amber-900">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Kode Verifikasi Tidak Ditemukan
                </p>
                <p className="text-slate-600 mt-1 leading-relaxed">
                  Tidak ada catatan sertifikat resmi dengan kode{' '}
                  <span className="font-mono font-semibold text-slate-900">{searchedCode}</span>.
                  Pastikan seluruh karakter kode pada sertifikat diketik atau dipindai dengan benar.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
