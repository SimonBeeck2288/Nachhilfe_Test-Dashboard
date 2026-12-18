# Explorer 3 Survey Report: Test Suite, Feature Verification Matrix, Dev Storage & Prompt Generators

**Agent:** Explorer 3 (`.agents/explorer_survey_3`)  
**Target Project:** Nachhilfe Test Dashboard Developer Workbench  
**Working Directory:** `/Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard`  
**Date:** 2026-08-23  

---

## 1. Observation

### 1.1 Existing Test Suite & Tooling Analysis
- **Test Runner & Environment:**
  - Vitest `v4.1.10` configured in `vite.config.ts` (lines 8–10):
    ```ts
    test: {
      environment: 'happy-dom',
    }
    ```
  - Execution command: `npm run test` (runs `npx vitest run`).
  - Total Test Files: **61 files** passed.
  - Total Tests: **682 tests** passed cleanly in **13.01s**.
  - All tests execute synchronously or asynchronously with zero timeouts or flakiness.
- **Linter Execution:**
  - `oxlint` `v1.75.0` via `npm run lint`.
  - Execution time: **24ms** on 144 files.
  - Current status: **0 errors**, 14 warnings (chiefly fast refresh component exports and unused imports in challenger tests).
- **Build Execution:**
  - `vite build` (Vite `v8.2.0` with `@vitejs/plugin-react` `v6.0.4`) via `npm run build`.
  - Bundles cleanly in **2.16s** with 0 type errors.
- **Storage & State Patterns Observed:**
  - `src/utils/sessionHistory.ts` and `src/utils/studentRoster.ts` employ a robust storage wrapper pattern:
    - Availability probe: `isStorageAvailable(window.localStorage)` with try-catch and temporary key write/delete.
    - Graceful in-memory fallback (`memoryRoster`, `memoryHistory`) when `localStorage` is inaccessible, restricted, or in non-browser test runs.
    - Safe parsing with error logging and empty/default array returns on corrupted JSON.
    - Pure CRUD functions with ID generation (`sess_...`, `std_...`) and timestamp management (`createdAt`, `updatedAt`).
- **Existing AI Prompt Generator:**
  - `src/utils/aiPromptGenerator.ts` provides `generateGeminiPrompt(mode, context)` generating Markdown prompts for student tutoring (Socratic, personalized, practice tasks) with URLs for Gemini, ChatGPT, and HuggingChat.
- **Existing `AGENTS.md`:**
  - Lines 1–9 document the test suite at an earlier state ("96+ unit and integration tests") and define basic test rules for `@2-build`, `@3-test`, and `@4-debug`.

---

## 2. Logic Chain

### 2.1 Feature & Change Verification Matrix (`src/data/devFeatureTestCases.ts`)
1. **Core Problem:** When new features (e.g. Neurodiversity modes, A/B diagnostic tests, Concept Lab, Practice generator, Gist sync) are implemented, manual verification requires repetitive manual setup of student profiles, test configs, answers, and navigation paths.
2. **Solution Structure:**
   - Define a static registry of `FeatureTestCase` scenarios in `src/data/devFeatureTestCases.ts`.
   - Each test case provides:
     - `id`: Unique identifier (e.g. `'FT-ND-01'`, `'FT-AB-01'`, `'FT-LAB-01'`, `'FT-PRAC-01'`, `'FT-SYNC-01'`, `'FT-DEV-01'`).
     - `title`: Human-readable scenario name.
     - `description`: Detailed scenario summary.
     - `date`: ISO date or release date (e.g. `'2026-08-16'`).
     - `version`: Target version tag (e.g. `'v1.1'`, `'v2.0'`).
     - `category`: Categorization (`'accessibility' | 'diagnostic' | 'labs' | 'practice' | 'sync' | 'dev_workbench' | 'gamification'`).
     - `targetRoute`: Application route to navigate to (e.g. `'/ab-test'`, `'/lab'`, `'/practice'`, `'/dashboard'`, `'/dev'`, `'/math'`).
     - `targetComponent`: Key React component involved (e.g. `'AccessibilityModeSwitcher'`, `'AbTestComparisonCard'`, `'BaseNExplorerLab'`).
     - `statePreset`: Initial mock state (student profile, accessibility settings, test configuration, mock answers) to inject into `TestSessionContext` and `localStorage`.
     - `interactiveSteps`: Array of clear step instructions `{ stepNumber: number; instruction: string; expectedObservation: string }`.
     - `acceptanceCriteria`: Array of testable criteria items `{ id: string; text: string; completed?: boolean }`.
     - `status`: Execution state (`'untested' | 'passed' | 'failed' | 'needs_revision'`).
3. **Execution Mechanism:**
   - Clicking "Launch Interactive Test" injects the `statePreset` into `TestSessionContext` / `localStorage` and routes the user directly to `targetRoute`.
   - A floating interactive tester banner is displayed during test execution allowing the developer/tester to check off acceptance criteria and click "Mark Passed" or "Mark Failed".
   - If marked "Failed", a button "📋 Copy Antigravity Prompt" generates a structured issue report.

### 2.2 Dev LocalStorage Persistence & CRUD Utilities (`src/utils/devStorage.ts`)
1. **Storage Keys:**
   - Notes key: `nachhilfe_dev_notes_v1`
   - Feature test status overlay key: `nachhilfe_dev_feature_tests_v1`
2. **Architecture & Resiliency:**
   - Adhere to the established pattern: `isStorageAvailable`, `getStorage()`, with in-memory fallback arrays (`memoryDevNotes`, `memoryFeatureStatuses`).
   - Try-catch on JSON serialize/deserialize with fallback to empty array or default records.
3. **Data Types:**
   ```ts
   export type DevNoteCategory = 'bug' | 'feature' | 'ux' | 'question_content' | 'performance' | 'general';
   export type DevNotePriority = 'low' | 'medium' | 'high' | 'critical';
   export type DevNoteStatus = 'open' | 'in_progress' | 'resolved' | 'archived';

   export interface DevNote {
     id: string;
     title: string;
     description: string;
     category: DevNoteCategory;
     priority: DevNotePriority;
     status: DevNoteStatus;
     createdAt: string;
     updatedAt: string;
     route: string;
     component?: string;
     questionMetadata?: {
       questionId?: string;
       subject?: 'math' | 'english' | 'cognition';
       topic?: string;
       level?: number;
       questionText?: string;
       userAnswer?: string;
       correctAnswer?: string | string[];
     };
     domContext?: {
       selector?: string;
       tagName?: string;
       elementText?: string;
       rect?: { top: number; left: number; width: number; height: number };
     };
     visualSnapshot?: string; // Base64 data URL or thumbnail
     tags?: string[];
     resolutionNotes?: string;
   }

   export interface FeatureTestRecord {
     testCaseId: string;
     status: 'untested' | 'passed' | 'failed' | 'needs_revision';
     lastTestedAt: string;
     completedCriteria: string[];
     failureNotes?: string;
     testedBy?: string;
   }
   ```
4. **CRUD Functions:**
   - Notes: `getDevNotes()`, `getDevNoteById(id)`, `saveDevNote(noteData)`, `updateDevNote(id, updates)`, `deleteDevNote(id)`, `clearDevNotes()`.
   - Feature Test Statuses: `getFeatureTestStatuses()`, `saveFeatureTestStatus(id, status, completedCriteria, notes)`, `resetFeatureTestStatuses()`, `getAllFeatureTestCases()`.
   - JSON Export/Import: `exportDevDataAsJson()`, `downloadDevDataBackup(filename?)`, `importDevDataFromJson(jsonString, mode)`.

### 2.3 Antigravity Markdown Prompt Generators (`src/utils/antigravityPromptGenerator.ts`)
1. **`generateAntigravityPrompt(note: DevNote, systemContext?: DevPromptContext): string`**
   - Formats a single dev note into a reproduction-ready Antigravity task description with headers, code blocks, DOM context, visual snapshot reference, and exact verification commands.
2. **`generateFeatureFailurePrompt(testCase: FeatureTestCase, failedCriteria: string[], failureNotes?: string): string`**
   - Specifically formats a failure prompt when acceptance criteria fail in the Feature Matrix, listing failed criteria, injected state preset, reproduction steps, target component paths, and verification commands.
3. **`generateBatchMarkdownReport(notes: DevNote[], filter?: DevNotesFilter): string`**
   - Generates a comprehensive markdown summary report with summary tables (Open, In Progress, Resolved, Critical), breakdown by category, and full issue backlog for sprint handoffs or CI/CD documentation.

### 2.4 AGENTS.md Update Requirements
1. Update test suite metrics (from 96+ tests to 680+ tests across 61 files).
2. Document the Developer Workbench (`/dev`) and global floating widget shortcut (`Ctrl+Shift+D` / `Cmd+Shift+D`).
3. Mandate the **Feature Test Registration Rule**:
   - Every new feature, UI mode, or diagnostic flow must register a `FeatureTestCase` in `src/data/devFeatureTestCases.ts`.
4. Mandate the **Zero Regression Verification Rule**:
   - `npm run test` (100% passing tests), `npm run lint` (0 errors), `npm run build` (clean bundle).
5. Specify role guidelines for `@1-plan`, `@2-build`, `@3-test`, and `@4-debug`.

---

## 3. Caveats
1. **LocalStorage Quota Limits:** Screen capture data URLs can be 500KB–2MB. Storing multiple uncompressed images in LocalStorage could hit the 5MB domain quota.
   - *Mitigation:* Visual snapshots should be compressed (JPEG / WebP with 0.6 quality, max dimensions 800x600) or offer clipboard image copy / file download fallback.
2. **Happy-DOM Headless Environment:**
   - In headless unit tests, `window.localStorage` may trigger node experimental warnings or lack full browser APIs (e.g. `navigator.clipboard.writeText`, `canvas.toDataURL`).
   - *Mitigation:* Ensure all utilities use safe environment checks (`typeof window !== 'undefined'`, in-memory fallbacks, mocked clipboard/canvas APIs in tests).
3. **Dynamic vs. Static Feature Test Cases:**
   - User edits to feature test case statuses should be stored as overrides in `nachhilfe_dev_feature_tests_v1` without mutating the base definitions in `src/data/devFeatureTestCases.ts`.

---

## 4. Conclusion & Technical Blueprint

### 4.1 Recommended File Structure
```
src/
├── types/
│   └── dev.ts                        # DevNote, FeatureTestCase, FeatureTestStatus, etc.
├── data/
│   └── devFeatureTestCases.ts        # Predefined feature test scenarios
├── utils/
│   ├── devStorage.ts                 # LocalStorage persistence, CRUD, JSON export/import
│   ├── devStorage.test.ts            # Unit tests for devStorage CRUD & export/import
│   ├── antigravityPromptGenerator.ts # Markdown prompt & report generators
│   └── antigravityPromptGenerator.test.ts # Unit tests for prompt generators
├── components/
│   ├── dev/
│   │   ├── DevFloatingWidget.tsx     # Global floating draggable button & quick note trigger
│   │   ├── DevNoteModal.tsx          # Rich modal for taking notes with screenshot & DOM inspection
│   │   ├── FeatureVerificationMatrix.tsx # Tab 1: Interactive feature test runner
│   │   ├── IssueHub.tsx              # Tab 2: Notes tracker & export/import
│   │   ├── QuestionCatalogSandbox.tsx# Tab 3: Search/filter/inspect question bank
│   │   ├── SessionStateSimulator.tsx # Tab 4: Mock state injector (perfect, struggling, etc.)
│   │   └── ModalsUxSandbox.tsx       # Tab 5: Minigames & modal previewer
│   └── Layout.tsx                    # Updated with global DevFloatingWidget and /dev header link
├── pages/
│   └── DevWorkbenchPage.tsx          # Multi-tab container at /dev
└── tests/
    ├── dev_feature_matrix.test.tsx   # Integration test for feature test cases & state injection
    ├── dev_widget.test.tsx           # Integration test for shortcut & floating widget
    └── dev_workbench.test.tsx        # Integration test for multi-tab workbench
```

### 4.2 Predefined Feature Test Cases for `devFeatureTestCases.ts`
1. **`FT-ND-01`**: Neurodivergent "Direkt & Reizarm" Mode (Direct phrasing, reduced sensory animations, `[D/R]` badge).
2. **`FT-AB-01`**: A/B Diagnostic Test Mode (5–10 min timer, blind alternation, comparative metrics card, 1-click setting save).
3. **`FT-LAB-01`**: Interactive Concept Lab (Base-N explorer, linguistic numbers, virtual abacus).
4. **`FT-PRAC-01`**: Practice Generator & Printable Worksheets (Topic filters, dynamic generation, printable layout).
5. **`FT-SYNC-01`**: Gist Sync & JSON Backup (Import/export, merge conflict resolution).
6. **`FT-DEV-01`**: Developer Workbench & Visual Snapshot Logger (Global shortcut, note logger, Antigravity prompts, state simulation).

---

## 5. Verification Method

### 5.1 Automated Command Suite
```bash
# 1. Run all unit and integration tests (Vitest)
npm run test

# 2. Run fast linter (Oxlint)
npm run lint

# 3. Run production build check (Vite)
npm run build
```

### 5.2 Specific Test Cases to Verify
1. `src/utils/devStorage.test.ts`:
   - Verify `saveDevNote`, `getDevNotes`, `updateDevNote`, `deleteDevNote` operate properly in localStorage and memory fallback.
   - Verify corrupted JSON in localStorage returns empty list without throwing.
   - Verify `exportDevDataAsJson` and `importDevDataFromJson` roundtrip data accurately.
2. `src/utils/antigravityPromptGenerator.test.ts`:
   - Verify `generateAntigravityPrompt` produces valid Markdown with all note fields, question metadata, and test verification commands.
   - Verify `generateFeatureFailurePrompt` details failed acceptance criteria and state preset.
   - Verify `generateBatchMarkdownReport` computes category and status totals correctly.
3. `src/tests/dev_workbench.test.tsx`:
   - Verify tab navigation between Feature Matrix, Issue Hub, Question Sandbox, Session Simulator, and UX Sandbox.
   - Verify clicking "Launch Interactive Test" sets `TestSessionContext` state and navigates.

### 5.3 Invalidation Conditions
- Any failure in the existing 682 tests.
- Any oxlint syntax or lint error.
- Any build or bundling failure in `vite build`.
- LocalStorage errors throwing unhandled exceptions in non-browser or private browsing environments.
