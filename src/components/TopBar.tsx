import { Coins, Menu, Search } from 'lucide-react';
import type { ThemePreferences } from '../lib/theme';
import type { LootlaneSection } from '../types/lootlane';
import { ThemePicker } from './ThemePicker';

interface TopBarProps {
  activeSection: LootlaneSection;
  searchQuery: string;
  onSearchChange: (val: string) => void;
  onOpenMobileMenu: () => void;
  themePrefs: ThemePreferences;
  onThemeChange: (next: ThemePreferences) => void;
  lpBalance: number;
  pointsUnit: string;
}

const SECTION_LABELS: Record<LootlaneSection, string> = {
  home: 'Overview',
  tasks: 'Surveys',
  'free-claims': 'Free Claims',
  rewards: 'Points Rewards',
};

export function TopBar({
  activeSection,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  themePrefs,
  onThemeChange,
  lpBalance,
  pointsUnit,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#E9E0DC]/10 bg-[#141214]/65 px-4 py-3 backdrop-blur-md sm:px-7">
      <div className="flex flex-1 items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="liquid-glass-ghost motion-press flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#E9E0DC] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <img
          src="/assets/brand/lootlane-icon-512.png"
          alt="Lootlane logo"
          className="h-8 w-8 shrink-0 rounded-lg object-contain ring-1 ring-[#E9E0DC]/15 lg:hidden"
        />

        <span className="font-display hidden text-sm font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0 sm:block">
          {SECTION_LABELS[activeSection]}
        </span>

        <label className="liquid-glass-input flex h-10 w-full max-w-md items-center gap-2.5 rounded-lg px-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#A99E9E]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search games, surveys, rewards..."
            className="w-full bg-transparent text-sm text-[#E9E0DC] placeholder-[#A99E9E]/70 focus:outline-none"
          />
        </label>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-3">
        <span
          className="liquid-glass-input inline-flex h-10 shrink-0 items-center gap-2 rounded-lg px-3 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap"
          title="Your LP balance is saved in this browser"
          aria-label={`LP balance: ${lpBalance.toLocaleString()} ${pointsUnit}`}
        >
          <Coins className="h-4 w-4 shrink-0 text-[#D69A85]" />
          <span className="font-mono-tabular">
            {lpBalance.toLocaleString()} {pointsUnit}
          </span>
        </span>
        <ThemePicker prefs={themePrefs} onChange={onThemeChange} />
      </div>
    </header>
  );
}
