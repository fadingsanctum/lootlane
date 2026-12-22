# LOOTLANE — Gaming Discovery, Quests & Rewards Platform

**Tagline**: *Your Next Game Starts Here.*  
Lootlane is a full-stack gaming discovery and rewards ecosystem combining curated game recommendations, verified deals, sponsored playtest quests, an authorized digital rewards marketplace, a dedicated administrative console, and a transactional PostgreSQL points ledger—styled with deep burgundy dashboard architecture, selective liquid-glass controls, and an interactive 3D statistics orb.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Confirmed selections from our planning interview guide the entire build below. Click **Proceed** to begin Cloud SQL & Firebase Auth setup followed by full-stack implementation, or reply with any adjustments before we start.

- **Backend & Persistence**: **Cloud SQL PostgreSQL with Express (`server.ts`) and Drizzle ORM**, paired with **Firebase Authentication** (`Google Sign-In`) for verified identity and role-based admin authorization.
- **Visitor Entry & Auth Flow**: **Guest discovery first**—visitors can explore all games, deals, quests, rewards, and membership details immediately; clicking a stateful action (`Claim Quest`, `Redeem Reward`, `Save to Library`, or `Sign In`) opens a liquid-glass Sign-In modal.
- **Visual & Motion Balance**: **Burgundy gaming dashboard + selective liquid-glass controls + interactive Three.js 3D stats orb**, uniting the three reference visuals without sacrificing text legibility or rendering performance.
- **Demonstration Data Labeling**: Because live publisher affiliate feeds and billing gateways are not connected in this preview, catalog prices, seasonal campaigns, and membership billing previews will be clearly labeled as **Demo Mode** and architected behind replaceable data adapters.

---

## 1. Overview & Core Concept

- **What It Does**: Delivers a unified seven-section gaming platform—**Discover**, **Rewards**, **Quests**, **Game Deals**, **Premium**, **Profile**, and **Admin**—backed by an atomic PostgreSQL points ledger, idempotent quest verification, server-validated reward redemptions, live search/filtering, notifications, and configurable revenue/commission analytics.
- **Target Audience**: PC and console players discovering new titles, comparing verified store offers, and earning legitimate digital rewards through playtests and feedback—alongside platform operators managing inventory, campaigns, and revenue streams.
- **Key Value**: Bridges the tactile warmth of a desktop game launcher with real, server-enforced financial and inventory integrity (preventing double-claims, negative balances, or client-side reward tampering).

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Guest Discovery & Live Search**: Visitors land on the **Discover** dashboard featuring a vertical burgundy navigation rail, a liquid-glass search bar, a full-bleed rotating **Featured Game Hero** banner, an **In Library / Active Queue** side panel, horizontal **Trending & Recommended** game cards with subtle angled hover lift, **Latest Deals**, **Active Seasonal Campaigns**, and the **3D Statistics Orb** widget.
2. **Sign-In Modal for Claims & Profile**: Clicking **Sign In** or attempting to claim a quest, redeem a reward, or bookmark a game opens a focused liquid-glass modal using Firebase Authentication. Upon sign-in, the user's PostgreSQL profile, points balance, notifications, and history hydrate automatically, and the workspace owner's email is bootstrapped with Admin privileges.
3. **Quest Completion & Verification**: In **Quests**, users filter by category (*Sponsored Campaigns*, *Game Feedback*, *Developer Playtests*, *Community*, *Platform Challenges*), inspect requirements and estimated completion time, and submit verification notes or playtest feedback. The server enforces one-time completion per user/task and writes an immutable entry to the points ledger.
4. **Reward Redemption**: In **Rewards**, users browse authorized digital keys and publisher perks, filter by category, check stock availability, and redeem using earned points. The server validates stock and balance inside a database transaction, deducts points atomically, generates an audit record, and updates redemption history immediately.
5. **Deals, Premium & Profile**: **Game Deals** provides store/discount filtering with transparent outbound affiliate links; **Premium** compares configurable membership tiers and prototype billing status; **Profile** surfaces the interactive 3D points/activity orb, completed quests, ledger audit trail, redemption codes, notifications, and account preferences.
6. **Role-Gated Admin Console**: Authorized admins access user role/balance management, reward inventory CRUD, quest/campaign publishing, redemption auditing, configurable commission/multiplier settings, and a **Revenue & Placement Analytics** view kept strictly separate from user reward balances.

### Visual Identity & Theme

- **Aesthetic Direction**: Premium burgundy gaming launcher meets selective liquid-glass craft (synthesizing Reference 1's layout hierarchy, Reference 2's warm burgundy density and statistics centerpiece, and Reference 3's specular translucent controls).
- **Color Palette & Tokens**:
  - `--bg-canvas`: `#171719` (primary obsidian charcoal backdrop)
  - `--bg-surface`: `#211C20` (warm deep plum-charcoal dashboard shell)
  - `--bg-burgundy`: `#542832` & `--bg-deep-red`: `#713640` (structural panels, sidebar active states, featured containers)
  - `--accent-crimson`: `#B94C57` (primary action highlight, active focus, progress rings)
  - `--text-ivory`: `#E8DFDB` & `--text-muted`: `#A9A0A0` (high-contrast legible copy)
  - `--glass-surface`: translucent charcoal and burgundy layers (`rgba(33, 28, 32, 0.72)` / `rgba(84, 40, 50, 0.45)`) with crisp top-left specular hairline borders reserved selectively for primary buttons, search fields, active nav controls, and modal overlays.
- **Typography & Hierarchy**:
  - *Headings*: `Space Grotesk` (bold geometric presence, balanced line lengths).
  - *Body*: `Inter` (clean dashboard scannability).
  - *Metrics & Codes*: `JetBrains Mono` with `tabular-nums` for points balances, prices, discounts, timestamps, and redemption keys.
- **Interactive Motion & 3D Centerpiece**:
  - **Interactive 3D Stats Orb (Three.js)**: Embedded inside the "Your Statistic" card, rendering multi-layered iridescent burgundy/crimson/amber sculpted wave rings around a central tabular readout, responding smoothly to pointer parallax with `RoomEnvironment` reflections, software-WebGL safeguards, and `prefers-reduced-motion` support.
  - **Micro-Interactions**: Smooth angled hover lift on featured recommendation cards, glossy liquid-glass specular sheen sweeps on primary CTAs, staggered card reveals, and responsive mobile drawer navigation.

---

## 3. Key Product Decisions & Trade-Offs

- **Decision 1: Cloud SQL PostgreSQL + Drizzle ORM + Firebase Auth**
  - *Chosen Approach*: Express (`server.ts`) connecting lazily to Cloud SQL PostgreSQL via `pg.Pool` (`SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`) and Drizzle ORM, authenticating every protected mutation with Firebase ID tokens verified server-side via `firebase-admin`.
  - *Why*: Relational transactions (`db.transaction`) with database-level unique constraints and `CHECK` invariants guarantee that double-claims and negative point balances are impossible, even under concurrent requests.
  - *Alternatives Considered*: Browser-local storage or document-only stores (insufficient for strict relational ledger auditing and role-enforced server validation).

- **Decision 2: Strict Separation of User Points Ledger vs. Platform Revenue Ledger**
  - *Chosen Approach*: Maintain `points_ledger` for player reward balances and a separate `revenue_events` + `platform_config` schema for affiliate commissions, sponsored campaigns, display placements, and membership configurations.
  - *Why*: Ensures player reward accounting remains auditable and isolated from commercial partner metrics and configurable commission rates.

- **Decision 3: Selective Liquid Glass & Dedicated Three.js Viewport Isolation**
  - *Chosen Approach*: Apply liquid-glass refraction styling exclusively to interactive buttons, search inputs, navigation highlights, and overlays, while mounting the Three.js 3D Stats Orb inside an isolated `useRef` container with zero `backdrop-filter` placed over the WebGL canvas itself.
  - *Why*: Achieves the glossy tactile fidelity of Reference 3 without causing compositor slowdowns or muddy contrast on dense game cards and tables.

- **Decision 4: Replaceable Demo Catalog & Visual Asset Strategy**
  - *Chosen Approach*: Seed PostgreSQL with realistic demonstration games, publisher-style deals, tasks, and authorized rewards clearly tagged as Demo Mode, paired with custom generated artwork (parallel batch up to 6 key visuals) and crisp SVG/CSS procedural cards so zero external hotlinks can break.

---

## 4. Technical Architecture & Data Strategy *(Technical Reference)*

### Architecture & Component Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        React SPA Client (Vite)                          │
│  ┌──────────────┐  ┌──────────────────────────┐  ┌───────────────────┐  │
│  │ Sidebar &    │  │ 7 Functional Views       │  │ Interactive 3D    │  │
│  │ Liquid-Glass │  │ Discover · Rewards       │  │ Stats Orb (Three) │  │
│  │ Search / Nav │  │ Quests · Deals · Premium │  │ + Motion Engine   │  │
│  └──────┬───────┘  │ Profile · Admin Console  │  └───────────────────┘  │
│         │          └────────────┬─────────────┘                         │
│         └───────────────────────┼───────────────────────────────────────┘
│                                 │ Firebase Auth ID Token (Bearer)
└─────────────────────────────────┼───────────────────────────────────────┘
                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    Express API Server (server.ts)                       │
│  ┌──────────────────────┐  ┌──────────────────────────────────────────┐ │
│  │ Auth & RBAC Guard    │  │ Transactional Domain Routes              │ │
│  │ • verifyIdToken      │  │ • /api/catalog (games, deals, campaigns) │ │
│  │ • requireAuth        │  │ • /api/quests/claim (idempotent tx)      │ │
│  │ • requireAdmin       │  │ • /api/rewards/redeem (atomic stock+pts) │ │
│  └──────────┬───────────┘  │ • /api/profile & /api/notifications      │ │
│             │              │ • /api/admin/* (CRUD, ledger, config)    │ │
│             └──────────────┴────────────────────┬─────────────────────┘ │
└─────────────────────────────────────────────────┼───────────────────────┘
                                                  ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                 Cloud SQL PostgreSQL (Drizzle ORM)                      │
│  users · games · deals · quests · quest_claims (unique user+quest)      │
│  rewards · redemptions · points_ledger · campaigns · notifications      │
│  revenue_events · platform_config                                       │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & State

- **Identity & Balances (`users`, `points_ledger`)**: Stores Firebase `uid`, email, display name, role (`player` | `admin`), membership tier, and cached `points_balance` (`>= 0`) kept strictly synchronized with immutable `points_ledger` credit/debit entries inside database transactions.
- **Discovery & Commerce (`games`, `deals`, `campaigns`, `user_library`)**: Holds catalog titles, genres, player counts, store deal pricing, outbound affiliate URLs, seasonal campaign metadata, and saved library items.
- **Quests & Rewards (`quests`, `quest_claims`, `rewards`, `redemptions`)**: Enforces `UNIQUE (user_id, quest_id)` on `quest_claims` so a verified task can never award points twice, and locks reward inventory rows during redemption to prevent overselling or negative balances.
- **Business & Governance (`revenue_events`, `platform_config`, `notifications`)**: Tracks commercial revenue streams separately from user balances, stores dynamic commission/multiplier configuration, and delivers persistent user alerts.

### Security & Integrity Safeguards

- **Server-Verified Authentication & Role Isolation**: Protected player routes verify short-lived Firebase ID tokens on the server via `firebase-admin`, while all `/api/admin/*` endpoints additionally check the caller's server-side `admin` role—ordinary users never receive administrative privileges or data.
- **Parameterized Queries & Atomic Transactions**: All database reads and writes use Drizzle ORM's parameterized query builder and PostgreSQL row-level transactions so SQL injection, double-claiming, and race-condition balance exploits are prevented.
- **Credential & Secret Hygiene**: Database credentials and environment secrets stay exclusively on the server (`process.env`), no plain-text passwords are stored, and any future external feed/API settings are documented cleanly in `.env.example`.

### Interactive Component & State Mapping

- **Sidebar & Top Liquid-Glass Bar**: Switches active view smoothly, updates live search query across Discover/Deals/Rewards, toggles notification popover (marking alerts read via API), and displays either the **Sign In** trigger (guest) or player balance & profile menu (authenticated).
- **Discover Hero & Library Panel**: Carousel controls cycle featured games; **Save to Library** / **Claim Featured Quest** trigger either instant persistence (authenticated) or the Sign-In modal (guest).
- **Quests & Rewards Workflows**: Submitting a quest opens a verification checklist modal and calls `POST /api/quests/:id/claim`, updating points balance, orb readout, and notifications; redeeming a reward calls `POST /api/rewards/:id/redeem` and reveals the generated demo voucher code in **Redemption History**.
- **Admin Console**: Tabbed management views (`Overview & Revenue`, `Rewards`, `Quests`, `Campaigns`, `Redemptions`, `Users`, `Config`) mutate PostgreSQL tables via authorized `/api/admin/*` endpoints with immediate optimistic/refetched state updates and full loading/empty/error states.
