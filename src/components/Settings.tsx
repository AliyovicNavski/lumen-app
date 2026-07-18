/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef } from 'react';
import { useApp } from '../AppContext';
import { 
  Settings as SettingsIcon, 
  Download, 
  Upload, 
  Palette, 
  Sparkles, 
  Goal, 
  BookOpen, 
  FileJson, 
  FileText, 
  Check, 
  Folder 
} from 'lucide-react';

export const Settings: React.FC = () => {
  const { settings, updateSettings, exportData, importData } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // States
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const ACCENT_COLORS = [
    { name: 'Celestial Gold', value: '#D4AF37' },
    { name: 'Royal Amber', value: '#C5A880' },
    { name: 'Forest Emerald', value: '#839B84' },
    { name: 'Arctic Aurora', value: '#5E81AC' },
    { name: 'Cabernet Red', value: '#A84D55' },
    { name: 'Platinum Quartz', value: '#E2E2E2' },
  ];

  const handleAccentChange = (hex: string) => {
    updateSettings({ accentColor: hex });
    showNotification('Accent color adjusted');
  };

  const showNotification = (msg: string, isError = false) => {
    if (isError) {
      setErrorMsg(msg);
      setTimeout(() => setErrorMsg(null), 4000);
    } else {
      setSuccessMsg(msg);
      setTimeout(() => setSuccessMsg(null), 4000);
    }
  };

  // EXPORT JSON UTILITY
  const handleExportJSON = () => {
    const data = exportData();
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lumen_backup_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification('JSON Backup exported successfully');
  };

  // EXPORT CSV UTILITY
  const handleExportCSV = () => {
    const { books } = exportData();
    const csvRows = [
      ['Book Title', 'Author', 'Pages Read', 'Total Pages', 'Completion %', 'Status', 'Date Started', 'Date Finished', 'Rating', 'Tags'].join(','),
    ];

    books.forEach((b) => {
      const row = [
        `"${b.title.replace(/"/g, '""')}"`,
        `"${b.author.replace(/"/g, '""')}"`,
        b.pagesRead,
        b.totalPages,
        Math.round((b.pagesRead / b.totalPages) * 100),
        b.status,
        b.dateStarted || '',
        b.dateFinished || '',
        b.rating || '',
        `"${b.tags.join(', ')}"`
      ];
      csvRows.push(row.join(','));
    });

    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lumen_catalog_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification('CSV Catalog exported successfully');
  };

  // EXPORT MARKDOWN BOOKLET (Obsidian Notes Export)
  const handleExportMarkdown = () => {
    const { books } = exportData();
    let mdContent = `# Lumen — Intellectual Archive\n\nGenerated on: ${new Date().toLocaleDateString()}\n\n`;

    books.forEach((b) => {
      mdContent += `## ${b.title}\n`;
      mdContent += `**Author:** ${b.author}  \n`;
      mdContent += `**Status:** ${b.status} (${b.pagesRead}/${b.totalPages} pages read)  \n`;
      if (b.rating) mdContent += `**Personal Assessment:** ${'★'.repeat(b.rating)}${'☆'.repeat(5 - b.rating)}  \n`;
      if (b.dateStarted) mdContent += `**Date Started:** ${b.dateStarted}  \n`;
      if (b.dateFinished) mdContent += `**Date Finished:** ${b.dateFinished}  \n`;
      if (b.tags && b.tags.length > 0) mdContent += `**Tags:** ${b.tags.join(', ')}  \n`;
      mdContent += `\n`;

      if (b.quotes && b.quotes.length > 0) {
        mdContent += `### Favorite Marginalia & Quotes\n`;
        b.quotes.forEach((q) => {
          mdContent += `> "${q}"\n\n`;
        });
      }

      if (b.notes) {
        mdContent += `### Reflective Journal Notes\n\n${b.notes}\n\n`;
      }

      mdContent += `---\n\n`;
    });

    const blob = new Blob([mdContent], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `lumen_diary_${new Date().toISOString().split('T')[0]}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotification('Markdown Notes booklet exported successfully');
  };

  // IMPORT JSON UTILITY
  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const contents = event.target?.result as string;
      const success = importData(contents);
      if (success) {
        showNotification('Backup imported successfully! All records loaded.');
      } else {
        showNotification('Import failed: Invalid file structure.', true);
      }
    };
    reader.readAsText(file);
    // Reset file input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex-1 p-8 overflow-y-auto animate-fade-in" id="settings-page">
      {/* Header */}
      <div className="mb-10">
        <h2 className="font-serif text-3xl font-medium tracking-wide text-neutral-100">
          Personal Settings
        </h2>
        <p className="text-sm text-neutral-400 mt-1 font-sans">
          Configure visual parameters, daily pacing goals, and manage your local data archives.
        </p>
      </div>

      {/* Notifications overlay */}
      {(successMsg || errorMsg) && (
        <div className="fixed bottom-6 right-6 z-50 animate-bounce">
          <div className={`px-4 py-3 rounded-xl border flex items-center gap-3 shadow-2xl ${
            errorMsg ? 'bg-red-950 border-red-500/20 text-red-300' : 'bg-neutral-900 border-neutral-800 text-neutral-200'
          }`}>
            <Check size={16} style={{ color: errorMsg ? '#F87171' : settings.accentColor }} />
            <span className="text-xs font-semibold tracking-wide">{successMsg || errorMsg}</span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* LEFT CONFIGURATION GRID (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Accent Color Palettes */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-4 shadow-lg">
            <h4 className="font-serif text-md font-medium text-neutral-200 flex items-center gap-2">
              <Palette size={16} style={{ color: settings.accentColor }} />
              Visual Accent Palette
            </h4>
            <p className="text-xs text-neutral-500">
              Select an elegant high-contrast tone inspired by historical monographs to serve as your dashboard highlight.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 pt-2">
              {ACCENT_COLORS.map((color) => {
                const isActive = settings.accentColor === color.value;
                return (
                  <button
                    key={color.value}
                    onClick={() => handleAccentChange(color.value)}
                    className="p-3 rounded-xl border text-left transition-all flex items-center justify-between group cursor-pointer"
                    style={{ 
                      backgroundColor: '#0B0B0D',
                      borderColor: isActive ? color.value : 'rgba(255,255,255,0.05)',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: color.value }} />
                      <span className="text-xs text-neutral-300 font-sans group-hover:text-neutral-100 transition-colors">
                        {color.name}
                      </span>
                    </div>
                    {isActive && (
                      <Check size={12} style={{ color: color.value }} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sizing & Schedulers Goals */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-6 shadow-lg">
            <h4 className="font-serif text-md font-medium text-neutral-200 flex items-center gap-2">
              <Goal size={16} style={{ color: settings.accentColor }} />
              Reading Habit Allocations
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              
              {/* Daily reading goal */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Daily Page Target</label>
                <input
                  type="number"
                  min="5"
                  max="500"
                  value={settings.dailyReadingGoal}
                  onChange={(e) => updateSettings({ dailyReadingGoal: parseInt(e.target.value, 10) || 30 })}
                  className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-xl px-4 py-2.5 text-xs text-neutral-200 focus:outline-none focus:border-neutral-500 font-mono"
                />
              </div>

              {/* Default Library View */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Default Library View</label>
                <div className="flex bg-[#0B0B0D] p-1 rounded-xl border border-white/[0.05] h-10 select-none">
                  <button
                    onClick={() => updateSettings({ defaultLibraryView: 'grid' })}
                    className="flex-1 py-1 text-xs rounded-lg font-semibold tracking-wide transition-all cursor-pointer"
                    style={{
                      backgroundColor: settings.defaultLibraryView === 'grid' ? 'rgba(255,255,255,0.05)' : 'transparent',
                      color: settings.defaultLibraryView === 'grid' ? settings.accentColor : '#8E8E93',
                    }}
                  >
                    Grid Shelf
                  </button>
                  <button
                    onClick={() => updateSettings({ defaultLibraryView: 'list' })}
                    className="flex-1 py-1 text-xs rounded-lg font-semibold tracking-wide transition-all cursor-pointer"
                    style={{
                      backgroundColor: settings.defaultLibraryView === 'list' ? 'rgba(255,255,255,0.05)' : 'transparent',
                      color: settings.defaultLibraryView === 'list' ? settings.accentColor : '#8E8E93',
                    }}
                  >
                    Compact List
                  </button>
                </div>
              </div>

            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-white/[0.05]">
              
              {/* Font Size preferences */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Typography Base Sizing</label>
                <select
                  value={settings.fontSize}
                  onChange={(e) => updateSettings({ fontSize: e.target.value as any })}
                  className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-xl px-4 py-2.5 text-xs text-neutral-300 focus:outline-none focus:border-neutral-500 cursor-pointer"
                >
                  <option value="sm">Small / Dense (13px)</option>
                  <option value="base">Standard / Comfortable (14px)</option>
                  <option value="lg">Large / Accessible (16px)</option>
                </select>
              </div>

              {/* Animation preferences */}
              <div className="space-y-1.5">
                <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Animation Intensity</label>
                <select
                  value={settings.animationIntensity}
                  onChange={(e) => updateSettings({ animationIntensity: e.target.value as any })}
                  className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-xl px-4 py-2.5 text-xs text-neutral-300 focus:outline-none focus:border-neutral-500 cursor-pointer"
                >
                  <option value="none">Static (No Motion)</option>
                  <option value="subtle">Subtle (Elegant fades)</option>
                  <option value="full">Full transitions</option>
                </select>
              </div>

            </div>

            {/* Simulated backup path */}
            <div className="space-y-1.5 pt-4 border-t border-white/[0.05]">
              <label className="text-xs font-mono uppercase tracking-widest text-neutral-500 font-semibold block">Backups Directory Target</label>
              <div className="relative">
                <Folder className="absolute left-3.5 top-3 text-neutral-500" size={15} />
                <input
                  type="text"
                  value={settings.backupLocation}
                  onChange={(e) => updateSettings({ backupLocation: e.target.value })}
                  placeholder="e.g. ~/LumenBackups"
                  className="w-full bg-[#0B0B0D] border border-white/[0.05] rounded-xl pl-10 pr-4 py-2.5 text-xs text-neutral-200 focus:outline-none"
                />
              </div>
            </div>

          </div>

        </div>

        {/* RIGHT DATA MANAGEMENT UTILITIES (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* Backup exports / imports bento box */}
          <div className="p-6 rounded-2xl bg-[#161619] border border-white/[0.03] space-y-6 shadow-lg">
            <div>
              <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold">Offline Sovereignty</span>
              <h4 className="font-serif text-md font-medium text-neutral-200 mt-0.5">Data Management</h4>
              <p className="text-xs text-neutral-500 mt-1.5 font-sans leading-normal">
                Everything is stored 100% locally. Take full custody of your notes, lists, and histories. No cloud servers are involved.
              </p>
            </div>

            {/* Export buttons */}
            <div className="space-y-3">
              <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold block">Export Formats</span>
              
              {/* Export JSON */}
              <button
                onClick={handleExportJSON}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#0B0B0D] border border-white/[0.05] hover:border-neutral-700 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <FileJson size={16} className="text-neutral-500" />
                  <span className="text-xs text-neutral-300 font-sans group-hover:text-neutral-100 transition-colors">Export Full JSON Database</span>
                </div>
                <Download size={14} className="text-neutral-500" />
              </button>

              {/* Export CSV */}
              <button
                onClick={handleExportCSV}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#0B0B0D] border border-white/[0.05] hover:border-neutral-700 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <BookOpen size={16} className="text-neutral-500" />
                  <span className="text-xs text-neutral-300 font-sans group-hover:text-neutral-100 transition-colors">Export CSV Work Catalog</span>
                </div>
                <Download size={14} className="text-neutral-500" />
              </button>

              {/* Export MD */}
              <button
                onClick={handleExportMarkdown}
                className="w-full flex items-center justify-between p-3 rounded-xl bg-[#0B0B0D] border border-white/[0.05] hover:border-neutral-700 transition-colors cursor-pointer group"
              >
                <div className="flex items-center gap-3">
                  <FileText size={16} className="text-neutral-500" />
                  <span className="text-xs text-neutral-300 font-sans group-hover:text-neutral-100 transition-colors">Export Markdown Journal Booklet</span>
                </div>
                <Download size={14} className="text-neutral-500" />
              </button>
            </div>

            {/* Import backups button */}
            <div className="pt-5 border-t border-white/[0.05] space-y-3">
              <span className="text-[10px] uppercase tracking-widest font-mono text-neutral-500 font-semibold block">Restore backups</span>
              <p className="text-[11px] text-neutral-500 leading-normal">
                Upload a previously saved JSON database to restore all paths, tags, shelf books, and reading diaries instantly.
              </p>
              
              <input
                type="file"
                ref={fileInputRef}
                accept=".json"
                onChange={handleImportJSON}
                className="hidden"
              />

              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-2.5 rounded-xl border border-white/[0.05] hover:border-neutral-700 hover:bg-[#0B0B0D] transition-all text-xs font-semibold tracking-wide text-neutral-300 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Upload size={14} style={{ color: settings.accentColor }} />
                Upload Backup File (.json)
              </button>
            </div>

          </div>

        </div>

      </div>
    </div>
  );
};
