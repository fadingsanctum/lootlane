import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import type { StudioRuntimeMode } from '../studioApi';
import type { HomepageSectionRecord, SurveyQuestion, SurveyVibe, TaskRecord } from '../types';
import { slugify } from '../types';
import { ImageField } from './ImageField';

interface SurveysEditorProps {
  tasks: TaskRecord[];
  assetOptions: string[];
  runtimeMode: StudioRuntimeMode;
  homepageSections?: HomepageSectionRecord[];
  onSave: (nextItems: TaskRecord[]) => void;
  onSaveHomepage?: (sections: HomepageSectionRecord[]) => void;
  onRenameId?: (oldId: string, newId: string) => void;
  onImportImage: (folder: 'tasks', browserFile?: File) => Promise<string | null>;
}

const VIBES: SurveyVibe[] = ['chaos', 'chill', 'tryhard', 'goblin'];

function makeNewSurvey(sortOrder: number): TaskRecord {
  return {
    id: `gaming-survey-${Date.now()}`,
    taskKind: 'survey',
    title: 'New Gaming Survey',
    description: 'Share your thoughts in a fun multi-question gaming poll.',
    category: 'Sponsored Surveys',
    rewardPoints: 400,
    estimatedMinutes: 9,
    difficulty: 'In-Depth',
    frequency: 'One-time',
    requirements: 'Complete all questions to see your verdict and proposed LP value.',
    sponsorLabel: 'Lootlane Research',
    imagePath: '',
    regionEligibility: 'Global',
    ageRequirement: '13+',
    startsLabel: 'Active Now',
    expiresLabel: 'Open Season',
    externalUrl: '',
    ctaLabel: 'Start Survey',
    featured: false,
    status: 'published',
    sortOrder,
    survey: {
      shortTag: 'SURVEY',
      badgeLabel: 'Player Poll',
      questions: [
        {
          id: 'q1',
          prompt: 'Which type of challenge keeps you playing the longest?',
          options: [
            { id: 'a', label: 'Brutal boss fights', reaction: 'Zero fear detected.', vibe: 'tryhard' },
            { id: 'b', label: 'Exploration & secrets', reaction: 'Every wall gets checked.', vibe: 'goblin' },
            { id: 'c', label: 'Chaotic co-op moments', reaction: 'Friendly fire enabled.', vibe: 'chaos' },
            { id: 'd', label: 'Relaxed story pacing', reaction: 'Peak evening vibes.', vibe: 'chill' },
          ],
        },
      ],
      verdicts: {
        chaos: { vibe: 'chaos', title: 'Agent of Chaos', tagline: 'You play for the hilarious clips.' },
        chill: { vibe: 'chill', title: 'Zen Strategist', tagline: 'Good vibes over rage quits.' },
        tryhard: { vibe: 'tryhard', title: 'Apex Competitor', tagline: 'Frames and discipline win.' },
        goblin: { vibe: 'goblin', title: 'Loot Completionist', tagline: 'Every chest must be opened.' },
      },
    },
  };
}

export function SurveysEditor({
  tasks,
  assetOptions,
  runtimeMode,
  homepageSections,
  onSave,
  onSaveHomepage,
  onRenameId,
  onImportImage,
}: SurveysEditorProps) {
  const ordered = tasks.slice().sort((a, b) => a.sortOrder - b.sortOrder);
  const [selectedId, setSelectedId] = useState<string | null>(ordered[0]?.id ?? null);
  const [slugDraft, setSlugDraft] = useState<string>(ordered[0]?.id ?? '');
  const [slugError, setSlugError] = useState<string | null>(null);

  const active = ordered.find((t) => t.id === selectedId) ?? ordered[0] ?? null;

  useEffect(() => {
    setSlugDraft(active?.id ?? '');
    setSlugError(null);
  }, [active?.id]);

  const commit = (next: TaskRecord[]) => {
    const reindexed = next.map((item, idx) => ({ ...item, sortOrder: idx + 1 }));
    onSave(reindexed);
  };

  const updateActive = (patch: Partial<TaskRecord>) => {
    if (!active) return;
    commit(ordered.map((t) => (t.id === active.id ? { ...t, ...patch } : t)));
  };

  const commitSlug = () => {
    if (!active) return;
    const normalized = slugify(slugDraft);
    if (normalized === active.id) {
      setSlugDraft(active.id);
      setSlugError(null);
      return;
    }
    if (ordered.some((t) => t.id === normalized)) {
      setSlugError(`ID "${normalized}" already exists.`);
      return;
    }
    setSlugError(null);
    onRenameId?.(active.id, normalized);
    setSelectedId(normalized);
    updateActive({ id: normalized });
  };

  const handleMoveSurvey = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= ordered.length) return;
    const copy = ordered.slice();
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    commit(copy);
  };

  const handleDuplicateSurvey = (item: TaskRecord) => {
    const copy: TaskRecord = {
      ...item,
      id: `${slugify(item.id)}-copy-${Math.floor(Math.random() * 900 + 100)}`,
      title: `${item.title} (Copy)`,
      status: 'draft',
    };
    setSelectedId(copy.id);
    commit([...ordered, copy]);
  };

  const updateQuestion = (qIdx: number, updater: (q: SurveyQuestion) => SurveyQuestion) => {
    if (!active?.survey) return;
    const questions = active.survey.questions.map((q, idx) => (idx === qIdx ? updater(q) : q));
    updateActive({ survey: { ...active.survey, questions } });
  };

  const moveQuestion = (qIdx: number, delta: -1 | 1) => {
    if (!active?.survey) return;
    const target = qIdx + delta;
    if (target < 0 || target >= active.survey.questions.length) return;
    const copy = active.survey.questions.slice();
    const [moved] = copy.splice(qIdx, 1);
    copy.splice(target, 0, moved);
    updateActive({ survey: { ...active.survey, questions: copy } });
  };

  const addQuestion = () => {
    if (!active?.survey) return;
    const nextQ: SurveyQuestion = {
      id: `q-${Date.now()}`,
      prompt: 'New question prompt?',
      options: [
        { id: `opt-${Date.now()}-a`, label: 'Option A', reaction: 'Nice pick!', vibe: 'chill' },
        { id: `opt-${Date.now()}-b`, label: 'Option B', reaction: 'Bold choice!', vibe: 'chaos' },
      ],
    };
    updateActive({
      survey: { ...active.survey, questions: [...active.survey.questions, nextQ] },
    });
  };

  const addOption = (qIdx: number) => {
    updateQuestion(qIdx, (prev) => ({
      ...prev,
      options: [
        ...prev.options,
        { id: `opt-${Date.now()}`, label: 'New option', reaction: 'Interesting pick!', vibe: 'goblin' },
      ],
    }));
  };

  const removeOption = (qIdx: number, oIdx: number) => {
    updateQuestion(qIdx, (prev) => {
      if (prev.options.length <= 2) return prev;
      return { ...prev, options: prev.options.filter((_, i) => i !== oIdx) };
    });
  };

  const handleDelete = (item: TaskRecord) => {
    if (!window.confirm(`Delete survey "${item.title}"?`)) return;
    const next = ordered.filter((t) => t.id !== item.id);
    setSelectedId(next[0]?.id ?? null);
    commit(next);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#E9E0DC]">Surveys Manager</h1>
          <p className="mt-1 text-xs text-[#A99E9E]">
            Edit the interactive gaming surveys inside content/tasks.json — metadata, LP rewards,
            questions, answer choices, reactions, and verdicts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const created = makeNewSurvey(ordered.length + 1);
            setSelectedId(created.id);
            commit([...ordered, created]);
            if (
              onSaveHomepage &&
              (homepageSections ?? []).some((s) => s.sectionType === 'available_tasks')
            ) {
              onSaveHomepage(
                (homepageSections ?? []).map((s) =>
                  s.sectionType === 'available_tasks' && !s.selectedIds.includes(created.id)
                    ? { ...s, selectedIds: [...s.selectedIds, created.id] }
                    : s,
                ),
              );
            }
          }}
          className="studio-btn-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold"
        >
          <Plus className="h-4 w-4" />
          <span>Add Survey</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="studio-panel rounded-2xl p-3 space-y-2 lg:col-span-4 max-h-[72vh] overflow-y-auto">
          {ordered.map((task, idx) => (
            <div
              key={task.id}
              onClick={() => setSelectedId(task.id)}
              className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                active?.id === task.id
                  ? 'border-[#D69A85]/60 bg-[#49232B]/45'
                  : 'border-[#E9E0DC]/8 bg-[#141214]/60 hover:border-[#98434B]/50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#E9E0DC]">{task.title}</p>
                  <p className="mt-0.5 font-mono-tabular text-[11px] text-[#A99E9E]">
                    +{task.rewardPoints} LP · {task.survey?.questions.length ?? 0}q ·{' '}
                    {task.estimatedMinutes}m · {task.status}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveSurvey(idx, -1);
                    }}
                    disabled={idx === 0}
                    className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                    aria-label="Move survey up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveSurvey(idx, 1);
                    }}
                    disabled={idx === ordered.length - 1}
                    className="rounded p-1 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                    aria-label="Move survey down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="studio-panel rounded-2xl p-5 lg:col-span-8 space-y-5 max-h-[72vh] overflow-y-auto">
          {!active ? (
            <p className="text-sm text-[#A99E9E]">Select a survey to edit.</p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E9E0DC]/10 pb-3">
                <span className="font-mono-tabular text-xs text-[#D69A85]">ID: {active.id}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDuplicateSurvey(active)}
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
                      updateActive({ status: e.target.value as TaskRecord['status'] })
                    }
                  >
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                    <option value="paused">Paused</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">LP Payout</label>
                  <input
                    type="number"
                    min={0}
                    className="studio-input font-mono-tabular"
                    value={active.rewardPoints}
                    onChange={(e) => updateActive({ rewardPoints: Math.max(0, Number(e.target.value)) })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Estimated Minutes</label>
                  <input
                    type="number"
                    min={1}
                    className="studio-input font-mono-tabular"
                    value={active.estimatedMinutes}
                    onChange={(e) => updateActive({ estimatedMinutes: Math.max(1, Number(e.target.value)) })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Difficulty Label</label>
                  <input
                    className="studio-input"
                    value={active.difficulty}
                    onChange={(e) => updateActive({ difficulty: e.target.value })}
                  />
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
                  <label className="mb-1 block text-xs text-[#A99E9E]">Sponsor Label</label>
                  <input
                    className="studio-input"
                    value={active.sponsorLabel}
                    onChange={(e) => updateActive({ sponsorLabel: e.target.value })}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs text-[#A99E9E]">Frequency</label>
                  <input
                    className="studio-input"
                    value={active.frequency}
                    onChange={(e) => updateActive({ frequency: e.target.value })}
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
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs text-[#E9E0DC]">
                    <input
                      type="checkbox"
                      checked={active.featured}
                      onChange={(e) => updateActive({ featured: e.target.checked })}
                      className="accent-[#98434B]"
                    />
                    <span>Featured survey</span>
                  </label>
                </div>
                {active.survey && (
                  <>
                    <div>
                      <label className="mb-1 block text-xs text-[#A99E9E]">Short Tag</label>
                      <input
                        className="studio-input"
                        value={active.survey.shortTag}
                        onChange={(e) =>
                          updateActive({ survey: { ...active.survey!, shortTag: e.target.value } })
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#A99E9E]">Badge Label</label>
                      <input
                        className="studio-input"
                        value={active.survey.badgeLabel}
                        onChange={(e) =>
                          updateActive({ survey: { ...active.survey!, badgeLabel: e.target.value } })
                        }
                      />
                    </div>
                  </>
                )}
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Description</label>
                  <textarea
                    rows={2}
                    className="studio-input"
                    value={active.description}
                    onChange={(e) => updateActive({ description: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs text-[#A99E9E]">Requirements Note</label>
                  <input
                    className="studio-input"
                    value={active.requirements}
                    onChange={(e) => updateActive({ requirements: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <ImageField
                    label="Survey Banner Image"
                    folder="tasks"
                    value={active.imagePath}
                    options={assetOptions}
                    runtimeMode={runtimeMode}
                    onChange={(imagePath) => updateActive({ imagePath })}
                    onImport={onImportImage}
                  />
                </div>
              </div>

              {active.survey && (
                <div className="space-y-4 border-t border-[#E9E0DC]/10 pt-4">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#E9E0DC]">
                      Questions ({active.survey.questions.length})
                    </h2>
                    <button
                      type="button"
                      onClick={addQuestion}
                      className="studio-btn-ghost inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Question</span>
                    </button>
                  </div>

                  {active.survey.questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="space-y-2.5 rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/65 p-4"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular text-xs text-[#D69A85]">Q{qIdx + 1}</span>
                        <input
                          className="studio-input flex-1"
                          value={q.prompt}
                          onChange={(e) =>
                            updateQuestion(qIdx, (prev) => ({ ...prev, prompt: e.target.value }))
                          }
                        />
                        <button
                          type="button"
                          disabled={qIdx === 0}
                          onClick={() => moveQuestion(qIdx, -1)}
                          className="rounded p-1.5 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                          aria-label="Move question up"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={qIdx === active.survey!.questions.length - 1}
                          onClick={() => moveQuestion(qIdx, 1)}
                          className="rounded p-1.5 text-[#A99E9E] hover:text-[#E9E0DC] disabled:opacity-30"
                          aria-label="Move question down"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={active.survey!.questions.length <= 1}
                          onClick={() => {
                            if (!active.survey || active.survey.questions.length <= 1) return;
                            const nextQs = active.survey.questions.filter((_, i) => i !== qIdx);
                            updateActive({ survey: { ...active.survey, questions: nextQs } });
                          }}
                          className="rounded p-1.5 text-[#A99E9E] hover:text-[#D69A85] disabled:opacity-30"
                          aria-label="Remove question"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        {q.options.map((opt, oIdx) => (
                          <div key={opt.id} className="grid grid-cols-1 gap-1.5 sm:grid-cols-12">
                            <input
                              className="studio-input sm:col-span-4"
                              value={opt.label}
                              placeholder="Option text"
                              onChange={(e) =>
                                updateQuestion(qIdx, (prev) => ({
                                  ...prev,
                                  options: prev.options.map((o, i) =>
                                    i === oIdx ? { ...o, label: e.target.value } : o,
                                  ),
                                }))
                              }
                            />
                            <input
                              className="studio-input sm:col-span-5"
                              value={opt.reaction}
                              placeholder="Witty reaction"
                              onChange={(e) =>
                                updateQuestion(qIdx, (prev) => ({
                                  ...prev,
                                  options: prev.options.map((o, i) =>
                                    i === oIdx ? { ...o, reaction: e.target.value } : o,
                                  ),
                                }))
                              }
                            />
                            <select
                              className="studio-input sm:col-span-2"
                              value={opt.vibe}
                              onChange={(e) =>
                                updateQuestion(qIdx, (prev) => ({
                                  ...prev,
                                  options: prev.options.map((o, i) =>
                                    i === oIdx ? { ...o, vibe: e.target.value as SurveyVibe } : o,
                                  ),
                                }))
                              }
                            >
                              {VIBES.map((v) => (
                                <option key={v} value={v}>
                                  {v}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={q.options.length <= 2}
                              onClick={() => removeOption(qIdx, oIdx)}
                              className="flex items-center justify-center rounded-lg border border-[#E9E0DC]/10 text-[#A99E9E] hover:text-[#D69A85] disabled:opacity-30 sm:col-span-1"
                              aria-label="Remove option"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        onClick={() => addOption(qIdx)}
                        className="studio-btn-ghost inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Option</span>
                      </button>
                    </div>
                  ))}

                  <div className="space-y-2 border-t border-[#E9E0DC]/10 pt-3">
                    <h2 className="text-sm font-bold text-[#E9E0DC]">Gamer Verdicts</h2>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {VIBES.map((vibe) => (
                        <div key={vibe} className="space-y-1 rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/60 p-3">
                          <span className="text-[11px] font-semibold uppercase text-[#D69A85]">
                            {vibe}
                          </span>
                          <input
                            className="studio-input"
                            value={active.survey!.verdicts[vibe]?.title ?? ''}
                            onChange={(e) =>
                              updateActive({
                                survey: {
                                  ...active.survey!,
                                  verdicts: {
                                    ...active.survey!.verdicts,
                                    [vibe]: {
                                      ...active.survey!.verdicts[vibe],
                                      vibe,
                                      title: e.target.value,
                                    },
                                  },
                                },
                              })
                            }
                          />
                          <input
                            className="studio-input"
                            value={active.survey!.verdicts[vibe]?.tagline ?? ''}
                            onChange={(e) =>
                              updateActive({
                                survey: {
                                  ...active.survey!,
                                  verdicts: {
                                    ...active.survey!.verdicts,
                                    [vibe]: {
                                      ...active.survey!.verdicts[vibe],
                                      vibe,
                                      tagline: e.target.value,
                                    },
                                  },
                                },
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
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
