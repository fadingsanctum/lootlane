export interface LootlaneWallet {
  lp: number;
  /** Map of survey task ID -> time (ms) when LP was last earned for it. */
  completedSurveyAt: Record<string, number>;
  claimedRewardIds: string[];
}

/** Surveys become available again 5 hours after LP is earned. */
export const SURVEY_REFRESH_MS = 5 * 60 * 60 * 1000;

const STORAGE_KEY = 'lootlane_wallet_v1';

export const EMPTY_WALLET: LootlaneWallet = {
  lp: 0,
  completedSurveyAt: {},
  claimedRewardIds: [],
};

function uniqueStrings(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(new Set(value.filter((v): v is string => typeof v === 'string')));
}

function readCompletions(parsed: Partial<LootlaneWallet> & { completedSurveyIds?: unknown }) {
  const result: Record<string, number> = {};
  const raw = parsed.completedSurveyAt;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [id, at] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof at === 'number' && Number.isFinite(at) && at > 0) result[id] = at;
    }
  }
  // Migrate old list of completed IDs: keep them on cooldown from now.
  const now = Date.now();
  for (const id of uniqueStrings(parsed.completedSurveyIds)) {
    if (!(id in result)) result[id] = now;
  }
  return result;
}

export function loadWallet(): LootlaneWallet {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_WALLET, completedSurveyAt: {}, claimedRewardIds: [] };
    const parsed = JSON.parse(raw) as Partial<LootlaneWallet> & { completedSurveyIds?: unknown };
    const lp =
      typeof parsed.lp === 'number' && Number.isFinite(parsed.lp) && parsed.lp > 0
        ? Math.floor(parsed.lp)
        : 0;
    return {
      lp,
      completedSurveyAt: readCompletions(parsed),
      claimedRewardIds: uniqueStrings(parsed.claimedRewardIds),
    };
  } catch {
    return { ...EMPTY_WALLET, completedSurveyAt: {}, claimedRewardIds: [] };
  }
}

export function saveWallet(wallet: LootlaneWallet) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(wallet));
  } catch {
    // Non-fatal in private browsing
  }
}

/** Survey is available again when the refresh time has passed. */
export function isSurveyAvailable(
  wallet: LootlaneWallet,
  surveyId: string,
  now: number = Date.now(),
): boolean {
  const at = wallet.completedSurveyAt[surveyId];
  if (!at) return true;
  return now - at >= SURVEY_REFRESH_MS;
}

/** Milliseconds until the survey can give LP again. 0 means available now. */
export function surveyCooldownRemainingMs(
  wallet: LootlaneWallet,
  surveyId: string,
  now: number = Date.now(),
): number {
  const at = wallet.completedSurveyAt[surveyId];
  if (!at) return 0;
  return Math.max(0, at + SURVEY_REFRESH_MS - now);
}
