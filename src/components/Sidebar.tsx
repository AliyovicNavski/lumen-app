/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { useApp } from '../AppContext';
import {
  Compass,
  BookOpen,
  Moon,
  Calendar,
  BarChart3,
  Calculator,
  Settings as SettingsIcon,
  BookMarked
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  setCurrentTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setCurrentTab }) => {
  const { settings } = useApp();

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Compass },
    { id: 'library', label: 'Library', icon: BookOpen },
    { id: 'sky', label: 'The Sky', icon: Moon },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'statistics', label: 'Statistics', icon: BarChart3 },
    { id: 'calculator', label: 'Reading Calculator', icon: Calculator },
    { id: 'settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <div
      className="w-[260px] bg-[#0B0B0D]/95 border-r border-white/6 flex flex-col h-full shrink-0 select-none p-10 pb-6 justify-between"
      id="app-sidebar"
    >
      <div>
        {/* Title Header */}
        <div className="pb-12">
          <h1 
            className="font-serif text-2xl tracking-[1px] font-normal"
            style={{ color: settings.accentColor }}
          >
            Lumen
          </h1>
          <p className="text-[10px] uppercase tracking-[1.5px] font-mono text-neutral-500 mt-1">
            Private Library
          </p>
        </div>

        {/* Navigation menu */}
        <nav className="space-y-2 overflow-hidden">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                id={`sidebar-nav-${item.id}`}
                onClick={() => setCurrentTab(item.id)}
                className="w-full flex items-center gap-3.5 px-4 py-3 rounded-lg text-sm transition-all duration-300 relative group text-left cursor-pointer hover:bg-white/[0.03]"
                style={{
                  backgroundColor: isActive ? `${settings.accentColor}14` : 'transparent',
                  color: isActive ? settings.accentColor : '#9CA3AF',
                }}
              >
                <Icon
                  size={16}
                  className="transition-transform duration-300 group-hover:scale-105"
                  style={{
                    color: isActive ? settings.accentColor : '#8E8E93',
                  }}
                />
                <span className="font-sans font-normal tracking-[0.5px]">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Footer / Quote Section */}
      <div className="pt-6 border-t border-white/5 bg-transparent mt-auto">
        <div className="text-[11px] text-neutral-500 font-serif italic leading-relaxed text-center">
          "A room without books is like a body without a soul."
        </div>
        <div className="text-[9px] uppercase tracking-widest font-mono text-neutral-600 mt-2 text-center">
          — Cicero
        </div>
      </div>
    </div>
  );
};


