import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  Coins,
  ExternalLink,
  Gift,
  Sparkles,
} from 'lucide-react';
import {
  isInternalSection,
  isSafeExternalUrl,
  isSurveyTask,
  safeImagePath,
  selectByIdsOrFallback,
} from '../lib/content';
import type {
  DetailModalPayload,
  EventItem,
  HomepageSectionConfig,
  LootlaneSection,
  OfferItem,
  RewardItem,
  SiteSettings,
  SurveyPayload,
  TaskItem,
} from '../types/lootlane';
import { GameArtwork } from './GameArtwork';
import { QuickSurveyStrip } from './QuickSurveyStrip';

interface HomeViewProps {
  settings: SiteSettings;
  sections: HomepageSectionConfig[];
  rewards: RewardItem[];
  freeClaims: RewardItem[];
  pointsRewards: RewardItem[];
  tasks: TaskItem[];
  offers: OfferItem[];
  events: EventItem[];
  searchQuery: string;
  onNavigate: (section: LootlaneSection) => void;
  onOpenDetail: (payload: DetailModalPayload) => void;
  onPlaySurvey: (task: TaskItem & { survey: SurveyPayload }) => void;
}

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Claim Free Drops',
    description: 'Open the Free Claims section to grab official giveaways with zero surveys needed.',
    icon: Sparkles,
  },
  {
    step: '02',
    title: 'Take 1–2 Surveys',
    description: 'Pick substantial 8–12 minute gaming surveys worth 350–550 LP each — no filler tasks.',
    icon: ClipboardCheck,
  },
  {
    step: '03',
    title: 'Reach Target Fast',
    description: 'Every Points Reward sits between 500 and 850 LP so you do not have to grind for weeks.',
    icon: Coins,
  },
  {
    step: '04',
    title: 'Unlock Authorized Keys',
    description: 'Redeem official single-user PC game keys and gift cards when live fulfillment connects.',
    icon: Gift,
  },
];

function SectionAction({
  label,
  link,
  variant = 'ghost',
  onNavigate,
}: {
  label: string;
  link: string;
  variant?: 'primary' | 'ghost' | 'link';
  onNavigate: (section: LootlaneSection) => void;
}) {
  if (!label.trim()) return null;
  const trimmed = link.trim() || 'rewards';

  const cls =
    variant === 'primary'
      ? 'liquid-glass-btn inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0'
      : variant === 'link'
        ? 'inline-flex items-center gap-1 text-xs font-medium text-[#D69A85] hover:underline whitespace-nowrap shrink-0'
        : 'liquid-glass-ghost inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-medium text-[#E9E0DC] whitespace-nowrap shrink-0';

  if (isSafeExternalUrl(trimmed)) {
    return (
      <a href={trimmed} target="_blank" rel="noopener noreferrer" className={cls}>
        <span>{label}</span>
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (isInternalSection(trimmed)) {
          onNavigate(trimmed);
          return;
        }
        onNavigate('rewards');
      }}
      className={cls}
    >
      <span>{label}</span>
      {variant !== 'primary' && <ArrowRight className="h-3.5 w-3.5" />}
    </button>
  );
}

export function HomeView({
  settings,
  sections,
  rewards,
  freeClaims,
  pointsRewards,
  tasks,
  offers,
  events,
  searchQuery,
  onNavigate,
  onOpenDetail,
  onPlaySurvey,
}: HomeViewProps) {
  const [heroIndex, setHeroIndex] = useState(0);
  const q = searchQuery.trim().toLowerCase();
  const unit = settings.pointsUnitLabel || 'LP';

  const matchReward = (r: RewardItem) =>
    !q ||
    r.title.toLowerCase().includes(q) ||
    r.category.toLowerCase().includes(q) ||
    r.description.toLowerCase().includes(q);

  const filteredRewards = useMemo(() => rewards.filter(matchReward), [rewards, q]);
  const filteredFree = useMemo(() => freeClaims.filter(matchReward), [freeClaims, q]);
  const filteredPoints = useMemo(() => pointsRewards.filter(matchReward), [pointsRewards, q]);

  const filteredTasks = useMemo(() => {
    if (!q) return tasks;
    return tasks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.sponsorLabel.toLowerCase().includes(q),
    );
  }, [tasks, q]);

  const filteredOffers = useMemo(() => {
    if (!q) return offers;
    return offers.filter(
      (o) =>
        o.title.toLowerCase().includes(q) ||
        o.description.toLowerCase().includes(q) ||
        o.ctaLabel.toLowerCase().includes(q),
    );
  }, [offers, q]);

  const filteredEvents = useMemo(() => {
    if (!q) return events;
    return events.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.sponsorName.toLowerCase().includes(q) ||
        c.seasonLabel.toLowerCase().includes(q),
    );
  }, [events, q]);

  const heroSection = sections.find((s) => s.sectionType === 'hero_banner' && s.enabled);
  const heroCardCount = useMemo(() => {
    if (!heroSection) return 0;
    const customSlides = heroSection.slides ?? [];
    if (customSlides.length > 0) return customSlides.length;
    if ((heroSection.imagePath ?? '').trim() || heroSection.selectedIds.length === 0) return 1;
    return selectByIdsOrFallback(filteredRewards, heroSection.selectedIds, (list) => {
      const flagged = list.filter((r) => r.featured);
      return flagged.length > 0 ? flagged : list.slice(0, 3);
    }).length;
  }, [heroSection, filteredRewards]);

  useEffect(() => {
    if (heroCardCount <= 1) return;
    const timer = window.setTimeout(() => {
      setHeroIndex((prev) => (prev + 1) % heroCardCount);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [heroCardCount, heroIndex]);

  const rewardById = useMemo(() => new Map(rewards.map((r) => [r.id, r])), [rewards]);

  const extraSurveys = useMemo(() => {
    const taskSection = sections.find((s) => s.sectionType === 'available_tasks');
    const alreadyShown = new Set(taskSection?.selectedIds ?? []);
    return filteredTasks
      .filter(isSurveyTask)
      .filter((t) => !alreadyShown.has(t.id))
      .slice(0, 3);
  }, [filteredTasks, sections]);

  const openRewardDetail = (reward: RewardItem) => {
    const isFree = reward.accessType === 'free';
    onOpenDetail({
      kind: 'reward',
      rewardId: reward.id,
      accessType: reward.accessType,
      pointsCost: reward.pointsCost,
      originalPointsCost: reward.originalPointsCost,
      pointsUnit: unit,
      title: reward.title,
      subtitle: `${isFree ? 'Free Claim · No survey required' : reward.category} · ${reward.stockLabel}`,
      description: reward.description,
      imagePath: reward.imagePath,
      pointsLabel: isFree ? 'FREE · 0 LP' : `${reward.pointsCost.toLocaleString()} ${unit}`,
      metaRows: [
        { label: 'Access Type', value: isFree ? 'Free Claim (No Survey)' : `Unlock with ${unit}` },
        { label: 'Allocation', value: reward.publisherNote },
        { label: 'Eligibility', value: reward.eligibility },
        { label: 'Availability', value: reward.regionEligibility },
        { label: 'Expiration', value: reward.expiresLabel },
      ],
      instructionsLabel: 'Claim Instructions',
      instructionsText: reward.distributionInstructions,
      termsText: reward.termsSummary,
      externalUrl: reward.externalUrl,
      ctaLabel: reward.externalUrl ? reward.ctaLabel : undefined,
      credentials: reward.credentials,
    });
  };

  const openEventDetail = (event: EventItem) => {
    onOpenDetail({
      kind: 'event',
      title: event.title,
      subtitle: `${event.seasonLabel} · ${event.highlightLabel}`,
      description: event.description,
      imagePath: event.imagePath,
      metaRows: [
        { label: 'Partner', value: event.sponsorName },
        { label: 'Starts', value: event.startsLabel },
        { label: 'Ends', value: event.endsLabel },
        { label: 'Badge', value: event.badgeTitle },
      ],
      externalUrl: event.externalUrl,
      internalRoute: event.externalUrl ? undefined : 'tasks',
      ctaLabel: event.externalUrl ? 'Open Event Page' : 'Open Surveys',
    });
  };

  const renderRewardCards = (list: RewardItem[], gridClass: string) => (
    <div className={gridClass}>
      {list.map((reward, idx) => {
        const isFree = reward.accessType === 'free';
        return (
          <article
            key={reward.id}
            style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
            className="motion-stagger card-tilt-lift burgundy-panel flex flex-col justify-between overflow-hidden rounded-2xl"
          >
            <div>
              <button
                type="button"
                onClick={() => openRewardDetail(reward)}
                className="block aspect-[4/3] w-full overflow-hidden text-left"
              >
                <GameArtwork imagePath={safeImagePath(reward.imagePath)} title={reward.title} />
              </button>
              <div className="p-4">
                <p className="text-xs text-[#A99E9E]">
                  {isFree ? 'No survey required' : reward.category} · {reward.stockLabel}
                </p>
                <h3 className="font-display mt-1.5 text-sm font-bold text-[#E9E0DC] line-clamp-1">
                  {reward.title}
                </h3>
                <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A99E9E]">
                  {reward.description}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-[#E9E0DC]/8 px-4 py-3">
              <span className="font-mono-tabular flex items-baseline gap-1.5 text-xs font-bold text-[#D69A85]">
                {isFree ? (
                  'FREE'
                ) : (
                  <>
                    {reward.originalPointsCost && reward.originalPointsCost > reward.pointsCost && (
                      <>
                        <span className="text-[11px] font-medium text-[#A99E9E] line-through">
                          {reward.originalPointsCost.toLocaleString()} {unit}
                        </span>
                        <span className="rounded bg-[#98434B]/45 px-1 py-0.5 text-[10px] font-semibold text-[#D69A85]">
                          -{Math.round((1 - reward.pointsCost / reward.originalPointsCost) * 100)}%
                        </span>
                      </>
                    )}
                    <span>
                      {reward.pointsCost.toLocaleString()} {unit}
                    </span>
                  </>
                )}
              </span>
              <button
                type="button"
                onClick={() => openRewardDetail(reward)}
                className={
                  isFree
                    ? 'liquid-glass-btn rounded-lg px-3.5 py-1.5 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0'
                    : 'text-xs font-medium text-[#E9E0DC] hover:text-[#D69A85] transition-colors whitespace-nowrap shrink-0'
                }
              >
                {reward.ctaLabel || (isFree ? 'Claim Free' : 'Details')}
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );

  const renderSection = (section: HomepageSectionConfig) => {
    switch (section.sectionType) {
      case 'hero_banner': {
        const customSlides = section.slides ?? [];
        const hasCustomSlides = customSlides.length > 0;
        const activeCustomSlide = hasCustomSlides
          ? customSlides[heroIndex % customSlides.length]
          : null;
        const heroSlides = selectByIdsOrFallback(filteredRewards, section.selectedIds, (list) => {
          const flagged = list.filter((r) => r.featured);
          return flagged.length > 0 ? flagged : list.slice(0, 3);
        });
        const activeSlide = heroSlides[heroIndex % Math.max(heroSlides.length, 1)] || rewards[0];
        // Custom slides control the head panel. Without slides, the section's own fields
        // control it, and curated items are only a background slideshow when no banner image is set.
        const hasCustomBanner = Boolean(
          (hasCustomSlides ? activeCustomSlide?.imagePath : section.imagePath)?.trim(),
        );
        const slideshowActive =
          !hasCustomSlides &&
          !hasCustomBanner &&
          section.selectedIds.length > 0 &&
          Boolean(activeSlide);
        const heroArtwork = safeImagePath(
          activeCustomSlide?.imagePath?.trim()
            ? activeCustomSlide.imagePath
            : section.imagePath || activeSlide?.imagePath,
        );
        const heroTitle = activeCustomSlide?.title || section.title || activeSlide?.title || '';
        const heroDescription =
          activeCustomSlide?.description || section.description || activeSlide?.description || '';
        const heroKicker =
          activeCustomSlide?.kickerText || section.kickerText || settings.siteTagline;
        const heroBadgeText = activeCustomSlide?.badgeText?.trim() ?? '';
        const heroButtonLabel = activeCustomSlide?.buttonLabel || section.buttonLabel || 'Open Surveys';
        const heroButtonLink = activeCustomSlide?.buttonLink || section.buttonLink || 'tasks';
        const heroSecondaryLabel =
          activeCustomSlide?.secondaryButtonLabel ?? section.secondaryButtonLabel ?? '';
        const heroSecondaryLink =
          activeCustomSlide?.secondaryButtonLink || section.secondaryButtonLink || 'free-claims';
        const totalHeroCards = hasCustomSlides ? customSlides.length : heroSlides.length;
        const showHeroCards = hasCustomSlides ? totalHeroCards > 1 : slideshowActive && totalHeroCards > 1;
        const sideEvents = selectByIdsOrFallback(
          filteredEvents,
          section.spotlightEventIds ?? [],
          (list) => {
            const flagged = list.filter((ev) => ev.featured);
            return (flagged.length > 0 ? flagged : list).slice(0, 2);
          },
        ).slice(0, 2);

        return (
          <section
            key={section.sectionKey}
            className="grid grid-cols-1 gap-6 xl:grid-cols-12 items-stretch"
          >
            <div className={sideEvents.length > 0 ? 'xl:col-span-8' : 'xl:col-span-12'}>
              <div className="relative flex min-h-[380px] h-full w-full flex-col justify-between overflow-hidden rounded-2xl border border-[#E9E0DC]/10 bg-[#1D191B]">
                <div className="absolute inset-0">
                  <GameArtwork imagePath={heroArtwork} title={heroTitle} />
                  <div className="absolute inset-0 bg-gradient-to-r from-[#141214]/95 via-[#1D191B]/72 to-[#141214]/25" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#141214]/92 via-transparent to-transparent" />
                </div>

                <div className="on-media-text relative z-10 flex flex-wrap items-center justify-between gap-3 p-6 sm:p-8">
                  <span className="text-xs font-medium text-[#D69A85]">{heroKicker}</span>
                  {heroBadgeText ? (
                    <span className="font-mono-tabular text-xs font-medium text-[#E9E0DC]/90">
                      {heroBadgeText}
                    </span>
                  ) : (
                    slideshowActive &&
                    activeSlide && (
                      <span className="font-mono-tabular text-xs font-medium text-[#E9E0DC]/90">
                        {activeSlide.accessType === 'free'
                          ? 'FREE · No Survey'
                          : `${activeSlide.pointsCost.toLocaleString()} ${unit} · ${activeSlide.stockLabel}`}
                      </span>
                    )
                  )}
                </div>

                <div className="on-media-text relative z-10 max-w-xl p-6 pt-0 sm:p-8 sm:pt-0">
                  <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#E9E0DC] leading-[1.1] text-balance">
                    {heroTitle}
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-[#E9E0DC]/82 max-w-lg">
                    {heroDescription}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                      <SectionAction
                        label={heroButtonLabel}
                        link={heroButtonLink}
                        variant="primary"
                        onNavigate={onNavigate}
                      />
                      {heroSecondaryLabel && (
                        <SectionAction
                          label={heroSecondaryLabel}
                          link={heroSecondaryLink}
                          variant="ghost"
                          onNavigate={onNavigate}
                        />
                      )}
                    </div>

                    {showHeroCards && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setHeroIndex(
                              (prev) => (prev - 1 + totalHeroCards) % totalHeroCards,
                            )
                          }
                          className="liquid-glass-ghost flex h-9 w-9 items-center justify-center rounded-lg text-[#E9E0DC]"
                          aria-label="Previous featured item"
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </button>
                        <span className="font-mono-tabular px-1 text-xs text-[#E9E0DC]/80">
                          {(heroIndex % totalHeroCards) + 1}/{totalHeroCards}
                        </span>
                        <button
                          type="button"
                          onClick={() => setHeroIndex((prev) => (prev + 1) % totalHeroCards)}
                          className="liquid-glass-ghost flex h-9 w-9 items-center justify-center rounded-lg text-[#E9E0DC]"
                          aria-label="Next featured item"
                        >
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {sideEvents.length > 0 && (
              <div className="burgundy-panel flex flex-col justify-between rounded-2xl p-6 xl:col-span-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[#E9E0DC]">
                      {section.spotlightTitle || 'Active Spotlights'}
                    </h2>
                    <SectionAction
                      label={section.spotlightButtonLabel || 'Free Claims'}
                      link={section.spotlightButtonLink || 'free-claims'}
                      variant="link"
                      onNavigate={onNavigate}
                    />
                  </div>

                  <div className="divide-y divide-[#E9E0DC]/10">
                    {sideEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => openEventDetail(ev)}
                        className="block w-full py-4 text-left first:pt-1 last:pb-1 transition-opacity hover:opacity-85"
                      >
                        <p className="text-xs text-[#D69A85]">
                          {ev.seasonLabel} · {ev.endsLabel}
                        </p>
                        <p className="font-display mt-1 text-sm font-bold text-[#E9E0DC]">
                          {ev.title}
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#A99E9E]">
                          {ev.description}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>

                <p className="mt-4 border-t border-[#E9E0DC]/10 pt-4 text-xs leading-relaxed text-[#A99E9E]">
                  {settings.staticModeNotice}
                </p>
              </div>
            )}
          </section>
        );
      }

      case 'free_claims': {
        const list = selectByIdsOrFallback(filteredFree, section.selectedIds, (items) =>
          items.slice(0, 3),
        );
        if (list.length === 0) return null;

        return (
          <section key={section.sectionKey} className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                {section.kickerText && (
                  <p className="text-xs font-medium text-[#D69A85]">{section.kickerText}</p>
                )}
                <h2 className="font-display mt-0.5 text-xl font-bold text-[#E9E0DC]">
                  {section.title}
                </h2>
                {section.description && (
                  <p className="mt-1 text-sm text-[#A99E9E]">{section.description}</p>
                )}
              </div>
              <SectionAction
                label={section.buttonLabel || `All Free Claims (${freeClaims.length})`}
                link={section.buttonLink || 'free-claims'}
                variant="link"
                onNavigate={onNavigate}
              />
            </div>

            {renderRewardCards(list, 'grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3')}
          </section>
        );
      }

      case 'points_rewards': {
        const list = selectByIdsOrFallback(filteredPoints, section.selectedIds, (items) =>
          items.slice(0, 4),
        );
        if (list.length === 0) return null;

        return (
          <section key={section.sectionKey} className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                {section.kickerText && (
                  <p className="text-xs font-medium text-[#D69A85]">{section.kickerText}</p>
                )}
                <h2 className="font-display mt-0.5 text-xl font-bold text-[#E9E0DC]">
                  {section.title}
                </h2>
                {section.description && (
                  <p className="mt-1 text-sm text-[#A99E9E]">{section.description}</p>
                )}
              </div>
              <SectionAction
                label={section.buttonLabel || `All Points Rewards (${pointsRewards.length})`}
                link={section.buttonLink || 'rewards'}
                variant="link"
                onNavigate={onNavigate}
              />
            </div>

            {renderRewardCards(list, 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4')}
          </section>
        );
      }

      case 'announcement_banner':
        return (
          <section
            key={section.sectionKey}
            className="burgundy-card-warm rounded-2xl p-6 sm:flex sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="max-w-2xl">
              {section.kickerText && (
                <p className="text-xs font-medium text-[#D69A85]">{section.kickerText}</p>
              )}
              <h2 className="font-display mt-1 text-lg font-bold text-[#E9E0DC]">
                {section.title}
              </h2>
              {section.description && (
                <p className="mt-1 text-sm leading-relaxed text-[#E9E0DC]/80">
                  {section.description}
                </p>
              )}
            </div>
            {section.buttonLabel && (
              <div className="mt-4 sm:mt-0">
                <SectionAction
                  label={section.buttonLabel}
                  link={section.buttonLink || 'tasks'}
                  variant="primary"
                  onNavigate={onNavigate}
                />
              </div>
            )}
          </section>
        );

      case 'featured_rewards':
      case 'trending_rewards': {
        const displayRewards = selectByIdsOrFallback(
          filteredRewards,
          section.selectedIds,
          (list) =>
            section.sectionType === 'trending_rewards'
              ? list
                  .slice()
                  .sort((a, b) => (a.stockCount ?? 9999) - (b.stockCount ?? 9999))
                  .slice(0, 4)
              : list.slice(0, 4),
        );
        if (displayRewards.length === 0) return null;

        return (
          <section key={section.sectionKey} className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#E9E0DC]">{section.title}</h2>
                {section.description && (
                  <p className="mt-1 text-sm text-[#A99E9E]">{section.description}</p>
                )}
              </div>
              <SectionAction
                label={section.buttonLabel || `All Rewards (${rewards.length})`}
                link={section.buttonLink || 'rewards'}
                variant="link"
                onNavigate={onNavigate}
              />
            </div>

            {renderRewardCards(displayRewards, 'grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4')}
          </section>
        );
      }

      case 'available_tasks': {
        const displayTasks = selectByIdsOrFallback(
          filteredTasks.filter(isSurveyTask),
          section.selectedIds,
          (list) => list.slice(0, 3),
        );
        if (displayTasks.length === 0) return null;

        return (
          <section key={section.sectionKey} className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#E9E0DC]">{section.title}</h2>
                {section.description && (
                  <p className="mt-1 text-sm text-[#A99E9E]">{section.description}</p>
                )}
              </div>
              <SectionAction
                label={section.buttonLabel || `All Surveys (${tasks.length})`}
                link={section.buttonLink || 'tasks'}
                variant="link"
                onNavigate={onNavigate}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
              {displayTasks.map((task, idx) => {
                if (!isSurveyTask(task)) return null;
                return (
                  <article
                    key={task.id}
                    style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
                    className="motion-stagger card-tilt-lift burgundy-panel flex flex-col justify-between overflow-hidden rounded-2xl"
                  >
                    <div>
                      <div className="relative aspect-[16/9] w-full overflow-hidden">
                        <GameArtwork
                          imagePath={safeImagePath(task.imagePath)}
                          title={task.title}
                        />
                        <div className="drawer-media-fade absolute inset-0" />
                      </div>

                      <div className="p-5">
                        <p className="text-xs text-[#A99E9E]">
                          {task.difficulty} · {task.survey.questions.length} questions ·{' '}
                          {task.estimatedMinutes} min
                        </p>
                        <h3 className="font-display mt-1.5 text-base font-bold text-[#E9E0DC] line-clamp-1">
                          {task.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#A99E9E]">
                          {task.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E9E0DC]/8 px-5 py-3.5">
                      <span className="font-mono-tabular text-sm font-bold text-[#E9E0DC]">
                        +{task.rewardPoints} {unit}
                      </span>
                      <button
                        type="button"
                        onClick={() => onPlaySurvey(task)}
                        className="liquid-glass-btn rounded-lg px-4 py-2 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0"
                      >
                        {task.ctaLabel || 'Start Survey'}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      }

      case 'special_offers': {
        const displayOffers = selectByIdsOrFallback(filteredOffers, section.selectedIds, (list) =>
          list.slice(0, 4),
        );
        if (displayOffers.length === 0) return null;

        return (
          <section key={section.sectionKey} className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#E9E0DC]">{section.title}</h2>
                {section.description && (
                  <p className="mt-1 text-sm text-[#A99E9E]">{section.description}</p>
                )}
              </div>
              <SectionAction
                label={section.buttonLabel}
                link={section.buttonLink || 'rewards'}
                variant="link"
                onNavigate={onNavigate}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {displayOffers.map((offer) => {
                const linkedReward = offer.associatedRewardId
                  ? rewardById.get(offer.associatedRewardId)
                  : undefined;
                return (
                  <article
                    key={offer.id}
                    className="burgundy-card-warm flex flex-col overflow-hidden rounded-2xl sm:flex-row"
                  >
                    <div className="h-44 sm:h-auto sm:w-48 shrink-0 overflow-hidden">
                      <GameArtwork
                        imagePath={safeImagePath(offer.bannerImagePath || linkedReward?.imagePath)}
                        title={offer.title}
                      />
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-5">
                      <div>
                        <p className="text-xs text-[#D69A85]">
                          {offer.featured ? 'Featured Spotlight' : 'Partner Offer'}
                          {offer.endsAt
                            ? ` · Ends ${new Date(offer.endsAt).toLocaleDateString()}`
                            : ''}
                        </p>
                        <h3 className="font-display mt-1.5 text-base font-bold text-[#E9E0DC]">
                          {offer.title}
                        </h3>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#E9E0DC]/80">
                          {offer.description}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-end">
                        <SectionAction
                          label={offer.ctaLabel || 'View Offer'}
                          link={offer.destinationUrl}
                          variant="primary"
                          onNavigate={onNavigate}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        );
      }

      case 'seasonal_events': {
        const displayEvents = selectByIdsOrFallback(filteredEvents, section.selectedIds, (list) =>
          list.slice(0, 3),
        );
        if (displayEvents.length === 0) return null;

        return (
          <section key={section.sectionKey} className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#E9E0DC]">{section.title}</h2>
                {section.description && (
                  <p className="mt-1 text-sm text-[#A99E9E]">{section.description}</p>
                )}
              </div>
              <SectionAction
                label={section.buttonLabel}
                link={section.buttonLink || 'tasks'}
                variant="link"
                onNavigate={onNavigate}
              />
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {displayEvents.map((ev, idx) => (
                <article
                  key={ev.id}
                  style={{ '--stagger-i': Math.min(idx, 8) } as CSSProperties}
                  className="motion-stagger card-tilt-lift burgundy-panel flex flex-col justify-between overflow-hidden rounded-2xl"
                >
                  <div>
                    <div className="relative aspect-[16/9] w-full overflow-hidden">
                      <GameArtwork imagePath={safeImagePath(ev.imagePath)} title={ev.title} />
                      <div className="drawer-media-fade absolute inset-0" />
                    </div>
                    <div className="p-5">
                      <p className="text-xs text-[#D69A85]">
                        {ev.seasonLabel} · {ev.endsLabel}
                      </p>
                      <h3 className="font-display mt-1.5 text-base font-bold text-[#E9E0DC]">
                        {ev.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#A99E9E]">
                        {ev.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#E9E0DC]/8 px-5 py-3.5 text-xs">
                    <span className="text-[#A99E9E]">{ev.sponsorName}</span>
                    <button
                      type="button"
                      onClick={() => openEventDetail(ev)}
                      className="liquid-glass-ghost rounded-lg px-3.5 py-2 text-xs font-medium text-[#E9E0DC] whitespace-nowrap shrink-0"
                    >
                      Details
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        );
      }

      case 'how_lootlane_works':
        return (
          <section key={section.sectionKey} className="burgundy-panel rounded-2xl p-6 space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#E9E0DC]">{section.title}</h2>
                {section.description && (
                  <p className="mt-1 text-sm text-[#A99E9E]">{section.description}</p>
                )}
              </div>
              {section.buttonLabel && (
                <SectionAction
                  label={section.buttonLabel}
                  link={section.buttonLink || 'tasks'}
                  variant="link"
                  onNavigate={onNavigate}
                />
              )}
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {HOW_IT_WORKS_STEPS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.step} className="border-t border-[#E9E0DC]/10 pt-4">
                    <div className="flex items-center justify-between text-[#D69A85]">
                      <Icon className="h-4 w-4" />
                      <span className="font-mono-tabular text-xs font-medium text-[#A99E9E]">
                        {item.step}
                      </span>
                    </div>
                    <h3 className="font-display mt-3 text-sm font-bold text-[#E9E0DC]">
                      {item.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#A99E9E]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-10 pb-12">
      {sections.length === 0 ? (
        <div className="burgundy-panel rounded-2xl p-10 text-center">
          <h1 className="font-display text-xl font-bold text-[#E9E0DC]">
            No Homepage Sections Enabled
          </h1>
          <p className="mt-2 text-sm text-[#A99E9E]">
            Enable sections inside content/homepage.json using Lootlane Studio or browse Surveys and
            Rewards directly.
          </p>
        </div>
      ) : (
        sections.map((section) => renderSection(section))
      )}

      {extraSurveys.length > 0 && (
        <QuickSurveyStrip
          title="More High-Value Surveys"
          subtitle="Complete 1–2 substantial surveys (350–550 LP each) to hit most reward thresholds."
          surveys={extraSurveys}
          pointsUnit={unit}
          onPlaySurvey={onPlaySurvey}
          onViewAll={() => onNavigate('tasks')}
        />
      )}
    </div>
  );
}
