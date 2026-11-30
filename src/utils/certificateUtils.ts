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

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 180,
    margin: 1,
    color: {
      dark: '#0f172a',
      light: '#ffffff',
    },
  });
}

export async function downloadDigitalCertificateHtml(cert: CertificateRecord) {
  const issuedDate = new Date(cert.issuedAtIso).toLocaleDateString('id-ID', {
    dateStyle: 'long',
  });
  const roleLabel = ROLE_LABELS[cert.recipientRole] || 'Pembelajar';
  const verifyUrl = getCertificateVerifyUrl(cert.verificationCode);
  let qrDataUrl = '';
  try {
    qrDataUrl = await generateQrDataUrl(verifyUrl);
  } catch {
    qrDataUrl = '';
  }

  const html = `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>Sertifikat Digital CendekiaHub — ${cert.courseTitle}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 40px 24px;
      background: #f1f5f9;
      font-family: 'Plus Jakarta Sans', 'DM Sans', system-ui, -apple-system, sans-serif;
      color: #0f172a;
      display: flex;
      justify-content: center;
    }
    .sheet {
      width: 100%;
      max-width: 920px;
      background: #ffffff;
      border: 2px solid #0f172a;
      padding: 48px 56px;
      position: relative;
    }
    .inner-frame {
      border: 1px solid #cbd5e1;
      padding: 40px 44px;
    }
    .top-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 20px;
      margin-bottom: 32px;
      font-size: 12px;
      color: #475569;
    }
    .brand {
      font-weight: 700;
      font-size: 16px;
      color: #0f172a;
      letter-spacing: -0.02em;
    }
    .mono {
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      color: #1e293b;
    }
    .kicker {
      font-size: 12px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #2563eb;
      font-weight: 700;
      margin: 0 0 12px;
    }
    h1 {
      font-size: 38px;
      font-weight: 700;
      margin: 0 0 12px;
      letter-spacing: -0.02em;
      color: #0f172a;
    }
    .lead {
      font-size: 15px;
      color: #475569;
      margin: 0 0 18px;
      line-height: 1.6;
    }
    h2 {
      font-size: 24px;
      color: #1d4ed8;
      margin: 0 0 12px;
      font-weight: 700;
    }
    .course-meta {
      font-size: 13px;
      color: #475569;
      margin-bottom: 36px;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 24px;
      border-top: 1px solid #e2e8f0;
      padding-top: 24px;
      font-size: 12px;
    }
    .sig-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(150px, 1fr));
      gap: 24px;
      flex: 1;
    }
    .sig-label {
      color: #64748b;
      margin-bottom: 6px;
    }
    .sig-val {
      font-weight: 600;
      color: #0f172a;
      font-size: 13px;
    }
    .qr-box {
      display: flex;
      align-items: center;
      gap: 12px;
      border: 1px solid #e2e8f0;
      background: #f8fafc;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .qr-box img {
      width: 78px;
      height: 78px;
      background: #ffffff;
      border: 1px solid #e2e8f0;
      padding: 4px;
      border-radius: 4px;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .sheet { border-width: 1px; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="inner-frame">
      <div class="top-row">
        <div>
          <div class="brand">CendekiaHub</div>
          <div>Sertifikat Kelulusan Digital Resmi</div>
        </div>
        <div style="text-align:right">
          <div class="mono">No. ${cert.certificateNumber}</div>
          <div class="mono" style="margin-top:4px;color:#64748b;">Kode: ${cert.verificationCode}</div>
        </div>
      </div>

      <p class="kicker">Diberikan Kepada</p>
      <h1>${cert.recipientName}</h1>
      <p class="lead">
        ${roleLabel}${cert.department ? ` (${cert.department})` : ''} telah menyelesaikan 100% seluruh modul materi pembelajaran (${cert.completedMaterials}/${cert.totalMaterials} modul) pada kursus:
      </p>

      <h2>${cert.courseTitle}</h2>
      <div class="course-meta">
        Bidang ${cert.courseCategory} · Tingkat ${cert.courseLevel}${
          cert.bestQuizScore > 0 ? ` · Nilai Evaluasi Terbaik: ${cert.bestQuizScore}/100` : ''
        }
      </div>

      <div class="footer">
        <div class="sig-grid">
          <div>
            <div class="sig-label">Tanggal Diterbitkan</div>
            <div class="sig-val">${issuedDate}</div>
          </div>
          <div>
            <div class="sig-label">Pengajar / Instruktur</div>
            <div class="sig-val">${cert.instructorName}</div>
          </div>
        </div>
        <div class="qr-box">
          ${qrDataUrl ? `<img src="${qrDataUrl}" alt="QR Verifikasi Sertifikat ${cert.verificationCode}" />` : ''}
          <div>
            <div class="sig-label" style="margin-bottom:3px;">Pindai QR untuk Cek Keaslian</div>
            <div class="sig-val mono" style="font-size:12px;">${cert.verificationCode}</div>
            <div style="font-size:10px;color:#64748b;margin-top:4px;word-break:break-all;max-width:210px;">${verifyUrl}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Sertifikat-${cert.certificateNumber}.html`;
  a.click();
  URL.revokeObjectURL(url);
}
