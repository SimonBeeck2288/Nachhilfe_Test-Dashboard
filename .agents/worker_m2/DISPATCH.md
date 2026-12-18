## 2026-08-23T20:11:50Z

You are Worker M2 for the Nachhilfe Test Dashboard Developer Workbench project.
Your working directory is .agents/worker_m2.
Read /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/ORIGINAL_REQUEST.md, /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/PROJECT.md, and the M1 handoff at /Users/Simon.Beeck/projects/Nachhilfe_Test-Dashboard/.agents/worker_m1/handoff.md.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A teamwork_preview_auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Scope & Task for Milestone M2:
1. Create `src/hooks/useDevKeyboardShortcut.ts`:
   - Custom hook that registers global keydown listener for `Ctrl+Shift+D` / `Cmd+Shift+D` (case-insensitive key === 'D' or 'd' with ctrlKey/metaKey and shiftKey).
   - Toggles widget or calls a callback. Safe cleanup on unmount.
2. Create `src/hooks/useDevDomInspector.ts`:
   - Custom hook managing DOM element inspection mode.
   - When active (`isInspecting: true`):
     - Renders an overlay highlight box or attaches border outline to hovered element.
     - Captures element tag name, class name, id, data-testid, and CSS selector path.
     - On click: prevents default / stops propagation, exits inspect mode, and invokes `onElementSelect({ selector, tag, component, textSnippet })`.
     - On Escape keydown: exits inspect mode cleanly.
     - Full cleanup of all event listeners when unmounted or deactivated.
3. Create `src/utils/devSnapshot.ts`:
   - `captureScreenSnapshot()`: Uses `navigator.mediaDevices.getDisplayMedia` with `<canvas>` downsampling/compression (e.g. max width 1280, JPEG quality 0.7) and fallback handling when permission is denied or unsupported.
   - `extractImageFromClipboard(event: ClipboardEvent)`: Reads image/png or image/jpeg blob from clipboard items and converts to data URL.
   - `collectDomContext()`: Serializes current pathname, search params, viewport dimensions (`window.innerWidth`, `window.innerHeight`), userAgent, and any detected question metadata from DOM attributes (`data-question-id`, `data-question-topic`, `data-question-level`).
4. Create `src/components/dev/DevNoteModal.tsx`:
   - Modal component allowing creation/editing of `DevNote`.
   - Fields: Title, Markdown Description (with toggleable live markdown preview), Category (`bug` | `feature` | `ux` | `question_content` | `performance` | `general`), Priority (`low` | `medium` | `high` | `critical`), Route / Component, Question metadata pre-fills.
   - Snapshot section: Button to trigger screen capture, drag/paste dropzone for clipboard images, image preview thumbnail with clear button.
   - Actions: "Save Note" (persists via `saveDevNote`), "Save & Copy Antigravity Prompt" (calls `generateAntigravityPrompt` and writes to clipboard), "Cancel".
   - Accessible dialog with ARIA attributes, Escape key dismiss, backdrop click dismiss.
5. Create `src/components/dev/DevWidget.tsx`:
   - Floating collapsible and draggable developer widget.
   - Collapsed state: Compact badge pill with icon ("🛠️ Dev") positioned by default at `bottom: 24px, left: 24px` with high z-index (z-50 / 9999).
   - Draggable: Supports dragging across the screen via mouse/touch drag handlers with boundary clamping.
   - Expanded state: Clean dev popup menu with buttons:
     - 📸 "Note & Snapshot" (opens `DevNoteModal`)
     - 🎯 "Inspect Element" (triggers `useDevDomInspector`)
     - ⏱️ "Fast Forward (+60s)" (dispatches custom event `dev:timer-fast-forward` with `{ seconds: 60 }`)
     - ⏱️ "Expire Timer" (dispatches custom event `dev:timer-expire`)
     - 🚀 "Workbench (/dev)" (navigates to `/dev`)
     - Close / minimize button.
   - Mounts `DevNoteModal` when active.
6. Create comprehensive test suites:
   - `src/tests/DevWidget.test.tsx`: Tests rendering of collapsed pill, expand/collapse toggling, dragging events, keyboard shortcut trigger (`Ctrl+Shift+D`), quick actions triggering inspector, snapshot, and timer events.
   - `src/tests/useDevDomInspector.test.ts`: Tests activation, hover outline creation, element click selection callback, Escape key cancel, listener cleanup.
   - `src/tests/devSnapshot.test.ts`: Tests `collectDomContext`, clipboard image extraction, screen capture fallback handling.
7. Run and verify:
   - `npm run test` (must pass 100% of tests cleanly, zero regressions)
   - `npm run lint` (0 errors)
   - `npm run build` (successful compilation)
8. Write your report to `.agents/worker_m2/handoff.md` and report back.
