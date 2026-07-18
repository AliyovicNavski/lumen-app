/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../AppContext';
import { Book, ReadingPath, Tag } from '../types';
import { 
  Search, 
  Grid, 
  List, 
  Plus, 
  BookOpen,
  ChevronDown, 
  SlidersHorizontal, 
  Settings2, 
  FolderEdit, 
  Tag as TagIcon,
  X,
  ArrowUp,
  ArrowDown,
  Trash2,
  Check
} from 'lucide-react';

export const Library: React.FC = () => {
  const { 
    books, 
    paths, 
    tags, 
    settings, 
    addBook, 
    addPath, 
    updatePath, 
    deletePath, 
    reorderPaths, 
    addTag, 
    updateTag, 
    deleteTag, 
    mergeTags,
    setActiveBookId 
  } = useApp();

  // State Management
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(settings.defaultLibraryView);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [pathFilter, setPathFilter] = useState<string>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('title');

  // Modals Toggle
  const [showAddModal, setShowAddModal] = useState(false);
  const [showManageModal, setShowManageModal] = useState(false);

  // New Book Form State
  const [newBookTitle, setNewBookTitle] = useState('');
  const [newBookAuthor, setNewBookAuthor] = useState('');
  const [newBookTotalPages, setNewBookTotalPages] = useState('');
  const [newBookPathId, setNewBookPathId] = useState('');
  const [newBookTags, setNewBookTags] = useState<string[]>([]);
  const [newBookNotes, setNewBookNotes] = useState('');
  const [newBookImage, setNewBookImage] = useState('');

  // Path & Tag Creation Form State (inside manager)
  const [tempPathName, setTempPathName] = useState('');
  const [tempTagName, setTempTagName] = useState('');
  const [editingPathId, setEditingPathId] = useState<string | null>(null);
  const [editingPathName, setEditingPathName] = useState('');
  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editingTagName, setEditingTagName] = useState('');
  const [mergeSource, setMergeSource] = useState('');
  const [mergeTarget, setMergeTarget] = useState('');

  // Curated elegant gradients for covers
  const COVER_GRADIENTS = [
    'linear-gradient(135deg, #18231E 0%, #2A3E34 100%)', // Sage / Emerald
    'linear-gradient(135deg, #1A1F2C 0%, #2B3347 100%)', // Navy Blue
    'linear-gradient(135deg, #2D1414 0%, #4D2121 100%)', // Mahogany
    'linear-gradient(135deg, #241E17 0%, #3B3023 100%)', // Warm Espresso
    'linear-gradient(135deg, #1F1B2E 0%, #322A4F 100%)', // Deep Violet
    'linear-gradient(135deg, #1C1C1E 0%, #2D2D32 100%)', // Warm Charcoal
  ];

  // Pick a cover color based on title hash for determinism
  const getRandomCoverColor = (title: string): string => {
    let hash = 0;
    for (let i = 0; i < title.length; i++) {
      hash = title.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % COVER_GRADIENTS.length;
    return COVER_GRADIENTS[index];
  };

  // Add Book Action
  const handleAddBookSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBookTitle.trim() || !newBookAuthor.trim() || !newBookTotalPages) return;

    const totalPagesNum = parseInt(newBookTotalPages, 10);
    if (isNaN(totalPagesNum) || totalPagesNum <= 0) return;

    const chosenPathId = newBookPathId || (paths.length > 0 ? paths[0].id : '');

    addBook({
      title: newBookTitle.trim(),
      author: newBookAuthor.trim(),
      totalPages: totalPagesNum,
      pagesRead: 0,
      coverImage: newBookImage.trim() || undefined,
      coverColor: getRandomCoverColor(newBookTitle),
      readingPathId: chosenPathId,
      tags: newBookTags,
      status: 'Unread',
      notes: newBookNotes.trim(),
      quotes: [],
    });

    // Reset Form
    setNewBookTitle('');
    setNewBookAuthor('');
    setNewBookTotalPages('');
    setNewBookPathId('');
    setNewBookTags([]);
    setNewBookNotes('');
    setNewBookImage('');
    setShowAddModal(false);
  };

  // Handle Multi-tag toggle in add book form
  const toggleTagSelection = (tagName: string) => {
    if (newBookTags.includes(tagName)) {
      setNewBookTags(newBookTags.filter(t => t !== tagName));
    } else {
      setNewBookTags([...newBookTags, tagName]);
    }
  };

  // Filtering Logic
  const filteredBooks = books.filter((book) => {
    // Search query matching (matches Title, Author, Tags, Notes, Quotes, Paths)
    const bookPath = paths.find(p => p.id === book.readingPathId)?.name || '';
    const matchSearch = 
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.notes.toLowerCase().includes(searchQuery.toLowerCase()) ||
      bookPath.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase())) ||
      book.quotes.some(q => q.toLowerCase().includes(searchQuery.toLowerCase()));

    // Status Filter
    const matchStatus = statusFilter === 'all' || book.status.toLowerCase() === statusFilter.toLowerCase();

    // Path Filter
    const matchPath = pathFilter === 'all' || book.readingPathId === pathFilter;

    // Tag Filter
    const matchTag = tagFilter === 'all' || book.tags.includes(tagFilter);

    return matchSearch && matchStatus && matchPath && matchTag;
  });

  // Sorting Logic
  const sortedBooks = [...filteredBooks].sort((a, b) => {
    if (sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }
    if (sortBy === 'author') {
      return a.author.localeCompare(b.author);
    }
    if (sortBy === 'pages') {
      return b.totalPages - a.totalPages;
    }
    if (sortBy === 'recently_added') {
      // Treat larger timestamp/id as recently added
      return b.id.localeCompare(a.id);
    }
    if (sortBy === 'recently_finished') {
      if (!a.dateFinished) return 1;
      if (!b.dateFinished) return -1;
      return new Date(b.dateFinished).getTime() - new Date(a.dateFinished).getTime();
    }
    if (sortBy === 'progress') {
      return b.pagesRead - a.pagesRead;
    }
    if (sortBy === 'completion') {
      const completionA = a.pagesRead / a.totalPages;
      const completionB = b.pagesRead / b.totalPages;
      return completionB - completionA;
    }
    return 0;
  });

  return (
    <div className="flex-1 p-8 overflow-y-auto" id="library-page">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h2 className="font-serif text-3xl font-medium tracking-wide text-neutral-100">
            The Sanctuary Shelf
          </h2>
          <p className="text-sm text-neutral-400 mt-1 font-sans">
            A comprehensive catalog of your intellectual universe.
          </p>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowManageModal(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold tracking-wide border border-white/[0.05] hover:border-neutral-700 bg-[#161619] text-neutral-300 transition-all cursor-pointer"
          >
            <Settings2 size={15} style={{ color: settings.accentColor }} />
            Manage Stages & Tags
          </button>
          
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wide text-black transition-all hover:bg-opacity-95 shadow-lg shadow-gold/10 cursor-pointer"
            style={{ backgroundColor: settings.accentColor }}
          >
            <Plus size={15} />
            Add Book
          </button>
        </div>
      </div>

      {/* FILTER & SEARCH BAR */}
      <div className="p-4 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-4 mb-8 shadow-lg">
        <div className="flex flex-col lg:flex-row gap-4">
          
          {/* Search Input */}
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-3 text-neutral-500" size={16} />
            <input
              type="text"
              placeholder="Search by title, author, stage, tags, quotes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-xl pl-10 pr-4 py-2.5 text-sm text-neutral-200 focus:outline-none focus:border-neutral-600 transition-colors"
            />
          </div>

          {/* Quick Stats Filter Tabs */}
          <div className="flex border border-white/[0.05] rounded-xl p-1 bg-[#0B0B0D] overflow-x-auto select-none shrink-0">
            {['all', 'reading', 'unread', 'finished'].map((tab) => (
              <button
                key={tab}
                onClick={() => setStatusFilter(tab)}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold capitalize tracking-wider transition-all duration-300 cursor-pointer"
                style={{
                  backgroundColor: statusFilter === tab ? 'rgba(255,255,255,0.05)' : 'transparent',
                  color: statusFilter === tab ? settings.accentColor : '#8E8E93',
                }}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* View Toggle Mode */}
          <div className="flex border border-white/[0.05] rounded-xl p-1 bg-[#0B0B0D] shrink-0 self-start md:self-auto">
            <button
              onClick={() => setViewMode('grid')}
              className="p-1.5 rounded-lg transition-all cursor-pointer"
              style={{
                backgroundColor: viewMode === 'grid' ? 'rgba(255,255,255,0.05)' : 'transparent',
                color: viewMode === 'grid' ? '#F5F5F7' : '#8E8E93',
              }}
            >
              <Grid size={15} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className="p-1.5 rounded-lg transition-all cursor-pointer"
              style={{
                backgroundColor: viewMode === 'list' ? 'rgba(255,255,255,0.05)' : 'transparent',
                color: viewMode === 'list' ? '#F5F5F7' : '#8E8E93',
              }}
            >
              <List size={15} />
            </button>
          </div>
        </div>

        {/* Dropdown Filters (Paths, Tags, Sorting) */}
        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-white/[0.05]">
          
          {/* Stage Filter */}
          {paths.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-neutral-500 font-sans">Stage:</span>
              <select
                value={pathFilter}
                onChange={(e) => setPathFilter(e.target.value)}
                className="bg-[#0B0B0D] border border-white/[0.05] rounded-lg px-3 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-neutral-600 cursor-pointer"
              >
                <option value="all">All Stages</option>
                {paths.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Tag Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-500 font-sans">Tag:</span>
            <select
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
              className="bg-[#0B0B0D] border border-white/[0.05] rounded-lg px-3 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-neutral-600 cursor-pointer"
            >
              <option value="all">All Tags</option>
              {tags.map(t => (
                <option key={t.id} value={t.name}>{t.name}</option>
              ))}
            </select>
          </div>

          {/* Sort Selection */}
          <div className="flex items-center gap-2 md:ml-auto">
            <span className="text-xs text-neutral-500 font-sans">Sort By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-[#0B0B0D] border border-white/[0.05] rounded-lg px-3 py-1.5 text-xs text-neutral-300 focus:outline-none focus:border-neutral-600 cursor-pointer"
            >
              <option value="title">Alphabetical (Title)</option>
              <option value="author">Author Name</option>
              <option value="pages">Book Length (Pages)</option>
              <option value="recently_added">Recently Added</option>
              <option value="recently_finished">Recently Finished</option>
              <option value="progress">Current Progress</option>
              <option value="completion">Completion %</option>
            </select>
          </div>
        </div>
      </div>

      {/* BOOKS LIST / GRID */}
      {sortedBooks.length > 0 ? (
        viewMode === 'grid' ? (
          /* GRID VIEW */
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-6">
            {sortedBooks.map((book) => {
              const bookPercent = Math.round((book.pagesRead / book.totalPages) * 100);
              const pathName = paths.find(p => p.id === book.readingPathId)?.name || 'General Shelf';
              
              return (
                <div
                  key={book.id}
                  id={`library-grid-book-${book.id}`}
                  onClick={() => setActiveBookId(book.id)}
                  className="rounded-2xl bg-[#161619] border border-white/[0.03] hover:border-[#2C2C35] hover:shadow-2xl hover:shadow-black/40 p-6 transition-all duration-300 cursor-pointer flex flex-col justify-between h-full relative group"
                >
                  <div>
                    {/* Status Pill & Sequencer */}
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span className={`text-[9px] px-2.5 py-0.5 rounded-full font-mono uppercase tracking-widest ${
                        book.status === 'Finished' ? 'bg-[#F5F5F7]/10 text-[#F5F5F7]' :
                        book.status === 'Reading' ? 'bg-[#5E81AC]/15 text-[#5E81AC]' : 'bg-neutral-800 text-neutral-400'
                      }`}>
                        {book.status}
                      </span>
                      <span className="text-[10px] font-mono text-neutral-600">
                        #{books.indexOf(book) + 1}
                      </span>
                    </div>

                    {/* Title & Author */}
                    <div className="space-y-1.5 mb-4">
                      <h4 className="font-serif text-lg font-medium text-neutral-100 group-hover:underline tracking-wide leading-snug line-clamp-2">
                        {book.title}
                      </h4>
                      <p className="text-xs text-neutral-400">
                        by {book.author}
                      </p>
                    </div>

                    {/* Allocated Reading Stage */}
                    {paths.length > 0 && (
                      <div className="mb-4">
                        <span className="text-[10px] font-mono tracking-wider text-neutral-500 uppercase block mb-1">Stage Allocation</span>
                        <p className="text-xs text-neutral-300 font-sans truncate">
                          {pathName}
                        </p>
                      </div>
                    )}

                    {/* Tags Pillbox */}
                    {book.tags.length > 0 && (
                      <div className="flex flex-wrap gap-1 mb-6">
                        {book.tags.slice(0, 3).map((t, i) => (
                          <span key={i} className={`text-[9px] px-2.5 py-0.5 rounded-full border ${
                            i === 0 ? 'bg-neutral-900 border-neutral-750 text-[#D8DEE9]' : 'bg-transparent border-neutral-800 text-neutral-500'
                          }`}>
                            {i === 0 ? `✨ ${t}` : t}
                          </span>
                        ))}
                        {book.tags.length > 3 && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-500">
                            +{book.tags.length - 3}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Dynamic Progress indicator */}
                  <div className="pt-4 border-t border-white/[0.04] mt-auto">
                    <div className="flex justify-between text-[11px] text-neutral-400 mb-1.5 font-sans">
                      <span>{book.pagesRead} / {book.totalPages} pages</span>
                      <span>{bookPercent}%</span>
                    </div>
                    <div className="h-1 bg-white/[0.03] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full transition-all duration-1000"
                        style={{ 
                          width: `${bookPercent}%`,
                          backgroundColor: book.status === 'Finished' ? '#F5F5F7' : settings.accentColor
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* LIST VIEW */
          <div className="rounded-2xl bg-[#161619] border border-white/[0.03] overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.05] bg-[#0E0E11]/40 text-neutral-400 text-xs font-mono uppercase tracking-widest">
                    <th className="py-4 px-6">Book Title</th>
                    <th className="py-4 px-6">Author</th>
                    {paths.length > 0 && <th className="py-4 px-6">Reading Stage</th>}
                    <th className="py-4 px-6">Tags</th>
                    <th className="py-4 px-6">Status</th>
                    <th className="py-4 px-6 text-right">Progress</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.03] text-sm text-neutral-300 font-sans">
                  {sortedBooks.map((book) => {
                    const bookPercent = Math.round((book.pagesRead / book.totalPages) * 100);
                    const pathName = paths.find(p => p.id === book.readingPathId)?.name || 'General Shelf';
                    
                    return (
                      <tr 
                        key={book.id}
                        onClick={() => setActiveBookId(book.id)}
                        className="hover:bg-white/[0.02] cursor-pointer transition-colors"
                      >
                        <td className="py-4 px-6 font-serif font-medium text-neutral-100">
                          {book.title}
                        </td>
                        <td className="py-4 px-6 text-neutral-400">
                          {book.author}
                        </td>
                        {paths.length > 0 && (
                          <td className="py-4 px-6 text-xs font-mono text-neutral-500">
                            {pathName}
                          </td>
                        )}
                        <td className="py-4 px-6">
                          <div className="flex flex-wrap gap-1">
                            {book.tags.slice(0, 2).map((t, i) => (
                              <span key={i} className="text-[9px] px-2 py-0.5 rounded-full bg-neutral-900 border border-neutral-800 text-neutral-400">
                                {t}
                              </span>
                            ))}
                          </div>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono uppercase tracking-widest ${
                            book.status === 'Finished' ? 'bg-[#F5F5F7]/10 text-[#F5F5F7]' :
                            book.status === 'Reading' ? 'bg-[#5E81AC]/15 text-[#5E81AC]' : 'bg-neutral-800 text-neutral-400'
                          }`}>
                            {book.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right">
                          <div className="inline-block text-right">
                            <span className="font-mono text-xs font-bold text-neutral-200">{bookPercent}%</span>
                            <span className="text-[11px] text-neutral-500 block">{book.pagesRead}/{book.totalPages} pgs</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )
      ) : (
        /* Empty registry */
        <div className="p-16 rounded-2xl bg-[#161619] border border-white/[0.03] text-center flex flex-col items-center justify-center">
          <div className="p-5 rounded-full bg-[#0B0B0D] text-neutral-500 mb-4 border border-neutral-800">
            <Search size={28} />
          </div>
          <h4 className="font-serif text-xl font-medium text-neutral-200">No books found</h4>
          <p className="text-sm text-neutral-500 max-w-sm mt-2">
            No items in this section match your current search queries or filter selections. Try clearing your filters or adding a new book.
          </p>
        </div>
      )}

      {/* ADD BOOK MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-[#0B0B0D] border border-white/[0.05] w-full max-w-2xl rounded-2xl overflow-hidden shadow-2xl shadow-black/80 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-6 border-b border-white/[0.05] flex items-center justify-between">
              <h3 className="font-serif text-xl tracking-wide text-neutral-100 flex items-center gap-2">
                <BookOpen size={18} style={{ color: settings.accentColor }} />
                Add a Work to Your Shelf
              </h3>
              <button 
                onClick={() => setShowAddModal(false)}
                className="text-neutral-500 hover:text-neutral-200 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddBookSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Book Title */}
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-medium">Book Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Meditations"
                    value={newBookTitle}
                    onChange={(e) => setNewBookTitle(e.target.value)}
                    className="w-full bg-[#161619] border border-white/[0.05] rounded-xl px-4 py-2.5 text-sm text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors"
                  />
                </div>

                {/* Author */}
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-medium">Author *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Marcus Aurelius"
                    value={newBookAuthor}
                    onChange={(e) => setNewBookAuthor(e.target.value)}
                    className="w-full bg-[#161619] border border-white/[0.05] rounded-xl px-4 py-2.5 text-sm text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Total Pages */}
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-medium">Total Pages *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="e.g. 180"
                    value={newBookTotalPages}
                    onChange={(e) => setNewBookTotalPages(e.target.value)}
                    className="w-full bg-[#161619] border border-white/[0.05] rounded-xl px-4 py-2.5 text-sm text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors"
                  />
                </div>

                {/* Optional Cover Image */}
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-medium">Optional Cover Image URL</label>
                  <input
                    type="url"
                    placeholder="https://example.com/cover.jpg"
                    value={newBookImage}
                    onChange={(e) => setNewBookImage(e.target.value)}
                    className="w-full bg-[#161619] border border-white/[0.05] rounded-xl px-4 py-2.5 text-sm text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors"
                  />
                </div>
              </div>

              {/* Reading Stage dropdown */}
              {paths.length > 0 && (
                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-medium">Reading Stage Allocation</label>
                  <select
                    value={newBookPathId}
                    onChange={(e) => setNewBookPathId(e.target.value)}
                    className="w-full bg-[#161619] border border-white/[0.05] rounded-xl px-4 py-2.5 text-sm text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors cursor-pointer"
                  >
                    <option value="">-- Assign to a reading stage --</option>
                    {paths.map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Tag system (multi pills selector) */}
              <div className="space-y-2.5">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-medium block">Select Tags</label>
                <div className="flex flex-wrap gap-1.5 max-h-36 overflow-y-auto p-3 rounded-xl bg-[#161619]/50 border border-white/[0.05]">
                  {tags.map((t) => {
                    const isSelected = newBookTags.includes(t.name);
                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => toggleTagSelection(t.name)}
                        className={`text-xs px-3 py-1 rounded-full border transition-all cursor-pointer ${
                          isSelected 
                            ? 'bg-white/10 text-[#F5F5F7] border-neutral-400' 
                            : 'bg-transparent text-neutral-400 border-neutral-800 hover:border-neutral-700'
                        }`}
                      >
                        {t.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Book notes initial */}
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-medium">Initial Thoughts & Notes (Optional)</label>
                <textarea
                  placeholder="Record your motivations, initial feelings, or specific topics you look forward to reading in this book..."
                  rows={4}
                  value={newBookNotes}
                  onChange={(e) => setNewBookNotes(e.target.value)}
                  className="w-full bg-[#161619] border border-white/[0.05] rounded-xl px-4 py-2.5 text-sm text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors resize-none"
                />
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-white/[0.05] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wide border border-white/[0.05] hover:border-neutral-700 text-neutral-400 hover:text-neutral-200 transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-bold tracking-wider text-black transition-all cursor-pointer"
                  style={{ backgroundColor: settings.accentColor }}
                >
                  Place on Shelf
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MANAGE STAGES & TAGS MODAL */}
      {showManageModal && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-[#0B0B0D] border border-white/[0.05] w-full max-w-4xl rounded-2xl overflow-hidden shadow-2xl shadow-black/85 flex flex-col h-[80vh]">
            {/* Header */}
            <div className="p-6 border-b border-white/[0.05] flex items-center justify-between">
              <h3 className="font-serif text-xl tracking-wide text-neutral-100 flex items-center gap-2">
                <Settings2 size={18} style={{ color: settings.accentColor }} />
                Manage Intellectual Stages & Tags
              </h3>
              <button 
                onClick={() => setShowManageModal(false)}
                className="text-neutral-500 hover:text-neutral-200 transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Split layout inside manager */}
            <div className="flex-1 overflow-hidden grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-white/[0.05]">
              
              {/* READING STAGES CONTROL */}
              <div className="p-6 flex flex-col h-full overflow-hidden">
                <div className="flex items-center gap-2 mb-3">
                  <FolderEdit size={16} style={{ color: settings.accentColor }} />
                  <span className="font-serif text-md font-medium text-neutral-200">Reading Stages</span>
                </div>
                <p className="text-xs text-neutral-500 mb-4 font-sans">
                  Choose chronological stages for your bookshelf. Create, rename, delete, or re-order.
                </p>

                {/* Add stage form */}
                <div className="flex gap-2 mb-4 shrink-0">
                  <input
                    type="text"
                    placeholder="New Reading Stage..."
                    value={tempPathName}
                    onChange={(e) => setTempPathName(e.target.value)}
                    className="flex-1 bg-[#161619] border border-white/[0.05] rounded-xl px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors"
                  />
                  <button
                    onClick={() => {
                      if (!tempPathName.trim()) return;
                      addPath(tempPathName.trim());
                      setTempPathName('');
                    }}
                    className="px-4 py-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-xl text-xs font-semibold text-neutral-200 transition-all cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {/* List of paths */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                  {paths.sort((a, b) => a.order - b.order).map((path) => (
                    <div 
                      key={path.id} 
                      className="p-3 rounded-xl bg-[#161619] border border-white/[0.03] flex items-center justify-between gap-3 group"
                    >
                      {editingPathId === path.id ? (
                        <div className="flex-1 flex gap-2">
                          <input
                            type="text"
                            value={editingPathName}
                            onChange={(e) => setEditingPathName(e.target.value)}
                            className="flex-1 bg-[#0B0B0D] border border-neutral-700 rounded px-2 py-1 text-xs text-neutral-200 focus:outline-none"
                          />
                          <button
                            onClick={() => {
                              if (!editingPathName.trim()) return;
                              updatePath(path.id, editingPathName.trim());
                              setEditingPathId(null);
                            }}
                            className="p-1 text-neutral-400 hover:text-white"
                          >
                            <Check size={14} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-neutral-300 font-mono truncate">{path.name}</span>
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        {/* Order Arrow Up */}
                        <button
                          onClick={() => reorderPaths(path.id, 'up')}
                          className="p-1 rounded bg-white/[0.03] hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                          title="Move Stage Up"
                        >
                          <ArrowUp size={12} />
                        </button>
                        {/* Order Arrow Down */}
                        <button
                          onClick={() => reorderPaths(path.id, 'down')}
                          className="p-1 rounded bg-white/[0.03] hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                          title="Move Stage Down"
                        >
                          <ArrowDown size={12} />
                        </button>
                        {/* Edit Button */}
                        <button
                          onClick={() => {
                            setEditingPathId(path.id);
                            setEditingPathName(path.name);
                          }}
                          className="p-1 rounded bg-white/[0.03] hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                          title="Rename"
                        >
                          <Settings2 size={12} />
                        </button>
                        {/* Delete Button */}
                        <button
                          onClick={() => deletePath(path.id)}
                          className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* TAGS CONTROL & MERGER */}
              <div className="p-6 flex flex-col h-full overflow-hidden">
                <div className="flex items-center gap-2 mb-3">
                  <TagIcon size={16} style={{ color: settings.accentColor }} />
                  <span className="font-serif text-md font-medium text-neutral-200">Tags & Taxonomy</span>
                </div>
                <p className="text-xs text-neutral-500 mb-4 font-sans">
                  Define unlimited custom tags. Merge duplicates or rename existing pills.
                </p>

                {/* Add tag form */}
                <div className="flex gap-2 mb-4 shrink-0">
                  <input
                    type="text"
                    placeholder="New Tag Name..."
                    value={tempTagName}
                    onChange={(e) => setTempTagName(e.target.value)}
                    className="flex-1 bg-[#161619] border border-white/[0.05] rounded-xl px-3 py-2 text-xs text-neutral-200 focus:outline-none focus:border-neutral-500 transition-colors"
                  />
                  <button
                    onClick={() => {
                      if (!tempTagName.trim()) return;
                      addTag(tempTagName.trim());
                      setTempTagName('');
                    }}
                    className="px-4 py-2 bg-neutral-900 border border-neutral-800 hover:border-neutral-700 rounded-xl text-xs font-semibold text-neutral-200 transition-all cursor-pointer"
                  >
                    Add
                  </button>
                </div>

                {/* Tags List block */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 mb-4">
                  {tags.map((tag) => (
                    <div 
                      key={tag.id} 
                      className="p-2.5 rounded-xl bg-[#161619] border border-white/[0.03] flex items-center justify-between gap-3"
                    >
                      {editingTagId === tag.id ? (
                        <div className="flex-1 flex gap-2">
                          <input
                            type="text"
                            value={editingTagName}
                            onChange={(e) => setEditingTagName(e.target.value)}
                            className="flex-1 bg-[#0B0B0D] border border-neutral-700 rounded px-2 py-1 text-xs text-neutral-200 focus:outline-none"
                          />
                          <button
                            onClick={() => {
                              if (!editingTagName.trim()) return;
                              updateTag(tag.id, editingTagName.trim());
                              setEditingTagId(null);
                            }}
                            className="p-1 text-neutral-400 hover:text-white"
                          >
                            <Check size={14} />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-neutral-900 text-neutral-400 border border-neutral-800">
                          {tag.name}
                        </span>
                      )}

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => {
                            setEditingTagId(tag.id);
                            setEditingTagName(tag.name);
                          }}
                          className="p-1 rounded bg-white/[0.03] hover:bg-neutral-800 text-neutral-500 hover:text-neutral-300 transition-colors cursor-pointer"
                          title="Rename Tag"
                        >
                          <Settings2 size={12} />
                        </button>
                        <button
                          onClick={() => deleteTag(tag.id)}
                          className="p-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors cursor-pointer"
                          title="Delete Tag"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tag merging box */}
                <div className="p-4 rounded-xl bg-[#161619]/80 border border-white/[0.03] shrink-0">
                  <div className="text-xs font-mono uppercase tracking-widest text-neutral-400 mb-2 font-semibold">
                    Merge Taxonomy Duplicates
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <select
                      value={mergeSource}
                      onChange={(e) => setMergeSource(e.target.value)}
                      className="bg-[#161619] border border-white/[0.05] rounded-lg px-2.5 py-1.5 text-xs text-neutral-300 focus:outline-none cursor-pointer"
                    >
                      <option value="">Source Tag</option>
                      {tags.map(t => (
                        <option key={t.id} value={t.name}>{t.name}</option>
                      ))}
                    </select>

                    <select
                      value={mergeTarget}
                      onChange={(e) => setMergeTarget(e.target.value)}
                      className="bg-[#161619] border border-white/[0.05] rounded-lg px-2.5 py-1.5 text-xs text-neutral-300 focus:outline-none cursor-pointer"
                    >
                      <option value="">Merge Into Tag</option>
                      {tags.map(t => (
                        <option key={t.id} value={t.name}>{t.name}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={() => {
                      if (!mergeSource || !mergeTarget || mergeSource === mergeTarget) return;
                      mergeTags(mergeSource, mergeTarget);
                      setMergeSource('');
                      setMergeTarget('');
                    }}
                    disabled={!mergeSource || !mergeTarget || mergeSource === mergeTarget}
                    className="w-full py-1.5 bg-neutral-800 hover:bg-neutral-700 text-xs text-neutral-200 font-semibold rounded-lg transition-all border border-white/[0.05] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
                  >
                    Apply Taxonomy Merge
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
};
