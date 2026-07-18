/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { useApp } from '../AppContext';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getThemeColors } from '../theme';

export const Calendar: React.FC = () => {
  const { activities, settings } = useApp();

  // Default to 2026, which is the year of the mock/default data
  const [selectedYear, setSelectedYear] = useState<number>(2026);

  const months = [
    { name: 'January', short: 'JAN' },
    { name: 'February', short: 'FEB' },
    { name: 'March', short: 'MAR' },
    { name: 'April', short: 'APR' },
    { name: 'May', short: 'MAY' },
    { name: 'June', short: 'JUN' },
    { name: 'July', short: 'JUL' },
    { name: 'August', short: 'AUG' },
    { name: 'September', short: 'SEP' },
    { name: 'October', short: 'OCT' },
    { name: 'November', short: 'NOV' },
    { name: 'December', short: 'DEC' },
  ];

  const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const getFirstDayOfMonth = (year: number, month: number) => {
    return new Date(year, month, 1).getDay();
  };

  // Aggregate pages read by date string (YYYY-MM-DD)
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

  // Determine circle size based on pages read
  const getCircleSizeClass = (pages: number) => {
    if (pages === 0) return 0;
    return Math.min(50, 16 + (pages / 5) * 4);
  };

  // Handle year navigation
  const handlePrevYear = () => setSelectedYear(prev => prev - 1);
  const handleNextYear = () => setSelectedYear(prev => prev + 1);

  return (
    <div className="flex-1 p-8 overflow-y-auto" id="calendar-page">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
        <div>
          <h2 className="font-serif text-3xl font-medium tracking-wide text-neutral-100">
            Calendar
          </h2>
          <p className="text-sm text-neutral-400 mt-1.5 font-sans tracking-wide">
            Track your literary devotion across the months. Larger circles represent denser reading sessions.
          </p>
        </div>

        {/* Year Selector */}
        <div className="flex items-center gap-3 bg-[#161619] border border-white/[0.05] rounded-xl p-1.5 self-start">
          <button 
            onClick={handlePrevYear}
            className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-all cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-sm font-semibold font-mono px-2 text-neutral-200">
            {selectedYear}
          </span>
          <button 
            onClick={handleNextYear}
            className="p-1.5 rounded-lg hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 transition-all cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* 12 Months Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-8">
        {months.map((month, monthIdx) => {
          const totalDays = getDaysInMonth(selectedYear, monthIdx);
          const firstDay = getFirstDayOfMonth(selectedYear, monthIdx);
          
          // Generate padding empty cells for correct weekday offset
          const blanks = Array(firstDay).fill(null);
          const dayNumbers = Array.from({ length: totalDays }, (_, i) => i + 1);
          const gridCells = [...blanks, ...dayNumbers];

          // Calculate reading activity for the entire month to show a mini summary
          let monthTotalPages = 0;
          let monthActiveDays = 0;

          dayNumbers.forEach(day => {
            const dateStr = `${selectedYear}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const pages = activityMap[dateStr] || 0;
            if (pages > 0) {
              monthTotalPages += pages;
              monthActiveDays += 1;
            }
          });

          return (
            <div 
              key={monthIdx}
              className="p-6 rounded-3xl bg-[#161619] border border-white/[0.03] shadow-lg flex flex-col hover:border-white/[0.08] transition-all duration-300"
            >
              {/* Month Header */}
              <div className="flex justify-between items-baseline mb-4 pb-2.5 border-b border-white/[0.03]">
                <h4 className="font-serif text-md font-semibold tracking-wide text-neutral-100 uppercase">
                  {month.name}
                </h4>
                {monthTotalPages > 0 && (
                  <span className="text-[9px] font-mono text-neutral-400 bg-[#0B0B0D] px-2 py-0.5 rounded border border-white/[0.03]">
                    {monthTotalPages} pgs • {monthActiveDays} d
                  </span>
                )}
              </div>

              {/* Weekday Labels */}
              <div className="grid grid-cols-7 gap-1.5 mb-2 text-center">
                {weekdays.map((wd, i) => (
                  <span key={i} className="text-[10px] font-mono font-medium text-neutral-500">
                    {wd}
                  </span>
                ))}
              </div>

              {/* Day Cells Grid */}
              <div className="grid grid-cols-7 gap-x-1.5 gap-y-2.5 justify-items-center relative">
                {gridCells.map((day, cellIdx) => {
                  if (day === null) {
                    return <div key={`blank-${cellIdx}`} className="w-8 h-8" />;
                  }

                  const dateStr = `${selectedYear}-${String(monthIdx + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                  const pagesRead = activityMap[dateStr] || 0;
                  const hasRead = pagesRead > 0;
                  const circleSize = getCircleSizeClass(pagesRead);

                  return (
                    <div
                      key={`day-${day}`}
                      className="relative w-8 h-8 flex items-center justify-center cursor-default group overflow-visible"
                    >
                      {/* Density Circle centered under/around the number */}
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

                      {/* Day number */}
                      <span 
                        className={`text-xs font-mono font-medium relative z-10 transition-colors ${
                          hasRead 
                            ? 'text-neutral-100 font-semibold' 
                            : 'text-neutral-400 group-hover:text-neutral-200'
                        }`}
                      >
                        {day}
                      </span>

                      {/* Pure CSS Tooltip with absolute positioning & pointer-events-none to prevent layout jitter */}
                      {hasRead && (
                        <div className="absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 bg-neutral-950/95 border border-white/10 text-neutral-100 px-2.5 py-1 rounded shadow-lg text-[10px] font-mono whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-150 pointer-events-none z-50">
                          {pagesRead} pages read
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
