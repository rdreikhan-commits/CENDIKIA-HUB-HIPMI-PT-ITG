import React, { useEffect, useState } from 'react';
import { Award, Check, Copy, Download, Printer, QrCode, ShieldCheck } from 'lucide-react';
import { CertificateRecord, ROLE_LABELS } from '../types/lms';
import {
  downloadDigitalCertificateHtml,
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
  const [copiedCode, setCopiedCode] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [downloading, setDownloading] = useState(false);

  const issuedDate = new Date(certificate.issuedAtIso).toLocaleDateString('id-ID', {
    dateStyle: 'long',
  });
  const roleLabel = ROLE_LABELS[certificate.recipientRole] || 'Pembelajar';
  const verifyUrl = getCertificateVerifyUrl(certificate.verificationCode);

  useEffect(() => {
    let active = true;
    void generateQrDataUrl(verifyUrl)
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
      // Ignore clipboard errors
    }
  };

  const handleDownloadHtml = async () => {
    setDownloading(true);
    try {
      await downloadDigitalCertificateHtml(certificate);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Live Editorial Certificate Sheet */}
      <div
        className={`bg-white border-2 border-slate-900 rounded-xl shadow-xs print:shadow-none ${
          compact ? 'p-4 sm:p-5' : 'p-5 sm:p-7'
        }`}
      >
        <div
          className={`border border-slate-300 rounded-lg bg-slate-50/40 ${
            compact ? 'p-5 sm:p-6' : 'p-6 sm:p-8'
          }`}
        >
          {/* Top Header Row */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold tracking-tight text-slate-900">CendekiaHub</p>
                <p className="text-[11px] text-slate-500">Sertifikat Kelulusan Digital Resmi</p>
              </div>
            </div>
            <div className="sm:text-right text-[11px] font-mono text-slate-600 tabular-nums">
              <p className="font-semibold text-slate-900">No. {certificate.certificateNumber}</p>
              <p className="text-slate-500 mt-0.5">Kode: {certificate.verificationCode}</p>
            </div>
          </div>

          {/* Recipient & Course Statement */}
          <div className="py-6 sm:py-8 space-y-3">
            <p className="text-[11px] font-semibold tracking-wider text-blue-700">
              Diberikan Kepada
            </p>
            <h3
              className={`font-bold text-slate-900 tracking-tight ${
                compact ? 'text-2xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              {certificate.recipientName}
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
              {roleLabel}
              {certificate.department ? ` (${certificate.department})` : ''} telah menyelesaikan{' '}
              <strong className="text-slate-900">100% materi pembelajaran</strong> (
              <span className="font-mono tabular-nums">
                {certificate.completedMaterials}/{certificate.totalMaterials}
              </span>{' '}
              modul) pada kursus:
            </p>
            <p className="text-lg sm:text-xl font-bold text-blue-700 pt-1">
              {certificate.courseTitle}
            </p>
            <p className="text-xs text-slate-500 tabular-nums">
              Bidang {certificate.courseCategory} · Tingkat {certificate.courseLevel}
              {certificate.bestQuizScore > 0
                ? ` · Nilai Evaluasi Kuis Terbaik: ${certificate.bestQuizScore}/100`
                : ''}
            </p>
          </div>

          {/* Signatures & Scannable QR Verification Footer */}
          <div className="pt-5 border-t border-slate-200 flex flex-col md:flex-row md:items-end justify-between gap-5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
              <div>
                <p className="text-slate-500">Tanggal Diterbitkan</p>
                <p className="font-semibold text-slate-900 mt-1 tabular-nums">{issuedDate}</p>
              </div>
              <div>
                <p className="text-slate-500">Pengajar / Instruktur</p>
                <p className="font-semibold text-slate-900 mt-1">{certificate.instructorName}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-slate-500">Status Keaslian</p>
                <p className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 mt-1">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Terverifikasi Resmi via QR & Kode Autentikasi
                </p>
              </div>
            </div>

            {/* Scannable QR Barcode Block */}
            <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-lg p-2.5 shrink-0">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code verifikasi ${certificate.verificationCode}`}
                  className="w-20 h-20 rounded border border-slate-100 bg-white shrink-0"
                />
              ) : (
                <div className="w-20 h-20 rounded border border-slate-100 bg-slate-50 flex items-center justify-center shrink-0">
                  <QrCode className="w-8 h-8 text-slate-400" />
                </div>
              )}
              <div className="space-y-1 max-w-[175px]">
                <p className="text-[11px] font-semibold text-slate-800 leading-tight">
                  Pindai QR untuk Cek Keaslian
                </p>
                <p className="text-[11px] font-mono text-slate-600 break-all">
                  {certificate.verificationCode}
                </p>
                {onVerifyCode && (
                  <button
                    type="button"
                    onClick={() => onVerifyCode(certificate.verificationCode)}
                    className="text-[11px] font-medium text-blue-600 hover:underline print:hidden"
                  >
                    Uji Verifikasi Publik →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <button
          type="button"
          onClick={() => void handleCopyCode()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
        >
          {copiedCode ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-600" />
              Kode Verifikasi Disalin
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5 text-slate-500" />
              Salin Kode Verifikasi
            </>
          )}
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            Cetak Halaman
          </button>
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleDownloadHtml()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            {downloading ? 'Menyiapkan QR...' : 'Unduh Sertifikat Digital'}
          </button>
        </div>
      </div>
    </div>
  );
};
