/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Book {
  id: string;
  title: string;
  author: string;
  totalPages: number;
  pagesRead: number;
  coverImage?: string; // Optional URL
  coverColor?: string; // Backup background color or elegant gradient representation
  readingPathId: string; // Every book belongs to one path
  tags: string[]; // List of tag names/IDs
  status: 'Unread' | 'Reading' | 'Finished';
  dateStarted?: string; // YYYY-MM-DD
  dateFinished?: string; // YYYY-MM-DD
  readingDurationDays?: number; // Calculated or entered
  notes: string; // Plain/markdown notes
  quotes: string[]; // Favorite quotes
  rating?: number; // Optional 1-5 stars
  skyPosition?: { x: number; y: number }; // Percentage coordinate (0-100)
}

export interface ReadingPath {
  id: string;
  name: string;
  order: number;
}

export interface Tag {
  id: string;
  name: string;
}

export interface AppSettings {
  accentColor: string; // e.g. '#D4AF37' (Muted Gold) or custom
  fontSize: 'sm' | 'base' | 'lg';
  theme: 'dark'; // Inspired by warm/cool charcoal (#0B0B0D)
  dailyReadingGoal: number; // in pages
  animationIntensity: 'none' | 'subtle' | 'full';
  defaultLibraryView: 'grid' | 'list';
  backupLocation: string; // Simulated backup location text
}

export interface DailyActivity {
  id: string;
  bookId: string;
  bookTitle: string;
  date: string; // YYYY-MM-DD
  pagesReadDelta: number;
}
