# Original User Request

## 2026-08-24T02:12:56Z

Build a real-browser test agent and Playwright E2E testing suite for the diagnostic tutoring web application, supporting multi-student golden path workflows, full-app route audits, a11y/visual regression verification, chaos/adversarial input fuzzing, and interactive Developer Workbench (/dev) integration.

Working directory: /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard
Integrity mode: development

## Requirements

### R1. Deterministic Playwright E2E Test Suite
Implement Playwright browser tests covering:
- **Golden Path Multi-Student Flow**: Student profile setup → Module 1 test → dynamic timer fast-forward / expiration → break minigame → Module 2 → score evaluation dashboard → student switch → second independent diagnostic session with data isolation check.
- **Full-App Route & Layout Audit**: Crawl all application routes (`/`, `/test`, `/dashboard`, `/analytics`, `/concept-lab`, `/history`, `/dev`, `/settings`) across desktop, tablet, and mobile viewports verifying zero console errors, zero broken layouts, and valid KaTeX formula rendering.
- **Accessibility & Visual Mode Matrix**: Real browser validation of Dyslexia Font, High Contrast, Large Text, and Dark Mode themes.
- **Chaos & Adversarial Fuzzing**: Stress test numeric/formula inputs, calculator operations (scientific, edge cases, zero division), rapid button multi-clicks, and browser back/forward history navigation during active sessions.
- **Persistence & Sync Resilience**: LocalStorage integrity, JSON backup export/import verification, and offline state retention across hard page reloads.

### R2. Autonomous Goal-Oriented Browser Test Agent
Create a standalone script (`scripts/test-agent.ts`) that runs a real Chromium browser instance (headed or headless) with an intelligent state-machine driver to autonomously explore the app, execute natural language / sequence goals (e.g. "create student -> complete math test -> export backup"), validate UI state transitions, and detect anomalies.

### R3. Developer Workbench (`/dev`) Integration
Add a dedicated "🤖 Test Agent" tab in `DevWorkbench.tsx` allowing developers to inspect past test runs, launch test scenarios, view test traces/recordings, and automatically sync detected UI/runtime anomalies into the Dev Workbench **Issue Hub** (`devNotes.ts`) with ready-to-use reproduction prompts.

### R4. Quality Gate & Feature Test Registration
Register the new capability as a feature test case in `src/data/devFeatureTestCases.ts` in compliance with `AGENTS.md`. Ensure all existing Vitest test suites, oxlint linter, and Vite production builds pass with 100% success and 0 errors.

## Acceptance Criteria

### Automated Verification
- [ ] `npm run test` passes with 100% of test suites and 0 regressions.
- [ ] `npm run lint` completes with 0 errors.
- [ ] `npm run build` bundles cleanly with 0 TypeScript or Vite compilation errors.
- [ ] `npx playwright test` (or `npm run test:e2e`) runs all E2E test suites in headless Chromium and passes 100%.
- [ ] `npm run test:agent` executes the autonomous agent flow and completes successfully.

### Functional Verification
- [ ] Running in headed mode (`npm run test:e2e:headed`) displays a visible Chromium browser window executing test actions.
- [ ] Switching between students retains isolated diagnostic records and accurate grade analytics.
- [ ] Navigating to `/dev` displays the "🤖 Test Agent" tab with full test suite management controls and Issue Hub integration.
