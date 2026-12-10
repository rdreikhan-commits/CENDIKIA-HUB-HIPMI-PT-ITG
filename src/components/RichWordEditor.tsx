import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Eye,
  Heading1,
  Heading2,
  Highlighter,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Table2,
  Underline,
  Undo2,
} from 'lucide-react';

interface RichWordEditorProps {
  value: string;
  onChange: (htmlValue: string) => void;
  placeholder?: string;
  minHeight?: number;
}

/**
 * Mengonversi teks/markdown sederhana ke HTML apabila isi awal belum berformat HTML.
 */
export function ensureHtmlContent(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  if (/<(p|h1|h2|h3|ul|ol|blockquote|table|div|strong|em|u|br)\b/i.test(trimmed)) {
    return trimmed;
  }
  return trimmed
    .split(/\n{2,}/)
    .map((block) => {
      const b = block.trim();
      if (b.startsWith('### ')) return `<h3>${b.slice(4)}</h3>`;
      if (b.startsWith('## ')) return `<h2>${b.slice(3)}</h2>`;
      if (b.startsWith('# ')) return `<h1>${b.slice(2)}</h1>`;
      return `<p>${b.replace(/\n/g, '<br/>')}</p>`;
    })
    .join('');
}

const WORD_TEMPLATES = [
  {
    label: 'Template Ringkas Modul',
    html: `<h2>Tujuan Pembelajaran</h2><p>Setelah mempelajari modul ini, peserta mampu memahami konsep utama dan menerapkannya secara praktis.</p><h2>Poin Inti Materi</h2><ul><li><strong>Konsep Dasar:</strong> Jelaskan definisi dan latar belakang topik.</li><li><strong>Langkah Implementasi:</strong> Uraikan tahapan eksekusi di lapangan.</li></ul><blockquote>Catatan Penting: Soroti kesalahan umum yang perlu dihindari peserta.</blockquote>`,
  },
  {
    label: 'Template Studi Kasus',
    html: `<h2>Studi Kasus Nyata</h2><p><strong>Konteks Usaha:</strong> Deskripsikan profil kasus atau tantangan yang dihadapi.</p><h3>Pertanyaan Pemantik</h3><ol><li>Apa akar masalah utama pada kasus di atas?</li><li>Strategi apa yang paling efektif untuk menyelesaikannya?</li></ol>`,
  },
];

export const RichWordEditor: React.FC<RichWordEditorProps> = ({
  value,
  onChange,
  placeholder = 'Ketik materi lengkap di sini seperti di Microsoft Word (bisa Bold, Italic, Warna, Daftar, Tabel, dll)...',
  minHeight = 260,
}) => {
  const editorRef = useRef<HTMLDivElement | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [activeFontColor, setActiveFontColor] = useState('#0f172a');
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('https://');
  const savedRangeRef = useRef<Range | null>(null);

  useEffect(() => {
    const el = editorRef.current;
    if (!el) return;
    const normalized = ensureHtmlContent(value);
    if (el.innerHTML !== normalized && document.activeElement !== el) {
      el.innerHTML = normalized;
    }
  }, [value]);

  const emitChange = () => {
    if (!editorRef.current) return;
    onChange(editorRef.current.innerHTML);
  };

  const exec = (command: string, commandValue?: string) => {
    if (previewMode) setPreviewMode(false);
    editorRef.current?.focus();
    try {
      document.execCommand(command, false, commandValue);
    } catch {
      // Fallback gracefully in restricted environments
    }
    emitChange();
  };

  const insertTable = () => {
    const tableHtml = `<table style="width:100%;border-collapse:collapse;margin:12px 0;"><thead><tr><th style="border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;text-align:left;">Aspek</th><th style="border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;text-align:left;">Penjelasan</th><th style="border:1px solid #cbd5e1;padding:8px;background:#f1f5f9;text-align:left;">Contoh</th></tr></thead><tbody><tr><td style="border:1px solid #cbd5e1;padding:8px;">Poin 1</td><td style="border:1px solid #cbd5e1;padding:8px;">Isi uraian...</td><td style="border:1px solid #cbd5e1;padding:8px;">Contoh nyata...</td></tr></tbody></table><p><br/></p>`;
    exec('insertHTML', tableHtml);
  };

  const handleOpenLinkBox = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      savedRangeRef.current = sel.getRangeAt(0).cloneRange();
    }
    setShowLinkInput((v) => !v);
  };

  const handleInsertLink = () => {
    const clean = linkUrl.trim();
    if (!clean) return;
    editorRef.current?.focus();
    if (savedRangeRef.current) {
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(savedRangeRef.current);
    }
    exec('createLink', clean);
    setShowLinkInput(false);
    setLinkUrl('https://');
  };

  const applyTemplate = (html: string) => {
    if (!editorRef.current) return;
    const current = editorRef.current.innerHTML.trim();
    const next = current && current !== '<br>' ? `${current}<hr/>${html}` : html;
    editorRef.current.innerHTML = next;
    onChange(next);
  };

  return (
    <div className="rounded-2xl border border-teal-200 bg-white overflow-hidden shadow-2xs">
      {/* Ribbon Toolbar bergaya Microsoft Word */}
      <div className="border-b border-slate-200 bg-slate-50/90 px-3 py-2 space-y-2">
        <div className="flex flex-wrap items-center gap-1">
          {/* Undo / Redo */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('undo');
            }}
            title="Urungkan (Ctrl+Z)"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-[#084C61] hover:shadow-2xs transition-colors"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('redo');
            }}
            title="Ulangi (Ctrl+Y)"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-[#084C61] hover:shadow-2xs transition-colors"
          >
            <Redo2 className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-slate-200 mx-1" />

          {/* Format Block / Heading */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('formatBlock', 'P');
            }}
            title="Teks Paragraf Biasa"
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            Normal
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('formatBlock', 'H1');
            }}
            title="Judul Besar (Heading 1)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Heading1 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('formatBlock', 'H2');
            }}
            title="Subjudul (Heading 2)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Heading2 className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-slate-200 mx-1" />

          {/* Basic Formatting: Bold, Italic, Underline, Strike, Highlight, Color */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('bold');
            }}
            title="Tebal / Bold (Ctrl+B)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61] font-bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('italic');
            }}
            title="Miring / Italic (Ctrl+I)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Italic className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('underline');
            }}
            title="Garis Bawah / Underline (Ctrl+U)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Underline className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('strikeThrough');
            }}
            title="Coret / Strikethrough"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Strikethrough className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('hiliteColor', '#FEF08A');
            }}
            title="Stabilo Kuning (Highlight)"
            className="p-1.5 rounded-lg text-amber-700 hover:bg-amber-100"
          >
            <Highlighter className="w-4 h-4" />
          </button>

          {/* Font color picker */}
          <label
            title="Warna Huruf"
            className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg hover:bg-white cursor-pointer text-[11px] font-bold text-slate-700"
          >
            <span>A</span>
            <input
              type="color"
              value={activeFontColor}
              onChange={(e) => {
                setActiveFontColor(e.target.value);
                exec('foreColor', e.target.value);
              }}
              className="w-4 h-4 p-0 border-0 bg-transparent cursor-pointer"
            />
          </label>

          <span className="h-5 w-px bg-slate-200 mx-1" />

          {/* Lists & Quote */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('insertUnorderedList');
            }}
            title="Daftar Poin (Bullet List)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <List className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('insertOrderedList');
            }}
            title="Daftar Bernomor (Numbered List)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <ListOrdered className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('formatBlock', 'BLOCKQUOTE');
            }}
            title="Kotak Kutipan / Catatan"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Quote className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-slate-200 mx-1" />

          {/* Alignment */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('justifyLeft');
            }}
            title="Rata Kiri"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('justifyCenter');
            }}
            title="Rata Tengah"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('justifyRight');
            }}
            title="Rata Kanan"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('justifyFull');
            }}
            title="Rata Kanan-Kiri (Justify)"
            className="p-1.5 rounded-lg text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <AlignJustify className="w-4 h-4" />
          </button>

          <span className="h-5 w-px bg-slate-200 mx-1" />

          {/* Insert Table, Link, Clear Format */}
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              insertTable();
            }}
            title="Sisipkan Tabel"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Table2 className="w-3.5 h-3.5" />
            <span>Tabel</span>
          </button>
          <button
            type="button"
            onClick={handleOpenLinkBox}
            title="Sisipkan Tautan"
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-white hover:text-[#084C61]"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Link</span>
          </button>
          <button
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              exec('removeFormat');
            }}
            title="Bersihkan Format"
            className="p-1.5 rounded-lg text-slate-600 hover:bg-white hover:text-red-600"
          >
            <RemoveFormatting className="w-4 h-4" />
          </button>
        </div>

        {/* Second slim bar: Quick Word Templates + Preview Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1">
              Sisipkan Cepat:
            </span>
            {WORD_TEMPLATES.map((tpl) => (
              <button
                key={tpl.label}
                type="button"
                onClick={() => applyTemplate(tpl.html)}
                className="rounded-full bg-white border border-teal-200 px-2.5 py-0.5 text-[11px] font-semibold text-[#084C61] hover:bg-cyan-50 transition-colors"
              >
                + {tpl.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setPreviewMode((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[11px] font-bold transition-colors ${
              previewMode
                ? 'bg-[#0B8391] text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-3 h-3" />
            {previewMode ? 'Kembali Edit' : 'Pratinjau Tampilan'}
          </button>
        </div>

        {showLinkInput && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://contoh.com/referensi"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-mono"
            />
            <button
              type="button"
              onClick={handleInsertLink}
              className="rounded-lg bg-[#0B8391] px-3 py-1 text-xs font-bold text-white"
            >
              Pasang Link
            </button>
          </div>
        )}
      </div>

      {/* Document Canvas Page (ala Microsoft Word) */}
      {previewMode ? (
        <div
          className="p-5 sm:p-6 bg-white prose prose-sm prose-slate max-w-none [&_h1]:text-xl [&_h1]:font-extrabold [&_h2]:text-lg [&_h2]:font-bold [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_blockquote]:border-l-4 [&_blockquote]:border-[#0FA3B1] [&_blockquote]:bg-cyan-50/50 [&_blockquote]:px-4 [&_blockquote]:py-2 [&_blockquote]:rounded-r-xl"
          style={{ minHeight }}
          dangerouslySetInnerHTML={{ __html: ensureHtmlContent(value) || `<p class="text-slate-400">${placeholder}</p>` }}
        />
      ) : (
        <div className="relative bg-slate-100/50 p-3 sm:p-4">
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={emitChange}
            onBlur={emitChange}
            data-placeholder={placeholder}
            className="mx-auto bg-white border border-slate-200 rounded-xl shadow-2xs px-5 py-4 text-sm text-slate-800 leading-relaxed focus:outline-none focus:border-[#0FA3B1] [&_h1]:text-xl [&_h1]:font-extrabold [&_h1]:mb-2 [&_h2]:text-lg [&_h2]:font-bold [&_h2]:mt-3 [&_h2]:mb-1.5 [&_h3]:text-base [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:border-[#0FA3B1] [&_blockquote]:bg-cyan-50/50 [&_blockquote]:px-3 [&_blockquote]:py-2 [&_blockquote]:my-2 [&_a]:text-[#0B8391] [&_a]:underline empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400"
            style={{ minHeight }}
          />
        </div>
      )}
    </div>
  );
};
