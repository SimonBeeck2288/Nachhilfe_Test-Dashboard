import type { MicroQuestion, MicroStageDefinition, MicroStep } from './types';

function pick<T>(items: T[], index: number): T {
  const safeIndex = Math.abs(index) % items.length;
  return items[safeIndex];
}

function makeChoiceOptions(correct: number | string, distractors: Array<number | string>): string[] {
  const unique = new Set<string>([String(correct)]);
  for (const d of distractors) {
    unique.add(String(d));
  }
  const arr = Array.from(unique).slice(0, 4);
  const allNumeric = arr.every((v) => !Number.isNaN(Number(v.replace(',', '.'))));
  if (allNumeric) {
    return arr.sort((a, b) => Number(a.replace(',', '.')) - Number(b.replace(',', '.')));
  }
  return arr;
}

export const PYTHAGORAS_STAGES: MicroStageDefinition[] = [
  { id: 'py_grundlagen', title: '1. Zahlen & Grundrechnen', gradeRange: 'Fundament', color: '#0EA5E9' },
  { id: 'py_quadrate', title: '2. Quadratzahlen (a²)', gradeRange: 'Vorstufe 1', color: '#10B981' },
  { id: 'py_wurzeln', title: '3. Quadratwurzeln (√)', gradeRange: 'Vorstufe 2', color: '#14B8A6' },
  { id: 'py_gleichungen', title: '4. Gleichungen umstellen', gradeRange: 'Vorstufe 3', color: '#6366F1' },
  { id: 'py_dreiecke', title: '5. Rechtwinklige Dreiecke', gradeRange: 'Geometrie-Basis', color: '#8B5CF6' },
  { id: 'py_kern', title: '6. Satz des Pythagoras (glatte Zahlen)', gradeRange: 'Kern-Verständnis', color: '#EC4899' },
  { id: 'py_alltag', title: '7. Alltag & Taschenrechner (Ziel: SDP)', gradeRange: 'Anwendung', color: '#F59E0B' },
];

const PYTHAGORAS_TARGET_SECONDS: Record<string, number> = {
  'py-01': 12,
  'py-02': 25,
  'py-03': 25,
  'py-04': 20,
  'py-05': 20,
  'py-06': 20,
  'py-07': 20,
  'py-08': 30,
  'py-09': 45,
  'py-10': 45,
  'py-11': 20,
  'py-12': 20,
  'py-13': 25,
  'py-14': 60,
  'py-15': 20,
  'py-16': 20,
  'py-17': 20,
  'py-18': 20,
  'py-19': 35,
  'py-20': 180,
  'py-21': 180,
  'py-22': 180,
  'py-23': 120,
  'py-24': 180,
  'py-25': 45,
  'py-26': 240,
};

const RAW_PYTHAGORAS_STEPS: Array<Omit<MicroStep, 'targetSeconds'>> = [
  // =========================================================================
  // STUFE 1: ZAHLEN & GRUNDRECHNEN
  // =========================================================================
  {
    id: 'py-01',
    order: 1,
    stageId: 'py_grundlagen',
    stageTitle: '1. Zahlen & Grundrechnen',
    gradeLabel: 'Fundament',
    title: 'Zahlen vergleichen & längste Seite erkennen',
    subtitle: 'Auf einen Blick sehen, welche Zahl oder Seite am größten ist',
    tutorTip:
      'Für den Satz des Pythagoras ist später entscheidend: Die längste Seite eines Dreiecks steht immer allein auf einer Seite der Gleichung.',
    celebrationText: 'Super! Du erkennst sofort, welche Zahl größer ist.',
    learnGuide: {
      explanation:
        'Auf dem Zahlenstrahl gilt: Je weiter rechts eine Zahl steht, desto größer ist sie. Bei zwei Zahlen mit unterschiedlich vielen Stellen (z. B. 9 und 14) ist die Zahl mit mehr Stellen größer.',
      workedExample: {
        problem: 'Welche Zahl ist am größten: 14, 9 oder 21?',
        steps: [
          'Vergleiche die Zehner: 9 hat keinen Zehner, 14 hat 1 Zehner, 21 hat 2 Zehner.',
          '21 steht am weitesten rechts auf dem Zahlenstrahl.',
        ],
        answer: '21',
      },
      visualAid: { type: 'number_line', min: 0, max: 24, highlight: 21 },
    },
    generateQuestion: (i): MicroQuestion => {
      const sets: Array<[number, number, number]> = [
        [8, 15, 11],
        [19, 14, 7],
        [12, 23, 18],
        [9, 16, 13],
        [25, 17, 21],
        [14, 28, 19],
      ];
      const [a, b, c] = pick(sets, i);
      const ans = Math.max(a, b, c);
      return {
        id: `py-01-q-${i}`,
        stepId: 'py-01',
        prompt: `Welche Zahl ist am größten: ${a}, ${b} oder ${c}?`,
        inputMode: 'choice',
        options: [String(a), String(b), String(c)],
        correctAnswer: String(ans),
        hint: 'Schau zuerst auf die Zehnerstelle vorne. Größerer Zehner = größere Zahl.',
      };
    },
  },
  {
    id: 'py-02',
    order: 2,
    stageId: 'py_grundlagen',
    stageTitle: '1. Zahlen & Grundrechnen',
    gradeLabel: 'Fundament',
    title: 'Plus rechnen bis 100',
    subtitle: 'Zwei Zahlen sicher zusammenzählen (wie später a² + b²)',
    tutorTip:
      'Erst die Zehner zusammenrechnen, dann die Einer — genau diese Addition brauchen wir gleich bei a² + b².',
    celebrationText: 'Klasse! Plus rechnen bis 100 sitzt richtig gut.',
    learnGuide: {
      explanation:
        'Zerlege die zweite Zahl in Zehner und Einer. Rechne zuerst die Zehner dazu, dann die Einer.',
      workedExample: {
        problem: '36 + 25 = ?',
        steps: [
          'Zehner dazu: 36 + 20 = 56',
          'Einer dazu: 56 + 5 = 61',
        ],
        answer: '61',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [24, 15],
        [36, 25],
        [49, 16],
        [64, 25],
        [16, 36],
        [25, 49],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a + b;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      return {
        id: `py-02-q-${i}`,
        stepId: 'py-02',
        prompt: `${a} + ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Erst + ${bTens} rechnen (${a + bTens}), dann noch + ${bOnes}.`,
      };
    },
  },
  {
    id: 'py-03',
    order: 3,
    stageId: 'py_grundlagen',
    stageTitle: '1. Zahlen & Grundrechnen',
    gradeLabel: 'Fundament',
    title: 'Minus rechnen bis 100',
    subtitle: 'Sicher abziehen (wie später c² − a²)',
    tutorTip:
      'Auch hier in zwei ruhigen Schritten: Erst den Zehner abziehen, dann die Einer.',
    celebrationText: 'Stark! Minus rechnen bis 100 klappt sicher.',
    learnGuide: {
      explanation:
        'Ziehe zuerst den glatten Zehner ab und danach die übrigen Einer. So bleibt die Rechnung übersichtlich.',
      workedExample: {
        problem: '64 − 28 = ?',
        steps: [
          'Zehner abziehen: 64 − 20 = 44',
          'Einer abziehen: 44 − 8 = 36',
        ],
        answer: '36',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [25, 9],
        [64, 28],
        [81, 36],
        [52, 16],
        [100, 36],
        [75, 29],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a - b;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      return {
        id: `py-03-q-${i}`,
        stepId: 'py-03',
        prompt: `${a} − ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: bTens > 0 ? `Erst ${a} − ${bTens} = ${a - bTens}, dann noch − ${bOnes}.` : `Erst zur 20 zurück, dann den Rest abziehen.`,
      };
    },
  },
  {
    id: 'py-04',
    order: 4,
    stageId: 'py_grundlagen',
    stageTitle: '1. Zahlen & Grundrechnen',
    gradeLabel: 'Fundament',
    title: 'Einmaleins sicher abrufen',
    subtitle: 'Multiplikation als Basis für Quadratzahlen',
    tutorTip:
      'Wer sicher malnimmt (besonders 3·3, 4·4, 6·6, 8·8), hat beim Quadrieren später sofort freie Fahrt.',
    celebrationText: 'Top! Das Einmaleins läuft.',
    learnGuide: {
      explanation:
        'Malnehmen bedeutet, dieselbe Zahl mehrfach zusammenzuzählen. Du kannst schwierige Aufgaben in eine 5er-Aufgabe und den Rest zerlegen.',
      workedExample: {
        problem: '7 · 6 = ?',
        steps: [
          '5 · 6 = 30',
          '2 · 6 = 12',
          'Zusammen: 30 + 12 = 42',
        ],
        answer: '42',
      },
      visualAid: { type: 'dot_grid', rows: 4, cols: 6 },
    },
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [6, 4],
        [7, 6],
        [8, 5],
        [9, 4],
        [7, 8],
        [6, 8],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a * b;
      return {
        id: `py-04-q-${i}`,
        stepId: 'py-04',
        prompt: `${a} · ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Denke an 5 · ${b} = ${5 * b} und rechne den Rest dazu.`,
      };
    },
  },
  {
    id: 'py-05',
    order: 5,
    stageId: 'py_grundlagen',
    stageTitle: '1. Zahlen & Grundrechnen',
    gradeLabel: 'Fundament',
    title: 'Einfaches Teilen',
    subtitle: 'Umkehraufgabe zum Einmaleins verstehen',
    tutorTip:
      'Teilen ist die Umkehrung vom Malnehmen — genauso ist die Wurzel gleich die Umkehrung vom Quadrieren.',
    celebrationText: 'Super! Damit steht das gesamte Rechen-Fundament.',
    learnGuide: {
      explanation:
        'Stelle dir beim Teilen die umgekehrte Malaufgabe vor: „Welche Zahl mal den Teiler ergibt die große Zahl?“',
      workedExample: {
        problem: '36 : 4 = ?',
        steps: [
          'Frage rückwärts: ? · 4 = 36',
          '9 · 4 = 36 → also ist 36 : 4 = 9',
        ],
        answer: '9',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const items: Array<[number, number]> = [
        [24, 6],
        [36, 4],
        [45, 5],
        [56, 7],
        [48, 8],
        [63, 9],
      ];
      const [total, div] = pick(items, i);
      return {
        id: `py-05-q-${i}`,
        stepId: 'py-05',
        prompt: `${total} : ${div} = ?`,
        inputMode: 'number',
        correctAnswer: String(total / div),
        hint: `Welche Zahl mal ${div} ergibt ${total}?`,
      };
    },
  },

  // =========================================================================
  // STUFE 2: QUADRATZAHLEN (a²)
  // =========================================================================
  {
    id: 'py-06',
    order: 6,
    stageId: 'py_quadrate',
    stageTitle: '2. Quadratzahlen (a²)',
    gradeLabel: 'Vorstufe 1',
    title: 'Was bedeutet „hoch 2“ (a²)?',
    subtitle: 'Eine Zahl mit sich selbst malnehmen — nicht mal 2!',
    tutorTip:
      'Die häufigste Falle beim Pythagoras: 3² ist NICHT 3·2=6, sondern ein Quadrat aus 3·3=9 Kästchen!',
    celebrationText: 'Volltreffer! Du weißt genau, dass „hoch 2“ eine Quadratfläche meint.',
    learnGuide: {
      explanation:
        '„3²“ spricht man „3 hoch 2“ oder „3 zum Quadrat“. Das bedeutet: Ein Quadrat mit der Seitenlänge 3. Man rechnet die Zahl mal sich selbst: 3 · 3 = 9 (niemals 3 · 2!).',
      workedExample: {
        problem: 'Wie groß ist 4²?',
        steps: [
          '4² bedeutet ein Quadrat mit 4 Kästchen Breite und 4 Kästchen Höhe.',
          'Rechne: 4 · 4 = 16',
        ],
        answer: '16',
      },
      visualAid: { type: 'square_grid', side: 4, ask: 'area' },
    },
    generateQuestion: (i): MicroQuestion => {
      const sides = [3, 4, 5, 2, 6, 3];
      const s = pick(sides, i);
      const ans = s * s;
      return {
        id: `py-06-q-${i}`,
        stepId: 'py-06',
        prompt: `Wie viele Kästchen hat dieses Quadrat (${s}²)?`,
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [s * 2, ans + s, Math.max(1, ans - 1)]),
        correctAnswer: String(ans),
        hint: `„${s} hoch 2“ heißt ${s} · ${s} (nicht ${s} · 2).`,
        visualAid: { type: 'square_grid', side: s, ask: 'area' },
      };
    },
  } as MicroStep,
  {
    id: 'py-07',
    order: 7,
    stageId: 'py_quadrate',
    stageTitle: '2. Quadratzahlen (a²)',
    gradeLabel: 'Vorstufe 1',
    title: 'Kleine Quadratzahlen (1² bis 6²)',
    subtitle: 'Die wichtigsten kleinen Quadrate sicher ausrechnen',
    tutorTip:
      '3² = 9, 4² = 16, 5² = 25 und 6² = 36 kommen fast in jeder ersten Pythagoras-Aufgabe vor.',
    celebrationText: 'Super! Die kleinen Quadratzahlen bis 6² sitzen.',
    learnGuide: {
      explanation:
        'Multipliziere die Zahl immer mit sich selbst: 1² = 1, 2² = 4, 3² = 9, 4² = 16, 5² = 25, 6² = 36.',
      workedExample: {
        problem: '5² = ?',
        steps: ['5² = 5 · 5', '5 · 5 = 25'],
        answer: '25',
      },
      visualAid: { type: 'square_grid', side: 5, ask: 'area' },
    },
    generateQuestion: (i): MicroQuestion => {
      const bases = [3, 5, 4, 6, 2, 1];
      const b = pick(bases, i);
      return {
        id: `py-07-q-${i}`,
        stepId: 'py-07',
        prompt: `${b}² = ?`,
        inputMode: 'number',
        correctAnswer: String(b * b),
        hint: `Rechne ${b} · ${b}.`,
      };
    },
  },
  {
    id: 'py-08',
    order: 8,
    stageId: 'py_quadrate',
    stageTitle: '2. Quadratzahlen (a²)',
    gradeLabel: 'Vorstufe 1',
    title: 'Mittlere Quadratzahlen (7² bis 15²)',
    subtitle: 'Größere Quadratzahlen für Tripel wie 5-12-13 oder 8-15-17',
    tutorTip:
      'Für 12² hilft halbschriftlich: 12 · 10 = 120 und 12 · 2 = 24 → 144. Oder kurz auswendig merken: 12² = 144, 13² = 169.',
    celebrationText: 'Stark! Auch bis 15² bist du jetzt sicher unterwegs.',
    learnGuide: {
      explanation:
        'Ab 10² kannst du die Zahl beim Rechnen aufteilen (z. B. 12 · 12 = 12 · 10 + 12 · 2) oder dir die Schlüsselzahlen merken: 10² = 100, 11² = 121, 12² = 144, 13² = 169, 15² = 225.',
      workedExample: {
        problem: '12² = ?',
        steps: [
          '12 · 10 = 120',
          '12 · 2 = 24',
          '120 + 24 = 144',
        ],
        answer: '144',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const bases = [8, 10, 12, 9, 7, 13];
      const b = pick(bases, i);
      return {
        id: `py-08-q-${i}`,
        stepId: 'py-08',
        prompt: `${b}² = ?`,
        inputMode: 'number',
        correctAnswer: String(b * b),
        hint: b >= 10 ? `Zerlege ${b} · ${b} in (${b} · 10) + (${b} · ${b - 10}).` : `Rechne ${b} · ${b}.`,
      };
    },
  },
  {
    id: 'py-09',
    order: 9,
    stageId: 'py_quadrate',
    stageTitle: '2. Quadratzahlen (a²)',
    gradeLabel: 'Vorstufe 1',
    title: 'Zwei Quadrate addieren (a² + b²)',
    subtitle: 'Erst beide Zahlen quadrieren, dann zusammenzählen',
    tutorTip:
      'Genau das ist die linke Seite von a² + b² = c². Immer erst beide Quadrate ausrechnen, NIE (3 + 4)² rechnen!',
    celebrationText: 'Mega! Du rechnest a² + b² völlig fehlerfrei!',
    learnGuide: {
      explanation:
        'Bei 3² + 4² gilt „Potenz vor Strich“: Rechne zuerst jedes Quadrat einzeln aus und addiere erst ganz am Schluss die beiden Ergebnisse.',
      workedExample: {
        problem: '3² + 4² = ?',
        steps: [
          '3² = 3 · 3 = 9',
          '4² = 4 · 4 = 16',
          'Addieren: 9 + 16 = 25',
        ],
        answer: '25',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [3, 4],
        [6, 8],
        [5, 12],
        [1, 2],
        [2, 4],
        [9, 12],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a * a + b * b;
      return {
        id: `py-09-q-${i}`,
        stepId: 'py-09',
        prompt: `${a}² + ${b}² = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Erst ${a}² = ${a * a} und ${b}² = ${b * b}, dann ${a * a} + ${b * b}.`,
      };
    },
  },
  {
    id: 'py-10',
    order: 10,
    stageId: 'py_quadrate',
    stageTitle: '2. Quadratzahlen (a²)',
    gradeLabel: 'Vorstufe 1',
    title: 'Zwei Quadrate abziehen (c² − a²)',
    subtitle: 'Erst quadrieren, dann die kleinere Fläche abziehen',
    tutorTip:
      'Das brauchen wir bald, wenn c und eine kurze Seite gegeben sind!',
    celebrationText: 'Klasse! Auch Quadrate abziehen klappt perfekt.',
    learnGuide: {
      explanation:
        'Rechne wieder zuerst die beiden Quadratzahlen einzeln aus. Ziehe danach die kleinere Zahl von der größeren ab.',
      workedExample: {
        problem: '5² − 3² = ?',
        steps: [
          '5² = 25',
          '3² = 9',
          'Abziehen: 25 − 9 = 16',
        ],
        answer: '16',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [5, 3],
        [5, 4],
        [10, 6],
        [10, 8],
        [13, 5],
        [13, 12],
      ];
      const [c, a] = pick(pairs, i);
      const ans = c * c - a * a;
      return {
        id: `py-10-q-${i}`,
        stepId: 'py-10',
        prompt: `${c}² − ${a}² = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Erst ${c}² = ${c * c} und ${a}² = ${a * a}, dann ${c * c} − ${a * a}.`,
      };
    },
  },

  // =========================================================================
  // STUFE 3: QUADRATWURZELN (√)
  // =========================================================================
  {
    id: 'py-11',
    order: 11,
    stageId: 'py_wurzeln',
    stageTitle: '3. Quadratwurzeln (√)',
    gradeLabel: 'Vorstufe 2',
    title: 'Die Wurzel am Quadrat verstehen',
    subtitle: 'Wurzelziehen heißt: Aus der Fläche die Seitenlänge finden',
    tutorTip:
      'Statt abstrakter Formeln: „Das Quadrat hat 25 Kästchen. Wie lang ist eine Seite?“ Das ist genau √25 = 5!',
    celebrationText: 'Aha-Moment geschafft! Du hast verstanden, was eine Wurzel ist.',
    learnGuide: {
      explanation:
        'Die Wurzel (√) ist einfach die Rückwärts-Taste zu „hoch 2“. Wenn du die Fläche eines Quadrats kennst (z. B. 16 Kästchen), fragt √16: „Wie lang ist eine Seite dieses Quadrats?“',
      workedExample: {
        problem: '√16 = ?',
        steps: [
          'Welche Zahl mal sich selbst ergibt 16?',
          '4 · 4 = 16 → also ist eine Seite 4 lang.',
        ],
        answer: '4',
      },
      visualAid: { type: 'square_grid', side: 4, ask: 'side' },
    },
    generateQuestion: (i): MicroQuestion => {
      const sides = [3, 5, 4, 6, 2, 7];
      const s = pick(sides, i);
      const area = s * s;
      return {
        id: `py-11-q-${i}`,
        stepId: 'py-11',
        prompt: `Ein Quadrat hat ${area} Kästchen. Wie lang ist eine Seite (√${area})?`,
        inputMode: 'choice',
        options: makeChoiceOptions(s, [s + 1, Math.max(1, s - 1), area / 2]),
        correctAnswer: String(s),
        hint: `Welche Zahl mal sich selbst ergibt ${area}?`,
        visualAid: { type: 'square_grid', side: s, ask: 'side' },
      };
    },
  },
  {
    id: 'py-12',
    order: 12,
    stageId: 'py_wurzeln',
    stageTitle: '3. Quadratwurzeln (√)',
    gradeLabel: 'Vorstufe 2',
    title: 'Glatte Wurzeln bis √169',
    subtitle: 'Wurzeln sicher im Kopf erkennen',
    tutorTip:
      '√9=3, √16=4, √25=5, √36=6, √64=8, √100=10, √144=12, √169=13.',
    celebrationText: 'Stark! Du ziehst glatte Wurzeln jetzt im Schlaf.',
    learnGuide: {
      explanation:
        'Frage dich bei jedem Wurzelzeichen √ einfach: „Welche Zahl zum Quadrat ergibt die Zahl unter dem Dach?“',
      workedExample: {
        problem: '√100 = ?',
        steps: ['Welche Zahl mal sich selbst ist 100?', '10 · 10 = 100 → √100 = 10'],
        answer: '10',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const roots = [5, 8, 10, 6, 12, 13];
      const r = pick(roots, i);
      return {
        id: `py-12-q-${i}`,
        stepId: 'py-12',
        prompt: `√${r * r} = ?`,
        inputMode: 'number',
        correctAnswer: String(r),
        hint: `Welche Zahl mal sich selbst ergibt ${r * r}?`,
      };
    },
  },

  // =========================================================================
  // STUFE 4: GLEICHUNGEN UMSTELLEN
  // =========================================================================
  {
    id: 'py-13',
    order: 13,
    stageId: 'py_gleichungen',
    stageTitle: '4. Gleichungen umstellen',
    gradeLabel: 'Vorstufe 3',
    title: 'Einfache Plus-Gleichungen lösen',
    subtitle: 'Die fehlende Zahl durch Minusrechnen finden',
    tutorTip:
      'Genau das passiert, wenn beim Pythagoras eine Kathete gesucht ist: erst Minus rechnen, um das fehlende Quadrat allein zu haben.',
    celebrationText: 'Klasse! Du kannst fehlende Zahlen sicher auf eine Seite holen.',
    learnGuide: {
      explanation:
        'Wenn zwei Dinge zusammen eine Summe ergeben (z. B. x + 9 = 25), findest du den fehlenden Teil mit der Umkehrung: Summe minus den bekannten Teil.',
      workedExample: {
        problem: 'x + 9 = 25   →   x = ?',
        steps: ['Auf beiden Seiten − 9 rechnen', 'x = 25 − 9 = 16'],
        answer: '16',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const items: Array<[number, number]> = [
        [9, 25],
        [16, 25],
        [36, 100],
        [64, 100],
        [25, 169],
        [144, 169],
      ];
      const [known, total] = pick(items, i);
      return {
        id: `py-13-q-${i}`,
        stepId: 'py-13',
        prompt: `x + ${known} = ${total}   →   x = ?`,
        inputMode: 'number',
        correctAnswer: String(total - known),
        hint: `Umkehraufgabe: Rechne ${total} − ${known}.`,
      };
    },
  },
  {
    id: 'py-14',
    order: 14,
    stageId: 'py_gleichungen',
    stageTitle: '4. Gleichungen umstellen',
    gradeLabel: 'Vorstufe 3',
    title: 'Quadrat-Gleichungen lösen (a² + 16 = 25)',
    subtitle: 'Erst nach a² auflösen, dann die Wurzel ziehen',
    tutorTip:
      'Wenn dieser Schritt sitzt, kann der Schüler praktisch schon den umgestellten Satz des Pythagoras!',
    celebrationText: 'Hammer! Du kannst Quadrat-Gleichungen Schritt für Schritt lösen.',
    learnGuide: {
      explanation:
        'Hier stecken zwei kleine Schritte drin: 1. Finde zuerst heraus, wie groß a² ist (Minus rechnen). 2. Ziehe danach die Wurzel, um a zu erhalten.',
      workedExample: {
        problem: 'a² + 16 = 25   →   a = ?',
        steps: [
          'Schritt 1: a² = 25 − 16 = 9',
          'Schritt 2: Wurzel ziehen → a = √9 = 3',
        ],
        answer: '3',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const triples: Array<[number, number, number]> = [
        [3, 4, 5],
        [4, 3, 5],
        [6, 8, 10],
        [8, 6, 10],
        [5, 12, 13],
        [12, 5, 13],
      ];
      const [a, b, c] = pick(triples, i);
      return {
        id: `py-14-q-${i}`,
        stepId: 'py-14',
        prompt: `a² + ${b * b} = ${c * c}   →   a = ?`,
        inputMode: 'number',
        correctAnswer: String(a),
        hint: `Erst a² = ${c * c} − ${b * b} = ${a * a}. Dann die Wurzel aus ${a * a}!`,
      };
    },
  },

  // =========================================================================
  // STUFE 5: RECHTWINKLIGE DREIECKE
  // =========================================================================
  {
    id: 'py-15',
    order: 15,
    stageId: 'py_dreiecke',
    stageTitle: '5. Rechtwinklige Dreiecke',
    gradeLabel: 'Geometrie-Basis',
    title: 'Den rechten Winkel (90°) erkennen',
    subtitle: 'Eine Ecke wie bei einem Blatt Papier oder Tisch',
    tutorTip:
      'Ohne 90°-Winkel gilt der Satz des Pythagoras NICHT! Schaut euch das kleine Kästchen mit Punkt im Winkel an.',
    celebrationText: 'Super! Den rechten Winkel erkennst du auf einen Blick.',
    learnGuide: {
      explanation:
        'Ein rechter Winkel hat genau 90° — genau wie die Ecke eines Geodreiecks, eines Buchs oder eines Türrahmens. In Zeichnungen markiert man ihn oft mit einem Viertelkreis mit Punkt.',
      workedExample: {
        problem: 'Woran erkennst du einen rechten Winkel?',
        steps: [
          'Die beiden Linien stehen genau senkrecht aufeinander (wie ein L).',
          'Er misst genau 90°.',
        ],
        answer: 'Ja, genau 90°',
      },
      visualAid: { type: 'angle_check', degrees: 90 },
    },
    generateQuestion: (i): MicroQuestion => {
      const angles = [90, 55, 90, 125, 90, 45];
      const deg = pick(angles, i);
      const isRight = deg === 90;
      return {
        id: `py-15-q-${i}`,
        stepId: 'py-15',
        prompt: 'Ist das ein rechter Winkel (90°)?',
        inputMode: 'choice',
        options: ['Ja, genau 90°', 'Nein, kein rechter Winkel'],
        correctAnswer: isRight ? 'Ja, genau 90°' : 'Nein, kein rechter Winkel',
        hint: 'Vergleiche mit der Ecke eines Blatts Papier (ein gerades L = 90°).',
        visualAid: { type: 'angle_check', degrees: deg },
      };
    },
  },
  {
    id: 'py-16',
    order: 16,
    stageId: 'py_dreiecke',
    stageTitle: '5. Rechtwinklige Dreiecke',
    gradeLabel: 'Geometrie-Basis',
    title: 'Rechtwinklige Dreiecke erkennen',
    subtitle: 'Sehen, ob das Dreieck eine 90°-Ecke hat',
    tutorTip:
      'Nur wenn das Dreieck einen rechten Winkel (das Punktsymbol) hat, darf Pythagoras angewendet werden.',
    celebrationText: 'Klasse! Du prüfst sofort, ob ein Dreieck rechtwinklig ist.',
    learnGuide: {
      explanation:
        'Ein Dreieck heißt „rechtwinklig“, wenn genau eine seiner drei Ecken ein rechter Winkel (90°) ist.',
      workedExample: {
        problem: 'Ist dieses Dreieck rechtwinklig?',
        steps: [
          'Suche das Viertelkreis-Symbol mit Punkt (90°).',
          'Ist es da, liegt ein rechter Winkel vor → Ja!',
        ],
        answer: 'Ja, rechtwinklig',
      },
      visualAid: {
        type: 'right_triangle',
        aLabel: 'a',
        bLabel: 'b',
        cLabel: 'c',
        highlight: 'right_angle',
        isRight: true,
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<{ isRight: boolean; rotation: 0 | 90 | 180 | 270 }> = [
        { isRight: true, rotation: 0 },
        { isRight: false, rotation: 0 },
        { isRight: true, rotation: 90 },
        { isRight: false, rotation: 180 },
        { isRight: true, rotation: 180 },
        { isRight: true, rotation: 270 },
      ];
      const item = pick(cases, i);
      return {
        id: `py-16-q-${i}`,
        stepId: 'py-16',
        prompt: 'Hat dieses Dreieck einen rechten Winkel (90°)?',
        inputMode: 'choice',
        options: ['Ja, rechtwinklig', 'Nein, nicht rechtwinklig'],
        correctAnswer: item.isRight ? 'Ja, rechtwinklig' : 'Nein, nicht rechtwinklig',
        hint: 'Schau, ob eine Ecke das 90°-Winkelsymbol (Viertelkreis mit Punkt) hat.',
        visualAid: {
          type: 'right_triangle',
          aLabel: 'a',
          bLabel: 'b',
          cLabel: 'c',
          highlight: item.isRight ? 'right_angle' : undefined,
          rotation: item.rotation,
          isRight: item.isRight,
        },
      };
    },
  },
  {
    id: 'py-17',
    order: 17,
    stageId: 'py_dreiecke',
    stageTitle: '5. Rechtwinklige Dreiecke',
    gradeLabel: 'Geometrie-Basis',
    title: 'Die Hypotenuse finden (auch gedreht!)',
    subtitle: 'Immer die Seite GEGENÜBER vom rechten Winkel',
    tutorTip:
      'Wichtigste Regel der ganzen Reihe: Die Hypotenuse heißt NICHT immer „c“! Sie liegt einfach immer gegenüber vom 90°-Winkel (und ist die längste Seite).',
    celebrationText: 'Genial! Du findest die Hypotenuse auch bei gedrehten Dreiecken sofort.',
    learnGuide: {
      explanation:
        'Stell dir vor, du stehst im rechten Winkel (90°) und schaust geradeaus auf die andere Seite des Dreiecks. Die Seite genau gegenüber ist immer die Hypotenuse — die längste Seite.',
      workedExample: {
        problem: 'Welche Seite ist die Hypotenuse (gegenüber vom 90°-Winkel)?',
        steps: [
          'Finde zuerst das 90°-Symbol.',
          'Die beiden Seiten, die den 90°-Winkel berühren, sind die Katheten.',
          'Die Seite schräg gegenüber (berührt den 90°-Winkel NICHT) ist die Hypotenuse.',
        ],
        answer: 'Die Seite gegenüber vom rechten Winkel',
      },
      visualAid: {
        type: 'right_triangle',
        aLabel: 'a',
        bLabel: 'b',
        cLabel: 'c',
        highlight: 'c',
        rotation: 90,
        isRight: true,
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<{
        a: string;
        b: string;
        c: string;
        rot: 0 | 90 | 180 | 270;
      }> = [
        { a: 'a', b: 'b', c: 'c', rot: 0 },
        { a: 'x', b: 'y', c: 'z', rot: 90 },
        { a: 'p', b: 'q', c: 'r', rot: 180 },
        { a: 'c', b: 'a', c: 'b', rot: 270 }, // Deliberate trap: 'b' is opposite right angle!
        { a: 's', b: 't', c: 'u', rot: 90 },
        { a: 'b', b: 'c', c: 'a', rot: 180 }, // 'a' is opposite right angle!
      ];
      const item = pick(cases, i);
      return {
        id: `py-17-q-${i}`,
        stepId: 'py-17',
        prompt: 'Welche Seite ist die Hypotenuse (gegenüber vom rechten Winkel)?',
        inputMode: 'choice',
        options: [item.a, item.b, item.c].sort(),
        correctAnswer: item.c,
        hint: 'Suche den 90°-Winkel. Welche Seite berührt diese Ecke NICHT, sondern liegt genau gegenüber?',
        visualAid: {
          type: 'right_triangle',
          aLabel: item.a,
          bLabel: item.b,
          cLabel: item.c,
          highlight: 'right_angle',
          rotation: item.rot,
          isRight: true,
        },
      };
    },
  },
  {
    id: 'py-18',
    order: 18,
    stageId: 'py_dreiecke',
    stageTitle: '5. Rechtwinklige Dreiecke',
    gradeLabel: 'Geometrie-Basis',
    title: 'Katheten & Hypotenuse unterscheiden',
    subtitle: 'Die beiden Seiten am 90°-Winkel heißen Katheten',
    tutorTip:
      'Eselsbrücke: „Kathete“ und „Kante am Winkel“ — die zwei Katheten bilden zusammen die 90°-Ecke.',
    celebrationText: 'Perfekt! Jetzt sitzt die Fachsprache (Katheten & Hypotenuse) bombenfest.',
    learnGuide: {
      explanation:
        'Die beiden kürzeren Seiten, die den rechten Winkel (90°) direkt einschließen, heißen Katheten. Die lange Seite gegenüber heißt Hypotenuse.',
      workedExample: {
        problem: 'Ein Dreieck hat die Seiten 6 cm, 8 cm und 10 cm. Welche Seite ist die Hypotenuse?',
        steps: [
          'Die längste Seite ist 10 cm.',
          'Also ist 10 cm die Hypotenuse; 6 cm und 8 cm sind die beiden Katheten.',
        ],
        answer: '10 cm',
      },
      visualAid: {
        type: 'right_triangle',
        aLabel: '6 cm',
        bLabel: '8 cm',
        cLabel: '10 cm',
        highlight: 'right_angle',
        isRight: true,
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const sets: Array<{ a: string; b: string; c: string; ask: 'hyp' | 'kat' }> = [
        { a: '3 cm', b: '4 cm', c: '5 cm', ask: 'hyp' },
        { a: '6 cm', b: '8 cm', c: '10 cm', ask: 'hyp' },
        { a: '5 cm', b: '12 cm', c: '13 cm', ask: 'hyp' },
        { a: '9 cm', b: '12 cm', c: '15 cm', ask: 'hyp' },
        { a: '8 cm', b: '15 cm', c: '17 cm', ask: 'hyp' },
        { a: '4 cm', b: '3 cm', c: '5 cm', ask: 'hyp' },
      ];
      const item = pick(sets, i);
      return {
        id: `py-18-q-${i}`,
        stepId: 'py-18',
        prompt: 'Welche der drei Seiten ist die Hypotenuse?',
        inputMode: 'choice',
        options: [item.a, item.b, item.c],
        correctAnswer: item.c,
        hint: 'Die Hypotenuse liegt gegenüber vom 90°-Winkel und ist immer die längste der drei Seiten.',
        visualAid: {
          type: 'right_triangle',
          aLabel: item.a,
          bLabel: item.b,
          cLabel: item.c,
          highlight: 'right_angle',
          isRight: true,
        },
      };
    },
  },

  // =========================================================================
  // STUFE 6: SATZ DES PYTHAGORAS (GLATTE ZAHLEN)
  // =========================================================================
  {
    id: 'py-19',
    order: 19,
    stageId: 'py_kern',
    stageTitle: '6. Satz des Pythagoras (glatte Zahlen)',
    gradeLabel: 'Kern-Verständnis',
    title: 'Die Flächen-Idee: a² + b² = c²',
    subtitle: 'Die beiden kleinen Quadrate zusammen sind genauso groß wie das große Quadrat',
    tutorTip:
      'Hier entsteht das echte Aha-Erlebnis: Pythagoras ist gar keine „komische Formel“, sondern das Zusammenlegen von zwei Flächen zu einer großen!',
    celebrationText: 'Bäm! Du hast die Kern-Idee vom Satz des Pythagoras verstanden!',
    learnGuide: {
      explanation:
        'Zeichnet man an jede Seite des rechtwinkligen Dreiecks ein Quadrat, dann gilt immer: Die beiden kleineren Quadrate (a² und b²) ergeben zusammen genau die Fläche des großen Quadrats (c²).',
      workedExample: {
        problem: 'Das rote Quadrat hat Fläche 9, das blaue Quadrat hat Fläche 16. Wie groß ist das große grüne Quadrat c²?',
        steps: [
          'Fläche a² = 9',
          'Fläche b² = 16',
          'Zusammen: c² = 9 + 16 = 25',
        ],
        answer: '25',
      },
      visualAid: { type: 'pythagoras_squares', a: 3, b: 4, c: 5, hide: 'c2' },
    },
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<{ a: number; b: number; c: number; hide: 'c2' | 'a2' }> = [
        { a: 3, b: 4, c: 5, hide: 'c2' },
        { a: 6, b: 8, c: 10, hide: 'c2' },
        { a: 3, b: 4, c: 5, hide: 'a2' },
        { a: 5, b: 12, c: 13, hide: 'c2' },
        { a: 6, b: 8, c: 10, hide: 'a2' },
        { a: 9, b: 12, c: 15, hide: 'c2' },
      ];
      const item = pick(cases, i);
      const ans = item.hide === 'c2' ? item.c * item.c : item.a * item.a;
      return {
        id: `py-19-q-${i}`,
        stepId: 'py-19',
        prompt:
          item.hide === 'c2'
            ? `Fläche a² = ${item.a * item.a} und Fläche b² = ${item.b * item.b}. Wie groß ist die große Fläche c²?`
            : `Große Fläche c² = ${item.c * item.c} und Fläche b² = ${item.b * item.b}. Wie groß ist die Fläche a²?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint:
          item.hide === 'c2'
            ? `Rechne die beiden kleinen Flächen zusammen: ${item.a * item.a} + ${item.b * item.b}.`
            : `Ziehe von der großen Fläche ab: ${item.c * item.c} − ${item.b * item.b}.`,
        visualAid: { type: 'pythagoras_squares', a: item.a, b: item.b, c: item.c, hide: item.hide },
      };
    },
  },
  {
    id: 'py-20',
    order: 20,
    stageId: 'py_kern',
    stageTitle: '6. Satz des Pythagoras (glatte Zahlen)',
    gradeLabel: 'Kern-Verständnis',
    title: 'Hypotenuse c berechnen (c² = a² + b²)',
    subtitle: 'In 3 ruhigen Schritten von a und b zur langen Seite c',
    tutorTip:
      'Immer dasselbe Rezept: 1. Quadrieren (a² und b²), 2. Addieren, 3. Wurzel ziehen! Nichts überspringen.',
    celebrationText: 'Stark! Du hast die Hypotenuse c komplett selbst berechnet!',
    learnGuide: {
      explanation:
        'Wenn beide Katheten (am rechten Winkel) bekannt sind, berechnest du die lange Seite c in genau 3 Schritten:',
      workedExample: {
        problem: 'a = 3 cm, b = 4 cm. Wie lang ist c?',
        steps: [
          '1. Quadrate bilden: a² = 3² = 9 und b² = 4² = 16',
          '2. Zusammenzählen: c² = 9 + 16 = 25',
          '3. Wurzel ziehen: c = √25 = 5 cm',
        ],
        answer: '5',
      },
      visualAid: {
        type: 'right_triangle',
        aLabel: '3 cm',
        bLabel: '4 cm',
        cLabel: 'c = ?',
        highlight: 'c',
        isRight: true,
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const triples: Array<[number, number, number]> = [
        [3, 4, 5],
        [6, 8, 10],
        [5, 12, 13],
        [9, 12, 15],
        [8, 15, 17],
        [12, 16, 20],
      ];
      const [a, b, c] = pick(triples, i);
      return {
        id: `py-20-q-${i}`,
        stepId: 'py-20',
        prompt: `Berechne die Hypotenuse c (in cm): a = ${a} cm, b = ${b} cm`,
        inputMode: 'number',
        correctAnswer: String(c),
        hint: `1) ${a}² = ${a * a}, ${b}² = ${b * b}. 2) ${a * a} + ${b * b} = ${c * c}. 3) √${c * c} = ?`,
        visualAid: {
          type: 'right_triangle',
          aLabel: `${a} cm`,
          bLabel: `${b} cm`,
          cLabel: 'c = ?',
          highlight: 'c',
          isRight: true,
        },
      };
    },
  },
  {
    id: 'py-21',
    order: 21,
    stageId: 'py_kern',
    stageTitle: '6. Satz des Pythagoras (glatte Zahlen)',
    gradeLabel: 'Kern-Verständnis',
    title: 'Hypotenuse berechnen (gedreht & andere Buchstaben)',
    subtitle: 'Nicht von x, y, z oder Drehungen verwirren lassen',
    tutorTip:
      'Hier testen wir, ob das Prinzip wirklich verstanden ist — nicht bloß „a, b, c“ auswendig.',
    celebrationText: 'Klasse! Dich trickst kein gedrehtes Dreieck mehr aus!',
    learnGuide: {
      explanation:
        'Egal wie das Dreieck gedreht ist oder ob die Seiten x, y, z heißen: Die beiden Seiten am rechten Winkel werden quadriert und addiert. Daraus ziehst du die Wurzel.',
      workedExample: {
        problem: 'Katheten sind 6 cm und 8 cm (gedreht). Wie lang ist die Hypotenuse z?',
        steps: [
          'Die Seiten am 90°-Winkel sind 6 und 8.',
          'z² = 6² + 8² = 36 + 64 = 100',
          'z = √100 = 10 cm',
        ],
        answer: '10',
      },
      visualAid: {
        type: 'right_triangle',
        aLabel: '6 cm',
        bLabel: '8 cm',
        cLabel: 'z = ?',
        highlight: 'c',
        rotation: 90,
        isRight: true,
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<{ a: number; b: number; c: number; label: string; rot: 90 | 180 | 270 }> = [
        { a: 6, b: 8, c: 10, label: 'z', rot: 90 },
        { a: 3, b: 4, c: 5, label: 'x', rot: 180 },
        { a: 5, b: 12, c: 13, label: 'y', rot: 270 },
        { a: 9, b: 12, c: 15, label: 'a', rot: 90 },
        { a: 8, b: 15, c: 17, label: 'b', rot: 180 },
        { a: 12, b: 16, c: 20, label: 'h', rot: 270 },
      ];
      const item = pick(cases, i);
      return {
        id: `py-21-q-${i}`,
        stepId: 'py-21',
        prompt: `Wie lang ist die Hypotenuse ${item.label} (in cm)?`,
        inputMode: 'number',
        correctAnswer: String(item.c),
        hint: `Am 90°-Winkel liegen ${item.a} cm und ${item.b} cm → ${item.a}² + ${item.b}² = ${item.c * item.c} → √${item.c * item.c}.`,
        visualAid: {
          type: 'right_triangle',
          aLabel: `${item.a} cm`,
          bLabel: `${item.b} cm`,
          cLabel: `${item.label} = ?`,
          highlight: 'right_angle',
          rotation: item.rot,
          isRight: true,
        },
      };
    },
  },
  {
    id: 'py-22',
    order: 22,
    stageId: 'py_kern',
    stageTitle: '6. Satz des Pythagoras (glatte Zahlen)',
    gradeLabel: 'Kern-Verständnis',
    title: 'Kathete a oder b berechnen (umstellen!)',
    subtitle: 'Wenn die lange Seite c schon bekannt ist: Minus rechnen!',
    tutorTip:
      'Merkhilfe: „Ist die längste Seite gesucht → PLUS. Ist eine kürzere Kathete gesucht → MINUS!“',
    celebrationText: 'Riesen-Schritt! Du kannst den Satz des Pythagoras auch rückwärts anwenden!',
    learnGuide: {
      explanation:
        'Wenn die lange Hypotenuse c schon gegeben ist und eine kürzere Seite (Kathete) fehlt, muss man vom großen Quadrat das bekannte kleine Quadrat abziehen.',
      workedExample: {
        problem: 'c = 5 cm, b = 4 cm. Wie lang ist die Kathete a?',
        steps: [
          '1. Quadrate: c² = 5² = 25 und b² = 4² = 16',
          '2. Minus rechnen: a² = 25 − 16 = 9',
          '3. Wurzel ziehen: a = √9 = 3 cm',
        ],
        answer: '3',
      },
      visualAid: {
        type: 'right_triangle',
        aLabel: 'a = ?',
        bLabel: '4 cm',
        cLabel: '5 cm',
        highlight: 'a',
        isRight: true,
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const triples: Array<[number, number, number]> = [
        [3, 4, 5],
        [4, 3, 5],
        [6, 8, 10],
        [8, 6, 10],
        [5, 12, 13],
        [12, 5, 13],
      ];
      const [missingA, knownB, c] = pick(triples, i);
      return {
        id: `py-22-q-${i}`,
        stepId: 'py-22',
        prompt: `Die Hypotenuse ist c = ${c} cm, eine Kathete ist b = ${knownB} cm. Wie lang ist a?`,
        inputMode: 'number',
        correctAnswer: String(missingA),
        hint: `Weil eine kurze Seite gesucht ist, rechne MINUS: ${c}² − ${knownB}² = ${c * c} − ${knownB * knownB} = ${missingA * missingA}. Dann √${missingA * missingA}.`,
        visualAid: {
          type: 'right_triangle',
          aLabel: 'a = ?',
          bLabel: `${knownB} cm`,
          cLabel: `${c} cm`,
          highlight: 'a',
          isRight: true,
        },
      };
    },
  },
  {
    id: 'py-23',
    order: 23,
    stageId: 'py_kern',
    stageTitle: '6. Satz des Pythagoras (glatte Zahlen)',
    gradeLabel: 'Kern-Verständnis',
    title: 'Prüfen: Ist das Dreieck rechtwinklig?',
    subtitle: 'Mit a² + b² = c² testen, ob ein rechter Winkel vorliegt',
    tutorTip:
      'Praktisches Beispiel aus dem Handwerk: Maurer prüfen mit einer 3-4-5-Schnur (30-40-50 cm), ob eine Hausecke genau 90° hat!',
    celebrationText: 'Top! Du nutzt Pythagoras jetzt wie ein Profi zum Prüfen von Winkeln.',
    learnGuide: {
      explanation:
        'Du bekommst alle 3 Seitenlängen. Nimm die beiden kürzeren Seiten, quadriere sie und zähle sie zusammen. Kommt genau das Quadrat der längsten Seite heraus, hat das Dreieck einen 90°-Winkel!',
      workedExample: {
        problem: 'Seiten: 5 cm, 6 cm und 8 cm. Ist das Dreieck rechtwinklig?',
        steps: [
          'Kürzere Seiten: 5² + 6² = 25 + 36 = 61',
          'Längste Seite: 8² = 64',
          '61 ≠ 64 → Nein, nicht rechtwinklig!',
        ],
        answer: 'Nein, nicht rechtwinklig',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<{ a: number; b: number; c: number; isRight: boolean }> = [
        { a: 3, b: 4, c: 5, isRight: true },
        { a: 4, b: 5, c: 6, isRight: false },
        { a: 6, b: 8, c: 10, isRight: true },
        { a: 5, b: 7, c: 9, isRight: false },
        { a: 5, b: 12, c: 13, isRight: true },
        { a: 6, b: 7, c: 10, isRight: false },
      ];
      const item = pick(cases, i);
      return {
        id: `py-23-q-${i}`,
        stepId: 'py-23',
        prompt: `Ein Dreieck hat die Seiten ${item.a} cm, ${item.b} cm und ${item.c} cm. Ist es rechtwinklig?`,
        inputMode: 'choice',
        options: ['Ja, rechtwinklig', 'Nein, nicht rechtwinklig'],
        correctAnswer: item.isRight ? 'Ja, rechtwinklig' : 'Nein, nicht rechtwinklig',
        hint: `Prüfe: Ist ${item.a}² + ${item.b}² (${item.a * item.a + item.b * item.b}) gleich ${item.c}² (${item.c * item.c})?`,
      };
    },
  },

  // =========================================================================
  // STUFE 7: ALLTAG & TASCHENRECHNER (ZIEL: SDP)
  // =========================================================================
  {
    id: 'py-24',
    order: 24,
    stageId: 'py_alltag',
    stageTitle: '7. Alltag & Taschenrechner (Ziel: SDP)',
    gradeLabel: 'Anwendung',
    title: 'Alltagsaufgaben mit glatten Zahlen (Leiter & Wand)',
    subtitle: 'Im Alltagstext das versteckte rechtwinklige Dreieck erkennen',
    tutorTip:
      'Immer zuerst klären: „Wo ist der rechte Winkel (Wand + Boden) und ist die schräge Leiter (Hypotenuse) oder die Wand/Abstand (Kathete) gesucht?“',
    celebrationText: 'Klasse! Du erkennst Pythagoras jetzt sogar in Alltagsgeschichten.',
    learnGuide: {
      explanation:
        'Eine Leiter lehnt an einer senkrechten Hauswand. Boden und Wand bilden einen rechten Winkel (90°). Die schräge Leiter ist die Hypotenuse!',
      workedExample: {
        problem: 'Eine Leiter steht 3 m von der Wand entfernt und reicht 4 m hoch. Wie lang ist die Leiter?',
        steps: [
          'Boden (3 m) und Wand (4 m) sind die Katheten.',
          'Leiter² = 3² + 4² = 9 + 16 = 25',
          'Leiter = √25 = 5 m',
        ],
        answer: '5',
      },
      visualAid: { type: 'ladder_wall', wallLabel: '4 m', groundLabel: '3 m', ladderLabel: '? m' },
    },
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<{
        prompt: string;
        wall: string;
        ground: string;
        ladder: string;
        ans: number;
        hint: string;
      }> = [
        {
          prompt: 'Eine Leiter steht 3 m von einer Wand weg und reicht 4 m hoch. Wie lang ist die Leiter (in m)?',
          wall: '4 m',
          ground: '3 m',
          ladder: '? m',
          ans: 5,
          hint: 'Die Leiter ist die lange Seite (Hypotenuse): 3² + 4² = 25 → √25.',
        },
        {
          prompt: 'Eine 5 m lange Leiter steht 3 m von der Wand weg. Wie hoch reicht sie an der Wand (in m)?',
          wall: '? m',
          ground: '3 m',
          ladder: '5 m',
          ans: 4,
          hint: 'Die Wandhöhe ist eine Kathete (kurze Seite): 5² − 3² = 25 − 9 = 16 → √16.',
        },
        {
          prompt: 'Ein Rechteck ist 6 cm breit und 8 cm lang. Wie lang ist die Diagonale (in cm)?',
          wall: '6 cm',
          ground: '8 cm',
          ladder: 'Diagonale ?',
          ans: 10,
          hint: 'Die Diagonale ist die Hypotenuse: 6² + 8² = 36 + 64 = 100 → √100.',
        },
        {
          prompt: 'Eine 13 m lange Feuerwehrleiter steht 5 m von der Wand entfernt. Wie hoch reicht sie (in m)?',
          wall: '? m',
          ground: '5 m',
          ladder: '13 m',
          ans: 12,
          hint: 'Wandhöhe ist eine Kathete: 13² − 5² = 169 − 25 = 144 → √144.',
        },
        {
          prompt: 'Eine Leiter steht 6 m von einer Wand entfernt und reicht 8 m hoch. Wie lang ist die Leiter (in m)?',
          wall: '8 m',
          ground: '6 m',
          ladder: '? m',
          ans: 10,
          hint: 'Die Leiter ist die Hypotenuse: 6² + 8² = 100 → √100.',
        },
        {
          prompt: 'Ein Tor ist 12 m breit und 5 m hoch. Wie lang ist eine schräge Stange von unten links nach oben rechts (in m)?',
          wall: '5 m',
          ground: '12 m',
          ladder: '? m',
          ans: 13,
          hint: 'Die schräge Stange ist die Hypotenuse: 5² + 12² = 25 + 144 = 169 → √169.',
        },
      ];
      const item = pick(cases, i);
      return {
        id: `py-24-q-${i}`,
        stepId: 'py-24',
        prompt: item.prompt,
        inputMode: 'number',
        correctAnswer: String(item.ans),
        hint: item.hint,
        visualAid: {
          type: 'ladder_wall',
          wallLabel: item.wall,
          groundLabel: item.ground,
          ladderLabel: item.ladder,
        },
      };
    },
  },
  {
    id: 'py-25',
    order: 25,
    stageId: 'py_alltag',
    stageTitle: '7. Alltag & Taschenrechner (Ziel: SDP)',
    gradeLabel: 'Anwendung',
    title: 'Wurzeln mit Taschenrechner & Runden',
    subtitle: 'Unglatte Wurzeln berechnen und auf 1 Nachkommastelle runden',
    tutorTip:
      'Ab hier kommt der Taschenrechner dazu! Gemeinsam üben: Ab der Ziffer 5 an der zweiten Stelle nach dem Komma wird aufgerundet.',
    celebrationText: 'Super! Den Taschenrechner und das Runden beherrschst du jetzt sicher.',
    learnGuide: {
      explanation:
        'Viele Wurzeln gehen nicht glatt auf (z. B. √20 = 4,472…). Tippe die Zahl in den Mini-Taschenrechner ein, drücke „√“ und runde auf 1 Nachkommastelle: Steht an der zweiten Stelle 0–4, bleibt die erste Stelle; bei 5–9 rundest du um 1 auf.',
      workedExample: {
        problem: 'Berechne √20 auf 1 Nachkommastelle gerundet.',
        steps: [
          'Taschenrechner: 20 → √ ergibt 4,4721…',
          'Die zweite Stelle nach dem Komma ist eine 7 (≥ 5 → aufrunden).',
          'Ergebnis: 4,5',
        ],
        answer: '4,5',
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const nums = [20, 10, 50, 30, 12, 40];
      const n = pick(nums, i);
      const exact = Math.sqrt(n);
      const rounded = exact.toFixed(1).replace('.', ',');
      return {
        id: `py-25-q-${i}`,
        stepId: 'py-25',
        prompt: `Berechne √${n} mit dem Taschenrechner (auf 1 Nachkommastelle gerundet):`,
        inputMode: 'number',
        correctAnswer: rounded,
        acceptedAnswers: [rounded, rounded.replace(',', '.')],
        hint: `Tippe ${n} ein und drücke √. Schau dann auf die 2. Nachkommastelle zum Runden!`,
        allowCalculator: true,
        numericTolerance: 0.11,
      };
    },
  },
  {
    id: 'py-26',
    order: 26,
    stageId: 'py_alltag',
    stageTitle: '7. Alltag & Taschenrechner (Ziel: SDP)',
    gradeLabel: 'Anwendung · SDP-Ziel',
    title: 'Pythagoras mit Kommazahlen (Alltags-Finale)',
    subtitle: 'Echte Alltagsprobleme mit dem Satz des Pythagoras & Rechner lösen',
    tutorTip:
      'Finale! Erst überlegen: Hypotenuse (Plus) oder Kathete (Minus)? Dann mit dem Rechner quadrieren, +/- rechnen, Wurzel ziehen und runden.',
    celebrationText: 'ZIEL ERREICHT! Du hast den Satz des Pythagoras von Grund auf gemeistert!',
    learnGuide: {
      explanation:
        'Nutze alle Bausteine zusammen: 1. Skizze anschauen (Plus für Hypotenuse, Minus für Kathete), 2. Quadrate mit dem Rechner berechnen, 3. Wurzel ziehen und auf 1 Nachkommastelle runden.',
      workedExample: {
        problem: 'Ein Rechteck ist 4 m breit und 7 m lang. Wie lang ist die Diagonale?',
        steps: [
          'Diagonale = Hypotenuse → Plus: d² = 4² + 7² = 16 + 49 = 65',
          'Wurzel im Rechner: √65 = 8,062…',
          'Auf 1 Nachkommastelle runden: 8,1 m',
        ],
        answer: '8,1',
      },
      visualAid: {
        type: 'right_triangle',
        aLabel: '4 m',
        bLabel: '7 m',
        cLabel: 'd = ?',
        highlight: 'c',
        isRight: true,
      },
    },
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<{
        prompt: string;
        aLabel: string;
        bLabel: string;
        cLabel: string;
        highlight: 'a' | 'c';
        rawAns: number;
        hint: string;
      }> = [
        {
          prompt: 'Eine 6 m lange Leiter steht 2 m von einer Wand weg. Wie hoch reicht sie (auf 1 Nachkommastelle in m)?',
          aLabel: 'h = ?',
          bLabel: '2 m',
          cLabel: '6 m',
          highlight: 'a',
          rawAns: Math.sqrt(36 - 4),
          hint: 'Wandhöhe ist eine Kathete → Minus: 6² − 2² = 32, dann √32.',
        },
        {
          prompt: 'Ein rechteckiger Tisch ist 4 m lang und 7 m breit. Wie lang ist die Diagonale (auf 1 Nachkommastelle in m)?',
          aLabel: '4 m',
          bLabel: '7 m',
          cLabel: 'd = ?',
          highlight: 'c',
          rawAns: Math.sqrt(16 + 49),
          hint: 'Diagonale ist die Hypotenuse → Plus: 4² + 7² = 65, dann √65.',
        },
        {
          prompt: 'Eine Rampe ist am Boden 5 m lang und 2 m hoch. Wie lang ist die schräge Auffahrt (auf 1 Nachkommastelle in m)?',
          aLabel: '2 m',
          bLabel: '5 m',
          cLabel: 'c = ?',
          highlight: 'c',
          rawAns: Math.sqrt(4 + 25),
          hint: 'Schräge Auffahrt ist die Hypotenuse → Plus: 2² + 5² = 29, dann √29.',
        },
        {
          prompt: 'Ein Zeltseil ist 5 m lang und 2 m von der Zeltstange entfernt im Boden befestigt. Wie hoch ist die Zeltstange (auf 1 Nachkommastelle in m)?',
          aLabel: 'h = ?',
          bLabel: '2 m',
          cLabel: '5 m',
          highlight: 'a',
          rawAns: Math.sqrt(25 - 4),
          hint: 'Höhe ist eine Kathete → Minus: 5² − 2² = 21, dann √21.',
        },
        {
          prompt: 'Ein Gartenweg geht 3 m nach rechts und 6 m nach oben. Wie lang ist die direkte Abkürzung quer rüber (auf 1 Nachkommastelle in m)?',
          aLabel: '3 m',
          bLabel: '6 m',
          cLabel: 'c = ?',
          highlight: 'c',
          rawAns: Math.sqrt(9 + 36),
          hint: 'Abkürzung ist die Hypotenuse → Plus: 3² + 6² = 45, dann √45.',
        },
        {
          prompt: 'Eine 8 m lange Leiter steht 3 m von der Hauswand weg. Wie hoch reicht sie (auf 1 Nachkommastelle in m)?',
          aLabel: 'h = ?',
          bLabel: '3 m',
          cLabel: '8 m',
          highlight: 'a',
          rawAns: Math.sqrt(64 - 9),
          hint: 'Höhe ist eine Kathete → Minus: 8² − 3² = 55, dann √55.',
        },
      ];
      const item = pick(cases, i);
      const rounded = item.rawAns.toFixed(1).replace('.', ',');
      return {
        id: `py-26-q-${i}`,
        stepId: 'py-26',
        prompt: item.prompt,
        inputMode: 'number',
        correctAnswer: rounded,
        acceptedAnswers: [rounded, rounded.replace(',', '.')],
        hint: item.hint,
        allowCalculator: true,
        numericTolerance: 0.15,
        visualAid: {
          type: 'right_triangle',
          aLabel: item.aLabel,
          bLabel: item.bLabel,
          cLabel: item.cLabel,
          highlight: item.highlight,
          isRight: true,
        },
      };
    },
  },
];

export const PYTHAGORAS_STEPS: MicroStep[] = RAW_PYTHAGORAS_STEPS.map((step) => ({
  ...step,
  targetSeconds: PYTHAGORAS_TARGET_SECONDS[step.id] ?? 30,
}));
