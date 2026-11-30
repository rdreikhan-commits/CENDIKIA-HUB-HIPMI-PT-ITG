import { Material } from '../types/lms';

export function downloadMaterialFile(material: Material, courseTitle: string): void {
  let content = '';
  let mimeType = 'text/markdown;charset=utf-8';
  let fileName = material.fileName;

  if (material.fileType === 'Worksheet' || fileName.endsWith('.csv')) {
    mimeType = 'text/csv;charset=utf-8';
    content = [
      `Kursus,"${courseTitle.replace(/"/g, '""')}"`,
      `Modul,"${material.title.replace(/"/g, '""')}"`,
      `Durasi Estimasi,"${material.durationMinutes} menit"`,
      '',
      'Bagian,Topik Pembelajaran,Status Ceklis,Catatan Siswa',
      `"1","${material.summary.replace(/"/g, '""')}","Belum","Isi ringkasan mandiri Anda"`,
      `"2","Latihan Konsep Kunci","Belum","Catat poin penting untuk kuis"`,
      `"3","Referensi Materi","Belum","Unduh dan tinjau kembali"`,
    ].join('\n');
  } else if (material.fileType === 'PDF') {
    // Generate a clean standalone HTML study document that opens/saves cleanly with complete offline content
    mimeType = 'text/html;charset=utf-8';
    if (!fileName.endsWith('.html')) {
      fileName = fileName.replace(/\.pdf$/i, '') + '-CendekiaHub.html';
    }
    const escapedContent = material.contentMarkdown
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br/>');
    content = `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"/>
<title>${material.title} — ${courseTitle}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; max-width: 780px; margin: 40px auto; padding: 0 24px; color: #0f172a; line-height: 1.65; }
  .meta { color: #475569; font-size: 13px; border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 24px; }
  h1 { font-size: 26px; margin: 0 0 8px; }
  .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 20px; }
</style>
</head>
<body>
  <h1>${material.title}</h1>
  <div class="meta">Kursus: ${courseTitle} · Estimasi: ${material.durationMinutes} menit · CendekiaHub LMS</div>
  <p><strong>Ringkasan:</strong> ${material.summary}</p>
  <div class="box">${escapedContent}</div>
</body>
</html>`;
  } else {
    content = `# ${material.title}\n\nKursus: ${courseTitle}\nEstimasi Durasi: ${material.durationMinutes} menit\n\n> ${material.summary}\n\n${material.contentMarkdown}\n`;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportAnalyticsCsv(
  rows: Array<{
    courseTitle: string;
    studentName: string;
    progressPercent: number;
    bestQuizScore: number;
    status: string;
  }>
): void {
  const header = 'Kursus,Nama Siswa,Progres (%),Nilai Kuis Terbaik,Status';
  const lines = rows.map(
    (r) =>
      `"${r.courseTitle.replace(/"/g, '""')}","${r.studentName.replace(/"/g, '""')}",${r.progressPercent},${r.bestQuizScore},"${r.status === 'completed' ? 'Selesai' : 'Sedang Belajar'}"`
  );
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `laporan-performa-cendekiahub-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
