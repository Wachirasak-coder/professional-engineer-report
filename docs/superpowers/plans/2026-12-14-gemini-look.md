# Gemini Look Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle วิศวกรพร้อม to look like Gemini on the web (light mode only) without changing what any form, save, delete or Word export does.

**Architecture:** One-off recolour of the existing CSS files (teal → Gemini blue, teal-grey text → Gemini neutrals), plus a new `src/gemini.css` loaded last that holds the Gemini tokens and shapes (pill buttons, 24px cards, filled inputs, sidebar rail, greeting, login). JSX changes only in the shell (sidebar, topbar), the overview page and the login page. Home-card progress lives in a pure module `src/home.ts` with unit tests.

**Tech Stack:** React 19, Vite 7, TypeScript, lucide-react; vitest (dev only) for `home.ts`.

**Spec:** `docs/superpowers/specs/2026-12-14-gemini-look-design.md`

## Global Constraints
- Light mode only; no dark-mode styles.
- Colours: surface #ffffff; sidebar/input fill #f0f4f9; text #1f1f1f; secondary text #444746; outline #c4c7c5; primary #0b57d0 (white text); nav hover #e9eef6; nav active bg #d3e3fd text #041e49; greeting gradient #4285f4 → #9b72cb → #d96570; error #b3261e; success #146c2e; meta theme-color #ffffff.
- Font: Noto Sans Thai 400/500/600 from Google Fonts for all UI text (replaces Sarabun and access.css Arial); Latin font placed first only if freely licensed for web.
- Buttons pill-shaped, min height 40px; cards radius 24px; inputs filled #f0f4f9, no border, radius 16px, focus border #0b57d0.
- Sidebar 280px open, 72px collapsed; collapsed state in localStorage key `per:sidebar-collapsed`; mobile breakpoint 860px uses the existing drawer.
- Word export (`exportWord`, TH Sarabun New), Supabase calls, PRIVACY_TEXT wording: unchanged.
- No new runtime dependency.

## Review Focus
- Level selector (ระดับที่ต้องการยื่น) lives on the overview page today; the new home must keep it, or nobody can change level. → Task 3 keeps it under the greeting.
- ภาคีวิศวกรพิเศษ (no statement): home must not show a statement card. → `homeCards` test for that level.
- User with no Google display name: greeting falls back to "สวัสดี". → `greetingName` test.
- Collapsed rail on a narrow laptop (861–1100px) must not hide the conflict banner or modal buttons. → manual screenshot check in Task 5.
- Long Thai labels in the collapsed rail: labels hidden, `title` tooltip present. → manual check in Task 5.

---

### Task 1: Gemini colours, font and shapes across existing pages

**Files:**
- Modify: `src/style.css`, `src/access.css`, `src/outstanding.css`, `src/guided-report.css`, `src/history.css` (recolour only)
- Create: `src/gemini.css`
- Modify: `src/main.tsx` (import `./gemini.css` after the others), `src/App.tsx` (import order only if needed), `index.html` (Noto Sans Thai link, theme-color #ffffff)

- [ ] Step 1: Run a throwaway recolour script (not committed) over the five CSS files: teal-hued colours (hue 150–200°, saturation > 15%) → blue family at hue 217° keeping lightness; low-saturation teal-greys → neutral greys keeping lightness, darkest text → #1f1f1f; warm/red/Google-logo colours untouched.
- [ ] Step 2: Write `src/gemini.css` with `:root` tokens from Global Constraints and overrides for `button.primary`, `.secondary`, `.danger`, `.panel`, `.summary-card`, `.work-card`, `.review-item`, `input,textarea,select`, `.topbar`, `.sidebar`, `.nav-item`.
- [ ] Step 3: `npm run build` → exits 0.
- [ ] Step 4: Commit "Recolour to Gemini palette and Noto Sans Thai".

### Task 2: Home-card model

**Files:**
- Create: `src/home.ts`, `src/home.test.ts`
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`)

**Interfaces — Produces:**
- `type HomeCard = { page: 'profile'|'works'|'outstanding'|'statement'|'export'; label: string; value: string; done: boolean }`
- `homeCards(s: { profileDone: boolean; validWorks: number; outstandingComplete: number; statementRequired: boolean; statementDone: boolean; ready: boolean }): HomeCard[]`
- `nextCardPage(cards: HomeCard[]): HomeCard['page']` — first card with `done=false`, else `'export'`
- `greetingName(displayName: string | null | undefined): string` — first word, `''` when empty

- [ ] Step 1: Tests: labels ประวัติ/บัญชีผลงาน/รายงานผลงานดีเด่น/คำแถลงความสามารถ/ส่งออก; values "ครบแล้ว"/"ยังไม่ครบ", "6/10", "1/2", "พร้อมส่งออก"/"ยังไม่พร้อม"; statementRequired=false → no statement card; works done only when ≥10; nextCardPage picks first unfinished; greetingName("Wachirasak Lee")==="Wachirasak", greetingName(null)==="".
- [ ] Step 2: `npm test` fails (module missing). Step 3: implement. Step 4: `npm test` passes. Step 5: commit.

### Task 3: Shell — collapsible sidebar, topbar, Gemini home

**Files:** Modify `src/App.tsx`, `src/gemini.css`

**Consumes:** Task 2 functions; `outstandingComplete` = count of `report.outstandingReports` with `completedSections(item)===12` (max 2).

- [ ] Step 1: `collapsed` state initialised from localStorage `per:sidebar-collapsed` ('1'), saved on change; `.app-shell.collapsed` class. Sidebar top: hamburger button (desktop toggles collapsed, mobile toggles menuOpen) + "วิศวกรพร้อม"; nav items keep icon, label, count, `title={label}`; remove `.help-card` and `.sidebar-foot`.
- [ ] Step 2: Topbar: no border; mobile hamburger kept; account button shows avatar circle only (logout on click, title "ออกจากระบบ").
- [ ] Step 3: Overview replaced by: `.greeting` h1 "สวัสดี {name}" (gradient text) / "สวัสดี"; p "วันนี้จะทำส่วนไหนต่อ"; `.home-cards` buttons from `homeCards`, card for `nextCardPage` gets `.next`; thin progress bar with `{progress}%`; level select kept below.
- [ ] Step 4: `npm run build` passes; commit.

### Task 4: Gemini login page

**Files:** Modify `src/App.tsx` (login branch), `src/access.css`/`src/gemini.css`

- [ ] Step 1: Centred column: kicker, gradient h1 (same text), sub-paragraph, one pill Google button, small note, 6 small rounded cards in a grid (same titles/text), privacy note last with PRIVACY_TEXT unchanged; error line kept.
- [ ] Step 2: Status pages (access-card) use new tokens.
- [ ] Step 3: build passes; commit.

### Task 5: Visual check and preview

- [ ] Step 1: Run dev server (demo mode) and capture screenshots at 1366×800 and 390×844: home, sidebar collapsed, profile, works + modal, outstanding, statement, export; login via a dev env with dummy Supabase URL.
- [ ] Step 2: Fix issues found; build + test pass.
- [ ] Step 3: Push branch `gemini-look`; read the preview alias from the Vercel deployment.
