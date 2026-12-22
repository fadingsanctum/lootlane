export type StudioTab =
  | 'overview'
  | 'free-claims'
  | 'points-rewards'
  | 'surveys'
  | 'offers'
  | 'events'
  | 'homepage'
  | 'settings'
  | 'preview'
  | 'publish';

export type SurveyVibe = 'chaos' | 'chill' | 'tryhard' | 'goblin';

export interface SurveyOption {
  id: string;
  label: string;
  reaction: string;
  vibe: SurveyVibe;
}

export interface SurveyQuestion {
  id: string;
  prompt: string;
  options: SurveyOption[];
}

export interface SurveyVerdict {
  vibe: SurveyVibe;
  title: string;
  tagline: string;
}

export interface SurveyPayload {
  shortTag: string;
  badgeLabel: string;
  questions: SurveyQuestion[];
  verdicts: Record<SurveyVibe, SurveyVerdict>;
}

export interface RewardCredential {
  accountName: string;
  accountPassword: string;
}

export interface RewardRecord {
  id: string;
  accessType: 'free' | 'points';
  title: string;
  description: string;
  category: string;
  pointsCost: number;
  originalPointsCost?: number;
  stockLabel: string;
  stockCount?: number;
  imagePath: string;
  publisherNote: string;
  eligibility: string;
  regionEligibility: string;
  expiresLabel: string;
  distributionInstructions: string;
  termsSummary: string;
  externalUrl?: string;
  credentials?: RewardCredential[];
  ctaLabel: string;
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
  sortOrder: number;
}

export interface TaskRecord {
  id: string;
  taskKind: 'standard' | 'survey';
  title: string;
  description: string;
  category: string;
  rewardPoints: number;
  estimatedMinutes: number;
  difficulty: string;
  frequency: string;
  requirements: string;
  sponsorLabel: string;
  imagePath: string;
  regionEligibility: string;
  ageRequirement: string;
  startsLabel: string;
  expiresLabel: string;
  externalUrl?: string;
  ctaLabel: string;
  featured: boolean;
  status: 'draft' | 'published' | 'paused' | 'archived';
  sortOrder: number;
  survey?: SurveyPayload;
}

export interface OfferRecord {
  id: string;
  title: string;
  description: string;
  bannerImagePath: string;
  destinationUrl: string;
  ctaLabel: string;
  associatedRewardId?: string;
  associatedEventId?: string;
  startsAt?: string;
  endsAt?: string;
  visible: boolean;
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
  sortOrder: number;
}

export interface EventRecord {
  id: string;
  title: string;
  seasonLabel: string;
  description: string;
  sponsorName: string;
  imagePath: string;
  highlightLabel: string;
  startsLabel: string;
  endsLabel: string;
  startsAt?: string;
  endsAt?: string;
  badgeTitle: string;
  externalUrl?: string;
  featured: boolean;
  status: 'draft' | 'published' | 'archived';
  sortOrder: number;
}

export type HomepageSectionType =
  | 'hero_banner'
  | 'announcement_banner'
  | 'free_claims'
  | 'points_rewards'
  | 'featured_rewards'
  | 'available_tasks'
  | 'special_offers'
  | 'trending_rewards'
  | 'seasonal_events'
  | 'how_lootlane_works';

export interface HeroSlideRecord {
  id: string;
  title: string;
  description: string;
  kickerText?: string;
  badgeText?: string;
  buttonLabel?: string;
  buttonLink?: string;
  secondaryButtonLabel?: string;
  secondaryButtonLink?: string;
  imagePath?: string;
}

export interface HomepageSectionRecord {
  sectionKey: string;
  sectionType: HomepageSectionType;
  enabled: boolean;
  sortOrder: number;
  title: string;
  description: string;
  kickerText?: string;
  buttonLabel: string;
  buttonLink: string;
  secondaryButtonLabel?: string;
  secondaryButtonLink?: string;
  imagePath?: string;
  slides?: HeroSlideRecord[];
  spotlightTitle?: string;
  spotlightButtonLabel?: string;
  spotlightButtonLink?: string;
  spotlightEventIds?: string[];
  selectedIds: string[];
}

export interface SiteSettingsRecord {
  schemaVersion: number;
  siteTitle: string;
  siteTagline: string;
  siteSubtitle: string;
  metaDescription: string;
  pointsUnitLabel: string;
  staticModeNotice: string;
  footerText: string;
  contactUrl?: string;
  socialLinks?: Array<{ label: string; url: string }>;
}

export interface ContentFiles {
  'rewards.json': { schemaVersion: number; items: RewardRecord[] };
  'tasks.json': { schemaVersion: number; items: TaskRecord[] };
  'offers.json': { schemaVersion: number; items: OfferRecord[] };
  'events.json': { schemaVersion: number; items: EventRecord[] };
  'homepage.json': { schemaVersion: number; sections: HomepageSectionRecord[] };
  'settings.json': SiteSettingsRecord;
}

export interface ProjectState {
  projectRoot: string | null;
  files: ContentFiles | null;
  assets: Record<string, string[]>;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  file: string;
  location: string;
  message: string;
}

export interface ValidationReport {
  ok: boolean;
  counts: {
    rewards: number;
    tasks: number;
    funSurveys: number;
    offers: number;
    events: number;
    errors: number;
    warnings: number;
  };
  issues: ValidationIssue[];
}

export interface SiteUpdateEvent {
  ok: boolean;
  output: string;
  at: number;
  building?: boolean;
  live?: boolean;
}

export interface SiteStatus {
  building: boolean;
  lastBuild: SiteUpdateEvent | null;
}

export interface LootlaneStudioApi {
  getInitialState: () => Promise<ProjectState>;
  pickProject: () => Promise<ProjectState | null>;
  reloadProject: () => Promise<ProjectState>;
  saveFile: <K extends keyof ContentFiles>(
    filename: K,
    payload: ContentFiles[K],
  ) => Promise<{ ok: boolean; filename: K }>;
  importImage: (
    folder: 'homepage' | 'rewards' | 'tasks' | 'offers' | 'events',
  ) => Promise<{ imagePath: string; assets: Record<string, string[]> } | null>;
  validateContent: () => Promise<{ ok: boolean; report: ValidationReport | null; rawOutput: string }>;
  buildSite: () => Promise<{ ok: boolean; output: string }>;
  openPreview: () => Promise<{ url: string }>;
  getPreviewUrl?: () => Promise<{ url: string }>;
  openPreviewWindow?: () => Promise<{ url: string }>;
  getSiteStatus?: () => Promise<SiteStatus>;
  onSiteUpdated?: (callback: (event: SiteUpdateEvent) => void) => () => void;
  openDistFolder: () => Promise<{ path: string }>;
}

declare global {
  interface Window {
    lootlaneStudio?: LootlaneStudioApi;
  }
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}
