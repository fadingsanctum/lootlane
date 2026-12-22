import type {
  EventItem,
  HomepageSectionConfig,
  LootlaneSection,
  OfferItem,
  RewardItem,
  SiteSettings,
  SurveyPayload,
  SurveyVibe,
  SurveyVerdict,
  TaskItem,
} from '../types/lootlane';

export interface RawLootlaneFiles {
  'rewards.json': { schemaVersion?: number; items?: RewardItem[] };
  'tasks.json': { schemaVersion?: number; items?: TaskItem[] };
  'offers.json': { schemaVersion?: number; items?: OfferItem[] };
  'events.json': { schemaVersion?: number; items?: EventItem[] };
  'homepage.json': { schemaVersion?: number; sections?: HomepageSectionConfig[] };
  'settings.json': SiteSettings;
}

export interface LootlaneCatalogBundle {
  siteSettings: SiteSettings;
  rewardsCatalog: RewardItem[];
  freeClaimsCatalog: RewardItem[];
  pointsRewardsCatalog: RewardItem[];
  tasksCatalog: TaskItem[];
  offersCatalog: OfferItem[];
  eventsCatalog: EventItem[];
  homepageSections: HomepageSectionConfig[];
}

const INTERNAL_SECTIONS = new Set<LootlaneSection>(['home', 'tasks', 'free-claims', 'rewards']);

export const CONTENT_FILENAMES = [
  'rewards.json',
  'tasks.json',
  'offers.json',
  'events.json',
  'homepage.json',
  'settings.json',
] as const;

function normalizeRewardCredentials(item: RewardItem): RewardItem {
  if (Array.isArray(item.credentials) && item.credentials.length > 0) return item;
  // Support older saved content that stored one flat accountName/accountPassword pair.
  const legacy = item as RewardItem & { accountName?: unknown; accountPassword?: unknown };
  const accountName = typeof legacy.accountName === 'string' ? legacy.accountName : '';
  const accountPassword =
    typeof legacy.accountPassword === 'string' ? legacy.accountPassword : '';
  if (accountName || accountPassword) {
    return { ...item, credentials: [{ accountName, accountPassword }] };
  }
  return { ...item, credentials: [] };
}

export function buildCatalogFromFiles(raw: RawLootlaneFiles): LootlaneCatalogBundle {
  const rewardsCatalog = ((raw['rewards.json'].items ?? []) as RewardItem[])
    .filter((item) => item.status === 'published')
    .map(normalizeRewardCredentials)
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return {
    siteSettings: raw['settings.json'] as SiteSettings,
    rewardsCatalog,
    freeClaimsCatalog: rewardsCatalog.filter((item) => item.accessType === 'free'),
    pointsRewardsCatalog: rewardsCatalog.filter((item) => item.accessType === 'points'),
    tasksCatalog: ((raw['tasks.json'].items ?? []) as TaskItem[])
      .filter((item) => item.status === 'published')
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder),
    offersCatalog: ((raw['offers.json'].items ?? []) as OfferItem[])
      .filter((item) => item.status === 'published' && item.visible)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder),
    eventsCatalog: ((raw['events.json'].items ?? []) as EventItem[])
      .filter((item) => item.status === 'published')
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder),
    homepageSections: ((raw['homepage.json'].sections ?? []) as HomepageSectionConfig[])
      .filter((sec) => sec.enabled)
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder),
  };
}

// Load the six content JSON files at runtime so Lootlane Studio changes show up
// without rebuilding the website bundle.
export async function loadCatalogFromContent(
  basePath: string = import.meta.env.BASE_URL || '/',
): Promise<LootlaneCatalogBundle> {
  const prefix = basePath.endsWith('/') ? basePath : `${basePath}/`;
  const entries = await Promise.all(
    CONTENT_FILENAMES.map(async (filename) => {
      const res = await fetch(`${prefix}content/${filename}`, { cache: 'no-store' });
      if (!res.ok) {
        throw new Error(`Could not load content/${filename} (${res.status}).`);
      }
      return [filename, await res.json()] as const;
    }),
  );
  const raw = Object.fromEntries(entries) as unknown as RawLootlaneFiles;
  return buildCatalogFromFiles(raw);
}

export function isSurveyTask(task: TaskItem): task is TaskItem & { survey: SurveyPayload } {
  return task.taskKind === 'survey' && Boolean(task.survey && task.survey.questions.length > 0);
}

export function isSafeExternalUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!trimmed || /^(javascript|data|vbscript|file):/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isInternalSection(raw?: string | null): raw is LootlaneSection {
  if (!raw) return false;
  return INTERNAL_SECTIONS.has(raw.trim() as LootlaneSection);
}

export function safeImagePath(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('/assets/') || trimmed.includes('..')) return null;
  return trimmed;
}

export function computeSurveyVerdict(
  survey: SurveyPayload,
  answers: Record<string, string>,
): SurveyVerdict {
  const counts: Record<SurveyVibe, number> = {
    chaos: 0,
    chill: 0,
    tryhard: 0,
    goblin: 0,
  };

  for (const question of survey.questions) {
    const chosenId = answers[question.id];
    const opt = question.options.find((o) => o.id === chosenId);
    if (opt) {
      counts[opt.vibe] += 1;
    }
  }

  let topVibe: SurveyVibe = 'chill';
  let topScore = -1;
  (Object.keys(counts) as SurveyVibe[]).forEach((vibe) => {
    if (counts[vibe] > topScore) {
      topScore = counts[vibe];
      topVibe = vibe;
    }
  });

  return survey.verdicts[topVibe];
}

export function selectByIdsOrFallback<T extends { id: string }>(
  items: T[],
  selectedIds: string[] | undefined,
  fallback: (list: T[]) => T[],
): T[] {
  if (selectedIds && selectedIds.length > 0) {
    const byId = new Map(items.map((item) => [item.id, item]));
    const picked = selectedIds.map((id) => byId.get(id)).filter((x): x is T => Boolean(x));
    if (picked.length > 0) return picked;
  }
  return fallback(items);
}
