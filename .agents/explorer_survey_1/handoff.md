# Codebase Survey & Architecture Investigation Report: Developer Workbench

## 1. Observation

### 1.1 Project Structure & Routing Architecture
- **Entry & Routing**: `src/App.tsx` (lines 16-39) mounts `<TestSessionProvider>` and `<BrowserRouter>`, rendering a single top-level layout route `<Route path="/" element={<Layout />}>` containing child routes:
  - `index` -> `<Home />` (line 22)
  - `warmup` -> `<ModuleWarmup />` (line 23)
  - `cognition` -> `<ModuleCognition />` (line 24)
  - `level-proposal` -> `<LevelProposal />` (line 25)
  - `math` -> `<ModuleMath />` (line 26)
  - `english` -> `<ModuleEnglish />` (line 27)
  - `dashboard` -> `<Dashboard />` (line 28)
  - `configurator` -> `<TestConfigurator />` (line 29)
  - `practice` -> `<PracticeView />` (line 30)
  - `ab-test` -> `<AbTestPage />` (line 31)
  - `lab` -> `<ConceptLabPage />` (line 32)
  - `*` -> `<Navigate to="/" replace />` (line 33)
- **Header & Navigation**: `src/components/Layout.tsx` (lines 14-150) contains the navigation header `<header>` with links to Roster (`/`), Konzept-Labor (`/lab`), Übungs-Generator (`/practice`), Aufgaben-Check (`/ab-test`), and Dashboard (`/dashboard`), as well as the active student pill and `<StudentSwitcherModal />`.
- **Existing Floating Tool Placement**: `src/components/FloatingCalculator.tsx` (lines 150-158) is positioned at `position: fixed, bottom: 24px, right: 24px, zIndex: 1000`.

### 1.2 State Management & LocalStorage Persistence
- **Active Test Session State**:
  - Managed by `src/context/TestSessionContext.tsx` (`TestSessionState`, lines 30-56).
  - Serialized to `localStorage` under key `'diagnosticSession'` (line 124, 143).
  - Fields include: `currentStudent`, `studentName`, `studentId`, `sessionId`, `answers: AnswerRecord[]`, `mathLevel`, `englishLevel`, `mathTheta`, `englishTheta`, `motivation`, `favoriteSubject`, `problemSubject`, `stroopCalibratedLevel`, `recommendedTimeMultiplier`, `isSavedToHistory`, `customTestConfig`, `avatarConfig`, `unlockedAccessories`, `activeStreak`, `points`, `unlockedBadges`, `pausePoolSeconds`, `isPaused`, `markedQuestionIds`, `accessibilitySettings`.
- **Session History Records**:
  - Managed by `src/utils/sessionHistory.ts` under `localStorage` key `'diagnostic_session_history'` (`HISTORY_STORAGE_KEY`, line 3).
  - Shape: `TestSessionRecord` (`src/types/history.ts`, lines 35-57).
  - Storage APIs: `getSessionHistory()`, `getSessionById()`, `getSessionsByStudentId()`, `saveSessionRecord()`, `deleteSessionRecord()`, `clearSessionHistory()`, `getPastAskedQuestionIds()`.
- **Student Roster**:
  - Managed by `src/utils/studentRoster.ts` under `localStorage` key `'diagnostic_student_roster'` (`ROSTER_STORAGE_KEY`, line 4).
  - Shape: `StudentProfile` (`src/types/student.ts`, lines 21-34).
  - Storage APIs: `getStudentRoster()`, `getStudentById()`, `saveStudentProfile()`, `updateStudentProfile()`, `deleteStudentProfile()`, `clearStudentRoster()`.
- **Other Existing Storage Keys**:
  - `'diagnostic_ab_test_pairs'` in `src/data/abTestPairs.ts` (line 832).
  - `'diagnostic_gist_sync_config'` in `src/utils/gistSync.ts` (line 24).
- **Target Storage Keys for Developer Mode**:
  - `'nachhilfe_dev_notes_v1'`: Dev notes recorded via Dev Note Modal & element inspector.
  - `'nachhilfe_dev_feature_tests_v1'`: Interactive feature verification statuses (`untested` | `passed` | `failed` | `needs_revision`).

### 1.3 Timer Implementations Across the Codebase
- **Per-Question Timer**: `src/hooks/useQuestionTimer.ts` (lines 3-42) provides stopwatch timer counting up in seconds (`elapsedTime`), comparing against `targetTime`, with pause sensitivity (`!isPaused`).
- **Module Time Limits**:
  - `ModuleMath.tsx` (lines 37-59) and `ModuleEnglish.tsx` use `moduleStartTime.current = Date.now()` and track `elapsedModuleTimeMs`. When elapsed reaches `timeLimitMs` (derived from `customTestConfig.maxDurationMinutes`), `moduleTimeUp` is set to `true` and `<ModuleTimeUpBanner />` is rendered.
- **Global Pause Pool**: `TestSessionContext.tsx` (lines 52, 150-160, 475-500) manages `pausePoolSeconds` (default 90s) counting down when `isPaused: true`.
- **A/B Test Timer**: `src/pages/AbTestPage.tsx` (lines 162-179) runs a countdown in seconds (`remainingTestSeconds`), triggering `triggerTestWrapUp()` when reaching 0.
- **Practice View Timer**: `src/components/PracticeSessionView.tsx` (lines 129, 84-88) tracks `elapsedSeconds`.

### 1.4 Interactive Question Types & Catalog
- Questions defined in `src/data/questions.ts`:
  - English questions: Levels 1–7 covering `multiple-choice`, `input`, `drag-sort`, reading passages, grammar, vocabulary.
  - Math questions: Levels 1–7 covering `multiple-choice`, `input`, `fraction-pie`, `matching`, `drag-sort`, and geometry diagrams (`GeometryDiagram.tsx`).
  - Question rendering handled by `src/components/QuestionRenderer.tsx` with support for TTS, bookmarks, direct vs. narrative text (`directText`), and story context.

### 1.5 Modals, Minigames & UX Elements
- **Minigames**: `AppleCatcher.tsx`, `BubblePopper.tsx`, `MeditativeIntermission.tsx`, `MiniGameIntermission.tsx`.
- **Modals**: `DidYouKnowModal.tsx`, `AvatarCustomizerModal.tsx`, `StudentSwitcherModal.tsx`, `SyncModal.tsx`, `SyncBackupModal.tsx`, `MergePreviewDialog.tsx`, `AiPromptModal.tsx`.
- **Banners & Dialogs**: `ModuleTimeUpBanner.tsx`, `TimeUpBanner.tsx`, `LevelProposal.tsx`.
- **Accessibility Classes in CSS**: `src/index.css` defines `.reduced-sensory` (lines 222-251). Additional global styles for high contrast, dyslexia font, and text sizing can be toggled cleanly via root CSS classes.

---

## 2. Logic Chain

1. **Routing & Header Integration**:
   - Because `src/App.tsx` routes all primary views inside `<Route path="/" element={<Layout />}>`, adding `<Route path="dev" element={<DevWorkbench />} />` seamlessly provides the `/dev` URL route without breaking existing navigation.
   - Adding a navigation button in `src/components/Layout.tsx` next to other view buttons (e.g. Roster, Konzept-Labor, Übungs-Generator, Dashboard) makes the workbench accessible directly from any page.
   - Rendering `<DevFloatingWidget />` inside `Layout.tsx` (or top-level App) guarantees the floating developer tools and global shortcuts (`Ctrl+Shift+D` / `Cmd+Shift+D`) are available across all routes (test sessions, practice generator, labs, dashboard, home).

2. **State Simulator & Storage Architecture**:
   - The entire dashboard and diagnostic reports rely on `getSessionHistory()` (`sessionHistory.ts`) and `useTestSession().state` (`TestSessionContext.tsx`).
   - Therefore, a dedicated `Session State Simulator & Mock Generator` in `/dev` can inject rich preset test records (100% Perfect Score, Struggling Student, Multi-Module Diagnostic with Math/English/Cognition/Warmup, A/B Mode Diagnostic) directly into `diagnostic_session_history` and `diagnosticSession`.
   - When injected, navigating to `/dashboard` immediately reflects full progression charts, topic accuracy breakdowns, cognition reaction curves, A/B comparison metrics, and printable reports.

3. **Timer Control Hook-In Mechanism**:
   - To support quick timer fast-forward and expiration from the floating Dev widget across different views (`ModuleMath`, `ModuleEnglish`, `AbTestPage`, `PracticeSessionView`), a unified Dev Timer bridge (e.g., custom window events `dev:timer-fast-forward`, `dev:timer-expire`, or context-level timer manipulation) allows the floating widget to trigger immediate time advance or expiration on whichever module is currently active.

4. **Floating Widget, Shortcuts, Element Inspection & Visual Snapshots**:
   - **Positioning**: By default positioning at `bottom: 24px, left: 24px` with a distinct developer aesthetic (indigo/slate badge), the floating widget avoids colliding with `FloatingCalculator` at `bottom: 24px, right: 24px`.
   - **Global Shortcuts**: A keydown listener for `Ctrl+Shift+D` / `Cmd+Shift+D` toggles the widget visibility or opens note logging without interfering with standard keystrokes.
   - **Element Inspection**: A hover/crosshair inspection mode attaches `mousemove` and `click` listeners to document body, drawing an outline overlay on hovered DOM elements and capturing selector path, component tag, and data-testid on click to pre-fill the `DevNoteModal`.
   - **Visual Snapshot**: Integrates `navigator.mediaDevices.getDisplayMedia` capture with fallback to clipboard image paste (`onPaste` handler for image blobs) and DOM context serialization (route, student, question ID/text, viewport, timestamp).

5. **In-App Feature & Change Verification Matrix**:
   - Defining a structured test case registry in `src/data/devFeatureTestCases.ts` with test cases for all major application features (Neurodivergent modes, A/B diagnostic tests, Question types, Concept Labs, Sync & Backup, Gamification & Badges, Timer & Pause pool, Printable reports) allows 1-click environment setup and automated Antigravity failure prompt generation.

---

## 3. Caveats

- **Browser Media Devices API**: `navigator.mediaDevices.getDisplayMedia` requires user permission in modern browsers and is not supported in headless test environments (Vitest). The visual snapshot system must therefore include robust fallbacks: clipboard image paste (`onPaste`), file upload, and structured DOM snapshot serialization.
- **LocalStorage Quotas**: Storing multiple large base64 screenshots in `localStorage` can reach browser storage limits (~5-10MB). Image data URLs should be downsampled/compressed (e.g., JPEG with quality 0.7 or max dimension 800px) and managed with storage trimming/error catching.
- **Fast Refresh Linter Warnings**: Oxlint warns if helper functions or constants are exported from React component files (`react/only-export-components`). All new dev utilities, constants, types, and generators should be placed in dedicated files (`src/types/dev.ts`, `src/utils/devStorage.ts`, `src/utils/devPromptGenerator.ts`, `src/data/devFeatureTestCases.ts`).

---

## 4. Conclusion

The architecture of the Nachhilfe Test Dashboard is clean, modular, and well-suited for the Developer Workbench implementation. The integration plan comprises:

1. **Types & Data Structures (`src/types/dev.ts`, `src/data/devFeatureTestCases.ts`)**:
   - `DevNote`, `DevNoteCategory`, `DevNotePriority`, `DevNoteStatus`.
   - `FeatureTestCase`, `FeatureTestStatus`, `FeatureTestStep`.
   - `MockSessionPreset`.
2. **Persistence & Prompt Utilities (`src/utils/devStorage.ts`, `src/utils/devPromptGenerator.ts`)**:
   - CRUD functions for notes (`getDevNotes`, `saveDevNote`, `deleteDevNote`, `clearDevNotes`).
   - CRUD functions for feature verification statuses (`getFeatureTestStatuses`, `setFeatureTestStatus`).
   - Prompt generators: `generateAntigravityPrompt`, `generateFeatureFailurePrompt`, `generateBatchMarkdownReport`.
   - Backup utilities: JSON import/export for notes and test case states.
3. **Global Floating Dev Components (`src/components/dev/`)**:
   - `DevFloatingWidget.tsx`: Draggable/collapsible floating widget with quick actions.
   - `DevNoteModal.tsx`: Rich modal for taking notes, attaching visual snapshots, and generating prompts.
   - `DevElementInspector.tsx`: Interactive crosshair DOM element inspector.
4. **Dedicated Dev Workbench Page (`src/pages/DevWorkbench.tsx` & sub-tabs in `src/components/dev/`)**:
   - Tab 1: Feature & Change Verification Matrix (`FeatureVerificationMatrix.tsx`).
   - Tab 2: Issue Hub / Log Notes Tracker (`IssueHubTracker.tsx`).
   - Tab 3: Question Catalog & Sandbox (`QuestionCatalogSandbox.tsx`).
   - Tab 4: Session State Simulator & Mock Generator (`SessionStateSimulator.tsx`).
   - Tab 5: Modals, Minigames & UX Sandbox (`UxSandbox.tsx`).
5. **App & Layout Integration**:
   - Add `/dev` route in `src/App.tsx`.
   - Add "Dev Workbench" navigation link and `<DevFloatingWidget />` in `src/components/Layout.tsx`.
6. **Agent Guidelines Update (`AGENTS.md`)**:
   - Document Developer Workbench, `/dev` route, note logging, and requirement for registering new feature test cases.

---

## 5. Verification Method

To independently verify the survey findings and ensure readiness:

1. **Test Suite Execution**:
   ```bash
   npm run test
   ```
   *Expected*: All 61 test files (682+ tests) pass with 0 failures.

2. **Linter Execution**:
   ```bash
   npm run lint
   ```
   *Expected*: 0 errors (oxlint runs cleanly across all files).

3. **Build Execution**:
   ```bash
   npm run build
   ```
   *Expected*: Vite builds cleanly without TypeScript or bundling errors.

4. **Interactive Verification Checklist**:
   - Navigating to `/dev` renders all 5 workbench tabs.
   - Pressing `Ctrl+Shift+D` / `Cmd+Shift+D` toggles the floating Dev Widget on any route.
   - In Session Simulator, clicking "Inject 100% Perfect Session" updates `/dashboard` immediately.
   - Question Catalog allows browsing, searching, and previewing all question types with answer reveals.
   - Feature Matrix test launcher pre-configures environment and navigates to the target feature.
   - Copying Antigravity prompt produces complete, valid markdown with reproducibility context.

