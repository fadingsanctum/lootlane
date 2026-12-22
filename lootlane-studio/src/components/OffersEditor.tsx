import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import type { StudioRuntimeMode } from '../studioApi';
import type { EventRecord, HomepageSectionRecord, OfferRecord, RewardRecord } from '../types';
import { slugify } from '../types';
import { ImageField } from './ImageField';

interface OffersEditorProps {
  offers: OfferRecord[];
  rewards: RewardRecord[];
  events: EventRecord[];
  homepageSections?: HomepageSectionRecord[];
  assetOptions: string[];
  runtimeMode: StudioRuntimeMode;
  onSave: (nextItems: OfferRecord[]) => void;
  onSaveHomepage?: (sections: HomepageSectionRecord[]) => void;
  onRenameId?: (oldId: string, newId: string) => void;
  onImportImage: (folder: 'offers', browserFile?: File) => Promise<string | null>;
}

export function OffersEditor({
  offers,
  rewards,
  events,
  homepageSections,
  assetOptions,
  runtimeMode,
  onSave,
  onSaveHomepage,
  onRenameId,
  onImportImage,
}: OffersEditorProps) {
  const ordered = offers.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const [selectedId, setSelectedId] = useState<string | null>(ordered[0]?.id ?? null);
  const [slugDraft, setSlugDraft] = useState<string>(ordered[0]?.id ?? '');
  const [slugError, setSlugError] = useState<string | null>(null);

  const active = ordered.find((o) => o.id === selectedId) ?? ordered[0] ?? null;

  useEffect(() => {
    setSlugDraft(active?.id ?? '');
    setSlugError(null);
  }, [active?.id]);

  const commit = (next: OfferRecord[]) => {
    const reindexed = next.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    onSave(reindexed);
  };

  const updateActive = (patch: Partial<OfferRecord>) => {
    if (!active) return;
    commit(ordered.map((o) => (o.id === active.id ? { ...o, ...patch } : o)));
  };

  const commitSlug = () => {
    if (!active) return;
    const normalized = slugify(slugDraft);
    if (normalized === active.id) {
      setSlugDraft(active.id);
      setSlugError(null);
      return;
    }
    if (ordered.some((o) => o.id === normalized)) {
      setSlugError(`ID "${normalized}" already exists.`);
      return;
    }
    setSlugError(null);
    onRenameId?.(active.id, normalized);
    setSelectedId(normalized);
    updateActive({ id: normalized });
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const copy = ordered.slice();
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    commit(copy);
  };

  const handleAdd = () => {
    const created: OfferRecord = {
      id: `offer-${Date.now()}`,
      title: 'New Promotional Offer',
      description: 'Describe the partner drop or featured game promotion.',
      bannerImagePath: '',
      destinationUrl: 'rewards',
      ctaLabel: 'View Offer',
      associatedRewardId: '',
      associatedEventId: '',
      startsAt: '',
      endsAt: '',
      visible: true,
      featured: false,
      status: 'published',
      sortOrder: ordered.length + 1,
    };
    setSelectedId(created.id);
    commit([...ordered, created]);
    if (
      onSaveHomepage &&
      (homepageSections ?? []).some((s) => s.sectionType === 'special_offers')
    ) {
      onSaveHomepage(
        (homepageSections ?? []).map((s) =>
          s.sectionType === 'special_offers' && !s.selectedIds.includes(created.id)
            ? { ...s, selectedIds: [...s.selectedIds, created.id] }
            : s,
        ),
      );
    }
  };

  const handleDuplicate = (item: OfferRecord) => {
    const copy: OfferRecord = {
      ...item,
      id: `${slugify(item.id)}-copy-${Math.floor(Math.random() * 900 + 100)}`,
      title: `${item.title} (Copy)`,
      status: 'draft',
    };
    setSelectedId(copy.id);
    commit([...ordered, copy]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#E9E0DC]">Offers Manager</h1>
          <p className="mt-1 text-xs text-[#A99E9E]">
            Manage promotional spotlight banners inside content/offers.json.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="studio-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span>Add Offer</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="studio-panel rounded-2xl p-3 space-y-2 lg:col-span-4 max-h-[72vh] overflow-y-auto">
          {ordered.map((offer, idx) => (
            <div
              key={offer.id}
              onClick={() => setSelectedId(offer.id)}
              className={`cursor-pointer rounded-xl border p-3 ${
                active?.id === offer.id
                  ? 'border-[#D69A85]/60 bg-[#49232B]/45'
                  : 'border-[#E9E0DC]/8 bg-[#141214]/60 hover:border-[#98434B]/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#E9E0DC]">{offer.title}</p>
                  <p className="mt-0.5 text-[11px] text-[#A99E9E]">
                    {offer.status} · {offer.visible ? 'Visible' : 'Hidden'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMove(idx, -1);
                    }}
                    disabled={idx === 0}
                    className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                    aria-label="Move offer up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMove(idx, 1);
                    }}
                    disabled={idx === ordered.length - 1}
                    className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                    aria-label="Move offer down"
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
            <p className="text-sm text-[#A99E9E]">Select an offer to edit.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9E0DC]/10 pb-3">
                <span className="font-mono-tabular text-xs text-[#D69A85]">ID: {active.id}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDuplicate(active)}
                    className="studio-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>Duplicate</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!window.confirm(`Delete offer "${active.title}"?`)) return;
                      const next = ordered.filter((o) => o.id !== active.id);
                      setSelectedId(next[0]?.id ?? null);
                      commit(next);
                    }}
                    className="studio-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[#D69A85]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Title</label>
                  <input
                    className="studio-input"
                    value={active.title}
                    onChange={(e) => updateActive({ title: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Slug ID (applies on blur)</label>
                  <input
                    className="studio-input font-mono-tabular"
                    value={slugDraft}
                    onChange={(e) => {
                      setSlugDraft(e.target.value);
                      setSlugError(null);
                    }}
                    onBlur={commitSlug}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitSlug();
                    }}
                  />
                  {slugError && <p className="mt-1 text-[11px] text-[#D69A85]">{slugError}</p>}
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Status</label>
                  <select
                    className="studio-input"
                    value={active.status}
                    onChange={(e) =>
                      updateActive({ status: e.target.value as OfferRecord['status'] })
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Description</label>
                  <textarea
                    rows={3}
                    className="studio-input"
                    value={active.description}
                    onChange={(e) => updateActive({ description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">CTA Label</label>
                  <input
                    className="studio-input"
                    value={active.ctaLabel}
                    onChange={(e) => updateActive({ ctaLabel: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">
                    Destination (home, tasks, free-claims, rewards, or https://...)
                  </label>
                  <input
                    className="studio-input"
                    value={active.destinationUrl}
                    onChange={(e) => updateActive({ destinationUrl: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Linked Reward (optional)</label>
                  <select
                    className="studio-input"
                    value={active.associatedRewardId ?? ''}
                    onChange={(e) => updateActive({ associatedRewardId: e.target.value })}
                  >
                    <option value="">None</option>
                    {rewards.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Linked Event (optional)</label>
                  <select
                    className="studio-input"
                    value={active.associatedEventId ?? ''}
                    onChange={(e) => updateActive({ associatedEventId: e.target.value })}
                  >
                    <option value="">None</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Starts At (optional ISO date)</label>
                  <input
                    className="studio-input font-mono-tabular"
                    placeholder="2026-12-01"
                    value={active.startsAt ?? ''}
                    onChange={(e) => updateActive({ startsAt: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Ends At (optional ISO date)</label>
                  <input
                    className="studio-input font-mono-tabular"
                    placeholder="2027-01-31"
                    value={active.endsAt ?? ''}
                    onChange={(e) => updateActive({ endsAt: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2 flex items-center gap-6 text-xs">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={active.visible}
                      onChange={(e) => updateActive({ visible: e.target.checked })}
                      className="accent-[#98434B]"
                    />
                    <span>Visible</span>
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={active.featured}
                      onChange={(e) => updateActive({ featured: e.target.checked })}
                      className="accent-[#98434B]"
                    />
                    <span>Featured</span>
                  </label>
                </div>
                <div className="sm:col-span-2">
                  <ImageField
                    label="Banner Image"
                    folder="offers"
                    value={active.bannerImagePath}
                    options={assetOptions}
                    runtimeMode={runtimeMode}
                    onChange={(bannerImagePath) => updateActive({ bannerImagePath })}
                    onImport={onImportImage}
                  />
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
