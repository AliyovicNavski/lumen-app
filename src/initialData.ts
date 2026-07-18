/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Book, ReadingPath, Tag, AppSettings, DailyActivity } from './types';

export const DEFAULT_PATHS: ReadingPath[] = [];

export const DEFAULT_TAGS: Tag[] = [];

export const DEFAULT_BOOKS: Book[] = [];

export const DEFAULT_ACTIVITY: DailyActivity[] = [];

export const DEFAULT_SETTINGS: AppSettings = {
  accentColor: '#C5A059', // Elegant Dark Muted Gold
  fontSize: 'base',
  theme: 'dark',
  dailyReadingGoal: 30,
  animationIntensity: 'subtle',
  defaultLibraryView: 'grid',
  backupLocation: '~/LumenBackups',
};
