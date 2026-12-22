import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FolderOpen,
  Gift,
  Globe,
  LayoutDashboard,
  LayoutTemplate,
  Loader2,
  MonitorPlay,
  RefreshCw,
  Rocket,
  RotateCw,
  Save,
  Settings,
  Sparkles,
  Tag,
} from 'lucide-react';
import { EventsEditor } from './components/EventsEditor';
import { HomepageEditor } from './components/HomepageEditor';
import { OffersEditor } from './components/OffersEditor';
import { PublishView } from './components/PublishView';
import { RewardsEditor } from './components/RewardsEditor';
import { SettingsEditor } from './components/SettingsEditor';
import { SurveysEditor } from './components/SurveysEditor';
import {
  createStudioApi,
  resolveStudioImageSrc,
  type UnifiedStudioApi,
} from './studioApi';
import './studioStyles.css';
import type { ContentFiles, ProjectState, StudioTab } from './types';

interface StudioAppProps {
  onBackToWebsite?: () => void;
  onContentSaved?: (filename: keyof ContentFiles) => void;
}

export default function App({ onBackToWebsite, onContentSaved }: StudioAppProps = {}) {
  const [api, setApi] = useState<UnifiedStudioApi | null>(null);
  const [tab, setTab] = useState<StudioTab>('overview');
  const [state, setState] = useState<ProjectState>({
    projectRoot: null,
    files: null,
    assets: {},
  });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [savingCount, setSavingCount] = useState(0);
  const [siteBuilding, setSiteBuilding] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewKey, setPreviewKey] = useState(0);
  const [previewLoading, setPreviewLoading] = useState(false);

  const pendingPayloadsRef = useRef<Partial<ContentFiles>>({});
  const timersRef = useRef<Partial<Record<keyof ContentFiles, number>>>({});
  const toastTimerRef = useRef<number | null>(null);

  const flash = useCallback((msg: string) => {
    setStatusToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStatusToast(null), 2200);
  }, []);

  const syncPendingBadge = useCallback(() => {
    setPendingCount(Object.keys(pendingPayloadsRef.current).length);
  }, []);

  const flushFile = useCallback(
    async <K extends keyof ContentFiles>(filename: K) => {
      if (!api) return;
      const timer = timersRef.current[filename];
      if (timer) {
        window.clearTimeout(timer);
        delete timersRef.current[filename];
      }
      const payload = pendingPayloadsRef.current[filename];
      if (!payload) return;
      delete pendingPayloadsRef.current[filename];
      syncPendingBadge();

      setSavingCount((c) => c + 1);
      setErrorMsg(null);
      try {
        await api.saveFile(filename, payload);
        onContentSaved?.(filename);
        flash(`Saved ${filename}`);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : `Failed to save ${filename}`);
      } finally {
        setSavingCount((c) => Math.max(0, c - 1));
      }
    },
    [api, flash, onContentSaved, syncPendingBadge],
  );

  const flushAll = useCallback(async () => {
    const keys = Object.keys(pendingPayloadsRef.current) as Array<keyof ContentFiles>;
    for (const key of keys) {
      await flushFile(key);
    }
  }, [flushFile]);

  useEffect(() => {
    let active = true;
    createStudioApi()
      .then(async (nextApi) => {
        if (!active) return;
        setApi(nextApi);
        if (nextApi.mode !== 'unavailable') {
          const initial = await nextApi.getInitialState();
          if (active) setState(initial);
        }
      })
      .catch((err) => {
        if (active) setErrorMsg(err instanceof Error ? err.message : 'Unable to initialize Studio.');
      });
    return () => {
      active = false;
    };
  }, [onBackToWebsite]);

  useEffect(() => {
    return () => {
      Object.values(timersRef.current).forEach((t) => {
        if (t) window.clearTimeout(t);
      });
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Listen for automatic website rebuilds after saves.
  useEffect(() => {
    if (!api || api.mode !== 'electron' || !api.onSiteUpdated) return;
    const unsubscribe = api.onSiteUpdated((event) => {
      if (event.live) {
        setPreviewKey((k) => k + 1);
        return;
      }
      if (event.building) {
        setSiteBuilding(true);
        return;
      }
      setSiteBuilding(false);
      if (event.ok) {
        flash('Website dist/ rebuilt with your changes');
        setPreviewKey((k) => k + 1);
      } else if ((event.output || '').includes('Could not run npm')) {
        flash('Preview updated. Install Node.js + npm to rebuild dist/.');
      } else {
        const tail = (event.output || '').trim().split('\n').slice(-3).join(' ');
        setErrorMsg(`Website build failed: ${tail || 'see Validate & Publish for details.'}`);
      }
    });
    api.getSiteStatus?.().then((status) => {
      setSiteBuilding(status.building);
    }).catch(() => undefined);
    return unsubscribe;
  }, [api, flash]);

  const loadPreviewUrl = useCallback(async () => {
    if (!api || api.mode !== 'electron' || !api.getPreviewUrl) return;
    setPreviewLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.getPreviewUrl();
      setPreviewUrl(res.url);
      setPreviewKey((k) => k + 1);
    } catch (err) {
      setPreviewUrl(null);
      setErrorMsg(err instanceof Error ? err.message : 'Could not load website preview.');
    } finally {
      setPreviewLoading(false);
    }
  }, [api]);

  useEffect(() => {
    if (tab === 'preview') {
      void loadPreviewUrl();
    }
  }, [tab, state.projectRoot, loadPreviewUrl]);

  const scheduleSave = useCallback(
    <K extends keyof ContentFiles>(filename: K, payload: ContentFiles[K]) => {
      setErrorMsg(null);
      setState((prev) =>
        prev.files ? { ...prev, files: { ...prev.files, [filename]: payload } } : prev,
      );
      pendingPayloadsRef.current[filename] = payload;
      syncPendingBadge();

      const existing = timersRef.current[filename];
      if (existing) window.clearTimeout(existing);
      timersRef.current[filename] = window.setTimeout(() => {
        void flushFile(filename);
      }, 350);
    },
    [flushFile, syncPendingBadge],
  );

  const handleRenameId = useCallback(
    (kind: 'reward' | 'task' | 'offer' | 'event', oldId: string, newId: string) => {
      if (!oldId || !newId || oldId === newId || !state.files) return;
      const swap = (ids: string[]) => ids.map((id) => (id === oldId ? newId : id));
      const sections = state.files['homepage.json'].sections;
      if (sections.some((s) => s.selectedIds.includes(oldId))) {
        scheduleSave('homepage.json', {
          schemaVersion: 1,
          sections: sections.map((s) =>
            s.selectedIds.includes(oldId) ? { ...s, selectedIds: swap(s.selectedIds) } : s,
          ),
        });
      }
      if (kind === 'reward' || kind === 'event') {
        const offers = state.files['offers.json'].items;
        const updated = offers.map((o) =>
          kind === 'reward'
            ? o.associatedRewardId === oldId
              ? { ...o, associatedRewardId: newId }
              : o
            : o.associatedEventId === oldId
              ? { ...o, associatedEventId: newId }
              : o,
        );
        if (updated.some((o, i) => o !== offers[i])) {
          scheduleSave('offers.json', { schemaVersion: 1, items: updated });
        }
      }
    },
    [state.files, scheduleSave],
  );

  const handleOpenFolder = async () => {
    if (!api) return;
    await flushAll();
    setErrorMsg(null);
    try {
      const next = await api.pickProject();
      if (next) {
        setState(next);
        flash('Project loaded');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to open folder.');
    }
  };

  const handleReload = async () => {
    if (!api) return;
    Object.values(timersRef.current).forEach((t) => {
      if (t) window.clearTimeout(t);
    });
    timersRef.current = {};
    pendingPayloadsRef.current = {};
    syncPendingBadge();
    setErrorMsg(null);
    try {
      const next = await api.reloadProject();
      setState(next);
      flash('Reloaded from disk');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to reload.');
    }
  };

  const importImage = async (
    folder: 'homepage' | 'rewards' | 'tasks' | 'offers' | 'events',
    browserFile?: File,
  ): Promise<string | null> => {
    if (!api) return null;
    setErrorMsg(null);
    try {
      if (api.mode === 'electron') {
        const res = await api.importImage(folder);
        if (!res) return null;
        setState((prev) => ({ ...prev, assets: res.assets }));
        flash(`Imported ${res.imagePath}`);
        return res.imagePath;
      }
      if (api.uploadBrowserImage && browserFile) {
        const res = await api.uploadBrowserImage(folder, browserFile);
        setState((prev) => ({ ...prev, assets: res.assets }));
        flash(`Uploaded ${res.imagePath}`);
        return res.imagePath;
      }
      return null;
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
      return null;
    }
  };

  const handleBackToWebsite = async () => {
    await flushAll();
    onBackToWebsite?.();
  };

  if (!api) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141214] p-6 text-[#A99E9E]">
        <Loader2 className="h-6 w-6 animate-spin text-[#D69A85]" />
      </div>
    );
  }

  if (api.mode === 'unavailable') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141214] p-6">
        <div className="studio-panel max-w-md rounded-2xl p-8 text-center space-y-4">
          <img
            src="/assets/brand/lootlane-icon-512.png"
            alt="Lootlane logo"
            className="mx-auto h-12 w-12 rounded-xl object-contain"
          />
          <h1 className="text-xl font-bold text-[#E9E0DC]">Lootlane Studio</h1>
          <p className="text-sm leading-relaxed text-[#A99E9E]">
            Start the local dev server (<code className="font-mono-tabular text-[#D69A85]">npm run dev</code>)
            or launch the Windows desktop app inside <code className="font-mono-tabular text-[#D69A85]">lootlane-studio/</code> to
            edit project JSON files and images safely on disk.
          </p>
          {onBackToWebsite && (
            <button
              type="button"
              onClick={onBackToWebsite}
              className="studio-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Website</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!state.projectRoot || !state.files) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141214] p-6">
        <div className="studio-panel max-w-lg rounded-2xl p-8 space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1D191B] ring-1 ring-[#E9E0DC]/15">
            <span className="font-bold text-lg text-[#D69A85]">LL</span>
          </div>
          <div>
            <h1 className="text-2xl font-bold text-[#E9E0DC]">Lootlane Studio</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#A99E9E]">
              Offline Windows content editor for your file-based Lootlane project. Open the folder
              containing <code className="font-mono-tabular text-[#D69A85]">content/</code> and{' '}
              <code className="font-mono-tabular text-[#D69A85]">package.json</code>.
            </p>
          </div>

          {errorMsg && (
            <p className="rounded-lg border border-[#98434B]/60 bg-[#49232B]/45 px-4 py-2 text-xs text-[#E9E0DC]">
              {errorMsg}
            </p>
          )}

          <button
            type="button"
            onClick={() => void handleOpenFolder()}
            className="studio-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-semibold"
          >
            <FolderOpen className="h-4 w-4" />
            <span>Open Lootlane Project Folder</span>
          </button>
        </div>
      </div>
    );
  }

  const files = state.files;
  const freeCount = files['rewards.json'].items.filter((r) => r.accessType === 'free').length;
  const pointsCount = files['rewards.json'].items.filter((r) => r.accessType === 'points').length;
  const surveysCount = files['tasks.json'].items.length;
  const brandIconSrc = resolveStudioImageSrc('/assets/brand/lootlane-icon-512.png', api.mode);

  const navItems: Array<{ id: StudioTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'free-claims', label: 'Free Claims', icon: Sparkles, count: freeCount },
    { id: 'points-rewards', label: 'Points Rewards', icon: Gift, count: pointsCount },
    { id: 'surveys', label: 'Surveys', icon: ClipboardList, count: surveysCount },
    { id: 'offers', label: 'Offers', icon: Tag, count: files['offers.json'].items.length },
    { id: 'events', label: 'Events', icon: Calendar, count: files['events.json'].items.length },
    { id: 'homepage', label: 'Homepage', icon: LayoutTemplate },
    { id: 'settings', label: 'Settings', icon: Settings },
    { id: 'preview', label: 'Website Preview', icon: Globe },
    { id: 'publish', label: 'Validate & Publish', icon: Rocket },
  ];

  const saveLabel =
    savingCount > 0
      ? 'Saving to disk...'
      : pendingCount > 0
        ? `Unsaved (${pendingCount})`
        : 'All changes saved';

  return (
    <div className="flex min-h-screen bg-[#141214] text-[#E9E0DC]">
      <aside className="flex w-64 shrink-0 flex-col justify-between border-r border-[#E9E0DC]/10 bg-[#141214] p-3 lg:sticky lg:top-0 lg:h-screen">
        <div className="space-y-5">
          <div className="flex items-center gap-3 px-2 pt-2">
            {brandIconSrc ? (
              <img
                src={brandIconSrc}
                alt="Lootlane Studio logo"
                className="h-9 w-9 shrink-0 rounded-[10px] object-contain ring-1 ring-[#E9E0DC]/15"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#49232B] text-xs font-bold">
                LL
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#E9E0DC] whitespace-nowrap">Lootlane Studio</p>
              <p className="truncate font-mono-tabular text-[10px] text-[#A99E9E]" title={state.projectRoot}>
                {api.mode === 'electron' ? 'Desktop Offline' : 'Live Project Bridge'}
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#49232B]/75 text-[#E9E0DC] border border-[#D69A85]/25'
                      : 'text-[#A99E9E] hover:bg-[#1D191B] hover:text-[#E9E0DC] border border-transparent'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className={`h-4 w-4 ${active ? 'text-[#D69A85]' : 'text-[#A99E9E]'}`} />
                    <span>{item.label}</span>
                  </span>
                  {item.count !== undefined && (
                    <span className="font-mono-tabular text-xs text-[#A99E9E]">{item.count}</span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2 border-t border-[#E9E0DC]/10 pt-3">
          {onBackToWebsite && (
            <button
              type="button"
              onClick={() => void handleBackToWebsite()}
              className="studio-btn-primary flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>View Live Website</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleReload()}
            className="studio-btn-ghost flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Reload from Disk</span>
          </button>
          {api.mode === 'electron' && (
            <button
              type="button"
              onClick={() => void handleOpenFolder()}
              className="studio-btn-ghost flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
            >
              <FolderOpen className="h-3.5 w-3.5" />
              <span>Switch Project</span>
            </button>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col bg-gradient-to-br from-[#1D191B] via-[#171315] to-[#141214]">
        <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-[#E9E0DC]/10 bg-[#141214]/90 px-6 py-3 backdrop-blur-md">
          <div className="flex items-center gap-2 text-xs text-[#A99E9E] min-w-0">
            <span className="truncate font-mono-tabular" title={state.projectRoot}>
              {state.projectRoot}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {siteBuilding && (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#D69A85]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Updating website...</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-xs text-[#A99E9E]">
              {savingCount > 0 ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D69A85]" />
              ) : pendingCount > 0 ? (
                <Save className="h-3.5 w-3.5 text-[#D69A85]" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>{saveLabel}</span>
            </span>
            {pendingCount > 0 && (
              <button
                type="button"
                onClick={() => void flushAll()}
                className="studio-btn-primary rounded-lg px-3 py-1.5 text-xs font-semibold"
              >
                Save Now
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6 sm:p-7">
          {statusToast && (
            <div className="fixed right-6 bottom-6 z-50 rounded-lg border border-[#D69A85]/45 bg-[#49232B] px-4 py-2 text-xs font-medium text-[#E9E0DC] shadow-xl">
              {statusToast}
            </div>
          )}

          {errorMsg && (
            <div className="mb-4 rounded-xl border border-[#98434B]/60 bg-[#49232B]/45 px-4 py-3 text-xs text-[#E9E0DC]">
              {errorMsg}
            </div>
          )}

          {tab === 'overview' && (
            <div className="space-y-6 max-w-5xl">
              <div>
                <h1 className="text-2xl font-bold text-[#E9E0DC]">Project Overview</h1>
                <p className="mt-1 text-sm text-[#A99E9E]">
                  Connected directly to Lootlane&apos;s <code className="font-mono-tabular text-[#D69A85]">content/*.json</code>{' '}
                  files and <code className="font-mono-tabular text-[#D69A85]">public/assets/</code> folders — zero
                  cloud database, zero online CMS.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Free Claims (0 LP)', value: freeCount, go: 'free-claims' as const },
                  { label: 'Points Rewards', value: pointsCount, go: 'points-rewards' as const },
                  { label: 'Interactive Surveys', value: surveysCount, go: 'surveys' as const },
                  {
                    label: 'Enabled Home Sections',
                    value: files['homepage.json'].sections.filter((s) => s.enabled).length,
                    go: 'homepage' as const,
                  },
                ].map((stat) => (
                  <button
                    key={stat.label}
                    type="button"
                    onClick={() => setTab(stat.go)}
                    className="studio-panel rounded-2xl p-5 text-left transition-colors hover:border-[#D69A85]/45"
                  >
                    <p className="text-xs text-[#A99E9E]">{stat.label}</p>
                    <p className="font-mono-tabular mt-2 text-3xl font-bold text-[#E9E0DC]">
                      {stat.value}
                    </p>
                  </button>
                ))}
              </div>

              <div className="studio-panel rounded-2xl p-6 space-y-2 text-xs leading-relaxed text-[#A99E9E]">
                <p className="text-sm font-bold text-[#E9E0DC]">Publishing Workflow</p>
                <p>1. Edit Free Claims, Points Rewards, Surveys, Offers, Events, or Homepage sections — changes auto-save atomically to disk.</p>
                <p>2. Upload local images — files save cleanly into <code className="font-mono-tabular text-[#D69A85]">public/assets/&lt;category&gt;/</code>.</p>
                <p>3. Open Validate &amp; Publish to run JSON &amp; image validation, build <code className="font-mono-tabular text-[#D69A85]">dist/</code>, and preview live.</p>
              </div>
            </div>
          )}

          {tab === 'free-claims' && (
            <RewardsEditor
              mode="free"
              allRewards={files['rewards.json'].items}
              offers={files['offers.json'].items}
              homepageSections={files['homepage.json'].sections}
              assetOptions={state.assets.rewards ?? []}
              runtimeMode={api.mode}
              onSave={(items) => scheduleSave('rewards.json', { schemaVersion: 1, items })}
              onSaveHomepage={(sections) =>
                scheduleSave('homepage.json', { schemaVersion: 1, sections })
              }
              onRenameId={(oldId, newId) => handleRenameId('reward', oldId, newId)}
              onImportImage={importImage}
            />
          )}

          {tab === 'points-rewards' && (
            <RewardsEditor
              mode="points"
              allRewards={files['rewards.json'].items}
              offers={files['offers.json'].items}
              homepageSections={files['homepage.json'].sections}
              assetOptions={state.assets.rewards ?? []}
              runtimeMode={api.mode}
              onSave={(items) => scheduleSave('rewards.json', { schemaVersion: 1, items })}
              onSaveHomepage={(sections) =>
                scheduleSave('homepage.json', { schemaVersion: 1, sections })
              }
              onRenameId={(oldId, newId) => handleRenameId('reward', oldId, newId)}
              onImportImage={importImage}
            />
          )}

          {tab === 'surveys' && (
            <SurveysEditor
              tasks={files['tasks.json'].items}
              homepageSections={files['homepage.json'].sections}
              assetOptions={state.assets.tasks ?? []}
              runtimeMode={api.mode}
              onSave={(items) => scheduleSave('tasks.json', { schemaVersion: 1, items })}
              onSaveHomepage={(sections) =>
                scheduleSave('homepage.json', { schemaVersion: 1, sections })
              }
              onRenameId={(oldId, newId) => handleRenameId('task', oldId, newId)}
              onImportImage={importImage}
            />
          )}

          {tab === 'offers' && (
            <OffersEditor
              offers={files['offers.json'].items}
              rewards={files['rewards.json'].items}
              events={files['events.json'].items}
              homepageSections={files['homepage.json'].sections}
              assetOptions={state.assets.offers ?? []}
              runtimeMode={api.mode}
              onSave={(items) => scheduleSave('offers.json', { schemaVersion: 1, items })}
              onSaveHomepage={(sections) =>
                scheduleSave('homepage.json', { schemaVersion: 1, sections })
              }
              onRenameId={(oldId, newId) => handleRenameId('offer', oldId, newId)}
              onImportImage={importImage}
            />
          )}

          {tab === 'events' && (
            <EventsEditor
              events={files['events.json'].items}
              homepageSections={files['homepage.json'].sections}
              assetOptions={state.assets.events ?? []}
              runtimeMode={api.mode}
              onSave={(items) => scheduleSave('events.json', { schemaVersion: 1, items })}
              onSaveHomepage={(sections) =>
                scheduleSave('homepage.json', { schemaVersion: 1, sections })
              }
              onRenameId={(oldId, newId) => handleRenameId('event', oldId, newId)}
              onImportImage={importImage}
            />
          )}

          {tab === 'homepage' && (
            <HomepageEditor
              sections={files['homepage.json'].sections}
              rewards={files['rewards.json'].items}
              tasks={files['tasks.json'].items}
              offers={files['offers.json'].items}
              events={files['events.json'].items}
              assetOptions={state.assets.homepage ?? []}
              runtimeMode={api.mode}
              onSave={(sections) => scheduleSave('homepage.json', { schemaVersion: 1, sections })}
              onImportImage={importImage}
            />
          )}

          {tab === 'settings' && (
            <SettingsEditor
              settings={files['settings.json']}
              onSave={(next) => scheduleSave('settings.json', next)}
            />
          )}

          {tab === 'preview' && (
            <div className="flex h-[calc(100vh-9rem)] flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold text-[#E9E0DC]">Website Preview</h1>
                  <p className="mt-1 text-xs text-[#A99E9E]">
                    Live preview of the built Lootlane website. It reloads automatically after you save changes in Studio.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void loadPreviewUrl()}
                    className="studio-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
                  >
                    <RotateCw className="h-3.5 w-3.5" />
                    <span>Reload Preview</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void (async () => {
                        await flushAll();
                        await api.openPreviewWindow?.().catch((err) =>
                          setErrorMsg(err instanceof Error ? err.message : 'Could not open preview window.'),
                        );
                      })()
                    }
                    className="studio-btn-ghost inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium"
                  >
                    <MonitorPlay className="h-3.5 w-3.5" />
                    <span>Open in Window</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void (async () => {
                        await flushAll();
                        await api.openPreview().catch((err) =>
                          setErrorMsg(err instanceof Error ? err.message : 'Could not open preview.'),
                        );
                      })()
                    }
                    className="studio-btn-primary inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Open in Browser</span>
                  </button>
                </div>
              </div>

              <div className="studio-panel relative flex-1 overflow-hidden rounded-2xl">
                {previewLoading && !previewUrl ? (
                  <div className="flex h-full items-center justify-center text-xs text-[#A99E9E]">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#D69A85]" />
                    <span>Building and loading the website...</span>
                  </div>
                ) : previewUrl ? (
                  <iframe
                    key={previewKey}
                    src={previewUrl}
                    title="Lootlane Website Preview"
                    className="h-full w-full border-0 bg-[#141214]"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-6 text-center text-xs text-[#A99E9E]">
                    Preview is not available. Open the Lootlane project folder first, then click Reload Preview.
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'publish' && (
            <PublishView
              runtimeMode={api.mode}
              onValidate={async () => {
                await flushAll();
                return api.validateContent();
              }}
              onBuild={async () => {
                await flushAll();
                return api.buildSite();
              }}
              onPreview={async () => {
                await flushAll();
                return api.openPreview();
              }}
              onOpenDist={async () => {
                await flushAll();
                return api.openDistFolder();
              }}
            />
          )}
        </main>
      </div>
    </div>
  );
}
