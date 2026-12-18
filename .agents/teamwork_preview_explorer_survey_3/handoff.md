# Technical Survey & Handoff Report: Developer Workbench, Issue Hub, Feature Test Matrix & Accessibility System

## 1. Observation

Direct codebase inspection of `/Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard` reveals the following architectural inventory and exact implementations:

### A. Developer Workbench (`/dev` / `src/views/DevWorkbench.tsx`)
- **Route & Mounting**:
  - Registered at `/dev` in `src/App.tsx` (line 34: `<Route path="dev" element={<DevWorkbench />} />`).
  - Wrapped within `<Layout />` (`src/components/Layout.tsx:140-157`), which also mounts the global floating `<DevWidget />` (line 165).
- **Tab Architecture (`src/views/DevWorkbench.tsx:26-77`)**:
  - Currently defines 5 tabs via `DevWorkbenchTabId`:
    1. `'feature-matrix'` (`FeatureMatrixTab.tsx`): Interactive test runner & feature verification matrix.
    2. `'issue-hub'` (`IssueHubTab.tsx`): Developer notes table, visual screenshot inspector, Antigravity AI prompt generation.
    3. `'question-sandbox'` (`QuestionCatalogTab.tsx`): Math & English question catalog with live text tweaking and isolated `QuestionRenderer`.
    4. `'session-simulator'` (`SessionSimulatorTab.tsx`): 1-click state preset injection (100% perfect, struggling, A/B diagnostic, multi-module) and custom session builder.
    5. `'ux-sandbox'` (`UxSandboxTab.tsx`): Minigames overlay launcher, modal dialog triggers, and 4-way Accessibility Matrix.
  - Header displays quick statistics: `passedFeaturesCount / totalFeaturesCount` badge and `openNotesCount` badge (`src/views/DevWorkbench.tsx:88-101`).
  - Header actions: `+ Log Note` (opens `DevNoteModal.tsx`), `Backup JSON` (triggers `exportDevDataJson()`), `Student App` (navigates to `/`).

### B. Issue Hub, `devStorage.ts`, and `devPromptGenerator.ts`
- **Data Models (`src/types/dev.ts:1-36`)**:
  - `DevNote`: `id`, `title`, `description`, `category` (`bug` | `feature` | `ux` | `question_content` | `performance` | `general`), `priority` (`low` | `medium` | `high` | `critical`), `status` (`open` | `in_progress` | `resolved` | `archived`), `createdAt`, `updatedAt`, `route`, `component`, `domSelector`, `snapshotDataUrl`, `questionMetadata`, `context` (`userAgent`, `viewport`, `studentName`, `activeSessionId`).
- **Storage Layer (`src/utils/devStorage.ts:1-250`)**:
  - `localStorage` key: `'nachhilfe_dev_notes_v1'` (`DEV_NOTES_STORAGE_KEY`).
  - Storage methods: `getDevNotes()`, `saveDevNote()`, `updateDevNote()`, `deleteDevNote()`, `clearDevNotes()`, `exportDevDataJson()`, `importDevDataJson()`.
  - In-memory fallback (`memoryDevNotes`) ensures safe execution in headless / SSR / Vitest / Node environments without crashing.
- **AI Prompt Engine (`src/utils/devPromptGenerator.ts:1-185`)**:
  - `generateAntigravityPrompt(note)` maps route and component names to relevant codebase files, formats metadata, question context, client context, visual snapshot references, and instructions with validation commands (`npm run test`, `npm run lint`, `npm run build`).

### C. Feature Test Cases & `src/data/devFeatureTestCases.ts`
- **Schema (`src/types/dev.ts:38-66`)**:
  - `FeatureTestCase`: `id`, `title`, `description`, `date`, `version`, `category` (`accessibility` | `diagnostic` | `labs` | `practice` | `sync` | `dev_workbench` | `gamification`), `targetRoute`, `targetComponent`, `statePreset`, `interactiveSteps: FeatureTestStep[]`, `acceptanceCriteria: FeatureTestAcceptanceCriterion[]`, `status: FeatureTestStatus`.
- **Existing Registered Test Cases (8 total)**:
  - `FT-ND-01`: Direkt & Reizarm Mode Verification (`accessibility`, `/math`, `QuestionRenderer`)
  - `FT-AB-01`: A/B Diagnostic Test Blind Interleaving (`diagnostic`, `/ab-test`, `AbTestPage`)
  - `FT-LAB-01`: Concept Lab Base-N Explorer (`labs`, `/lab`, `ConceptLabPage`)
  - `FT-PRAC-01`: Practice Sheet Generator (`practice`, `/practice`, `PracticeView`)
  - `FT-SYNC-01`: JSON Backup Export & Import (`sync`, `/dashboard`, `SyncBackupModal`)
  - `FT-DEV-01`: Developer Mode Widget & Shortcut (`dev_workbench`, `/dev`, `DevWidget`)
  - `FT-GAME-01`: Avatar Customization & Mascot Tips (`gamification`, `/dashboard`, `AvatarCustomizerModal`)
  - `FT-TIME-01`: Pause Pool & Question Timer Dynamics (`diagnostic`, `/math`, `useQuestionTimer`)

### D. Accessibility & Theming Matrix
- **DOM CSS Classes & Theming (`src/index.css:222-277`)**:
  - `font-dyslexic`: Sets `font-family: 'OpenDyslexic', 'Comic Sans MS', 'Trebuchet MS', sans-serif !important; letter-spacing: 0.05em; word-spacing: 0.1em; line-height: 1.75;`.
  - `theme-high-contrast`: Sets `--bg-color: #000000; --surface: #121212; --text-main: #FFFFFF; --primary: #FFFF00; filter: contrast(125%);`.
  - `reduced-sensory`: Overrides `animation-duration: 0.001ms !important; transition-duration: 0.001ms !important;` and kills `.mascot-float`, `.avatar-bounce`, `.streak-flame`, `.pulse-animation`, `.animate-bounce`, `.animate-pulse`, `.animate-spin`, `.fade-in`.
  - `text-scale-large`: Sets `font-size: 115% !important;`.
- **Interactive Control Switches**:
  - `UxSandboxTab.tsx:41-73`: 4-switch interactive matrix applying/removing classes directly from `document.documentElement`.
  - `AccessibilityModeSwitcher.tsx:1-333`: Compact and expanded switcher for neurodivergent `direct_reduced_sensory` vs `standard` modes.
- **Global DevWidget (`src/components/dev/DevWidget.tsx:1-363`)**:
  - Keyboard shortcut: `Ctrl+Shift+D` / `Cmd+Shift+D` (`src/hooks/useDevKeyboardShortcut.ts`).
  - Crosshair element inspector: `useDevDomInspector.ts` highlights elements, computes clean CSS selectors, infers components, extracts question metadata (`data-question-*` attributes), and opens `DevNoteModal`.
  - Timer controls: dispatches `dev:timer-fast-forward` (`+60s`) and `dev:timer-expire` CustomEvents listened to by `useQuestionTimer.ts`, `ModuleMath.tsx`, `ModuleEnglish.tsx`, and `AbTestPage.tsx`.

---

## 2. Logic Chain

1. **Adding "🤖 Test Agent" Tab to DevWorkbench**:
   - `DevWorkbench.tsx` uses a strongly-typed union `DevWorkbenchTabId` and array `TABS`. Adding `'test-agent'` to `DevWorkbenchTabId`, appending `{ id: 'test-agent', label: '🤖 Test Agent', shortLabel: 'Test Agent', icon: Bot, description: '...' }` to `TABS`, and rendering `<TestAgentTab />` when `activeTab === 'test-agent'` seamlessly integrates the new UI into the existing workbench layout.
2. **Issue Hub Auto-Sync from Test Runs & Autonomous Agent**:
   - The autonomous test agent (`scripts/test-agent.ts`) and Playwright E2E suite can listen to browser console errors (`page.on('console')`), runtime exceptions (`page.on('pageerror')`), failed locators, or Katex errors (`.katex-error`).
   - When an anomaly is detected, the agent can directly create a `DevNote` object (category: `bug`, priority: `critical`/`high`, route, component, selector, screenshot data URL, context) and invoke `saveDevNote()` (or write to `localStorage` under `nachhilfe_dev_notes_v1`).
   - In `DevWorkbench` Issue Hub, these automatically appear in the note list with copyable AI reproduction prompts generated by `generateAntigravityPrompt()`.
3. **Feature Test Case Registration**:
   - Registering a new test case `FT-AGENT-01` in `src/data/devFeatureTestCases.ts` with category `dev_workbench` and route `/dev` satisfies the registration mandate of `AGENTS.md`.
4. **Real Browser Playwright Testing of A11y & Theming Matrix**:
   - Playwright tests can toggle `.font-dyslexic`, `.theme-high-contrast`, `.reduced-sensory`, and `.text-scale-large` on `document.documentElement` or via UI switches, then assert computed CSS styles (e.g. `window.getComputedStyle(el).fontFamily`, `contrast`, `animationDuration`).

---

## 3. Caveats

- **LocalStorage in Node/Headless environments**: Vitest runs with Happy-DOM which provides mock localStorage; `devStorage.ts` includes memory fallbacks so it will never crash if localStorage is undefined.
- **Visual Snapshot payload size**: When capturing screenshots in `DevNote`, base64 PNGs should be capped or compressed to prevent exceeding typical localStorage quotas (~5MB).

---

## 4. Conclusion

The existing architecture of `DevWorkbench`, `devStorage`, `devPromptGenerator`, `devFeatureTestCases`, and the accessibility CSS pipeline is highly modular, well-tested, and ready for:
1. Adding the `'test-agent'` tab (`TestAgentTab.tsx`) to `src/views/DevWorkbench.tsx`.
2. Connecting automated error/anomaly detection to `saveDevNote()` in `src/utils/devStorage.ts`.
3. Registering `FT-AGENT-01` in `src/data/devFeatureTestCases.ts`.
4. Implementing Playwright tests verifying the 4-mode A11y matrix and timer CustomEvent fast-forward triggers.

---

## 5. Verification Method

To verify the existing baseline and ensure all integration points function without regression:
1. **Automated Unit & Integration Tests**:
   ```bash
   npm run test
   ```
   *Baseline verified:* 82 test suites, 1013 tests passing cleanly.
2. **Linter Verification**:
   ```bash
   npm run lint
   ```
   *Baseline verified:* 0 errors.
3. **Production Build Compilation**:
   ```bash
   npm run build
   ```
   *Baseline verified:* Vite production bundle compiles cleanly.

