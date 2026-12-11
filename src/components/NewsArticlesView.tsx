import React, { useMemo, useState } from 'react';
import {
  Award,
  Calendar,
  Edit3,
  ImagePlus,
  Megaphone,
  Newspaper,
  Pin,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  UserCheck,
  X,
} from 'lucide-react';
import { NewsArticle, NewsCategory } from '../types/lms';
import { formatShortIdDateTime } from '../utils/dateDeadlines';
import { MarkdownContent } from './MarkdownContent';
import { RichWordEditor, ensureHtmlContent } from './RichWordEditor';

interface NewsArticlesViewProps {
  articles: NewsArticle[];
  canManage?: boolean;
  compactPublic?: boolean;
  onCreateArticle?: (input: {
    title: string;
    category: NewsCategory;
    summary: string;
    contentHtml: string;
    imageUrl?: string;
    imageName?: string;
    winnerNames?: string;
    achievementLabel?: string;
    pinned?: boolean;
  }) => Promise<boolean>;
  onUpdateArticle?: (
    articleId: string,
    updates: {
      title: string;
      category: NewsCategory;
      summary: string;
      contentHtml: string;
      imageUrl?: string;
      imageName?: string;
      winnerNames?: string;
      achievementLabel?: string;
      pinned?: boolean;
    }
  ) => Promise<boolean>;
  onTogglePin?: (articleId: string) => Promise<void>;
  onDeleteArticle?: (articleId: string) => Promise<boolean>;
}

const CATEGORY_META: Record<
  NewsCategory,
  { label: string; badgeClass: string; headerGradient: string }
> = {
  'Prestasi & Juara': {
    label: 'Prestasi & Juara',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    headerGradient: 'from-amber-500 via-orange-500 to-rose-500',
  },
  'Info & Pengumuman': {
    label: 'Info & Pengumuman',
    badgeClass: 'bg-cyan-100 text-[#084C61] border-cyan-200',
    headerGradient: 'from-[#084C61] via-[#0B7285] to-[#0FA3B1]',
  },
  'Liputan Kegiatan': {
    label: 'Liputan Kegiatan',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-200',
    headerGradient: 'from-emerald-600 via-teal-600 to-cyan-600',
  },
};

function CategoryIcon({ category, className = 'w-4 h-4' }: { category: NewsCategory; className?: string }) {
  if (category === 'Prestasi & Juara') return <Trophy className={className} />;
  if (category === 'Info & Pengumuman') return <Megaphone className={className} />;
  return <Sparkles className={className} />;
}

export const NewsArticlesView: React.FC<NewsArticlesViewProps> = ({
  articles,
  canManage = false,
  compactPublic = false,
  onCreateArticle,
  onUpdateArticle,
  onTogglePin,
  onDeleteArticle,
}) => {
  const [filterCategory, setFilterCategory] = useState<'all' | NewsCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingArticle, setReadingArticle] = useState<NewsArticle | null>(null);

  // Composer / Edit modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingArticle, setEditingArticle] = useState<NewsArticle | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<NewsCategory>('Prestasi & Juara');
  const [achievementLabel, setAchievementLabel] = useState('');
  const [winnerNames, setWinnerNames] = useState('');
  const [summary, setSummary] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [imageName, setImageName] = useState('');
  const [pinned, setPinned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return articles.filter((item) => {
      if (filterCategory !== 'all' && item.category !== filterCategory) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        (item.winnerNames || '').toLowerCase().includes(q) ||
        (item.achievementLabel || '').toLowerCase().includes(q)
      );
    });
  }, [articles, filterCategory, searchQuery]);

  const counts = useMemo(
    () => ({
      all: articles.length,
      juara: articles.filter((a) => a.category === 'Prestasi & Juara').length,
      info: articles.filter((a) => a.category === 'Info & Pengumuman').length,
      kegiatan: articles.filter((a) => a.category === 'Liputan Kegiatan').length,
    }),
    [articles]
  );

  const openCreateModal = () => {
    setEditingArticle(null);
    setTitle('');
    setCategory('Prestasi & Juara');
    setAchievementLabel('');
    setWinnerNames('');
    setSummary('');
    setContentHtml('<p></p>');
    setImageUrl('');
    setImageName('');
    setPinned(false);
    setEditorOpen(true);
  };

  const openEditModal = (article: NewsArticle) => {
    setEditingArticle(article);
    setTitle(article.title);
    setCategory(article.category);
    setAchievementLabel(article.achievementLabel || '');
    setWinnerNames(article.winnerNames || '');
    setSummary(article.summary);
    setContentHtml(ensureHtmlContent(article.contentHtml));
    setImageUrl(article.imageUrl || '');
    setImageName('');
    setPinned(Boolean(article.pinned));
    setEditorOpen(true);
  };

  const handleImageFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Ukuran gambar maksimal 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setImageName(file.name);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveArticle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || saving) return;
    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        category,
        summary: summary.trim(),
        contentHtml: ensureHtmlContent(contentHtml),
        imageUrl: imageUrl.trim() || undefined,
        imageName: imageName.trim() || undefined,
        winnerNames: winnerNames.trim() || undefined,
        achievementLabel: achievementLabel.trim() || undefined,
        pinned,
      };
      const ok = editingArticle
        ? await onUpdateArticle?.(editingArticle.id, payload)
        : await onCreateArticle?.(payload);
      if (ok !== false) {
        setEditorOpen(false);
        setEditingArticle(null);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className={compactPublic ? 'space-y-6' : 'space-y-6'}>
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#084C61] to-[#0FA3B1] text-white shadow-sm">
            <Newspaper className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Berita &amp; Prestasi
            </h2>
          </div>
        </div>

        {canManage && !compactPublic && onCreateArticle && (
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#FF9F1C] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:brightness-105 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Posting Berita</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `Semua (${counts.all})` },
              { id: 'Prestasi & Juara', label: `Prestasi & Juara (${counts.juara})` },
              { id: 'Info & Pengumuman', label: `Info & Pengumuman (${counts.info})` },
              { id: 'Liputan Kegiatan', label: `Liputan Kegiatan (${counts.kegiatan})` },
            ] as const
          ).map((tab) => {
            const active = filterCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterCategory(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  active
                    ? 'bg-[#084C61] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari judul, info, atau pemenang..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs font-medium text-slate-800 focus:border-[#0FA3B1] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Articles Grid */}
      {filteredArticles.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Newspaper className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-bold text-slate-700">Belum ada berita di kategori ini</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredArticles.map((article) => {
            const meta = CATEGORY_META[article.category];
            return (
              <article
                key={article.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-teal-200 transition-all"
              >
                {/* Cover Banner / Thumbnail */}
                <button
                  type="button"
                  onClick={() => setReadingArticle(article)}
                  className="relative h-44 w-full text-left overflow-hidden focus:outline-none"
                >
                  {article.imageUrl ? (
                    <img
                      src={article.imageUrl}
                      alt={article.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div
                      className={`h-full w-full bg-gradient-to-br ${meta.headerGradient} relative flex items-center justify-center text-white`}
                    >
                      <div className="pointer-events-none select-none flex items-center justify-center rounded-full bg-white/10 p-5">
                        <CategoryIcon category={article.category} className="w-12 h-12 text-white/40" />
                      </div>
                    </div>
                  )}

                  {/* Top overlays */}
                  <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-xs ${meta.badgeClass}`}
                    >
                      <CategoryIcon category={article.category} className="w-3 h-3" />
                      {meta.label}
                    </span>
                    {article.pinned && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-900/80 text-amber-300 px-2.5 py-0.5 text-[11px] font-bold">
                        <Pin className="w-3 h-3" />
                        Disematkan
                      </span>
                    )}
                  </div>

                  {article.achievementLabel && (
                    <div className="absolute bottom-2.5 left-3">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-400 text-slate-950 px-2.5 py-1 text-[11px] font-extrabold shadow">
                        <Award className="w-3.5 h-3.5" />
                        {article.achievementLabel}
                      </span>
                    </div>
                  )}
                </button>

                {/* Body */}
                <div className="flex-1 p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setReadingArticle(article)}
                      className="text-left focus:outline-none"
                    >
                      <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#084C61] transition-colors line-clamp-2 leading-snug">
                        {article.title}
                      </h3>
                    </button>

                    {article.winnerNames && (
                      <div className="flex items-start gap-1.5 rounded-xl bg-amber-50 border border-amber-100 px-2.5 py-1.5 text-xs text-amber-900">
                        <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <span className="font-semibold line-clamp-2">{article.winnerNames}</span>
                      </div>
                    )}

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {article.summary}
                    </p>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1 font-medium truncate max-w-[55%]">
                        <UserCheck className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span className="truncate">{article.authorName}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Calendar className="w-3 h-3" />
                        {formatShortIdDateTime(article.publishedAtIso).split(',')[0]}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setReadingArticle(article)}
                        className="flex-1 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-[#084C61] px-3 py-1.5 text-xs font-bold transition-colors text-center"
                      >
                        Baca Selengkapnya
                      </button>

                      {canManage && !compactPublic && (
                        <div className="flex items-center gap-1">
                          {onTogglePin && (
                            <button
                              type="button"
                              onClick={() => onTogglePin(article.id)}
                              title={article.pinned ? 'Lepas Sematan' : 'Sematkan'}
                              className={`p-1.5 rounded-lg border text-xs transition-colors ${
                                article.pinned
                                  ? 'bg-amber-100 border-amber-300 text-amber-800'
                                  : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              <Pin className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onUpdateArticle && (
                            <button
                              type="button"
                              onClick={() => openEditModal(article)}
                              title="Edit Artikel"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 transition-colors"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {onDeleteArticle && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(article.id)}
                              title="Hapus Artikel"
                              className="p-1.5 rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Full Article Reader Modal */}
      {readingArticle && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur border-b border-slate-100 px-5 py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    CATEGORY_META[readingArticle.category].badgeClass
                  }`}
                >
                  <CategoryIcon category={readingArticle.category} className="w-3.5 h-3.5" />
                  {CATEGORY_META[readingArticle.category].label}
                </span>
                {readingArticle.achievementLabel && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 text-slate-950 px-2.5 py-0.5 text-xs font-extrabold">
                    <Award className="w-3.5 h-3.5" />
                    {readingArticle.achievementLabel}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setReadingArticle(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-7 space-y-5">
              {readingArticle.imageUrl && (
                <div className="rounded-2xl overflow-hidden border border-slate-200 max-h-80">
                  <img
                    src={readingArticle.imageUrl}
                    alt={readingArticle.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-2">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                  {readingArticle.title}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                    <UserCheck className="w-3.5 h-3.5 text-teal-600" />
                    {readingArticle.authorName}
                  </span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formatShortIdDateTime(readingArticle.publishedAtIso)}
                  </span>
                </div>
              </div>

              {readingArticle.winnerNames && (
                <div className="rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-3.5 flex items-start gap-2.5">
                  <Trophy className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800">
                      Pemenang / Peraih Prestasi
                    </p>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                      {readingArticle.winnerNames}
                    </p>
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <MarkdownContent content={readingArticle.contentHtml} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Article Modal */}
      {editorOpen && canManage && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white border-b border-slate-100 px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {editingArticle ? 'Edit Berita & Prestasi' : 'Posting Berita Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveArticle} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Judul Berita / Prestasi *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Contoh: Tim Mahasiswa ITG Raih Juara 1 Nasional P2MW"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0FA3B1] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Kategori *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as NewsCategory)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-[#0FA3B1] focus:outline-none"
                  >
                    <option value="Prestasi & Juara">Prestasi &amp; Juara</option>
                    <option value="Info & Pengumuman">Info &amp; Pengumuman</option>
                    <option value="Liputan Kegiatan">Liputan Kegiatan</option>
                  </select>
                </div>
              </div>

              {/* Achievement / Winner fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl bg-amber-50/60 border border-amber-100 p-3">
                <div>
                  <label className="block text-xs font-bold text-amber-900 mb-1">
                    Label Penghargaan (Opsional)
                  </label>
                  <input
                    type="text"
                    value={achievementLabel}
                    onChange={(e) => setAchievementLabel(e.target.value)}
                    placeholder="Contoh: Juara 1 Nasional"
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-amber-900 mb-1">
                    Nama Pemenang / Tim (Opsional)
                  </label>
                  <input
                    type="text"
                    value={winnerNames}
                    onChange={(e) => setWinnerNames(e.target.value)}
                    placeholder="Contoh: Tim AgroTech ITG (Fauzan dkk)"
                    className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-amber-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Ringkasan Kartu
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Ringkasan 1-2 kalimat untuk tampilan kartu berita"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-900 focus:border-[#0FA3B1] focus:outline-none"
                />
              </div>

              {/* Cover Image Upload or URL */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700">
                    Foto / Poster Berita (Opsional)
                  </label>
                  <label className="inline-flex items-center gap-1.5 rounded-lg bg-white border border-slate-300 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer">
                    <ImagePlus className="w-3.5 h-3.5 text-[#084C61]" />
                    <span>Unggah Gambar</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <input
                  type="url"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImageName('');
                  }}
                  placeholder="Atau tempel tautan gambar https://..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-[#0FA3B1] focus:outline-none"
                />

                {imageUrl && (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-white max-h-40 flex items-center justify-between p-2 gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={imageUrl}
                        alt="Preview"
                        className="h-16 w-24 object-cover rounded-lg border border-slate-200 shrink-0"
                      />
                      <span className="text-xs font-medium text-slate-600 truncate">
                        {imageName || 'Gambar siap diterbitkan'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl('');
                        setImageName('');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 text-xs font-bold hover:bg-rose-100 shrink-0"
                    >
                      Hapus Foto
                    </button>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Isi Artikel *
                </label>
                <RichWordEditor
                  value={contentHtml}
                  onChange={setContentHtml}
                  placeholder="Tulis pengumuman lengkap, daftar pemenang, atau liputan acara di sini..."
                  minHeight={220}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pinned}
                    onChange={(e) => setPinned(e.target.checked)}
                    className="rounded border-slate-300 text-[#084C61] focus:ring-[#0FA3B1]"
                  />
                  <span>Sematkan di bagian teratas</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#084C61] to-[#0FA3B1] text-xs font-bold text-white hover:brightness-105 disabled:opacity-60"
                  >
                    {saving ? 'Menyimpan...' : editingArticle ? 'Simpan Perubahan' : 'Terbitkan Artikel'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && onDeleteArticle && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-sm w-full p-5 space-y-4 shadow-xl">
            <h3 className="text-base font-extrabold text-slate-900">Hapus Artikel?</h3>
            <p className="text-xs text-slate-600">
              Artikel ini akan dihapus permanen dari daftar berita dan halaman depan.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={async () => {
                  await onDeleteArticle(confirmDeleteId);
                  setConfirmDeleteId(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-700"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
