# DISPATCH

## 2026-08-23T20:37:35Z
You are Worker M4 for the Nachhilfe Test Dashboard Developer Workbench project.
Your working directory is .agents/worker_m4.
Read /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/ORIGINAL_REQUEST.md, /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/PROJECT.md, and the M3 handoff at /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/.agents/worker_m3/handoff.md.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Scope & Task for Milestone M4:
1. Update \`src/App.tsx\`:
   - Import \`DevWorkbench\` from \`./views/DevWorkbench\` (or lazy/direct import).
   - Add \`<Route path="dev" element={<DevWorkbench />} />\` inside \`<Route path="/" element={<Layout />}>\`.
2. Update \`src/components/Layout.tsx\`:
   - Import \`DevWidget\` from \`./dev/DevWidget\`.
   - Add a navigation button/link to \`/dev\` ("🛠️ Dev") in the top navigation header with active path highlight.
   - Render \`<DevWidget />\` at the bottom of \`Layout.tsx\` so the floating developer widget and global shortcuts (\`Ctrl+Shift+D\` / \`Cmd+Shift+D\`) are available across all application routes.
3. Timer Event Bridge in \`src/hooks/useQuestionTimer.ts\` / test modules:
   - Ensure \`useQuestionTimer.ts\` (and/or \`ModuleMath.tsx\`, \`ModuleEnglish.tsx\`, \`AbTestPage.tsx\`) listens for window custom events \`dev:timer-fast-forward\` (advances elapsed time by e.detail.seconds or fast forwards) and \`dev:timer-expire\` (sets elapsed time to time limit or sets moduleTimeUp).
   - Clean up event listeners on unmount.
4. Update \`AGENTS.md\`:
   - Update \`AGENTS.md\` to document the Developer Mode and Developer Workbench (\`/dev\`).
   - Mandate that any new feature, mode, or diagnostic tool must register an interactive \`FeatureTestCase\` in \`src/data/devFeatureTestCases.ts\` with steps, acceptance criteria, and state preset.
   - Reiterate the mandatory quality gate: \`npm run test\` (100% clean pass rate), \`npm run lint\` (0 errors), \`npm run build\` (successful compilation).
5. Create comprehensive unit/integration test suite \`src/tests/devM4Integration.test.tsx\`:
   - Tests \`/dev\` route rendering inside App routing.
   - Tests navigation header link to \`/dev\` in Layout.
   - Tests \`DevWidget\` rendering inside Layout.
   - Tests timer event listener dispatch (\`dev:timer-fast-forward\`, \`dev:timer-expire\`) modifying timer state in \`useQuestionTimer\`.
   - Tests \`AGENTS.md\` contains the mandatory developer mode & feature test case rules.
6. Run and verify:
   - \`npm run test\` (must pass 100% of tests cleanly, zero regressions)
   - \`npm run lint\` (0 errors)
   - \`npm run build\` (successful compilation)
7. Write your report to \`.agents/worker_m4/handoff.md\` and report back.
