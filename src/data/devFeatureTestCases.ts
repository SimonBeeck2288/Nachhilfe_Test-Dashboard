import type { FeatureTestCase } from '../types/dev';

export const DEV_FEATURE_TEST_CASES: FeatureTestCase[] = [
  {
    id: 'FT-ND-01',
    title: 'Direkt & Reizarm Mode Verification',
    description:
      'Verify that selecting the "Direkt & Reizarm" mode suppresses story metaphors and narratives, formulating questions as pure mathematical expressions and disabling distracting visual animations.',
    date: '2026-08-16',
    version: 'v1.1',
    category: 'accessibility',
    targetRoute: '/math',
    targetComponent: 'QuestionRenderer',
    statePreset: {
      studentProfile: {
        name: 'Test Neurodivergent Student',
        accessibilitySettings: {
          preset: 'direct_reduced_sensory',
          directQuestions: true,
          reducedSensory: true,
        },
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Navigate to /math and verify the accessibility banner is visible.',
        expectedObservation: 'Header displays [D/R] badge indicating Direct & Reduced Sensory mode.',
      },
      {
        stepNumber: 2,
        instruction: 'Observe a text problem question presentation.',
        expectedObservation: 'Question text is direct and concise without story narratives or fruit/apple metaphors.',
      },
      {
        stepNumber: 3,
        instruction: 'Submit an answer and check for UI transition animations.',
        expectedObservation: 'No bouncy animations, screen shakes, or distracting particle effects occur.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-ND-01', text: 'Questions render using directText instead of story narrative.', completed: false },
      { id: 'AC-ND-02', text: 'All bouncing and vibrating animations are suppressed under reducedSensory.', completed: false },
      { id: 'AC-ND-03', text: 'Discreet [D/R] indicator is present in the session footer.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-AB-01',
    title: 'A/B Diagnostic Test Blind Interleaving',
    description:
      'Verify the 5-10 minute blind A/B comparison diagnostic session between standard narrative questions and direct & sensory-reduced questions.',
    date: '2026-08-17',
    version: 'v1.2',
    category: 'diagnostic',
    targetRoute: '/ab-test',
    targetComponent: 'AbTestPage',
    statePreset: {
      isAbModeTest: true,
      durationMinutes: 5,
      subject: 'math',
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open the A/B diagnostic test configurator preset and start a 5-minute test.',
        expectedObservation: 'A/B test starts immediately with a global countdown timer.',
      },
      {
        stepNumber: 2,
        instruction: 'Answer 4 questions consecutively while checking for visual mode tags.',
        expectedObservation: 'No mode labels (Standard vs Direct) are shown to the student (blind test).',
      },
      {
        stepNumber: 3,
        instruction: 'Complete the test session and inspect the summary screen.',
        expectedObservation: 'Summary breaks down accuracy, response times, and delta metrics for Standard vs Direkt.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-AB-01', text: 'Questions alternate between standard narrative and direct variants.', completed: false },
      { id: 'AC-AB-02', text: 'Answers are tagged with modeVariant in session records.', completed: false },
      { id: 'AC-AB-03', text: 'AbTestComparisonCard renders with 1-click mode adoption button.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-LAB-01',
    title: 'Concept Lab Base-N Explorer',
    description:
      'Test interactive number base conversions (binary, octal, hex, custom bases 2-16) and place-value visualizer.',
    date: '2026-08-20',
    version: 'v1.3',
    category: 'labs',
    targetRoute: '/lab',
    targetComponent: 'ConceptLabPage',
    statePreset: {
      activeTab: 'base_n',
      selectedBase: 2,
      inputValue: 42,
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open Concept Lab and select the Base-N Explorer tab.',
        expectedObservation: 'Base-N visualizer renders with base selector and conversion table.',
      },
      {
        stepNumber: 2,
        instruction: 'Change the base slider to base 2 and enter decimal value 255.',
        expectedObservation: 'Visualizer shows 8 active bit blocks and binary representation 11111111.',
      },
      {
        stepNumber: 3,
        instruction: 'Switch to base 16 (Hexadecimal).',
        expectedObservation: 'Representation updates to "FF" with correct power-of-16 breakdown.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-LAB-01', text: 'Accurately converts integer numbers across bases 2 through 16.', completed: false },
      { id: 'AC-LAB-02', text: 'Interactive place-value chips reflect bit manipulation in real time.', completed: false },
      { id: 'AC-LAB-03', text: 'Linguistic number reading lab displays correct German number word decomposition.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-PRAC-01',
    title: 'Practice Sheet Generator',
    description:
      'Verify customized worksheet generation, printable layout formatting, and interactive practice sessions.',
    date: '2026-08-21',
    version: 'v1.4',
    category: 'practice',
    targetRoute: '/practice',
    targetComponent: 'PracticeView',
    statePreset: {
      practiceConfig: {
        subject: 'math',
        topicId: 'Addition',
        count: 10,
        difficultyLevel: 3,
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Configure a 10-question practice set for Math -> Addition (Level 3).',
        expectedObservation: 'Practice config view generates 10 exercise items with answer keys.',
      },
      {
        stepNumber: 2,
        instruction: 'Click "Start Interactive Practice".',
        expectedObservation: 'Interactive practice runner displays questions with instant feedback.',
      },
      {
        stepNumber: 3,
        instruction: 'Click "Print Worksheet / PDF View".',
        expectedObservation: 'Clean print-ready CSS layout opens with optional solutions page.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-PRAC-01', text: 'Generates valid random exercises matching selected topic and difficulty.', completed: false },
      { id: 'AC-PRAC-02', text: 'Interactive mode evaluates answers with smart tolerance.', completed: false },
      { id: 'AC-PRAC-03', text: 'Print view formats nicely for DIN A4 page breaks.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-SYNC-01',
    title: 'JSON Backup Export & Import',
    description:
      'Verify exporting student roster and session history to JSON backup and importing/merging backups with validation.',
    date: '2026-08-22',
    version: 'v1.5',
    category: 'sync',
    targetRoute: '/dashboard',
    targetComponent: 'SyncBackupModal',
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open the Backup & Sync modal from the Dashboard.',
        expectedObservation: 'Sync modal opens showing Export JSON and Import JSON tabs.',
      },
      {
        stepNumber: 2,
        instruction: 'Click "Export Backup JSON" and verify payload format.',
        expectedObservation: 'JSON contains app version, timestamp, roster profiles, and session records.',
      },
      {
        stepNumber: 3,
        instruction: 'Test importing a backup JSON payload with new student entries.',
        expectedObservation: 'Import preview dialog displays conflicts/merges cleanly and updates local state.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-SYNC-01', text: 'Export creates sanitized, valid JSON schema with checksums.', completed: false },
      { id: 'AC-SYNC-02', text: 'Import validates schema and rejects corrupted payloads safely.', completed: false },
      { id: 'AC-SYNC-03', text: 'Merge engine preserves existing records without data loss.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-DEV-01',
    title: 'Developer Mode Widget & Shortcut',
    description:
      'Verify the global floating Dev Widget, keyboard shortcut (Ctrl+Shift+D / Cmd+Shift+D), element inspector, and note logging.',
    date: '2026-08-23',
    version: 'v2.0',
    category: 'dev_workbench',
    targetRoute: '/dev',
    targetComponent: 'DevWidget',
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Press Ctrl+Shift+D (or Cmd+Shift+D on Mac) on any page.',
        expectedObservation: 'Floating Dev Widget toggles open/closed.',
      },
      {
        stepNumber: 2,
        instruction: 'Click "Log Note & Snapshot" button in the dev widget.',
        expectedObservation: 'DevNoteModal opens prefilled with current route, timestamp, and viewport.',
      },
      {
        stepNumber: 3,
        instruction: 'Save the note and navigate to /dev (Developer Workbench).',
        expectedObservation: 'Newly logged note appears in the Issue Hub table with copyable Antigravity prompt.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-DEV-01', text: 'Keyboard shortcut toggles floating widget globally across all routes.', completed: false },
      { id: 'AC-DEV-02', text: 'DevNoteModal captures snapshot and saves note into localStorage.', completed: false },
      { id: 'AC-DEV-03', text: 'Workbench /dev renders all 5 tabs and allows full interactive inspection.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-GAME-01',
    title: 'Avatar Customization & Mascot Tips',
    description:
      'Verify student avatar accessories (glasses, hats, backgrounds), XP progression, and "Did You Know" mascot tips.',
    date: '2026-08-19',
    version: 'v1.3',
    category: 'gamification',
    targetRoute: '/dashboard',
    targetComponent: 'AvatarCustomizerModal',
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open the Student Profile / Avatar Customizer modal.',
        expectedObservation: 'Avatar preview renders with accessory selector tabs.',
      },
      {
        stepNumber: 2,
        instruction: 'Equip an accessory and save the profile.',
        expectedObservation: 'Student avatar updates across navigation header and dashboard cards.',
      },
      {
        stepNumber: 3,
        instruction: 'Trigger the "Did You Know" mascot dialog.',
        expectedObservation: 'Mascot displays an educational tip and awards bonus XP on dismissal.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-GAME-01', text: 'Selected accessories persist in student profile localStorage.', completed: false },
      { id: 'AC-GAME-02', text: 'XP and achievement badges update accurately upon completing modules.', completed: false },
      { id: 'AC-GAME-03', text: 'Mascot tips provide motivational content tailored to the active student.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-TIME-01',
    title: 'Pause Pool & Question Timer Dynamics',
    description:
      'Verify question timer countdown, pause pool bank allowance (extra time for reflection), and time-up triggers.',
    date: '2026-08-18',
    version: 'v1.2',
    category: 'diagnostic',
    targetRoute: '/math',
    targetComponent: 'useQuestionTimer',
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Start a timed test session and observe the progress timer bar.',
        expectedObservation: 'Countdown decreases every second smoothly.',
      },
      {
        stepNumber: 2,
        instruction: 'Click the "Pause Pool (+30s)" button when time is running low.',
        expectedObservation: 'Time is deducted from pause pool and added to active question timer.',
      },
      {
        stepNumber: 3,
        instruction: 'Allow timer to reach 0 seconds.',
        expectedObservation: 'Time-up banner appears and transitions automatically to next question or review.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-TIME-01', text: 'Question timer accurately counts down in 1-second intervals.', completed: false },
      { id: 'AC-TIME-02', text: 'Pause pool cannot be depleted below 0 seconds.', completed: false },
      { id: 'AC-TIME-03', text: 'Timer expiration safely triggers answer wrap-up without data loss.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-AGENT-01',
    title: 'Autonomous Browser Test Agent & E2E Suite',
    description:
      'Verifies autonomous browser test agent execution, Playwright E2E test suites across viewports, and Dev Workbench Test Agent tab integration with Issue Hub sync.',
    date: '2026-08-24',
    version: 'v2.1',
    category: 'dev_workbench',
    targetRoute: '/dev',
    targetComponent: 'DevWorkbench',
    statePreset: {
      activeTab: 'test-agent',
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open Developer Workbench at /dev and navigate to the "🤖 Test Agent" tab.',
        expectedObservation: 'Test Agent tab renders with 5 scenario cards, live state machine runner, and history inspector.',
      },
      {
        stepNumber: 2,
        instruction: 'Click "Run Scenario" on the Golden Path Diagnostic scenario card.',
        expectedObservation: 'Agent State Machine cycles through NAVIGATING, EVALUATING, INTERACTING, ASSERTING with live progress indicator and terminal logs.',
      },
      {
        stepNumber: 3,
        instruction: 'Click "Simulate Anomaly Interception" and observe anomaly handling.',
        expectedObservation: 'Agent transitions to ANOMALY_DETECTED, enters RECOVERING, logs anomaly, and provides 1-click "Sync to Issue Hub (DevNotes)" & "Copy AI Prompt".',
      },
      {
        stepNumber: 4,
        instruction: 'Execute CLI test agent via npm run test:agent -- --goal all --report.',
        expectedObservation: 'Headless Playwright Chromium agent executes all goals and outputs structured ASCII summary table with JSON report.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-AGENT-01', text: 'Autonomous Test Agent scripts/test-agent.ts supports --headed, --goal, and --report CLI arguments.', completed: true },
      { id: 'AC-AGENT-02', text: 'AgentStateMachine handles all 8 states (IDLE, NAVIGATING, EVALUATING, INTERACTING, ASSERTING, RECOVERING, COMPLETED, ANOMALY_DETECTED).', completed: true },
      { id: 'AC-AGENT-03', text: 'Console and page errors are intercepted in real time and synced as DevNotes in nachhilfe_dev_notes_v1.', completed: true },
      { id: 'AC-AGENT-04', text: 'DevWorkbench renders the "🤖 Test Agent" tab with interactive execution, history inspection, and Issue Hub sync.', completed: true },
      { id: 'AC-AGENT-05', text: 'All quality gates (npm run test, npm run lint, npm run build, npm run test:e2e, npm run test:agent) pass cleanly.', completed: true },
    ],
    status: 'passed',
  },
  {
    id: 'FT-GUARD-01',
    title: 'Active Test Exit Guard & State Resume Workflow',
    description:
      'Verifies that attempting to navigate away from an active test triggers the exit guard modal (Stay, Pause & Leave, Forfeit) and that paused or interrupted test sessions can be safely resumed from the global banner or student card without losing answered questions or progress.',
    date: '2026-08-26',
    version: 'v2.2',
    category: 'diagnostic',
    targetRoute: '/math',
    targetComponent: 'TestExitGuardModal',
    statePreset: {
      studentProfile: {
        name: 'Max Mustermann',
        gradeLevel: 6,
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Start a Math diagnostic test and answer at least one question.',
        expectedObservation: 'Session state enters in_progress with answered questions recorded in memory and storage.',
      },
      {
        stepNumber: 2,
        instruction: 'Click "Dashboard" or "Roster" in the main navigation header.',
        expectedObservation: 'TestExitGuardModal opens with 3 options: Im Test bleiben, Test pausieren & verlassen, Test verwerfen.',
      },
      {
        stepNumber: 3,
        instruction: 'Click "Test pausieren & verlassen".',
        expectedObservation: 'User navigates to the requested page and the global ActiveTestResumeBanner appears with "Test fortsetzen" button.',
      },
      {
        stepNumber: 4,
        instruction: 'Click "Test fortsetzen" on the ActiveTestResumeBanner.',
        expectedObservation: 'User is returned to /math with previously answered questions and level intact.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-GUARD-01', text: 'TestExitGuardModal intercepts header navigation when testStatus is in_progress.', completed: true },
      { id: 'AC-GUARD-02', text: 'Pause & Leave transitions session to paused and persists progress in localStorage.', completed: true },
      { id: 'AC-GUARD-03', text: 'ActiveTestResumeBanner renders on non-test pages with 1-click resume and forfeit buttons.', completed: true },
      { id: 'AC-GUARD-04', text: 'Home page renders a quick resume button and warns before overwriting active test sessions.', completed: true },
      { id: 'AC-GUARD-05', text: 'beforeunload event is registered to prevent accidental tab closing or page refresh.', completed: true },
    ],
    status: 'passed',
  },
  {
    id: 'FT-INTERTEST-01',
    title: 'Inter-Test Navigation ("Weiter" Buttons) & Seamless Keyboard Transitions',
    description:
      'Ensure all inter-test transition buttons between modules (Warmup -> Cognition -> LevelProposal -> Math -> English -> Dashboard) execute immediate SPA routing without requiring page reloads, and support keyboard shortcuts (Enter, Space, ArrowRight, Number keys).',
    date: '2026-08-28',
    version: 'v1.0',
    category: 'diagnostic',
    targetRoute: '/warmup',
    targetComponent: 'ModuleWarmup',
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'On /warmup, click "Weiter zum Kognitionstest" or press Enter.',
        expectedObservation: 'Screen transitions instantly to /cognition without requiring a page reload.',
      },
      {
        stepNumber: 2,
        instruction: 'On /cognition, click "Test Starten" or press Enter, complete 10 trials, then click "Weiter zur Einstufungs-Empfehlung" or press Enter.',
        expectedObservation: 'Screen transitions instantly to /level-proposal without requiring a page reload.',
      },
      {
        stepNumber: 3,
        instruction: 'On /level-proposal, click "Einstufung bestätigen & Mathe-Test starten" or press Enter.',
        expectedObservation: 'Screen transitions instantly to /math with selected difficulty levels.',
      },
      {
        stepNumber: 4,
        instruction: 'On /english completion, click "Weiter zu den Ergebnissen (Dashboard)" or press Enter.',
        expectedObservation: 'Session is finalized and transitions cleanly to /dashboard.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-NAV-01', text: 'Router context wrapping prevents router unmounting during context state updates.', completed: true },
      { id: 'AC-NAV-02', text: 'Context actions are memoized with useCallback preventing infinite effect loops.', completed: true },
      { id: 'AC-NAV-03', text: 'All transition buttons support Enter, Space, and ArrowRight keyboard controls with visual badges.', completed: true },
      { id: 'AC-NAV-04', text: 'Immediate activeRoute synchronization ensures smooth progression across all diagnostic stages.', completed: true },
    ],
    status: 'passed',
  },
  {
    id: 'FT-CUSTOMMATH-01',
    title: 'Custom Test: Nur Mathematik Single-Subject Flow',
    description: 'Verifies that selecting only Math in Custom Test starts at /math and upon completion navigates directly to /dashboard without appending English or showing the intermission mini-game.',
    date: '2026-09-14',
    version: 'v1.0',
    category: 'diagnostic',
    targetRoute: '/math',
    targetComponent: 'src/pages/ModuleMath.tsx',
    statePreset: {
      customTestConfig: {
        subject: 'math',
        startingLevel: 3,
        maxDurationMinutes: 5,
        topics: [],
        questionTypes: ['multiple-choice', 'input'],
        isAbModeTest: false,
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Configure Custom Test with subject="math" or launch preset.',
        expectedObservation: 'Session initializes with subject "math" and navigates to /math.',
      },
      {
        stepNumber: 2,
        instruction: 'Complete the Math module questions or let the timer expire.',
        expectedObservation: 'Completion screen displays "Weiter zur Auswertung" (NOT "Weiter zur Pause & Englisch").',
      },
      {
        stepNumber: 3,
        instruction: 'Click "Weiter zur Auswertung" or trigger finish.',
        expectedObservation: 'Application transitions directly to /dashboard with testStatus="completed" and no English module is launched.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-CMATH-01', text: 'Atomic startSession preserves subject="math" in customTestConfig without state loss.', completed: true },
      { id: 'AC-CMATH-02', text: 'ModuleMath completion button reads "Weiter zur Auswertung".', completed: true },
      { id: 'AC-CMATH-03', text: 'Finishing Math module in math-only custom test transitions directly to /dashboard and never navigates to /english.', completed: true },
      { id: 'AC-CMATH-04', text: 'MiniGameIntermission is bypassed completely for single-subject Math tests.', completed: true },
    ],
    status: 'passed',
  },
  {
    id: 'FT-VL-01',
    title: 'Non-Verbal / Visual Logic Matrix Diagnostic',
    description:
      'Verify the untimed, language-independent visual logic and pattern reasoning diagnostic module for students with language barriers or text anxiety.',
    date: '2026-09-14',
    version: 'v1.0',
    category: 'diagnostic',
    targetRoute: '/visual-logic',
    targetComponent: 'src/pages/VisualLogicPage.tsx',
    statePreset: {
      studentProfile: {
        name: 'Visual Diagnostic Test Student',
        gradeLevel: 8,
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Navigate to /visual-logic or click "🧩 Muster & Logik (Sprachfrei)" on the home page.',
        expectedObservation: 'Visual Logic Intro page displays untimed calming principles and student profile selector.',
      },
      {
        stepNumber: 2,
        instruction: 'Click "Diagnose starten" to begin the adaptive test.',
        expectedObservation: 'Tier 1 sequence question displays with SVG visual shapes and 4 interactive choices with [1]-[4] badges.',
      },
      {
        stepNumber: 3,
        instruction: 'Answer consecutive questions correctly using keyboard keys 1-4 or clicking options.',
        expectedObservation: 'Progression automatically advances into Tier 2, 3 (2x2 matrix), and higher without timer pressure.',
      },
      {
        stepNumber: 4,
        instruction: 'Reach conclusion and verify the Diagnostic Report.',
        expectedObservation: 'Report displays highest tier reached, detailed tier breakdown, and clear "Logik vs. Sprachbarriere" pedagogical interpretation.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-VL-01', text: 'VisualLogicPage renders without text/math dependency and without ticking countdown timers.', completed: true },
      { id: 'AC-VL-02', text: 'Dual input (click / tap and keyboard shortcuts 1-4) functions reliably.', completed: true },
      { id: 'AC-VL-03', text: 'Adaptive progression escalates on consecutive correct answers and gracefully concludes on ceiling.', completed: true },
      { id: 'AC-VL-04', text: 'Diagnostic interpretation generates actionable recommendations and language-vs-logic analysis.', completed: true },
    ],
    status: 'passed',
  },
  {
    id: 'FT-MICROSTEPS-01',
    title: 'Mathe (Kl. 1 bis ESA) – Atomarer Mathe-Coach Spin-off',
    description:
      'Distraction-free spin-off mode covering 32 atomic math steps from Grade 1 to ESA, with adaptive start-point placement, weekly 4-question check-ins, celebration log, visual aids, and tutor ladder controls.',
    date: '2026-11-27',
    version: 'v1.4',
    category: 'diagnostic',
    targetRoute: '/microsteps',
    targetComponent: 'MicroStepsPage',
    statePreset: {
      studentProfile: {
        name: 'Test MicroSteps Schüler',
        accessibilitySettings: {
          preset: 'direct_reduced_sensory',
          directQuestions: true,
          reducedSensory: true,
        },
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open /microsteps via the "Mathe" button in the header.',
        expectedObservation: 'Calm, distraction-free spin-off layout loads without the main tool navigation clutter and with zero countdown timers.',
      },
      {
        stepNumber: 2,
        instruction: 'Start the "Start-Check" from Grade 1, answer 2 questions right on step 1, then miss 2 questions on step 2.',
        expectedObservation: 'Placement gently stops at step 2 without frustration, celebrates step 1 as mastered, and sets step 2 as today\'s focus with a tutor tip.',
      },
      {
        stepNumber: 3,
        instruction: 'Run the "Wochen-Check-in (4 Aufgaben)" and answer at least 3 of 4 correctly.',
        expectedObservation: 'Weekly win is celebrated and logged in "Gefeierte Wochen-Erfolge", and step 3 is automatically unlocked as the new focus.',
      },
      {
        stepNumber: 4,
        instruction: 'Open "Lern-Leiter (Kl. 1 bis ESA)" and verify all 32 atomic steps across 8 stages.',
        expectedObservation: 'Tutor can view all 32 steps, manually set focus, toggle mastery, or launch practice on any step.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-MS-01', text: 'All 32 atomic steps from Grade 1 to ESA generate valid questions with hints and visual aids where appropriate.', completed: false },
      { id: 'AC-MS-02', text: 'Placement test detects the exact stall point and stops gently without frustrating the student.', completed: false },
      { id: 'AC-MS-03', text: 'Weekly check-in requires >= 3/4 correct to celebrate a weekly win and unlock the next atomic step.', completed: false },
      { id: 'AC-MS-04', text: 'Progress, weekly wins, and tutor notes persist per student in localStorage.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-PYTHAGORAS-01',
    title: 'Ziel: Satz des Pythagoras (SDP) – Feingranularer Check & 3-Schritt-Lerneinheit',
    description:
      'Goal-oriented path toward Satz des Pythagoras (py-01 to py-26) with coarse-to-fine placement check, SVG triangle/square/ladder diagrams, built-in calculator with rounding tolerance, and a guided 3-step learning unit.',
    date: '2026-11-27',
    version: 'v1.5',
    category: 'diagnostic',
    targetRoute: '/microsteps',
    targetComponent: 'MicroStepsPage',
    statePreset: {
      goalId: 'pythagoras',
      studentProfile: {
        name: 'Test SDP Schüler',
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open /microsteps via the "Mathe" header button and confirm "Ziel: Satz des Pythagoras" is active by default.',
        expectedObservation: '26 units across 7 stages from Zahlen & Grundrechnen up to Alltag & Taschenrechner are shown.',
      },
      {
        stepNumber: 2,
        instruction: 'Start the "Feingranularen Start-Check", answer stage 1 probe right, and miss stage 2 probe.',
        expectedObservation: 'Placement skips stage 1 quickly and zooms into stage 2 step py-06 to pinpoint the exact unit.',
      },
      {
        stepNumber: 3,
        instruction: 'Click "Diese Einheit jetzt lernen (3 Schritte)" to walk through explanation, practice, and 4-question mini-check.',
        expectedObservation: '3-step stepper displays So gehts (with worked example & SVG), practice with hints, and mini-check unlock on >= 3/4.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-PY-01', text: 'All 26 Pythagoras units (py-01..py-26) include learnGuide, tutorTip, and valid question variants.', completed: false },
      { id: 'AC-PY-02', text: 'Coarse-to-fine placement fast-forwards through mastered stages and zooms into uncertain stages.', completed: false },
      { id: 'AC-PY-03', text: 'Built-in MiniPythagorasCalculator opens on py-25 and py-26 and rounding tolerance evaluates fairly.', completed: false },
      { id: 'AC-PY-04', text: 'Task-specific targetSeconds with green/yellow/red timer and deferred end-of-check evaluation summary.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-VICEPYTHAGORAS-01',
    title: 'Vice City: Pythagoras — Gamified Heist & GTA 6 Playtime Vault',
    description:
      'Dark Neon-Miami Pythagoras game for a 16-year-old learner across 7 Vice City districts and 26 missions, featuring 4-question Heist Runs, District Bosses, effort-based diminishing-curve GTA 6 playtime rewards, zero audio, Calm-FX toggle, and Coach Vault Drawer.',
    date: '2026-11-27',
    version: 'v1.6',
    category: 'gamification',
    targetRoute: '/pythagoras',
    targetComponent: 'ViceCityPythagorasPage',
    statePreset: {
      studentProfile: {
        name: 'Test Vice City Spieler',
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open /pythagoras via the "Vice City: Pythagoras" nav button.',
        expectedObservation: 'Dark Neon-Miami Mission Board loads with 7 districts, GTA 6 Vault HUD, and Next Mission hero card without any audio.',
      },
      {
        stepNumber: 2,
        instruction: 'Toggle "FX: Neon / FX: Ruhig" in the HUD.',
        expectedObservation: 'Neon glows and animations disable immediately via .calm-fx class.',
      },
      {
        stepNumber: 3,
        instruction: 'Start a 4-question mission run, check optional [? Briefing], miss one question and pass with >= 3/4.',
        expectedObservation: 'Wrong answer resets combo and shows respectful 1-sentence Pro-Tipp; passing shows MISSION PASSED and credits GTA 6 minutes into the vault.',
      },
      {
        stepNumber: 4,
        instruction: 'Open the Coach drawer and redeem 15 minutes from the GTA 6 Vault.',
        expectedObservation: 'Vault balance decreases accurately, weekly budget bar updates, and transaction log records the redemption.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-VC-01', text: 'All 7 Vice City districts and 26 missions map cleanly to PYTHAGORAS_STEPS with zero audio.', completed: false },
      { id: 'AC-VC-02', text: 'Effort-based diminishing weekly curve pays first clears, clean sweeps, replays, and effort retries fairly.', completed: false },
      { id: 'AC-VC-03', text: 'Calm-FX toggle disables neon glows and animations immediately and persists per student.', completed: false },
      { id: 'AC-VC-04', text: 'Coach Vault Drawer supports minute redemption, weekly budget tracking, and manual mission overrides.', completed: false },
      { id: 'AC-VC-05', text: 'Unlocking a District Boss surfaces it in the post-mission result screen, Hero Card (Enter), and District Strip (BOSS BEREIT).', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-VICEBOSS-01',
    title: 'Vice City: High-Risk High-Reward Boss-Heist & Heist-Prep Equipment',
    description:
      'Mandatory wager (10%-50% of district earnings, capped by vault) and earnable one-time equipment via inline Heist-Prep challenges (Crew Hint 2/2, Calculator 3/3, Error Shield 3/4, 0 Min cost, repeatable) before every 6-question District Boss, linear payout (-100% to +100% doubled, break-even at 3/6, conquer at 4/6), immediate wager deduction with abort warning, and up to 50% loss recovery via Safe-Cracker.',
    date: '2026-12-20',
    version: 'v1.8',
    category: 'gamification',
    targetRoute: '/pythagoras',
    targetComponent: 'BossLoadoutScreen',
    statePreset: {
      studentProfile: {
        name: 'Test Boss Heist Spieler',
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Complete a district (or unlock a boss) on /pythagoras and click "Boss starten".',
        expectedObservation: 'BossLoadoutScreen opens with district earned minutes, wager slider (10%-50%), live 0/6 · 3/6 · 6/6 payout preview, and 3 earnable Heist-Prep equipment cards.',
      },
      {
        stepNumber: 2,
        instruction: 'Click "Prep starten" on Einmal-Taschenrechner (3/3) and pass the challenge, then set a wager and click "BOSS-HEIST STARTEN".',
        expectedObservation: 'Item unlocks at 0 Min cost, persists until boss start, is consumed when starting the boss, and only the wager is deducted from the vault.',
      },
      {
        stepNumber: 3,
        instruction: 'Test the one-time calculator on one question, trigger the Error Shield with one wrong answer (if earned), and click "Abbrechen".',
        expectedObservation: 'Calculator activates for that question only; Error Shield absorbs the first wrong answer without penalty; Abbrechen shows the forfeiture warning banner.',
      },
      {
        stepNumber: 4,
        instruction: 'Finish the boss with < 3/6 correct and crack missed tasks in the Safe-Cracker breakdown.',
        expectedObservation: 'Result screen shows net loss and returns up to 50% of lost minutes evenly across cracked Safe-Cracker tasks.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-VCB-01', text: 'Wager bounds enforce 10%-50% of district earned minutes, capped by vault (0 Min fallback if vault is empty).', completed: false },
      { id: 'AC-VCB-02', text: 'Boss payout is strictly linear across 6 questions: 0/6 = -100%, 3/6 = ±0%, 6/6 = +100% (doubled), conquering at >= 4/6.', completed: false },
      { id: 'AC-VCB-03', text: 'One-time equipment (Crew Hint 2/2, Calculator 3/3, Error Shield 3/4) is earned via repeatable Heist-Prep tasks at 0 Min cost and consumed by that single boss run.', completed: false },
      { id: 'AC-VCB-04', text: 'Safe-Cracker post-boss breakdown recovers at most 50% of lost boss minutes without weekly-curve reduction.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-VICERECAP-01',
    title: 'Vice City: Sequential District Unlocking & „Weißt du noch?“ Recap Gate',
    description:
      'Prevents cross-chapter Tier-1 minute farming by locking Districts 2–8 behind the previous district Boss and requiring a crisp 3-question „Weißt du noch?“ Tier-2 Recap Gate (abstract diagrams, zero spoilers, >= 2/3 to pass, one-time Respect XP + +2 Min bonus, 0 Min on fail/replay), with Coach Override and legacy-save preservation.',
    date: '2026-12-24',
    version: 'v1.9',
    category: 'gamification',
    targetRoute: '/pythagoras',
    targetComponent: 'DistrictRecapArena',
    statePreset: {
      studentProfile: {
        name: 'Test Recap Gate Spieler',
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open /pythagoras with a fresh player profile and click District 2 (Coral Keys) on the map strip.',
        expectedObservation: 'Districts 2–8 display a lock badge; District 2 shows the lock banner pointing back to District 1 Boss and disables all mission start buttons.',
      },
      {
        stepNumber: 2,
        instruction: 'Defeat the Boss of District 1 (Ocean Beach) and return to the board.',
        expectedObservation: 'District 2 transitions to RECAP status, Hero card promotes „Weißt du noch? starten“, and clicking it opens the 3-question Tier-2 recap arena.',
      },
      {
        stepNumber: 3,
        instruction: 'Answer one question wrong and verify no solution is revealed and diagrams remain abstract; fail with < 2/3.',
        expectedObservation: 'Wrong feedback shows only strategy tip without the exact answer; failing awards 0 Min (practice-only BreakdownMinigame) and keeps District 2 gated.',
      },
      {
        stepNumber: 4,
        instruction: 'Retry and pass with >= 2/3; then check Coach Vault Drawer override toggles.',
        expectedObservation: 'Passing permanently unlocks District 2 with one-time Respect XP and +2 Min (weekly curve); Coach can manually toggle unlock state for Districts 2–8.',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-VCR-01', text: 'District 1 is always open; Districts 2–8 stay locked until the previous district Boss is defeated, legacy progress exists, previous district was fast-tracked, or Coach unlocks it.', completed: false },
      { id: 'AC-VCR-02', text: 'Recap pulls 3 distinct Tier-2 questions from the previous district with unique per-slot IDs, abstract diagrams, and zero solution spoilers.', completed: false },
      { id: 'AC-VCR-03', text: 'Passing (>= 2/3) permanently unlocks the district with one-time +2 Min (weekly curve) and Respect XP; failing or replaying yields 0 Min.', completed: false },
      { id: 'AC-VCR-04', text: 'CoachVaultDrawer provides per-district unlock override toggles for Districts 2–8.', completed: false },
    ],
    status: 'untested',
  },
  {
    id: 'FT-VICEDAILY-01',
    title: 'Vice City: Tagesmission — Spaced Repetition (1-3-7-14-30) & FOMO-Kadenz-Bonus',
    description:
      'Motivates learners to review prior days’ missions via a prominent Hot-Recall Tagesmission hero card with live midnight countdown, un-damped FOMO cadence multipliers (200% / 150% / 100% / 75%), adaptive 2-question checks on highest passed tier with instant speed bonuses, FSRS-style partial drop on mistakes, Tier-1 crash reset to 1 day, and Coach +1d/+3d time-travel testing controls.',
    date: '2026-12-24',
    version: 'v2.0',
    category: 'gamification',
    targetRoute: '/pythagoras',
    targetComponent: 'DailyMissionArena',
    statePreset: {
      studentProfile: {
        name: 'Test Tagesmission Spieler',
      },
    },
    interactiveSteps: [
      {
        stepNumber: 1,
        instruction: 'Open /pythagoras with a fresh profile and pass one regular mission (e.g., py-01).',
        expectedObservation: 'The teaser updates to „Gedächtnis-Tresor gesichert“ showing the next due Tagesmission in 1 day (1T-Check).',
      },
      {
        stepNumber: 2,
        instruction: 'Open CoachVaultDrawer, unlock it, and click „+1 Tag“ under „Tagesmission & Zeitreise (Test)“.',
        expectedObservation: 'The prominent DailyMissionHeroCard appears at the top with live HH:MM:SS countdown, 200% LOOT badge, OHNE WOCHEN-DÄMPFUNG badge, Jackpot preview, and tomorrow’s drop-off warning (200% → 150%).',
      },
      {
        stepNumber: 3,
        instruction: 'Click „TAGESMISSION STARTEN“ and solve both questions on the highest passed tier quickly.',
        expectedObservation: 'Instant-Treffer bonus banner awards un-damped minutes + speed bonus + Respect XP immediately, advancing interval 1T → 3T.',
      },
      {
        stepNumber: 4,
        instruction: 'Click „+3 Tage“ on a higher-interval topic, deliberately answer wrong once on Tier >= 2, verify zero spoilers & abstract diagram, then recover on the lowered tier.',
        expectedObservation: 'No exact answer is revealed on wrong feedback, diagrams remain abstract on Tier >= 2, topic drops down one tier until 1 answer is correct, and interval drops by 1 stage (partial FSRS drop; resets to 1T only if crashing on Tier 1).',
      },
    ],
    acceptanceCriteria: [
      { id: 'AC-VCD-01', text: 'FOMO cadence curve maps 0 overdue days -> 200%, 1 -> 150%, 2 -> 100%, 3+ -> 75% with zero weekly-curve attenuation.', completed: false },
      { id: 'AC-VCD-02', text: 'Interval ladder follows 1->3->7->14->30 days (staying in 30-day long-term maintenance); mistakes apply 1-stage partial drop, and Tier-1 failure resets to 1 day.', completed: false },
      { id: 'AC-VCD-03', text: 'DailyMissionHeroCard displays live countdown, tomorrow-loss warning, Jackpot totals, due topic chips, and disables animations under Calm FX.', completed: false },
      { id: 'AC-VCD-04', text: 'DailyMissionArena runs all due topics with zero topic limit, starts at highest passed tier, grants instant bonus when fast 2/2, reveals zero solution spoilers on wrong answers, and keeps Tier 2–4 diagrams abstract.', completed: false },
    ],
    status: 'untested',
  },
];

export function getFeatureTestCaseById(id: string): FeatureTestCase | undefined {
  return DEV_FEATURE_TEST_CASES.find((tc) => tc.id === id);
}

export function getAllFeatureTestCases(): FeatureTestCase[] {
  return [...DEV_FEATURE_TEST_CASES];
}
