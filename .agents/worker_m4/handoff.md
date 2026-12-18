# Handoff Report — Milestone M4: Route Integration, Global Layout Mount, Timer Bridge & Agent Rules

## 1. Observation

### Verified Files & Codebase Changes
1. **`src/App.tsx`**:
   - Imported `DevWorkbench` from `./views/DevWorkbench`.
   - Added `<Route path="dev" element={<DevWorkbench />} />` nested within `<Route path="/" element={<Layout />}>`.

2. **`src/components/Layout.tsx`**:
   - Imported `DevWidget` from `./dev/DevWidget`.
   - Added a top navigation button/link to `/dev` (`<Link to="/dev" data-testid="nav-dev-link" ...><span>🛠️</span><span>Dev</span></Link>`) with dynamic active path background highlighting (`#1E1B4B` when on `/dev` vs `#F1F5F9` when inactive).
   - Rendered `<DevWidget />` at the bottom of the layout, making the floating draggable DevWidget and global keyboard shortcut (`Ctrl+Shift+D` / `Cmd+Shift+D`) globally available across all application routes.

3. **`src/hooks/useQuestionTimer.ts` & Module Timer Bridges**:
   - Added `useEffect` listening for window custom events:
     - `dev:timer-fast-forward`: advances `elapsedTime` by `e.detail.seconds` (defaulting to 60s).
     - `dev:timer-expire`: immediately sets `elapsedTime` to exceed `targetTime` (making `isExceeded` true).
   - Added defensive checks (`typeof window !== 'undefined' && typeof window.addEventListener === 'function'`) and unmount cleanup (`window.removeEventListener`).
   - Added corresponding module timer event bridges in `src/pages/ModuleMath.tsx`, `src/pages/ModuleEnglish.tsx`, and `src/pages/AbTestPage.tsx`.

4. **`AGENTS.md`**:
   - Documented Developer Mode and the dedicated multi-tab Developer Workbench (`/dev`).
   - Documented `DevWidget` quick actions: Log Note & Snapshot, Inspect Element, Timer Controls (+60s, expire), and Open Workbench.
   - Established the Feature & Change Registration Mandate: any new feature, mode, diagnostic tool, or major UI change must register an interactive `FeatureTestCase` in `src/data/devFeatureTestCases.ts` with ID, title, description, category, targetRoute, statePreset, steps, and acceptanceCriteria.
   - Re-established mandatory quality gates: `npm run test` (100% clean pass rate), `npm run lint` (0 errors), and `npm run build` (successful Vite production compilation).

5. **`src/tests/devM4Integration.test.tsx`**:
   - Created a comprehensive test suite containing 15 tests:
     - Route rendering of `DevWorkbench` on `/dev` with header, version pill (`DEV v2.0`), and tablist.
     - Interactive tab switching between all 5 tabs (`feature-matrix`, `issue-hub`, `question-sandbox`, `session-simulator`, `ux-sandbox`).
     - Layout top header "🛠️ Dev" nav link existence and active route style highlighting.
     - Global mount of `<DevWidget />` in Layout, click expanding/collapsing, and `Ctrl+Shift+D` keyboard shortcut toggling.
     - Custom event dispatch for `dev:timer-fast-forward` (custom seconds and 60s default) and `dev:timer-expire` in `useQuestionTimer`.
     - Timer hook unmount cleanup resilience.
     - Custom event dispatch from DevWidget quick action buttons with visual feedback.
     - AGENTS.md content assertions verifying documentation, feature test registration mandate, and quality gates.

### Tool Execution Outputs
- **`npm run test`**:
  ```
  Test Files  78 passed (78)
       Tests  947 passed (947)
    Start at  22:41:12
    Duration  10.60s (transform 4.65s, setup 0ms, import 16.60s, tests 14.71s, environment 46.60s)
  ```
- **`npm run lint`**:
  ```
  Found 15 warnings and 0 errors.
  Finished in 47ms on 176 files with 104 rules using 10 threads.
  ```
- **`npm run build`**:
  ```
  vite v8.2.0 building client environment for production...
  transforming...✓ 1878 modules transformed.
  rendering chunks...
  dist/index.html                   0.46 kB │ gzip:   0.29 kB
  dist/assets/index-BnHUZASF.css    4.35 kB │ gzip:   1.58 kB
  dist/assets/index-BbYc4kOF.js   992.70 kB │ gzip: 250.66 kB
  ✓ built in 397ms
  ```

---

## 2. Logic Chain

1. **Routing & DevWorkbench Mount**:
   - Mounting `<Route path="dev" element={<DevWorkbench />} />` inside `<Route path="/" element={<Layout />}>` ensures that navigating to `/dev` renders the Developer Workbench inside the application layout with unified header, navigation, and student context.
2. **Global Layout DevWidget Mount & Nav Link**:
   - Placing `<DevWidget />` in `Layout.tsx` guarantees that the floating widget pill, DOM inspector modal, snapshot tool, and global shortcut listeners (`Ctrl+Shift+D` / `Cmd+Shift+D`) are active across all application pages without requiring per-route instrumentation.
   - The "🛠️ Dev" link in the top navigation header provides direct access to `/dev` with active route state highlighting.
3. **Timer Event Bridge**:
   - Wiring custom window events `dev:timer-fast-forward` and `dev:timer-expire` in `useQuestionTimer` (and test modules) decouples the developer widget controls from individual view implementations while allowing instant fast-forwarding or expiration during test sessions.
   - Defensive checks for `window.addEventListener` ensure seamless compatibility in non-browser/SSR/mock test environments.
4. **Agent Guidelines Mandate (`AGENTS.md`)**:
   - Updating `AGENTS.md` solidifies architectural discipline across future agent milestones by enforcing registration of all new features in `src/data/devFeatureTestCases.ts` and mandating strict quality gates (`npm run test` 100%, `npm run lint` 0 errors, `npm run build` pass).

---

## 3. Caveats

- **No Caveats**: All routing, layout mounting, timer event bridging, agent rules, and integration tests are fully implemented and verified with genuine logic and zero shortcuts.

---

## 4. Conclusion

Milestone M4 is 100% complete and fully verified:
- `src/App.tsx` routes `/dev` to `DevWorkbench`.
- `src/components/Layout.tsx` provides the "🛠️ Dev" top nav button and renders `<DevWidget />` globally.
- `src/hooks/useQuestionTimer.ts` (along with `ModuleMath`, `ModuleEnglish`, and `AbTestPage`) bridges `dev:timer-fast-forward` and `dev:timer-expire` window events.
- `AGENTS.md` documents Developer Mode, Developer Workbench, and mandates `FeatureTestCase` registration and quality gates.
- `src/tests/devM4Integration.test.tsx` adds 15 comprehensive unit and integration tests.
- All 78 test files (947 tests) pass cleanly (100%), linting passes with 0 errors, and the production build compiles cleanly.

---

## 5. Verification Method

To independently verify this milestone:
1. Run the test suite:
   ```bash
   npm run test
   ```
   (or `npx vitest run src/tests/devM4Integration.test.tsx`)
2. Run the linter:
   ```bash
   npm run lint
   ```
3. Run the production build:
   ```bash
   npm run build
   ```
