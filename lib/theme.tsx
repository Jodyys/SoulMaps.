import { createContext, useContext, useState, type ReactNode } from 'react';

export type ThemeId = 'teal' | 'dark' | 'playful' | 'purple' | 'bento';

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
  bento: {
    id: 'bento',
    label: 'Soft Paper',
    cardRadius: 12,
    ink: '#1C1917',
    secondary: '#57534E',
    muted: '#78716C',
    teal: '#0F766E',
    tealAccent: '#14B8A6',
    tealBright: '#2DD4BF',
    deep: '#115E59',
    line: '#E7E5E4',
    lineStrong: '#D6D3D1',
    canvas: '#FAF8F5',
    soft: '#F2EFE9',
    white: '#FFFFFF',
    pureWhite: '#FFFFFF',
    coral: '#B42D20',
    coralSoft: '#FDECE9',
    mint: '#E7F5F2',
    live: '#16A34A',
    offline: '#A8A29E',
    journeyLine: '#D6D3D1',
  },
  dark: {
    id: 'dark',
    label: 'Dark Midnight',
    cardRadius: 18,
    ink: '#F3F6F8',
    secondary: '#A5B2BC',
    muted: '#7E8C97',
    teal: '#14B8A6',
    tealAccent: '#2DD4BF',
    tealBright: '#5EEAD4',
    deep: '#0D9488',
    line: '#232D36',
    lineStrong: '#303D49',
    canvas: '#0E1318',
    soft: '#182129',
    white: '#141B22',
    pureWhite: '#FFFFFF',
    coral: '#F87171',
    coralSoft: '#2E1A1C',
    mint: '#112B29',
    live: '#2DD4BF',
    offline: '#52606B',
    journeyLine: '#303D49',
  },
  playful: {
    id: 'playful',
    label: 'Playful Bump',
    cardRadius: 24,
    ink: '#1E1A18',
    secondary: '#5D524C',
    muted: '#877971',
    teal: '#EA580C',
    tealAccent: '#F97316',
    tealBright: '#FB923C',
    deep: '#C2410C',
    line: '#F3E5D8',
    lineStrong: '#E6CFC0',
    canvas: '#FFF8F1',
    soft: '#FCEEE2',
    white: '#FFFFFF',
    pureWhite: '#FFFFFF',
    coral: '#E11D48',
    coralSoft: '#FFE4E6',
    mint: '#FFEDD5',
    live: '#16A34A',
    offline: '#B5A79E',
    journeyLine: '#E6CFC0',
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
    return saved === 'dark' || saved === 'playful' || saved === 'purple' || saved === 'bento' ? saved : 'teal';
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
