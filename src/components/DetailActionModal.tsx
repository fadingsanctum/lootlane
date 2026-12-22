import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Info,
  ShieldAlert,
  X,
} from 'lucide-react';
import { isSafeExternalUrl, safeImagePath } from '../lib/content';
import type { DetailModalPayload, LootlaneSection } from '../types/lootlane';
import { CelebrationBurst } from './CelebrationBurst';
import { GameArtwork } from './GameArtwork';

interface DetailActionModalProps {
  payload: DetailModalPayload | null;
  staticNotice: string;
  lpBalance: number;
  alreadyClaimed: boolean;
  onClaimReward: (rewardId: string, cost: number) => boolean;
  onClose: () => void;
  onNavigate: (section: LootlaneSection) => void;
}

export function DetailActionModal({
  payload,
  staticNotice,
  lpBalance,
  alreadyClaimed,
  onClaimReward,
  onClose,
  onNavigate,
}: DetailActionModalProps) {
  const [revealed, setRevealed] = useState(false);
  const [showPlaintext, setShowPlaintext] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    setRevealed(Boolean(alreadyClaimed));
    setShowPlaintext(false);
    setCopiedField(null);
  }, [payload?.rewardId, payload?.title, alreadyClaimed]);

  useEffect(() => {
    if (!payload) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [payload, onClose]);

  if (!payload) return null;

  const isReward = payload.kind === 'reward' && (payload.accessType === 'free' || payload.accessType === 'points');
  const isFreeReward = isReward && payload.accessType === 'free';
  const hasSafeExternal = isSafeExternalUrl(payload.externalUrl);
  const unit = payload.pointsUnit || 'LP';
  const rewardCost = isFreeReward ? 0 : Math.max(0, payload.pointsCost ?? 0);
  const canAfford = isFreeReward || alreadyClaimed || lpBalance >= rewardCost;
  const shortfall = Math.max(0, rewardCost - lpBalance);
  const credentialRows = (payload.credentials ?? []).map((cred, idx) => ({
    index: idx + 1,
    accountName: (cred.accountName ?? '').trim(),
    accountPassword: (cred.accountPassword ?? '').trim(),
  }));
  const hasAnyCredential = credentialRows.some(
    (row) => row.accountName.length > 0 || row.accountPassword.length > 0,
  );

  const handleCopy = async (field: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(field);
      window.setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="drawer-slide-in liquid-glass-surface relative flex h-full w-full max-w-lg flex-col border-l border-[#E9E0DC]/15 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          className="liquid-glass-ghost motion-press absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-xl text-[#E9E0DC]"
          aria-label="Close details bar"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex-1 overflow-y-auto">
          <div className="relative h-52 w-full overflow-hidden bg-[#141214]">
            <GameArtwork imagePath={safeImagePath(payload.imagePath)} title={payload.title} />
            <div className="drawer-media-fade absolute inset-0" />
          </div>

          <div className="drawer-follow-through space-y-5 p-6">
            <div>
              <p className="text-xs text-[#D69A85]">{payload.subtitle}</p>
              <h2
                id="detail-drawer-title"
                className="font-display mt-1 text-2xl font-bold text-[#E9E0DC] text-balance"
              >
                {payload.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#E9E0DC]/85">{payload.description}</p>
            </div>

            {payload.metaRows.length > 0 && (
              <dl className="divide-y divide-[#E9E0DC]/8 border-y border-[#E9E0DC]/8 text-xs">
                {payload.metaRows.map((row) => (
                  <div key={row.label} className="flex items-start justify-between gap-4 py-2.5">
                    <dt className="text-[#A99E9E] shrink-0">{row.label}</dt>
                    <dd className="text-right font-medium text-[#E9E0DC]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {payload.instructionsText && (
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[#D69A85]">
                  {payload.instructionsLabel || 'How It Works'}
                </p>
                <p className="leading-relaxed text-[#E9E0DC]/80">{payload.instructionsText}</p>
              </div>
            )}

            {payload.termsText && (
              <div className="flex items-start gap-2 text-xs text-[#A99E9E]">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D69A85]" />
                <p className="leading-relaxed">{payload.termsText}</p>
              </div>
            )}

            {isReward && !revealed && (
              <div className="rounded-xl border border-[#D69A85]/25 bg-[#141214]/75 p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#A99E9E]">
                      {isFreeReward ? 'Free Drop · No Survey Needed' : `Cost to Unlock`}
                    </p>
                    <p className="font-mono-tabular flex items-baseline gap-2 text-lg font-bold text-[#E9E0DC]">
                      {!isFreeReward &&
                        payload.originalPointsCost &&
                        payload.originalPointsCost > (payload.pointsCost ?? 0) && (
                          <span className="text-sm font-medium text-[#A99E9E] line-through">
                            {payload.originalPointsCost.toLocaleString()} {unit}
                          </span>
                        )}
                      <span>
                        {payload.pointsLabel ||
                          (isFreeReward
                            ? `FREE · 0 ${unit}`
                            : `${(payload.pointsCost ?? 0).toLocaleString()} ${unit}`)}
                      </span>
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      if (!canAfford) return;
                      if (!alreadyClaimed) {
                        if (payload.rewardId) {
                          const ok = onClaimReward(payload.rewardId, rewardCost);
                          if (!ok) return;
                        }
                      }
                      setRevealed(true);
                    }}
                    className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-lg px-5 py-2.5 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <span>
                      {isFreeReward
                        ? 'Claim'
                        : alreadyClaimed
                          ? 'View Claim'
                          : `Claim for ${rewardCost.toLocaleString()} ${unit}`}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                {!isFreeReward && (
                  <div className="space-y-1 text-[11px] leading-relaxed">
                    <p className="text-[#A99E9E]">
                      Your balance: {lpBalance.toLocaleString()} {unit}
                    </p>
                    {canAfford ? (
                      <p className="text-[#A99E9E]">
                        Claiming this reward deducts {rewardCost.toLocaleString()} {unit} from
                        your balance.
                      </p>
                    ) : (
                      <p className="text-[#D69A85]">
                        Not enough {unit}. You need {shortfall.toLocaleString()} more {unit}.
                        Complete surveys to earn more {unit}.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {isReward && revealed && (
              <div className="reveal-slot relative rounded-xl border border-[#98434B]/60 bg-gradient-to-br from-[#29171C] to-[#141214] p-4 space-y-4">
                <CelebrationBurst triggerKey={`${payload.rewardId || payload.title}-claimed`} />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    <p className="text-sm font-bold text-[#E9E0DC]">
                      {isFreeReward ? 'Claim Unlocked' : 'Reward Claimed'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPlaintext((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E9E0DC]/15 px-2 py-1 text-[11px] text-[#E9E0DC] hover:border-[#D69A85]/50"
                  >
                    {showPlaintext ? (
                      <>
                        <EyeOff className="h-3 w-3" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3 w-3" />
                        <span>Reveal</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="space-y-2.5">
                  {credentialRows.length === 0 ? (
                    <div className="rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/90 px-3 py-2">
                      <p className="text-[10px] uppercase tracking-wider text-[#A99E9E]">
                        Account Name &amp; Password
                      </p>
                      <p className="font-mono-tabular text-xs font-semibold text-[#E9E0DC]">
                        Not set
                      </p>
                    </div>
                  ) : (
                    credentialRows.map((row) => {
                      const hasAccount = row.accountName.length > 0;
                      const hasPassword = row.accountPassword.length > 0;
                      const accountKey = `account-${row.index}`;
                      const passwordKey = `password-${row.index}`;
                      return (
                        <div
                          key={accountKey}
                          className="space-y-2 rounded-lg border border-[#E9E0DC]/10 bg-[#141214]/90 p-3"
                        >
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#D69A85]">
                            Account #{row.index}
                          </p>

                          <div className="flex items-center justify-between gap-2 rounded-md border border-[#E9E0DC]/8 bg-[#141214]/70 px-2.5 py-2">
                            <div className="min-w-0">
                              <p className="text-[10px] text-[#A99E9E]">Account Name</p>
                              <p className="font-mono-tabular truncate text-xs font-semibold text-[#E9E0DC]">
                                {!hasAccount
                                  ? 'Not set'
                                  : showPlaintext
                                    ? row.accountName
                                    : '••••••••••••'}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!hasAccount}
                              onClick={() => void handleCopy(accountKey, row.accountName)}
                              className="rounded-md border border-[#E9E0DC]/15 p-1.5 text-[#E9E0DC] hover:border-[#D69A85]/50 shrink-0 disabled:cursor-not-allowed disabled:opacity-35"
                              aria-label={`Copy account name ${row.index}`}
                            >
                              {copiedField === accountKey ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>

                          <div className="flex items-center justify-between gap-2 rounded-md border border-[#E9E0DC]/8 bg-[#141214]/70 px-2.5 py-2">
                            <div className="min-w-0">
                              <p className="text-[10px] text-[#A99E9E]">Password</p>
                              <p className="font-mono-tabular truncate text-xs font-semibold text-[#E9E0DC]">
                                {!hasPassword
                                  ? 'Not set'
                                  : showPlaintext
                                    ? row.accountPassword
                                    : '••••••••••••'}
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={!hasPassword}
                              onClick={() => void handleCopy(passwordKey, row.accountPassword)}
                              className="rounded-md border border-[#E9E0DC]/15 p-1.5 text-[#E9E0DC] hover:border-[#D69A85]/50 shrink-0 disabled:cursor-not-allowed disabled:opacity-35"
                              aria-label={`Copy password ${row.index}`}
                            >
                              {copiedField === passwordKey ? (
                                <Check className="h-3.5 w-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="h-3.5 w-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}

                  <div className="rounded-lg border border-[#D69A85]/25 bg-[#49232B]/25 p-3 flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#D69A85]" />
                    <p className="text-[11px] leading-relaxed text-[#E9E0DC]/85">
                      {hasAnyCredential ? (
                        <>
                          Use <strong className="text-[#E9E0DC]">Reveal</strong> to show each
                          account name and password set in Lootlane Studio, then copy them to
                          sign in.
                        </>
                      ) : (
                        <>
                          No account name or password is set for this reward yet. Add them in
                          Lootlane Studio under the reward&apos;s Game Accounts section.
                        </>
                      )}
                    </p>
                  </div>

                  {hasSafeExternal && (
                    <a
                      href={payload.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="liquid-glass-btn flex w-full items-center justify-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold text-[#E9E0DC]"
                    >
                      <span>Open Official Redemption Link</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}

            <div className="rounded-xl border border-[#E9E0DC]/10 bg-[#141214]/70 px-4 py-3 text-xs leading-relaxed text-[#A99E9E]">
              {staticNotice}
            </div>
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E9E0DC]/10 bg-[#141214]/90 px-6 py-4">
          {payload.pointsLabel ? (
            <span className="font-mono-tabular text-sm font-bold text-[#E9E0DC]">
              {payload.pointsLabel}
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="liquid-glass-ghost rounded-lg px-4 py-2 text-xs font-medium text-[#E9E0DC] whitespace-nowrap shrink-0"
            >
              Close
            </button>

            {!isReward && hasSafeExternal ? (
              <a
                href={payload.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0"
              >
                <span>{payload.ctaLabel || 'Open External Link'}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : !isReward && payload.internalRoute ? (
              <button
                type="button"
                onClick={() => {
                  const target = payload.internalRoute!;
                  onClose();
                  onNavigate(target);
                }}
                className="liquid-glass-btn inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-xs font-semibold text-[#E9E0DC] whitespace-nowrap shrink-0"
              >
                <span>{payload.ctaLabel || 'Explore'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>
        </footer>
      </aside>
    </div>
  );
}
