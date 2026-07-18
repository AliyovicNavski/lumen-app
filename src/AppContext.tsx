/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Book, ReadingPath, Tag, AppSettings, DailyActivity } from './types';
import {
  DEFAULT_BOOKS,
  DEFAULT_PATHS,
  DEFAULT_TAGS,
  DEFAULT_ACTIVITY,
  DEFAULT_SETTINGS
} from './initialData';

interface AppContextType {
  books: Book[];
  paths: ReadingPath[];
  tags: Tag[];
  activities: DailyActivity[];
  settings: AppSettings;
  addBook: (book: Omit<Book, 'id' | 'skyPosition'>) => Book;
  updateBook: (book: Book) => void;
  deleteBook: (id: string) => void;
  addPath: (name: string) => void;
  updatePath: (id: string, name: string) => void;
  deletePath: (id: string) => void;
  reorderPaths: (id: string, direction: 'up' | 'down') => void;
  addTag: (name: string) => void;
  updateTag: (id: string, name: string) => void;
  deleteTag: (id: string) => void;
  mergeTags: (sourceTagName: string, targetTagName: string) => void;
  logProgress: (bookId: string, newPagesRead: number) => void;
  updateSettings: (settings: Partial<AppSettings>) => void;
  exportData: () => { books: Book[]; paths: ReadingPath[]; tags: Tag[]; activities: DailyActivity[]; settings: AppSettings };
  importData: (jsonData: string) => boolean;
  activeBookId: string | null;
  setActiveBookId: (id: string | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper for deterministic coordinates for stars
export function getDeterministicPosition(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  const x = 10 + (Math.abs(hash * 31 + 17) % 80);
  const y = 15 + (Math.abs(hash * 13 + 47) % 70);
  return { x, y };
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [books, setBooks] = useState<Book[]>([]);
  const [paths, setPaths] = useState<ReadingPath[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [activities, setActivities] = useState<DailyActivity[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeBookId, setActiveBookId] = useState<string | null>(null);

  // Load from local storage
  useEffect(() => {
    const storedBooks = localStorage.getItem('tj_books');
    const storedPaths = localStorage.getItem('tj_paths');
    const storedTags = localStorage.getItem('tj_tags');
    const storedActivities = localStorage.getItem('tj_activities');
    const storedSettings = localStorage.getItem('tj_settings');

    if (storedBooks) setBooks(JSON.parse(storedBooks));
    else setBooks(DEFAULT_BOOKS);

    if (storedPaths) setPaths(JSON.parse(storedPaths));
    else setPaths(DEFAULT_PATHS);

    if (storedTags) setTags(JSON.parse(storedTags));
    else setTags(DEFAULT_TAGS);

    if (storedActivities) setActivities(JSON.parse(storedActivities));
    else setActivities(DEFAULT_ACTIVITY);

    if (storedSettings) setSettings(JSON.parse(storedSettings));
    else setSettings(DEFAULT_SETTINGS);
  }, []);

  // Sync state helpers
  const saveBooks = (updated: Book[]) => {
    setBooks(updated);
    localStorage.setItem('tj_books', JSON.stringify(updated));
  };

  const savePaths = (updated: ReadingPath[]) => {
    setPaths(updated);
    localStorage.setItem('tj_paths', JSON.stringify(updated));
  };

  const saveTags = (updated: Tag[]) => {
    setTags(updated);
    localStorage.setItem('tj_tags', JSON.stringify(updated));
  };

  const saveActivities = (updated: DailyActivity[]) => {
    setActivities(updated);
    localStorage.setItem('tj_activities', JSON.stringify(updated));
  };

  const saveSettings = (updated: AppSettings) => {
    setSettings(updated);
    localStorage.setItem('tj_settings', JSON.stringify(updated));
  };

  // BOOK OPERATIONS
  const addBook = (bookData: Omit<Book, 'id' | 'skyPosition'>) => {
    const id = `book-${Date.now()}`;
    const skyPosition = getDeterministicPosition(id);
    
    // Process status changes
    let status = bookData.status;
    let dateFinished = bookData.dateFinished;
    let dateStarted = bookData.dateStarted;
    let duration = bookData.readingDurationDays;

    if (bookData.pagesRead >= bookData.totalPages) {
      status = 'Finished';
      if (!dateFinished) {
        dateFinished = new Date().toISOString().split('T')[0];
      }
      if (dateStarted && dateFinished) {
        const start = new Date(dateStarted);
        const end = new Date(dateFinished);
        duration = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)));
      }
    } else if (bookData.pagesRead > 0) {
      status = 'Reading';
      if (!dateStarted) {
        dateStarted = new Date().toISOString().split('T')[0];
      }
    } else {
      status = 'Unread';
    }

    const newBook: Book = {
      ...bookData,
      id,
      status,
      dateStarted,
      dateFinished,
      readingDurationDays: duration,
      skyPosition,
    };

    const updated = [newBook, ...books];
    saveBooks(updated);

    // Log progress if added with some pages read
    if (bookData.pagesRead > 0) {
      const newActivity: DailyActivity = {
        id: `act-${Date.now()}`,
        bookId: id,
        bookTitle: bookData.title,
        date: new Date().toISOString().split('T')[0],
        pagesReadDelta: bookData.pagesRead,
      };
      saveActivities([newActivity, ...activities]);
    }

    return newBook;
  };

  const updateBook = (updatedBook: Book) => {
    // Process status based on pagesRead vs totalPages
    let status = updatedBook.status;
    let dateFinished = updatedBook.dateFinished;
    let dateStarted = updatedBook.dateStarted;
    let duration = updatedBook.readingDurationDays;

    if (updatedBook.pagesRead >= updatedBook.totalPages) {
      if (status !== 'Finished') {
        status = 'Finished';
        dateFinished = new Date().toISOString().split('T')[0];
      }
      if (dateStarted && dateFinished) {
        const start = new Date(dateStarted);
        const end = new Date(dateFinished);
        duration = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 3600 * 24)));
      }
    } else if (updatedBook.pagesRead > 0) {
      status = 'Reading';
      if (!dateStarted) {
        dateStarted = new Date().toISOString().split('T')[0];
      }
      dateFinished = undefined;
      duration = undefined;
    } else {
      status = 'Unread';
      dateStarted = undefined;
      dateFinished = undefined;
      duration = undefined;
    }

    const nextBook = {
      ...updatedBook,
      status,
      dateStarted,
      dateFinished,
      readingDurationDays: duration,
    };

    const updated = books.map((b) => (b.id === updatedBook.id ? nextBook : b));
    saveBooks(updated);
  };

  const deleteBook = (id: string) => {
    const updated = books.filter((b) => b.id !== id);
    saveBooks(updated);
    // clean up activities
    const updatedActivities = activities.filter((a) => a.bookId !== id);
    saveActivities(updatedActivities);
    if (activeBookId === id) setActiveBookId(null);
  };

  // PATH OPERATIONS
  const addPath = (name: string) => {
    const nextOrder = paths.length > 0 ? Math.max(...paths.map((p) => p.order)) + 1 : 1;
    const newPath: ReadingPath = {
      id: `path-${Date.now()}`,
      name,
      order: nextOrder,
    };
    savePaths([...paths, newPath]);
  };

  const updatePath = (id: string, name: string) => {
    savePaths(paths.map((p) => (p.id === id ? { ...p, name } : p)));
  };

  const deletePath = (id: string) => {
    savePaths(paths.filter((p) => p.id !== id));
    // Re-assign books to first path or remove the path reference
    const remainingPaths = paths.filter((p) => p.id !== id);
    const fallbackId = remainingPaths.length > 0 ? remainingPaths[0].id : '';
    saveBooks(
      books.map((b) => (b.readingPathId === id ? { ...b, readingPathId: fallbackId } : b))
    );
  };

  const reorderPaths = (id: string, direction: 'up' | 'down') => {
    const sorted = [...paths].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((p) => p.id === id);
    if (index === -1) return;

    if (direction === 'up' && index > 0) {
      const prev = sorted[index - 1];
      const curr = sorted[index];
      const tempOrder = prev.order;
      prev.order = curr.order;
      curr.order = tempOrder;
    } else if (direction === 'down' && index < sorted.length - 1) {
      const next = sorted[index + 1];
      const curr = sorted[index];
      const tempOrder = next.order;
      next.order = curr.order;
      curr.order = tempOrder;
    }
    savePaths(sorted);
  };

  // TAG OPERATIONS
  const addTag = (name: string) => {
    // Check duplication
    if (tags.some((t) => t.name.toLowerCase() === name.trim().toLowerCase())) return;
    const newTag: Tag = {
      id: `tag-${Date.now()}`,
      name: name.trim(),
    };
    saveTags([...tags, newTag]);
  };

  const updateTag = (id: string, name: string) => {
    const oldTag = tags.find((t) => t.id === id);
    if (!oldTag) return;
    const newName = name.trim();

    saveTags(tags.map((t) => (t.id === id ? { ...t, name: newName } : t)));

    // Update tags in books
    saveBooks(
      books.map((b) => ({
        ...b,
        tags: b.tags.map((t) => (t === oldTag.name ? newName : t)),
      }))
    );
  };

  const deleteTag = (id: string) => {
    const oldTag = tags.find((t) => t.id === id);
    if (!oldTag) return;

    saveTags(tags.filter((t) => t.id !== id));
    // Remove from books
    saveBooks(
      books.map((b) => ({
        ...b,
        tags: b.tags.filter((t) => t !== oldTag.name),
      }))
    );
  };

  const mergeTags = (sourceTagName: string, targetTagName: string) => {
    if (sourceTagName === targetTagName) return;

    // Delete source tag
    saveTags(tags.filter((t) => t.name !== sourceTagName));

    // Update in books and guarantee no duplicate tags in same book
    saveBooks(
      books.map((b) => {
        let nextTags = b.tags.map((t) => (t === sourceTagName ? targetTagName : t));
        // Deduplicate
        nextTags = Array.from(new Set(nextTags));
        return {
          ...b,
          tags: nextTags,
        };
      })
    );
  };

  // PROGRESS LOGGER
  const logProgress = (bookId: string, newPagesRead: number) => {
    const book = books.find((b) => b.id === bookId);
    if (!book) return;

    const validatedPages = Math.min(book.totalPages, Math.max(0, newPagesRead));
    const delta = validatedPages - book.pagesRead;

    if (delta === 0) return;

    // Log daily activity
    const todayStr = new Date().toISOString().split('T')[0];
    const newActivity: DailyActivity = {
      id: `act-${Date.now()}`,
      bookId,
      bookTitle: book.title,
      date: todayStr,
      pagesReadDelta: delta,
    };

    saveActivities([newActivity, ...activities]);

    // Update book pages
    const updatedBook = {
      ...book,
      pagesRead: validatedPages,
    };
    updateBook(updatedBook);
  };

  // SETTINGS
  const updateSettings = (updated: Partial<AppSettings>) => {
    const nextSettings = { ...settings, ...updated };
    saveSettings(nextSettings);
  };

  // BACKUP & EXPORT
  const exportData = () => {
    return { books, paths, tags, activities, settings };
  };

  const importData = (jsonData: string): boolean => {
    try {
      const parsed = JSON.parse(jsonData);
      if (parsed.books && Array.isArray(parsed.books)) {
        saveBooks(parsed.books);
        if (parsed.paths && Array.isArray(parsed.paths)) savePaths(parsed.paths);
        if (parsed.tags && Array.isArray(parsed.tags)) saveTags(parsed.tags);
        if (parsed.activities && Array.isArray(parsed.activities)) saveActivities(parsed.activities);
        if (parsed.settings) saveSettings({ ...settings, ...parsed.settings });
        return true;
      }
      return false;
    } catch (e) {
      console.error('Import failure:', e);
      return false;
    }
  };

  return (
    <AppContext.Provider
      value={{
        books,
        paths,
        tags,
        activities,
        settings,
        addBook,
        updateBook,
        deleteBook,
        addPath,
        updatePath,
        deletePath,
        reorderPaths,
        addTag,
        updateTag,
        deleteTag,
        mergeTags,
        logProgress,
        updateSettings,
        exportData,
        importData,
        activeBookId,
        setActiveBookId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
