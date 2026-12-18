# Original User Request

## 2026-08-16T18:11:41Z

This is a single self-contained feature; keep it small and focused.

Implementierung von Modi für neurodivergente Lernende in der Nachhilfe-Testplattform. Dies umfasst einen "Direkt & Reizarm"-Modus mit sachlich-direkten mathematischen und sprachlichen Fragestellungen (ohne narrative/metaphorische Ausschmückung wie Äpfel-Kontexte), Reizreduktion (keine störenden Animationen, ruhige UI), Speicherung im Schülerprofil mit Schnellwahl vor Teststart und diskreter Kennzeichnung in Diagnostik-Reports.

Working directory: c:\Users\beeck\git\repos\NachhilfeTest
Integrity mode: development

## Requirements

### R1. Datenmodell für Fragen und Profile
- Unterstützung von `directText` (und optional `directStoryContext`) in Fragendefinitionen für sachliche, direkte Formulierungen bei Mathe- und Sprachaufgaben.
- Erweiterung des Schülerprofils um persistente Barrierefreiheits-Einstellungen (`AccessibilitySettings`) mit Presets ("Standard", "Direkt & Reizarm") und Schaltern für `directQuestions` und `reducedSensory`.

### R2. UI-Anpassungen & Reizreduktion
- Schnellwahltasten direkt vor Test- und Übungsbeginn ("Standard" vs. "Direkt & Reizarm").
- Question-Renderer zeigt bei aktivem Direkt-Modus bevorzugt `directText` an und unterdrückt rein narrative Story-Zusätze.
- Reizreduktions-Modus (`reducedSensory`): Deaktivierung von Bounces, überflüssigen Animationen und störenden visuellen Reizen.

### R3. Diskrete Diagnostik & Auswertung
- Unauffällige, dezente Erfassung im Diagnosebericht / Footer (z. B. unauffällige Kennzeichnung `[D/R]`), ohne auffällige Stigmatisierung für Dritte.

## Acceptance Criteria

### Funktionalität & UI
- [ ] Bei Auswahl des Modus "Direkt & Reizarm" werden Textaufgaben als reine Rechenaufgaben / direkte Fragen formuliert.
- [ ] Schnellauswahl vor Teststart schaltet den Modus nahtlos um.
- [ ] Reizreduktion deaktiviert ablenkende Animationen und Effekte.
- [ ] Alle bestehenden und neuen Vitest-Tests laufen zu 100% grün (`npm run test`).
- [ ] `npm run lint` bzw. Build läuft fehlerfrei durch.

## 2026-08-17T18:51:38Z

This is a single self-contained fix; keep it small and focused.

Implement a 5–10 minute Neurodiversity A/B Comparison Diagnostic Test mode in the Nachhilfe Test Dashboard that compares student comprehension and solving speed between standard narrative questions and direct & sensory-reduced ("Direkt & Reizarm") questions.

Working directory: /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard
Integrity mode: development

## Requirements

### R1. A/B Diagnostic Test Mode Configuration & Preset
Add a preset in `TestConfigurator.tsx` ("⚡ A/B Diagnose: Standard vs. Direkt & Reizarm") that configures:
- Configurable 5–10 min timer (slider / options for 5 min, 7.5 min, 10 min) with adaptive difficulty starting at the student's level.
- Subject selection (Math by default, with English or Combined options).
- `isAbModeTest: true` flag in `CustomTestConfig`.

### R2. Interleaved Blind Question Delivery
During an A/B test in `ModuleMath.tsx` and `ModuleEnglish.tsx`:
- Seamlessly alternate / randomly interleave between standard questions (with story contexts/narrative phrasing) and direct questions (clean mathematical formulas / direct phrasing).
- Execute as a blind test (do not display mode badges to the student during the test to prevent psychological bias).
- Tag each answer with `modeVariant: 'standard' | 'direct'` in `AnswerRecord`.

### R3. Comparative Analytics & Auto-Recommendation
Compute and persist A/B comparison metrics in test session state and history:
- Side-by-side comparison of Standard vs. Direkt & Reizarm: Accuracy (%), Average response time (seconds), Total attempted/correct.
- Delta metrics (accuracy gain %, speedup %).
- Dedicated `AbTestComparisonCard.tsx` component in `Dashboard.tsx` with a 1-click action: "Direkt & Reizarm Modus dauerhaft für [Schüler] aktivieren", which updates the student's profile in local storage.

### R4. Printable Diagnostic Report Integration
Add an A/B Comparison section to `DiagnosticReportPrint.tsx` displaying the comparative findings and recommendations for parents/tutors.

## Verification Resources
- Existing Vitest test suite (`npm run test` or `npx vitest run`) covering neurodivergent modes, question generation, and session history.
- Linter (`npm run lint`).

## Acceptance Criteria

### Automated Test Suite
- [ ] New unit and integration tests added in `src/tests/ab_mode_test.test.ts` verifying mode alternation, answer tagging with `modeVariant`, calculation of comparative accuracy/speed metrics, and auto-recommendation conditions.
- [ ] 100% of all test suites (`npm run test`) pass cleanly with zero regressions.
- [ ] Linter check (`npm run lint`) passes with zero errors.

### Functional Verification
- [ ] "A/B Diagnose: Standard vs. Direkt & Reizarm" preset can be selected in Test Configurator and launches the test session.
- [ ] Questions alternate between standard narrative and direct phrasing without visual badges during testing.
- [ ] Dashboard displays side-by-side accuracy and speed comparison cards with delta analysis.
- [ ] Clicking "Direkt & Reizarm Modus dauerhaft aktivieren" updates the student's profile accessibility settings.
- [ ] Printable diagnostic report includes the A/B comparison breakdown.

## 2026-08-23T20:01:11Z

Implement a comprehensive Developer Mode, Dedicated Dev Workbench (`/dev`), Visual Snapshot Feedback Logger, Antigravity AI Prompt Generator, Question Catalog Sandbox, Session State Simulator, and In-App Feature & Change Verification Suite in the Nachhilfe Test Dashboard codebase.

Working directory: /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard
Integrity mode: development

## Requirements

### R1. Global Developer Mode & Floating Dev Widget
- Provide a globally available, collapsible/draggable floating Dev Widget and a keyboard shortcut (`Ctrl+Shift+D` / `Cmd+Shift+D`) across all routes in the application.
- Include quick actions: "Log Note & Snapshot" (screen capture + DOM context), "Inspect Element" (crosshair element hover & note pinning), "Timer Controls" (fast-forward/expire timer), and a direct link to the Dev Workbench (`/dev`).
- Provide a rich `DevNoteModal` to log notes with title, markdown description, category, priority, question/component metadata, and visual snapshot (with screen capture, clipboard image paste, or preview).

### R2. Dedicated Dev Workbench (`/dev`)
- Implement a dedicated multi-tab Developer Workbench accessible at route `/dev` and linked from the main navigation header:
  1. **✨ Feature & Change Verification Matrix**: Interactive test runner for new features with 1-click launch, step checklist, pass/fail toggling, and Antigravity failure reporting.
  2. **📋 Issue Hub (Log Notes Tracker)**: Filter/search recorded notes, view screenshots, copy ready-to-use Antigravity prompts, toggle resolution status, and export/import JSON and markdown reports.
  3. **🔍 Question Catalog & Sandbox**: Search/filter all Math and English questions (levels 1–7, topics, interaction types like DragSort, Geometry, FractionPie, Matching, Multiple Choice, Input), live interactive rendering with answer reveals, live question text tweaking, and 1-click question issue logging.
  4. **⚡ Session State Simulator & Mock Generator**: 1-click injection of preset sessions (100% perfect score, struggling student, multi-module diagnostic) and custom session configurations into session history and active state for instant Dashboard, chart, and report verification.
  5. **🎮 Modals, Minigames & UX Sandbox**: Trigger any minigame (Apple Catcher, Bubble Popper, Meditative Intermission) or modal dialog (Did You Know Mascot, Avatar Customizer, Student Switcher, Merge Preview, Time Up Banner, Level Proposal) and test the Accessibility matrix (Dyslexia font, High contrast, Reduced sensory, Large text).

### R3. In-App Feature & Change Verification Suite
- Provide a structured registry of testable feature scenarios in `src/data/devFeatureTestCases.ts`.
- Each test case must define: ID, title, date/version, target route/component, state preset, interactive test steps, acceptance criteria, and status (`untested` | `passed` | `failed` | `needs_revision`).
- Clicking "Launch Interactive Test" must automatically inject the required test environment and navigate directly to the feature.
- Built-in failure prompt generator formatted for Antigravity when acceptance criteria fail.

### R4. LocalStorage Persistence & Data Utilities
- Persist notes and feature verification statuses in `localStorage` under dedicated keys (`nachhilfe_dev_notes_v1`, `nachhilfe_dev_feature_tests_v1`).
- Provide CRUD utilities, JSON export/import for backups, and Antigravity markdown prompt generators (`generateAntigravityPrompt`, `generateFeatureFailurePrompt`, `generateBatchMarkdownReport`).

### R5. Agent Guidelines & Testing Rules (`AGENTS.md`)
- Update `AGENTS.md` to document the Developer Workbench and mandate that any future feature or modification must register an interactive `FeatureTestCase` in `src/data/devFeatureTestCases.ts` and verify zero test regressions.

## Verification Resources
- Vitest test suite: `npm run test` (or `npx vitest run`)
- Oxlint linter: `npm run lint`
- Build check: `npm run build`

## Acceptance Criteria

### Automated Quality & Regression Prevention
- [ ] `npm run test` executes with 100% passing test suites (all existing 680+ tests plus new test suites for dev storage, feature cases, workbench, and widget pass cleanly).
- [ ] `npm run lint` passes with 0 errors.
- [ ] `npm run build` bundles without type errors or broken imports.

### Interactive Functionality
- [ ] Navigating to `/dev` displays all 5 tabs and allows full interactive usage.
- [ ] Clicking "Launch Interactive Test" on a Feature Test Case sets up the mock state and navigates to the target feature.
- [ ] "Copy Prompt for Antigravity" copies a structured, reproduction-ready markdown prompt containing question metadata, files to inspect, and verification commands.
- [ ] Floating Dev widget toggles with `Ctrl+Shift+D` / `Cmd+Shift+D` and allows taking notes and capturing visual snapshots across all pages.
- [ ] Session State Simulator can inject a mock test session that immediately updates `/dashboard` charts and printable diagnostic reports.


