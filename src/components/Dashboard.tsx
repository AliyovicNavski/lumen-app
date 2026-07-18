/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../AppContext';
import { Book, DailyActivity } from '../types';
import { 
  BookOpen, 
  Calendar, 
  Flame, 
  CheckCircle2, 
  Plus, 
  ChevronRight, 
  Sparkles,
  BookMarked
} from 'lucide-react';

interface DashboardProps {
  onNavigateToLibrary: () => void;
  onNavigateToCalculator: () => void;
  onNavigateToCalendar: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  onNavigateToLibrary, 
  onNavigateToCalculator,
  onNavigateToCalendar
}) => {
  const { books, paths, activities, settings, logProgress, setActiveBookId } = useApp();
  const [quickPageInput, setQuickPageInput] = useState<{ [bookId: string]: string }>({});
  const [absolutePageInput, setAbsolutePageInput] = useState<{ [bookId: string]: string }>({});

  // Calculations
  const totalBooks = books.length;
  const completedBooksList = books.filter(b => b.status === 'Finished');
  const completedBooks = completedBooksList.length;
  const activeBooks = books.filter(b => b.status === 'Reading');
  const unreadBooks = books.filter(b => b.status === 'Unread');
  const remainingBooks = totalBooks - completedBooks;

  const totalPages = books.reduce((sum, b) => sum + b.totalPages, 0);
  const totalPagesRead = books.reduce((sum, b) => sum + b.pagesRead, 0);
  const totalPagesRemaining = Math.max(0, totalPages - totalPagesRead);
  
  const overallCompletionPercent = totalPages > 0 
    ? Math.round((totalPagesRead / totalPages) * 100) 
    : 0;

  // Stage-by-stage progress calculations
  const sortedStages = [...paths].sort((a, b) => a.order - b.order);
  const stageStats = sortedStages.map(stage => {
    const stageBooks = books.filter(b => b.readingPathId === stage.id);
    const totalPagesStage = stageBooks.reduce((sum, b) => sum + b.totalPages, 0);
    const pagesReadStage = stageBooks.reduce((sum, b) => sum + b.pagesRead, 0);
    const progressPercent = totalPagesStage > 0 ? Math.round((pagesReadStage / totalPagesStage) * 100) : 0;
    
    return {
      ...stage,
      books: stageBooks,
      totalPages: totalPagesStage,
      pagesRead: pagesReadStage,
      progress: progressPercent,
      isCompleted: totalPagesStage > 0 && pagesReadStage === totalPagesStage,
    };
  });

  // Find the first stage that has books allocated and is not fully completed
  const currentStage = stageStats.find(s => s.totalPages > 0 && !s.isCompleted) || stageStats[0];

  // Active Reading Streak Calculation
  const calculateStreak = (logs: DailyActivity[]): number => {
    if (logs.length === 0) return 0;
    
    // Get unique sorted dates of activity with positive delta
    const dates = Array.from(
      new Set(
        logs
          .filter(a => a.pagesReadDelta > 0)
          .map(a => a.date)
      )
    ).sort((a, b) => new Date(b).getTime() - new Date(a).getTime()); // descending order (newest first)

    if (dates.length === 0) return 0;

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Check if user has read today or yesterday to maintain streak
    const mostRecentDate = dates[0];
    if (mostRecentDate !== todayStr && mostRecentDate !== yesterdayStr) {
      return 0; // Streak broken
    }

    let streak = 1;
    let currentDate = new Date(mostRecentDate);

    for (let i = 1; i < dates.length; i++) {
      const nextDate = new Date(dates[i]);
      const diffTime = Math.abs(currentDate.getTime() - nextDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays === 1) {
        streak++;
        currentDate = nextDate;
      } else if (diffDays > 1) {
        break; // Streak interrupted
      }
    }

    return streak;
  };

  const streak = calculateStreak(activities);

  // Average pages per day (over all days logged, or past 30 days)
  const calculateAveragePagesPerDay = (): number => {
    if (activities.length === 0) return 15; // default fallback speed
    const uniqueDays = new Set(activities.map(a => a.date)).size;
    const totalLoggedPages = activities.reduce((sum, a) => sum + a.pagesReadDelta, 0);
    return uniqueDays > 0 ? Math.round(totalLoggedPages / uniqueDays) : 15;
  };

  const avgPagesPerDay = calculateAveragePagesPerDay();

  // Estimated completion date
  const getEstimatedCompletionDateString = (): string => {
    if (totalPagesRemaining === 0) return 'All books completed';
    const daysNeeded = Math.ceil(totalPagesRemaining / Math.max(1, avgPagesPerDay));
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + daysNeeded);
    return estDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const estCompletionDate = getEstimatedCompletionDateString();

  // Today's progress towards goal
  const todayStr = new Date().toISOString().split('T')[0];
  const pagesReadToday = activities
    .filter(a => a.date === todayStr)
    .reduce((sum, a) => sum + a.pagesReadDelta, 0);

  const dailyGoalProgress = Math.min(100, Math.round((pagesReadToday / settings.dailyReadingGoal) * 100));
  const goalReached = pagesReadToday >= settings.dailyReadingGoal;

  // Compact monthly calendar variables
  const today = new Date();
  const currentYear = today.getFullYear();
  const currentMonthIdx = today.getMonth();

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  const totalDays = getDaysInMonth(currentYear, currentMonthIdx);
  const firstDay = getFirstDayOfMonth(currentYear, currentMonthIdx);

  const blanks = Array(firstDay).fill(null);
  const dayNumbers = Array.from({ length: totalDays }, (_, i) => i + 1);
  const gridCells = [...blanks, ...dayNumbers];

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const activityMap = React.useMemo(() => {
    const map: Record<string, number> = {};
    activities.forEach((act) => {
      if (!map[act.date]) {
        map[act.date] = 0;
      }
      map[act.date] += act.pagesReadDelta;
    });
    return map;
  }, [activities]);

  const compactCircleSize = (pages: number) => {
    if (pages === 0) return 0;
    return Math.min(28, 12 + (pages / 5) * 2.2); // Compact sizing
  };

  const handleQuickPageLog = (bookId: string) => {
    const inputVal = quickPageInput[bookId];
    if (!inputVal) return;
    const pages = parseInt(inputVal, 10);
    if (isNaN(pages)) return;
    
    logProgress(bookId, pages);
    setQuickPageInput({ ...quickPageInput, [bookId]: '' });
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto" id="dashboard-page">
      {/* Welcome / Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-10">
        <div>
          <h2 className="font-serif text-3xl font-medium tracking-wide text-neutral-100">
            Welcome Back
          </h2>
          <p className="text-sm text-neutral-400 mt-1.5 font-sans tracking-wide">
            "Reading is a conversation. All books talk. But a good book listens as well." — Mark Haddon
          </p>
        </div>

        {/* Top Mini Info Badge */}
        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#161619] border border-white/[0.05] text-neutral-300 self-start">
          <Calendar size={15} style={{ color: settings.accentColor }} />
          <span className="text-xs font-medium tracking-wide font-mono">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
          </span>
        </div>
      </div>

      {/* STAGE JOURNEY PROGRESS TIMELINE */}
      {stageStats.length > 0 && (
        <div className="mb-10 p-6 rounded-3xl bg-[#161619] border border-white/[0.03] shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.04]">
            <div>
              <h3 className="font-serif text-lg font-medium text-neutral-100 tracking-wide">
                Intellectual Stage Progress
              </h3>
              <p className="text-xs text-neutral-500 font-sans mt-0.5">
                Track your advancement across consecutive stages of learning.
              </p>
            </div>
            {currentStage && (
              <div className="text-right">
                <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block">Current Stage</span>
                <span className="text-xs font-serif font-semibold" style={{ color: settings.accentColor }}>
                  {currentStage.name}
                </span>
              </div>
            )}
          </div>

          {/* Connected timeline track of all stages */}
          <div className="space-y-6">
            <div className="relative pt-2 pb-4">
              {/* Connected Line Background */}
              <div className="absolute top-1/2 left-4 right-4 h-[2px] bg-neutral-800 -translate-y-1/2" />
              {/* Connected Line Progress (from completed stages) */}
              <div 
                className="absolute top-1/2 left-4 h-[2px] -translate-y-1/2 transition-all duration-1000"
                style={{ 
                  backgroundColor: settings.accentColor,
                  width: `${Math.min(100, Math.max(0, (stageStats.filter(s => s.isCompleted).length / Math.max(1, stageStats.length - 1)) * 100))}%`
                }}
              />

              {/* Stage nodes */}
              <div className="relative flex justify-between items-center gap-1">
                {stageStats.map((stage, idx) => {
                  const isCurrent = currentStage?.id === stage.id;
                  const isCompleted = stage.isCompleted;
                  
                  return (
                    <div key={stage.id} className="flex flex-col items-center group relative z-10">
                      {/* Node circle */}
                      <div 
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-mono font-bold transition-all duration-500 cursor-pointer ${
                          isCompleted 
                            ? 'text-black font-extrabold shadow-[0_0_12px_rgba(197,160,89,0.3)]' 
                            : isCurrent 
                              ? 'ring-4' 
                              : 'text-neutral-500 border border-neutral-850 bg-[#0B0B0D]'
                        }`}
                        style={{
                          backgroundColor: isCompleted ? settings.accentColor : isCurrent ? '#F5F5F7' : '#0B0B0D',
                          color: isCompleted ? '#000000' : isCurrent ? '#000000' : undefined,
                          ringColor: isCurrent ? `${settings.accentColor}30` : undefined,
                        }}
                        title={`${stage.name}: ${stage.progress}% completed`}
                      >
                        {idx + 1}
                      </div>

                      {/* Tooltip on hover */}
                      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 bg-[#0B0B0D]/95 border border-white/10 p-2.5 rounded-lg shadow-2xl opacity-0 scale-95 pointer-events-none group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 z-50 min-w-40 text-center">
                        <div className="text-[10px] font-mono uppercase tracking-widest text-neutral-500">Stage {idx + 1}</div>
                        <div className="text-xs font-serif font-semibold text-neutral-100 mt-1 truncate">{stage.name}</div>
                        <div className="text-[10px] text-neutral-400 font-sans mt-0.5">{stage.progress}% read ({stage.pagesRead}/{stage.totalPages} pages)</div>
                      </div>

                      {/* Label under node (show only stage number to avoid crowding, or show active stage fully) */}
                      <span className={`text-[9px] font-mono mt-2 transition-colors ${isCurrent ? 'text-neutral-200 font-bold' : isCompleted ? 'text-neutral-400' : 'text-neutral-600'}`}>
                        S{idx + 1}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Current Stage detail card */}
            {currentStage && (
              <div className="p-4 rounded-2xl bg-[#0B0B0D]/60 border border-white/[0.03] flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest px-2 py-0.5 rounded-md bg-neutral-900 text-neutral-400 border border-neutral-850">Active Stage</span>
                    <span className="text-xs font-mono text-neutral-500">{currentStage.pagesRead} / {currentStage.totalPages} pages read</span>
                  </div>
                  <h4 className="font-serif text-md font-semibold text-neutral-200">{currentStage.name}</h4>
                </div>

                <div className="w-full md:w-64 space-y-1.5 shrink-0">
                  <div className="flex justify-between text-xs font-mono text-neutral-400">
                    <span>Stage Progress</span>
                    <span>{currentStage.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full rounded-full transition-all duration-1000"
                      style={{ 
                        width: `${currentStage.progress}%`,
                        backgroundColor: settings.accentColor 
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* STARRING STATS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {/* Books Progress */}
        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.03] flex flex-col justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 mb-2">
              Books Overview
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-serif font-semibold text-neutral-100">
                {completedBooks}
              </span>
              <span className="text-neutral-500 font-sans text-sm">
                / {totalBooks} finished
              </span>
            </div>
          </div>
          <div className="mt-6">
            <div className="flex justify-between text-xs text-neutral-400 mb-2">
              <span>{remainingBooks} remaining</span>
              <span>{Math.round((completedBooks / Math.max(1, totalBooks)) * 100)}% done</span>
            </div>
            <div className="h-1.5 bg-[#25252E]/40 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-1000"
                style={{ 
                  width: `${(completedBooks / Math.max(1, totalBooks)) * 100}%`,
                  backgroundColor: settings.accentColor 
                }}
              />
            </div>
          </div>
        </div>

        {/* Pages Logged */}
        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.03] flex flex-col justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 mb-2">
              Pages Explored
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-serif font-semibold text-neutral-100">
                {totalPagesRead.toLocaleString()}
              </span>
              <span className="text-neutral-500 font-sans text-sm">
                read
              </span>
            </div>
          </div>
          <div className="mt-6">
            <div className="flex justify-between text-xs text-neutral-400 mb-2">
              <span>{totalPagesRemaining.toLocaleString()} remaining</span>
              <span>{overallCompletionPercent}% illuminated</span>
            </div>
            <div className="h-1.5 bg-[#25252E]/40 rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-1000"
                style={{ 
                  width: `${overallCompletionPercent}%`,
                  backgroundColor: '#4A6D8C' // Elegant Muted Blue
                }}
              />
            </div>
          </div>
        </div>

        {/* Current Reading Streak */}
        <div className="p-6 rounded-2xl bg-white/[0.02] border border-white/[0.03] flex flex-col justify-between">
          <div>
            <div className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 mb-2">
              Reading Streak
            </div>
            <div className="flex items-center gap-3">
              <span className="text-3xl font-serif font-semibold text-neutral-100">
                {streak}
              </span>
              <div 
                className="p-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400"
                style={{ display: streak > 0 ? 'block' : 'none' }}
              >
                <Flame size={16} />
              </div>
            </div>
          </div>
          <div className="mt-6 text-xs text-neutral-400">
            {streak > 0 ? (
              <span className="text-orange-400/90 font-medium">Keep the fire burning! Read daily.</span>
            ) : (
              <span>Begin reading today to start a streak.</span>
            )}
          </div>
        </div>

        {/* Today's Reading Goal */}
        <div 
          className="p-6 rounded-2xl bg-white/[0.02] border transition-all duration-500 flex flex-col justify-between"
          style={{ 
            borderColor: goalReached ? `${settings.accentColor}30` : 'rgba(255, 255, 255, 0.03)',
            boxShadow: goalReached ? `0 0 20px ${settings.accentColor}10` : 'none'
          }}
        >
          <div>
            <div className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 mb-2">
              Today's Goal
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-serif font-semibold text-neutral-100">
                {pagesReadToday}
              </span>
              <span className="text-neutral-500 font-sans text-sm">
                / {settings.dailyReadingGoal} pages
              </span>
            </div>
          </div>
          <div className="mt-6">
            <div className="flex justify-between text-xs text-neutral-400 mb-2">
              <span>{dailyGoalProgress}% complete</span>
              {goalReached && (
                <span className="text-neutral-100 font-medium flex items-center gap-1">
                  Goal Met <CheckCircle2 size={12} className="text-neutral-100" />
                </span>
              )}
            </div>
            <div className="h-1.5 bg-[#25252E] rounded-full overflow-hidden">
              <div 
                className="h-full rounded-full transition-all duration-500"
                style={{ 
                  width: `${dailyGoalProgress}%`,
                  backgroundColor: goalReached ? '#F5F5F7' : settings.accentColor,
                  boxShadow: goalReached ? '0 0 8px rgba(255, 255, 255, 0.7)' : 'none'
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* CORE SPLIT: CURRENT READING & RECENT ACTIVITY */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Current Reading Section (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <h3 className="font-serif text-xl tracking-wide text-neutral-200">
            Current Readings
          </h3>

          {activeBooks.length > 0 ? (
            <div className="space-y-6">
              {activeBooks.map((book) => {
                const bookPercent = Math.round((book.pagesRead / book.totalPages) * 100);
                return (
                  <div 
                    key={book.id}
                    id={`active-book-card-${book.id}`}
                    className="p-8 rounded-3xl bg-[#161619] border border-white/[0.03] shadow-[0_20px_40px_rgba(0,0,0,0.4)] hover:border-white/[0.08] transition-all duration-300 relative group"
                  >
                    {/* Header Info */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.03]">
                      <div>
                        <span 
                          onClick={() => setActiveBookId(book.id)}
                          className="font-serif text-lg font-medium text-neutral-100 hover:underline cursor-pointer tracking-wide block"
                        >
                          {book.title}
                        </span>
                        <span className="text-xs text-neutral-400 font-sans mt-0.5 block">
                          by {book.author}
                        </span>
                      </div>
                      <span className="text-[10px] px-2.5 py-1 rounded-full font-mono uppercase tracking-widest bg-[#5E81AC]/10 text-[#81A1C1] border border-[#5E81AC]/20 self-start">
                        Reading
                      </span>
                    </div>

                    {/* Metadata row */}
                    <div className="mt-4 flex flex-wrap gap-2 items-center">
                      {paths.length > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.02] border border-white/[0.05] text-neutral-300 font-mono">
                          Stage: {paths.find(p => p.id === book.readingPathId)?.name || 'None'}
                        </span>
                      )}
                      {book.tags.slice(0, 3).map((tag, idx) => (
                        <span key={idx} className={`text-[10px] px-2.5 py-0.5 rounded-full bg-neutral-900 border border-neutral-850 ${
                          idx === 0 ? 'text-[#D8DEE9] border-neutral-600/30' : 'text-neutral-500'
                        }`}>
                          {idx === 0 ? `✨ ${tag}` : tag}
                        </span>
                      ))}
                    </div>

                    {/* Log page progress dual inputs */}
                    <div className="mt-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-neutral-400 flex items-center gap-1.5 font-sans">
                          Progress <span className="text-neutral-500 font-mono">({bookPercent}%)</span>
                        </span>
                        <span className="text-xs font-mono text-neutral-400">
                          <span className="text-neutral-200 font-bold">{book.pagesRead}</span> / {book.totalPages} pgs
                        </span>
                      </div>

                      {/* Split input controls */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {/* Incremental pages read today */}
                        <div className="flex items-center justify-between gap-2 bg-[#0B0B0D] px-3.5 py-2 rounded-xl border border-white/[0.04]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-neutral-400 font-sans">Read</span>
                            <input
                              type="number"
                              min="1"
                              placeholder="Qty"
                              value={quickPageInput[book.id] || ''}
                              onChange={(e) => setQuickPageInput({ ...quickPageInput, [book.id]: e.target.value })}
                              className="w-16 text-center bg-[#161619] border border-white/[0.08] rounded-lg py-1 text-xs text-neutral-100 focus:outline-none focus:border-neutral-500 font-mono"
                            />
                            <span className="text-xs text-neutral-500 font-sans">pgs</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const inputVal = quickPageInput[book.id];
                              if (!inputVal) return;
                              const pages = parseInt(inputVal, 10);
                              if (isNaN(pages) || pages <= 0) return;
                              logProgress(book.id, book.pagesRead + pages);
                              setQuickPageInput({ ...quickPageInput, [book.id]: '' });
                            }}
                            className="text-[11px] font-semibold text-neutral-200 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] px-2.5 py-1 rounded-lg border border-white/[0.04] transition-all cursor-pointer"
                          >
                            + Add
                          </button>
                        </div>

                        {/* Set absolute current page */}
                        <div className="flex items-center justify-between gap-2 bg-[#0B0B0D] px-3.5 py-2 rounded-xl border border-white/[0.04]">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-neutral-400 font-sans">At page</span>
                            <input
                              type="number"
                              min="0"
                              max={book.totalPages}
                              placeholder={String(book.pagesRead)}
                              value={absolutePageInput[book.id] || ''}
                              onChange={(e) => setAbsolutePageInput({ ...absolutePageInput, [book.id]: e.target.value })}
                              className="w-16 text-center bg-[#161619] border border-white/[0.08] rounded-lg py-1 text-xs text-neutral-100 focus:outline-none focus:border-neutral-500 font-mono"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              const inputVal = absolutePageInput[book.id];
                              if (!inputVal) return;
                              const targetPage = parseInt(inputVal, 10);
                              if (isNaN(targetPage) || targetPage < 0) return;
                              logProgress(book.id, targetPage);
                              setAbsolutePageInput({ ...absolutePageInput, [book.id]: '' });
                            }}
                            className="text-[11px] font-semibold text-neutral-200 hover:text-white bg-white/[0.03] hover:bg-white/[0.08] px-2.5 py-1 rounded-lg border border-white/[0.04] transition-all cursor-pointer"
                          >
                            Set
                          </button>
                        </div>
                      </div>

                      {/* Smooth progress bar */}
                      <div className="pt-2 h-1 bg-white/[0.03] rounded-full overflow-hidden">
                        <div 
                          className="h-full rounded-full transition-all duration-1000"
                          style={{ 
                            width: `${bookPercent}%`,
                            backgroundColor: settings.accentColor 
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-10 rounded-2xl bg-[#161619] border border-white/[0.03] text-center flex flex-col items-center justify-center shadow-lg">
              <div className="p-4 rounded-full bg-[#1C1C24]/40 text-neutral-400 mb-4 border border-white/[0.05]">
                <BookOpen size={24} />
              </div>
              <h4 className="font-serif text-lg font-medium text-neutral-200">
                No Active Reading Sessions
              </h4>
              <p className="text-sm text-neutral-500 max-w-sm mt-2 font-sans">
                You do not have any books currently marked as active. Open your library to designate your next read.
              </p>
              <button 
                onClick={onNavigateToLibrary}
                className="mt-6 px-5 py-2.5 rounded-xl text-xs font-semibold tracking-wide border border-white/[0.05] hover:border-neutral-700 transition-all flex items-center gap-2 cursor-pointer"
                style={{ color: settings.accentColor }}
              >
                Open Library <ChevronRight size={14} />
              </button>
            </div>
          )}

          {/* ESTIMATION BOX */}
          <div className="p-6 rounded-2xl bg-gradient-to-br from-[#161619] to-[#0D0D10] border border-white/[0.03] flex items-center justify-between shadow-md">
            <div className="space-y-1">
              <div className="text-[10px] uppercase tracking-widest font-mono text-neutral-500">
                Intellectual Horizon
              </div>
              <div className="text-sm text-neutral-300 font-sans">
                At your average pace of <span className="font-semibold text-[#F5F5F7] font-mono">{avgPagesPerDay} pages/day</span>, you will finish your remaining bookshelf on:
              </div>
              <div className="text-base font-serif font-semibold tracking-wide mt-1" style={{ color: settings.accentColor }}>
                {estCompletionDate}
              </div>
            </div>
            <button 
              onClick={onNavigateToCalculator}
              className="p-3 rounded-xl bg-neutral-900 border border-neutral-800 hover:border-neutral-700 text-neutral-400 hover:text-neutral-200 transition-all cursor-pointer"
              title="Open reading speed simulator"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>

        {/* Recent Activity & Monthly Calendar (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Monthly Calendar Card */}
          <div className="space-y-3">
            <h3 className="font-serif text-xl tracking-wide text-neutral-200 flex items-center justify-between">
              <span>This Month's Journey</span>
              <button 
                onClick={onNavigateToCalendar}
                className="text-[10px] font-mono tracking-widest uppercase hover:underline flex items-center gap-1 transition-all"
                style={{ color: settings.accentColor }}
              >
                View Full <ChevronRight size={10} />
              </button>
            </h3>

            <div 
              onClick={onNavigateToCalendar}
              className="p-5 rounded-2xl bg-[#161619] border border-white/[0.03] shadow-lg flex flex-col hover:border-white/[0.08] transition-all duration-300 cursor-pointer group/card"
            >
              {/* Month Name */}
              <div className="flex justify-between items-baseline mb-3 pb-2 border-b border-white/[0.03]">
                <h4 className="font-serif text-xs font-semibold tracking-wide text-neutral-100 uppercase">
                  {monthNames[currentMonthIdx]} {currentYear}
                </h4>
                <span className="text-[9px] font-mono text-neutral-500 group-hover/card:text-neutral-300 transition-colors">
                  Daily Heatmap
                </span>
              </div>

              {/* Weekdays */}
              <div className="grid grid-cols-7 gap-1 mb-1 text-center">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, i) => (
                  <span key={i} className="text-[9px] font-mono font-medium text-neutral-500">
                    {wd}
                  </span>
                ))}
              </div>

              {/* Days Grid */}
              <div className="grid grid-cols-7 gap-y-1.5 justify-items-center relative">
                {gridCells.map((day, cellIdx) => {
                  if (day === null) {
                    return <div key={`blank-${cellIdx}`} className="w-6 h-6" />;
                  }

                  const dateStr = `${currentYear}-${String(currentMonthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const pagesRead = activityMap[dateStr] || 0;
                  const hasRead = pagesRead > 0;
                  const circleSize = compactCircleSize(pagesRead);

                  return (
                    <div
                      key={`day-${day}`}
                      className="relative w-6 h-6 flex items-center justify-center group overflow-visible cursor-default"
                    >
                      {/* Density Circle */}
                      {hasRead && (
                        <div
                          className="absolute rounded-full pointer-events-none transition-all duration-300 bg-current"
                          style={{
                            width: `${circleSize}px`,
                            height: `${circleSize}px`,
                            color: settings.accentColor,
                            opacity: 0.22,
                            left: '50%',
                            top: '50%',
                            transform: 'translate(-50%, -50%)',
                          }}
                        />
                      )}

                      {/* Day Number */}
                      <span 
                        className={`text-[10px] font-mono font-medium relative z-10 ${
                          hasRead 
                            ? 'text-neutral-100 font-semibold' 
                            : 'text-neutral-500 group-hover:text-neutral-400'
                        }`}
                      >
                        {day}
                      </span>

                      {/* Pure CSS Tooltip with absolute positioning & pointer-events-none to prevent layout jitter */}
                      {hasRead && (
                        <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 bg-neutral-950/95 border border-white/10 text-neutral-100 px-2 py-0.5 rounded shadow-lg text-[9px] font-mono whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none z-50">
                          {pagesRead} pages read
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <h3 className="font-serif text-xl tracking-wide text-neutral-200">
            Recent Log entries
          </h3>

          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] flex flex-col h-[415px] shadow-lg">
            {activities.length > 0 ? (
              <div className="flex-1 overflow-y-auto space-y-5 pr-1">
                {activities.slice(0, 8).map((act) => (
                  <div key={act.id} className="flex gap-4 items-start group">
                    <div className="mt-1 flex flex-col items-center">
                      <div className="w-2.5 h-2.5 rounded-full bg-neutral-800 border-2 border-neutral-600 group-hover:border-neutral-400 transition-colors" />
                      <div className="w-0.5 h-12 bg-neutral-800/40" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[10px] font-mono text-neutral-500 font-medium">
                        {new Date(act.date).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric'
                        })}
                      </div>
                      <div className="text-xs font-serif text-neutral-300 font-medium truncate mt-0.5">
                        {act.bookTitle}
                      </div>
                      <div className="text-[11px] text-neutral-400 mt-1 flex items-center gap-1">
                        <span className="font-semibold font-mono text-neutral-200">
                          +{act.pagesReadDelta}
                        </span>{' '}
                        pages logged
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
                <p className="text-xs text-neutral-500 italic">No pages logged yet.</p>
                <p className="text-[10px] text-neutral-600 mt-1 max-w-[180px]">As you record daily pages, your reading chronological log will grow here.</p>
              </div>
            )}

            <div className="mt-4 pt-4 border-t border-[#1C1C22]/80 text-center">
              <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500">
                Conscious Reading Tracker
              </span>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
