## 2026-08-24T02:35:44Z

You are Worker 2 assigned to Milestones 2, 3, and 4:
- Milestone 2 (R2): Autonomous Goal-Oriented Browser Test Agent (\`scripts/test-agent.ts\`)
- Milestone 3 (R3): Developer Workbench (\`/dev\`) "🤖 Test Agent" Tab & Issue Hub Integration
- Milestone 4 (R4): Feature Test Registration & Quality Gate Verification

Your working directory is: /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/.agents/teamwork_preview_worker_m2_m3_m4

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Tasks to implement:
1. \`scripts/test-agent.ts\`:
   - Implement a full-featured autonomous test agent using Chromium automation (via Playwright API or direct browser execution).
   - Support CLI arguments:
     - \`--headed\`: Launch visible browser window.
     - \`--goal <goal_name>\`: e.g. \`golden-path\`, \`route-audit\`, \`chaos-fuzzing\`, \`a11y-matrix\`, \`all\` (default).
     - \`--report\`: Save detailed execution JSON to \`reports/test-agent-report.json\`.
   - Build a robust \`AgentStateMachine\` with states: \`IDLE\`, \`NAVIGATING\`, \`EVALUATING\`, \`INTERACTING\`, \`ASSERTING\`, \`RECOVERING\`, \`COMPLETED\`, \`ANOMALY_DETECTED\`.
   - Implement real-time anomaly interception:
     - Listen to \`page.on('console', msg => { if (msg.type() === 'error') ... })\`
     - Listen to \`page.on('pageerror', err => ... )\`
     - Automatically create \`DevNote\` records for any detected runtime / console / layout anomalies and synchronize them with \`nachhilfe_dev_notes_v1\` in \`localStorage\` / memory storage with ready-to-use Antigravity AI prompts.
   - Output structured, beautiful terminal summaries with ASCII tables and clear pass/fail status.

2. Dev Workbench Integration (\`src/views/DevWorkbench.tsx\` & \`src/components/dev/tabs/TestAgentTab.tsx\`):
   - In \`src/views/DevWorkbench.tsx\`:
     - Add \`'test-agent'\` to \`DevWorkbenchTabId\`.
     - Import \`Bot\` icon from \`lucide-react\`.
     - Add \`'test-agent'\` entry to \`TABS\` array: \`{ id: 'test-agent', label: '🤖 Test Agent', shortLabel: 'Agent', icon: Bot, description: 'Autonomous browser test agent runner, execution history & anomaly sync' }\`.
     - Render \`<TestAgentTab />\` when \`activeTab === 'test-agent'\`.
   - Create \`src/components/dev/tabs/TestAgentTab.tsx\`:
     - Test Agent Overview & Quick Run Dashboard: Scenario cards (Golden Path Diagnostic, 12-Route Full Crawl, A11y & Theme Matrix, Chaos & Input Fuzzing, Storage & Backup Sync).
     - Live / Simulated Scenario Execution: Interactive run buttons triggering scenario workflows with real-time progress bars, state indicators, and step logs.
     - Execution History & Run Inspector: Filterable history of test agent runs with pass/fail badges, duration, step counts, and timestamp.
     - Anomaly & Issue Hub Synchronization: Displays any anomalies detected during agent runs with 1-click "Sync to Issue Hub (\`DevNotes\`)" or "Copy AI Fix Prompt".
     - Trace & Screenshot Preview: Visual playback / step snapshot inspector for test runs.

3. Feature Test Registration (\`src/data/devFeatureTestCases.ts\`):
   - Register \`FT-AGENT-01\` in compliance with \`AGENTS.md\` and R4:
     - \`id: 'FT-AGENT-01'\`
     - \`title: 'Autonomous Browser Test Agent & E2E Suite'\`
     - \`description: 'Verifies autonomous browser test agent execution, Playwright E2E test suites across viewports, and Dev Workbench Test Agent tab integration with Issue Hub sync.'\`
     - \`category: 'dev_workbench'\`
     - \`targetRoute: '/dev'\`
     - \`targetComponent: 'DevWorkbench'\`
     - \`statePreset: 'none'\`
     - \`interactiveSteps\`: Detailed step-by-step verification instructions.
     - \`acceptanceCriteria\`: Specific verifiable criteria matching R1, R2, R3, R4.
     - \`status: 'untested'\` (or 'passed' after verification).

4. Verification Requirements:
   - Run \`npm run test\` (Vitest must pass 100% of test suites with 0 errors).
   - Run \`npm run lint\` (oxlint must complete with 0 errors).
   - Run \`npm run build\` (Vite build must bundle with 0 errors).
   - Run \`npm run test:e2e\` (Playwright E2E tests must pass 100%).
   - Run \`npm run test:agent\` (Autonomous test agent must run and pass cleanly).
