# Developer Workbench Survey Report: Question Catalog, Interaction Types, Minigames, Modals & Accessibility

**Date**: 2026-08-23  
**Explorer Agent**: Explorer 2 (`.agents/explorer_survey_2`)  
**Parent Conversation ID**: `f6514d82-c6cf-44ed-863f-371a508fc6cd`  

---

## 1. Observation

### 1.1 Question Catalog & Data Schema
1. **Primary Interface (`src/data/questions.ts:19-39`)**:
   - `Question`:
     - `id: string`
     - `topic: string`
     - `subject: 'math' | 'english'`
     - `level: number` (1 to 7)
     - `text: string`
     - `directText?: string` (direct wording for neurodivergent mode)
     - `directStoryContext?: string` (factual direct context)
     - `type: 'multiple-choice' | 'input' | 'drag-sort' | 'matching' | 'fraction-pie'`
     - `options?: string[]` (for multiple choice)
     - `correctAnswer: string | string[]`
     - `timeLimit: number` (seconds)
     - `readingPassage?: string` (reading passage for English levels 4–7)
     - `dragItems?: string[]` (scrambled tokens for drag-sort)
     - `matchingPairs?: MatchingPair[]` (`{ left: string; right: string }[]`)
     - `targetFraction?: { numerator: number; denominator: number }` (for fraction pie)
     - `diagramData?: DiagramData` (`shape: 'right-triangle' | 'triangle' | 'circle' | 'rectangle' | 'parallelogram' | 'trapezoid' | 'cube'`, `labels?: Record<string, string | number>`, `unknownVar?: string`)
     - `storyContext?: string` (narrative preamble)
     - `explanation?: string`
     - `didYouKnowHint?: string` (mascot tip)

2. **English Static Question Pool (`src/data/questions.ts:67-449`)**:
   - Contains **355+ static questions** across 7 difficulty levels (each level contains $\ge 50$ questions).
   - Topic distribution across levels:
     - **Level 1 (51 questions)**: `Vokabeln`, `Grammatik` (to be, articles), `Zahlen`, `Satzbau` (`e1_drag1`).
     - **Level 2 (51 questions)**: `Grammatik` (irregular plurals, pronouns, negation), `Zeiten` (Simple Past irregulars), `Präpositionen`, `Vokabeln`, `matching` (`e2_match1`).
     - **Level 3 (51 questions)**: `Zeiten` (Simple Past vs. Present Perfect, Past Participles), `Vokabeln`, `Steigerung` (Comparatives/Superlatives), `Modalverben`, `Satzbau` (`e3_drag1`).
     - **Level 4 (51 questions)**: `Leseverständnis` (`PASSAGE_L4_ANNOUNCEMENT`, `PASSAGE_L4_EMAIL`), `Grammatik` (Adverbs, Conditionals Type 1 & 2, Relative pronouns), `matching` (`e4_match1`).
     - **Level 5 (50 questions)**: `Leseverständnis` (`PASSAGE_L5_STORY`, `PASSAGE_L5_RULES`), `Passiv` (Simple Present/Past), `Indirekte Rede` (Reported speech), `Conditionals` (Type 2 & 3), `Vokabeln` (Advanced vocabulary).
     - **Level 6 (50 questions)**: `Leseverständnis` (`PASSAGE_L6_ENERGY`, `PASSAGE_L6_CLIMB`), `Past Perfect`, `Passiv` (Continuous / Past), `Phrasal Verbs`, `Conditionals`.
     - **Level 7 (51 questions)**: `Leseverständnis` (`PASSAGE_L7_PEDESTRIAN`, `PASSAGE_L7_AI`), `Inversion` (e.g. *Seldom have I seen...*), `Gerund vs Infinitive`, `Modals in Past`, `Subjunctive`, `Satzbau` (`e7_50` drag-sort).

3. **Math Dynamic Question Generator (`src/data/questions.ts:460-951`)**:
   - `generateMathQuestion(level: number, _askedIds: Set<string>): Question | null` procedural generator covering levels 1 to 7:
     - **Level 1**: `Addition` (up to 20), `Subtraktion` (up to 20), `Zahlenverständnis` (tens/ones place value).
     - **Level 2**: `Multiplikation` (1x1 table), `Division` (clean division), `Geometrie` (perimeter of square, rectangle diagram).
     - **Level 3**: `Bruchrechnung` (fraction to decimal, fraction addition, `fraction-pie` interactive), `Dezimalrechnung` (addition with tenths), `Geometrie` (rectangle area).
     - **Level 4**: `Prozentrechnung` (multiples of 10%), `Gleichungen` (linear $ax = c$), `Geometrie` (triangle area $\frac{g \cdot h}{2}$), `Statistik` (mean of 3 numbers).
     - **Level 5**: `Negative Zahlen` (addition, multiplication with negative factors), `Geometrie` (parallelogram area, trapezoid area, triangle interior angle sum).
     - **Level 6**: `Potenzen` (square numbers $a^2$), `Geometrie` (cube volume $a^3$), `Terme` (combining like terms $ax + bx$, expanding brackets $a(x + b)$).
     - **Level 7**: `Binomische Formeln` (first binomial formula $(x+a)^2$ with MC options), `Geometrie` (Pythagorean theorem triples $a^2 + b^2 = c^2$, circle circumference $2\pi r$ with $\pi=3$), `Gleichungen` (multi-step linear equations $ax - b = cx + d$).

4. **A/B Twin Pairs Catalog (`src/data/abTestPairs.ts`)**:
   - Contains **30 twin pairs** across levels 1–6 (each pair defines matching `standard` narrative question vs. `direct` sensory-reduced question).

5. **Practice Generator Engine (`src/utils/practiceGenerator.ts`)**:
   - Generates customizable `PracticeSheet` items with seedable PRNG (Mulberry32) and accuracy-weighted weak spot selection.

---

### 1.2 Interaction Types & Question Rendering Architecture

| Interaction Type | Renderer Component | Data Properties Used | Behavior & Input Mechanism |
| :--- | :--- | :--- | :--- |
| **`multiple-choice`** | Inline in `QuestionRenderer.tsx:358-382` | `question.options`, `question.correctAnswer` | Randomized grid layout via `shuffleArray()`, 1-click answer submission. |
| **`input`** | Inline in `QuestionRenderer.tsx:385-412` | `question.correctAnswer` | Single line text/number input, Enter/Send button, smart tolerance normalization via `evaluateMathAnswer` / `evaluateEnglishAnswer`. |
| **`drag-sort`** | `src/components/DragSortQuestion.tsx` | `question.dragItems`, `question.correctAnswer` | HTML5 drag-and-drop tokens, click-to-swap selection, move left/right micro-buttons, reset button. |
| **`matching`** | `src/components/MatchingQuestion.tsx` | `question.matchingPairs`, `question.correctAnswer` | 2-column selection (Column A & Column B), active pairing pills with remove tags, formatted submission (`left:right;...`). |
| **`fraction-pie`** | `src/components/FractionPieQuestion.tsx` | `question.targetFraction`, `question.correctAnswer` | Interactive SVG pie chart (supports arbitrary denominators like 4, 6, 8), click-to-toggle slice highlight, submission format `n/d`. |
| **`Geometry Diagrams`** | `src/components/GeometryDiagram.tsx` | `question.diagramData`, `question.text`, `question.topic` | SVG rendering for 7 shapes: `right-triangle`, `triangle`, `circle`, `rectangle`, `parallelogram`, `trapezoid`, `cube`. Extracts dimension labels dynamically. |
| **`Reading Passage (TTS)`** | Inline in `QuestionRenderer.tsx:237-282` & `src/utils/tts.ts` | `question.readingPassage`, `question.subject` | Multi-line text block with built-in SpeechSynthesis TTS Vorlesen/Stopp toggle. |
| **`Floating Calculator`** | `src/components/FloatingCalculator.tsx` | N/A (Auxiliary tool in Math test) | Floating draggable keypad calculator with basic arithmetic and memory. |

#### Question Sandbox Requirements for Developer Workbench:
- **Standalone Rendering**: Mount `<QuestionRenderer question={activeQuestion} onAnswerSubmit={...} modeVariant={...} />`.
- **Live Text & Parameter Tweaking**: Two-way editable form binding to `text`, `directText`, `storyContext`, `timeLimit`, `options`, `dragItems`, `matchingPairs`, `targetFraction`, and `diagramData`.
- **Answer & Hint Revealer**: Collapsible solution inspector displaying `correctAnswer`, `explanation`, and `didYouKnowHint`.
- **1-Click Issue Logger**: Button generating a pre-filled `DevNote` attached to the currently selected question ID, subject, level, and rendered snapshot.

---

### 1.3 Minigames & Modal Dialogs Registry

#### Minigames (`src/components/minigames/`)
1. **`AppleCatcher` (`AppleCatcher.tsx`)**:
   - Canvas-like 2D mini-game with mouse/touch-controlled basket and falling red/golden apples (golden worth 3 points).
2. **`BubblePopper` (`BubblePopper.tsx`)**:
   - Aquatic calming game with rising colored bubbles of variable speed and radius, pop counter, and click/keyboard support.
3. **`MeditativeIntermission` (`MeditativeIntermission.tsx`)**:
   - 90-second breathing intermission featuring a pulsing SVG circle animation, Web Audio API synthesized Buddhist gong chime (110Hz, 220Hz, 330Hz, 442Hz, 660Hz harmonic overtones), countdown timer, and skip button.
4. **`MiniGameIntermission` (`MiniGameIntermission.tsx`)**:
   - Module intermission wrapper.

#### Modal Dialogs & Specialized Views
1. **`DidYouKnowModal` (`src/components/DidYouKnowModal.tsx`)**:
   - Mascot learning modal triggered on incorrect answers, showing graduation-capped owl mascot, tip hint, step explanation, and "Weiter geht's" button.
2. **`AvatarCustomizerModal` (`src/components/AvatarCustomizerModal.tsx`)**:
   - Gamification shop modal with points balance, category tabs (*Hüte & Mützen*, *Tier-Begleiter*, *Farbe & Thema*), equip/lock status, and live avatar preview.
3. **`StudentSwitcherModal` (`src/components/StudentSwitcherModal.tsx`)**:
   - Comprehensive profile management dialog for switching active students, editing profiles, managing hobby/preference tags, and setting accessibility presets.
4. **`MergePreviewDialog` (`src/components/MergePreviewDialog.tsx`)**:
   - Data sync resolution modal displaying differential stats (students added/updated, sessions added) and strategy selection (*Zusammenführen* vs. *Ersetzen*).
5. **`SyncBackupModal` (`src/components/SyncBackupModal.tsx`)**:
   - Full backup & synchronization center for local JSON file import/export and GitHub Gist sync.
6. **`AiPromptModal` (`src/components/AiPromptModal.tsx`)**:
   - AI assistant prompt generation modal offering *Sokratisch*, *Personalisiert*, and *Übungsaufgaben* prompts with 1-click clipboard copy and deep links to Gemini, ChatGPT, and HuggingChat.
7. **`TimeUpBanner` / `ModuleTimeUpBanner` (`src/components/TimeUpBanner.tsx`, `ModuleTimeUpBanner.tsx`)**:
   - Time expiration notice banners offering "Diese Frage noch fertig machen" or "Jetzt beenden".
8. **`LevelProposal` (`src/pages/LevelProposal.tsx`)**:
   - Calibration dialog/view converting Stroop test reaction time & accuracy into starting difficulty level proposals.
9. **`AbTestComparisonCard` (`src/components/AbTestComparisonCard.tsx`)**:
   - Interactive diagnostic comparison card with side-by-side accuracy/speed metrics and 1-click profile adoption.

---

### 1.4 Accessibility System (A11y) & Matrix

1. **Current Codebase Implementation**:
   - **Data Types (`src/types/student.ts`)**:
     - `AccessibilityPreset = 'standard' | 'direct_reduced_sensory' | 'custom'`
     - `AccessibilitySettings = { preset, directQuestions: boolean, reducedSensory: boolean }`
   - **Switching Component (`src/components/AccessibilityModeSwitcher.tsx`)**:
     - Provides compact toggle pill (`Standard` vs `Direkt & Reizarm [D/R]`) and expanded card with checkboxes.
   - **CSS Application (`src/index.css:223-251`)**:
     - `.reduced-sensory`: Sets `animation-duration: 0.001ms !important`, `transition-duration: 0.001ms !important`, disables `mascot-float`, `avatar-bounce`, `streak-flame`, `pulse-animation`, `fade-in`, and button transitions.
     - `TestSessionContext.tsx:162-170`: Automatically adds/removes `.reduced-sensory` class on `document.documentElement` when `reducedSensory` changes.

2. **Developer Workbench Accessibility Matrix (Tab 5 Sandbox Requirements)**:
   - To fulfill R2 (Tab 5 UX Sandbox), the workbench requires an **Accessibility Matrix Controller** that tests combinations of:
     1. **Dyslexia Font**: `.a11y-dyslexia` (high-legibility font family, enhanced letter spacing and word spacing).
     2. **High Contrast**: `.a11y-high-contrast` (high-contrast black/yellow borders, solid background contrast).
     3. **Reduced Sensory**: `.reduced-sensory` (calm UI, zero animation, no bouncing).
     4. **Large Text**: `.a11y-large-text` (125%-140% scaled typography).

---

## 2. Logic Chain

1. **Premise 1**: The Developer Workbench (`/dev`) Tab 3 requires a Question Catalog & Sandbox where developers can search, view, interact with, tweak, and log notes on any question across subjects and levels.
   - *Observation*: English questions are stored in a static array `englishQuestions` (355+ items), while Math questions are dynamically generated by `generateMathQuestion(level, askedIds)`.
   - *Deduction*: The Question Catalog must present all static English questions directly, and for Math, must provide either preset sample instances per level/topic or on-demand generator invocations, rendering them through the standard `QuestionRenderer`.

2. **Premise 2**: The Question Sandbox must support all interaction types identically to the real test.
   - *Observation*: All 5 question types (`multiple-choice`, `input`, `drag-sort`, `matching`, `fraction-pie`), diagrams (`GeometryDiagram`), and reading passages (`TTS`) are already abstracted into reusable components controlled by `QuestionRenderer.tsx`.
   - *Deduction*: By feeding any `Question` object into `<QuestionRenderer>`, the sandbox guarantees 100% visual and behavioral parity without duplicating rendering code.

3. **Premise 3**: Tab 5 of the Dev Workbench requires a Modals & Minigames UX Sandbox with an Accessibility Matrix.
   - *Observation*: Minigames (`AppleCatcher`, `BubblePopper`, `MeditativeIntermission`) and Modals (`DidYouKnowModal`, `AvatarCustomizerModal`, `StudentSwitcherModal`, `MergePreviewDialog`, `AiPromptModal`, `TimeUpBanner`) currently exist as isolated components.
   - *Observation*: The A11y system currently implements `.reduced-sensory`, while Dyslexia font, High contrast, and Large text can be provided via root CSS utility classes.
   - *Deduction*: Tab 5 can provide a direct launcher matrix allowing 1-click trigger of each modal/minigame and live toggles for the 4 accessibility matrix dimensions.

---

## 3. Caveats

1. **Math Question IDs**: `generateMathQuestion` generates dynamic timestamps in question IDs (e.g. `m_gen_...`). For deterministic testing in the Workbench catalog, a fixed set of representative sample questions per math level and topic should be indexed or generated with a fixed seed.
2. **Audio/TTS Browser Dependency**: `speakText()` in `src/utils/tts.ts` depends on the browser's `window.speechSynthesis`. In headless test environments (Vitest/jsdom), this is mocked or stubbed.
3. **Web Audio API Gong**: `MeditativeIntermission` uses `window.AudioContext`. It gracefully catches errors if AudioContext is unsupported or blocked by autoplay policies.

---

## 4. Conclusion

1. **Catalog Architecture**: All data models, English static pools (355+ questions), and Math generator mechanisms are cleanly separated in `src/data/questions.ts`, `src/data/abTestPairs.ts`, and `src/utils/practiceGenerator.ts`.
2. **Interaction Parity**: All 5 interaction types (`multiple-choice`, `input`, `drag-sort`, `matching`, `fraction-pie`) and geometry diagram visualizers are modular and ready for instant embedding in the Developer Workbench Question Sandbox (`/dev`).
3. **Modals & Minigames**: All 3 minigames and 8 modal dialogs have well-defined prop interfaces that allow direct testing inside Tab 5 of the Developer Workbench.
4. **Accessibility System**: The foundational `.reduced-sensory` architecture is in place and can be seamlessly complemented with `.a11y-dyslexia`, `.a11y-high-contrast`, and `.a11y-large-text` classes for the comprehensive UX matrix.

---

## 5. Verification Method

1. **Run Vitest Test Suite**:
   ```bash
   npm run test
   ```
   *Expected Result*: 61 test files and 682+ tests pass cleanly (100% green).
2. **Run Linter**:
   ```bash
   npm run lint
   ```
   *Expected Result*: 0 errors.
3. **Key Question Catalog Tests to Verify**:
   - `src/tests/questions_pool.test.ts` (verifies 350+ English questions, $\ge 50$ per level, reading passages for levels 4-7, Math generator across levels 1-7).
   - `src/tests/smart_tolerance.test.ts` (verifies evaluation tolerance across units, equations, articles, and whitespace).
   - `src/tests/intermission_modal_expansion.test.ts` (verifies MeditativeIntermission timer and gong stability).
   - `src/tests/neurodivergent_modes.test.ts` (verifies `.reduced-sensory` class toggling and `directText` rendering).
