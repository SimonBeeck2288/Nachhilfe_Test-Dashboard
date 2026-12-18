export type VisualShape =
  | 'circle'
  | 'square'
  | 'triangle'
  | 'star'
  | 'diamond'
  | 'cross'
  | 'arrow'
  | 'dots'
  | 'hexagon';

export type VisualColor = 'blue' | 'red' | 'green' | 'amber' | 'purple' | 'neutral';

export interface VisualPatternCell {
  shape: VisualShape;
  color: VisualColor;
  size?: 'sm' | 'md' | 'lg';
  rotation?: number; // 0, 45, 90, 180, 270, etc.
  count?: number; // 1, 2, 3, 4
  fill?: 'solid' | 'outline' | 'striped';
  innerShape?: {
    shape: VisualShape;
    color: VisualColor;
  };
  isMissing?: boolean;
}

export type VisualLogicLayout = 'sequence' | 'matrix-2x2' | 'matrix-3x3';

export interface VisualLogicQuestion {
  id: string;
  tier: 1 | 2 | 3 | 4 | 5;
  layout: VisualLogicLayout;
  title: string;
  ruleDescription: string;
  // For sequence: array of cells; For matrix: 2D array of cells (row-major)
  cells: VisualPatternCell[] | VisualPatternCell[][];
  options: VisualPatternCell[]; // 4 options
  correctIndex: number; // 0 to 3
}

export interface TierStats {
  tier: number;
  attempted: number;
  correct: number;
}

export interface VisualLogicDiagnosticInterpretation {
  headline: string;
  tierSummary: string;
  reasoningAssessment: 'high' | 'solid' | 'emerging' | 'struggling';
  languageVersusLogicVerdict: string;
  actionRecommendations: string[];
}

// -----------------------------------------------------------------------------
// QUESTION BANK (Tiers 1 to 5)
// -----------------------------------------------------------------------------

export const VISUAL_LOGIC_QUESTIONS: VisualLogicQuestion[] = [
  // ==========================================
  // TIER 1: Simple Alternating Sequences (Identity / Rhythm)
  // ==========================================
  {
    id: 'vl_t1_01',
    tier: 1,
    layout: 'sequence',
    title: 'Kreis-Quadrat Rhythmus',
    ruleDescription: 'Einfacher Wechsel zwischen Kreis und Quadrat.',
    cells: [
      { shape: 'circle', color: 'blue', size: 'md' },
      { shape: 'square', color: 'blue', size: 'md' },
      { shape: 'circle', color: 'blue', size: 'md' },
      { shape: 'square', color: 'blue', size: 'md' },
      { shape: 'circle', color: 'blue', size: 'md', isMissing: true },
    ],
    options: [
      { shape: 'triangle', color: 'blue', size: 'md' },
      { shape: 'square', color: 'blue', size: 'md' },
      { shape: 'circle', color: 'blue', size: 'md' },
      { shape: 'star', color: 'blue', size: 'md' },
    ],
    correctIndex: 1, // Next is square
  },
  {
    id: 'vl_t1_02',
    tier: 1,
    layout: 'sequence',
    title: 'Farben-Wechsel Rot/Grün',
    ruleDescription: 'Gleiche Form (Dreieck), abwechselnde Farbe Rot und Grün.',
    cells: [
      { shape: 'triangle', color: 'red', size: 'md' },
      { shape: 'triangle', color: 'green', size: 'md' },
      { shape: 'triangle', color: 'red', size: 'md' },
      { shape: 'triangle', color: 'green', size: 'md' },
      { shape: 'triangle', color: 'red', size: 'md', isMissing: true },
    ],
    options: [
      { shape: 'triangle', color: 'red', size: 'md' },
      { shape: 'circle', color: 'red', size: 'md' },
      { shape: 'triangle', color: 'amber', size: 'md' },
      { shape: 'triangle', color: 'blue', size: 'md' },
    ],
    correctIndex: 0, // Next is red triangle
  },
  {
    id: 'vl_t1_03',
    tier: 1,
    layout: 'sequence',
    title: 'Dreier-Rhythmus Kreis-Dreieck-Quadrat',
    ruleDescription: 'Wiederkehrende Dreierfolge (Kreis, Dreieck, Quadrat).',
    cells: [
      { shape: 'circle', color: 'purple', size: 'md' },
      { shape: 'triangle', color: 'purple', size: 'md' },
      { shape: 'square', color: 'purple', size: 'md' },
      { shape: 'circle', color: 'purple', size: 'md' },
      { shape: 'triangle', color: 'purple', size: 'md', isMissing: true },
    ],
    options: [
      { shape: 'circle', color: 'purple', size: 'md' },
      { shape: 'triangle', color: 'purple', size: 'md' },
      { shape: 'square', color: 'purple', size: 'md' },
      { shape: 'star', color: 'purple', size: 'md' },
    ],
    correctIndex: 1, // Next is triangle
  },

  // ==========================================
  // TIER 2: Single-Rule Transformations (Count, Size, Rotation)
  // ==========================================
  {
    id: 'vl_t2_01',
    tier: 2,
    layout: 'sequence',
    title: 'Punkte-Wachstum (1 bis 4)',
    ruleDescription: 'Die Anzahl der Punkte steigt in jedem Schritt um 1.',
    cells: [
      { shape: 'dots', color: 'blue', count: 1 },
      { shape: 'dots', color: 'blue', count: 2 },
      { shape: 'dots', color: 'blue', count: 3 },
      { shape: 'dots', color: 'blue', count: 4, isMissing: true },
    ],
    options: [
      { shape: 'dots', color: 'blue', count: 2 },
      { shape: 'dots', color: 'blue', count: 4 },
      { shape: 'dots', color: 'blue', count: 5 },
      { shape: 'dots', color: 'red', count: 3 },
    ],
    correctIndex: 1, // 4 dots
  },
  {
    id: 'vl_t2_02',
    tier: 2,
    layout: 'sequence',
    title: 'Pfeil-Drehung im Uhrzeigersinn (90°)',
    ruleDescription: 'Der Pfeil dreht sich jeweils um 90° nach rechts (Oben -> Rechts -> Unten -> Links).',
    cells: [
      { shape: 'arrow', color: 'green', rotation: 0 },
      { shape: 'arrow', color: 'green', rotation: 90 },
      { shape: 'arrow', color: 'green', rotation: 180 },
      { shape: 'arrow', color: 'green', rotation: 270, isMissing: true },
    ],
    options: [
      { shape: 'arrow', color: 'green', rotation: 45 },
      { shape: 'arrow', color: 'green', rotation: 0 },
      { shape: 'arrow', color: 'green', rotation: 270 },
      { shape: 'arrow', color: 'red', rotation: 180 },
    ],
    correctIndex: 2, // 270° (pointing left)
  },
  {
    id: 'vl_t2_03',
    tier: 2,
    layout: 'sequence',
    title: 'Größenwachstum (Klein -> Mittel -> Groß)',
    ruleDescription: 'Die Form wächst kontinuierlich an.',
    cells: [
      { shape: 'star', color: 'amber', size: 'sm' },
      { shape: 'star', color: 'amber', size: 'md' },
      { shape: 'star', color: 'amber', size: 'lg', isMissing: true },
    ],
    options: [
      { shape: 'star', color: 'amber', size: 'lg' },
      { shape: 'star', color: 'amber', size: 'sm' },
      { shape: 'circle', color: 'amber', size: 'lg' },
      { shape: 'star', color: 'blue', size: 'md' },
    ],
    correctIndex: 0, // Large star
  },

  // ==========================================
  // TIER 3: 2x2 Matrix Reasoning (Dual-Attribute Logic)
  // ==========================================
  {
    id: 'vl_t3_01',
    tier: 3,
    layout: 'matrix-2x2',
    title: 'Matrix 2x2: Form & Farbe kombiniert',
    ruleDescription: 'Zeile 1: Kreis wechselt von Rot zu Blau. Zeile 2: Dreieck wechselt von Rot zu Blau.',
    cells: [
      [
        { shape: 'circle', color: 'red', size: 'md' },
        { shape: 'circle', color: 'blue', size: 'md' },
      ],
      [
        { shape: 'triangle', color: 'red', size: 'md' },
        { shape: 'triangle', color: 'blue', size: 'md', isMissing: true },
      ],
    ],
    options: [
      { shape: 'triangle', color: 'red', size: 'md' },
      { shape: 'triangle', color: 'blue', size: 'md' },
      { shape: 'circle', color: 'blue', size: 'md' },
      { shape: 'square', color: 'green', size: 'md' },
    ],
    correctIndex: 1, // Blue triangle
  },
  {
    id: 'vl_t3_02',
    tier: 3,
    layout: 'matrix-2x2',
    title: 'Matrix 2x2: Größe & Form',
    ruleDescription: 'Spalte 1 enthält kleine Formen, Spalte 2 große Formen. Zeile 1: Sterne, Zeile 2: Quadrate.',
    cells: [
      [
        { shape: 'star', color: 'purple', size: 'sm' },
        { shape: 'star', color: 'purple', size: 'lg' },
      ],
      [
        { shape: 'square', color: 'purple', size: 'sm' },
        { shape: 'square', color: 'purple', size: 'lg', isMissing: true },
      ],
    ],
    options: [
      { shape: 'square', color: 'purple', size: 'sm' },
      { shape: 'star', color: 'purple', size: 'lg' },
      { shape: 'square', color: 'purple', size: 'lg' },
      { shape: 'circle', color: 'purple', size: 'lg' },
    ],
    correctIndex: 2, // Large purple square
  },
  {
    id: 'vl_t3_03',
    tier: 3,
    layout: 'matrix-2x2',
    title: 'Matrix 2x2: Füllung (Umriss vs. Voll)',
    ruleDescription: 'Linke Spalte ist Outline, rechte Spalte ist Solid.',
    cells: [
      [
        { shape: 'diamond', color: 'green', size: 'md', fill: 'outline' },
        { shape: 'diamond', color: 'green', size: 'md', fill: 'solid' },
      ],
      [
        { shape: 'hexagon', color: 'green', size: 'md', fill: 'outline' },
        { shape: 'hexagon', color: 'green', size: 'md', fill: 'solid', isMissing: true },
      ],
    ],
    options: [
      { shape: 'hexagon', color: 'green', size: 'md', fill: 'outline' },
      { shape: 'diamond', color: 'green', size: 'md', fill: 'solid' },
      { shape: 'hexagon', color: 'red', size: 'md', fill: 'solid' },
      { shape: 'hexagon', color: 'green', size: 'md', fill: 'solid' },
    ],
    correctIndex: 3, // Solid green hexagon
  },

  // ==========================================
  // TIER 4: Shape Composition & Overlay
  // ==========================================
  {
    id: 'vl_t4_01',
    tier: 4,
    layout: 'matrix-2x2',
    title: 'Form-in-Form Überlagerung',
    ruleDescription: 'Rechte Spalte fügt ein inneres Kreuz in die äußere Form ein.',
    cells: [
      [
        { shape: 'circle', color: 'blue', size: 'lg', fill: 'outline' },
        { shape: 'circle', color: 'blue', size: 'lg', fill: 'outline', innerShape: { shape: 'cross', color: 'red' } },
      ],
      [
        { shape: 'square', color: 'blue', size: 'lg', fill: 'outline' },
        { shape: 'square', color: 'blue', size: 'lg', fill: 'outline', innerShape: { shape: 'cross', color: 'red' }, isMissing: true },
      ],
    ],
    options: [
      { shape: 'square', color: 'blue', size: 'lg', fill: 'outline' },
      { shape: 'circle', color: 'blue', size: 'lg', fill: 'outline', innerShape: { shape: 'cross', color: 'red' } },
      { shape: 'square', color: 'blue', size: 'lg', fill: 'outline', innerShape: { shape: 'cross', color: 'red' } },
      { shape: 'square', color: 'blue', size: 'lg', fill: 'solid' },
    ],
    correctIndex: 2, // Square with inner red cross
  },
  {
    id: 'vl_t4_02',
    tier: 4,
    layout: 'matrix-2x2',
    title: 'Farb-Inversion / Innere Geometrie',
    ruleDescription: 'Obere Reihe: Äußeres Quadrat mit innerem Kreis. Untere Reihe: Äußerer Kreis mit innerem Quadrat.',
    cells: [
      [
        { shape: 'square', color: 'amber', size: 'lg', innerShape: { shape: 'circle', color: 'purple' } },
        { shape: 'square', color: 'purple', size: 'lg', innerShape: { shape: 'circle', color: 'amber' } },
      ],
      [
        { shape: 'circle', color: 'amber', size: 'lg', innerShape: { shape: 'square', color: 'purple' } },
        { shape: 'circle', color: 'purple', size: 'lg', innerShape: { shape: 'square', color: 'amber' }, isMissing: true },
      ],
    ],
    options: [
      { shape: 'circle', color: 'purple', size: 'lg', innerShape: { shape: 'square', color: 'amber' } },
      { shape: 'square', color: 'purple', size: 'lg', innerShape: { shape: 'circle', color: 'amber' } },
      { shape: 'circle', color: 'amber', size: 'lg', innerShape: { shape: 'square', color: 'purple' } },
      { shape: 'diamond', color: 'purple', size: 'lg' },
    ],
    correctIndex: 0, // Purple circle with inner amber square
  },

  // ==========================================
  // TIER 5: 3x3 Matrix Reasoning (Raven-Style Pattern Synthesis)
  // ==========================================
  {
    id: 'vl_t5_01',
    tier: 5,
    layout: 'matrix-3x3',
    title: '3x3 Matrix: Form x Farbe System',
    ruleDescription:
      'Jede Zeile und Spalte enthält genau einen Kreis, ein Quadrat und ein Dreieck sowie die Farben Rot, Grün und Blau.',
    cells: [
      [
        { shape: 'circle', color: 'red', size: 'md' },
        { shape: 'square', color: 'green', size: 'md' },
        { shape: 'triangle', color: 'blue', size: 'md' },
      ],
      [
        { shape: 'square', color: 'blue', size: 'md' },
        { shape: 'triangle', color: 'red', size: 'md' },
        { shape: 'circle', color: 'green', size: 'md' },
      ],
      [
        { shape: 'triangle', color: 'green', size: 'md' },
        { shape: 'circle', color: 'blue', size: 'md' },
        { shape: 'square', color: 'red', size: 'md', isMissing: true },
      ],
    ],
    options: [
      { shape: 'circle', color: 'red', size: 'md' },
      { shape: 'square', color: 'red', size: 'md' },
      { shape: 'triangle', color: 'blue', size: 'md' },
      { shape: 'square', color: 'green', size: 'md' },
    ],
    correctIndex: 1, // Red square completes the 3x3 Latin square logic
  },
  {
    id: 'vl_t5_02',
    tier: 5,
    layout: 'matrix-3x3',
    title: '3x3 Matrix: Punkt-Addition & Rotation',
    ruleDescription: 'Pfeile rotieren spaltenweise; Punkte addieren sich zeilenweise.',
    cells: [
      [
        { shape: 'arrow', color: 'blue', rotation: 0, count: 1 },
        { shape: 'arrow', color: 'blue', rotation: 0, count: 2 },
        { shape: 'arrow', color: 'blue', rotation: 0, count: 3 },
      ],
      [
        { shape: 'arrow', color: 'blue', rotation: 90, count: 1 },
        { shape: 'arrow', color: 'blue', rotation: 90, count: 2 },
        { shape: 'arrow', color: 'blue', rotation: 90, count: 3 },
      ],
      [
        { shape: 'arrow', color: 'blue', rotation: 180, count: 1 },
        { shape: 'arrow', color: 'blue', rotation: 180, count: 2 },
        { shape: 'arrow', color: 'blue', rotation: 180, count: 3, isMissing: true },
      ],
    ],
    options: [
      { shape: 'arrow', color: 'blue', rotation: 180, count: 2 },
      { shape: 'arrow', color: 'blue', rotation: 90, count: 3 },
      { shape: 'arrow', color: 'blue', rotation: 180, count: 3 },
      { shape: 'arrow', color: 'red', rotation: 270, count: 3 },
    ],
    correctIndex: 2, // Down arrow with 3 dots
  },
];

// -----------------------------------------------------------------------------
// ADAPTIVE QUESTION SELECTION & PROGRESSION LOGIC
// -----------------------------------------------------------------------------

export function getQuestionsForTier(tier: number): VisualLogicQuestion[] {
  return VISUAL_LOGIC_QUESTIONS.filter((q) => q.tier === tier);
}

export function pickNextQuestion(
  currentTier: number,
  consecutiveCorrectInTier: number,
  errorsInTier: number,
  askedIds: Set<string>
): { nextQuestion: VisualLogicQuestion | null; newTier: number; isCompleted: boolean } {
  let activeTier = currentTier;

  // Rule 1: 2 consecutive correct answers -> Level up
  if (consecutiveCorrectInTier >= 2) {
    if (activeTier < 5) {
      activeTier += 1;
    } else {
      // Reached top of Tier 5 with flying colors -> completed!
      return { nextQuestion: null, newTier: 5, isCompleted: true };
    }
  }

  // Rule 2: 2 errors in the current tier -> Ceiling reached! Gracefully wrap up.
  if (errorsInTier >= 2) {
    return { nextQuestion: null, newTier: activeTier, isCompleted: true };
  }

  // Find an unasked question in activeTier
  const pool = getQuestionsForTier(activeTier).filter((q) => !askedIds.has(q.id));
  if (pool.length === 0) {
    // If no more unasked questions in this tier:
    if (activeTier < 5) {
      activeTier += 1;
      const nextPool = getQuestionsForTier(activeTier).filter((q) => !askedIds.has(q.id));
      if (nextPool.length > 0) {
        return { nextQuestion: nextPool[0], newTier: activeTier, isCompleted: false };
      }
    }
    return { nextQuestion: null, newTier: activeTier, isCompleted: true };
  }

  return { nextQuestion: pool[0], newTier: activeTier, isCompleted: false };
}

// -----------------------------------------------------------------------------
// PEDAGOGICAL DIAGNOSTIC INTERPRETATION GENERATOR
// -----------------------------------------------------------------------------

export function generateDiagnosticInterpretation(
  highestTier: number,
  _tierStats: TierStats[],
  totalAccuracy: number
): VisualLogicDiagnosticInterpretation {
  if (highestTier >= 4) {
    return {
      headline: 'Hohe non-verbale Logikkompetenz bestätigt (Stufe 4–5)',
      tierSummary: `Der Schüler hat erfolgreich komplexe Transformations- und Matrix-Aufgaben bis Stufe ${highestTier} gelöst (Gesamtgenauigkeit: ${Math.round(totalAccuracy * 100)}%).`,
      reasoningAssessment: 'high',
      languageVersusLogicVerdict:
        'Klares diagnostisches Ergebnis: Das grundlegende logisch-analytische Denkvermögen (fluide Intelligenz) ist voll intakt. Das scheinbare "Hinterherhinken in allem" ist mit an Sicherheit grenzender Wahrscheinlichkeit auf die Sprachbarriere (CALP-Defizit), fehlende Grundschul-Fundamente (Zahlenraum < 20) und akute Prüfungsangst zurückzuführen — NICHT auf mangelnde kognitive Begabung!',
      actionRecommendations: [
        'Klasse 8 Curriculum (Gleichungen, Textaufgaben, komplexe Grammatik) vorübergehend komplett aussetzen.',
        'Mathematik ausschließlich bildhaft und haptisch über das Zehnersystem (Zehnerzerlegung, Zwanzigerfeld) aufbauen.',
        'Englisch und Deutsch über Bild-Wort-Zuordnung statt über Regelerklärungen und freie Textproduktion trainieren.',
        'Gegenüber Eltern und Schule festhalten: Der Schüler besitzt ein sehr gutes Abstraktionsvermögen, leidet jedoch unter massiver Sprachüberlastung.',
      ],
    };
  }

  if (highestTier === 3) {
    return {
      headline: 'Solide relationale Musterlogik vorhanden (Stufe 3)',
      tierSummary: `Der Schüler meistert 2-dimensionale Merkmalsverknüpfungen (Form + Farbe/Größe) auf Stufe 3 sicher (Gesamtgenauigkeit: ${Math.round(totalAccuracy * 100)}%).`,
      reasoningAssessment: 'solid',
      languageVersusLogicVerdict:
        'Der Schüler verfügt über ein stabiles schlussfolgerndes Denken bei überschaubaren Beziehungen. Er scheitert im Schulalltag nicht am logischen Verständnis, sondern daran, dass Aufgabenstellungen in Textform seine Arbeitsgedächtniskapazität komplett binden.',
      actionRecommendations: [
        'Aufgabenstellungen immer radikal vereinfachen (Direktmodus / Aufgaben ohne Story-Kontext).',
        'Immer nur EINEN Teilschritt auf einmal visualisieren.',
        'Sprechdruck (Lautes Denken, Ausfragen) abbauen; non-verbale und handelnde Lösungswege ermutigen.',
      ],
    };
  }

  if (highestTier === 2) {
    return {
      headline: 'Grundlegende lineare Sequenzlogik vorhanden (Stufe 2)',
      tierSummary: `Lineare Muster und einfache Transformationen (Größe, Zählen) gelingen, mehrdimensionale Matrizen überfordern aktuell (Gesamtgenauigkeit: ${Math.round(totalAccuracy * 100)}%).`,
      reasoningAssessment: 'emerging',
      languageVersusLogicVerdict:
        'Der Schüler benötigt bei neuen Konzepten starke visuelle und serielle Strukturierung. Mehrschrittige Logikketten überlasten derzeit das Arbeitsgedächtnis.',
      actionRecommendations: [
        'Visuelle Schritt-für-Schritt Leitfäden nutzen.',
        'Sehr kleine Lerneinheiten (max. 5–7 Minuten) mit sofortigen Erfolgserlebnissen.',
        'Dringend Kontakt mit dem schulpsychologischen Dienst / Förderlehrkräften zur Feststellung des Förderschwerpunkts aufnehmen.',
      ],
    };
  }

  return {
    headline: 'Erhöhter Unterstützungsbedarf bei visueller Mustererkennung (Stufe 1)',
    tierSummary: `Bereits elementare Sequenzmuster stellen eine Hürde dar (Gesamtgenauigkeit: ${Math.round(totalAccuracy * 100)}%).`,
    reasoningAssessment: 'struggling',
    languageVersusLogicVerdict:
      'Die Auffälligkeiten beschränken sich nicht nur auf sprachliche und mathematische Fächer, sondern zeigen sich auch in der visuellen Informationsverarbeitung und Wahrnehmungsdifferenzierung.',
    actionRecommendations: [
      'Umfassende multiprofessionelle Förderdiagnostik (Wahrnehmung, Aufmerksamkeit, KJP/Schulpsychologie) dringend anstoßen.',
      'Im Nachhilfeunterricht keinen schulischen Leistungsdruck ausüben; stattdessen spielerische Wahrnehmungs- und Sortierspiele einsetzen.',
      'Sicherer Raum ohne Bewertungscharakter zur Stabilisierung des Selbstwerts.',
    ],
  };
}
