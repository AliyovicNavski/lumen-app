/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useApp } from '../AppContext';
import { Calculator, Hourglass, HelpCircle, Flame, ArrowRight, Gauge, ChevronDown, ChevronUp } from 'lucide-react';

export const ReadingCalculator: React.FC = () => {
  const { books, activities, settings } = useApp();

  // Basic stats
  const totalPagesRead = books.reduce((sum, b) => sum + b.pagesRead, 0);
  const totalPages = books.reduce((sum, b) => sum + b.totalPages, 0);
  const pagesRemaining = Math.max(0, totalPages - totalPagesRead);

  // Current average pages per day from activities
  const uniqueDays = new Set(activities.map(a => a.date)).size;
  const totalLoggedPages = activities.reduce((sum, a) => sum + a.pagesReadDelta, 0);
  const currentSpeed = uniqueDays > 0 ? Math.round(totalLoggedPages / uniqueDays) : 15; // default 15 pages fallback

  // Simulator State
  const [simulatedSpeed, setSimulatedSpeed] = useState<number>(currentSpeed);
  const [isSimulatorCollapsed, setIsSimulatorCollapsed] = useState<boolean>(false);

  // Sync simulated speed with current speed when loaded
  useEffect(() => {
    if (currentSpeed > 0) {
      setSimulatedSpeed(currentSpeed);
    }
  }, [currentSpeed]);

  // Calculations for static goals
  const getPagesPerDayForYears = (years: number): number => {
    if (pagesRemaining <= 0) return 0;
    const days = years * 365;
    return Math.max(1, Math.ceil(pagesRemaining / days));
  };

  const getEstimatedCompletionDate = (speed: number): string => {
    if (pagesRemaining <= 0) return 'Shelf Completed';
    if (speed <= 0) return 'Never (Speed is 0)';
    
    const days = Math.ceil(pagesRemaining / speed);
    const estDate = new Date();
    estDate.setDate(estDate.getDate() + days);
    
    return estDate.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getDaysSaved = (): number => {
    if (pagesRemaining <= 0) return 0;
    if (currentSpeed <= 0 || simulatedSpeed <= 0) return 0;
    const currentDays = Math.ceil(pagesRemaining / currentSpeed);
    const simulatedDays = Math.ceil(pagesRemaining / simulatedSpeed);
    return Math.max(0, currentDays - simulatedDays);
  };

  const pagesPerDay1Year = getPagesPerDayForYears(1);
  const pagesPerDay2Years = getPagesPerDayForYears(2);
  const pagesPerDay3Years = getPagesPerDayForYears(3);
  const pagesPerDay5Years = getPagesPerDayForYears(5);

  const currentEstDate = getEstimatedCompletionDate(currentSpeed);
  const simulatedEstDate = getEstimatedCompletionDate(simulatedSpeed);
  const daysSaved = getDaysSaved();

  return (
    <div className="flex-1 p-8 overflow-y-auto" id="calculator-page">
      {/* Header */}
      <div className="mb-10">
        <h2 className="font-serif text-3xl font-medium tracking-wide text-neutral-100">
          Reading Calculator
        </h2>
        <p className="text-sm text-neutral-400 mt-1 font-sans">
          Simulate schedules and understand your intellectual commitment velocity.
        </p>
      </div>

      {/* HORIZON SUMMARY CARD */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-[#14141A] to-[#0D0D10] border border-[#1F1F26] mb-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Your Active Lifespan Shelf</span>
          <h3 className="font-serif text-xl font-medium text-neutral-200 mt-0.5">Remaining Shelf Workload</h3>
          <div className="flex items-baseline gap-2 mt-2">
            <span className="text-3xl font-serif font-bold text-[#F5F5F7]">{pagesRemaining.toLocaleString()}</span>
            <span className="text-xs text-neutral-400">pages remaining to read</span>
          </div>
        </div>

        {/* Current reading velocity info */}
        <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] flex items-center gap-4 shrink-0">
          <div className="p-2 bg-[#161619] rounded-lg text-[#F5F5F7]">
            <Gauge size={18} style={{ color: settings.accentColor }} />
          </div>
          <div>
            <div className="text-[9px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Current Pace</div>
            <div className="text-md font-serif font-semibold text-neutral-200">
              {currentSpeed} pages / day
            </div>
          </div>
        </div>
      </div>

      {/* TWO BOXES COLUMN: CORE VELOCITY BREAKDOWN & REAL-TIME SIMULATOR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Core Quotas (5 cols) */}
        <div className="lg:col-span-5 p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-6 shadow-lg">
          <div>
            <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Target Schedules</span>
            <h4 className="font-serif text-md font-medium text-neutral-200 mt-0.5">Required Daily Page Quotas</h4>
          </div>

          {pagesRemaining > 0 ? (
            <div className="space-y-4">
              {/* 1 Year */}
              <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] flex items-center justify-between">
                <div>
                  <span className="text-xs text-neutral-400 font-sans block">Finish in 1 Year</span>
                  <span className="text-[10px] text-neutral-500 font-mono">Completed by {getEstimatedCompletionDate(pagesRemaining / 365)}</span>
                </div>
                <div className="text-right">
                  <span className="font-serif font-bold text-neutral-200 text-lg">{pagesPerDay1Year}</span>
                  <span className="text-[10px] text-neutral-500 font-mono block">pages / day</span>
                </div>
              </div>

              {/* 2 Years */}
              <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] flex items-center justify-between">
                <div>
                  <span className="text-xs text-neutral-400 font-sans block">Finish in 2 Years</span>
                  <span className="text-[10px] text-neutral-500 font-mono">Completed by {getEstimatedCompletionDate(pagesRemaining / 730)}</span>
                </div>
                <div className="text-right">
                  <span className="font-serif font-bold text-neutral-200 text-lg">{pagesPerDay2Years}</span>
                  <span className="text-[10px] text-neutral-500 font-mono block">pages / day</span>
                </div>
              </div>

              {/* 3 Years */}
              <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] flex items-center justify-between">
                <div>
                  <span className="text-xs text-neutral-400 font-sans block">Finish in 3 Years</span>
                  <span className="text-[10px] text-neutral-500 font-mono">Completed by {getEstimatedCompletionDate(pagesRemaining / 1095)}</span>
                </div>
                <div className="text-right">
                  <span className="font-serif font-bold text-neutral-200 text-lg">{pagesPerDay3Years}</span>
                  <span className="text-[10px] text-neutral-500 font-mono block">pages / day</span>
                </div>
              </div>

              {/* 5 Years */}
              <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] flex items-center justify-between">
                <div>
                  <span className="text-xs text-neutral-400 font-sans block">Finish in 5 Years</span>
                  <span className="text-[10px] text-neutral-500 font-mono">Completed by {getEstimatedCompletionDate(pagesRemaining / 1825)}</span>
                </div>
                <div className="text-right">
                  <span className="font-serif font-bold text-neutral-200 text-lg">{pagesPerDay5Years}</span>
                  <span className="text-[10px] text-neutral-500 font-mono block">pages / day</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-10">
              <p className="text-xs text-neutral-500 italic">Shelf is fully read. Congratulations!</p>
            </div>
          )}
        </div>

        {/* Dynamic Simulator (7 cols) */}
        <div className={`lg:col-span-7 p-6 rounded-2xl bg-[#161619] border border-white/[0.03] flex flex-col justify-between transition-all duration-300 shadow-[0_20px_40px_rgba(0,0,0,0.4)] ${isSimulatorCollapsed ? 'min-h-0' : 'min-h-[430px]'}`}>
          <div 
            className="flex justify-between items-start cursor-pointer select-none"
            onClick={() => setIsSimulatorCollapsed(!isSimulatorCollapsed)}
          >
            <div>
              <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Commitment Velocity Simulator</span>
              <h4 className="font-serif text-md font-medium text-neutral-200 mt-0.5">Interactive Speed Adjustments</h4>
              <p className="text-xs text-neutral-400 font-sans mt-2">
                Drag the slider to adjust your daily reading goals and see how much faster you will finish your remaining literature list.
              </p>
            </div>
            <button className="p-1 hover:bg-white/[0.05] rounded-lg transition-colors text-neutral-400 hover:text-white shrink-0 focus:outline-none">
              {isSimulatorCollapsed ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
          </div>

          {!isSimulatorCollapsed && (
            pagesRemaining > 0 ? (
              <div className="flex-1 flex flex-col justify-center space-y-8 py-6 animate-fade-in">
                
                {/* Slider controls */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-neutral-500 font-mono">Simulated Speed:</span>
                    <span className="font-serif font-bold text-neutral-200 text-lg flex items-center gap-1.5">
                      {simulatedSpeed} pages / day
                    </span>
                  </div>
                  <input
                    type="range"
                    min="5"
                    max="120"
                    step="5"
                    value={simulatedSpeed}
                    onChange={(e) => setSimulatedSpeed(parseInt(e.target.value, 10))}
                    className="w-full accent-gold h-1.5 bg-white/[0.03] rounded-full cursor-pointer"
                    style={{ accentColor: settings.accentColor }}
                  />
                  <div className="flex justify-between text-[9px] text-neutral-600 font-mono">
                    <span>5 pgs / day</span>
                    <span>120 pgs / day</span>
                  </div>
                </div>

                {/* Outputs comparison */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Current estimate */}
                  <div className="p-4 rounded-xl bg-[#0B0B0D] border border-white/[0.05] space-y-1">
                    <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500">Current Projected Date</span>
                    <p className="text-xs text-neutral-400 font-sans">at {currentSpeed} pages/day:</p>
                    <p className="font-serif text-sm font-semibold text-neutral-300 mt-1">{currentEstDate}</p>
                  </div>

                  {/* Simulated estimate */}
                  <div 
                    className="p-4 rounded-xl border space-y-1 transition-all duration-300 bg-[#0B0B0D]"
                    style={{ borderColor: simulatedSpeed !== currentSpeed ? `${settings.accentColor}40` : 'rgba(255,255,255,0.05)' }}
                  >
                    <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500">Simulated Completion Date</span>
                    <p className="text-xs text-neutral-400 font-sans">at {simulatedSpeed} pages/day:</p>
                    <p className="font-serif text-sm font-semibold mt-1" style={{ color: settings.accentColor }}>{simulatedEstDate}</p>
                  </div>

                </div>

                {/* Feedback banner */}
                {simulatedSpeed > currentSpeed && daysSaved > 0 && (
                  <div 
                    className="p-4 rounded-xl border flex items-center gap-3.5"
                    style={{ 
                      backgroundColor: `${settings.accentColor}06`, 
                      borderColor: `${settings.accentColor}18` 
                    }}
                  >
                    <div className="p-2 rounded-lg bg-[#0B0B0D] text-neutral-300 flex items-center justify-center border border-white/[0.05]">
                      <Flame size={14} style={{ color: settings.accentColor }} />
                    </div>
                    <div>
                      <span className="text-xs text-neutral-300 font-sans block leading-normal">
                        By increasing your daily reading to <span className="font-semibold text-neutral-100 font-mono">{simulatedSpeed} pgs/day</span>, you will finish your current bookshelf <span className="font-bold text-neutral-100 font-mono">{daysSaved} days</span> sooner!
                      </span>
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="text-center py-10">
                <p className="text-xs text-neutral-500 italic">Add books to your library to simulate schedules.</p>
              </div>
            )
          )}

          <div className="pt-4 border-t border-white/[0.05] text-center text-[10px] font-mono text-neutral-600 uppercase tracking-widest">
            Slow, deliberate pacing maximizes structural comprehension.
          </div>
        </div>

      </div>
    </div>
  );
};
