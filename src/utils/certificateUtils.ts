import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';
import { CertificateRecord, ROLE_LABELS } from '../types/lms';

export function buildCertificateIdentifiers(userId: string, courseId: string) {
  const year = new Date().getFullYear();
  const seed = `${userId}_${courseId}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const codeHex = hash.toString(16).toUpperCase().padStart(6, '0').slice(0, 6);
  const courseTag = courseId
    .replace(/^course-/, '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'X');

  return {
    certificateNumber: `CH-${year}-${courseTag}-${codeHex}`,
    verificationCode: `VER-${year}-${codeHex}-${userId.slice(0, 4).toUpperCase()}`,
  };
}

export function getCertificateVerifyUrl(verificationCode: string): string {
  const cleanCode = verificationCode.trim();
  if (typeof window !== 'undefined' && window.location?.origin) {
    return `${window.location.origin}/?verify=${encodeURIComponent(cleanCode)}`;
  }
  return `/?verify=${encodeURIComponent(cleanCode)}`;
}

export function deriveCertificatePredicate(cert: CertificateRecord): string {
  if (cert.predicate && cert.predicate.trim()) return cert.predicate.trim();
  const score = cert.bestQuizScore > 0 ? cert.bestQuizScore : 100;
  if (score >= 90) return 'Sangat Memuaskan (Cum Laude)';
  if (score >= 80) return 'Sangat Baik';
  if (score >= 70) return 'Kompeten & Lulus';
  return 'Tuntas';
}

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 240,
    margin: 1,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

/**
 * Menghasilkan dan mengunduh sertifikat digital resmi dalam format PDF (A4 Landscape).
 */
export async function downloadDigitalCertificatePdf(cert: CertificateRecord) {
  const issuedDate = new Date(cert.issuedAtIso).toLocaleDateString('id-ID', {
    dateStyle: 'long',
  });
  const roleLabel = ROLE_LABELS[cert.recipientRole] || 'Pembelajar';
  const verifyUrl = getCertificateVerifyUrl(cert.verificationCode);
  const predicate = deriveCertificatePredicate(cert);

  let qrDataUrl = '';
  try {
    qrDataUrl = await generateQrDataUrl(verifyUrl);
  } catch {
    qrDataUrl = '';
  }

  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = 297;
  const pageH = 210;

  // Latar bersih putih gading halus
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');

  // Bingkai ganda bergaya institusional LIK ITG & HIPMI PT ITG
  doc.setDrawColor(15, 23, 42); // slate-900
  doc.setLineWidth(1.1);
  doc.rect(10, 10, pageW - 20, pageH - 20);

  doc.setDrawColor(203, 213, 225); // slate-300
  doc.setLineWidth(0.35);
  doc.rect(13.5, 13.5, pageW - 27, pageH - 27);

  // Pita aksen atas (Navy + Emerald stripe)
  doc.setFillColor(15, 23, 42);
  doc.rect(13.5, 13.5, pageW - 27, 4, 'F');
  doc.setFillColor(16, 185, 129); // emerald-500
  doc.rect(13.5, 17.5, pageW - 27, 1.1, 'F');

  // Header kiri: Identitas LIK Academy
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('LIK ACADEMY', 22, 28);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text('By HIPMI PT ITG · Lembaga Inkubasi Kewirausahaan Institut Teknologi Garut', 22, 33);

  // Header kanan: Nomor sertifikat & tanggal terbit
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`No. Sertifikat: ${cert.certificateNumber}`, pageW - 22, 27.5, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(`Diterbitkan pada ${issuedDate}`, pageW - 22, 33, { align: 'right' });

  // Garis pemisah header
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(22, 37.5, pageW - 22, 37.5);

  // Judul Sertifikat
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(5, 150, 105); // emerald-600
  doc.text('SERTIFIKAT KOMPETENSI & KELULUSAN PROGRAM', 22, 46.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text('Diberikan secara resmi kepada:', 22, 54);

  // Nama Penerima
  doc.setFont('times', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(15, 23, 42);
  doc.text(cert.recipientName || 'Peserta LIK Academy', 22, 65.5);

  // Role & Program Studi / Unit
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  const deptText = cert.department ? ` — ${cert.department}` : '';
  doc.text(`${roleLabel}${deptText}`, 22, 72.5);

  // Pill Predikat di kanan atas area penerima
  doc.setFillColor(236, 253, 245); // emerald-50
  doc.setDrawColor(167, 243, 208); // emerald-200
  doc.roundedRect(pageW - 92, 53, 70, 14, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(4, 120, 87);
  doc.text('PREDIKAT KELULUSAN', pageW - 57, 58.5, { align: 'center' });
  doc.setFontSize(9.5);
  doc.text(predicate, pageW - 57, 64, { align: 'center' });

  // Keterangan penyelesaian & Nama Kelas
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    'Telah menuntaskan seluruh sub-modul pembelajaran, tugas praktik modul, kuis evaluasi per modul, serta Ujian Komprehensif Akhir pada kelas:',
    22,
    83,
    { maxWidth: pageW - 44 }
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15.5);
  doc.setTextColor(15, 23, 42);
  const courseTitleLines = doc.splitTextToSize(cert.courseTitle, pageW - 44) as string[];
  doc.text(courseTitleLines.slice(0, 2), 22, 92.5);

  const levelY = courseTitleLines.length > 1 ? 105 : 99;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Level Kompetensi: ${cert.courseLevel}  ·  Penyelenggara: LIK Academy (By HIPMI PT ITG)`, 22, levelY);

  // 4 Kartu Metrik Kelulusan & Evaluasi
  const cardY = levelY + 5.5;
  const totalWidth = pageW - 44; // 253 mm
  const gap = 4;
  const cardW = (totalWidth - gap * 3) / 4; // ~60.25 mm
  const cardH = 19;

  const totalAsg = cert.totalAssignments ?? 0;
  const completedAsg = cert.completedAssignments ?? 0;
  const totalModuleQuizzes = cert.totalModuleQuizzes ?? 0;
  const passedModuleQuizzes = cert.passedModuleQuizzes ?? 0;

  const metricBoxes = [
    {
      label: 'MATERI DISELESAIKAN',
      value: `${cert.completedMaterials}/${cert.totalMaterials} Bagian`,
      sub: '100% Kurikulum Tuntas',
    },
    {
      label: 'TUGAS PRAKTIK MODUL',
      value: totalAsg > 0 ? `${completedAsg}/${totalAsg} Tugas` : 'Terpenuhi',
      sub: totalAsg > 0 && completedAsg >= totalAsg ? 'Semua Tugas Terkumpul' : 'Portofolio Praktik',
    },
    {
      label: 'KUIS EVALUASI MODUL',
      value: totalModuleQuizzes > 0 ? `${passedModuleQuizzes}/${totalModuleQuizzes} Lulus` : 'Terverifikasi',
      sub: 'Evaluasi Bertahap Modul',
    },
    {
      label: 'UJIAN KOMPREHENSIF',
      value: cert.bestQuizScore > 0 ? `${cert.bestQuizScore}%` : 'Tuntas',
      sub: cert.bestQuizScore > 0 ? 'Lulus Evaluasi Akhir' : 'Kelulusan Kurikulum',
    },
  ];

  metricBoxes.forEach((box, idx) => {
    const x = 22 + idx * (cardW + gap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cardY, cardW, cardH, 1.8, 1.8, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7);
    doc.setTextColor(100, 116, 139);
    doc.text(box.label, x + 3.5, cardY + 5.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text(box.value, x + 3.5, cardY + 11.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7);
    doc.setTextColor(5, 150, 105);
    doc.text(box.sub, x + 3.5, cardY + 16.5);
  });

  // Ringkasan Modul yang Dikuasai
  const modulesY = cardY + cardH + 6.5;
  if (cert.completedModuleTitles && cert.completedModuleTitles.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text('KOMPETENSI MODUL YANG DIKUASAI:', 22, modulesY);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    const joinedModules = cert.completedModuleTitles.join('  •  ');
    const wrappedModules = doc.splitTextToSize(joinedModules, pageW - 44) as string[];
    doc.text(wrappedModules.slice(0, 2), 22, modulesY + 4.5);
  }

  // Footer: QR Verifikasi + Instruktur + Otorisasi LIK ITG
  const footerTop = 160;
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(22, footerTop - 4, pageW - 22, footerTop - 4);

  // Blok kiri: QR Code + info verifikasi
  if (qrDataUrl) {
    doc.addImage(qrDataUrl, 'PNG', 22, footerTop, 24, 24);
  } else {
    doc.setDrawColor(203, 213, 225);
    doc.rect(22, footerTop, 24, 24);
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(15, 23, 42);
  doc.text('VERIFIKASI KEASLIAN DIGITAL', 50, footerTop + 4.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(5, 150, 105);
  doc.text(`Kode: ${cert.verificationCode}`, 50, footerTop + 10);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(100, 116, 139);
  const urlLines = doc.splitTextToSize(verifyUrl, 85) as string[];
  doc.text(urlLines.slice(0, 2), 50, footerTop + 15);
  doc.text('Pindai QR untuk memvalidasi status lulus.', 50, footerTop + 23);

  // Blok tengah: Instruktur Kelas
  doc.setDrawColor(148, 163, 184);
  doc.line(148, footerTop + 16, 204, footerTop + 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(cert.instructorName || 'Tim Mentor LIK Academy', 148, footerTop + 20.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Instruktur & Kurator Program', 148, footerTop + 24.5);

  // Blok kanan: Pengelola LIK Academy & HIPMI PT ITG
  doc.setDrawColor(148, 163, 184);
  doc.line(214, footerTop + 16, pageW - 22, footerTop + 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('LIK Academy (By HIPMI PT ITG)', 214, footerTop + 20.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Pengelola Akademik & Inkubasi ITG', 214, footerTop + 24.5);

  doc.save(`Sertifikat-${cert.certificateNumber}.pdf`);
}
