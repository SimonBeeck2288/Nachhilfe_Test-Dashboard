# Project: Playwright E2E Test Suite & Autonomous Browser Test Agent

## Architecture
- **Framework & Core**: React 19, TypeScript, Vite 8, React Router DOM 7, Lucide Icons.
- **Test Infrastructure**:
  - Unit/Component Testing: Vitest with `happy-dom` (`src/**/*.test.{ts,tsx}`).
  - E2E Browser Testing: Playwright (`@playwright/test`) running real Chromium instances across desktop, tablet, and mobile profiles (`e2e/*.spec.ts`).
  - Autonomous Test Agent: Node/TypeScript CLI (`scripts/test-agent.ts` executed via `tsx`) utilizing Chromium browser automation with a goal-driven state machine.
- **Data Flow & State Isolation**:
  - Global State: `TestSessionContext` managing student session, diagnostic progress, and adaptive algorithms.
  - Persistence: `localStorage` keys (`diagnostic_student_roster`, `diagnostic_session_history`, `nachhilfe_dev_notes_v1`, `nachhilfe_dev_feature_tests_v1`, `diagnosticSession`).
  - Event Channels: `window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 60 } }))` and `window.dispatchEvent(new CustomEvent('dev:timer-expire'))`.
- **Developer Workbench Integration**:
  - Route `/dev` (`src/views/DevWorkbench.tsx`) containing modular tab architecture.
  - New Tab: "🤖 Test Agent" (`src/components/dev/tabs/TestAgentTab.tsx`) connected to test runner status, agent run reports, and automatic `DevNote` issue logging into Issue Hub.

## Feature Inventory
| # | Feature | Description | Milestone | Source |
|---|---------|-------------|-----------|--------|
| 1 | Test Infra & Config Setup | Install `@playwright/test`, `tsx`, configure `playwright.config.ts` and `package.json` scripts | M1 | ORIGINAL_REQUEST §R1 |
| 2 | Golden Path Multi-Student Flow | Student profile setup → Module 1 → timer fast-forward / expire → break minigame → Module 2 → score dashboard → student switch → second session with data isolation | M1 | ORIGINAL_REQUEST §R1 |
| 3 | Full-App Route & Layout Audit | Crawl all 12 routes across desktop, tablet, mobile viewports verifying zero console errors, zero broken layouts, valid DOM/formula rendering | M1 | ORIGINAL_REQUEST §R1 |
| 4 | Accessibility & Visual Mode Matrix | Real browser validation of Dyslexia font (`font-dyslexic`), High contrast (`theme-high-contrast`), Large text (`text-scale-large`), and reduced sensory modes | M1 | ORIGINAL_REQUEST §R1 |
| 5 | Chaos & Adversarial Fuzzing | Stress test numeric/formula inputs, calculator operations (scientific, edge cases, zero division `Fehler`), rapid button clicks, and browser navigation | M1 | ORIGINAL_REQUEST §R1 |
| 6 | Persistence & Sync Resilience | LocalStorage integrity, JSON backup export/import verification, and offline state retention across reloads | M1 | ORIGINAL_REQUEST §R1 |
| 7 | Autonomous Test Agent CLI | Standalone `scripts/test-agent.ts` with goal-oriented state machine driver executing natural language / sequence goals | M2 | ORIGINAL_REQUEST §R2 |
| 8 | Anomaly Detection & Issue Hub Sync | Real-time interception of browser console errors / page errors / failed transitions, auto-generating `DevNote` records with AI reproduction prompts | M2 | ORIGINAL_REQUEST §R2, §R3 |
| 9 | DevWorkbench Test Agent Tab | Dedicated "🤖 Test Agent" tab in `DevWorkbench.tsx` (`TestAgentTab.tsx`) with scenario triggers, run logs, trace inspection, and Issue Hub sync | M3 | ORIGINAL_REQUEST §R3 |
| 10 | Feature Test Registration | Register `FT-AGENT-01` in `src/data/devFeatureTestCases.ts` with interactive steps and acceptance criteria | M4 | ORIGINAL_REQUEST §R4, AGENTS.md |
| 11 | Quality Gate & Vitest/Lint/Build Compliance | 100% pass on `npm run test`, `npm run lint`, `npm run build`, `npm run test:e2e`, and `npm run test:agent` | M4 | ORIGINAL_REQUEST §AC, AGENTS.md |
| 12 | Dual-Track Adversarial & Tier 1-5 Verification | Multi-tier test verification, boundary stress tests, challenger oracle validation, and forensic integrity audit | M5 | Project Orchestration Policy |

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | M1: Playwright Test Infra & E2E Test Suite | Install `@playwright/test`, `tsx`, configure `playwright.config.ts`, `vite.config.ts`, and create all E2E specs in `e2e/` | none | DONE |
| 2 | M2: Autonomous Browser Test Agent | Implement `scripts/test-agent.ts` with state machine, goal execution, anomaly logger, and CLI runner | M1 | DONE |
| 3 | M3: DevWorkbench Test Agent Tab & Issue Hub | Implement `TestAgentTab.tsx` in `/dev`, tab switching in `DevWorkbench.tsx`, and sync with `devStorage.ts` | M2 | DONE |
| 4 | M4: Feature Test Registration & Quality Gates | Register `FT-AGENT-01` in `devFeatureTestCases.ts`, verify full test/lint/build/e2e/agent pipeline | M3 | DONE |
| 5 | M5: Final E2E Suite & Adversarial Audit | Execute full automated verification, challenger validation, and forensic integrity audit | M4 | DONE |

## Interface Contracts

### 1. Window Custom Events (Timer Control)
- **Fast Forward**: `window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: number } }))`
  - Handled in `ModuleMath.tsx`, `ModuleEnglish.tsx`, `AbTestPage.tsx`. Advances timer by `seconds` (default 60).
- **Expire**: `window.dispatchEvent(new CustomEvent('dev:timer-expire'))`
  - Handled in `ModuleMath.tsx`, `ModuleEnglish.tsx`. Instantly triggers time-up modal/transition.

### 2. DevNote Storage & AI Prompt Sync (`src/types/dev.ts` & `src/utils/devStorage.ts`)
- **Key**: `nachhilfe_dev_notes_v1`
- **Schema**:
  ```ts
  interface DevNote {
    id: string;
    title: string;
    description: string;
    category: 'bug' | 'feature' | 'ux' | 'question_content' | 'performance' | 'general';
    priority: 'low' | 'medium' | 'high' | 'critical';
    status: 'open' | 'in_progress' | 'resolved' | 'archived';
    createdAt: string;
    updatedAt: string;
    route?: string;
    component?: string;
    domSelector?: string;
    snapshotDataUrl?: string;
    context?: {
      userAgent?: string;
      viewport?: { width: number; height: number };
      studentName?: string;
      activeSessionId?: string;
      stackTrace?: string;
    };
  }
  ```
- **Sync Method**: `saveDevNote(note: Omit<DevNote, 'id' | 'createdAt' | 'updatedAt'>): DevNote`

### 3. Feature Test Case Registration (`src/data/devFeatureTestCases.ts`)
- **Schema**:
  ```ts
  interface FeatureTestCase {
    id: string; // e.g. 'FT-AGENT-01'
    title: string;
    description: string;
    date: string;
    version: string;
    category: 'accessibility' | 'diagnostic' | 'labs' | 'practice' | 'sync' | 'dev_workbench' | 'gamification';
    targetRoute: string;
    targetComponent: string;
    statePreset: 'none' | 'perfect_student' | 'struggling_student' | 'ab_diagnostic' | 'multi_module';
    interactiveSteps: Array<{ stepNumber: number; instruction: string; expectedObservation: string }>;
    acceptanceCriteria: Array<{ id: string; description: string; verified: boolean }>;
    status: 'untested' | 'passed' | 'failed';
  }
  ```

### 4. NPM Command Interface
- `npm run test`: Vitest unit/component tests (`npx vitest run`)
- `npm run lint`: oxlint linter (`oxlint`)
- `npm run build`: Vite production bundle (`vite build`)
- `npm run test:e2e`: Playwright headless browser E2E test execution (`playwright test`)
- `npm run test:e2e:headed`: Playwright headed browser E2E test execution (`playwright test --headed`)
- `npm run test:agent`: Standalone Autonomous Test Agent execution (`tsx scripts/test-agent.ts`)

## Code Layout
- `e2e/`:
  - `golden-path.spec.ts`: Multi-student workflow and data isolation.
  - `route-audit.spec.ts`: 12-route audit across viewports.
  - `a11y-themes.spec.ts`: Visual and neurodivergent accessibility modes.
  - `chaos-fuzzing.spec.ts`: Input and calculator stress tests.
  - `persistence-sync.spec.ts`: LocalStorage and backup export/import tests.
- `scripts/`:
  - `test-agent.ts`: Goal-oriented autonomous browser test agent with state machine.
- `src/components/dev/tabs/`:
  - `TestAgentTab.tsx`: DevWorkbench tab for inspecting runs, launching scenarios, and Issue Hub sync.
- `src/views/DevWorkbench.tsx`: Tab registration and rendering for Test Agent tab.
- `src/data/devFeatureTestCases.ts`: Registration of `FT-AGENT-01`.
- `playwright.config.ts`: Configuration with local webServer, viewports, Chromium target.
- `package.json` & `vite.config.ts`: Scripts and test scope separation.
