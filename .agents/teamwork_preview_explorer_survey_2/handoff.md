# Handoff Report: Survey Phase — Test Infrastructure & Playwright/Agent Environment

## 1. Observation

### 1.1 `package.json` Dependencies & Scripts
Direct observation from `/Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/package.json` (lines 1–33):
- **Project Name & Module Type**: `"name": "nachhilfetest"`, `"type": "module"`, `"version": "0.0.0"`.
- **Existing Scripts**:
  ```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "test": "npx vitest run",
    "lint": "oxlint",
    "preview": "vite preview"
  }
  ```
- **Dependencies**:
  - `"lucide-react": "^1.28.0"`
  - `"react": "^19.2.8"`
  - `"react-dom": "^19.2.8"`
  - `"react-router-dom": "^7.18.2"`
- **DevDependencies**:
  - `"@testing-library/dom": "^10.4.1"`
  - `"@testing-library/react": "^16.3.2"`
  - `"@types/node": "^24.13.3"`
  - `"@types/react": "^19.2.17"`
  - `"@types/react-dom": "^19.2.3"`
  - `"@vitejs/plugin-react": "^6.0.4"`
  - `"happy-dom": "^20.11.2"`
  - `"oxlint": "^1.75.0"`
  - `"typescript": "~6.0.2"`
  - `"vite": "^8.2.0"`
  - `"vitest": "^4.1.10"`

### 1.2 Baseline Vitest Test Suite Execution
- **Command**: `npm run test` (executes `npx vitest run`)
- **Result**:
  ```text
  Test Files  82 passed (82)
       Tests  1013 passed (1013)
    Duration  13.67s
  ```
- **Test File Inventory**: 82 test files across `src/tests/` (74 files), `src/data/questions.test.ts` (1 file), and `src/utils/*.test.ts` (7 files).
- **Environment**: `happy-dom` configured in `vite.config.ts` (lines 8–10).

### 1.3 Baseline Linter Execution
- **Command**: `npm run lint` (executes `oxlint`)
- **Configuration**: `.oxlintrc.json` with plugins `["react", "typescript", "oxc"]`.
- **Result**: 0 errors, 15 warnings (non-fatal react-hooks / only-export-components notices).

### 1.4 Baseline Production Build Execution
- **Command**: `npm run build` (executes `vite build`)
- **Result**: 0 TypeScript or Vite compilation errors; generated `dist/index.html` (0.46 kB), `dist/assets/index-BnHUZASF.css` (4.35 kB), `dist/assets/index-BbYc4kOF.js` (992.70 kB).

### 1.5 Playwright & Browser Binaries Status
- **Playwright Packages in Local node_modules**:
  - `require.resolve('@playwright/test')` -> `Cannot find module '@playwright/test'`
  - `require.resolve('playwright')` -> `Cannot find module 'playwright'`
- **Global / npx Playwright CLI**:
  - `npx playwright --version` -> `Version 1.58.0`
- **Cached Browser Binaries**:
  - Location: `~/Library/Caches/ms-playwright`
  - Existing directories: `chromium-1208`, `chromium-1217`, `chromium-1223`, `chromium_headless_shell-1208`, `chromium_headless_shell-1217`, `chromium_headless_shell-1223`, `firefox-1509`, `firefox-1522`, `webkit-2248`, `webkit-2287`, `ffmpeg-1011`.
- **Playwright Config**: No `playwright.config.ts` currently exists in the repository.
- **E2E Scripts**: No `test:e2e`, `test:e2e:headed`, or `test:agent` scripts exist in `package.json`.

### 1.6 Dev Server Configuration
- **Vite Config (`vite.config.ts`)**:
  ```ts
  /// <reference types="vitest" />
  import { defineConfig } from 'vite'
  import react from '@vitejs/plugin-react'

  export default defineConfig({
    plugins: [react()],
    test: {
      environment: 'happy-dom',
    },
  })
  ```
- **Dev Server Port**: Default Vite port `5173` (`http://localhost:5173`).
- **Preview Port**: Default Vite preview port `4173` (`http://localhost:4173`).
- **Application Routes** (`src/App.tsx` lines 21–37):
  - `/` (Home)
  - `/warmup` (ModuleWarmup)
  - `/cognition` (ModuleCognition)
  - `/level-proposal` (LevelProposal)
  - `/math` (ModuleMath)
  - `/english` (ModuleEnglish)
  - `/dashboard` (Dashboard)
  - `/configurator` (TestConfigurator)
  - `/practice` (PracticeView)
  - `/ab-test` (AbTestPage)
  - `/lab` (ConceptLabPage)
  - `/dev` (DevWorkbench)
  - `*` -> redirects to `/`

### 1.7 CLI Execution Environment for `scripts/test-agent.ts`
- **Node & NPM Versions**: Node.js `v26.7.0`, NPM `11.19.0` (Darwin arm64).
- **TypeScript CLI Execution**: `tsx` is not yet installed in `devDependencies`.
- **Script Directory**: `scripts/` directory does not yet exist.
- **Dev Workbench Architecture**: `src/views/DevWorkbench.tsx` uses a tab registry (`TABS` array) currently containing 5 tabs (`feature-matrix`, `issue-hub`, `question-sandbox`, `session-simulator`, `ux-sandbox`).
- **Dev Storage & Notes**: Managed via `src/utils/devStorage.ts` under localStorage keys `diagnostic_dev_notes` and `diagnostic_feature_test_statuses`.

---

## 2. Logic Chain

1. **Test Infrastructure Separation**:
   - *Observation*: Vitest currently searches all files matching test patterns, and happily passes 82 unit/component test suites with happy-dom in `src/`.
   - *Deduction*: Placing new Playwright E2E test suites inside an isolated directory (e.g. `e2e/`) and explicitly configuring `vite.config.ts` with `test: { include: ['src/**/*.test.{ts,tsx}'] }` prevents Vitest from mistakenly attempting to run Playwright E2E tests in a non-browser environment.

2. **Playwright Package & Configuration Requirements**:
   - *Observation*: Neither `@playwright/test` nor `playwright` is in `package.json`, but Chromium browser binaries are already pre-cached in `~/Library/Caches/ms-playwright`.
   - *Deduction*: Installing `@playwright/test` and `tsx` as `devDependencies` provides both the Playwright test runner and the programmatic Chromium browser automation APIs required for `scripts/test-agent.ts`.
   - *Deduction*: A `playwright.config.ts` file is required to define:
     - `testDir: './e2e'`
     - `webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: !process.env.CI }`
     - `use: { baseURL: 'http://localhost:5173', trace: 'on-first-retry' }`
     - Desktop, Tablet, and Mobile viewport device profiles for comprehensive route audits.

3. **Required NPM Scripts**:
   - *Observation*: Requirement R1 and R2 mandate `npx playwright test`, `npm run test:e2e`, `npm run test:e2e:headed`, and `npm run test:agent`.
   - *Deduction*: `package.json` needs the following scripts added:
     - `"test:e2e": "playwright test"`
     - `"test:e2e:headed": "playwright test --headed"`
     - `"test:agent": "tsx scripts/test-agent.ts"`

4. **CLI Agent Architecture (`scripts/test-agent.ts`)**:
   - *Observation*: The agent must autonomously execute golden paths, audit all routes, detect anomalies (console errors, unhandled exceptions, layout flaws), and synchronize issues with Dev Workbench (`diagnostic_dev_notes`).
   - *Deduction*: `scripts/test-agent.ts` can use `@playwright/test`'s `chromium.launch({ headless })` driven by `tsx`. A modular state machine (`AgentStateMachine`) will step through initial setup, test execution, timer manipulation (via custom events `dev:timer-fast-forward` / `dev:timer-expire`), and persist test summaries to disk / localStorage.

5. **DevWorkbench Integration (`/dev`)**:
   - *Observation*: `DevWorkbench.tsx` and `src/components/dev/tabs/` currently house 5 tabs.
   - *Deduction*: Adding a 6th tab `test-agent` (`TestAgentTab.tsx`) with icon `Bot`, status badges, test launcher triggers, and direct links to Issue Hub satisfies R3 without disrupting existing tabs.

---

## 3. Caveats

1. **Port Availability**: If port `5173` is occupied by a background process, Vite might choose `5174` unless configured with `strictPort: true` or handled by Playwright `webServer.url`.
2. **Network Sandbox & Pre-installed Binaries**: Browser binaries for Chromium, Firefox, and WebKit exist in `~/Library/Caches/ms-playwright`. Playwright commands should target Chromium (the pre-cached browser) to avoid unnecessary network downloads.
3. **Storage Isolation in Multi-Student Tests**: LocalStorage is shared within a single browser origin. In multi-student Playwright tests, state resets or student switching must use either separate `browser.newContext()` instances or the application's built-in `StudentSwitcherModal` / `studentRoster.ts` APIs to verify true data isolation.

---

## 4. Conclusion

The codebase is healthy and fully prepared for Playwright E2E and Test Agent integration:
- Vitest (82 files, 1013 tests), oxlint (0 errors), and Vite build are all passing cleanly.
- The installation of `@playwright/test` and `tsx` as devDependencies, creation of `playwright.config.ts`, addition of `e2e/` test suites, creation of `scripts/test-agent.ts`, and addition of the `TestAgentTab` in `/dev` will completely fulfill requirements R1–R4 with zero regressions.

---

## 5. Verification Method

To verify these findings:
1. **Vitest Test Suite**: Run `npm run test` -> Verify 82 test files and 1013 tests pass.
2. **Linter Check**: Run `npm run lint` -> Verify 0 errors.
3. **Build Check**: Run `npm run build` -> Verify clean compilation into `dist/`.
4. **Browser Cache Check**: Run `ls -la ~/Library/Caches/ms-playwright` -> Verify Chromium binary folders are present.
5. **Node & NPM Version Check**: Run `node -v && npm -v` -> Verify Node `v26.7.0` and NPM `11.19.0`.
