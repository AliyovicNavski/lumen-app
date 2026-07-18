/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../AppContext';
import { Book } from '../types';
import { 
  X, 
  Trash2, 
  Calendar, 
  Quote, 
  BookOpen, 
  Star, 
  CheckCircle2, 
  Edit3, 
  Eye, 
  Plus, 
  ChevronLeft,
  Compass
} from 'lucide-react';

interface BookDetailProps {
  bookId: string;
  onClose: () => void;
}

export const BookDetail: React.FC<BookDetailProps> = ({ bookId, onClose }) => {
  const { books, paths, tags, settings, updateBook, deleteBook, logProgress } = useApp();
  const book = books.find(b => b.id === bookId);

  if (!book) {
    return (
      <div className="flex-1 p-8 text-center flex flex-col items-center justify-center">
        <p className="text-neutral-400">Book not found or has been removed.</p>
        <button onClick={onClose} className="mt-4 px-4 py-2 bg-neutral-800 rounded">
          Go Back
        </button>
      </div>
    );
  }

  // Double tab for obsidian style: Preview vs Edit notes
  const [notesMode, setNotesMode] = useState<'preview' | 'edit'>(book.notes ? 'preview' : 'edit');
  const [confirmDelete, setConfirmDelete] = useState(false);
  
  // Local Form state to enable quick entry
  const [localPagesRead, setLocalPagesRead] = useState(book.pagesRead);
  const [localNotes, setLocalNotes] = useState(book.notes);
  const [newQuoteText, setNewQuoteText] = useState('');
  const [detailPageInput, setDetailPageInput] = useState('');
  const [detailAbsoluteInput, setDetailAbsoluteInput] = useState('');

  // Sync internal state when book changes
  useEffect(() => {
    setLocalPagesRead(book.pagesRead);
    setLocalNotes(book.notes);
  }, [bookId, book.pagesRead, book.notes]);

  // Debounced auto-saving for Notes to avoid rendering lag during fast typing
  const autoSaveTimerRef = useRef<NodeJS.Timeout | null>(null);
  
  const handleNotesChange = (text: string) => {
    setLocalNotes(text);
    if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    
    autoSaveTimerRef.current = setTimeout(() => {
      updateBook({ ...book, notes: text });
    }, 500); // sync to store 500ms after user stops typing
  };

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) clearTimeout(autoSaveTimerRef.current);
    };
  }, []);

  // Sync state helpers on key blurs/toggles
  const handleFieldChange = (key: keyof Book, value: any) => {
    updateBook({ ...book, [key]: value });
  };

  const handlePagesReadSubmit = (newPages: number) => {
    const validated = Math.min(book.totalPages, Math.max(0, newPages));
    setLocalPagesRead(validated);
    logProgress(book.id, validated);
  };

  const handleRatingClick = (num: number) => {
    const nextRating = book.rating === num ? undefined : num;
    handleFieldChange('rating', nextRating);
  };

  const handleAddQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQuoteText.trim()) return;
    const nextQuotes = [...(book.quotes || []), newQuoteText.trim()];
    handleFieldChange('quotes', nextQuotes);
    setNewQuoteText('');
  };

  const handleDeleteQuote = (idx: number) => {
    const nextQuotes = (book.quotes || []).filter((_, i) => i !== idx);
    handleFieldChange('quotes', nextQuotes);
  };

  const handleTagToggle = (tagName: string) => {
    const nextTags = book.tags.includes(tagName)
      ? book.tags.filter(t => t !== tagName)
      : [...book.tags, tagName];
    handleFieldChange('tags', nextTags);
  };

  // Bespoke Simple Markdown Renderer for obsidian notes preview (avoiding bulky libraries)
  const renderObsidianNotes = (text: string) => {
    if (!text.trim()) {
      return (
        <div className="text-center py-12 text-neutral-500 italic">
          No reflective notes recorded yet. Switch to "Edit" to write your diary.
        </div>
      );
    }

    const lines = text.split('\n');
    return (
      <div className="space-y-4 font-sans text-sm text-neutral-300 leading-relaxed max-w-none">
        {lines.map((line, idx) => {
          // Headers
          if (line.startsWith('#### ')) {
            return <h5 key={idx} className="font-sans text-xs uppercase tracking-widest font-bold text-[#F5F5F7] mt-5 mb-1.5">{line.slice(5)}</h5>;
          }
          if (line.startsWith('### ')) {
            return <h4 key={idx} className="font-serif text-md font-semibold text-neutral-100 mt-5 mb-2 border-b border-[#1C1C22] pb-1">{line.slice(4)}</h4>;
          }
          if (line.startsWith('## ')) {
            return <h3 key={idx} className="font-serif text-lg font-semibold text-neutral-100 mt-6 mb-2">{line.slice(3)}</h3>;
          }
          if (line.startsWith('# ')) {
            return <h2 key={idx} className="font-serif text-xl font-bold text-neutral-100 mt-7 mb-3">{line.slice(2)}</h2>;
          }
          // Blockquotes
          if (line.startsWith('> ')) {
            return (
              <blockquote key={idx} className="border-l-2 pl-4 italic text-neutral-400 my-3 font-serif" style={{ borderColor: settings.accentColor }}>
                {line.slice(2)}
              </blockquote>
            );
          }
          // Bullet list
          if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
            return (
              <li key={idx} className="list-disc list-inside ml-3 text-neutral-300">
                {line.trim().slice(2)}
              </li>
            );
          }
          // Empty spacing line
          if (line.trim() === '') {
            return <div key={idx} className="h-1" />;
          }
          // Normal line
          return <p key={idx} className="text-neutral-300">{line}</p>;
        })}
      </div>
    );
  };

  const bookPercent = Math.round((book.pagesRead / book.totalPages) * 100);

  return (
    <div className="flex-1 p-8 overflow-y-auto" id="book-detail-page">
      
      {/* Top action bar */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-neutral-400 hover:text-neutral-200 text-sm font-medium tracking-wide transition-all cursor-pointer"
        >
          <ChevronLeft size={16} />
          Back to list
        </button>

        {confirmDelete ? (
          <div className="flex items-center gap-2 bg-[#1A1315] border border-red-500/20 px-3.5 py-1.5 rounded-xl animate-fade-in">
            <span className="text-xs text-red-400 font-sans font-medium">Permanently delete?</span>
            <button
              type="button"
              onClick={() => {
                deleteBook(book.id);
                onClose();
              }}
              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Yes, Delete
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="px-2.5 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmDelete(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-red-400 border border-red-500/10 hover:bg-red-500/10 hover:border-red-500/30 transition-all cursor-pointer"
          >
            <Trash2 size={14} />
            Remove Book
          </button>
        )}
      </div>

      {/* IMMERSIVE TWO COLUMN VIEW */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* LEFT COLUMN: FLAT METADATA, PATHS, PROGRESS & RATINGS (4 cols) */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* Minimalist Summary Card (replaces 3D cover) */}
          <div className="w-full bg-[#161619] border border-white/[0.04] p-6 rounded-2xl shadow-lg space-y-4">
            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-mono uppercase tracking-widest inline-block ${
              book.status === 'Finished' ? 'bg-[#F5F5F7]/10 text-[#F5F5F7]' :
              book.status === 'Reading' ? 'bg-[#5E81AC]/20 text-[#5E81AC]' : 'bg-neutral-800 text-neutral-400'
            }`}>
              {book.status}
            </span>
            <div>
              <h1 className="font-serif text-2xl text-neutral-100 font-medium tracking-wide leading-tight">
                {book.title}
              </h1>
              <p className="text-sm text-neutral-400 font-sans mt-1">
                by {book.author}
              </p>
            </div>
            <div className="pt-4 border-t border-white/[0.04] flex items-center justify-between text-[11px] font-mono text-neutral-500 uppercase tracking-widest">
              <span>Shelf Sequence</span>
              <span className="text-neutral-300 font-medium">#{books.indexOf(book) + 1}</span>
            </div>
          </div>

          {/* Core metadata editor */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-6 shadow-lg">
            
            {/* Reading stage selection */}
            {paths.length > 0 && (
              <div className="space-y-2">
                <label className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 font-semibold">Allocated Stage</label>
                <select
                  value={book.readingPathId}
                  onChange={(e) => handleFieldChange('readingPathId', e.target.value)}
                  className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-xl px-3 py-2 text-xs text-neutral-300 focus:outline-none focus:border-neutral-500 cursor-pointer"
                >
                  <option value="">None / Unassigned</option>
                  {paths.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
            )}

            {/* Interactive Rating */}
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Personal Assessment</label>
              <div className="flex items-center gap-1.5 select-none">
                {[1, 2, 3, 4, 5].map((num) => {
                  const filled = book.rating && book.rating >= num;
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => handleRatingClick(num)}
                      className="text-neutral-500 hover:text-[#D4AF37] transition-colors focus:outline-none cursor-pointer"
                    >
                      <Star 
                        size={18} 
                        fill={filled ? settings.accentColor : 'transparent'} 
                        style={{ color: filled ? settings.accentColor : '#4A4A52' }} 
                      />
                    </button>
                  );
                })}
                {book.rating && (
                  <span className="text-xs text-neutral-500 font-mono ml-2">({book.rating}/5 stars)</span>
                )}
              </div>
            </div>

            {/* Tracking Dates */}
            <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.05]">
              <div className="space-y-1.5">
                <label className="text-[9px] font-mono uppercase tracking-widest text-neutral-500 font-semibold flex items-center gap-1">
                  <Calendar size={10} /> Date Started
                </label>
                <input
                  type="date"
                  value={book.dateStarted || ''}
                  onChange={(e) => handleFieldChange('dateStarted', e.target.value || undefined)}
                  className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-lg px-2.5 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-neutral-500 cursor-pointer"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-mono uppercase tracking-widest text-neutral-500 font-semibold flex items-center gap-1">
                  <CheckCircle2 size={10} /> Date Finished
                </label>
                <input
                  type="date"
                  value={book.dateFinished || ''}
                  onChange={(e) => handleFieldChange('dateFinished', e.target.value || undefined)}
                  className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-lg px-2.5 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-neutral-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Reading Duration if both dates available */}
            {book.dateStarted && book.dateFinished && book.readingDurationDays && (
              <div className="text-[11px] font-mono text-neutral-500 text-center bg-[#0B0B0D] p-2 rounded-lg border border-white/[0.05]">
                Reading duration: <span className="text-neutral-300 font-semibold">{book.readingDurationDays} days</span>
              </div>
            )}

          </div>

          {/* Tag Manager: Primary and Secondary Selectors */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-5 shadow-lg">
            {/* Primary Tag selection */}
            <div className="space-y-2">
              <label className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Primary Tag</label>
              <select
                value={book.tags[0] || ''}
                onChange={(e) => {
                  const newPrimary = e.target.value;
                  let nextTags = [...book.tags];
                  if (newPrimary) {
                    const secondaries = nextTags.slice(1).filter(t => t !== newPrimary);
                    nextTags = [newPrimary, ...secondaries];
                  } else {
                    nextTags = [];
                  }
                  handleFieldChange('tags', nextTags);
                }}
                className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-xl px-3 py-2 text-xs text-neutral-300 focus:outline-none focus:border-neutral-500 cursor-pointer"
              >
                <option value="">No Primary Tag</option>
                {tags.map(t => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </select>
            </div>

            {/* Secondary Tags checklist */}
            <div className="space-y-2.5">
              <label className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Secondary Tags</label>
              <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-2 rounded-xl bg-[#0B0B0D]/50 border border-white/[0.04]">
                {tags.filter(t => t.name !== book.tags[0]).map((t) => {
                  const isSelected = book.tags.slice(1).includes(t.name);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        const primary = book.tags[0];
                        let secondaries = book.tags.slice(1);
                        if (isSelected) {
                          secondaries = secondaries.filter(item => item !== t.name);
                        } else {
                          secondaries = [...secondaries, t.name];
                        }
                        const nextTags = primary ? [primary, ...secondaries] : secondaries;
                        handleFieldChange('tags', nextTags);
                      }}
                      className={`text-[10px] px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                        isSelected 
                          ? 'bg-white/10 text-[#F5F5F7] border-neutral-500' 
                          : 'bg-transparent text-neutral-400 border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: PROGRESS LOGGING, READ JOURNAL (OBSIDIAN-STYLE) & FAVOURITE QUOTES (8 cols) */}
        <div className="lg:col-span-8 space-y-8">
          
          {/* Dual-Progress Logging Meter */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-6 shadow-lg">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[10px] uppercase tracking-widest font-mono text-neutral-500">Progress Tracker</div>
                <div className="flex items-baseline gap-2">
                  <span className="font-serif text-2xl font-bold text-[#F5F5F7]">{bookPercent}%</span>
                  <span className="text-xs text-neutral-400">completed</span>
                </div>
              </div>
              <div className="text-right text-xs font-mono text-neutral-400">
                <span className="text-neutral-200 font-bold">{book.pagesRead}</span> / {book.totalPages} pgs
              </div>
            </div>

            {/* Progress bar */}
            <div className="h-1.5 bg-white/[0.03] rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-1000"
                style={{ 
                  width: `${bookPercent}%`,
                  backgroundColor: book.status === 'Finished' ? '#F5F5F7' : settings.accentColor 
                }}
              />
            </div>

            {/* Split input controls - Redesigned to be simpler, larger, and highly interactive */}
            <div className="space-y-6 pt-4 border-t border-white/[0.04]">
              
              {/* Option A: Quick Log Pages */}
              <div className="space-y-3">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-400 font-semibold flex items-center gap-1.5">
                  <Plus size={14} style={{ color: settings.accentColor }} /> Log Pages Read
                </label>
                
                {/* Preset Increments */}
                <div className="flex flex-wrap gap-2">
                  {[10, 20, 30, 50].map((amount) => (
                    <button
                      key={amount}
                      onClick={() => {
                        handlePagesReadSubmit(book.pagesRead + amount);
                      }}
                      className="px-4 py-2 bg-neutral-900/60 hover:bg-neutral-800 border border-white/[0.03] hover:border-neutral-700 rounded-xl text-xs font-mono font-medium text-neutral-300 hover:text-white transition-all cursor-pointer"
                    >
                      +{amount} pgs
                    </button>
                  ))}
                </div>

                {/* Custom Page Incrementor with Big Buttons */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-[#0B0B0D] p-3 rounded-2xl border border-white/[0.04]">
                  <div className="flex items-center justify-between sm:justify-start gap-2 bg-[#161619] px-2 py-1.5 rounded-xl border border-white/[0.02]">
                    <button
                      type="button"
                      onClick={() => {
                        const currentVal = parseInt(detailPageInput, 10) || 0;
                        setDetailPageInput(String(Math.max(1, currentVal - 5)));
                      }}
                      className="w-10 h-10 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      placeholder="Pages"
                      value={detailPageInput}
                      onChange={(e) => setDetailPageInput(e.target.value)}
                      className="w-24 h-10 text-center bg-neutral-950 border border-neutral-800 rounded-xl text-sm font-mono text-neutral-100 focus:outline-none focus:border-neutral-600 focus:ring-0"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const currentVal = parseInt(detailPageInput, 10) || 0;
                        setDetailPageInput(String(currentVal + 5));
                      }}
                      className="w-10 h-10 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-400 hover:text-white flex items-center justify-center text-lg font-bold transition-colors cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                  
                  <button
                    onClick={() => {
                      const val = parseInt(detailPageInput, 10);
                      if (isNaN(val) || val <= 0) return;
                      handlePagesReadSubmit(book.pagesRead + val);
                      setDetailPageInput('');
                    }}
                    disabled={!detailPageInput}
                    className="flex-1 h-12 bg-[#F5F5F7] hover:bg-white text-black font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Add to Progress
                  </button>
                </div>
              </div>

              {/* Option B: Set Specific Page Number */}
              <div className="space-y-3">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-400 font-semibold flex items-center gap-1.5">
                  <Compass size={14} style={{ color: settings.accentColor }} /> Update Current Page
                </label>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-[#0B0B0D] p-3 rounded-2xl border border-white/[0.04]">
                  <input
                    type="number"
                    min="0"
                    max={book.totalPages}
                    placeholder={`Current: ${book.pagesRead}`}
                    value={detailAbsoluteInput}
                    onChange={(e) => setDetailAbsoluteInput(e.target.value)}
                    className="w-full sm:w-32 h-12 text-center bg-neutral-950 border border-neutral-800 rounded-xl text-sm font-mono text-neutral-100 focus:outline-none focus:border-neutral-600"
                  />
                  
                  <button
                    onClick={() => {
                      if (!detailAbsoluteInput) return;
                      const val = parseInt(detailAbsoluteInput, 10);
                      if (isNaN(val) || val < 0) return;
                      handlePagesReadSubmit(val);
                      setDetailAbsoluteInput('');
                    }}
                    disabled={!detailAbsoluteInput}
                    className="flex-1 h-12 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 hover:text-white font-semibold text-xs rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    Set Absolute Page
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* PERSONAL READ DIARY (OBSIDIAN STYLE NOTES) */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] flex flex-col h-[500px] shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
            {/* Header Tabs */}
            <div className="flex items-center justify-between border-b border-white/[0.05] pb-4 mb-4 shrink-0">
              <span className="font-serif text-md font-medium text-neutral-200 flex items-center gap-2">
                <BookOpen size={16} style={{ color: settings.accentColor }} />
                Intellectual Diary
              </span>

              {/* View/Edit Buttons */}
              <div className="flex bg-[#0B0B0D] p-0.5 rounded-lg border border-white/[0.05]">
                <button
                  onClick={() => setNotesMode('preview')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    notesMode === 'preview' ? 'bg-white/[0.05] text-neutral-200' : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  <Eye size={12} />
                  Preview
                </button>
                <button
                  onClick={() => setNotesMode('edit')}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold tracking-wide transition-all cursor-pointer ${
                    notesMode === 'edit' ? 'bg-white/[0.05] text-neutral-200' : 'text-neutral-500 hover:text-neutral-300'
                  }`}
                >
                  <Edit3 size={12} />
                  Edit Markdown
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto">
              {notesMode === 'edit' ? (
                <div className="h-full flex flex-col">
                  <textarea
                    placeholder="Reflect on themes, historical lineages, philosophies, or personal insights here. Supports standard Markdown:
# Title 1
## Title 2
### Title 3
> Beautiful blockquote text
- List items"
                    value={localNotes}
                    onChange={(e) => handleNotesChange(e.target.value)}
                    className="flex-1 bg-transparent border-0 outline-none resize-none font-sans text-sm text-neutral-300 leading-relaxed placeholder-neutral-600 focus:ring-0"
                  />
                  <div className="text-[10px] font-mono text-neutral-600 border-t border-[#1C1C22]/40 pt-2 shrink-0">
                    Auto-saving changes instantly to local storage...
                  </div>
                </div>
              ) : (
                <div className="pr-1">
                  {renderObsidianNotes(localNotes)}
                </div>
              )}
            </div>
          </div>

          {/* FAVOURITE QUOTES ACCORDION / BOX */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-6 shadow-lg">
            <h4 className="font-serif text-md font-medium text-neutral-200 flex items-center gap-2">
              <Quote size={15} style={{ color: settings.accentColor }} />
              Favorite Marginalia & Quotes
            </h4>

            {/* List of quotes */}
            {book.quotes && book.quotes.length > 0 ? (
              <div className="space-y-4 max-h-60 overflow-y-auto pr-1">
                {book.quotes.map((q, idx) => (
                  <div key={idx} className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] relative group">
                    <p className="font-serif italic text-neutral-300 text-xs leading-relaxed pr-8">
                      "{q}"
                    </p>
                    <button
                      onClick={() => handleDeleteQuote(idx)}
                      className="absolute right-3.5 top-3.5 p-1 rounded hover:bg-neutral-800 text-neutral-600 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
                      title="Delete quote"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-500 italic">No quotes recorded yet. Keep track of specific passages that resonate.</p>
            )}

            {/* Add new quote form */}
            <form onSubmit={handleAddQuote} className="flex gap-2">
              <input
                type="text"
                placeholder="Enter a favorite passage or insight..."
                value={newQuoteText}
                onChange={(e) => setNewQuoteText(e.target.value)}
                className="flex-1 bg-[#0B0B0D] border border-white/[0.05] rounded-xl px-4 py-2 text-xs text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors"
              />
              <button
                type="submit"
                className="px-4 py-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-xl text-xs font-semibold text-neutral-200 transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Plus size={14} /> Add Quote
              </button>
            </form>
          </div>

        </div>

      </div>
    </div>
  );
};
