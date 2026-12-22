# Lootlane File-Based Architecture Transition

Lootlane is moving from a database-driven web app with online admin/auth infrastructure to a lightweight, static, file-based React website. All public rewards, tasks (including the 10 playable fun surveys), offers, events, homepage configuration, and site settings will live in structured JSON files with local image assets, paired with validation schemas, a CLI validator, and a clear specification for the future offline Windows **Lootlane Studio** editor.

## User Review & Critical Decisions

> [!IMPORTANT]
> The confirmed choices below permanently replace the previous Supabase/PostgreSQL, Firebase Authentication, and online Admin CMS architecture. No database, cloud administration panel, user accounts, or trusted point balances will remain in this static release.

- **Confirmed Decision — Clean Backend & Auth Removal**: All server-side database code, Express API routes, Supabase storage helpers, Firebase authentication, account dashboard/claims views, and the online Admin CMS will be removed completely so the project builds as a fast, static frontend.
- **Confirmed Decision — Reward & Non-Survey Task Actions**: Clicking a reward's action button or starting a non-survey task opens a verified external link (when configured) or displays a clean preview/details modal explaining eligibility, instructions, and that live claiming requires a future secure backend.
- **Confirmed Decision — Playable Fun Surveys in Tasks JSON**: All 10 existing interactive gaming surveys (questions, option reactions, and gamer verdicts) will move directly into the structured tasks JSON file and remain fully playable in the browser with no persistent or server-verified LP balance.
- **Confirmed Decision — Lootlane Studio Readiness**: This repository will ship formal JSON Schemas for every content file, a local validation CLI checking JSON structure and referenced image assets, and a comprehensive specification document describing how the separate offline Windows Lootlane Studio app will read, validate, preview, save, and publish this directory.

> [!NOTE]
> One lightweight UI detail will default cleanly: top-level navigation will streamline to **Home**, **Tasks**, and **Rewards** (plus an optional **Events** anchor/filter on Home/Tasks) and remove Sign In, Notifications, My Dashboard, My Claims, and Admin Panel controls so there are zero dead affordances.

## 1. Overview & Core Concept

- **What It Does**: A fast, visually rich public catalog showcasing digital rewards, partner tasks, 10 interactive browser-playable gaming surveys, promotional offers, and seasonal events—all dynamically rendered from six structured JSON files and organized local asset folders.
- **Target Audience / Persona**:
  - *Visitors & Gamers*: Browsing available rewards, exploring tasks/offers, and playing short interactive gaming surveys with instant witty reactions and gamer verdicts.
  - *Website Owner (Lootlane Studio User)*: Managing every listing, image, featured pick, and homepage section locally on Windows without touching source code or needing an internet connection.
- **Key Value**: Zero hosting database cost, zero cloud CMS complexity, predictable Git-friendly content files, safe static publishing with no exposed secrets or reward codes, and a rock-solid contract for the upcoming Windows desktop editor.

## 2. User Experience & Visual Design

- **Key User Flows**:
  - *Homepage Exploration*: Visitors arrive at a structured homepage whose enabled sections render in the exact order defined in the homepage JSON file (Hero Banner, Announcement Banner, Featured Rewards, Available Tasks, Special Offers, Trending Rewards, Seasonal Events, and How Lootlane Works).
  - *Reward Browsing & Detail Modal*: Visitors search and filter published rewards by category or availability. Clicking any reward opens a clean detail modal showing artwork, LP value, eligibility, region notes, distribution instructions, terms, and either an external partner link (validated safe URL) or a clear preview-only notice explaining that live redemption isn't active in the static edition.
  - *Task Browsing & Interactive Surveys*: Visitors filter tasks by category (including a dedicated **Fun Surveys** filter). Non-survey tasks open a detail/action modal with requirements, sponsor info, and an external campaign link or preview notice. Fun surveys launch the interactive step-by-step quiz modal with progress bar, instant reaction line per pick, Back/Next navigation, gamer verdict card, picks recap, Replay button, and a transparent note that results are for fun and LP balances aren't tracked in the static preview.
  - *Global Search & Filtering*: Typing in the top search bar filters rewards, tasks, offers, and events in real time without network latency.
  - *Publishing Workflow (Owner)*: Owner edits content and images via Lootlane Studio (or JSON editor) → runs local validation to catch schema errors and missing image paths → previews the site locally → builds the static production bundle → deploys to any static host (such as Cloudflare Pages, Netlify, Vercel, or GitHub Pages).
- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Refined dark gaming showcase keeping Lootlane's signature obsidian, charcoal, burgundy, and selective liquid-glass surface language.
  - *Color Palette & Mood*: Dominant neutral dark obsidian canvas (`--bg-obsidian`, `#141214`) and charcoal structural surfaces (`--bg-surface`, `#1D191B`) paired with restrained deep burgundy accents (`--bg-deep-burgundy`, `#49232B`, `--accent-muted-red`, `#98434B`), warm rose-ivory highlights (`--accent-warm`, `#D69A85`), crisp ivory text (`--text-ivory`, `#E9E0DC`), and soft muted metadata (`--text-muted`, `#A99E9E`). Primary action budget stays focused on active navigation and key CTAs.
  - *Typography & Hierarchy*: Keeps the existing paired `Space Grotesk` display face for headlines, `Inter` for body prose, and `JetBrains Mono` with tabular numerals for LP values, times, and stock counts. Headlines use balanced wrapping to avoid trailing orphan words.
  - *Component Styling & Layout*: Full-width desktop layout (1440px baseline) with a slim navigation shell (clean single-line links, zero sign-in/notification clutter), consistent aspect-ratio artwork cards with measured dark contrast scrims, unboxed inline metadata separated by subtle dots instead of pill badge clusters, and single-level card elevation separated by whitespace and hairline borders. All interactive filter bars remain clean segmented buttons.
- **Interactive Feedback & Motion**: Smooth settling hover lifts (`≤ 200ms`, compositor-only transforms), instant search/filter updates, crisp modal transitions, accessible focus rings, `prefers-reduced-motion` support, and graceful styled fallback artwork containers if any image file is missing or fails to load.

## 3. Key Product Decisions & Trade-Offs

- **Decision 1 — Pure Static File-Based Architecture**
  - *Chosen Approach*: Bundle the six structured JSON files directly into the Vite React build alongside local image folders, removing Express, PostgreSQL, Supabase, Firebase, and all backend routes.
  - *Why*: Eliminates runtime dependencies, database credentials, cold starts, and server failures; lets Lootlane Studio edit the exact source-of-truth files offline.
  - *Alternatives Considered*: Keeping an optional Express API or local SQLite file was passed over because it complicates offline desktop editing and static hosting without providing secure multi-user accounts.
- **Decision 2 — Predefined Section Configuration (Not a Freeform Builder)**
  - *Chosen Approach*: Restrict the homepage JSON file to the eight known section types, supporting enable/disable toggles, display ordering, copy fields, CTA links, image paths, and curated ID selections for rewards, tasks, offers, and events.
  - *Why*: Guarantees design consistency, responsiveness, and layout integrity while still letting the owner update everything that changes day to day.
  - *Alternatives Considered*: Arbitrary layout blocks or HTML/CSS editing inside JSON were rejected to prevent broken pages and XSS risk.
- **Decision 3 — Strict Static-Site Security & Honesty Boundaries**
  - *Chosen Approach*: Exclude user registration, points wallets, claim codes, redemption ledgers, admin login, and private credentials completely. Display a subtle, honest notice where claims or balances would normally appear, and validate external URLs strictly (allowing only `https://`, `http://`, or safe internal routes).
  - *Why*: Never misleads visitors or leaks sensitive secrets/keys in publicly downloadable static bundles.
- **Decision 4 — Co-Locating Fun Survey Logic in Tasks JSON**
  - *Chosen Approach*: Store the 10 fun surveys' questions, reactions, vibes, and verdicts directly inside the tasks JSON file rather than in hardcoded TypeScript arrays.
  - *Why*: Enables Lootlane Studio to inspect, add, edit, disable, or reorder fun surveys alongside regular tasks without recompiling code changes by hand.
- **Decision 5 — Build-Time & CLI Validation Gate**
  - *Chosen Approach*: Provide JSON Schemas plus a standalone Node/TypeScript CLI validator script that checks schema validity, duplicate IDs, dangling featured/associated references, missing local image files, unsafe URLs, and forbidden secret-like keys before building or deploying.
  - *Why*: Prevents broken production builds and missing images whether the owner edits via Lootlane Studio or directly in a text editor.

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```text
┌────────────────────────────────────────────────────────────────────┐
│                OFFLINE WINDOWS AUTHORING (SEPARATE)                │
│  Lootlane Studio (Desktop App)                                     │
│    • Edits structured JSON files directly on disk                  │
│    • Copies & optimizes images into organized asset directories    │
│    • Runs local validation CLI & preview before static build       │
└───────────────────────────────┬────────────────────────────────────┘
                                │ writes & validates
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│              LOCAL CONTENT & ASSET SOURCE OF TRUTH                 │
│  • 6 Structured JSON Files (rewards, tasks, offers,                │
│    homepage, events, settings)                                     │
│  • Companion JSON Schemas (contract for Studio & CI)               │
│  • Organized Local Asset Folders (rewards, tasks, offers,          │
│    events, homepage)                                               │
└───────────────────────────────┬────────────────────────────────────┘
                                │ validated by CLI & bundled by Vite
                                ▼
┌────────────────────────────────────────────────────────────────────┐
│                   PUBLIC STATIC REACT WEBSITE                      │
│  Content Loader & Typed Selectors                                  │
│    • Normalizes published records, resolves local asset paths      │
│    • Validates safe internal/external action URLs                  │
│                                                                    │
│  Navigation Shell (Home · Tasks · Rewards + Search)                │
│    ├── Home View ──────► Renders enabled homepage sections in      │
│    │                     exact JSON order + Quick Survey Strip     │
│    ├── Tasks View ─────► Category & Fun Survey filters, task cards │
│    └── Rewards View ───► Category filters, reward cards, strip     │
│                                                                    │
│  Interactive Modals (Zero Backend / Zero Fake Persistence)         │
│    ├── Detail / Action Modal (rewards, non-survey tasks, offers)   │
│    └── Fun Survey Modal (step-by-step quiz, reactions, verdict)    │
└────────────────────────────────────────────────────────────────────┘
```

### Data Model & Content Files

Each file is strictly typed, validated against its matching JSON Schema, contains zero private secrets or claim codes, and uses string slug IDs (stable across edits in Lootlane Studio):

- **Rewards (`content/rewards.json`)**: Reward ID, title, description, category, LP cost, optional display stock status/count label, local image path, publisher note, eligibility, region eligibility, expiry label, distribution instructions, terms summary, optional external destination URL and CTA label, featured flag, published/draft status, and sort order.
- **Tasks (`content/tasks.json`)**: Task ID, task kind (`standard` or `survey`), title, description, category, LP display value, estimated minutes, difficulty/frequency labels, requirements, sponsor label, local image path, eligibility/region/age labels, expiry label, optional external campaign URL and CTA label, published/draft status, sort order, and—for `survey` tasks—structured `survey` data (short tag, badge label, questions with witty option reactions and vibe weights, and 4 gamer verdicts).
- **Offers (`content/offers.json`)**: Offer ID, title, description, local banner image path, safe destination URL/route, CTA label, optional associated reward ID and event ID, start/end dates, featured flag, visibility, and published/draft status.
- **Events (`content/events.json`)**: Event ID, title, season label, description, sponsor name, local image path, highlight label, start/end dates and labels, badge title, featured flag, optional external URL, and published/draft status.
- **Homepage (`content/homepage.json`)**: Schema version plus ordered array of predefined sections (`hero_banner`, `announcement_banner`, `featured_rewards`, `available_tasks`, `special_offers`, `trending_rewards`, `seasonal_events`, `how_lootlane_works`). Each entry specifies unique key, type, enabled flag, title, description, primary/secondary button labels and safe links, optional local image path, optional kicker text, and curated `selectedIds` referencing items in the other JSON files.
- **Settings (`content/settings.json`)**: Site title, tagline, subtitle, SEO meta description, footer notice/disclaimer explaining the static preview edition, optional external support/contact URL, social links, and static-edition LP label (`LP`).

### Interactive Component & State Mapping

- **Navigation & Search State**: Client-side section routing (`home`, `tasks`, `rewards`) synced with URL hash or clean view state so section links work cleanly on any static host, paired with a global search string shared across views.
- **Homepage Section Renderer**: Reads only enabled sections sorted by their order, filters out draft/inactive referenced items, falls back gracefully to featured/latest published items when `selectedIds` is empty, and hides empty collection sections gracefully.
- **Reward & Offer Action Handler**: Checks whether an item provides a safe external URL (`https://` or `http://`) or an internal route (`rewards`, `tasks`, `events`, `home`). Internal routes navigate immediately; external URLs display clearly inside the detail modal with an explicit external link; items without a URL show a preview-only notice explaining that live claiming requires a future backend.
- **Fun Survey Modal Handler**: Manages current question index, selected options, instant reaction display, computed gamer verdict, replay reset, and close behavior entirely in memory. Displays a clear note at the end that the survey is interactive/playable in preview mode with no saved account balance.
- **Asset Resolution & Safety**: Organizes images cleanly into dedicated local subdirectories for rewards, tasks, offers, events, and homepage banners, served directly as static public files so Vite copies them cleanly into the production bundle without broken paths or unbundled imports. Every `<img>` keeps `referrerPolicy="no-referrer"`, descriptive `alt` text, and a styled fallback container.

### Validation, Cleanup & Publishing Workflow

- **Validation CLI & Pre-Build Gate**: A dedicated Node/TypeScript validator command checks:
  1. Valid JSON syntax and conformance against each file's JSON Schema.
  2. Unique IDs within every content file.
  3. Referential integrity (featured/selected IDs in homepage sections and optional offer links point to existing records).
  4. Image integrity (every referenced local image path exists on disk, uses allowed web extensions, and has no path traversal or fragile external image hosts).
  5. URL safety (blocks `javascript:`, `data:`, and malformed URLs).
  6. Secret/code guard (warns/fails on suspicious field names or patterns like API keys, tokens, passwords, or private claim codes inside public JSON).
- **Publishing Pipeline**:
  1. `validate` content & images locally (also runnable directly by Lootlane Studio).
  2. Local preview server for visual verification before deployment.
  3. Production static build producing a self-contained static output folder with copied assets.
  4. Deploy output folder to any static host (Netlify, Cloudflare Pages, Vercel, or GitHub Pages).
- **Clean Removal & Dependency Hygiene**: Removes Express server entry point, database/ORM files, migration/backup scripts, Firebase auth client & admin code, Supabase storage code, online Admin CMS components, account-only views (`Dashboard`, `Claims`, `AuthModal`), and obsolete database/backend dependencies from the project manifest, while replacing the outdated migration doc with a concise **Lootlane Studio Integration Specification & Publishing Guide**.
