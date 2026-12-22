import { useCallback, useEffect, useRef, useState } from 'react';
import { AmbientBackdrop } from './components/AmbientBackdrop';
import { DetailActionModal } from './components/DetailActionModal';
import { FunSurveyModal } from './components/FunSurveyModal';
import { HomeView } from './components/HomeView';
import { RewardsView } from './components/RewardsView';
import { Sidebar } from './components/Sidebar';
import { TasksView } from './components/TasksView';
import { TopBar } from './components/TopBar';
import {
  isSafeExternalUrl,
  loadCatalogFromContent,
  type LootlaneCatalogBundle,
} from './lib/content';
import {
  applyThemeToDocument,
  loadThemePrefs,
  saveThemePrefs,
  type ThemePreferences,
} from './lib/theme';
import {
  isSurveyAvailable,
  loadWallet,
  saveWallet,
  surveyCooldownRemainingMs,
  type LootlaneWallet,
} from './lib/wallet';
import type {
  DetailModalPayload,
  LootlaneSection,
  SurveyPayload,
  TaskItem,
} from './types/lootlane';

function sectionFromHash(): LootlaneSection {
  const raw = window.location.hash.replace(/^#\/?/, '').toLowerCase();
  if (raw === 'tasks' || raw === 'rewards' || raw === 'free-claims') return raw;
  return 'home';
}

export default function App() {
  const [catalog, setCatalog] = useState<LootlaneCatalogBundle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<LootlaneSection>(sectionFromHash);
  const [themePrefs, setThemePrefs] = useState<ThemePreferences>(loadThemePrefs);
  const [wallet, setWallet] = useState<LootlaneWallet>(loadWallet);
  const walletRef = useRef<LootlaneWallet>(wallet);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSurvey, setActiveSurvey] = useState<(TaskItem & { survey: SurveyPayload }) | null>(
    null,
  );
  const [detailPayload, setDetailPayload] = useState<DetailModalPayload | null>(null);

  useEffect(() => {
    let active = true;
    loadCatalogFromContent()
      .then((data) => {
        if (active) setCatalog(data);
      })
      .catch((err) => {
        if (active) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load website content.');
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    applyThemeToDocument(themePrefs);
    saveThemePrefs(themePrefs);
  }, [themePrefs]);

  useEffect(() => {
    walletRef.current = wallet;
    saveWallet(wallet);
  }, [wallet]);

  const applyWallet = useCallback((next: LootlaneWallet) => {
    walletRef.current = next;
    setWallet(next);
  }, []);

  const handleSurveyComplete = useCallback(
    (task: TaskItem): boolean => {
      const prev = walletRef.current;
      if (!isSurveyAvailable(prev, task.id)) return false;
      if (!(task.rewardPoints > 0)) return false;
      applyWallet({
        ...prev,
        lp: prev.lp + task.rewardPoints,
        completedSurveyAt: { ...prev.completedSurveyAt, [task.id]: Date.now() },
      });
      return true;
    },
    [applyWallet],
  );

  const getSurveyCooldownRemainingMs = useCallback(
    (taskId: string) => surveyCooldownRemainingMs(wallet, taskId),
    [wallet],
  );

  const handleClaimReward = useCallback(
    (rewardId: string, cost: number): boolean => {
      const prev = walletRef.current;
      if (prev.claimedRewardIds.includes(rewardId)) return true;
      if (cost > 0 && prev.lp < cost) return false;
      applyWallet({
        ...prev,
        lp: Math.max(0, prev.lp - cost),
        claimedRewardIds: [...prev.claimedRewardIds, rewardId],
      });
      return true;
    },
    [applyWallet],
  );

  useEffect(() => {
    const onHashChange = () => setActiveSection(sectionFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (!catalog) return;
    const s = catalog.siteSettings;
    document.title = `${s.siteTitle} — ${s.siteTagline}`;
    const setMeta = (selector: string, attr: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        const [key, name] = selector.replace(/^meta\[/, '').replace(/\]$/, '').split('=');
        el.setAttribute(key, name.replace(/["']/g, ''));
        document.head.appendChild(el);
      }
      el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', s.metaDescription);
    setMeta('meta[property="og:description"]', 'content', s.metaDescription);
    setMeta('meta[property="og:title"]', 'content', `${s.siteTitle} — ${s.siteTagline}`);
  }, [catalog]);

  if (!catalog) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#141214] p-6 text-center text-sm text-[#E9E0DC]">
        {loadError ? (
          <div className="max-w-md space-y-2">
            <p className="font-semibold">Could not load Lootlane content</p>
            <p className="text-[#A99E9E]">{loadError}</p>
          </div>
        ) : (
          <p className="text-[#A99E9E]">Loading Lootlane...</p>
        )}
      </div>
    );
  }

  const siteSettings = catalog.siteSettings;
  const rewardsCatalog = catalog.rewardsCatalog;
  const freeClaimsCatalog = catalog.freeClaimsCatalog;
  const pointsRewardsCatalog = catalog.pointsRewardsCatalog;
  const tasksCatalog = catalog.tasksCatalog;
  const offersCatalog = catalog.offersCatalog;
  const eventsCatalog = catalog.eventsCatalog;
  const homepageSections = catalog.homepageSections;

  const handleNavigate = (section: LootlaneSection) => {
    setActiveSection(section);
    window.location.hash = section === 'home' ? '' : `#/${section}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen app-shell-gradient text-[#E9E0DC] flex flex-col lg:flex-row pb-16 lg:pb-0">
      <AmbientBackdrop
        mode={themePrefs.mode}
        accent={themePrefs.accent}
        background={themePrefs.background}
        enabled={themePrefs.ambientMotion}
      />

      <div className="relative z-10 flex min-h-screen w-full flex-col lg:flex-row">
        <Sidebar
          siteTitle={siteSettings.siteTitle}
          activeSection={activeSection}
          surveyCount={tasksCatalog.length}
          freeClaimCount={freeClaimsCatalog.length}
          pointsRewardCount={pointsRewardsCatalog.length}
          onSelectSection={handleNavigate}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            activeSection={activeSection}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            themePrefs={themePrefs}
            onThemeChange={setThemePrefs}
            lpBalance={wallet.lp}
            pointsUnit={siteSettings.pointsUnitLabel}
          />

          <main
            key={activeSection}
            className="section-enter mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 sm:px-8"
          >
            {activeSection === 'home' && (
              <HomeView
                settings={siteSettings}
                sections={homepageSections}
                rewards={rewardsCatalog}
                freeClaims={freeClaimsCatalog}
                pointsRewards={pointsRewardsCatalog}
                tasks={tasksCatalog}
                offers={offersCatalog}
                events={eventsCatalog}
                searchQuery={searchQuery}
                onNavigate={handleNavigate}
                onOpenDetail={setDetailPayload}
                onPlaySurvey={setActiveSurvey}
              />
            )}

            {activeSection === 'tasks' && (
              <TasksView
                tasks={tasksCatalog}
                pointsUnit={siteSettings.pointsUnitLabel}
                searchQuery={searchQuery}
                onPlaySurvey={setActiveSurvey}
              />
            )}

            {activeSection === 'free-claims' && (
              <RewardsView
                mode="free"
                rewards={rewardsCatalog}
                tasks={tasksCatalog}
                pointsUnit={siteSettings.pointsUnitLabel}
                searchQuery={searchQuery}
                onPlaySurvey={setActiveSurvey}
                onOpenDetail={setDetailPayload}
                onNavigate={handleNavigate}
              />
            )}

            {activeSection === 'rewards' && (
              <RewardsView
                mode="points"
                rewards={rewardsCatalog}
                tasks={tasksCatalog}
                pointsUnit={siteSettings.pointsUnitLabel}
                searchQuery={searchQuery}
                onPlaySurvey={setActiveSurvey}
                onOpenDetail={setDetailPayload}
                onNavigate={handleNavigate}
              />
            )}
          </main>

          <footer className="border-t border-[#E9E0DC]/10 bg-[#141214]/60 backdrop-blur-md">
            <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-8">
              <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
                <div className="space-y-3 md:col-span-5">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/brand/lootlane-icon-512.png"
                      alt={`${siteSettings.siteTitle} logo`}
                      className="h-8 w-8 rounded-lg object-contain ring-1 ring-[#E9E0DC]/15"
                    />
                    <span className="font-display text-lg tracking-tight text-[#E9E0DC]">
                      {siteSettings.siteTitle.trim().toLowerCase() === 'lootlane' ? (
                        <>
                          <span className="font-bold">loot</span>
                          <span className="font-normal text-[#E9E0DC]/90">lane</span>
                        </>
                      ) : (
                        <span className="font-bold">{siteSettings.siteTitle}</span>
                      )}
                    </span>
                  </div>
                  <p className="max-w-md text-xs leading-relaxed text-[#A99E9E]">
                    {siteSettings.footerText}
                  </p>
                </div>

                <div className="space-y-2.5 md:col-span-3">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#D69A85]">
                    Explore
                  </h2>
                  <ul className="space-y-2 text-xs text-[#A99E9E]">
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNavigate('home')}
                        className="hover:text-[#E9E0DC] transition-colors"
                      >
                        Home
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNavigate('tasks')}
                        className="hover:text-[#E9E0DC] transition-colors"
                      >
                        Surveys
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNavigate('free-claims')}
                        className="hover:text-[#E9E0DC] transition-colors"
                      >
                        Free Claims
                      </button>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => handleNavigate('rewards')}
                        className="hover:text-[#E9E0DC] transition-colors"
                      >
                        Points Rewards
                      </button>
                    </li>
                  </ul>
                </div>

                <div className="space-y-2.5 md:col-span-4">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#D69A85]">
                    Info
                  </h2>
                  <ul className="space-y-1.5 text-xs text-[#A99E9E]">
                    <li>Free Claims require no survey and cost 0 {siteSettings.pointsUnitLabel}.</li>
                    <li>In-depth gaming surveys award 350–550 {siteSettings.pointsUnitLabel}.</li>
                    <li>Authorized keys, gift cards, and official giveaway links only.</li>
                  </ul>

                  {(isSafeExternalUrl(siteSettings.contactUrl) ||
                    (siteSettings.socialLinks ?? []).some((s) => isSafeExternalUrl(s.url))) && (
                    <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[#A99E9E]">
                      {isSafeExternalUrl(siteSettings.contactUrl) && (
                        <a
                          href={siteSettings.contactUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#E9E0DC] transition-colors whitespace-nowrap"
                        >
                          Contact
                        </a>
                      )}
                      {(siteSettings.socialLinks ?? [])
                        .filter((s) => isSafeExternalUrl(s.url))
                        .map((s) => (
                          <a
                            key={s.label}
                            href={s.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[#E9E0DC] transition-colors whitespace-nowrap"
                          >
                            {s.label}
                          </a>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 flex flex-col gap-2 border-t border-[#E9E0DC]/10 pt-5 text-xs text-[#A99E9E] sm:flex-row sm:items-center sm:justify-between">
                <p>
                  &copy; {new Date().getFullYear()} {siteSettings.siteTitle}. All rights reserved.
                </p>
                <p>
                  Created by{' '}
                  <span className="font-mono-tabular font-semibold tracking-wide text-[#E9E0DC]">
                    SOUL--AMEEN
                  </span>
                </p>
              </div>
            </div>
          </footer>
        </div>
      </div>

      <DetailActionModal
        payload={detailPayload}
        staticNotice={siteSettings.staticModeNotice}
        lpBalance={wallet.lp}
        alreadyClaimed={
          Boolean(detailPayload?.rewardId) &&
          wallet.claimedRewardIds.includes(detailPayload?.rewardId ?? '')
        }
        onClaimReward={handleClaimReward}
        onClose={() => setDetailPayload(null)}
        onNavigate={handleNavigate}
      />

      <FunSurveyModal
        task={activeSurvey}
        pointsUnit={siteSettings.pointsUnitLabel}
        onComplete={handleSurveyComplete}
        getCooldownRemainingMs={getSurveyCooldownRemainingMs}
        onClose={() => setActiveSurvey(null)}
      />
    </div>
  );
}
