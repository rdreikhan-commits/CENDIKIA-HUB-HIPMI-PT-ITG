import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  MessageSquare,
  Plus,
  Search,
  Send,
  ThumbsUp,
} from 'lucide-react';
import { Course, ForumReply, ForumThread, ROLE_LABELS, normalizeRole } from '../types/lms';

interface ForumViewProps {
  threads: ForumThread[];
  repliesByThread: Record<string, ForumReply[]>;
  courses: Course[];
  currentUserId?: string;
  userLoggedIn: boolean;
  onRequireAuth: () => void;
  onLoadReplies: (threadId: string) => () => void;
  onCreateThread: (input: {
    courseId: string;
    courseTitle: string;
    title: string;
    body: string;
  }) => Promise<void>;
  onToggleUpvote: (thread: ForumThread) => Promise<void>;
  onAddReply: (thread: ForumThread, body: string) => Promise<void>;
  onMarkBestReply: (thread: ForumThread, replyId: string) => Promise<void>;
}

export const ForumView: React.FC<ForumViewProps> = ({
  threads,
  repliesByThread,
  courses,
  currentUserId,
  userLoggedIn,
  onRequireAuth,
  onLoadReplies,
  onCreateThread,
  onToggleUpvote,
  onAddReply,
  onMarkBestReply,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);

  const [showNewForm, setShowNewForm] = useState(false);
  const [newCourseId, setNewCourseId] = useState<string>('general');
  const [newTitle, setNewTitle] = useState('');
  const [newBody, setNewBody] = useState('');
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    if (!selectedThreadId || !userLoggedIn) return;
    return onLoadReplies(selectedThreadId);
  }, [selectedThreadId, userLoggedIn, onLoadReplies]);

  const filteredThreads = useMemo(() => {
    return threads.filter((t) => {
      const okStatus = statusFilter === 'all' || t.status === statusFilter;
      const okCourse = courseFilter === 'all' || t.courseId === courseFilter;
      const q = searchQuery.trim().toLowerCase();
      const okQuery =
        !q || t.title.toLowerCase().includes(q) || t.body.toLowerCase().includes(q);
      return okStatus && okCourse && okQuery;
    });
  }, [threads, statusFilter, courseFilter, searchQuery]);

  const selectedThread = threads.find((t) => t.id === selectedThreadId) || filteredThreads[0] || null;
  const activeReplies = selectedThread ? repliesByThread[selectedThread.id] || [] : [];

  useEffect(() => {
    if (selectedThread && userLoggedIn) {
      return onLoadReplies(selectedThread.id);
    }
  }, [selectedThread?.id, userLoggedIn, onLoadReplies]);

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    const course = courses.find((c) => c.id === newCourseId);
    await onCreateThread({
      courseId: course ? course.id : 'general',
      courseTitle: course ? course.title : 'Diskusi Umum',
      title: newTitle,
      body: newBody,
    });
    setNewTitle('');
    setNewBody('');
    setShowNewForm(false);
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userLoggedIn) {
      onRequireAuth();
      return;
    }
    if (!selectedThread || !replyText.trim()) return;
    await onAddReply(selectedThread, replyText);
    setReplyText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Forum Diskusi Pengguna</h1>
          <p className="text-sm text-slate-600 mt-1">
            Ajukan pertanyaan, berbagi solusi, dan diskusikan materi bersama instruktur serta sesama siswa.
          </p>
        </div>

        <button
          onClick={() => {
            if (!userLoggedIn) {
              onRequireAuth();
            } else {
              setShowNewForm((v) => !v);
            }
          }}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Buat Pertanyaan Baru
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={(e) => void handleCreateSubmit(e)}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-slate-900">Mulai Utas Diskusi Baru</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Terkait Kursus
              </label>
              <select
                value={newCourseId}
                onChange={(e) => setNewCourseId(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="general">Diskusi Umum</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Judul Pertanyaan
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={180}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Bagaimana cara menerapkan Cache-Aside pada API?"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Detail Pertanyaan / Konteks
            </label>
            <textarea
              required
              minLength={6}
              maxLength={3000}
              rows={3}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder="Jelaskan kendala atau topik yang ingin Anda diskusikan..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
            >
              Terbitkan Diskusi
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          {[
            { id: 'all', label: 'Semua' },
            { id: 'open', label: 'Belum Terjawab' },
            { id: 'resolved', label: 'Selesai' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id as 'all' | 'open' | 'resolved')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={courseFilter}
            onChange={(e) => setCourseFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          >
            <option value="all">Semua Kursus</option>
            <option value="general">Diskusi Umum</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari diskusi..."
              className="rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900"
            />
          </div>
        </div>
      </div>

      {!userLoggedIn ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">
            Masuk untuk Melihat & Berpartisipasi di Forum
          </h3>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Forum diskusi real-time menghubungkan siswa dan instruktur secara aman.
          </p>
          <button
            onClick={onRequireAuth}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Masuk ke Akun
          </button>
        </div>
      ) : filteredThreads.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-slate-900">Belum ada diskusi</h3>
          <p className="text-sm text-slate-500 mt-1 mb-4">
            Jadilah yang pertama membuka utas diskusi pada topik ini.
          </p>
          <button
            onClick={() => setShowNewForm(true)}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
          >
            Buat Pertanyaan Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Thread List */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl divide-y divide-slate-100 overflow-hidden">
            {filteredThreads.map((thread) => {
              const isSelected = selectedThread?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  onClick={() => setSelectedThreadId(thread.id)}
                  className={`w-full text-left p-4 transition-colors ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-1">
                    <span className="truncate">{thread.courseTitle}</span>
                    {thread.status === 'resolved' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-medium shrink-0">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Selesai
                      </span>
                    ) : (
                      <span className="text-slate-500 shrink-0">Terbuka</span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {thread.title}
                  </h3>
                  <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 tabular-nums">
                    <span>{thread.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{thread.upvotes} dukungan</span>
                    <span aria-hidden="true">·</span>
                    <span>{thread.replyCount} balasan</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Thread Detail */}
          {selectedThread && (
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              <div className="pb-5 border-b border-slate-200">
                <div className="flex items-center justify-between gap-4 mb-2">
                  <span className="text-xs text-slate-500">
                    {selectedThread.courseTitle} · oleh {selectedThread.authorName} (
                    {ROLE_LABELS[normalizeRole(selectedThread.authorRole)]})
                  </span>
                  <button
                    onClick={() => void onToggleUpvote(selectedThread)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors tabular-nums ${
                      currentUserId && selectedThread.upvoterIds.includes(currentUserId)
                        ? 'border-blue-600 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {selectedThread.upvotes}
                  </button>
                </div>
                <h2 className="text-xl font-bold text-slate-900">{selectedThread.title}</h2>
                <p className="text-sm text-slate-700 mt-3 leading-relaxed whitespace-pre-line">
                  {selectedThread.body}
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 tabular-nums">
                  Balasan ({activeReplies.length})
                </h3>
                {activeReplies.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4">
                    Belum ada balasan. Bantu jawab pertanyaan ini di bawah.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {activeReplies.map((reply) => (
                      <div
                        key={reply.id}
                        className={`rounded-lg border p-4 ${
                          reply.isBestAnswer
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="text-xs text-slate-600">
                            <strong className="text-slate-900">{reply.authorName}</strong>{' '}
                            <span aria-hidden="true">·</span>{' '}
                            <span>
                              {ROLE_LABELS[normalizeRole(reply.authorRole)]}
                            </span>
                            {reply.isBestAnswer && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Jawaban Terbaik
                                </span>
                              </>
                            )}
                          </div>
                          {currentUserId === selectedThread.authorId &&
                            !reply.isBestAnswer &&
                            selectedThread.status !== 'resolved' && (
                              <button
                                onClick={() => void onMarkBestReply(selectedThread, reply.id)}
                                className="text-xs font-medium text-blue-600 hover:underline whitespace-nowrap"
                              >
                                Tandai Jawaban Terbaik
                              </button>
                            )}
                        </div>
                        <p className="text-sm text-slate-800 whitespace-pre-line">{reply.body}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={(e) => void handleReplySubmit(e)} className="space-y-3 pt-4 border-t border-slate-200">
                <textarea
                  required
                  minLength={2}
                  maxLength={2500}
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Tulis tanggapan atau solusi Anda..."
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Kirim Balasan
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
