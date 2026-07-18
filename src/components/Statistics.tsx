/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../AppContext';
import { DailyActivity } from '../types';
import { 
  BarChart3, 
  BookMarked, 
  Flame, 
  CalendarRange, 
  Bookmark, 
  History, 
  Hourglass,
  Tag as TagIcon,
  Compass
} from 'lucide-react';

export const Statistics: React.FC = () => {
  const { books, activities, paths, settings } = useApp();

  // Basic stats
  const totalBooks = books.length;
  const completedBooks = books.filter(b => b.status === 'Finished').length;
  const remainingBooks = totalBooks - completedBooks;
  const pagesRead = books.reduce((sum, b) => sum + b.pagesRead, 0);
  const totalPages = books.reduce((sum, b) => sum + b.totalPages, 0);
  const pagesRemaining = Math.max(0, totalPages - pagesRead);

  const avgBookLength = totalBooks > 0 
    ? Math.round(totalPages / totalBooks) 
    : 0;

  // Active Reading Streak Calculation
  const calculateStreak = (logs: DailyActivity[]): { current: number; longest: number } => {
    if (logs.length === 0) return { current: 0, longest: 0 };
    
    // Sort unique dates descending
    const dates = Array.from(
      new Set(
        logs
          .filter(a => a.pagesReadDelta > 0)
          .map(a => a.date)
      )
    ).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());

    if (dates.length === 0) return { current: 0, longest: 0 };

    const todayStr = new Date().toISOString().split('T')[0];
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // Determine current streak
    let current = 0;
    const mostRecentDate = dates[0];
    if (mostRecentDate === todayStr || mostRecentDate === yesterdayStr) {
      current = 1;
      let currentDate = new Date(mostRecentDate);
      for (let i = 1; i < dates.length; i++) {
        const nextDate = new Date(dates[i]);
        const diffTime = Math.abs(currentDate.getTime() - nextDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          current++;
          currentDate = nextDate;
        } else if (diffDays > 1) {
          break;
        }
      }
    }

    // Determine longest streak (sort ascending to count forward)
    const ascDates = [...dates].sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    let longest = 0;
    let tempStreak = 0;
    let prevDate: Date | null = null;

    ascDates.forEach((dateStr) => {
      const currDate = new Date(dateStr);
      if (!prevDate) {
        tempStreak = 1;
      } else {
        const diffTime = Math.abs(currDate.getTime() - prevDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays === 1) {
          tempStreak++;
        } else if (diffDays > 1) {
          longest = Math.max(longest, tempStreak);
          tempStreak = 1;
        }
      }
      prevDate = currDate;
    });
    longest = Math.max(longest, tempStreak);

    return { current, longest };
  };

  const { current: currentStreak, longest: longestStreak } = calculateStreak(activities);

  // Pages per day
  const uniqueLoggedDays = new Set(activities.map(a => a.date)).size;
  const totalLoggedPages = activities.reduce((sum, a) => sum + a.pagesReadDelta, 0);
  const avgPagesPerDay = uniqueLoggedDays > 0 ? Math.round(totalLoggedPages / uniqueLoggedDays) : 15;

  // Monthly stats
  const currentYearMonth = new Date().toISOString().slice(0, 7); // "YYYY-MM"
  
  const booksFinishedThisMonth = books.filter(b => 
    b.status === 'Finished' && b.dateFinished && b.dateFinished.startsWith(currentYearMonth)
  ).length;

  const pagesReadThisMonth = activities
    .filter(a => a.date.startsWith(currentYearMonth))
    .reduce((sum, a) => sum + a.pagesReadDelta, 0);

  // Books per year (finished in current calendar year)
  const currentYearStr = new Date().getFullYear().toString();
  const booksFinishedThisYear = books.filter(b => 
    b.status === 'Finished' && b.dateFinished && b.dateFinished.startsWith(currentYearStr)
  ).length;

  // Reading duration estimate
  const daysEstimate = avgPagesPerDay > 0 ? Math.ceil(pagesRemaining / avgPagesPerDay) : 0;
  const monthsEstimate = (daysEstimate / 30).toFixed(1);

  // Preparing Daily SVG bar chart data (last 10 days)
  const getDailyChartData = () => {
    const data: { label: string; value: number }[] = [];
    const today = new Date();
    
    for (let i = 9; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const dStr = d.toISOString().split('T')[0];
      const sum = activities
        .filter(a => a.date === dStr)
        .reduce((s, a) => s + a.pagesReadDelta, 0);

      data.push({
        label: d.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        value: sum
      });
    }
    return data;
  };

  const chartData = getDailyChartData();
  const maxChartVal = Math.max(...chartData.map(d => d.value), 40); // min height scaling

  // Path completion statistics
  const pathStats = paths.map((path) => {
    const pathBooks = books.filter(b => b.readingPathId === path.id);
    const completed = pathBooks.filter(b => b.status === 'Finished').length;
    const total = pathBooks.length;
    return {
      name: path.name,
      completed,
      total,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0
    };
  }).filter(p => p.total > 0); // only show active paths

  // Tag usage statistics
  const tagStats: { [tagName: string]: number } = {};
  books.forEach(b => {
    b.tags.forEach(t => {
      tagStats[t] = (tagStats[t] || 0) + 1;
    });
  });
  const sortedTagStats = Object.entries(tagStats)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <div className="flex-1 p-8 overflow-y-auto" id="statistics-page">
      {/* Header */}
      <div className="mb-10">
        <h2 className="font-serif text-3xl font-medium tracking-wide text-neutral-100">
          Intellectual Metrics
        </h2>
        <p className="text-sm text-neutral-400 mt-1 font-sans">
          A deep, non-coercive diagnostic analysis of your reading behavior over time.
        </p>
      </div>

      {/* METRIC BOXES GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        
        {/* Streak card */}
        <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.03] space-y-3 shadow-md">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-widest font-mono font-semibold">Reading Streaks</span>
            <Flame size={16} className="text-orange-400/80" />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-neutral-100">
              {currentStreak} Days
            </div>
            <div className="text-xs text-neutral-500 mt-1">
              Longest streak: <span className="font-mono text-neutral-300">{longestStreak} days</span>
            </div>
          </div>
        </div>

        {/* Completed items this month */}
        <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.03] space-y-3 shadow-md">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-widest font-mono font-semibold">Monthly Pace</span>
            <CalendarRange size={16} style={{ color: settings.accentColor }} />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-neutral-100">
              {booksFinishedThisMonth} Finished
            </div>
            <div className="text-xs text-neutral-500 mt-1">
              Logged <span className="font-mono text-neutral-300 font-semibold">+{pagesReadThisMonth.toLocaleString()}</span> pages in {new Date().toLocaleString('en-US', { month: 'long' })}
            </div>
          </div>
        </div>

        {/* Books per Year estimates */}
        <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.03] space-y-3 shadow-md">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-widest font-mono font-semibold">Calendar Horizon</span>
            <History size={16} className="text-[#5E81AC]" />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-neutral-100">
              {booksFinishedThisYear} Books
            </div>
            <div className="text-xs text-neutral-500 mt-1">
              Completed in {new Date().getFullYear()}
            </div>
          </div>
        </div>

        {/* Reading Time Estimates */}
        <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/[0.03] space-y-3 shadow-md">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-widest font-mono font-semibold">Time Estimate</span>
            <Hourglass size={16} className="text-neutral-400" />
          </div>
          <div>
            <div className="text-2xl font-serif font-bold text-neutral-100">
              ~{monthsEstimate} Months
            </div>
            <div className="text-xs text-neutral-500 mt-1">
              To complete your remaining <span className="font-mono text-neutral-300 font-semibold">{pagesRemaining.toLocaleString()}</span> pages
            </div>
          </div>
        </div>

      </div>

      {/* CORE GRAPHICAL SECTION: GRID WITH CUSTOM MINIMAL SVG CHARTS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mb-10">
        
        {/* Daily Pages Logged (8 cols) */}
        <div className="lg:col-span-8 p-6 rounded-2xl bg-[#161619] border border-white/[0.03] flex flex-col justify-between h-[360px] shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Chronological Reading Log</span>
            <h4 className="font-serif text-md font-medium text-neutral-200 mt-0.5">Pages Read (Last 10 Days)</h4>
          </div>

          {/* SVG Custom Bar Chart */}
          <div className="flex-1 w-full flex items-end justify-between gap-2.5 pt-6 pb-2">
            {chartData.map((dataPoint, idx) => {
              // Calculate relative height percentage
              const hPercent = Math.max(4, Math.round((dataPoint.value / maxChartVal) * 85));
              
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2.5 group">
                  {/* Floating Value Indicator */}
                  <span className="text-[10px] font-mono font-semibold text-neutral-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {dataPoint.value > 0 ? dataPoint.value : ''}
                  </span>
                  {/* Bar */}
                  <div 
                    className="w-full bg-white/[0.03] rounded-t-md hover:bg-neutral-300 transition-all duration-500 relative flex items-end overflow-hidden"
                    style={{ height: `${hPercent}%`, minHeight: '6px' }}
                  >
                    {/* Glow inside bar */}
                    {dataPoint.value > 0 && (
                      <div 
                        className="w-full absolute top-0 bottom-0 rounded-t-md" 
                        style={{ backgroundColor: settings.accentColor, opacity: 0.8 }}
                      />
                    )}
                  </div>
                  {/* Label */}
                  <span className="text-[9px] font-mono text-neutral-500 font-medium">
                    {dataPoint.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Favorite Taxonomies Bento Card (4 cols) */}
        <div className="lg:col-span-4 p-6 rounded-2xl bg-[#161619] border border-white/[0.03] flex flex-col justify-between h-[360px] shadow-[0_20px_40px_rgba(0,0,0,0.4)]">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Subject Distribution</span>
            <h4 className="font-serif text-md font-medium text-neutral-200 mt-0.5">Primary Taxonomy Fields</h4>
          </div>

          <div className="flex-1 flex flex-col justify-center space-y-4 pt-6">
            {sortedTagStats.length > 0 ? (
              sortedTagStats.map((tag, idx) => {
                const totalTaggedBooks = books.length;
                const percent = Math.round((tag.count / totalTaggedBooks) * 100);
                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-300 font-medium font-sans flex items-center gap-1.5">
                        <TagIcon size={12} className="text-neutral-500" />
                        {tag.name}
                      </span>
                      <span className="font-mono text-neutral-500 font-semibold">{tag.count} works ({percent}%)</span>
                    </div>
                    {/* Tiny visual bar */}
                    <div className="h-1 bg-white/[0.03] rounded-full overflow-hidden">
                      <div 
                        className="h-full rounded-full" 
                        style={{ 
                          width: `${percent}%`,
                          backgroundColor: settings.accentColor 
                        }}
                      />
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6">
                <p className="text-xs text-neutral-500 italic">No tags associated with your works yet.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* ADDITIONAL METADATA LISTS: PATH COMPLETION BAR */}
      <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-6 shadow-lg">
        <div>
          <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Systemic Alignment</span>
          <h4 className="font-serif text-md font-medium text-neutral-200 mt-0.5">Reading Path Milestones</h4>
        </div>

        {pathStats.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pathStats.map((path, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-serif font-medium text-neutral-200 truncate pr-4">{path.name}</span>
                  <span className="font-mono text-neutral-500 shrink-0 font-bold">{path.completed}/{path.total} finished ({path.percent}%)</span>
                </div>
                <div className="h-1.5 bg-white/[0.03] rounded-full overflow-hidden">
                  <div 
                    className="h-full rounded-full transition-all duration-1000"
                    style={{ 
                      width: `${path.percent}%`,
                      backgroundColor: path.percent === 100 ? '#F5F5F7' : settings.accentColor
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-neutral-500 italic">No reading path allocations. Link books to paths inside the library catalog.</p>
        )}
      </div>

    </div>
  );
};
