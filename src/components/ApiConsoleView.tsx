import React, { useState } from 'react';
import {
  Check,
  Copy,
  Key,
  Play,
  Plus,
  RefreshCw,
  Terminal,
  Trash2,
} from 'lucide-react';
import { ApiKeyRecord, SyncLog } from '../types/lms';

interface ApiConsoleViewProps {
  apiKeys: ApiKeyRecord[];
  syncLogs: SyncLog[];
  userLoggedIn: boolean;
  onRequireAuth: () => void;
  onCreateKey: (label: string, scope: 'read' | 'read_write') => Promise<void>;
  onToggleKey: (key: ApiKeyRecord) => Promise<void>;
  onDeleteKey: (keyId: string) => Promise<void>;
  onRecordSyncLog: (input: {
    endpoint: string;
    direction: 'inbound' | 'outbound';
    targetSystem: string;
    recordsSynced: number;
    status: 'success' | 'failed';
  }) => Promise<void>;
}

const ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/v1/courses',
    title: 'Ambil Katalog Kursus',
    description: 'Mengembalikan daftar kursus aktif beserta jumlah modul unduhan untuk disinkronkan ke LMS eksternal.',
    defaultBody: '',
  },
  {
    method: 'GET',
    path: '/api/v1/progress',
    title: 'Ambil Progres Belajar Siswa',
    description: 'Mengembalikan data pendaftaran siswa, persentase penyelesaian materi, dan skor kuis terbaik.',
    defaultBody: '',
  },
  {
    method: 'GET',
    path: '/api/v1/quiz-results',
    title: 'Ambil Hasil Kuis Daring',
    description: 'Mengembalikan riwayat nilai, status kelulusan, serta durasi pengerjaan kuis siswa.',
    defaultBody: '',
  },
  {
    method: 'GET',
    path: '/api/v1/analytics',
    title: 'Ringkasan Analitik Pengajaran',
    description: 'Mengembalikan metrik agregat tingkat kelulusan, rata-rata progres, dan rasio penyelesaian.',
    defaultBody: '',
  },
  {
    method: 'POST',
    path: '/api/v1/sync/push',
    title: 'Sinkronisasi Data Masuk (Inbound Sync)',
    description: 'Menerima payload nilai atau peserta dari LMS eksternal seperti Moodle, Canvas, atau Siakad.',
    defaultBody: JSON.stringify(
      {
        sourceSystem: 'Moodle Kampus v4',
        syncMode: 'incremental',
        records: [
          { studentEmail: 'siswa1@kampus.ac.id', courseId: 'course-web-modern', externalScore: 88 },
          { studentEmail: 'siswa2@kampus.ac.id', courseId: 'course-uiux-system', externalScore: 92 },
        ],
      },
      null,
      2
    ),
  },
];

export const ApiConsoleView: React.FC<ApiConsoleViewProps> = ({
  apiKeys,
  syncLogs,
  userLoggedIn,
  onRequireAuth,
  onCreateKey,
  onToggleKey,
  onDeleteKey,
  onRecordSyncLog,
}) => {
  const [label, setLabel] = useState('');
  const [scope, setScope] = useState<'read' | 'read_write'>('read_write');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [selectedEndpointIdx, setSelectedEndpointIdx] = useState(0);
  const [activeTestKey, setActiveTestKey] = useState('ck_live_demo_cendekiahub_2026');
  const [requestBody, setRequestBody] = useState('');
  const [responseStatus, setResponseStatus] = useState<number | null>(null);
  const [responseLatency, setResponseLatency] = useState<number | null>(null);
  const [responseBody, setResponseBody] = useState<string>('');
  const [running, setRunning] = useState(false);

  const activeEndpoint = ENDPOINTS[selectedEndpointIdx];

  const handleCopy = async (id: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!label.trim()) return;
    await onCreateKey(label, scope);
    setLabel('');
  };

  const handleSelectEndpoint = (idx: number) => {
    setSelectedEndpointIdx(idx);
    setRequestBody(ENDPOINTS[idx].defaultBody);
    setResponseStatus(null);
    setResponseBody('');
  };

  const runPlaygroundRequest = async () => {
    setRunning(true);
    const start = performance.now();
    try {
      const options: RequestInit = {
        method: activeEndpoint.method,
        headers: {
          'Content-Type': 'application/json',
          'X-API-Key': activeTestKey.trim(),
        },
      };
      if (activeEndpoint.method === 'POST') {
        options.body = requestBody || '{}';
      }

      const res = await fetch(activeEndpoint.path, options);
      const elapsed = Math.round(performance.now() - start);
      const data = await res.json();

      setResponseStatus(res.status);
      setResponseLatency(elapsed);
      setResponseBody(JSON.stringify(data, null, 2));

      if (userLoggedIn) {
        const count = Array.isArray(data?.data)
          ? data.data.length
          : data?.receipt?.recordsProcessed || 1;
        await onRecordSyncLog({
          endpoint: `${activeEndpoint.method} ${activeEndpoint.path}`,
          direction: activeEndpoint.method === 'POST' ? 'inbound' : 'outbound',
          targetSystem: 'API Playground / Eksternal',
          recordsSynced: count,
          status: res.ok ? 'success' : 'failed',
        });
      }
    } catch (err) {
      setResponseStatus(500);
      setResponseBody(
        JSON.stringify({ error: err instanceof Error ? err.message : 'Request failed' }, null, 2)
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Integrasi REST API & Dokumentasi Interaktif
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Hubungkan LIK Academy (By HIPMI PT ITG) dengan sistem LMS eksternal (Moodle, Canvas, Siakad) melalui REST API berstandar OpenAPI 3.0 dan autentikasi X-API-Key.
        </p>
      </div>

      {/* API Key Management */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <Key className="w-5 h-5 text-blue-600" />
            <div>
              <h2 className="text-base font-semibold text-slate-900">Manajemen API Key</h2>
              <p className="text-xs text-slate-500">
                Gunakan kunci API Anda atau kunci demo bawaan untuk menguji endpoint secara langsung.
              </p>
            </div>
          </div>
          <a
            href="/api/v1/openapi.json"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-mono text-blue-600 hover:underline"
          >
            Unduh Spesifikasi OpenAPI JSON →
          </a>
        </div>

        <form onSubmit={(e) => void handleCreateKey(e)} className="flex flex-wrap gap-3">
          <input
            type="text"
            required
            maxLength={80}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Label kunci (mis. Sinkronisasi Moodle Fakultas)"
            className="flex-1 min-w-[220px] rounded-lg border border-slate-200 px-3 py-2 text-sm"
          />
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as 'read' | 'read_write')}
            className="rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
          >
            <option value="read">Izin Baca (read)</option>
            <option value="read_write">Baca & Sinkronisasi (read_write)</option>
          </select>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Buat API Key
          </button>
        </form>

        <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
          <div className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Kunci Demo Bawaan (Siap Uji)
              </p>
              <p className="text-xs font-mono text-slate-600 mt-0.5">
                ck_live_demo_cendekiahub_2026 · read_write
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTestKey('ck_live_demo_cendekiahub_2026')}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Gunakan di Playground
              </button>
              <button
                onClick={() => void handleCopy('demo', 'ck_live_demo_cendekiahub_2026')}
                className="p-1.5 text-slate-500 hover:text-slate-900"
                title="Salin kunci"
              >
                {copiedId === 'demo' ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {apiKeys.map((k) => (
            <div key={k.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">{k.label}</p>
                <p className="text-xs font-mono text-slate-500 mt-0.5">
                  {k.keyPrefix}•••••••• · {k.scope} · {k.active ? 'Aktif' : 'Nonaktif'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTestKey(k.keyToken)}
                  className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Pakai
                </button>
                <button
                  onClick={() => void handleCopy(k.id, k.keyToken)}
                  className="p-1.5 text-slate-500 hover:text-slate-900"
                  title="Salin token"
                >
                  {copiedId === k.id ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
                <button
                  onClick={() => void onToggleKey(k)}
                  className="text-xs text-slate-600 hover:text-slate-900 px-2 py-1"
                >
                  {k.active ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
                <button
                  onClick={() => void onDeleteKey(k.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600"
                  title="Hapus kunci"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive API Playground */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-200 p-4 space-y-1.5">
          <div className="flex items-center gap-2 px-2 py-1 mb-2">
            <Terminal className="w-4 h-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Daftar Endpoint</h2>
          </div>
          {ENDPOINTS.map((ep, idx) => (
            <button
              key={ep.path}
              onClick={() => handleSelectEndpoint(idx)}
              className={`w-full text-left rounded-lg p-3 transition-colors ${
                selectedEndpointIdx === idx
                  ? 'bg-blue-50 border border-blue-200'
                  : 'hover:bg-slate-50 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`font-mono text-[11px] font-bold ${
                    ep.method === 'POST' ? 'text-amber-700' : 'text-blue-700'
                  }`}
                >
                  {ep.method}
                </span>
                <span className="font-mono text-xs text-slate-900 truncate">{ep.path}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{ep.title}</p>
            </button>
          ))}
        </div>

        <div className="lg:col-span-8 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 font-mono text-sm">
                <span className="font-bold text-blue-700">{activeEndpoint.method}</span>
                <span className="text-slate-900">{activeEndpoint.path}</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{activeEndpoint.description}</p>
            </div>
            <button
              onClick={() => void runPlaygroundRequest()}
              disabled={running}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5" />
              {running ? 'Mengirim...' : 'Kirim Permintaan'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Header X-API-Key
            </label>
            <input
              type="text"
              value={activeTestKey}
              onChange={(e) => setActiveTestKey(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900"
            />
          </div>

          {activeEndpoint.method === 'POST' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Request Body (JSON)
              </label>
              <textarea
                rows={6}
                value={requestBody}
                onChange={(e) => setRequestBody(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-3 font-mono text-xs text-slate-900 bg-slate-50"
              />
            </div>
          )}

          <div className="rounded-lg border border-slate-200 bg-slate-900 text-slate-100 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs font-mono border-b border-slate-800 pb-2">
              <span className="text-slate-400">Respons Server</span>
              {responseStatus !== null && (
                <span
                  className={
                    responseStatus >= 200 && responseStatus < 300
                      ? 'text-emerald-400 tabular-nums'
                      : 'text-amber-400 tabular-nums'
                  }
                >
                  HTTP {responseStatus} · {responseLatency} ms
                </span>
              )}
            </div>
            <pre className="text-xs font-mono overflow-x-auto max-h-72 leading-relaxed">
              {responseBody ||
                `// Klik "Kirim Permintaan" untuk melihat respons JSON langsung dari Express REST API.\n// Contoh cURL:\ncurl -H "X-API-Key: ${activeTestKey}" ${window.location.origin}${activeEndpoint.path}`}
            </pre>
          </div>
        </div>
      </section>

      {/* Sync Logs */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <RefreshCw className="w-4 h-4 text-slate-500" />
          <h2 className="text-base font-semibold text-slate-900">Riwayat Sinkronisasi API</h2>
        </div>

        {syncLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">
            Belum ada riwayat panggilan API. Uji salah satu endpoint di API Playground di atas untuk mencatat log sinkronisasi.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Endpoint</th>
                  <th className="py-2 pr-4 font-medium">Arah</th>
                  <th className="py-2 pr-4 font-medium">Sistem</th>
                  <th className="py-2 pr-4 font-medium text-right">Entri</th>
                  <th className="py-2 pr-4 font-medium">Waktu</th>
                  <th className="py-2 font-medium text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {syncLogs.slice(0, 10).map((log) => (
                  <tr key={log.id}>
                    <td className="py-2.5 pr-4 font-mono text-slate-900">{log.endpoint}</td>
                    <td className="py-2.5 pr-4 text-slate-600">
                      {log.direction === 'inbound' ? 'Masuk' : 'Keluar'}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-700">{log.targetSystem}</td>
                    <td className="py-2.5 pr-4 font-mono text-right tabular-nums">
                      {log.recordsSynced}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-500 tabular-nums">
                      {new Date(log.createdAtIso).toLocaleTimeString('id-ID')}
                    </td>
                    <td
                      className={`py-2.5 text-right font-medium ${
                        log.status === 'success' ? 'text-emerald-700' : 'text-red-600'
                      }`}
                    >
                      {log.status === 'success' ? 'Berhasil' : 'Gagal'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
