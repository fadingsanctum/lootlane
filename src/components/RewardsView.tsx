import { useMemo, useState } from 'react';
import { isSurveyTask, safeImagePath } from '../lib/content';
import type {
  DetailModalPayload,
  LootlaneSection,
  RewardItem,
  SurveyPayload,
  TaskItem,
} from '../types/lootlane';
import { GameArtwork } from './GameArtwork';
import { QuickSurveyStrip } from './QuickSurveyStrip';

interface RewardsViewProps {
  mode: 'free' | 'points';
  rewards: RewardItem[];
  tasks: TaskItem[];
  pointsUnit: string;
  searchQuery: string;
  onPlaySurvey: (task: TaskItem & { survey: SurveyPayload }) => void;
  onOpenDetail: (payload: DetailModalPayload) => void;
  onNavigate: (section: LootlaneSection) => void;
}

export function RewardsView({
  mode,
  rewards,
  tasks,
  pointsUnit,
  searchQuery,
  onPlaySurvey,
  onOpenDetail,
  onNavigate,
}: RewardsViewProps) {
  const [selectedCategory, setSelectedCategory] = useState('All');

  const scopedRewards = useMemo(
    () => rewards.filter((r) => r.accessType === mode),
    [rewards, mode],
  );

  const categories = useMemo(() => {
    const fromData = Array.from(new Set(scopedRewards.map((r) => r.category)));
    return ['All', ...fromData];
  }, [scopedRewards]);

  const filteredRewards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return scopedRewards.filter((r) => {
      const catOk = selectedCategory === 'All' || r.category === selectedCategory;
      const qOk =
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [scopedRewards, selectedCategory, searchQuery]);

  const spotlightSurveys = useMemo(() => tasks.filter(isSurveyTask).slice(0, 3), [tasks]);

  const openRewardModal = (reward: RewardItem) => {
    const isFree = reward.accessType === 'free';
    onOpenDetail({
      kind: 'reward',
      rewardId: reward.id,
      accessType: reward.accessType,
      pointsCost: reward.pointsCost,
      originalPointsCost: reward.originalPointsCost,
      pointsUnit,
      title: reward.title,
      subtitle: `${isFree ? 'Free Claim · No survey required' : reward.category} · ${reward.stockLabel}`,
      description: reward.description,
      imagePath: reward.imagePath,
      pointsLabel: isFree ? 'FREE · 0 LP' : `${reward.pointsCost.toLocaleString()} ${pointsUnit}`,
      metaRows: [
        { label: 'Access Type', value: isFree ? 'Free Claim (No Survey)' : `Unlock with ${pointsUnit}` },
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

  const isFreeMode = mode === 'free';

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#E9E0DC] text-balance">
            {isFreeMode ? 'Free Claims' : 'Points Rewards'}
          </h1>
          <p className="mt-1.5 text-sm text-[#A99E9E] max-w-2xl">
            {isFreeMode
              ? 'Authorized free-to-claim game drops and digital bonus vaults — no survey required and zero LP needed. Editable in Lootlane Studio.'
              : `Official game keys and digital gift cards priced at 500–850 ${pointsUnit} so just 1–2 in-depth surveys unlock your pick. Editable in Lootlane Studio.`}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-xl bg-[#1D191B] p-1 border border-[#E9E0DC]/8">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              onNavigate('free-claims');
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isFreeMode
                ? 'liquid-glass-nav-active text-[#E9E0DC]'
                : 'text-[#A99E9E] hover:text-[#E9E0DC]'
            }`}
          >
            Free Claims
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              onNavigate('rewards');
            }}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              !isFreeMode
                ? 'liquid-glass-nav-active text-[#E9E0DC]'
                : 'text-[#A99E9E] hover:text-[#E9E0DC]'
            }`}
          >
            Points Rewards
          </button>
        </div>
      </div>

      {categories.length > 2 && (
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-[#1D191B] p-1 border border-[#E9E0DC]/8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'liquid-glass-nav-active text-[#E9E0DC]'
                  : 'text-[#A99E9E] hover:text-[#E9E0DC]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {filteredRewards.length === 0 ? (
        <div className="burgundy-panel rounded-2xl p-10 text-center text-sm text-[#A99E9E]">
          No {isFreeMode ? 'free claims' : 'points rewards'} match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {filteredRewards.map((reward, idx) => (
            <article
              key={reward.id}
              style={{ '--stagger-i': Math.min(idx, 8) } as React.CSSProperties}
              className="motion-stagger card-tilt-lift burgundy-panel flex flex-col justify-between overflow-hidden rounded-2xl"
            >
              <div>
                <button
                  type="button"
                  onClick={() => openRewardModal(reward)}
                  className="block aspect-[4/3] w-full overflow-hidden text-left"
                >
                  <GameArtwork imagePath={safeImagePath(reward.imagePath)} title={reward.title} />
                </button>
                <div className="p-5">
                  <p className="text-xs text-[#D69A85]">
                    {isFreeMode ? 'No survey required' : reward.category} · {reward.stockLabel}
                  </p>
                  <h2 className="font-display mt-1.5 text-base font-bold text-[#E9E0DC]">
                    {reward.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#A99E9E]">
                    {reward.description}
                  </p>
                  <p className="mt-2.5 text-xs text-[#E9E0DC]/65">
                    {reward.publisherNote} · {reward.expiresLabel}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#E9E0DC]/8 px-5 py-3.5">
                <span className="font-mono-tabular flex items-baseline gap-1.5 text-sm font-bold text-[#E9E0DC]">
                  {isFreeMode ? (
                    'FREE · 0 LP'
                  ) : (
                    <>
                      {reward.originalPointsCost && reward.originalPointsCost > reward.pointsCost && (
                        <>
                          <span className="text-xs font-medium text-[#A99E9E] line-through">
                            {reward.originalPointsCost.toLocaleString()} {pointsUnit}
                          </span>
                          <span className="rounded bg-[#98434B]/45 px-1.5 py-0.5 text-[10px] font-semibold text-[#D69A85]">
                            -{Math.round((1 - reward.pointsCost / reward.originalPointsCost) * 100)}%
                          </span>
                        </>
                      )}
                      <span>
                        {reward.pointsCost.toLocaleString()} {pointsUnit}
                      </span>
                    </>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => openRewardModal(reward)}
                  className="liquid-glass-btn rounded-lg px-4 py-2 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0"
                >
                  {reward.ctaLabel || (isFreeMode ? 'Claim Free Drop' : 'Unlock with LP')}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {!isFreeMode && spotlightSurveys.length > 0 && (
        <QuickSurveyStrip
          title="Need LP? Finish 1–2 Surveys"
          subtitle="Each in-depth survey awards 350–550 LP so unlocking takes minimal time."
          surveys={spotlightSurveys}
          pointsUnit={pointsUnit}
          onPlaySurvey={onPlaySurvey}
          onViewAll={() => onNavigate('tasks')}
        />
      )}
    </div>
  );
}
