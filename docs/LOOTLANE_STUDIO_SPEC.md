# Lootlane Studio — Desktop Integration Specification

**Lootlane Studio** is the planned separate offline Windows application that lets the site owner manage Lootlane's published website content without editing source code, running a cloud CMS, or needing an internet connection for ordinary editing.

## 1. Project Folder Contract

Lootlane Studio opens the root of this repository directly. It reads and writes only the following directories:

- `content/` — Six structured JSON files (source of truth for the website)
  - `content/rewards.json`
  - `content/tasks.json`
  - `content/offers.json`
  - `content/events.json`
  - `content/homepage.json`
  - `content/settings.json`
- `public/assets/` — Organized local web image assets
  - `public/assets/homepage/`
  - `public/assets/rewards/`
  - `public/assets/tasks/`
  - `public/assets/offers/`
  - `public/assets/events/`
- `schemas/` — Formal Draft 2020-12 JSON Schemas used for editor forms and validation
- `scripts/validate-content.ts` — Local validation CLI invoked before preview/build/publish

Lootlane Studio must **not** modify React components, Tailwind styling, or layout code under `src/`.

## 2. Core Editor Capabilities

1. **Rewards Manager (`content/rewards.json`) — Free Claims & Points Rewards**
   - Supports two distinct editable reward types controlled by `accessType`:
     - **`free` (Free Claims — No Survey Required)**: Must have `pointsCost: 0`. Displayed in the **Free Claims** sidebar tab and the `free_claims` homepage section.
     - **`points` (Points Rewards — Unlock with LP)**: Must have `pointsCost >= 1` (recommended 500–850 LP so 1–2 in-depth surveys reach each target). Displayed in the **Points Rewards** sidebar tab and the `points_rewards` homepage section.
   - Add, edit, duplicate, archive, and delete listings in both tabs independently.
   - Manage `title`, `description`, `category`, `pointsCost`, `stockLabel`, `stockCount`, `publisherNote`, `eligibility`, `regionEligibility`, `expiresLabel`, `distributionInstructions`, `termsSummary`, `externalUrl`, `ctaLabel`, `featured`, `status` (`draft | published | archived`), and `sortOrder`.
   - Assign or replace local images saved under `public/assets/rewards/`.
   - **Claim Credentials**: Each reward has an optional `credentials` array of `{ accountName, accountPassword }` pairs. Add as many pairs as needed in Lootlane Studio, and the website claim window reveals and copies every pair after the visitor claims. These values are stored in public JSON, so do not put API keys or private admin secrets in them.

2. **Tasks & Fun Surveys Manager (`content/tasks.json`)**
   - Manage both `standard` tasks and interactive `survey` tasks.
   - For `survey` tasks, edit `survey.shortTag`, `survey.badgeLabel`, questions (prompts, option labels, instant reaction lines, and `vibe`: `chaos | chill | tryhard | goblin`), and the 4 gamer verdicts.
   - Assign or replace local images saved under `public/assets/tasks/`.

3. **Offers Manager (`content/offers.json`)**
   - Create and manage promotional banners, CTA labels, safe destination routes (`home`, `tasks`, `rewards`, or `https://` links), visibility flags, start/end ISO timestamps, and optional links to existing reward/event IDs.
   - Assign or replace local banners saved under `public/assets/offers/`.

4. **Events Manager (`content/events.json`)**
   - Create and manage seasonal event cards, sponsor labels, date labels, badges, featured flags, and optional external links.
   - Assign or replace local banners saved under `public/assets/events/`.

5. **Homepage Section Configurator (`content/homepage.json`)**
   - Enable or disable predefined sections.
   - Reorder sections cleanly (`sortOrder`).
   - Edit section titles, descriptions, kicker text, button labels, safe button links, and optional banner images (`public/assets/homepage/`).
   - Pick curated `selectedIds` for:
     - `hero_banner` (rewards IDs)
     - `free_claims` (rewards IDs with `accessType: "free"`)
     - `points_rewards` (rewards IDs with `accessType: "points"`)
     - `featured_rewards` & `trending_rewards` (rewards IDs)
     - `available_tasks` (survey IDs from `tasks.json`)
     - `special_offers` (offers IDs)
     - `seasonal_events` (events IDs)
   - Supported internal links: `home`, `tasks`, `free-claims`, `rewards`.
   - Only the 10 predefined `sectionType` values are permitted:
     `hero_banner`, `announcement_banner`, `free_claims`, `points_rewards`, `featured_rewards`, `available_tasks`, `special_offers`, `trending_rewards`, `seasonal_events`, `how_lootlane_works`.

6. **Settings Editor (`content/settings.json`)**
   - Edit site title, tagline, subtitle, SEO meta description, points unit label (`LP`), static mode notice, footer disclaimer, optional `https://` contact URL, and social links.

## 3. Image Import Rules

When the owner uploads or replaces an image in Lootlane Studio:
1. Validate format (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`, or `.svg`).
2. Copy (and optionally resize/compress) into the matching folder under `public/assets/<category>/`.
3. Use lowercase kebab-case filenames without spaces (for example, `winter-key-drop.webp`).
4. Write the root-relative path into JSON (for example, `/assets/rewards/winter-key-drop.webp`).
5. Never store external image URLs (`http://`/`https://`) or Windows absolute paths (`C:\...`) in JSON.

## 4. Safety & Atomic Write Rules

- Generate unique lowercase kebab-case `id` values (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
- Never write API keys, tokens, or admin passwords into any file inside `content/` or `public/`. The `accountName` and `accountPassword` keys inside reward `credentials` pairs are the only allowed credential keys, and only inside `content/rewards.json`.
- Save JSON files atomically (write to temp file, verify valid JSON, rename into place) and format with 2-space indentation plus trailing newline for clean Git diffs.
- Before deleting an item, warn if its `id` is referenced in `homepage.json` (`selectedIds`) or `offers.json` (`associatedRewardId` / `associatedEventId`).

## 5. Validation & Publishing Workflow

Lootlane Studio should execute this exact 5-step workflow:

1. **Validate JSON & Images**: Run `npm run validate:json` and parse stdout JSON (`{ ok, counts, issues }`). Block publishing if `ok` is `false`.
2. **Preview Locally**: Run `npm run dev` (or serve `dist/` after building) and open `http://localhost:3000` in the preview window.
3. **Build Production Bundle**: Run `npm run build` (which automatically re-runs `validate` before calling `vite build`). Output is written to `dist/`.
4. **Inspect Output**: Confirm `dist/index.html` and `dist/assets/` contain the updated images and content.
5. **Deploy**: Push the updated repository to Git (for automatic deploys on Cloudflare Pages, Netlify, or Vercel) or upload the `dist/` directory directly to the chosen static hosting provider.

## 6. Explicit Static-Edition Boundaries

The file-based edition intentionally does **not** include:
- User accounts, login, or sessions
- Persistent or server-verified LP balances
- Real reward claim code storage or redemption tracking
- Trusted server-side task verification
- Online admin editing

When those features are needed later, add a separate authenticated backend service rather than placing secrets or user state inside static JSON files.
