import React, { useEffect, useState } from 'react';
import {
  Award,
  BookCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileCheck2,
  Printer,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CertificateRecord, ROLE_LABELS } from '../types/lms';
import {
  deriveCertificatePredicate,
  downloadDigitalCertificatePdf,
  generateQrDataUrl,
  getCertificateVerifyUrl,
} from '../utils/certificateUtils';

interface CertificatePreviewCardProps {
  certificate: CertificateRecord;
  compact?: boolean;
  onVerifyCode?: (code: string) => void;
}

export const CertificatePreviewCard: React.FC<CertificatePreviewCardProps> = ({
  certificate,
  compact = false,
  onVerifyCode,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const verifyUrl = getCertificateVerifyUrl(certificate.verificationCode);
  const predicate = deriveCertificatePredicate(certificate);

  useEffect(() => {
    let active = true;
    generateQrDataUrl(verifyUrl)
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [verifyUrl]);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(certificate.verificationCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard mungkin dibatasi oleh browser
    }
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(verifyUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Abaikan jika clipboard gagal
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      await downloadDigitalCertificatePdf(certificate);
    } finally {
      setDownloading(false);
    }
  };

  const issuedDate = new Date(certificate.issuedAtIso).toLocaleDateString('id-ID', {
    dateStyle: 'long',
  });

  const totalAssignments = certificate.totalAssignments ?? 0;
  const completedAssignments = certificate.completedAssignments ?? 0;
  const totalModuleQuizzes = certificate.totalModuleQuizzes ?? 0;
  const passedModuleQuizzes = certificate.passedModuleQuizzes ?? 0;

  return (
    <div className="space-y-4">
      {/* Lembar Sertifikat Resmi LIK Academy (By HIPMI PT ITG) */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-300 bg-white shadow-sm print:shadow-none print:border-slate-900">
        {/* Pita Aksen Navy & Emerald */}
        <div className="h-2.5 w-full bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-600" />

        <div className={compact ? 'p-3 sm:p-4' : 'p-4 sm:p-6'}>
          <div
            className={`relative rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-slate-50/35 to-emerald-50/25 ${
              compact ? 'p-4 sm:p-5' : 'p-5 sm:p-8'
            }`}
          >
            {/* Header Institusi */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm">
                  <Award className="h-5 w-5 text-emerald-400" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold tracking-tight text-slate-900">
                      LIK ACADEMY
                    </span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 border border-slate-200">
                      By HIPMI PT ITG
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Lembaga Inkubasi Kewirausahaan · Institut Teknologi Garut
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  Predikat: {predicate}
                </span>
                <div className="mt-2 font-mono text-xs font-semibold text-slate-700">
                  No. {certificate.certificateNumber}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-500">
                  Diterbitkan {issuedDate}
                </div>
              </div>
            </div>

            {/* Konten Utama Penerima */}
            <div className="py-7">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                Sertifikat Kompetensi &amp; Kelulusan Resmi
              </div>

              <p className="mt-3 text-sm text-slate-500">Diberikan dengan bangga kepada:</p>

              <h3 className="mt-1.5 font-serif text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                {certificate.recipientName}
              </h3>

              <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-800">
                  {ROLE_LABELS[certificate.recipientRole] || 'Pembelajar'}
                </span>
                {certificate.department && (
                  <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-600">
                    {certificate.department}
                  </span>
                )}
              </div>

              <p className="mt-5 max-w-3xl text-sm leading-relaxed text-slate-600">
                Telah menuntaskan seluruh rangkaian sub-modul pembelajaran, tugas praktik setiap modul,
                kuis evaluasi per modul, serta Ujian Komprehensif Akhir pada program kelas:
              </p>

              <div className="mt-3 rounded-2xl border border-slate-200/90 bg-white/90 px-4 py-3.5 shadow-2xs">
                <div className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                  {certificate.courseTitle}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>Level Kompetensi: <strong className="text-slate-700">{certificate.courseLevel}</strong></span>
                  <span>•</span>
                  <span>Penyelenggara: <strong className="text-slate-700">LIK Academy (By HIPMI PT ITG)</strong></span>
                </div>
              </div>

              {/* 4 Kartu Status Kelulusan (Materi, Tugas Modul, Kuis Modul, Ujian Akhir) */}
              <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <BookCheck className="h-3.5 w-3.5 text-slate-700" />
                    Materi Kurikulum
                  </div>
                  <div className="mt-1.5 text-base font-bold text-slate-900">
                    {certificate.completedMaterials}/{certificate.totalMaterials} Bagian
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-emerald-700">
                    100% Terbaca Tuntas
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <FileCheck2 className="h-3.5 w-3.5 text-slate-700" />
                    Tugas Modul
                  </div>
                  <div className="mt-1.5 text-base font-bold text-slate-900">
                    {totalAssignments > 0 ? `${completedAssignments}/${totalAssignments} Tugas` : 'Terpenuhi'}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-emerald-700">
                    {totalAssignments > 0 && completedAssignments >= totalAssignments
                      ? 'Seluruh Tugas Terkumpul'
                      : 'Portofolio Terverifikasi'}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <ClipboardCheck className="h-3.5 w-3.5 text-slate-700" />
                    Kuis Per Modul
                  </div>
                  <div className="mt-1.5 text-base font-bold text-slate-900">
                    {totalModuleQuizzes > 0
                      ? `${passedModuleQuizzes}/${totalModuleQuizzes} Lulus`
                      : 'Terverifikasi'}
                  </div>
                  <div className="mt-0.5 text-[11px] font-medium text-emerald-700">
                    Evaluasi Bertahap Lulus
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Ujian Komprehensif
                  </div>
                  <div className="mt-1.5 text-base font-bold text-emerald-900">
                    {certificate.bestQuizScore > 0 ? `${certificate.bestQuizScore}%` : 'Tuntas'}
                  </div>
                  <div className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                    {predicate}
                  </div>
                </div>
              </div>

              {/* Daftar Kompetensi Modul yang Dikuasai */}
              {certificate.completedModuleTitles && certificate.completedModuleTitles.length > 0 && (
                <div className="mt-4 rounded-xl border border-slate-200/80 bg-white/80 p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                    Kompetensi Modul yang Dikuasai
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {certificate.completedModuleTitles.map((title, idx) => (
                      <span
                        key={`${title}-${idx}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
                        {title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Otorisasi & Verifikasi QR */}
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-t border-slate-200 pt-5">
              {/* QR Verifikasi */}
              <div className="flex items-center gap-4">
                <div className="flex h-22 w-22 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR Verifikasi ${certificate.verificationCode}`}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <QrCode className="h-10 w-10 text-slate-400" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                    Verifikasi Keaslian Digital
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <code className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-900">
                      {certificate.verificationCode}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 print:hidden"
                      title="Salin kode verifikasi"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-600" />
                          <span className="text-emerald-700">Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>Salin Kode</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Pindai QR atau verifikasi daring melalui portal LIK Academy ITG.
                  </p>
                </div>
              </div>

              {/* Tanda Tangan Ganda */}
              <div className="grid grid-cols-2 gap-6 sm:gap-10">
                <div>
                  <div className="h-7 border-b border-slate-300" />
                  <div className="mt-1.5 text-sm font-bold text-slate-900">
                    {certificate.instructorName}
                  </div>
                  <div className="text-[11px] text-slate-500">Instruktur &amp; Mentor Kelas</div>
                </div>
                <div>
                  <div className="h-7 border-b border-slate-300" />
                  <div className="mt-1.5 text-sm font-bold text-slate-900">
                    LIK Academy ITG
                  </div>
                  <div className="text-[11px] text-slate-500">Pengelola LIK &amp; HIPMI PT ITG</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bilah Aksi Unduh PDF & Cetak */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 print:hidden">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-60 shadow-2xs"
          >
            <Download className="h-4 w-4 text-emerald-400" />
            {downloading ? 'Membuat Dokumen PDF...' : 'Unduh Sertifikat (PDF)'}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <Printer className="h-4 w-4" />
            Cetak Sertifikat
          </button>

          {onVerifyCode && (
            <button
              type="button"
              onClick={() => onVerifyCode(certificate.verificationCode)}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <ShieldCheck className="h-4 w-4" />
              Cek Verifikasi QR
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
        >
          {copiedLink ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              <span className="text-emerald-700">Tautan Verifikasi Disalin</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span>Salin Link Verifikasi</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
