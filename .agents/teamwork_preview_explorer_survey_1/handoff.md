# Explorer Survey Handoff Report

## 1. Observation

A comprehensive analysis of the repository was performed across routing, component hierarchy, state management, storage schemas, and interactive rendering components.

### 1.1 Application Routes & Views Architecture
The application uses `react-router-dom` v7 with a persistent layout wrapper (`src/components/Layout.tsx`) and central context (`src/context/TestSessionContext.tsx`). The full routing structure in `src/App.tsx` comprises:

| Route Path | Component | File Path | Functional Scope & Role |
| :--- | :--- | :--- | :--- |
| `/` | `Home` | `src/pages/Home.tsx` | Student roster view, student creation/editing modal, diagnostic test launcher, A/B test launcher. |
| `/warmup` | `ModuleWarmup` | `src/pages/ModuleWarmup.tsx` | Module 1: Pre-test self-assessment (motivation rating 1–5, favorite/problem subjects). |
| `/cognition` | `ModuleCognition` | `src/pages/ModuleCognition.tsx` | Module 2: Stroop attention/reaction test (10 trials) calibrating recommended starting level and speed multiplier. |
| `/level-proposal` | `LevelProposal` | `src/pages/LevelProposal.tsx` | Intermediate calibration screen displaying Stroop test results and allowing manual adjustment of Math & English starting levels. |
| `/math` | `ModuleMath` | `src/pages/ModuleMath.tsx` | Math diagnostic module with adaptive 2-up/1-down level transitions, question timer, overall module progress bar, scratchpad, floating calculator, and step-back navigation. |
| `/english` | `ModuleEnglish` | `src/pages/ModuleEnglish.tsx` | English diagnostic module covering reading comprehension, grammar, vocabulary, drag-sort, matching, and TTS audio narration. |
| `/dashboard` | `Dashboard` | `src/pages/Dashboard.tsx` | Post-test evaluation, IRT theta scores, strength/weakness topic accordions, AI tutoring prompt generator modal, PDF print view, session history, and student avatar customization. |
| `/configurator` | `TestConfigurator` | `src/components/TestConfigurator.tsx` | Custom test configurator (subject selection, topic filters, question type toggles, time limit presets). |
| `/practice` | `PracticeView` | `src/components/PracticeView.tsx` | Targeted practice worksheet & interactive exercise generator based on diagnostic weak spots. |
| `/ab-test` | `AbTestPage` | `src/pages/AbTestPage.tsx` | Pedagogical A/B diagnostic comparing standard narrative vs. direct/unembellished question formulations. |
| `/lab` | `ConceptLabPage` | `src/pages/ConceptLabPage.tsx` | Interactive math/linguistic exploration lab (Abacus, Base-N converter, and German/English number linguistics). |
| `/dev` | `DevWorkbench` | `src/views/DevWorkbench.tsx` | Developer engineering workbench containing Feature Matrix, Issue Hub, Question Sandbox, Session Simulator, and UX/A11y Sandbox tabs. |

**Global Layout Elements (`src/components/Layout.tsx`):**
- **Global Header**: Shows brand logo, active student badge with grade level and `D/R` indicator, student switcher button, and navigation pills.
- **`DevWidget`** (`src/components/dev/DevWidget.tsx`): Floating dev pill mounted globally across all routes providing quick snapshot note creation, element crosshair picker, and timer fast-forward / expire triggers.
- **`StudentSwitcherModal`** (`src/components/StudentSwitcherModal.tsx`): Multi-student switching dialog with search, active student selection, and direct profile editing.

---

### 1.2 State Management & Data Flow

#### Context & State Store (`src/context/TestSessionContext.tsx`)
- Central React Context (`TestSessionContext`) backed by `localStorage.getItem('diagnosticSession')`.
- State interface `TestSessionState` tracks:
  - Active student identity: `currentStudent: StudentProfile | null`, `studentName: string`, `studentId?: string`, `sessionId?: string`.
  - In-flight answers: `answers: AnswerRecord[]` (stores `questionId`, `topic`, `subject`, `isCorrect`, `timeTaken`, `pointsEarned`, `difficultyLevel`, `modeVariant`).
  - Diagnostic levels: `mathLevel`, `englishLevel`, `mathTheta`, `englishTheta`.
  - Cognitive calibration: `stroopCalibratedLevel`, `recommendedTimeMultiplier`.
  - Gamification state: `activeStreak`, `points`, `unlockedBadges: string[]`, `avatarConfig`, `unlockedAccessories: string[]`.
  - Test session controls: `pausePoolSeconds: 90`, `isPaused: boolean`, `markedQuestionIds: string[]`.
  - Accessibility settings: `accessibilitySettings: AccessibilitySettings` (`preset`, `directQuestions`, `reducedSensory`).

#### Timers & Window Custom Events
1. **Module Countdown Timer**:
   - Tracked in `ModuleMath.tsx` and `ModuleEnglish.tsx` via `setInterval` and `elapsedModuleTimeMs`.
   - Default duration: 5 minutes (or `customTestConfig.maxDurationMinutes`).
   - Responds to window custom events:
     - `window.addEventListener('dev:timer-fast-forward', handleFastForward)`: Advances elapsed time by `e.detail?.seconds ?? 60` seconds.
     - `window.addEventListener('dev:timer-expire', handleExpire)`: Immediately sets elapsed time to limit and triggers `moduleTimeUp`.
2. **Question Soft Timer**:
   - Controlled by `useQuestionTimer` (`src/hooks/useQuestionTimer.ts`) with target time per question (e.g. 45s).
   - Once exceeded, sets `isExceeded = true` and renders `TimeUpBanner` (`src/components/TimeUpBanner.tsx`) without hard-locking the input.
3. **Break Intermission & Minigames**:
   - `MiniGameIntermission` (`src/components/minigames/MiniGameIntermission.tsx`) renders `MeditativeIntermission` (`src/components/minigames/MeditativeIntermission.tsx`).
   - Features a 90-second countdown with animated pulsing breathing ring, synthesized Tibetan gong sound via Web Audio API (`playGongSound`), and manual "Weiter" skip button.
   - Interactive game components available: `AppleCatcher` (`src/components/minigames/AppleCatcher.tsx`) and `BubblePopper` (`src/components/minigames/BubblePopper.tsx`).

#### Adaptive Algorithms & Evaluation Logic
- **Adaptive Level Engine** (`src/utils/adaptive.ts`): Implements 2-up / 1-down streak rule via `computeNextLevel(currentLevel, isCorrect, streak)`.
- **IRT Ability Estimation** (`src/utils/irt.ts`): Implements 1-PL Rasch model (`estimateTheta`, `getReliabilityIndex`) mapping latent ability $\theta \in [-3.0, 3.0]$ to school grades (1 to 6).
- **Evaluation & Scoring** (`src/utils/evaluation.ts`):
  - `evaluateMathAnswer`: Normalizes fractions, decimals, algebraic expressions, and units.
  - `evaluateEnglishAnswer`: Tolerates articles (`a`, `an`, `the`), whitespace, and punctuation.
  - `calculateSoftScore`: Computes points awarding bonus for answers within target time and soft penalties for overtime.
  - `computeAbComparisonMetrics`: Calculates delta accuracy, speedup percentages, and pedagogical recommendations between Standard and Direct variants.

---

### 1.3 Data Persistence, LocalStorage Schema & Student Isolation

#### LocalStorage Keys Overview

| Key | Storage Utility File | Type / Structure | Description |
| :--- | :--- | :--- | :--- |
| `diagnosticSession` | `src/context/TestSessionContext.tsx` | `TestSessionState` | Active in-flight diagnostic test session state. Cleared on session reset. |
| `diagnostic_student_roster` | `src/utils/studentRoster.ts` | `StudentProfile[]` | Array of registered student profiles (ID, name, gradeLevel, notes, accessibilitySettings). |
| `diagnostic_session_history` | `src/utils/sessionHistory.ts` | `TestSessionRecord[]` | Array of finalized test sessions with topic breakdown, cognition stats, and answer logs. |
| `nachhilfe_dev_notes_v1` | `src/utils/devStorage.ts` | `DevNote[]` | Developer bug notes, visual DOM snapshots, route context, and reproduction prompts. |
| `nachhilfe_dev_feature_tests_v1` | `src/utils/devStorage.ts` | `Record<string, FeatureTestStatus>` | Interactive execution status (`passed`, `failed`, `untested`) for Feature Matrix test cases. |
| `nachhilfe_ab_test_sessions` | `src/data/abTestPairs.ts` | `Array<AbTestSessionRecord>` | Historical records of standalone A/B question comparison tests. |
| `diagnostic_gist_config` | `src/utils/gistSync.ts` | `GistSyncConfig` | GitHub Gist PAT and Gist ID for remote cloud synchronization. |
| `nachhilfe_active_practice_config` | `src/components/dev/tabs/FeatureMatrixTab.tsx` | `PracticeConfig` | Active practice generator configuration preset. |

#### Sync & Backup Data Schema (`src/types/sync.ts` & `src/utils/syncExportImport.ts`)
- **Schema Version**: `SYNC_SCHEMA_VERSION = 1`
- **Structure (`SyncPayload`)**:
  ```json
  {
    "version": 1,
    "schemaVersion": 1,
    "metadata": {
      "schemaVersion": 1,
      "exportedAt": "2026-08-24T02:15:00.000Z",
      "appVersion": "1.0.0",
      "clientVersion": "1.0.0",
      "sourceDevice": "Browser / Chrome",
      "itemCount": {
        "students": 2,
        "sessions": 5
      }
    },
    "data": {
      "roster": [...],
      "history": [...]
    }
  }
  ```
- **Validation & Sanitization** (`src/utils/syncValidation.ts`): Prototype pollution protection (`__proto__`, `constructor`, `prototype`), size limits (15 MB), and type checking.
- **Merge Engine** (`src/utils/syncMerge.ts`): Supports `'merge'` (combining roster and sessions by ID with timestamp-based latest updates) and `'replace'`.
- **In-Memory Fallbacks**: All storage managers (`studentRoster.ts`, `sessionHistory.ts`, `devStorage.ts`) maintain memory mirrors (`memoryRoster`, `memoryHistory`, `memoryDevNotes`) ensuring crash-free operation if LocalStorage is unavailable or throwing security exceptions.

#### Multi-Student Data Isolation
- Student profiles are assigned unique IDs (`std_${Date.now()}_${random}`).
- Session history entries explicitly record `studentId`.
- `getPastAskedQuestionIds(studentId)` filters past asked questions specifically for the active student to prevent duplicate questions while keeping student test histories strictly isolated.
- Switching students via `selectStudent(student)` or `StudentSwitcherModal` clears temporary session answers and reinitializes student-specific baseline settings.

---

### 1.4 Formula Rendering & Interactive Components

#### Question Renderer (`src/components/QuestionRenderer.tsx`)
Renders questions based on `Question['type']`:
1. **Input Question (`type: 'input'`)**: Numeric / algebraic input field with auto-focus helper (`src/utils/focusHelper.ts`) and submit on enter.
2. **Multiple-Choice Question (`type: 'multiple-choice'`)**: Grid of option buttons with deterministic randomized shuffle (`shuffleArray`).
3. **Drag-and-Drop / Click Sorting (`type: 'drag-sort'`)** (`src/components/DragSortQuestion.tsx`): HTML5 Drag & Drop as well as click/tap-to-swap item reordering.
4. **Interactive Matching (`type: 'matching'`)** (`src/components/MatchingQuestion.tsx`): Dual-column click-to-pair associative matching with visual lines and remove actions.
5. **Fraction Pie Question (`type: 'fraction-pie'`)** (`src/components/FractionPieQuestion.tsx`): Interactive SVG pie chart with clickable slices calculating numerator/denominator fractions.

#### Math, Geometry & Interactive Lab Components
- **Floating Calculator** (`src/components/FloatingCalculator.tsx`): Accessible floating button and modal panel supporting 4 basic arithmetic operations, decimal point handling, zero-division error display (`Fehler`), and auto-reset when the question changes.
- **Geometry Diagram** (`src/components/GeometryDiagram.tsx`): Dynamic SVG renderer supporting 7 shapes (`right-triangle`, `triangle`, `circle`, `rectangle`, `parallelogram`, `trapezoid`, `cube`) with dimension labeling extracted from question metadata.
- **Concept Labs** (`src/components/lab/`):
  - `VirtualAbacusLab.tsx`: Interactive multi-row Soroban/Decimal abacus (1 to $10^5$) with interactive bead sliding, value calculation, and quiz challenge mode.
  - `BaseNExplorerLab.tsx`: Interactive radix explorer (Base-2 to Base-16) with binary bit toggles and decimal/hex/octal live conversion.
  - `LinguisticNumbersLab.tsx`: German vs. English number formation breakdown (tens-first vs units-first inversion) and cyclic weekday clock calculator.
- **Speech Synthesis (TTS)** (`src/utils/tts.ts`): Web Speech API integration (`window.speechSynthesis`) with German (`de-DE`) and English (`en-US`) voice narration for reading passages and question prompts.

---

## 2. Logic Chain

1. **Routing to View Mapping**: Inspection of `src/App.tsx` and `src/components/Layout.tsx` directly verified the complete list of 12 routes and showed how user navigation flows between diagnostic steps.
2. **Session Workflow**: Tracing navigation from `Home.tsx` $\rightarrow$ `ModuleWarmup.tsx` $\rightarrow$ `ModuleCognition.tsx` $\rightarrow$ `LevelProposal.tsx` $\rightarrow$ `ModuleMath.tsx` $\rightarrow$ `MiniGameIntermission.tsx` $\rightarrow$ `ModuleEnglish.tsx` $\rightarrow$ `Dashboard.tsx` confirmed the entire multi-stage diagnostic pipeline.
3. **Timer Fast-Forward & Expire Mechanism**: Observing the `window.addEventListener('dev:timer-fast-forward')` and `window.addEventListener('dev:timer-expire')` hooks in `ModuleMath.tsx` (lines 74–103) and `ModuleEnglish.tsx` (lines 70–99) confirmed that Playwright E2E and DevWidget can deterministically trigger fast-forwards and immediate expirations via standard `window.dispatchEvent(new CustomEvent(...))`.
4. **Data Isolation & Persistence**: Examining `studentRoster.ts`, `sessionHistory.ts`, and `syncValidation.ts` verified that each student has a dedicated ID, session history is filtered by `studentId`, and LocalStorage corruption is safely caught.
5. **Interactive UI Components**: Reviewing `QuestionRenderer.tsx`, `FloatingCalculator.tsx`, `DragSortQuestion.tsx`, `MatchingQuestion.tsx`, `FractionPieQuestion.tsx`, and `VirtualAbacusLab.tsx` verified the exact DOM structures, data-testids, and user interaction mechanics required for automated browser testing.

---

## 3. Caveats

- **No external KaTeX library dependency**: Formulas and mathematical expressions are rendered using native semantic HTML (`<sup>`, `<sub>`, `<span>`), LaTeX-style symbols in typography, and SVG diagrams rather than a heavy third-party KaTeX parser. All formula elements are standard DOM nodes that can be verified directly via text content or SVG selectors.
- **Node.js test environment vs. Real Browser**: In headless Node Vitest environments, `localStorage` and `SpeechSynthesis` are polyfilled/mocked. In real Playwright browser tests, standard Chromium `window.localStorage` and Web Audio API are used.

---

## 4. Conclusion

The application architecture is fully surveyed and well-structured for end-to-end browser test automation and an autonomous test agent:
- All 12 routes are cleanly defined and render without backend dependencies.
- State management (`TestSessionContext`) reliably synchronizes with LocalStorage key `diagnosticSession`.
- Multi-student isolation is enforced via unique `studentId` fields in `StudentProfile` and `TestSessionRecord`.
- Timer controls (`dev:timer-fast-forward`, `dev:timer-expire`) are already wired to `window` custom events, enabling high-speed deterministic E2E test execution.
- Developer Workbench (`/dev`) already contains modular tabs (`FeatureMatrixTab`, `IssueHubTab`, `QuestionCatalogTab`, `SessionSimulatorTab`, `UxSandboxTab`), ready for the integration of the planned "🤖 Test Agent" tab.

---

## 5. Verification Method

To independently verify this survey:
1. **Vitest Unit & Integration Test Suite**:
   ```bash
   npm run test
   ```
   *Expected*: 82 test files and 1,013 tests pass cleanly with 0 failures.
2. **Linter Gate**:
   ```bash
   npm run lint
   ```
   *Expected*: 0 errors.
3. **Production Build**:
   ```bash
   npm run build
   ```
   *Expected*: Vite builds `dist/` bundle cleanly without TypeScript or bundler errors.
4. **Codebase Inspection**:
   Inspect `src/App.tsx`, `src/context/TestSessionContext.tsx`, `src/utils/studentRoster.ts`, `src/utils/syncExportImport.ts`, `src/components/FloatingCalculator.tsx`, and `src/components/dev/tabs/FeatureMatrixTab.tsx`.
