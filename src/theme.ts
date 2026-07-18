export interface ThemeColors {
  name: string;
  accent: string;
  accentRgb: string;
  background: string;
  backgroundRgb: string;
  panel: string;
  panelRgb: string;
  panelDark: string;
  panelDarkRgb: string;
  sidebar: string;
  sidebarRgb: string;
  border: string;
  highlight: string;
}

export const THEMES: Record<string, ThemeColors> = {
  '#D4AF37': {
    name: 'Celestial Gold',
    accent: '#D4AF37',
    accentRgb: '212, 175, 55',
    background: '#040406',
    backgroundRgb: '4, 4, 6',
    panel: '#0D0D12',
    panelRgb: '13, 13, 18',
    panelDark: '#060608',
    panelDarkRgb: '6, 6, 8',
    sidebar: '#09090C',
    sidebarRgb: '9, 9, 12',
    border: 'rgba(212, 175, 55, 0.08)',
    highlight: 'rgba(212, 175, 55, 0.2)',
  },
  '#C5A880': {
    name: 'Royal Amber',
    accent: '#C5A880',
    accentRgb: '197, 168, 128',
    background: '#080605',
    backgroundRgb: '8, 6, 5',
    panel: '#140F0D',
    panelRgb: '20, 15, 13',
    panelDark: '#0B0807',
    panelDarkRgb: '11, 8, 7',
    sidebar: '#0F0B09',
    sidebarRgb: '15, 11, 9',
    border: 'rgba(197, 168, 128, 0.08)',
    highlight: 'rgba(197, 168, 128, 0.2)',
  },
  '#839B84': {
    name: 'Forest Emerald',
    accent: '#839B84',
    accentRgb: '131, 155, 132',
    background: '#040605',
    backgroundRgb: '4, 6, 5',
    panel: '#0D110E',
    panelRgb: '13, 17, 14',
    panelDark: '#060907',
    panelDarkRgb: '6, 9, 7',
    sidebar: '#0A0D0B',
    sidebarRgb: '10, 13, 11',
    border: 'rgba(131, 155, 132, 0.08)',
    highlight: 'rgba(131, 155, 132, 0.2)',
  },
  '#5E81AC': {
    name: 'Arctic Aurora',
    accent: '#5E81AC',
    accentRgb: '94, 129, 172',
    background: '#04060A',
    backgroundRgb: '4, 6, 10',
    panel: '#0E121B',
    panelRgb: '14, 18, 27',
    panelDark: '#06080D',
    panelDarkRgb: '6, 8, 13',
    sidebar: '#0A0E15',
    sidebarRgb: '10, 14, 21',
    border: 'rgba(94, 129, 172, 0.08)',
    highlight: 'rgba(94, 129, 172, 0.2)',
  },
  '#A84D55': {
    name: 'Cabernet Red',
    accent: '#A84D55',
    accentRgb: '168, 77, 85',
    background: '#080304',
    backgroundRgb: '8, 3, 4',
    panel: '#150A0C',
    panelRgb: '21, 10, 12',
    panelDark: '#0B0405',
    panelDarkRgb: '11, 4, 5',
    sidebar: '#110608',
    sidebarRgb: '17, 6, 8',
    border: 'rgba(168, 77, 85, 0.08)',
    highlight: 'rgba(168, 77, 85, 0.2)',
  },
  '#E2E2E2': {
    name: 'Platinum Quartz',
    accent: '#E2E2E2',
    accentRgb: '226, 226, 226',
    background: '#070708',
    backgroundRgb: '7, 7, 8',
    panel: '#121215',
    panelRgb: '18, 18, 21',
    panelDark: '#0A0A0C',
    panelDarkRgb: '10, 10, 12',
    sidebar: '#0E0E10',
    sidebarRgb: '14, 14, 16',
    border: 'rgba(255, 255, 255, 0.06)',
    highlight: 'rgba(226, 226, 226, 0.15)',
  },
};

export const getThemeColors = (accentColor: string): ThemeColors => {
  return THEMES[accentColor] || THEMES['#D4AF37']; // Fallback to Celestial Gold
};
