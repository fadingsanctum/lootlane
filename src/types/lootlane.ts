export type LootlaneSection = 'home' | 'tasks' | 'free-claims' | 'rewards';

export type RewardAccessType = 'free' | 'points';

export type ContentStatus = 'draft' | 'published' | 'paused' | 'archived';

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

export interface RewardItem {
  id: string;
  accessType: RewardAccessType;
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
  status: ContentStatus;
  sortOrder: number;
}

export interface TaskItem {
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
  status: ContentStatus;
  sortOrder: number;
  survey?: SurveyPayload;
}

export interface OfferItem {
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
  status: ContentStatus;
  sortOrder: number;
}

export interface EventItem {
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
  status: ContentStatus;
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

export interface HeroSlide {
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

export interface HomepageSectionConfig {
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
  slides?: HeroSlide[];
  spotlightTitle?: string;
  spotlightButtonLabel?: string;
  spotlightButtonLink?: string;
  spotlightEventIds?: string[];
  selectedIds: string[];
}

export interface SocialLink {
  label: string;
  url: string;
}

export interface SiteSettings {
  schemaVersion: number;
  siteTitle: string;
  siteTagline: string;
  siteSubtitle: string;
  metaDescription: string;
  pointsUnitLabel: string;
  staticModeNotice: string;
  footerText: string;
  contactUrl?: string;
  socialLinks?: SocialLink[];
}

export interface DetailModalPayload {
  kind: 'reward' | 'task' | 'event' | 'offer';
  rewardId?: string;
  accessType?: RewardAccessType;
  pointsCost?: number;
  originalPointsCost?: number;
  pointsUnit?: string;
  title: string;
  subtitle: string;
  description: string;
  imagePath: string;
  pointsLabel?: string;
  metaRows: Array<{ label: string; value: string }>;
  instructionsLabel?: string;
  instructionsText?: string;
  termsText?: string;
  externalUrl?: string;
  internalRoute?: LootlaneSection;
  ctaLabel?: string;
  credentials?: RewardCredential[];
}
