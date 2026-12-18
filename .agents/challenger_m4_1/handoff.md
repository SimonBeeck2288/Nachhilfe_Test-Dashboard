# Challenger 1 Empirical Verification Report — Milestone M4

## 1. Observation
- **Test Execution**: Ran `npx vitest run src/tests/challenger_m4_1_routing_timer_stress.test.tsx` and full suite `npm run test`.
  - Full suite output: `80 test files passed (80)`, `992 tests passed (992)`, 0 failed.
  - New test file `src/tests/challenger_m4_1_routing_timer_stress.test.tsx`: 17 tests passed cleanly in 367ms.
- **Linter Check**: Ran `npm run lint` (oxlint).
  - Output: `Found 15 warnings and 0 errors. Finished in 43ms on 178 files with 104 rules.`
- **Build Check**: Ran `npm run build` (vite build).
  - Output: `✓ built in 397ms`, bundle generated without type errors or broken imports (`dist/assets/index-BbYc4kOF.js` 992.70 kB).
- **Inspected Files**:
  - `src/App.tsx`: Verified mounting of `/dev` route element `<DevWorkbench />` alongside all 11 application routes and wildcard fallback `<Navigate to="/" replace />`.
  - `src/components/Layout.tsx`: Verified persistent header with `🛠️ Dev` navigation link (`data-testid="nav-dev-link"`), active route background styling (`#1E1B4B` on `/dev` vs `#F1F5F9` on other routes), active student profile with `D/R` accessibility badge retention, and global `<DevWidget />` mounting.
  - `src/hooks/useQuestionTimer.ts`: Verified custom event listeners for `'dev:timer-fast-forward'` and `'dev:timer-expire'`, fallback default value of 60s when `detail?.seconds` is omitted, and cleanup on unmount.
  - `src/pages/ModuleMath.tsx`, `src/pages/ModuleEnglish.tsx`, `src/pages/AbTestPage.tsx`: Verified timer event handling and unmount cleanup.
  - `AGENTS.md`: Verified all documented sections for Developer Mode, Developer Workbench (`/dev`), DevWidget shortcuts (`Ctrl+Shift+D` / `Cmd+Shift+D`), custom events (`dev:timer-fast-forward`, `dev:timer-expire`), mandatory feature test case registration in `src/data/devFeatureTestCases.ts`, and quality gates (`npm run test`, `npm run lint`, `npm run build`).

## 2. Logic Chain
- **Step 1 (Routing & Layout Stress)**:
  - We verified that all 12 core application routes (`/`, `/warmup`, `/cognition`, `/level-proposal`, `/math`, `/english`, `/dashboard`, `/configurator`, `/practice`, `/ab-test`, `/lab`, `/dev`) render without throwing when wrapped in `Layout`.
  - We tested wildcard fallback routes (`/unknown-route-123`), verifying seamless redirect to root `/` without memory leaks.
  - We performed 50 rapid sequential and alternating route transitions between `/dev`, `/math`, `/dashboard`, and `/lab`. The active indicator on `nav-dev-link` updated dynamically and consistently.
  - We mutated session state by selecting an active student profile and enabling `directQuestions` + `reducedSensory`. During route transitions between `/` and `/dev`, the header preserved the student badge (`Clara Stress (Kl. 5)`) and `[D/R]` indicator without state loss.
- **Step 2 (Timer Event Bridge Payloads)**:
  - We stress-tested `dev:timer-fast-forward` with `detail: { seconds: 0 }`. In `useQuestionTimer`, `0 ?? 60` evaluates to `0`, adding 0 seconds without triggering false fast-forwards.
  - We stress-tested `detail: { seconds: 1000 }`, verifying that elapsed time immediately jumps by 1000s and marks `isExceeded: true`.
  - We tested missing `detail`, `detail: {}`, and `detail: { seconds: undefined }`, verifying safe fallback to +60s.
  - We tested negative seconds payload (`detail: { seconds: -20 }`), verifying safe decrements without throwing.
  - We dispatched bursts of 500 consecutive timer fast-forward events in a tight loop; all 1000 seconds were accumulated accurately without dropped events or memory overflow.
  - We tested `dev:timer-expire` under initial, mid-test, already-exceeded, and 50-event burst conditions; elapsed time safely pegged to `Math.max(prev, targetTime + 1)`.
- **Step 3 (Unmount Cleanup & Leak Prevention)**:
  - We verified that unmounting `useQuestionTimer` removes both `'dev:timer-fast-forward'` and `'dev:timer-expire'` window event listeners.
  - We performed 50 repeated mount/unmount cycles; each mounted cycle received exactly 1 event invocation (5s added, not 5*N accumulation), proving zero listener leaks.
  - We verified multi-hook concurrency with 3 simultaneous hooks; global timer events broadcasted to all active hooks and unmounting one hook did not disrupt the remaining active hooks.
- **Step 4 (AGENTS.md Invariants)**:
  - We verified `AGENTS.md` matches required sections and schemas, and that all 8+ registered feature cases in `src/data/devFeatureTestCases.ts` strictly adhere to the `FeatureTestCase` interface contract.

## 3. Caveats
- No caveats. All 17 empirical stress tests passed with 100% success rate, and full regression test suite passed cleanly across 80 files (992 tests).

## 4. Conclusion
Milestone M4 (App Routing, Layout Integration, Timer Event Bridge, and AGENTS.md Developer Guidelines) is fully verified, robust, and hardened against edge cases and high-frequency stress.

## 5. Verification Method
- Execute the dedicated empirical test suite:
  ```bash
  npx vitest run src/tests/challenger_m4_1_routing_timer_stress.test.tsx
  ```
- Execute full test suite:
  ```bash
  npm run test
  ```
- Execute linter:
  ```bash
  npm run lint
  ```
- Execute production build:
  ```bash
  npm run build
  ```
