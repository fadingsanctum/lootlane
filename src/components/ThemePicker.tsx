import { useEffect, useRef, useState } from 'react';
import { Check, Moon, Palette, Sparkles, Sun } from 'lucide-react';
import {
  BACKGROUND_GRADIENTS,
  THEME_PALETTES,
  type AccentThemeId,
  type BackgroundGradientId,
  type ThemePreferences,
} from '../lib/theme';

interface ThemePickerProps {
  prefs: ThemePreferences;
  onChange: (next: ThemePreferences) => void;
}

export function ThemePicker({ prefs, onChange }: ThemePickerProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const toggleMode = () => {
    onChange({ ...prefs, mode: prefs.mode === 'dark' ? 'light' : 'dark' });
  };

  const selectAccent = (accent: AccentThemeId) => {
    onChange({ ...prefs, accent });
  };

  const selectBackground = (background: BackgroundGradientId) => {
    onChange({ ...prefs, background });
  };

  const isDark = prefs.mode === 'dark';
  const activeBgLabel =
    BACKGROUND_GRADIENTS.find((g) => g.id === prefs.background)?.label ?? 'Theme Clouds';

  return (
    <div ref={wrapRef} className="relative flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={toggleMode}
        title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
        aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
        className="liquid-glass-ghost motion-press flex h-10 w-10 items-center justify-center rounded-xl text-[#E9E0DC]"
      >
        <span className={`theme-icon-spin ${isDark ? 'is-dark' : 'is-light'}`}>
          {isDark ? (
            <Sun className="h-4 w-4 text-[#D69A85]" />
          ) : (
            <Moon className="h-4 w-4 text-[#D69A85]" />
          )}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Open theme and color settings"
        title="Theme colors, gradients & volumetric clouds"
        className="liquid-glass-ghost motion-press flex h-10 items-center gap-2 rounded-xl px-3 text-xs font-medium text-[#E9E0DC]"
      >
        <Palette className="h-4 w-4 text-[#D69A85]" />
        <span className="hidden sm:inline">Theme</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Theme preferences"
          className="theme-popover origin-top-right liquid-glass-surface absolute right-0 top-12 z-50 w-72 rounded-2xl p-4 space-y-4 max-h-[80vh] overflow-y-auto"
        >
          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A99E9E]">
              Appearance
            </p>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#141214]/70 p-1 border border-[#E9E0DC]/10">
              {(['dark', 'light'] as const).map((mode) => {
                const active = prefs.mode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChange({ ...prefs, mode })}
                    className={`motion-press flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium capitalize transition-colors ${
                      active
                        ? 'liquid-glass-nav-active text-[#E9E0DC]'
                        : 'text-[#A99E9E] hover:text-[#E9E0DC]'
                    }`}
                  >
                    {mode === 'dark' ? (
                      <Moon className="h-3.5 w-3.5" />
                    ) : (
                      <Sun className="h-3.5 w-3.5" />
                    )}
                    <span>{mode}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A99E9E]">
              Accent Color
            </p>
            <div className="grid grid-cols-5 gap-2">
              {THEME_PALETTES.map((p) => {
                const active = prefs.accent === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    title={p.label}
                    aria-label={`${p.label} accent theme`}
                    aria-pressed={active}
                    onClick={() => selectAccent(p.id)}
                    className={`motion-press flex h-9 w-9 items-center justify-center rounded-full border-2 transition-transform ${
                      active ? 'scale-110 border-[#E9E0DC]' : 'border-transparent hover:scale-105'
                    }`}
                    style={{ backgroundColor: p.swatch }}
                  >
                    {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#A99E9E]">
                Background Gradient
              </p>
              <span className="text-[11px] font-medium text-[#E9E0DC] truncate">
                {activeBgLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {BACKGROUND_GRADIENTS.map((g) => {
                const active = prefs.background === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => selectBackground(g.id)}
                    aria-pressed={active}
                    className={`motion-press group relative flex items-center gap-2 rounded-xl border p-1.5 text-left transition-all ${
                      active
                        ? 'border-[#D69A85] bg-[#49232B]/25'
                        : 'border-[#E9E0DC]/10 hover:border-[#E9E0DC]/25'
                    }`}
                  >
                    <span
                      className="h-7 w-7 shrink-0 rounded-lg border border-white/20 shadow-inner flex items-center justify-center"
                      style={{ background: g.swatch }}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                    </span>
                    <span className="text-[11px] font-medium leading-tight text-[#E9E0DC] line-clamp-1">
                      {g.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="border-t border-[#E9E0DC]/10 pt-3">
            <button
              type="button"
              onClick={() => onChange({ ...prefs, ambientMotion: !prefs.ambientMotion })}
              className="motion-press flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs text-[#E9E0DC] hover:bg-[#49232B]/25"
            >
              <span className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-[#D69A85]" />
                <span>Clouds &amp; Particles</span>
              </span>
              <span
                className={`font-mono-tabular text-[11px] font-semibold ${
                  prefs.ambientMotion ? 'text-[#D69A85]' : 'text-[#A99E9E]'
                }`}
              >
                {prefs.ambientMotion ? 'ON' : 'OFF'}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
