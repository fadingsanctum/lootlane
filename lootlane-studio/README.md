# Lootlane Studio (Offline Windows Desktop App)

Standalone Electron + React + Tailwind desktop editor for managing a local **Lootlane** file-based website project—without a cloud database, online CMS, or manual source-code editing.

> **Important:** Lootlane Studio operates strictly on your local project directory and never stores passwords, shared account logins, private claim codes, or API keys in public JSON files.

## What It Includes

- **Free Claims & Points Rewards Editors** — separately manage `accessType: "free"` (`pointsCost: 0`, no survey required) and `accessType: "points"` (`pointsCost >= 1`) entries in `content/rewards.json`, including reordering, duplicating, safe delete reference checks, and local image picking.
- **Surveys Editor** — edit all interactive gaming surveys in `content/tasks.json` (metadata, LP payout, duration, difficulty, questions, options, reactions, vibe tags, and verdicts).
- **Offers, Events & Site Settings Editors** — update `content/offers.json`, `content/events.json`, and `content/settings.json`.
- **Homepage Configurator** — toggle predefined homepage sections on/off, reorder sections, edit copy/buttons/artwork, and pick curated items scoped to each section type.
- **Local Asset Management** — pick existing images or copy new local artwork directly into `public/assets/{homepage,rewards,tasks,offers,events}/`.
- **Atomic Safe Writes** — validates JSON and writes via temp file + rename so partially written files never corrupt your site content.
- **Offline Publish Workflow** — run `npm run validate:json`, build the static `dist/` bundle, launch a local `127.0.0.1` preview of `dist/`, and open the output folder ready for deployment.

## Strictly Separate from the Public Website

Lootlane Studio is **never linked inside the public Lootlane website** and exposes **no online admin endpoints**. Only the owner can edit `content/*.json` and `public/assets/*` locally on Windows using this desktop app, then deploy the updated static `dist/` folder.

## Requirements (Windows)

- **Windows 10 / 11 (x64)**
- **Node.js 20 LTS or newer** (includes `npm`)

## Quick Start (Development Mode)

Run these commands from inside the `lootlane-studio` folder:

```bash
cd lootlane-studio
npm install
npm run dev
```

When Lootlane Studio opens, it finds the parent **Lootlane** folder automatically (the directory containing `content/` and `package.json`). If it cannot find it, click **Open Lootlane Project** and select that folder.

Every save writes `content/*.json` in the website project and automatically rebuilds `dist/`. Open the **Website Preview** tab to see the website update inside Studio.

## Build a Windows `.exe` Installer & Portable App

```bash
cd lootlane-studio
npm install
npm run build:win
```

`electron-builder` outputs both:
- an **NSIS installer** (`.exe`), and
- a **portable executable** (`.exe`)

inside `lootlane-studio/release/`:
- `Lootlane-Studio-Setup-1.0.0-x64.exe` — NSIS installer
- `Lootlane-Studio-Portable-1.0.0-x64.exe` — portable standalone exe
- `win-unpacked/` — unpacked app folder with `Lootlane Studio.exe`

## Project Isolation

The root Lootlane website's `tsconfig.json` excludes `lootlane-studio/`, so building or deploying the public static website never bundles Electron or desktop editor code.
