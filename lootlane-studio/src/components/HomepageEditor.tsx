import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus } from 'lucide-react';
import type { StudioRuntimeMode } from '../studioApi';
import type {
  EventRecord,
  HeroSlideRecord,
  HomepageSectionRecord,
  HomepageSectionType,
  OfferRecord,
  RewardRecord,
  TaskRecord,
} from '../types';
import { ImageField } from './ImageField';

interface HomepageEditorProps {
  sections: HomepageSectionRecord[];
  rewards: RewardRecord[];
  tasks: TaskRecord[];
  offers: OfferRecord[];
  events: EventRecord[];
  assetOptions: string[];
  runtimeMode: StudioRuntimeMode;
  onSave: (nextSections: HomepageSectionRecord[]) => void;
  onImportImage: (folder: 'homepage', browserFile?: File) => Promise<string | null>;
}

const SECTION_LABELS: Record<string, string> = {
  hero_banner: 'Hero Banner',
  announcement_banner: 'Announcement Banner',
  free_claims: 'Free Claims (No Survey)',
  points_rewards: 'Points Rewards (Unlock with LP)',
  featured_rewards: 'Featured Rewards',
  available_tasks: 'Surveys Showcase',
  special_offers: 'Special Offers',
  trending_rewards: 'Low-Stock Rewards',
  seasonal_events: 'Seasonal Events',
  how_lootlane_works: 'How Lootlane Works',
};

export function HomepageEditor({
  sections,
  rewards,
  tasks,
  offers,
  events,
  assetOptions,
  runtimeMode,
  onSave,
  onImportImage,
}: HomepageEditorProps) {
  const ordered = sections.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const [selectedKey, setSelectedKey] = useState<string | null>(ordered[0]?.sectionKey ?? null);
  const [newSectionType, setNewSectionType] = useState<HomepageSectionType>('special_offers');

  const active = ordered.find((s) => s.sectionKey === selectedKey) ?? ordered[0] ?? null;

  const commit = (next: HomepageSectionRecord[]) => {
    const reindexed = next.map((s, idx) => ({ ...s, sortOrder: idx + 1 }));
    onSave(reindexed);
  };

  const updateActive = (patch: Partial<HomepageSectionRecord>) => {
    if (!active) return;
    commit(ordered.map((s) => (s.sectionKey === active.sectionKey ? { ...s, ...patch } : s)));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const copy = ordered.slice();
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    commit(copy);
  };

  const candidateItems = (sec: HomepageSectionRecord): Array<{ id: string; label: string }> => {
    const publishedRewards = rewards.filter((r) => r.status === 'published');
    const publishedTasks = tasks.filter((t) => t.status === 'published');
    const publishedOffers = offers.filter((o) => o.status === 'published' && o.visible);
    const publishedEvents = events.filter((e) => e.status === 'published');
    switch (sec.sectionType) {
      case 'free_claims':
        return publishedRewards
          .filter((r) => r.accessType === 'free')
          .map((r) => ({ id: r.id, label: `${r.title} (FREE)` }));
      case 'points_rewards':
        return publishedRewards
          .filter((r) => r.accessType === 'points')
          .map((r) => ({ id: r.id, label: `${r.title} (${r.pointsCost} LP)` }));
      case 'hero_banner':
      case 'featured_rewards':
      case 'trending_rewards':
        return publishedRewards.map((r) => ({
          id: r.id,
          label: `${r.title} (${r.accessType === 'free' ? 'FREE' : `${r.pointsCost} LP`})`,
        }));
      case 'available_tasks':
        return publishedTasks
          .filter((t) => t.taskKind === 'survey')
          .map((t) => ({ id: t.id, label: `${t.title} (+${t.rewardPoints} LP)` }));
      case 'special_offers':
        return publishedOffers.map((o) => ({ id: o.id, label: o.title }));
      case 'seasonal_events':
        return publishedEvents.map((e) => ({ id: e.id, label: e.title }));
      default:
        return [];
    }
  };

  const toggleSelectedId = (id: string) => {
    if (!active) return;
    const exists = active.selectedIds.includes(id);
    const nextIds = exists
      ? active.selectedIds.filter((x) => x !== id)
      : [...active.selectedIds, id];
    updateActive({ selectedIds: nextIds });
  };

  const addSection = () => {
    const baseKey = newSectionType.replace(/_/g, '-');
    let sectionKey = baseKey;
    let suffix = 2;
    while (ordered.some((s) => s.sectionKey === sectionKey)) {
      sectionKey = `${baseKey}-${suffix}`;
      suffix += 1;
    }
    const defaultLinks: Partial<Record<HomepageSectionType, string>> = {
      free_claims: 'free-claims',
      points_rewards: 'rewards',
      featured_rewards: 'rewards',
      trending_rewards: 'rewards',
      available_tasks: 'tasks',
      seasonal_events: 'tasks',
      how_lootlane_works: 'tasks',
      special_offers: 'rewards',
    };
    const created: HomepageSectionRecord = {
      sectionKey,
      sectionType: newSectionType,
      enabled: true,
      sortOrder: ordered.length + 1,
      title: SECTION_LABELS[newSectionType] || 'New Section',
      description: '',
      kickerText: '',
      buttonLabel: 'Open',
      buttonLink: defaultLinks[newSectionType] || 'rewards',
      secondaryButtonLabel: '',
      secondaryButtonLink: '',
      imagePath: '',
      selectedIds: [],
    };
    setSelectedKey(sectionKey);
    commit([...ordered, created]);
  };

  const addHeroSlide = () => {
    if (!active) return;
    const slides = active.slides ?? [];
    const first = slides.length === 0;
    const slide: HeroSlideRecord = {
      id: `hero-slide-${Date.now()}`,
      title: first ? active.title : 'New Hero Slide',
      description: first ? active.description : 'Describe this featured card.',
      kickerText: first ? active.kickerText ?? '' : '',
      badgeText: '',
      buttonLabel: first ? active.buttonLabel : 'Open Surveys',
      buttonLink: first ? active.buttonLink : 'tasks',
      secondaryButtonLabel: first ? active.secondaryButtonLabel ?? '' : '',
      secondaryButtonLink: first ? active.secondaryButtonLink ?? '' : '',
      imagePath: first ? active.imagePath ?? '' : '',
    };
    updateActive({ slides: [...slides, slide] });
  };

  const updateHeroSlide = (id: string, patch: Partial<HeroSlideRecord>) => {
    if (!active) return;
    updateActive({
      slides: (active.slides ?? []).map((slide) =>
        slide.id === id ? { ...slide, ...patch } : slide,
      ),
    });
  };

  const removeHeroSlide = (id: string) => {
    if (!active) return;
    updateActive({ slides: (active.slides ?? []).filter((slide) => slide.id !== id) });
  };

  const moveHeroSlide = (index: number, delta: -1 | 1) => {
    if (!active) return;
    const slides = (active.slides ?? []).slice();
    const target = index + delta;
    if (target < 0 || target >= slides.length) return;
    const [moved] = slides.splice(index, 1);
    slides.splice(target, 0, moved);
    updateActive({ slides });
  };

  const toggleSpotlightEvent = (id: string) => {
    if (!active) return;
    const current = active.spotlightEventIds ?? [];
    updateActive({
      spotlightEventIds: current.includes(id)
        ? current.filter((x) => x !== id)
        : [...current, id],
    });
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-[#E9E0DC]">Homepage Sections</h1>
        <p className="mt-1 text-xs text-[#A99E9E]">
          Toggle, reorder, rename, and pick featured items for Lootlane&apos;s predefined homepage
          sections inside content/homepage.json.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="studio-panel rounded-2xl p-3 space-y-2 lg:col-span-4 max-h-[72vh] overflow-y-auto">
          <div className="flex items-center gap-2 rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/70 p-2">
            <select
              value={newSectionType}
              onChange={(e) => setNewSectionType(e.target.value as HomepageSectionType)}
              className="studio-input min-w-0 flex-1 text-xs"
            >
              {Object.entries(SECTION_LABELS).map(([type, label]) => (
                <option key={type} value={type}>
                  {label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addSection}
              className="studio-btn-ghost inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Section</span>
            </button>
          </div>
          {ordered.map((sec, idx) => (
            <div
              key={sec.sectionKey}
              onClick={() => setSelectedKey(sec.sectionKey)}
              className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                active?.sectionKey === sec.sectionKey
                  ? 'border-[#D69A85]/60 bg-[#49232B]/45'
                  : 'border-[#E9E0DC]/8 bg-[#141214]/60 hover:border-[#98434B]/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#E9E0DC]">
                    {SECTION_LABELS[sec.sectionType] || sec.sectionType}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#A99E9E]">
                    {sec.enabled ? 'Enabled' : 'Disabled'} · #{idx + 1}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveSection(idx, -1);
                    }}
                    disabled={idx === 0}
                    className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                    aria-label="Move section up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      moveSection(idx, 1);
                    }}
                    disabled={idx === ordered.length - 1}
                    className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                    aria-label="Move section down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="studio-panel rounded-2xl p-5 lg:col-span-8 space-y-4">
          {!active ? (
            <p className="text-sm text-[#A99E9E]">Select a section to configure.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E0DC]/10 pb-3">
                <div>
                  <h2 className="text-base font-bold text-[#E9E0DC]">
                    {SECTION_LABELS[active.sectionType] || active.sectionType}
                  </h2>
                  <p className="font-mono-tabular text-[11px] text-[#A99E9E]">
                    {active.sectionKey} · {active.sectionType}
                  </p>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#E9E0DC]">
                  <input
                    type="checkbox"
                    checked={active.enabled}
                    onChange={(e) => updateActive({ enabled: e.target.checked })}
                    className="accent-[#98434B]"
                  />
                  <span>Section enabled</span>
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Heading Title</label>
                  <input
                    className="studio-input"
                    value={active.title}
                    onChange={(e) => updateActive({ title: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Description</label>
                  <textarea
                    rows={2}
                    className="studio-input"
                    value={active.description}
                    onChange={(e) => updateActive({ description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Kicker Text (optional)</label>
                  <input
                    className="studio-input"
                    value={active.kickerText ?? ''}
                    onChange={(e) => updateActive({ kickerText: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Button Label</label>
                  <input
                    className="studio-input"
                    value={active.buttonLabel}
                    onChange={(e) => updateActive({ buttonLabel: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">
                    Button Link (home, tasks, free-claims, rewards, https://...)
                  </label>
                  <input
                    className="studio-input"
                    value={active.buttonLink}
                    onChange={(e) => updateActive({ buttonLink: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">
                    Secondary Button Label (optional)
                  </label>
                  <input
                    className="studio-input"
                    value={active.secondaryButtonLabel ?? ''}
                    onChange={(e) => updateActive({ secondaryButtonLabel: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">
                    Secondary Button Link (optional — home, tasks, free-claims, rewards, https://...)
                  </label>
                  <input
                    className="studio-input"
                    value={active.secondaryButtonLink ?? ''}
                    onChange={(e) => updateActive({ secondaryButtonLink: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <ImageField
                    label={
                      active.sectionType === 'hero_banner'
                        ? 'Main Banner Image (head panel background)'
                        : 'Section Background / Banner Image (optional)'
                    }
                    folder="homepage"
                    value={active.imagePath ?? ''}
                    options={assetOptions}
                    runtimeMode={runtimeMode}
                    onChange={(imagePath) => updateActive({ imagePath })}
                    onImport={onImportImage}
                  />
                </div>
              </div>

              {active.sectionType === 'hero_banner' && (
                <div className="space-y-3 border-t border-[#E9E0DC]/10 pt-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#E9E0DC]">
                        Hero Slide Cards ({(active.slides ?? []).length})
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#A99E9E]">
                        Each card shows on the main head panel. Cards slide automatically every 6
                        seconds. Leave empty to use the section fields and banner image above.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addHeroSlide}
                      className="studio-btn-ghost shrink-0 rounded-lg px-3 py-2 text-xs font-medium"
                    >
                      + Add Slide
                    </button>
                  </div>

                  {(active.slides ?? []).length === 0 ? (
                    <p className="rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/70 px-3 py-2 text-[11px] text-[#A99E9E]">
                      No slide cards yet. The section fields above control the head panel.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {(active.slides ?? []).map((slide, idx) => (
                        <div
                          key={slide.id}
                          className="space-y-3 rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/55 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#E9E0DC]">
                              Slide #{idx + 1}
                              <span className="font-mono-tabular ml-2 text-[10px] text-[#A99E9E]">
                                {slide.id}
                              </span>
                            </p>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => moveHeroSlide(idx, -1)}
                                disabled={idx === 0}
                                className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                                aria-label="Move slide up"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => moveHeroSlide(idx, 1)}
                                disabled={idx === (active.slides ?? []).length - 1}
                                className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                                aria-label="Move slide down"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeHeroSlide(slide.id)}
                                className="rounded px-2 py-1 text-[11px] text-[#D69A85] hover:underline"
                              >
                                Remove
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">Title</label>
                              <input
                                className="studio-input"
                                value={slide.title}
                                onChange={(e) => updateHeroSlide(slide.id, { title: e.target.value })}
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">
                                Badge Text (top-right, optional)
                              </label>
                              <input
                                className="studio-input"
                                placeholder="600 LP · Limited"
                                value={slide.badgeText ?? ''}
                                onChange={(e) =>
                                  updateHeroSlide(slide.id, { badgeText: e.target.value })
                                }
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs text-[#A99E9E]">Description</label>
                              <textarea
                                rows={2}
                                className="studio-input"
                                value={slide.description}
                                onChange={(e) =>
                                  updateHeroSlide(slide.id, { description: e.target.value })
                                }
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="mb-1 block text-xs text-[#A99E9E]">
                                Kicker Text (top-left, optional)
                              </label>
                              <input
                                className="studio-input"
                                value={slide.kickerText ?? ''}
                                onChange={(e) =>
                                  updateHeroSlide(slide.id, { kickerText: e.target.value })
                                }
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">Button Label</label>
                              <input
                                className="studio-input"
                                value={slide.buttonLabel ?? ''}
                                onChange={(e) =>
                                  updateHeroSlide(slide.id, { buttonLabel: e.target.value })
                                }
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">
                                Button Link (home, tasks, free-claims, rewards, https://...)
                              </label>
                              <input
                                className="studio-input"
                                value={slide.buttonLink ?? ''}
                                onChange={(e) =>
                                  updateHeroSlide(slide.id, { buttonLink: e.target.value })
                                }
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">
                                Secondary Button Label (optional)
                              </label>
                              <input
                                className="studio-input"
                                value={slide.secondaryButtonLabel ?? ''}
                                onChange={(e) =>
                                  updateHeroSlide(slide.id, { secondaryButtonLabel: e.target.value })
                                }
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">
                                Secondary Button Link
                              </label>
                              <input
                                className="studio-input"
                                value={slide.secondaryButtonLink ?? ''}
                                onChange={(e) =>
                                  updateHeroSlide(slide.id, { secondaryButtonLink: e.target.value })
                                }
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <ImageField
                                label="Slide Banner Image"
                                folder="homepage"
                                value={slide.imagePath ?? ''}
                                options={assetOptions}
                                runtimeMode={runtimeMode}
                                onChange={(imagePath) => updateHeroSlide(slide.id, { imagePath })}
                                onImport={onImportImage}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="space-y-3 rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/55 p-3">
                    <p className="text-xs font-semibold text-[#E9E0DC]">Active Spotlights Panel</p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs text-[#A99E9E]">Panel Heading</label>
                        <input
                          className="studio-input"
                          placeholder="Active Spotlights"
                          value={active.spotlightTitle ?? ''}
                          onChange={(e) => updateActive({ spotlightTitle: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#A99E9E]">Link Label</label>
                        <input
                          className="studio-input"
                          placeholder="Free Claims"
                          value={active.spotlightButtonLabel ?? ''}
                          onChange={(e) => updateActive({ spotlightButtonLabel: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#A99E9E]">
                          Link (home, tasks, free-claims, rewards, https://...)
                        </label>
                        <input
                          className="studio-input"
                          placeholder="free-claims"
                          value={active.spotlightButtonLink ?? ''}
                          onChange={(e) => updateActive({ spotlightButtonLink: e.target.value })}
                        />
                      </div>
                    </div>
                    <div>
                      <p className="mb-1 text-xs text-[#A99E9E]">
                        Spotlight Events ({(active.spotlightEventIds ?? []).length} selected — leave
                        empty to auto-fill with featured events)
                      </p>
                      {events.filter((ev) => ev.status === 'published').length === 0 ? (
                        <p className="text-[11px] text-[#A99E9E]">
                          No published events yet. Add and edit events in the Events tab.
                        </p>
                      ) : (
                        <div className="grid max-h-40 grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                          {events
                            .filter((ev) => ev.status === 'published')
                            .map((ev) => (
                              <label
                                key={ev.id}
                                className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/65 px-3 py-2 text-xs text-[#E9E0DC]"
                              >
                                <input
                                  type="checkbox"
                                  checked={(active.spotlightEventIds ?? []).includes(ev.id)}
                                  onChange={() => toggleSpotlightEvent(ev.id)}
                                  className="accent-[#98434B]"
                                />
                                <span className="truncate">{ev.title}</span>
                              </label>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {candidateItems(active).length > 0 && (
                <div className="space-y-2 border-t border-[#E9E0DC]/10 pt-4">
                  {active.sectionType === 'hero_banner' && (
                    <p className="rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/70 px-3 py-2 text-[11px] text-[#A99E9E]">
                      When no Hero Slide Cards are set, the fields above and banner image control
                      the main head panel. Curated items below are only used for the background
                      slideshow and LP badge when no banner image is set.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-[#E9E0DC]">
                      {active.sectionType === 'hero_banner'
                        ? `Background Slideshow Items (${active.selectedIds.length} selected — optional)`
                        : `Curated Items (${active.selectedIds.length} selected — leave empty to auto-fill)`}
                    </p>
                    {active.selectedIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => updateActive({ selectedIds: [] })}
                        className="text-[11px] text-[#D69A85] hover:underline"
                      >
                        Clear selection
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 max-h-52 overflow-y-auto pr-1">
                    {candidateItems(active).map((opt) => (
                      <label
                        key={opt.id}
                        className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/65 px-3 py-2 text-xs text-[#E9E0DC]"
                      >
                        <input
                          type="checkbox"
                          checked={active.selectedIds.includes(opt.id)}
                          onChange={() => toggleSelectedId(opt.id)}
                          className="accent-[#98434B]"
                        />
                        <span className="truncate">{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
