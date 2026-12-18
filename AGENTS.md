# Agent Guidelines & Testing Rules

## 1. Developer Mode & Developer Workbench (`/dev`)
- **Global Developer Widget (`DevWidget`)**:
  - Accessible via floating pill across all routes or global keyboard shortcut `Ctrl+Shift+D` / `Cmd+Shift+D`.
  - Mounted globally in `src/components/Layout.tsx`.
  - Quick actions:
    - **Log Note & Snapshot**: Capture visual issues with HTML/DOM context and clipboard preview.
    - **Inspect Element**: Interactive crosshair DOM element picker for direct bug targeting.
    - **Timer Controls**: Fast-forward (+60s) or immediately expire active timers via window custom events (`dev:timer-fast-forward`, `dev:timer-expire`).
    - **Open Workbench (`/dev`)**: Direct link to the full Developer Workbench.
- **Dedicated Developer Workbench (`/dev`)**:
  - Linked in the main navigation header ("🛠️ Dev") and accessible at `/dev`.
  - Multi-tab engineering suite containing:
    1. **Feature Matrix**: Interactive verification matrix executing test scenarios registered in `src/data/devFeatureTestCases.ts`.
    2. **Issue Hub**: Searchable visual developer notes, screenshot viewer, JSON export/import backups, and ready-to-use Antigravity AI reproduction prompt generator.
    3. **Question Sandbox**: Math & English live catalog with formula / direct text live-tweaking and sandbox QuestionRenderer.
    4. **Session Simulator**: 1-click state preset injection for diagnostic sessions (100% perfect, struggling, multi-module, A/B diagnostic) and custom session builder.
    5. **UX & A11y Sandbox**: Minigames overlay launcher, modal dialog triggers, and 4-switch interactive Accessibility Matrix (Dyslexia font, High contrast, Reduced sensory, Large text).

## 2. Feature & Change Registration Mandate
- **Mandatory Feature Test Registration**: Every new feature, mode, diagnostic tool, or major UI change MUST be registered as an interactive `FeatureTestCase` in `src/data/devFeatureTestCases.ts`.
- **FeatureTestCase Requirements**:
  - `id`: Unique identifier (e.g. `FT-FEATURE-NAME-01`).
  - `title` & `description`: Clear purpose, motivation, and scope.
  - `category`: Functional domain (`accessibility` | `diagnostic` | `labs` | `practice` | `sync` | `dev_workbench` | `gamification`).
  - `targetRoute`: Direct URL for the feature test.
  - `statePreset`: Automated state setup (student profile, custom test config, practice config, etc.).
  - `steps`: Step-by-step interactive instructions for the tester/agent with expected observations.
  - `acceptanceCriteria`: Specific, verifiable checklist items.
  - `status`: Initial status (`untested`).

## 3. Mandatory Quality Gate & Verification Rules
1. **Automated Test Suite Execution**:
   - Run `npm run test` (or `npx vitest run`).
   - 100% of test suites and test cases must pass cleanly with zero errors and zero regressions.
2. **Linter Verification**:
   - Run `npm run lint` (using oxlint).
   - Must complete with 0 errors.
3. **Production Build Compilation**:
   - Run `npm run build` (using vite).
   - Must bundle successfully without type errors, missing modules, or broken imports.
4. **Agent Roles & Verification Protocol**:
   - **For `@3-test` Agent**: When performing quality assurance, verification, or edge-case testing, execute `npm run test` (and `npm run test:e2e` for user journeys) to ensure 100% of test suites pass cleanly without errors.
   - **For `@2-build` & `@4-debug` Agents**: Every time code is updated, added, or modified, run `npm run test`, `npm run lint`, and `npm run build` before finishing the task to prevent regression errors.

## 4. Architectural Invariants & Navigation Safeguards
1. **Router & Context Hierarchy Invariant**:
   - `<BrowserRouter>` MUST ALWAYS wrap `<TestSessionProvider>`.
   - Never nest `<BrowserRouter>` inside stateful providers: context state updates must never unmount or re-render the router tree, which would drop in-flight SPA navigation transitions.
2. **Context Action Referential Stability (`useCallback`)**:
   - All state updater functions in React context providers (e.g. `setActiveTestProgress`, `updateMathLevel`, `saveSessionToHistory`) MUST be memoized with `useCallback`.
   - Modules listing context actions in `useEffect` dependency arrays must never trigger infinite re-render cascades.
3. **Dual Keyboard & Mouse Inter-Test Navigation**:
   - Every inter-test screen ("Weiter zum Kognitionstest", "Test Starten", "Weiter zur Einstufungs-Empfehlung", "Einstufung bestätigen & Mathe-Test starten", "Weiter zur Pause & Englisch", "Weiter zu den Ergebnissen") MUST support both mouse clicks and keyboard shortcuts (`Enter ↵`, `Space`, `ArrowRight`, number keys `1-4`).
   - Transition screens must autofocus their primary progression action and display keyboard badges `[Enter ↵]`.
4. **End-to-End Navigation Test Coverage**:
   - All diagnostic journey steps must be covered by integration tests in `src/tests/interTestNavigation.test.tsx` and Playwright E2E suites (`npm run test:e2e`).

