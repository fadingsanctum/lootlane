import { useState } from 'react';
import {
  ClipboardList,
  Gift,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  Sparkles,
  X,
} from 'lucide-react';
import type { LootlaneSection } from '../types/lootlane';

interface SidebarProps {
  siteTitle: string;
  activeSection: LootlaneSection;
  surveyCount: number;
  freeClaimCount: number;
  pointsRewardCount: number;
  onSelectSection: (section: LootlaneSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  siteTitle,
  activeSection,
  surveyCount,
  freeClaimCount,
  pointsRewardCount,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  const navItems: Array<{
    id: LootlaneSection;
    label: string;
    mobileLabel: string;
    icon: typeof Home;
    count?: number;
  }> = [
    { id: 'home', label: 'Home', mobileLabel: 'Home', icon: Home },
    {
      id: 'tasks',
      label: 'Surveys',
      mobileLabel: 'Surveys',
      icon: ClipboardList,
      count: surveyCount,
    },
    {
      id: 'free-claims',
      label: 'Free Claims',
      mobileLabel: 'Free',
      icon: Sparkles,
      count: freeClaimCount,
    },
    {
      id: 'rewards',
      label: 'Points Rewards',
      mobileLabel: 'Rewards',
      icon: Gift,
      count: pointsRewardCount,
    },
  ];

  const handleNavClick = (id: LootlaneSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const renderInner = (isMobileDrawer: boolean) => {
    const isCompact = collapsed && !isMobileDrawer;
    return (
      <div
        className={`flex h-full flex-col justify-between border-r border-[#E9E0DC]/10 px-3 py-5 backdrop-blur-md ${
          isMobileDrawer ? 'bg-[#141214]/95' : 'bg-[#141214]/60'
        }`}
      >
        <div className="space-y-6">
          <div className={`flex items-center ${isCompact ? 'justify-center' : 'justify-between px-2'}`}>
            <button
              type="button"
              onClick={() => handleNavClick('home')}
              className="flex items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#98434B]"
            >
              <img
                src="/assets/brand/lootlane-icon-512.png"
                alt={`${siteTitle} logo`}
                className="h-9 w-9 shrink-0 rounded-[10px] object-contain shadow-sm ring-1 ring-[#E9E0DC]/15"
              />
              {!isCompact && (
                <span className="font-display text-xl tracking-tight text-[#E9E0DC] whitespace-nowrap shrink-0">
                  {siteTitle.trim().toLowerCase() === 'lootlane' ? (
                    <>
                      <span className="font-bold">loot</span>
                      <span className="font-normal text-[#E9E0DC]/90">lane</span>
                    </>
                  ) : (
                    <span className="font-bold">{siteTitle}</span>
                  )}
                </span>
              )}
            </button>

            {isMobileDrawer ? (
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-[#A99E9E] hover:text-[#E9E0DC]"
                aria-label="Close navigation"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              !isCompact && (
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  className="rounded-lg p-1.5 text-[#A99E9E] hover:bg-[#49232B]/30 hover:text-[#E9E0DC]"
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {isCompact && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                className="rounded-lg p-1.5 text-[#A99E9E] hover:bg-[#49232B]/30 hover:text-[#E9E0DC]"
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          <nav className="space-y-1.5" aria-label="Primary navigation">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  title={isCompact ? item.label : undefined}
                  aria-current={isActive ? 'page' : undefined}
                  className={`motion-press flex w-full items-center ${isCompact ? 'justify-center px-2' : 'justify-between px-3.5'} rounded-xl py-2.5 text-sm font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#98434B] ${
                    isActive
                      ? 'liquid-glass-nav-active text-[#E9E0DC]'
                      : 'text-[#A99E9E] hover:bg-[#49232B]/30 hover:text-[#E9E0DC]'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#D69A85]' : 'text-[#A99E9E]'}`}
                    />
                    {!isCompact && <span className="truncate">{item.label}</span>}
                  </span>
                  {!isCompact && item.count !== undefined && (
                    <span className="font-mono-tabular text-xs text-[#A99E9E]">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {!isCompact && (
          <div className="border-t border-[#E9E0DC]/10 pt-4 px-2">
            <p className="text-xs leading-relaxed text-[#A99E9E]">
              Complete 1–2 surveys to reach most LP rewards, or jump straight to Free Claims with no
              survey required.
            </p>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden shrink-0 transition-all duration-200 lg:self-start lg:sticky lg:top-0 lg:block lg:h-screen ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {renderInner(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full w-68 max-w-[82vw]">{renderInner(true)}</div>
        </div>
      )}

      <nav
        className="fixed bottom-0 inset-x-0 z-40 grid grid-cols-4 border-t border-[#E9E0DC]/12 bg-[#141214]/95 px-1 py-1.5 backdrop-blur-md lg:hidden"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[11px] font-medium ${
                active ? 'text-[#D69A85]' : 'text-[#A99E9E]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
