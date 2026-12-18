# Handoff Report — Reviewer 2: Milestone M4 (Routing, Layout, Timer Bridge & AGENTS.md)

## 1. Observation

### Codebase & Deliverables Inspected
1. **`src/App.tsx`**:
   - `DevWorkbench` imported at line 15 and registered as a nested route at line 34: `<Route path="dev" element={<DevWorkbench />} />` within the parent `<Route path="/" element={<Layout />}>`.
   - Wildcard fallback route `<Route path="*" element={<Navigate to="/" replace />} />` at line 35 ensures routing safety.

2. **`src/components/Layout.tsx`**:
   - Top navigation link rendered at lines 140–157 with `data-testid="nav-dev-link"`, `<span>🛠️</span><span>Dev</span>`, and dynamic active background/text styling (`#1E1B4B` / `#FFFFFF` when `location.pathname === '/dev'`; `#F1F5F9` / `#334155` otherwise).
   - Global `<DevWidget />` mounted at line 165 directly under `<main><Outlet /></main>`, making developer tools globally accessible without interfering with page flow.

3. **`src/components/dev/DevWidget.tsx`**:
   - Dispatches window custom events:
     - `dev:timer-fast-forward` with `{ seconds: 60 }` (lines 146–150).
     - `dev:timer-expire` with `{ expire: true }` (lines 158–162).
   - Contains temporary pulse feedback (`+60s forwarded` / `Timer expired`) at lines 152–165.
   - Elements marked with `data-dev-tool="true"` and `data-dev-ignore="true"` to prevent self-inspection loops with the DOM inspector.
   - Draggable, collapsible UI positioned with `position: fixed` and `z-index: 99999`.

4. **`src/hooks/useQuestionTimer.ts` & Module Timer Bridges**:
   - `useQuestionTimer.ts` (lines 20–44): Listens to `dev:timer-fast-forward` (adding custom or 60s default) and `dev:timer-expire` (setting `elapsedTime` above `targetTime`). Defensive checks for `typeof window !== 'undefined'` and cleanup on unmount via `removeEventListener`.
   - `src/pages/ModuleMath.tsx` (lines 94–102), `src/pages/ModuleEnglish.tsx` (lines 90–98), and `src/pages/AbTestPage.tsx` (lines 207–215): Implemented with matching event listeners and clean unmount handlers.

5. **`AGENTS.md`**:
   - Fully documents Developer Mode, DevWidget quick actions (`Ctrl+Shift+D` / `Cmd+Shift+D`), and all 5 tabs of `/dev` (lines 1–20).
   - Establishes the mandatory `FeatureTestCase` registration rule in `src/data/devFeatureTestCases.ts` with all required fields (lines 21–32).
   - Reasserts mandatory quality gates (`npm run test` 100%, `npm run lint` 0 errors, `npm run build` pass) (lines 33–46).

6. **`src/tests/devM4Integration.test.tsx`**:
   - 15 comprehensive unit & integration tests covering routing, tab switching, header highlighting, DevWidget mount & shortcut, timer fast-forward and expire events, unmount cleanup, and AGENTS.md documentation rules.

### Quality Gate Executions
- **`npm run test`**:
  ```
  Test Files  78 passed (78)
       Tests  947 passed (947)
    Duration  34.37s
  ```
- **`npx vitest run src/tests/devM4Integration.test.tsx src/tests/DevWidget.test.tsx src/tests/devWidgetAdversarial.test.tsx`**:
  ```
  Test Files  3 passed (3)
       Tests  50 passed (50)
    Duration  2.79s
  ```
- **`npm run lint`**:
  ```
  Found 15 warnings and 0 errors.
  Finished in 174ms on 176 files with 104 rules.
  ```
- **`npm run build`**:
  ```
  vite v8.2.0 building client environment for production...
  transforming...✓ 1878 modules transformed.
  rendering chunks...
  dist/index.html                   0.46 kB │ gzip:   0.29 kB
  dist/assets/index-BnHUZASF.css    4.35 kB │ gzip:   1.58 kB
  dist/assets/index-BbYc4kOF.js   992.70 kB │ gzip: 250.66 kB
  ✓ built in 1.11s
  ```

---

## 2. Logic Chain

1. **Routing Safety & Layout Integration**:
   - Observation: `src/App.tsx` routes `/dev` to `<DevWorkbench />` within the common `<Layout />` wrapper, and `Layout.tsx` renders `<DevWidget />` globally at the root.
   - Inference: Navigating to `/dev` or any other route maintains unified state, navigation header, and student switcher while granting persistent access to the floating DevWidget.
2. **DOM Isolation & Non-Pollution**:
   - Observation: `<DevWidget />` uses fixed positioning, viewport boundary clamping, and `data-dev-ignore="true"` attributes.
   - Inference: The developer widget floats above all page content without shifting normal document flow, distorting responsive layouts, or interfering with DOM inspection.
3. **Timer Event Bridge & Cleanup Hygiene**:
   - Observation: Timer listeners in `useQuestionTimer`, `ModuleMath`, `ModuleEnglish`, and `AbTestPage` check `typeof window !== 'undefined'`, parse `e.detail?.seconds ?? 60`, set time limits/expiration, and return explicit `removeEventListener` cleanup handlers.
   - Inference: Custom events are fully decoupled from widget buttons, handle missing or custom parameters safely, and leave zero memory leaks or dangling event handlers when components unmount.
4. **Integrity & Conformance**:
   - Observation: No dummy facades, no hardcoded test assertions, no bypasses. All tests perform real DOM queries, event dispatches, and storage manipulations.
   - Inference: The implementation fulfills all requirements specified in `ORIGINAL_REQUEST.md`, `PROJECT.md`, and `AGENTS.md`.

---

## 3. Caveats

- **No Caveats**: All routing paths, header styles, timer event bridges, agent documentation guidelines, and test suites are verified without discrepancies or unhandled edge cases.

---

## 4. Conclusion

**Verdict: APPROVE**

Milestone M4 satisfies all architectural contracts and acceptance criteria:
- Route `/dev` is mounted and renders `DevWorkbench`.
- Nav header displays "🛠️ Dev" with active path highlighting.
- Global `DevWidget` is mounted in `Layout.tsx` without DOM pollution or layout disruption.
- Timer event bridge (`dev:timer-fast-forward` and `dev:timer-expire`) works reliably with complete listener cleanup.
- `AGENTS.md` is updated with Developer Mode guidelines, FeatureTestCase registration mandate, and verification quality gates.
- 100% of test suites pass (947/947 tests across 78 test files), linter passes with 0 errors, and production build succeeds.

---

## 5. Verification Method

To independently reproduce and verify this review:
1. Run automated test suite:
   ```bash
   npm run test
   ```
   (or run M4 specific tests: `npx vitest run src/tests/devM4Integration.test.tsx`)
2. Run linter check:
   ```bash
   npm run lint
   ```
3. Run Vite production build:
   ```bash
   npm run build
   ```
4. Inspect files:
   - `src/App.tsx`
   - `src/components/Layout.tsx`
   - `src/hooks/useQuestionTimer.ts`
   - `src/pages/ModuleMath.tsx`, `src/pages/ModuleEnglish.tsx`, `src/pages/AbTestPage.tsx`
   - `AGENTS.md`
