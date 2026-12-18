## 2026-08-23T20:05:41Z

You are Worker M1 for the Nachhilfe Test Dashboard Developer Workbench project.
Your working directory is .agents/worker_m1.
Read /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/ORIGINAL_REQUEST.md and /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/PROJECT.md.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Scope & Task for Milestone M1:
1. Create `src/types/dev.ts`:
   - Declare `DevNoteCategory` ('bug' | 'feature' | 'ux' | 'question_content' | 'performance' | 'general').
   - Declare `DevNotePriority` ('low' | 'medium' | 'high' | 'critical').
   - Declare `DevNoteStatus` ('open' | 'in_progress' | 'resolved' | 'archived').
   - Declare `DevNote` interface (id, title, description, category, priority, status, createdAt, updatedAt, route, component?, domSelector?, snapshotDataUrl?, questionMetadata?, context?).
   - Declare `FeatureTestStatus` ('untested' | 'passed' | 'failed' | 'needs_revision').
   - Declare `FeatureTestCase` interface (id, title, description, date, version, category, targetRoute, targetComponent, statePreset?, interactiveSteps, acceptanceCriteria, status).
2. Create `src/utils/devStorage.ts`:
   - Persistent LocalStorage keys: `nachhilfe_dev_notes_v1` and `nachhilfe_dev_feature_tests_v1`.
   - Implement storage availability check (`isStorageAvailable`) with in-memory fallback arrays (`memoryDevNotes`, `memoryFeatureStatuses`) for headless test runs.
   - Implement CRUD for notes: `getDevNotes()`, `getDevNoteById(id)`, `saveDevNote(noteData)`, `updateDevNote(id, updates)`, `deleteDevNote(id)`, `clearDevNotes()`.
   - Implement feature test case status persistence: `getFeatureTestStatuses()`, `getFeatureTestStatus(testCaseId)`, `saveFeatureTestStatus(testCaseId, status)`, `clearFeatureTestStatuses()`.
   - Implement backup export/import: `exportDevDataJson()`, `importDevDataJson(jsonString)`.
3. Create `src/utils/devPromptGenerator.ts`:
   - Implement `generateAntigravityPrompt(note: DevNote): string`: Generates reproduction-ready Markdown prompt formatted for Antigravity AI, including metadata, route, component, question context, error description, suggested investigation files, and test commands (`npm run test`, `npm run lint`).
   - Implement `generateFeatureFailurePrompt(testCase: FeatureTestCase, failedCriteria: string[], additionalNotes?: string): string`: Formats a structured failure report with reproduction steps, failed criteria, target component, and fix guidance for Antigravity.
   - Implement `generateBatchMarkdownReport(notes: DevNote[], testCases?: FeatureTestCase[]): string`: Formats a full QA report in Markdown suitable for sharing or saving.
4. Create `src/data/devFeatureTestCases.ts`:
   - Export an array `DEV_FEATURE_TEST_CASES: FeatureTestCase[]` with at least 8 rich test cases across categories (`accessibility`, `diagnostic`, `labs`, `practice`, `sync`, `dev_workbench`, `gamification`):
     - `FT-ND-01`: "Direkt & Reizarm Mode Verification" (targetRoute: `'/math'`, targetComponent: `'QuestionRenderer'`)
     - `FT-AB-01`: "A/B Diagnostic Test Blind Interleaving" (targetRoute: `'/ab-test'`, targetComponent: `'AbTestPage'`)
     - `FT-LAB-01`: "Concept Lab Base-N Explorer" (targetRoute: `'/lab'`, targetComponent: `'ConceptLabPage'`)
     - `FT-PRAC-01`: "Practice Sheet Generator" (targetRoute: `'/practice'`, targetComponent: `'PracticeView'`)
     - `FT-SYNC-01`: "JSON Backup Export & Import" (targetRoute: `'/dashboard'`, targetComponent: `'SyncBackupModal'`)
     - `FT-DEV-01`: "Developer Mode Widget & Shortcut" (targetRoute: `'/dev'`, targetComponent: `'DevWidget'`)
     - `FT-GAME-01`: "Avatar Customization & Mascot Tips" (targetRoute: `'/dashboard'`, targetComponent: `'AvatarCustomizerModal'`)
     - `FT-TIME-01`: "Pause Pool & Question Timer Dynamics" (targetRoute: `'/math'`, targetComponent: `'useQuestionTimer'`)
   - Export helper `getFeatureTestCaseById(id: string): FeatureTestCase | undefined`.
   - Export helper `getAllFeatureTestCases(): FeatureTestCase[]`.
5. Create comprehensive unit tests:
   - `src/tests/devStorage.test.ts`: test note CRUD, ID generation, date formatting, in-memory fallback, export/import JSON parsing and error cases.
   - `src/tests/devPromptGenerator.test.ts`: test prompt generation for notes with/without snapshots, question metadata, feature failure reports, batch markdown reports.
   - `src/tests/devFeatureTestCases.test.ts`: test all test cases have valid IDs, non-empty steps, valid routes, acceptance criteria, and helper lookups.
6. Verify your implementation by running:
   - `npm run test` (must pass 100% of tests cleanly, zero failures)
   - `npm run lint` (0 errors)
   - `npm run build` (successful compilation)
7. Write your report to `.agents/worker_m1/handoff.md` and report back.
