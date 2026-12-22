import fs from 'node:fs';
import path from 'node:path';

interface ValidationIssue {
  severity: 'error' | 'warning';
  file: string;
  location: string;
  message: string;
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif', '.svg']);
const INTERNAL_ROUTES = new Set(['home', 'tasks', 'rewards', 'free-claims', '']);
const ALLOWED_SECTION_TYPES = new Set([
  'hero_banner',
  'announcement_banner',
  'free_claims',
  'points_rewards',
  'featured_rewards',
  'available_tasks',
  'special_offers',
  'trending_rewards',
  'seasonal_events',
  'how_lootlane_works',
]);
const ALLOWED_VIBES = new Set(['chaos', 'chill', 'tryhard', 'goblin']);
const FORBIDDEN_KEY_RE =
  /(apikey|api_key|secret|password|privatekey|private_key|claimcode|claim_code|redemptioncode|service_role|servicerole|access_token|accesstoken|bearer)/i;
// Reward claim credentials set by the owner in Lootlane Studio.
const ALLOWED_CREDENTIAL_KEYS = new Set(['accountName', 'accountPassword']);
const SECRET_VALUE_RES: Array<{ label: string; re: RegExp }> = [
  { label: 'private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { label: 'Google API key', re: /\bAIza[0-9A-Za-z_-]{20,}\b/ },
  { label: 'GitHub token', re: /\bgh[pousr]_[0-9A-Za-z]{20,}\b/ },
  { label: 'Stripe/secret key', re: /\bsk_(?:live|test)_[0-9A-Za-z]{16,}\b/ },
];

const rootDir = process.cwd();
const contentDir = path.join(rootDir, 'content');
const publicDir = path.join(rootDir, 'public');
const jsonOutput = process.argv.includes('--json');

const issues: ValidationIssue[] = [];

function addError(file: string, location: string, message: string) {
  issues.push({ severity: 'error', file, location, message });
}

function addWarning(file: string, location: string, message: string) {
  issues.push({ severity: 'warning', file, location, message });
}

function readJson(filename: string): Record<string, unknown> | null {
  const fullPath = path.join(contentDir, filename);
  if (!fs.existsSync(fullPath)) {
    addError(filename, 'file', `Missing required file: content/${filename}`);
    return null;
  }
  try {
    const raw = fs.readFileSync(fullPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      addError(filename, 'root', 'Root JSON value must be an object.');
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch (err: unknown) {
    addError(
      filename,
      'syntax',
      err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON syntax.',
    );
    return null;
  }
}

function scanForSecrets(
  file: string,
  value: unknown,
  loc: string,
  allowCredentialKeys = false,
) {
  if (typeof value === 'string') {
    for (const rule of SECRET_VALUE_RES) {
      if (rule.re.test(value)) {
        addError(file, loc, `Potential ${rule.label} detected in public content.`);
      }
    }
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, idx) =>
      scanForSecrets(file, item, `${loc}[${idx}]`, allowCredentialKeys),
    );
    return;
  }
  if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (
        !(allowCredentialKeys && ALLOWED_CREDENTIAL_KEYS.has(key)) &&
        FORBIDDEN_KEY_RE.test(key)
      ) {
        addError(file, `${loc}.${key}`, `Forbidden sensitive field name "${key}" in public JSON.`);
      }
      scanForSecrets(file, entry, `${loc}.${key}`, allowCredentialKeys);
    }
  }
}

function checkImagePath(file: string, loc: string, value: unknown, allowEmpty = true) {
  if (value === undefined || value === null || value === '') {
    if (!allowEmpty) addError(file, loc, 'Image path is required.');
    return;
  }
  if (typeof value !== 'string') {
    addError(file, loc, 'Image path must be a string.');
    return;
  }
  if (/^https?:\/\//i.test(value)) {
    addError(
      file,
      loc,
      `External image URL "${value}" is not permitted. Store images locally under public/assets/.`,
    );
    return;
  }
  if (!value.startsWith('/assets/')) {
    addError(file, loc, `Image path "${value}" must start with "/assets/".`);
    return;
  }
  if (value.includes('..') || value.includes('\\')) {
    addError(file, loc, `Image path "${value}" contains invalid traversal characters.`);
    return;
  }
  const ext = path.extname(value).toLowerCase();
  if (!ALLOWED_IMAGE_EXTS.has(ext)) {
    addError(file, loc, `Unsupported image extension "${ext}" in "${value}".`);
    return;
  }
  const diskPath = path.join(publicDir, value.replace(/^\/+/, ''));
  if (!fs.existsSync(diskPath)) {
    addError(file, loc, `Referenced image file not found: public${value}`);
  }
}

function checkUrlOrRoute(
  file: string,
  loc: string,
  value: unknown,
  allowInternalRoutes = true,
) {
  if (value === undefined || value === null || value === '') return;
  if (typeof value !== 'string') {
    addError(file, loc, 'URL must be a string.');
    return;
  }
  const trimmed = value.trim();
  if (!trimmed) return;
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    addError(file, loc, `Unsafe URL scheme in "${trimmed}".`);
    return;
  }
  if (allowInternalRoutes && INTERNAL_ROUTES.has(trimmed)) return;
  if (trimmed.startsWith('#')) return;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      addError(file, loc, `URL "${trimmed}" must use https:// or http://.`);
    }
  } catch {
    addError(file, loc, `Invalid URL or internal route: "${trimmed}".`);
  }
}

function isNonEmptyString(v: unknown): v is string {
  return typeof v === 'string' && v.trim().length > 0;
}

function checkItemsEnvelope(
  file: string,
  data: Record<string, unknown> | null,
  allowCredentialKeys = false,
): Array<Record<string, unknown>> | null {
  if (!data) return null;
  scanForSecrets(file, data, 'root', allowCredentialKeys);
  if (data.schemaVersion !== 1) {
    addError(file, 'schemaVersion', 'schemaVersion must equal 1.');
  }
  if (!Array.isArray(data.items)) {
    addError(file, 'items', '"items" must be an array.');
    return null;
  }
  return data.items as Array<Record<string, unknown>>;
}

// 1. Validate rewards.json
const rewardsData = readJson('rewards.json');
const rewardItems = checkItemsEnvelope('rewards.json', rewardsData, true);
const rewardIds = new Set<string>();
if (rewardItems) {
  rewardItems.forEach((item, idx) => {
    const loc = `items[${idx}]`;
    const id = item?.id;
    if (typeof id !== 'string' || !SLUG_RE.test(id)) {
      addError('rewards.json', `${loc}.id`, 'ID must be a lowercase kebab-case slug.');
    } else if (rewardIds.has(id)) {
      addError('rewards.json', `${loc}.id`, `Duplicate reward ID "${id}".`);
    } else {
      rewardIds.add(id);
    }
    if (!isNonEmptyString(item?.title)) addError('rewards.json', `${loc}.title`, 'Title is required.');
    if (!isNonEmptyString(item?.description))
      addError('rewards.json', `${loc}.description`, 'Description is required.');
    if (!isNonEmptyString(item?.category))
      addError('rewards.json', `${loc}.category`, 'Category is required.');
    if (!['free', 'points'].includes(String(item?.accessType))) {
      addError('rewards.json', `${loc}.accessType`, 'accessType must be "free" or "points".');
    } else if (item?.accessType === 'free' && item?.pointsCost !== 0) {
      addError('rewards.json', `${loc}.pointsCost`, 'Free claim items must have pointsCost set to 0.');
    } else if (item?.accessType === 'points' && (typeof item?.pointsCost !== 'number' || item.pointsCost < 1)) {
      addError('rewards.json', `${loc}.pointsCost`, 'Points-unlock items must have pointsCost >= 1.');
    }
    if (typeof item?.pointsCost !== 'number' || !Number.isInteger(item.pointsCost) || item.pointsCost < 0)
      addError('rewards.json', `${loc}.pointsCost`, 'pointsCost must be a non-negative integer.');
    if (item?.originalPointsCost !== undefined) {
      if (
        typeof item.originalPointsCost !== 'number' ||
        !Number.isInteger(item.originalPointsCost) ||
        item.originalPointsCost < 1
      ) {
        addError('rewards.json', `${loc}.originalPointsCost`, 'originalPointsCost must be a positive integer.');
      } else if (
        typeof item.pointsCost === 'number' &&
        item.pointsCost >= 1 &&
        item.originalPointsCost <= item.pointsCost
      ) {
        addError(
          'rewards.json',
          `${loc}.originalPointsCost`,
          'originalPointsCost must be greater than pointsCost.',
        );
      }
    }
    if (item?.stockCount !== undefined && (typeof item.stockCount !== 'number' || !Number.isInteger(item.stockCount) || item.stockCount < 0))
      addError('rewards.json', `${loc}.stockCount`, 'stockCount must be a non-negative integer.');
    if (!['draft', 'published', 'archived'].includes(String(item?.status)))
      addError('rewards.json', `${loc}.status`, 'Status must be draft, published, or archived.');
    if (typeof item?.featured !== 'boolean')
      addError('rewards.json', `${loc}.featured`, 'featured must be a boolean.');
    if (typeof item?.sortOrder !== 'number' || !Number.isInteger(item.sortOrder) || item.sortOrder < 0)
      addError('rewards.json', `${loc}.sortOrder`, 'sortOrder must be a non-negative integer.');
    checkImagePath('rewards.json', `${loc}.imagePath`, item?.imagePath, true);
    checkUrlOrRoute('rewards.json', `${loc}.externalUrl`, item?.externalUrl, false);
    if (item?.accountName !== undefined || item?.accountPassword !== undefined) {
      addError(
        'rewards.json',
        loc,
        'Use the "credentials" array of { accountName, accountPassword } pairs instead of top-level accountName/accountPassword.',
      );
    }
    if (item?.credentials !== undefined) {
      if (!Array.isArray(item.credentials)) {
        addError('rewards.json', `${loc}.credentials`, 'credentials must be an array.');
      } else {
        item.credentials.forEach((cred: unknown, credIdx: number) => {
          const credLoc = `${loc}.credentials[${credIdx}]`;
          if (!cred || typeof cred !== 'object' || Array.isArray(cred)) {
            addError('rewards.json', credLoc, 'Each credential must be an object with accountName and accountPassword.');
            return;
          }
          const c = cred as Record<string, unknown>;
          if (c.accountName !== undefined && typeof c.accountName !== 'string')
            addError('rewards.json', `${credLoc}.accountName`, 'accountName must be a string.');
          if (c.accountPassword !== undefined && typeof c.accountPassword !== 'string')
            addError('rewards.json', `${credLoc}.accountPassword`, 'accountPassword must be a string.');
        });
      }
    }
  });
}

// 2. Validate events.json
const eventsData = readJson('events.json');
const eventItems = checkItemsEnvelope('events.json', eventsData);
const eventIds = new Set<string>();
if (eventItems) {
  eventItems.forEach((item, idx) => {
    const loc = `items[${idx}]`;
    const id = item?.id;
    if (typeof id !== 'string' || !SLUG_RE.test(id)) {
      addError('events.json', `${loc}.id`, 'ID must be a lowercase kebab-case slug.');
    } else if (eventIds.has(id)) {
      addError('events.json', `${loc}.id`, `Duplicate event ID "${id}".`);
    } else {
      eventIds.add(id);
    }
    if (!isNonEmptyString(item?.title)) addError('events.json', `${loc}.title`, 'Title is required.');
    if (!isNonEmptyString(item?.description))
      addError('events.json', `${loc}.description`, 'Description is required.');
    if (!['draft', 'published', 'archived'].includes(String(item?.status)))
      addError('events.json', `${loc}.status`, 'Status must be draft, published, or archived.');
    if (typeof item?.featured !== 'boolean')
      addError('events.json', `${loc}.featured`, 'featured must be a boolean.');
    if (typeof item?.sortOrder !== 'number' || !Number.isInteger(item.sortOrder) || item.sortOrder < 0)
      addError('events.json', `${loc}.sortOrder`, 'sortOrder must be a non-negative integer.');
    checkImagePath('events.json', `${loc}.imagePath`, item?.imagePath, true);
    checkUrlOrRoute('events.json', `${loc}.externalUrl`, item?.externalUrl, false);
  });
}

// 3. Validate tasks.json
const tasksData = readJson('tasks.json');
const taskItems = checkItemsEnvelope('tasks.json', tasksData);
const taskIds = new Set<string>();
let surveyCount = 0;
if (taskItems) {
  taskItems.forEach((item, idx) => {
    const loc = `items[${idx}]`;
    const id = item?.id;
    if (typeof id !== 'string' || !SLUG_RE.test(id)) {
      addError('tasks.json', `${loc}.id`, 'ID must be a lowercase kebab-case slug.');
    } else if (taskIds.has(id)) {
      addError('tasks.json', `${loc}.id`, `Duplicate task ID "${id}".`);
    } else {
      taskIds.add(id);
    }
    const kind = String(item?.taskKind);
    if (!['standard', 'survey'].includes(kind)) {
      addError('tasks.json', `${loc}.taskKind`, 'taskKind must be "standard" or "survey".');
    }
    if (!isNonEmptyString(item?.title)) addError('tasks.json', `${loc}.title`, 'Title is required.');
    if (!isNonEmptyString(item?.description))
      addError('tasks.json', `${loc}.description`, 'Description is required.');
    if (!isNonEmptyString(item?.category))
      addError('tasks.json', `${loc}.category`, 'Category is required.');
    if (typeof item?.rewardPoints !== 'number' || !Number.isInteger(item.rewardPoints) || item.rewardPoints < 0)
      addError('tasks.json', `${loc}.rewardPoints`, 'rewardPoints must be a non-negative integer.');
    if (typeof item?.estimatedMinutes !== 'number' || !Number.isInteger(item.estimatedMinutes) || item.estimatedMinutes < 1)
      addError('tasks.json', `${loc}.estimatedMinutes`, 'estimatedMinutes must be an integer >= 1.');
    if (!['draft', 'published', 'paused', 'archived'].includes(String(item?.status)))
      addError('tasks.json', `${loc}.status`, 'Status must be draft, published, paused, or archived.');
    if (typeof item?.featured !== 'boolean')
      addError('tasks.json', `${loc}.featured`, 'featured must be a boolean.');
    if (typeof item?.sortOrder !== 'number' || !Number.isInteger(item.sortOrder) || item.sortOrder < 0)
      addError('tasks.json', `${loc}.sortOrder`, 'sortOrder must be a non-negative integer.');
    checkImagePath('tasks.json', `${loc}.imagePath`, item?.imagePath, true);
    checkUrlOrRoute('tasks.json', `${loc}.externalUrl`, item?.externalUrl, false);

    if (kind === 'survey') {
      surveyCount += 1;
      const survey = item?.survey as Record<string, unknown> | undefined;
      if (!survey || typeof survey !== 'object') {
        addError('tasks.json', `${loc}.survey`, 'Survey tasks must include a "survey" object.');
      } else {
        if (!isNonEmptyString(survey.shortTag))
          addError('tasks.json', `${loc}.survey.shortTag`, 'shortTag is required.');
        if (!isNonEmptyString(survey.badgeLabel))
          addError('tasks.json', `${loc}.survey.badgeLabel`, 'badgeLabel is required.');
        if (!Array.isArray(survey.questions) || survey.questions.length === 0) {
          addError('tasks.json', `${loc}.survey.questions`, 'At least 1 question is required.');
        } else {
          const qIds = new Set<string>();
          survey.questions.forEach((qRaw, qIdx) => {
            const q = qRaw as Record<string, unknown>;
            const qLoc = `${loc}.survey.questions[${qIdx}]`;
            if (!isNonEmptyString(q?.id) || qIds.has(String(q.id))) {
              addError('tasks.json', `${qLoc}.id`, 'Unique question id is required.');
            } else {
              qIds.add(String(q.id));
            }
            if (!isNonEmptyString(q?.prompt))
              addError('tasks.json', `${qLoc}.prompt`, 'Question prompt is required.');
            if (!Array.isArray(q?.options) || q.options.length < 2) {
              addError('tasks.json', `${qLoc}.options`, 'Each question needs at least 2 options.');
            } else {
              const oIds = new Set<string>();
              q.options.forEach((oRaw, oIdx) => {
                const o = oRaw as Record<string, unknown>;
                const oLoc = `${qLoc}.options[${oIdx}]`;
                if (!isNonEmptyString(o?.id) || oIds.has(String(o.id))) {
                  addError('tasks.json', `${oLoc}.id`, 'Unique option id is required.');
                } else {
                  oIds.add(String(o.id));
                }
                if (!isNonEmptyString(o?.label))
                  addError('tasks.json', `${oLoc}.label`, 'Option label is required.');
                if (!isNonEmptyString(o?.reaction))
                  addError('tasks.json', `${oLoc}.reaction`, 'Option reaction is required.');
                if (!ALLOWED_VIBES.has(String(o?.vibe)))
                  addError('tasks.json', `${oLoc}.vibe`, 'vibe must be chaos, chill, tryhard, or goblin.');
              });
            }
          });
        }
        const verdicts = survey.verdicts as Record<string, Record<string, unknown>> | undefined;
        if (!verdicts || typeof verdicts !== 'object') {
          addError('tasks.json', `${loc}.survey.verdicts`, 'verdicts object is required.');
        } else {
          for (const vibe of ALLOWED_VIBES) {
            const v = verdicts[vibe];
            if (!v || !isNonEmptyString(v.title) || !isNonEmptyString(v.tagline)) {
              addError(
                'tasks.json',
                `${loc}.survey.verdicts.${vibe}`,
                `Verdict "${vibe}" requires title and tagline.`,
              );
            }
          }
        }
      }
    }
  });
}

// 4. Validate offers.json
const offersData = readJson('offers.json');
const offerItems = checkItemsEnvelope('offers.json', offersData);
const offerIds = new Set<string>();
if (offerItems) {
  offerItems.forEach((item, idx) => {
    const loc = `items[${idx}]`;
    const id = item?.id;
    if (typeof id !== 'string' || !SLUG_RE.test(id)) {
      addError('offers.json', `${loc}.id`, 'ID must be a lowercase kebab-case slug.');
    } else if (offerIds.has(id)) {
      addError('offers.json', `${loc}.id`, `Duplicate offer ID "${id}".`);
    } else {
      offerIds.add(id);
    }
    if (!isNonEmptyString(item?.title)) addError('offers.json', `${loc}.title`, 'Title is required.');
    if (!isNonEmptyString(item?.description))
      addError('offers.json', `${loc}.description`, 'Description is required.');
    if (!['draft', 'published', 'archived'].includes(String(item?.status)))
      addError('offers.json', `${loc}.status`, 'Status must be draft, published, or archived.');
    if (typeof item?.visible !== 'boolean')
      addError('offers.json', `${loc}.visible`, 'visible must be a boolean.');
    if (typeof item?.featured !== 'boolean')
      addError('offers.json', `${loc}.featured`, 'featured must be a boolean.');
    if (typeof item?.sortOrder !== 'number' || !Number.isInteger(item.sortOrder) || item.sortOrder < 0)
      addError('offers.json', `${loc}.sortOrder`, 'sortOrder must be a non-negative integer.');
    checkImagePath('offers.json', `${loc}.bannerImagePath`, item?.bannerImagePath, true);
    checkUrlOrRoute('offers.json', `${loc}.destinationUrl`, item?.destinationUrl, true);
    if (isNonEmptyString(item?.associatedRewardId) && !rewardIds.has(item.associatedRewardId)) {
      addError(
        'offers.json',
        `${loc}.associatedRewardId`,
        `Referenced reward ID "${item.associatedRewardId}" does not exist in rewards.json.`,
      );
    }
    if (isNonEmptyString(item?.associatedEventId) && !eventIds.has(item.associatedEventId)) {
      addError(
        'offers.json',
        `${loc}.associatedEventId`,
        `Referenced event ID "${item.associatedEventId}" does not exist in events.json.`,
      );
    }
  });
}

// 5. Validate homepage.json
const homepageData = readJson('homepage.json');
if (homepageData) {
  scanForSecrets('homepage.json', homepageData, 'root');
  if (homepageData.schemaVersion !== 1) {
    addError('homepage.json', 'schemaVersion', 'schemaVersion must equal 1.');
  }
  if (!Array.isArray(homepageData.sections)) {
    addError('homepage.json', 'sections', '"sections" must be an array.');
  } else {
    const keys = new Set<string>();
    (homepageData.sections as Array<Record<string, unknown>>).forEach((sec, idx) => {
      const loc = `sections[${idx}]`;
      const key = sec?.sectionKey;
      if (typeof key !== 'string' || !SLUG_RE.test(key)) {
        addError('homepage.json', `${loc}.sectionKey`, 'sectionKey must be a kebab-case slug.');
      } else if (keys.has(key)) {
        addError('homepage.json', `${loc}.sectionKey`, `Duplicate sectionKey "${key}".`);
      } else {
        keys.add(key);
      }
      const sType = String(sec?.sectionType);
      if (!ALLOWED_SECTION_TYPES.has(sType)) {
        addError('homepage.json', `${loc}.sectionType`, `Unsupported sectionType "${sType}".`);
      }
      if (typeof sec?.enabled !== 'boolean') {
        addError('homepage.json', `${loc}.enabled`, 'enabled must be a boolean.');
      }
      if (typeof sec?.sortOrder !== 'number' || !Number.isInteger(sec.sortOrder) || sec.sortOrder < 0) {
        addError('homepage.json', `${loc}.sortOrder`, 'sortOrder must be a non-negative integer.');
      }
      if (!isNonEmptyString(sec?.title)) {
        addError('homepage.json', `${loc}.title`, 'Section title is required.');
      }
      checkImagePath('homepage.json', `${loc}.imagePath`, sec?.imagePath, true);
      checkUrlOrRoute('homepage.json', `${loc}.buttonLink`, sec?.buttonLink, true);
      checkUrlOrRoute('homepage.json', `${loc}.secondaryButtonLink`, sec?.secondaryButtonLink, true);

      if (sec?.slides !== undefined) {
        if (!Array.isArray(sec.slides)) {
          addError('homepage.json', `${loc}.slides`, 'slides must be an array.');
        } else {
          const slideIds = new Set<string>();
          (sec.slides as Array<Record<string, unknown>>).forEach((slide, sIdx) => {
            const sLoc = `${loc}.slides[${sIdx}]`;
            const slideId = slide?.id;
            if (typeof slideId !== 'string' || !slideId.trim()) {
              addError('homepage.json', `${sLoc}.id`, 'Slide id is required.');
            } else if (slideIds.has(slideId)) {
              addError('homepage.json', `${sLoc}.id`, `Duplicate slide id "${slideId}".`);
            } else {
              slideIds.add(slideId);
            }
            if (!isNonEmptyString(slide?.title)) {
              addError('homepage.json', `${sLoc}.title`, 'Slide title is required.');
            }
            if (typeof slide?.description !== 'string') {
              addError('homepage.json', `${sLoc}.description`, 'Slide description must be a string.');
            }
            for (const field of [
              'kickerText',
              'badgeText',
              'buttonLabel',
              'buttonLink',
              'secondaryButtonLabel',
              'secondaryButtonLink',
              'imagePath',
            ]) {
              if (slide?.[field] !== undefined && typeof slide[field] !== 'string') {
                addError('homepage.json', `${sLoc}.${field}`, `${field} must be a string.`);
              }
            }
            checkImagePath('homepage.json', `${sLoc}.imagePath`, slide?.imagePath, true);
            checkUrlOrRoute('homepage.json', `${sLoc}.buttonLink`, slide?.buttonLink, true);
            checkUrlOrRoute('homepage.json', `${sLoc}.secondaryButtonLink`, slide?.secondaryButtonLink, true);
          });
        }
      }

      if (!Array.isArray(sec?.selectedIds)) {
        addError('homepage.json', `${loc}.selectedIds`, 'selectedIds must be an array of IDs.');
      } else {
        const refSet =
          sType === 'featured_rewards' ||
          sType === 'trending_rewards' ||
          sType === 'free_claims' ||
          sType === 'points_rewards' ||
          sType === 'hero_banner'
            ? rewardIds
            : sType === 'available_tasks'
              ? taskIds
              : sType === 'special_offers'
                ? offerIds
                : sType === 'seasonal_events'
                  ? eventIds
                  : null;
        if (refSet) {
          (sec.selectedIds as unknown[]).forEach((refId, rIdx) => {
            if (typeof refId !== 'string' || !refSet.has(refId)) {
              addWarning(
                'homepage.json',
                `${loc}.selectedIds[${rIdx}]`,
                `Referenced ID "${String(refId)}" was not found for sectionType "${sType}".`,
              );
            }
          });
        }
      }
    });
  }
}

// 6. Validate settings.json
const settingsData = readJson('settings.json');
if (settingsData) {
  scanForSecrets('settings.json', settingsData, 'root');
  if (settingsData.schemaVersion !== 1) {
    addError('settings.json', 'schemaVersion', 'schemaVersion must equal 1.');
  }
  for (const field of [
    'siteTitle',
    'siteTagline',
    'siteSubtitle',
    'metaDescription',
    'pointsUnitLabel',
    'staticModeNotice',
    'footerText',
  ]) {
    if (!isNonEmptyString(settingsData[field])) {
      addError('settings.json', field, `"${field}" must be a non-empty string.`);
    }
  }
  checkUrlOrRoute('settings.json', 'contactUrl', settingsData.contactUrl, false);
  if (Array.isArray(settingsData.socialLinks)) {
    (settingsData.socialLinks as Array<Record<string, unknown>>).forEach((link, idx) => {
      if (!isNonEmptyString(link?.label)) {
        addError('settings.json', `socialLinks[${idx}].label`, 'label is required.');
      }
      checkUrlOrRoute('settings.json', `socialLinks[${idx}].url`, link?.url, false);
    });
  }
}

const errors = issues.filter((i) => i.severity === 'error');
const warnings = issues.filter((i) => i.severity === 'warning');

const summary = {
  ok: errors.length === 0,
  counts: {
    rewards: rewardIds.size,
    tasks: taskIds.size,
    funSurveys: surveyCount,
    offers: offerIds.size,
    events: eventIds.size,
    errors: errors.length,
    warnings: warnings.length,
  },
  issues,
};

if (jsonOutput) {
  console.log(JSON.stringify(summary, null, 2));
} else {
  console.log(
    `Lootlane content validation: ${summary.ok ? 'PASSED' : 'FAILED'} ` +
      `(${rewardIds.size} rewards, ${taskIds.size} tasks [${surveyCount} fun surveys], ${offerIds.size} offers, ${eventIds.size} events)`,
  );
  for (const issue of issues) {
    console.log(`[${issue.severity.toUpperCase()}] ${issue.file} (${issue.location}): ${issue.message}`);
  }
}

if (!summary.ok) {
  process.exit(1);
}
