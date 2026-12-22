import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import type { StudioRuntimeMode } from '../studioApi';
import type {
  HomepageSectionRecord,
  OfferRecord,
  RewardCredential,
  RewardRecord,
} from '../types';
import { slugify } from '../types';
import { ImageField } from './ImageField';

interface RewardsEditorProps {
  mode: 'free' | 'points';
  allRewards: RewardRecord[];
  offers: OfferRecord[];
  homepageSections: HomepageSectionRecord[];
  assetOptions: string[];
  runtimeMode: StudioRuntimeMode;
  onSave: (nextItems: RewardRecord[]) => void;
  onSaveHomepage?: (sections: HomepageSectionRecord[]) => void;
  onRenameId?: (oldId: string, newId: string) => void;
  onImportImage: (folder: 'rewards', browserFile?: File) => Promise<string | null>;
}

function makeEmptyReward(mode: 'free' | 'points', sortOrder: number): RewardRecord {
  return {
    id: `${mode === 'free' ? 'free-drop' : 'reward'}-${Date.now()}`,
    accessType: mode,
    title: mode === 'free' ? 'New Free Claim Drop' : 'New Points Reward',
    description: 'Describe the authorized digital reward and eligibility clearly.',
    category: mode === 'free' ? 'Free Claims' : 'Game Keys',
    pointsCost: mode === 'free' ? 0 : 600,
    stockLabel: mode === 'free' ? 'No survey needed' : '10 available',
    stockCount: 10,
    imagePath: '',
    publisherNote: mode === 'free' ? 'Official Giveaway · No Survey Required' : 'Points Unlock · 1–2 Surveys',
    eligibility: mode === 'free' ? 'Open to all visitors' : 'Unlock with LP',
    regionEligibility: 'Global (PC)',
    expiresLabel: 'Open Window',
    distributionInstructions:
      mode === 'free'
        ? 'Claim directly through the official partner giveaway link. Never asks for passwords.'
        : 'Reach the LP requirement through surveys to unlock an authorized single-user key.',
    termsSummary:
      'Authorized digital keys, gift cards, and official giveaway links only. No shared accounts or passwords.',
    externalUrl: '',
    credentials: [],
    ctaLabel: mode === 'free' ? 'Claim Free Drop' : 'Unlock with LP',
    featured: false,
    status: 'published',
    sortOrder,
  };
}

export function RewardsEditor({
  mode,
  allRewards,
  offers,
  homepageSections,
  assetOptions,
  runtimeMode,
  onSave,
  onSaveHomepage,
  onRenameId,
  onImportImage,
}: RewardsEditorProps) {
  const isFree = mode === 'free';
  const filtered = allRewards
    .filter((r) => r.accessType === mode)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const [selectedId, setSelectedId] = useState<string | null>(filtered[0]?.id ?? null);
  const [slugDraft, setSlugDraft] = useState<string>(filtered[0]?.id ?? '');
  const [slugError, setSlugError] = useState<string | null>(null);

  const active = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  useEffect(() => {
    setSlugDraft(active?.id ?? '');
    setSlugError(null);
  }, [active?.id, mode]);

  const commit = (nextScoped: RewardRecord[]) => {
    const others = allRewards.filter((r) => r.accessType !== mode);
    const reindexed = nextScoped.map((item, idx) => {
      const pointsCost = isFree ? 0 : Math.max(1, Math.round(item.pointsCost || 1));
      const originalPointsCost =
        !isFree && item.originalPointsCost && item.originalPointsCost > pointsCost
          ? Math.round(item.originalPointsCost)
          : undefined;
      return {
        ...item,
        accessType: mode,
        pointsCost,
        originalPointsCost,
        sortOrder: idx + 1,
      };
    });
    const merged = [...others, ...reindexed].map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    onSave(merged);
  };

  const updateActive = (patch: Partial<RewardRecord>) => {
    if (!active) return;
    const next = filtered.map((r) =>
      r.id === active.id
        ? { ...r, ...patch, pointsCost: isFree ? 0 : (patch.pointsCost ?? r.pointsCost) }
        : r,
    );
    commit(next);
  };

  const addCredential = () => {
    if (!active) return;
    updateActive({
      credentials: [...(active.credentials ?? []), { accountName: '', accountPassword: '' }],
    });
  };

  const updateCredential = (credIdx: number, patch: Partial<RewardCredential>) => {
    if (!active) return;
    updateActive({
      credentials: (active.credentials ?? []).map((cred, idx) =>
        idx === credIdx ? { ...cred, ...patch } : cred,
      ),
    });
  };

  const removeCredential = (credIdx: number) => {
    if (!active) return;
    updateActive({
      credentials: (active.credentials ?? []).filter((_, idx) => idx !== credIdx),
    });
  };

  const commitSlug = () => {
    if (!active) return;
    const normalized = slugify(slugDraft);
    if (normalized === active.id) {
      setSlugDraft(active.id);
      setSlugError(null);
      return;
    }
    if (allRewards.some((r) => r.id === normalized)) {
      setSlugError(`ID "${normalized}" already exists.`);
      return;
    }
    setSlugError(null);
    onRenameId?.(active.id, normalized);
    setSelectedId(normalized);
    updateActive({ id: normalized });
  };

  const handleAdd = () => {
    const created = makeEmptyReward(mode, filtered.length + 1);
    setSelectedId(created.id);
    commit([...filtered, created]);
    const sectionType = isFree ? 'free_claims' : 'points_rewards';
    if (onSaveHomepage && homepageSections.some((s) => s.sectionType === sectionType)) {
      onSaveHomepage(
        homepageSections.map((s) =>
          s.sectionType === sectionType && !s.selectedIds.includes(created.id)
            ? { ...s, selectedIds: [...s.selectedIds, created.id] }
            : s,
        ),
      );
    }
  };

  const handleDuplicate = (item: RewardRecord) => {
    const copy: RewardRecord = {
      ...item,
      id: `${slugify(item.id)}-copy-${Math.floor(Math.random() * 900 + 100)}`,
      title: `${item.title} (Copy)`,
      status: 'draft',
    };
    setSelectedId(copy.id);
    commit([...filtered, copy]);
  };

  const handleMove = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= filtered.length) return;
    const copy = filtered.slice();
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    commit(copy);
  };

  const handleDelete = (item: RewardRecord) => {
    const usedInHome = homepageSections.filter((s) => s.selectedIds.includes(item.id));
    const usedInOffers = offers.filter((o) => o.associatedRewardId === item.id);
    const refs: string[] = [];
    if (usedInHome.length > 0) refs.push(`Homepage (${usedInHome.map((s) => s.sectionKey).join(', ')})`);
    if (usedInOffers.length > 0) refs.push(`Offers (${usedInOffers.map((o) => o.id).join(', ')})`);
    const msg =
      refs.length > 0
        ? `Delete "${item.title}"? Warning: it is referenced by ${refs.join(' and ')}.`
        : `Delete "${item.title}" from content/rewards.json?`;
    if (!window.confirm(msg)) return;
    const next = filtered.filter((r) => r.id !== item.id);
    setSelectedId(next[0]?.id ?? null);
    commit(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#E9E0DC]">
            {isFree ? 'Free Claims Manager' : 'Points Rewards Manager'}
          </h1>
          <p className="mt-1 text-xs text-[#A99E9E]">
            {isFree
              ? 'No-survey-required drops (locked at 0 LP). Stored with accessType: "free" inside content/rewards.json.'
              : 'Rewards unlocked with LP from 1–2 surveys. Stored with accessType: "points" inside content/rewards.json.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="studio-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>{isFree ? 'Add Free Claim' : 'Add Points Reward'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="studio-panel rounded-2xl p-3 space-y-2 lg:col-span-4 max-h-[72vh] overflow-y-auto">
          {filtered.length === 0 ? (
            <p className="p-4 text-xs text-[#A99E9E]">
              No {isFree ? 'free claims' : 'points rewards'} yet. Click Add to create one.
            </p>
          ) : (
            filtered.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => setSelectedId(item.id)}
                className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                  active?.id === item.id
                    ? 'border-[#D69A85]/60 bg-[#49232B]/45'
                    : 'border-[#E9E0DC]/8 bg-[#141214]/60 hover:border-[#98434B]/50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#E9E0DC]">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-[#A99E9E]">
                      {item.status} · {isFree ? 'FREE (0 LP)' : `${item.pointsCost} LP`}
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
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleMove(idx, 1);
                      }}
                      disabled={idx === filtered.length - 1}
                      className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="studio-panel rounded-2xl p-5 lg:col-span-8">
          {!active ? (
            <p className="text-sm text-[#A99E9E]">Select an item to edit.</p>
          ) : (
            <div className="space-y-4">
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
                    onClick={() => handleDelete(active)}
                    className="studio-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-[#D69A85]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/70 px-3.5 py-2.5 text-xs text-[#A99E9E]">
                The account name and password pairs below are sent to the Lootlane website claim
                window. They are stored in public JSON, so any visitor can read them after
                claiming.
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
                      updateActive({ status: e.target.value as RewardRecord['status'] })
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Category</label>
                  <input
                    className="studio-input"
                    value={active.category}
                    onChange={(e) => updateActive({ category: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">
                    {isFree ? 'LP Cost (Locked at 0 for Free Claims)' : 'LP Required'}
                  </label>
                  <input
                    type="number"
                    min={isFree ? 0 : 1}
                    disabled={isFree}
                    className="studio-input font-mono-tabular disabled:opacity-60"
                    value={isFree ? 0 : active.pointsCost}
                    onChange={(e) => updateActive({ pointsCost: Number(e.target.value) })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">
                    Original LP Price (optional — shown crossed out)
                  </label>
                  <input
                    type="number"
                    min={isFree ? 0 : active.pointsCost + 1}
                    disabled={isFree}
                    placeholder="Leave empty for no discount"
                    className="studio-input font-mono-tabular disabled:opacity-60"
                    value={isFree ? '' : active.originalPointsCost ?? ''}
                    onChange={(e) =>
                      updateActive({
                        originalPointsCost:
                          e.target.value === '' ? undefined : Number(e.target.value),
                      })
                    }
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Availability Label</label>
                  <input
                    className="studio-input"
                    value={active.stockLabel}
                    onChange={(e) => updateActive({ stockLabel: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Stock Count</label>
                  <input
                    type="number"
                    min={0}
                    className="studio-input font-mono-tabular"
                    value={active.stockCount ?? 0}
                    onChange={(e) => updateActive({ stockCount: Math.max(0, Number(e.target.value)) })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">CTA Button Label</label>
                  <input
                    className="studio-input"
                    value={active.ctaLabel}
                    onChange={(e) => updateActive({ ctaLabel: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Eligibility Label</label>
                  <input
                    className="studio-input"
                    value={active.eligibility}
                    onChange={(e) => updateActive({ eligibility: e.target.value })}
                  />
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

                <div className="sm:col-span-2">
                  <ImageField
                    label="Artwork Image"
                    folder="rewards"
                    value={active.imagePath}
                    options={assetOptions}
                    runtimeMode={runtimeMode}
                    onChange={(imagePath) => updateActive({ imagePath })}
                    onImport={onImportImage}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Publisher / Note</label>
                  <input
                    className="studio-input"
                    value={active.publisherNote}
                    onChange={(e) => updateActive({ publisherNote: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Region Availability</label>
                  <input
                    className="studio-input"
                    value={active.regionEligibility}
                    onChange={(e) => updateActive({ regionEligibility: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Expiration Label</label>
                  <input
                    className="studio-input"
                    value={active.expiresLabel}
                    onChange={(e) => updateActive({ expiresLabel: e.target.value })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">
                    External Official Link (optional https://)
                  </label>
                  <input
                    className="studio-input"
                    placeholder="https://..."
                    value={active.externalUrl ?? ''}
                    onChange={(e) => updateActive({ externalUrl: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2 space-y-3 rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-[#E9E0DC]">Game Accounts</p>
                      <p className="mt-0.5 text-[11px] text-[#A99E9E]">
                        Each account holds one account name and one password. Add as many accounts
                        as you need. Every account is shown on the website claim window.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={addCredential}
                      className="studio-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Account</span>
                    </button>
                  </div>

                  {(active.credentials ?? []).length === 0 ? (
                    <p className="rounded-lg border border-dashed border-[#E9E0DC]/15 px-3 py-2 text-[11px] text-[#A99E9E]">
                      No account added yet. Click Add Account to add an account name and password.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {(active.credentials ?? []).map((cred, idx) => (
                        <div
                          key={idx}
                          className="space-y-2 rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/70 p-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#D69A85]">
                              Account #{idx + 1}
                            </p>
                            <button
                              type="button"
                              onClick={() => removeCredential(idx)}
                              className="studio-btn-ghost inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-2.5 text-[#D69A85]"
                              aria-label={`Remove account ${idx + 1}`}
                              title={`Remove account ${idx + 1}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="text-[11px]">Remove</span>
                            </button>
                          </div>
                          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">
                                Account Name
                              </label>
                              <input
                                className="studio-input font-mono-tabular"
                                placeholder="e.g. steammail@example.com"
                                value={cred.accountName ?? ''}
                                onChange={(e) =>
                                  updateCredential(idx, { accountName: e.target.value })
                                }
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs text-[#A99E9E]">
                                Password
                              </label>
                              <input
                                className="studio-input font-mono-tabular"
                                placeholder="Account password"
                                value={cred.accountPassword ?? ''}
                                onChange={(e) =>
                                  updateCredential(idx, { accountPassword: e.target.value })
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Claim Instructions</label>
                  <textarea
                    rows={2}
                    className="studio-input"
                    value={active.distributionInstructions}
                    onChange={(e) => updateActive({ distributionInstructions: e.target.value })}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Terms Summary</label>
                  <textarea
                    rows={2}
                    className="studio-input"
                    value={active.termsSummary}
                    onChange={(e) => updateActive({ termsSummary: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#E9E0DC]/10 pt-3">
                <label className="inline-flex items-center gap-2 text-xs text-[#E9E0DC]">
                  <input
                    type="checkbox"
                    checked={active.featured}
                    onChange={(e) => updateActive({ featured: e.target.checked })}
                    className="accent-[#98434B]"
                  />
                  <span>Featured item</span>
                </label>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
