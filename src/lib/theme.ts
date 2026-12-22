export type ThemeMode = 'dark' | 'light';

export type AccentThemeId = 'crimson' | 'royal' | 'lagoon' | 'amber' | 'cobalt';

export type BackgroundGradientId =
  | 'theme'
  | 'noir'
  | 'teal-black'
  | 'aurora'
  | 'sunset'
  | 'midnight'
  | 'synthwave'
  | 'forest';

export interface ThemePalette {
  id: AccentThemeId;
  label: string;
  swatch: string;
  primaryRgb: string;
  deepRgb: string;
  accentHexDark: string;
  accentHexLight: string;
  btnMidRgb: string;
  particleRgb: string;
}

export interface BackgroundGradientPreset {
  id: BackgroundGradientId;
  label: string;
  swatch: string;
  darkGradient: string;
  lightGradient: string;
  cloudARgb?: string;
  cloudBRgb?: string;
  cloudCRgb?: string;
  particleRgbDark?: string;
  particleRgbLight?: string;
}

export const THEME_PALETTES: ThemePalette[] = [
  {
    id: 'crimson',
    label: 'Crimson',
    swatch: '#98434B',
    primaryRgb: '152, 67, 75',
    btnMidRgb: '99, 47, 57',
    deepRgb: '73, 35, 43',
    accentHexDark: '#D69A85',
    accentHexLight: '#983B44',
    particleRgb: '214, 154, 133',
  },
  {
    id: 'royal',
    label: 'Royal',
    swatch: '#7C3AED',
    primaryRgb: '124, 58, 237',
    btnMidRgb: '91, 33, 182',
    deepRgb: '59, 22, 118',
    accentHexDark: '#C4B5FD',
    accentHexLight: '#6D28D9',
    particleRgb: '196, 181, 253',
  },
  {
    id: 'lagoon',
    label: 'Lagoon',
    swatch: '#0D9488',
    primaryRgb: '13, 148, 136',
    btnMidRgb: '15, 118, 110',
    deepRgb: '17, 78, 76',
    accentHexDark: '#5EEAD4',
    accentHexLight: '#0F766E',
    particleRgb: '94, 234, 212',
  },
  {
    id: 'amber',
    label: 'Amber',
    swatch: '#D97706',
    primaryRgb: '217, 119, 6',
    btnMidRgb: '161, 82, 11',
    deepRgb: '104, 52, 12',
    accentHexDark: '#FCD34D',
    accentHexLight: '#B45309',
    particleRgb: '252, 211, 77',
  },
  {
    id: 'cobalt',
    label: 'Cobalt',
    swatch: '#2563EB',
    primaryRgb: '37, 99, 235',
    btnMidRgb: '29, 78, 216',
    deepRgb: '30, 58, 138',
    accentHexDark: '#93C5FD',
    accentHexLight: '#1D4ED8',
    particleRgb: '147, 197, 253',
  },
];

export const BACKGROUND_GRADIENTS: BackgroundGradientPreset[] = [
  {
    id: 'theme',
    label: 'Theme Clouds',
    swatch:
      'linear-gradient(135deg, rgb(var(--ll-primary-rgb)) 0%, rgb(var(--ll-deep-rgb)) 58%, #121012 100%)',
    darkGradient:
      'linear-gradient(135deg, rgba(var(--ll-deep-rgb), 0.72) 0%, #171216 48%, #0f0d10 100%)',
    lightGradient:
      'linear-gradient(135deg, #fbf9f8 0%, rgba(var(--ll-primary-rgb), 0.08) 52%, #eee8e5 100%)',
  },
  {
    id: 'noir',
    label: 'Black & White',
    swatch: 'linear-gradient(135deg, #f5f5f5 0%, #71717a 48%, #09090b 100%)',
    darkGradient: 'linear-gradient(135deg, #27272a 0%, #141416 48%, #050506 100%)',
    lightGradient: 'linear-gradient(135deg, #ffffff 0%, #e4e4e7 54%, #cbd5e1 100%)',
    cloudARgb: '244, 244, 245',
    cloudBRgb: '161, 161, 170',
    cloudCRgb: '82, 82, 91',
    particleRgbDark: '244, 244, 245',
    particleRgbLight: '39, 39, 42',
  },
  {
    id: 'teal-black',
    label: 'Teal Black',
    swatch: 'linear-gradient(135deg, #2dd4bf 0%, #0f766e 42%, #020617 100%)',
    darkGradient: 'linear-gradient(135deg, #064e4b 0%, #072226 48%, #030709 100%)',
    lightGradient: 'linear-gradient(135deg, #f0fdfa 0%, #ccfbf1 48%, #cbd5e1 100%)',
    cloudARgb: '45, 212, 191',
    cloudBRgb: '13, 148, 136',
    cloudCRgb: '15, 118, 110',
    particleRgbDark: '94, 234, 212',
    particleRgbLight: '15, 118, 110',
  },
  {
    id: 'aurora',
    label: 'Aurora',
    swatch: 'linear-gradient(135deg, #34d399 0%, #06b6d4 45%, #4c1d95 100%)',
    darkGradient: 'linear-gradient(135deg, #064e3b 0%, #0c3547 45%, #1e1238 100%)',
    lightGradient: 'linear-gradient(135deg, #ecfdf5 0%, #cffafe 48%, #ede9fe 100%)',
    cloudARgb: '52, 211, 153',
    cloudBRgb: '34, 211, 238',
    cloudCRgb: '139, 92, 246',
    particleRgbDark: '110, 231, 183',
    particleRgbLight: '13, 148, 136',
  },
  {
    id: 'sunset',
    label: 'Sunset',
    swatch: 'linear-gradient(135deg, #fb923c 0%, #ec4899 52%, #31102f 100%)',
    darkGradient: 'linear-gradient(135deg, #431c15 0%, #3b1228 48%, #160c1f 100%)',
    lightGradient: 'linear-gradient(135deg, #fff7ed 0%, #fce7f3 52%, #ede9fe 100%)',
    cloudARgb: '251, 146, 60',
    cloudBRgb: '236, 72, 153',
    cloudCRgb: '168, 85, 247',
    particleRgbDark: '253, 186, 116',
    particleRgbLight: '190, 24, 93',
  },
  {
    id: 'midnight',
    label: 'Midnight',
    swatch: 'linear-gradient(135deg, #60a5fa 0%, #312e81 48%, #020617 100%)',
    darkGradient: 'linear-gradient(135deg, #172554 0%, #111827 50%, #020617 100%)',
    lightGradient: 'linear-gradient(135deg, #eff6ff 0%, #e0e7ff 52%, #cbd5e1 100%)',
    cloudARgb: '96, 165, 250',
    cloudBRgb: '99, 102, 241',
    cloudCRgb: '56, 189, 248',
    particleRgbDark: '147, 197, 253',
    particleRgbLight: '30, 64, 175',
  },
  {
    id: 'synthwave',
    label: 'Synthwave',
    swatch: 'linear-gradient(135deg, #f472b6 0%, #9333ea 52%, #0f172a 100%)',
    darkGradient: 'linear-gradient(135deg, #3b0764 0%, #1e1038 50%, #090d1a 100%)',
    lightGradient: 'linear-gradient(135deg, #fdf2f8 0%, #f3e8ff 52%, #e0f2fe 100%)',
    cloudARgb: '244, 114, 182',
    cloudBRgb: '168, 85, 247',
    cloudCRgb: '56, 189, 248',
    particleRgbDark: '249, 168, 212',
    particleRgbLight: '126, 34, 206',
  },
  {
    id: 'forest',
    label: 'Emerald',
    swatch: 'linear-gradient(135deg, #4ade80 0%, #065f46 50%, #050a08 100%)',
    darkGradient: 'linear-gradient(135deg, #064e3b 0%, #0b261c 50%, #050a08 100%)',
    lightGradient: 'linear-gradient(135deg, #f0fdf4 0%, #d1fae5 52%, #e2e8f0 100%)',
    cloudARgb: '74, 222, 128',
    cloudBRgb: '16, 185, 129',
    cloudCRgb: '5, 150, 105',
    particleRgbDark: '134, 239, 172',
    particleRgbLight: '4, 120, 87',
  },
];

export interface ThemePreferences {
  mode: ThemeMode;
  accent: AccentThemeId;
  background: BackgroundGradientId;
  ambientMotion: boolean;
}

const STORAGE_KEY = 'lootlane_theme_prefs_v1';

export const DEFAULT_THEME_PREFS: ThemePreferences = {
  mode: 'dark',
  accent: 'crimson',
  background: 'theme',
  ambientMotion: true,
};

export function loadThemePrefs(): ThemePreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_PREFS;
    const parsed = JSON.parse(raw) as Partial<ThemePreferences>;
    const mode: ThemeMode = parsed.mode === 'light' ? 'light' : 'dark';
    const accent = THEME_PALETTES.some((p) => p.id === parsed.accent)
      ? (parsed.accent as AccentThemeId)
      : 'crimson';
    const background = BACKGROUND_GRADIENTS.some((g) => g.id === parsed.background)
      ? (parsed.background as BackgroundGradientId)
      : 'theme';
    const ambientMotion =
      typeof parsed.ambientMotion === 'boolean' ? parsed.ambientMotion : true;
    return { mode, accent, background, ambientMotion };
  } catch {
    return DEFAULT_THEME_PREFS;
  }
}

export function saveThemePrefs(prefs: ThemePreferences) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Non-fatal in private browsing
  }
}

export function getPalette(id: AccentThemeId): ThemePalette {
  return THEME_PALETTES.find((p) => p.id === id) ?? THEME_PALETTES[0];
}

export function getBackgroundGradient(id: BackgroundGradientId): BackgroundGradientPreset {
  return BACKGROUND_GRADIENTS.find((g) => g.id === id) ?? BACKGROUND_GRADIENTS[0];
}

export function getAmbientParticleRgb(prefs: {
  mode: ThemeMode;
  accent: AccentThemeId;
  background: BackgroundGradientId;
}): string {
  const palette = getPalette(prefs.accent);
  const bg = getBackgroundGradient(prefs.background);
  const isDark = prefs.mode === 'dark';
  if (isDark && bg.particleRgbDark) return bg.particleRgbDark;
  if (!isDark && bg.particleRgbLight) return bg.particleRgbLight;
  return isDark ? palette.particleRgb : palette.primaryRgb;
}

export function applyThemeToDocument(prefs: ThemePreferences) {
  const root = document.documentElement;
  const palette = getPalette(prefs.accent);
  const bg = getBackgroundGradient(prefs.background);
  const isDark = prefs.mode === 'dark';

  root.dataset.theme = prefs.mode;
  root.dataset.accent = prefs.accent;
  root.dataset.background = prefs.background;
  root.dataset.motion = prefs.ambientMotion ? 'on' : 'off';
  root.classList.toggle('dark', isDark);

  root.style.setProperty('--ll-primary-rgb', palette.primaryRgb);
  root.style.setProperty('--ll-btn-mid-rgb', palette.btnMidRgb);
  root.style.setProperty('--ll-deep-rgb', palette.deepRgb);
  root.style.setProperty('--ll-particle-rgb', palette.particleRgb);
  root.style.setProperty('--ll-bg-gradient', isDark ? bg.darkGradient : bg.lightGradient);
  root.style.setProperty('--ll-cloud-a-rgb', bg.cloudARgb ?? palette.primaryRgb);
  root.style.setProperty('--ll-cloud-b-rgb', bg.cloudBRgb ?? palette.particleRgb);
  root.style.setProperty('--ll-cloud-c-rgb', bg.cloudCRgb ?? palette.deepRgb);
  root.style.setProperty(
    '--accent-warm',
    isDark ? palette.accentHexDark : palette.accentHexLight,
  );
  root.style.setProperty('--accent-muted-red', `rgb(${palette.primaryRgb})`);
  root.style.setProperty('--bg-deep-burgundy', `rgb(${palette.deepRgb})`);
  root.style.setProperty('--bg-burgundy', `rgb(${palette.btnMidRgb})`);
}
