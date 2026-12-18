# Orchestrator Plan

## Mission
Build a real-browser test agent and Playwright E2E testing suite for the diagnostic tutoring web application, supporting multi-student golden path workflows, full-app route audits, a11y/visual regression verification, chaos/adversarial input fuzzing, and interactive Developer Workbench (/dev) integration.

## Approach & Pattern
Project Orchestration with dual-track architecture:
- Implementation Track: Build E2E test suites, autonomous test agent script, and DevWorkbench UI integration.
- Verification & Quality Gate Track: Ensure 100% Vitest, oxlint, build, Playwright E2E, and agent tests pass with rigorous Reviewer, Challenger, and Forensic Auditor verification.

## Steps
1. **Phase 0: Survey**
   - Spawn 3 Explorers:
     - Explorer 1: App Architecture, Routing, State Management, Storage, and Diagnostic Flow.
     - Explorer 2: Existing Test Suite, Scripts, Dependencies, Playwright/E2E capabilities, and Vite config.
     - Explorer 3: Dev Workbench (`/dev`), Issue Hub, Feature Test Cases, and A11y/Theming matrix.
2. **Phase 1: Scope Synthesis & Decomposition**
   - Merge survey reports into `PROJECT.md` with Feature Inventory, Milestones, and Interface Contracts.
3. **Phase 2: Milestone Execution**
   - M1: Playwright Test Suite Implementation (Golden path, full-app routes, a11y themes, chaos fuzzing, storage persistence).
   - M2: Autonomous Browser Test Agent (`scripts/test-agent.ts`, state machine driver, goal execution, CLI & npm script `test:agent`).
   - M3: Developer Workbench (`/dev`) "🤖 Test Agent" Tab & Issue Hub Integration.
   - M4: Feature Test Registration (`devFeatureTestCases.ts`) and Quality Gate Verification.
4. **Phase 3: Final Verification & Forensic Audit**
   - Execute all verification suites via Workers.
   - Independent Reviewer, Challenger, and Forensic Auditor sign-off.
