import TitleBar from "./components/TitleBar";

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { AppProvider, useApp } from './AppContext';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { Library } from './components/Library';
import { BookDetail } from './components/BookDetail';
import { TheSky } from './components/TheSky';
import { Statistics } from './components/Statistics';
import { ReadingCalculator } from './components/ReadingCalculator';
import { Settings } from './components/Settings';
import { IntroPage } from './components/IntroPage';
import { Calendar } from './components/Calendar';
import { getThemeColors } from './theme';
import { AnimatePresence, motion } from 'motion/react';

function MainAppContent() {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const { activeBookId, setActiveBookId, settings } = useApp();
  const [hasEntered, setHasEntered] = useState<boolean>(false);

  const theme = getThemeColors(settings.accentColor);

  const renderActiveTab = () => {
    // If we have an active book detail open, show it as an immersive full screen
    if (activeBookId) {
      return (
        <BookDetail 
          bookId={activeBookId} 
          onClose={() => setActiveBookId(null)} 
        />
      );
    }

    switch (currentTab) {
      case 'dashboard':
        return (
          <Dashboard 
            onNavigateToLibrary={() => setCurrentTab('library')}
            onNavigateToCalculator={() => setCurrentTab('calculator')}
            onNavigateToCalendar={() => setCurrentTab('calendar')}
          />
        );
      case 'library':
        return <Library />;
      case 'sky':
        return <TheSky />;
      case 'calendar':
        return <Calendar />;
      case 'statistics':
        return <Statistics />;
      case 'calculator':
        return <ReadingCalculator />;
      case 'settings':
        return <Settings />;
      default:
        return (
          <Dashboard 
            onNavigateToLibrary={() => setCurrentTab('library')}
            onNavigateToCalculator={() => setCurrentTab('calculator')}
            onNavigateToCalendar={() => setCurrentTab('calendar')}
          />
        );
    }
  };

  // Map font-size setting to visual classes
  const getFontSizeClass = () => {
    if (settings.fontSize === 'sm') return 'text-xs sm:text-sm';
    if (settings.fontSize === 'lg') return 'text-base sm:text-lg';
    return 'text-sm sm:text-base';
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
    <div className="fixed top-0 left-0 right-0 z-50">
      <TitleBar />
    </div>

    <div className={`flex-1 flex overflow-hidden pt-[40px] bg-[#0B0B0D] text-[#F5F5F7] ${getFontSizeClass()} font-sans antialiased selection:bg-amber-400/20`}>
      <AnimatePresence>
        {!hasEntered && (
          <motion.div
            key="intro-overlay"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.2, ease: [0.25, 1, 0.5, 1] }}
            className="fixed inset-0 z-50 overflow-hidden pointer-events-auto"
          >
            <IntroPage 
              onEnter={() => setHasEntered(true)} 
              accentColor={settings.accentColor} 
            />
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        :root {
          --theme-bg: ${theme.background};
          --theme-bg-rgb: ${theme.backgroundRgb};
          --theme-panel: ${theme.panel};
          --theme-panel-rgb: ${theme.panelRgb};
          --theme-panel-dark: ${theme.panelDark};
          --theme-panel-dark-rgb: ${theme.panelDarkRgb};
          --theme-sidebar: ${theme.sidebar};
          --theme-sidebar-rgb: ${theme.sidebarRgb};
          --theme-border: ${theme.border};
          --theme-accent: ${theme.accent};
          --theme-accent-rgb: ${theme.accentRgb};
          --theme-highlight: ${theme.highlight};
        }
        
        body {
          background-color: var(--theme-bg) !important;
        }
        
        /* Direct class overrides */
        .bg-\\[\\#0B0B0D\\] { background-color: var(--theme-panel) !important; }
        .bg-\\[\\#020204\\] { background-color: var(--theme-bg) !important; }
        .bg-\\[\\#010204\\] { background-color: var(--theme-bg) !important; }
        .bg-\\[\\#161619\\] { background-color: var(--theme-panel) !important; }
        .bg-\\[\\#121215\\] { background-color: var(--theme-panel-dark) !important; }
        .bg-\\[\\#0E0E11\\] { background-color: var(--theme-panel-dark) !important; }
        .bg-\\[\\#1C1C24\\] { background-color: var(--theme-panel-dark) !important; }
        .bg-neutral-950 { background-color: var(--theme-panel-dark) !important; }
        .bg-neutral-900 { background-color: var(--theme-panel) !important; }
        
        .bg-\\[\\#0B0B0D\\]\\/80 { background-color: rgba(var(--theme-panel-rgb), 0.8) !important; }
        .bg-\\[\\#0B0B0D\\]\\/90 { background-color: rgba(var(--theme-panel-rgb), 0.9) !important; }
        .bg-\\[\\#0B0B0D\\]\\/95 { background-color: rgba(var(--theme-sidebar-rgb), 0.95) !important; }
        .bg-\\[\\#161619\\]\\/50 { background-color: rgba(var(--theme-panel-rgb), 0.5) !important; }
        .bg-\\[\\#161619\\]\\/80 { background-color: rgba(var(--theme-panel-rgb), 0.8) !important; }
        .bg-neutral-900\\/60 { background-color: rgba(var(--theme-panel-dark-rgb), 0.6) !important; }
        
        .border-white\\/\\[0\\.05\\] { border-color: var(--theme-border) !important; }
        .border-white\\/\\[0\\.03\\] { border-color: var(--theme-border) !important; }
        .border-white\\/10 { border-color: var(--theme-border) !important; }
        .border-white\\/5 { border-color: var(--theme-border) !important; }
        .border-white\\/6 { border-color: var(--theme-border) !important; }
        .border-neutral-800 { border-color: var(--theme-border) !important; }
        .border-\\[\\#1C1C22\\] { border-color: var(--theme-border) !important; }
        .border-\\[\\#1F1F26\\] { border-color: var(--theme-border) !important; }
        .border-\\[\\#2C2C35\\] { border-color: var(--theme-border) !important; }
        
        /* Attribute-based fallback selectors for 100% CSS specificity and correctness */
        [class~="bg-[#0B0B0D]"] { background-color: var(--theme-panel) !important; }
        [class~="bg-[#020204]"] { background-color: var(--theme-bg) !important; }
        [class~="bg-[#010204]"] { background-color: var(--theme-bg) !important; }
        [class~="bg-[#161619]"] { background-color: var(--theme-panel) !important; }
        [class~="bg-[#121215]"] { background-color: var(--theme-panel-dark) !important; }
        [class~="bg-[#0E0E11]"] { background-color: var(--theme-panel-dark) !important; }
        [class~="bg-[#1C1C24]"] { background-color: var(--theme-panel-dark) !important; }
        
        [class*="bg-[#0B0B0D]/80"] { background-color: rgba(var(--theme-panel-rgb), 0.8) !important; }
        [class*="bg-[#0B0B0D]/90"] { background-color: rgba(var(--theme-panel-rgb), 0.9) !important; }
        [class*="bg-[#0B0B0D]/95"] { background-color: rgba(var(--theme-sidebar-rgb), 0.95) !important; }
        [class*="bg-[#161619]/50"] { background-color: rgba(var(--theme-panel-rgb), 0.5) !important; }
        [class*="bg-[#161619]/80"] { background-color: rgba(var(--theme-panel-rgb), 0.8) !important; }
        [class*="bg-[#161619]/80"] { background-color: rgba(var(--theme-panel-rgb), 0.8) !important; }
        
        [class*="border-white/[0.05]"] { border-color: var(--theme-border) !important; }
        [class*="border-white/[0.03]"] { border-color: var(--theme-border) !important; }
        [class*="border-white/10"] { border-color: var(--theme-border) !important; }
        [class*="border-white/5"] { border-color: var(--theme-border) !important; }
        [class*="border-white/6"] { border-color: var(--theme-border) !important; }
        [class*="border-[#1C1C22]"] { border-color: var(--theme-border) !important; }
        [class*="border-[#1F1F26]"] { border-color: var(--theme-border) !important; }
        [class*="border-[#2C2C35]"] { border-color: var(--theme-border) !important; }
        
        ::-webkit-scrollbar-track {
          background: var(--theme-bg) !important;
        }
        ::-webkit-scrollbar-thumb {
          background: var(--theme-panel-dark) !important;
          border: 1px solid var(--theme-border) !important;
        }
        ::-webkit-scrollbar-thumb:hover {
          background: rgba(var(--theme-accent-rgb), 0.25) !important;
        }
      `}</style>

      <div className="flex flex-1 h-full overflow-hidden">

      {/* Permanent Left Sidebar Navigation */}
      <Sidebar 
        currentTab={activeBookId ? 'library' : currentTab} 
        setCurrentTab={(tab) => {
          setActiveBookId(null);
          setCurrentTab(tab);
        }} 
      />

           {/* Main Workspace Frame */}
      <div className="flex-1 flex flex-col h-full overflow-hidden bg-[#0B0B0D]">
        {renderActiveTab()}
      </div>
    </div>
    </div>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
















