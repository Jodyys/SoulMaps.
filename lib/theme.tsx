import { createContext, useContext, useState, type ReactNode } from 'react';

export type ThemeId = 'teal' | 'purple' | 'dark';

export type ThemePalette = {
  id: ThemeId;
  label: string;
  cardRadius: number;
  ink: string;
  secondary: string;
  muted: string;
  teal: string;
  tealAccent: string;
  tealBright: string;
  deep: string;
  line: string;
  lineStrong: string;
  canvas: string;
  soft: string;
  white: string;
  pureWhite: string;
  coral: string;
  coralSoft: string;
  mint: string;
  live: string;
  offline: string;
  journeyLine: string;
};

export const THEMES: Record<ThemeId, ThemePalette> = {
  teal: {
    id: 'teal',
    label: 'Clean Teal',
    cardRadius: 18,
    ink: '#111315',
    secondary: '#4B5563',
    muted: '#59606B',
    teal: '#0B746A',
    tealAccent: '#0D9488',
    tealBright: '#14B8A6',
    deep: '#085E56',
    line: '#ECEEF0',
    lineStrong: '#D8DCE0',
    canvas: '#F6F7F8',
    soft: '#EEF0F2',
    white: '#FFFFFF',
    pureWhite: '#FFFFFF',
    coral: '#B42D20',
    coralSoft: '#FDECE9',
    mint: '#E6F7F5',
    live: '#14B8A6',
    offline: '#B0B7C0',
    journeyLine: '#D8DCE0',
  },
  purple: {
    id: 'purple',
    label: 'Plush Violet',
    cardRadius: 24,
    ink: '#1E1633',
    secondary: '#52476B',
    muted: '#73688C',
    teal: '#6D28D9',
    tealAccent: '#7C3AED',
    tealBright: '#8B5CF6',
    deep: '#5B21B6',
    line: '#EAE4F5',
    lineStrong: '#D9CEF0',
    canvas: '#F6F3FB',
    soft: '#EFEBF7',
    white: '#FFFFFF',
    pureWhite: '#FFFFFF',
    coral: '#DC2626',
    coralSoft: '#FEE2E2',
    mint: '#EDE9FE',
    live: '#16A34A',
    offline: '#AEA4C4',
    journeyLine: '#D9CEF0',
  },
  dark: {
    id: 'dark',
    label: 'Midnight',
    cardRadius: 16,
    ink: '#F3F5F7',
    secondary: '#B4BDC6',
    muted: '#8B95A1',
    teal: '#14B8A6',
    tealAccent: '#2DD4BF',
    tealBright: '#5EEAD4',
    deep: '#0D9488',
    line: '#232A31',
    lineStrong: '#323B45',
    canvas: '#0E1114',
    soft: '#1C2228',
    white: '#161B22',
    pureWhite: '#FFFFFF',
    coral: '#F87171',
    coralSoft: '#2E1A1C',
    mint: '#122928',
    live: '#2DD4BF',
    offline: '#525C66',
    journeyLine: '#2B333C',
  },
};

const THEME_KEY = 'soulmaps-theme';

type ThemeContextValue = {
  themeId: ThemeId;
  theme: ThemePalette;
  setThemeId: (next: ThemeId) => void;
};

const ThemeContext = createContext<ThemeContextValue>({
  themeId: 'teal',
  theme: THEMES.teal,
  setThemeId: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeIdState] = useState<ThemeId>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === 'purple' || saved === 'dark' ? saved : 'teal';
  });

  function setThemeId(next: ThemeId) {
    setThemeIdState(next);
    localStorage.setItem(THEME_KEY, next);
  }

  return <ThemeContext.Provider value={{ themeId, theme: THEMES[themeId], setThemeId }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
