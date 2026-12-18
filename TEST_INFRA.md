# E2E Test Infra: NachhilfeTest Developer Mode & Dev Workbench (/dev)

## Test Philosophy
- **Requirement-Driven & Opaque-Box**: Tests are derived directly from user requirements (`ORIGINAL_REQUEST.md`) and verify end-user behavior (Dev widget, element inspection, snapshot logging, workbench tabs, feature test matrix, session state simulation, prompt generation) without coupling to private implementation internals.
- **Methodology**: 4-Tier Test Matrix combining Category-Partition, Boundary Value Analysis, Pairwise Combinations, and Real-World Developer Workload Scenarios.

---

## Feature Inventory & Test Mapping
| # | Feature | Requirement Source | Tier 1 (Happy Path) | Tier 2 (Boundary & Error) | Tier 3 (Cross-Feature) | Tier 4 (Real-World) |
|---|---------|-------------------|:-------------------:|:-------------------------:|:----------------------:|:-------------------:|
| F1 | Dev Storage & Types Engine | ORIGINAL_REQUEST §R3, §R4 | 5 | 5 | ✓ | ✓ |
| F2 | Antigravity AI Prompt Generator | ORIGINAL_REQUEST §R4 | 5 | 5 | ✓ | ✓ |
| F3 | Feature Test Cases Registry | ORIGINAL_REQUEST §R3 | 5 | 5 | ✓ | ✓ |
| F4 | Global Dev Floating Widget | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F5 | Global Keyboard Shortcuts | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F6 | DOM Crosshair Element Inspector | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F7 | Visual Snapshot & Clipboard Paste | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F8 | Dev Workbench Tab 1: Feature Matrix | ORIGINAL_REQUEST §R2.1 | 5 | 5 | ✓ | ✓ |
| F9 | Dev Workbench Tab 2: Issue Hub | ORIGINAL_REQUEST §R2.2 | 5 | 5 | ✓ | ✓ |
| F10 | Dev Workbench Tab 3: Question Sandbox | ORIGINAL_REQUEST §R2.3 | 5 | 5 | ✓ | ✓ |
| F11 | Dev Workbench Tab 4: Session Simulator | ORIGINAL_REQUEST §R2.4 | 5 | 5 | ✓ | ✓ |
| F12 | Dev Workbench Tab 5: Modals & Minigames | ORIGINAL_REQUEST §R2.5 | 5 | 5 | ✓ | ✓ |
| F13 | Route & Navigation Header Integration | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ | ✓ |
| F14 | Active Timer Fast-Forward Bridge | ORIGINAL_REQUEST §R1 | 5 | 5 | ✓ | ✓ |
| F15 | Developer Guidelines Update | ORIGINAL_REQUEST §R5 | 5 | 5 | ✓ | ✓ |

---

## Test Architecture
- **Runner**: Vitest 4 with happy-dom environment (`npm run test` or `npx vitest run`).
- **Pass/Fail Semantics**: 100% test pass rate with 0 failing suites and 0 unhandled promise rejections.
- **Directory Layout**:
  - `src/tests/devStorage.test.ts`: LocalStorage persistence, CRUD, in-memory fallback, JSON export/import validation, error resilience.
  - `src/tests/devPromptGenerator.test.ts`: Markdown formatting, Antigravity AI prompt generation, feature failure reporting, batch exports.
  - `src/tests/devFeatureTestCases.test.ts`: Feature registry validation, schema conformance, step definitions, 1-click state preset integrity.
  - `src/tests/DevWidget.test.tsx`: Floating widget rendering, dragging, collapse/expand, keyboard shortcut (`Ctrl+Shift+D`), DOM crosshair element inspector, snapshot modal triggers.
  - `src/tests/DevWorkbench.test.tsx`: All 5 tabs rendering, tab navigation, search/filter, question sandbox interactive tweaking, session simulation state injection, minigame/modal launching, A11y matrix toggles.
  - `src/tests/e2eDevWorkbench.test.ts`: End-to-end user journeys (log note with snapshot -> view in Issue Hub -> copy Antigravity prompt -> launch feature test -> inject mock session -> verify dashboard).

---

## Real-World Developer Workload Scenarios (Tier 4)
| # | Scenario | Features Exercised | Complexity |
|---|----------|--------------------|------------|
| 1 | **Tutor/Dev Visual Bug Logging Workflow**: Tester presses `Ctrl+Shift+D` on `/math` during a test -> Uses Element Inspector to click a Question component -> Types note with screenshot -> Verifies note appears in Issue Hub with reproduction prompt. | F4, F5, F6, F7, F9, F2 | High |
| 2 | **Interactive Feature Verification Workflow**: Developer opens `/dev` Tab 1 -> Selects `FT-ND-01` -> Clicks "Launch Interactive Test" -> App sets preset state and navigates to target route -> Developer checks steps and marks passed/failed. | F3, F8, F1, F2, F13 | High |
| 3 | **Instant Diagnostic Dashboard Simulation**: Developer in Tab 4 injects "Struggling Student" session -> Navigates to `/dashboard` -> Verifies weak spots, low theta scores, and recommendation cards render accurately without running a full 20-min test. | F11, F1, F13 | High |
| 4 | **Question Content QA & Parameter Tweaking**: Content creator in Tab 3 filters for English Level 5 Reading Passages -> Edits question text in live editor -> Reveals answer and explanation -> Previews interactive rendering. | F10, F1 | Medium |
| 5 | **Accessibility & Minigame Stress Testing**: QA tester in Tab 5 triggers `AppleCatcher` minigame -> Toggles High Contrast and Dyslexia font -> Verifies modal and game controls remain fully playable and accessible. | F12, F15 | Medium |

---

## Coverage Thresholds
- **Tier 1 (Feature Coverage)**: ≥5 test cases per feature (15 features × 5 = ≥75 tests)
- **Tier 2 (Boundary & Error Cases)**: ≥5 test cases per feature (15 features × 5 = ≥75 tests)
- **Tier 3 (Cross-Feature Combinations)**: ≥15 interaction tests covering major pairwise combinations
- **Tier 4 (Real-World Scenarios)**: ≥5 complete developer workflow journey tests
- **Total Minimum New Test Cases**: ≥170 test cases
