# Lootlane

A lightweight, static, file-based React website for discovering digital rewards, partner tasks, promotional offers, seasonal events, and 10 interactive browser-playable gaming surveys.

All published content lives in structured JSON files under `content/`, with organized local images under `public/assets/`. There is no database, no cloud CMS, no online website builder, and no server backend required for ordinary publishing.

## Content Structure

- `content/rewards.json` — Reward listings
- `content/tasks.json` — Standard partner tasks and 10 playable fun surveys
- `content/offers.json` — Promotional offers
- `content/events.json` — Seasonal events and campaigns
- `content/homepage.json` — Enabled/disabled state, order, copy, and featured selections for the 8 predefined homepage sections
- `content/settings.json` — Site title, tagline, static-mode notice, footer copy, and safe links

Companion Draft 2020-12 JSON Schemas live in `schemas/`. Local images live in `public/assets/{homepage,rewards,tasks,offers,events}/`.

## Commands

```bash
# Start local development preview on http://localhost:3000
npm run dev

# Validate all JSON files, references, URLs, secret guards, and local image paths
npm run validate

# Machine-readable validation output (for Lootlane Studio)
npm run validate:json

# Validate content and generate static production bundle in dist/
npm run build

# Preview the production bundle locally on http://localhost:3000
npm run preview
```

## Publishing Workflow

1. Edit content files and images (directly or using the separate offline Windows **Lootlane Studio** app).
2. Run `npm run validate` to check JSON structure, references, URLs, secret guards, and image paths.
3. Preview locally with `npm run dev`.
4. Build the static bundle with `npm run build`.
5. Deploy the `dist/` directory to your static host (Cloudflare Pages, Netlify, Vercel, or GitHub Pages).

## Lootlane Studio Integration

See [docs/LOOTLANE_STUDIO_SPEC.md](docs/LOOTLANE_STUDIO_SPEC.md) for the exact folder contract, atomic save rules, image import rules, and JSON validation interface for the separate offline Windows desktop editor.

## Important Static-Edition Limitations

This initial static release intentionally excludes:
- Website visitor accounts and authentication
- Persistent or trusted LP balances
- Server-side task verification

Reward claim accounts can be set as a list of account name and password pairs in Lootlane Studio. They are saved in public JSON (`content/rewards.json`) under each reward's `credentials` array and revealed on the website claim window, so anyone can read them. Never store API keys or admin secrets inside `content/` or `public/`.
# lootlane
