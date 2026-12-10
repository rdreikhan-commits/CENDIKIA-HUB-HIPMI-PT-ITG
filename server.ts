import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
let genAiClient: GoogleGenAI | null = null;
if (geminiApiKey && geminiApiKey !== 'MY_GEMINI_API_KEY' && geminiApiKey.length > 5) {
  try {
    genAiClient = new GoogleGenAI({ apiKey: geminiApiKey });
    console.log('✓ Google GenAI client initialized with Gemini 2.5');
  } catch (err) {
    console.warn('! Google GenAI initialization notice:', err);
  }
}

interface RegisteredApiKey {
  id: string;
  userId: string;
  label: string;
  keyToken: string;
  scope: 'read' | 'read_write';
  active: boolean;
}

interface SnapshotCourse {
  id: string;
  title: string;
  category: string;
  level: string;
  instructorName: string;
  materialCount: number;
  published: boolean;
}

interface SnapshotEnrollment {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  progressPercent: number;
  bestQuizScore: number;
  status: string;
  updatedAtIso: string;
}

interface SnapshotAttempt {
  id: string;
  userId: string;
  userName: string;
  courseId: string;
  quizId: string;
  score: number;
  passed: boolean;
  durationSeconds: number;
  wrongQuestionIndices: number[];
  createdAtIso: string;
}

interface SyncReceipt {
  syncId: string;
  sourceSystem: string;
  recordsProcessed: number;
  receivedAt: string;
  payloadPreview: unknown;
}

const apiKeyRegistry = new Map<string, RegisteredApiKey>();
apiKeyRegistry.set('ck_live_demo_cendekiahub_2026', {
  id: 'demo-key-default',
  userId: 'system',
  label: 'Kunci Demo Dokumentasi Interaktif',
  keyToken: 'ck_live_demo_cendekiahub_2026',
  scope: 'read_write',
  active: true,
});

const lmsSnapshot: {
  updatedAt: string;
  courses: SnapshotCourse[];
  enrollments: SnapshotEnrollment[];
  quizAttempts: SnapshotAttempt[];
  inboundReceipts: SyncReceipt[];
} = {
  updatedAt: new Date().toISOString(),
  courses: [
    {
      id: 'course-web-modern',
      title: 'Arsitektur Web Modern & Sistem Terdistribusi',
      category: 'Teknologi',
      level: 'Menengah',
      instructorName: 'Dr. Raka Pratama',
      materialCount: 3,
      published: true,
    },
    {
      id: 'course-uiux-system',
      title: 'Desain Sistem & Pengalaman Pengguna (UI/UX)',
      category: 'Desain',
      level: 'Dasar',
      instructorName: 'Nadia Kusuma, M.Ds',
      materialCount: 3,
      published: true,
    },
    {
      id: 'course-business-data',
      title: 'Analisis Data Bisnis & Pengambilan Keputusan',
      category: 'Bisnis',
      level: 'Menengah',
      instructorName: 'Hendra Wijaya, MBA',
      materialCount: 3,
      published: true,
    },
    {
      id: 'course-science-biotech',
      title: 'Bioteknologi Terapan & Metode Riset Ilmiah',
      category: 'Sains',
      level: 'Mahir',
      instructorName: 'Prof. Sinta Dewi',
      materialCount: 3,
      published: true,
    },
  ],
  enrollments: [],
  quizAttempts: [],
  inboundReceipts: [],
};

interface AuthedRequest extends Request {
  apiKeyRecord?: RegisteredApiKey;
}

function requireApiKey(requiredScope?: 'read' | 'read_write') {
  return (req: AuthedRequest, res: Response, next: NextFunction) => {
    const keyHeader = req.header('X-API-Key') || req.header('Authorization')?.replace(/^Bearer\s+/i, '');
    if (!keyHeader) {
      res.status(401).json({
        error: 'UNAUTHORIZED',
        message: 'Header X-API-Key wajib disertakan untuk mengakses REST API LIK Academy.',
      });
      return;
    }

    const record = apiKeyRegistry.get(keyHeader.trim());
    if (!record || !record.active) {
      res.status(403).json({
        error: 'FORBIDDEN',
        message: 'API Key tidak valid atau telah dinonaktifkan.',
      });
      return;
    }

    if (requiredScope === 'read_write' && record.scope !== 'read_write') {
      res.status(403).json({
        error: 'INSUFFICIENT_SCOPE',
        message: 'Operasi tulis memerlukan API Key dengan izin read_write.',
      });
      return;
    }

    req.apiKeyRecord = record;
    next();
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health check
  app.get('/api/v1/health', (_req: Request, res: Response) => {
    res.json({
      service: 'LIK Academy External LMS REST API (By HIPMI PT ITG)',
      status: 'operational',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    });
  });

  // Internal bridge from authenticated client to keep API keys and live snapshot synchronized
  app.post('/api/v1/internal/sync-bridge', (req: Request, res: Response) => {
    const body = req.body as {
      keys?: RegisteredApiKey[];
      courses?: SnapshotCourse[];
      enrollments?: SnapshotEnrollment[];
      quizAttempts?: SnapshotAttempt[];
    };

    if (Array.isArray(body.keys)) {
      for (const k of body.keys) {
        if (k && typeof k.keyToken === 'string' && k.keyToken.length >= 16) {
          apiKeyRegistry.set(k.keyToken, k);
        }
      }
    }
    if (Array.isArray(body.courses) && body.courses.length > 0) {
      lmsSnapshot.courses = body.courses;
    }
    if (Array.isArray(body.enrollments)) {
      lmsSnapshot.enrollments = body.enrollments;
    }
    if (Array.isArray(body.quizAttempts)) {
      lmsSnapshot.quizAttempts = body.quizAttempts;
    }
    lmsSnapshot.updatedAt = new Date().toISOString();

    res.json({
      synced: true,
      registeredKeys: apiKeyRegistry.size,
      coursesCount: lmsSnapshot.courses.length,
      enrollmentsCount: lmsSnapshot.enrollments.length,
      updatedAt: lmsSnapshot.updatedAt,
    });
  });

  // External REST API: Courses
  app.get('/api/v1/courses', requireApiKey('read'), (req: AuthedRequest, res: Response) => {
    const category = typeof req.query.category === 'string' ? req.query.category.toLowerCase() : null;
    const filtered = category
      ? lmsSnapshot.courses.filter((c) => c.category.toLowerCase() === category)
      : lmsSnapshot.courses;
    res.json({
      meta: {
        total: filtered.length,
        snapshotUpdatedAt: lmsSnapshot.updatedAt,
        keyLabel: req.apiKeyRecord?.label,
      },
      data: filtered,
    });
  });

  // External REST API: Student Progress
  app.get('/api/v1/progress', requireApiKey('read'), (req: AuthedRequest, res: Response) => {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : null;
    const filtered = courseId
      ? lmsSnapshot.enrollments.filter((e) => e.courseId === courseId)
      : lmsSnapshot.enrollments;
    res.json({
      meta: {
        total: filtered.length,
        snapshotUpdatedAt: lmsSnapshot.updatedAt,
      },
      data: filtered,
    });
  });

  // External REST API: Quiz Results
  app.get('/api/v1/quiz-results', requireApiKey('read'), (req: AuthedRequest, res: Response) => {
    const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : null;
    const filtered = courseId
      ? lmsSnapshot.quizAttempts.filter((a) => a.courseId === courseId)
      : lmsSnapshot.quizAttempts;
    res.json({
      meta: {
        total: filtered.length,
        averageScore:
          filtered.length > 0
            ? Math.round(filtered.reduce((acc, cur) => acc + cur.score, 0) / filtered.length)
            : 0,
      },
      data: filtered,
    });
  });

  // External REST API: Aggregated Analytics
  app.get('/api/v1/analytics', requireApiKey('read'), (_req: AuthedRequest, res: Response) => {
    const totalCourses = lmsSnapshot.courses.length;
    const totalEnrollments = lmsSnapshot.enrollments.length;
    const completedEnrollments = lmsSnapshot.enrollments.filter((e) => e.status === 'completed').length;
    const avgProgress =
      totalEnrollments > 0
        ? Math.round(
            lmsSnapshot.enrollments.reduce((sum, e) => sum + e.progressPercent, 0) / totalEnrollments
          )
        : 0;
    const totalAttempts = lmsSnapshot.quizAttempts.length;
    const passCount = lmsSnapshot.quizAttempts.filter((a) => a.passed).length;

    res.json({
      generatedAt: new Date().toISOString(),
      summary: {
        totalCourses,
        totalEnrollments,
        completedEnrollments,
        completionRatePercent:
          totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0,
        averageProgressPercent: avgProgress,
        totalQuizAttempts: totalAttempts,
        quizPassRatePercent: totalAttempts > 0 ? Math.round((passCount / totalAttempts) * 100) : 0,
      },
    });
  });

  // External REST API: Inbound/Outbound Sync Endpoint
  app.post('/api/v1/sync/push', requireApiKey('read_write'), (req: AuthedRequest, res: Response) => {
    const body = req.body as {
      sourceSystem?: string;
      records?: unknown[];
      syncMode?: string;
    };

    const sourceSystem = body.sourceSystem || 'Moodle / LMS Eksternal';
    const records = Array.isArray(body.records) ? body.records : [];
    const receipt: SyncReceipt = {
      syncId: `sync_${Date.now()}`,
      sourceSystem,
      recordsProcessed: records.length,
      receivedAt: new Date().toISOString(),
      payloadPreview: records.slice(0, 3),
    };
    lmsSnapshot.inboundReceipts.unshift(receipt);
    if (lmsSnapshot.inboundReceipts.length > 20) {
      lmsSnapshot.inboundReceipts.pop();
    }

    res.status(201).json({
      status: 'synced',
      message: `Berhasil memproses ${records.length} entri sinkronisasi dari ${sourceSystem}.`,
      receipt,
    });
  });

  // OpenAPI 3.0 Spec
  app.get('/api/v1/openapi.json', (_req: Request, res: Response) => {
    res.json({
      openapi: '3.0.3',
      info: {
        title: 'LIK Academy External LMS Sync API & HIPMI AI Engine',
        version: '1.2.0',
        description: 'REST API untuk sinkronisasi katalog kursus, progres siswa, hasil kuis, analitik, dan AI Mentor HIPMI PT ITG.',
      },
      servers: [{ url: '/api/v1' }],
      components: {
        securitySchemes: {
          ApiKeyAuth: {
            type: 'apiKey',
            in: 'header',
            name: 'X-API-Key',
          },
        },
      },
      security: [{ ApiKeyAuth: [] }],
      paths: {
        '/courses': { get: { summary: 'Ambil daftar kursus dan jumlah materi' } },
        '/progress': { get: { summary: 'Ambil progres belajar seluruh siswa terdaftar' } },
        '/quiz-results': { get: { summary: 'Ambil riwayat skor dan kelulusan kuis daring' } },
        '/analytics': { get: { summary: 'Ambil ringkasan analitik performa pengajaran' } },
        '/sync/push': { post: { summary: 'Kirim payload sinkronisasi data dari LMS eksternal' } },
        '/ai/ask-mentor': { post: { summary: 'Tanya Mentor AI Bisnis & Teknologi HIPMI PT ITG' } },
        '/ai/generate-quiz': { post: { summary: 'Otomasi pembuatan soal kuis dari materi menggunakan AI' } },
      },
    });
  });

  // AI Endpoint 1: Tanya Mentor AI HIPMI PT ITG
  app.post('/api/v1/ai/ask-mentor', async (req: Request, res: Response) => {
    try {
      const { question, courseTitle, materialTitle, materialSummary, history } = req.body as {
        question?: string;
        courseTitle?: string;
        materialTitle?: string;
        materialSummary?: string;
        history?: Array<{ sender: 'user' | 'assistant'; text: string }>;
      };

      if (!question || typeof question !== 'string' || question.trim().length === 0) {
        res.status(400).json({ error: 'BAD_REQUEST', message: 'Pertanyaan wajib diisi.' });
        return;
      }

      if (genAiClient) {
        try {
          const sysPrompt = `Anda adalah Mentor Bisnis & Teknologi LIK Academy by HIPMI PT ITG (Lembaga Inovasi dan Kewirausahaan & Himpunan Pengusaha Muda Indonesia Perguruan Tinggi Institut Teknologi Garut).
Tugas Anda: Membimbing mahasiswa dan pelajar dengan penjelasan yang tajam, praktis, ramah, berbasis praktik wirausaha muda serta kaidah teknologi mutakhir.
Konteks Pembelajaran:
- Kursus: ${courseTitle || 'Umum'}
- Modul Aktif: ${materialTitle || 'Modul'}
- Ringkasan Materi: ${materialSummary || '-'}

Gunakan bahasa Indonesia yang profesional, memotivasi, dan mudah dipahami. Sajikan jawaban terstruktur (gunakan poin/bullet bila menjelaskan tahapan atau tips). Jangan gunakan jargon tanpa penjelasan singkat.`;

          const prompt = `${sysPrompt}\n\nRiwayat Percakapan Sebelumnya:
${(history || []).map((h) => `${h.sender === 'user' ? 'Siswa' : 'Mentor'}: ${h.text}`).join('\n')}

Pertanyaan Siswa:
"${question.trim()}"

Berikan jawaban mentor yang komprehensif, actionable, dan inspiratif:`;

          const aiResp = await genAiClient.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
          });

          const replyText = aiResp.text || '';
          if (replyText.trim().length > 0) {
            res.json({
              success: true,
              answer: replyText.trim(),
              provider: 'gemini-2.5-flash',
              timestamp: new Date().toISOString(),
            });
            return;
          }
        } catch (apiError) {
          console.warn('Gemini API call returned error, serving smart local mentor fallback:', apiError);
        }
      }

      // High-quality contextual fallback response if Gemini key not set or quota exceeded
      const fallbackAnswers: Record<string, string> = {
        default: `Halo calon wirausahawan & technopreneur muda! 🚀\n\nMenjawab pertanyaan Anda terkait **"${question}"**:\n\n1. **Prinsip Dasar**: Dalam konteks ${courseTitle || 'materi ini'}, pemahaman mendalam mengenai eksekusi praktis jauh lebih berharga daripada sekadar teori. Pastikan Anda menguji hipotesis secara langsung ke target pengguna.\n2. **Langkah Praktis**: Mulai dari langkah terkecil (MVP atau prototipe cepat), kumpulkan umpan balik (*feedback loop*), lalu iterasi secepat mungkin.\n3. **Korelasi Bisnis & Eksekusi**: Di HIPMI, kita menekankan pentingnya *Unit Economics* yang sehat dan legalitas yang rapi sejak awal agar usaha siap di-scale up.\n\nTetap semangat! Jika ada bagian modul yang masih belum jelas, tanyakan kembali bagian spesifiknya ya!`,
      };

      res.json({
        success: true,
        answer: fallbackAnswers.default,
        provider: 'cendekiahub-smart-mentor',
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      console.error('Error in ask-mentor:', err);
      res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Gagal memproses pertanyaan mentor.' });
    }
  });

  // AI Endpoint 2: Otomasi Pembuatan Kuis dari Modul Teks
  app.post('/api/v1/ai/generate-quiz', async (req: Request, res: Response) => {
    try {
      const { materialTitle, materialContent, count = 3 } = req.body as {
        materialTitle?: string;
        materialContent?: string;
        count?: number;
      };

      if (!materialTitle || !materialContent) {
        res.status(400).json({
          error: 'BAD_REQUEST',
          message: 'materialTitle dan materialContent wajib disertakan.',
        });
        return;
      }

      if (genAiClient) {
        try {
          const prompt = `Anda adalah Ahli Evaluasi Pendidikan & Asesmen Kuis Daring.
Tugas Anda: Buat ${count} butir soal pilihan ganda berkualitas tinggi berdasarkan materi berikut:
Judul Modul: "${materialTitle}"
Isi Materi:
"""
${materialContent.slice(0, 4000)}
"""

Syarat Output:
Harus HANYA berupa array JSON murni (valid JSON) tanpa pembungkus markdown atau komentar lain dengan struktur:
[
  {
    "prompt": "Pertanyaan soal...",
    "options": ["Pilihan A", "Pilihan B", "Pilihan C", "Pilihan D"],
    "correctIndex": 0,
    "explanation": "Penjelasan mengapa jawaban ini benar..."
  }
]
Perhatikan: correctIndex adalah indeks 0, 1, 2, atau 3. Pastikan pilihan opsi bervariasi dan pengecoh masuk akal.`;

          const aiResp = await genAiClient.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
          });

          const rawText = aiResp.text || '';
          const cleanedJson = rawText.replace(/```json/gi, '').replace(/```/g, '').trim();
          const parsed = JSON.parse(cleanedJson);
          if (Array.isArray(parsed) && parsed.length > 0) {
            res.json({
              success: true,
              questions: parsed,
              provider: 'gemini-2.5-flash',
            });
            return;
          }
        } catch (e) {
          console.warn('Gemini quiz generation fallback:', e);
        }
      }

      // Smart heuristic fallback generator
      const cleanTitle = materialTitle.replace(/^\d+[\.\-]\s*/, '');
      const sampleQuestions = [
        {
          prompt: `Berdasarkan pembelajaran "${cleanTitle}", apa fokus dan target utama yang ingin dicapai pada tahap awal?`,
          options: [
            `Memahami prinsip fundamental dan validasi kebutuhan praktis sebelum skala besar`,
            `Langsung melakukan ekspansi pasar tanpa melalui validasi awal`,
            `Mengabaikan metriks kepuasan pengguna dan analisis data`,
            `Menghindari dokumentasi proses operasional secara terstruktur`,
          ],
          correctIndex: 0,
          explanation: `Tahap awal selalu menitikberatkan pada pemahaman fondasi yang kokoh serta pengujian hipotesis praktis agar sumber daya efisien.`,
        },
        {
          prompt: `Faktor kunci keberhasilan dalam mengimplementasikan materi "${cleanTitle}" ke dunia profesional adalah...`,
          options: [
            `Keterbukaan terhadap umpan balik serta disiplin iterasi berkelanjutan`,
            `Menutup akses kolaborasi antar divisi atau mentor`,
            `Hanya mengandalkan intuisi tanpa data pendukung`,
            `Menunda evaluasi hasil hingga batas waktu terlewati`,
          ],
          correctIndex: 0,
          explanation: `Kolaborasi aktif, keterbukaan pada feedback, dan disiplin iterasi terbukti menjadi faktor penentu keberhasilan baik di dunia bisnis maupun teknologi.`,
        },
        {
          prompt: `Ketika menghadapi kendala teknis atau risiko operasional dalam "${cleanTitle}", tindakan paling solutif adalah...`,
          options: [
            `Melakukan analisis akar masalah (root cause analysis) dan mitigasi terukur`,
            `Menghentikan proyek secara permanen tanpa evaluasi`,
            `Menyembunyikan temuan kendala dari tim dan pemangku kepentingan`,
            `Menolak penggunaan standar operasional baku`,
          ],
          correctIndex: 0,
          explanation: `Analisis akar masalah yang terukur memungkinkan tim menemukan solusi presisi dan mencegah pengulangan kendala di masa depan.`,
        },
      ];

      res.json({
        success: true,
        questions: sampleQuestions.slice(0, count),
        provider: 'cendekiahub-smart-generator',
      });
    } catch (err) {
      console.error('Error generating quiz:', err);
      res.status(500).json({ error: 'INTERNAL_ERROR', message: 'Gagal membuat soal kuis.' });
    }
  });

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`LIK Academy server running on http://0.0.0.0:${port}`);
  });
}

void startServer();
