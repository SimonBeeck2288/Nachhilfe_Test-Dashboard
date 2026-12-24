import type { MicroQuestion, MicroStep } from './types';

function makeChoiceOptions(correct: number | string, distractors: Array<number | string>): string[] {
  const unique = new Set<string>([String(correct)]);
  for (const d of distractors) {
    unique.add(String(d));
  }
  const arr = Array.from(unique).slice(0, 4);
  // Deterministic gentle sort so numeric answers are easy to scan without confusion
  const allNumeric = arr.every((v) => !Number.isNaN(Number(v.replace(',', '.'))));
  if (allNumeric) {
    return arr.sort((a, b) => Number(a.replace(',', '.')) - Number(b.replace(',', '.')));
  }
  return arr;
}

function pick<T>(items: T[], index: number): T {
  const safeIndex = Math.abs(index) % items.length;
  return items[safeIndex];
}

export const MICRO_STAGES: Array<{ id: MicroStep['stageId']; title: string; gradeRange: string; color: string }> = [
  { id: 'zahlen_basis', title: '1. Zahlen verstehen', gradeRange: 'Klasse 1', color: '#0EA5E9' },
  { id: 'addition', title: '2. Plus rechnen (Addition)', gradeRange: 'Klasse 1–3', color: '#10B981' },
  { id: 'subtraktion', title: '3. Minus rechnen (Subtraktion)', gradeRange: 'Klasse 1–3', color: '#14B8A6' },
  { id: 'multiplikation', title: '4. Malnehmen (Einmaleins)', gradeRange: 'Klasse 2–4', color: '#6366F1' },
  { id: 'division_regeln', title: '5. Teilen & Rechenregeln', gradeRange: 'Klasse 3–5', color: '#8B5CF6' },
  { id: 'brueche_dezimal', title: '6. Brüche & Kommazahlen', gradeRange: 'Klasse 5–7', color: '#EC4899' },
  { id: 'negativ_groessen', title: '7. Negative Zahlen & Einheiten', gradeRange: 'Klasse 6–8', color: '#F59E0B' },
  { id: 'esa_fit', title: '8. ESA-Basis (Prozent, Dreisatz, x)', gradeRange: 'Klasse 7–9 (ESA)', color: '#EF4444' },
];

const ESA_TARGET_SECONDS: Record<string, number> = {
  'ms-01': 15,
  'ms-02': 15,
  'ms-03': 15,
  'ms-04': 15,
  'ms-05': 15,
  'ms-06': 15,
  'ms-07': 20,
  'ms-08': 20,
  'ms-09': 30,
  'ms-10': 30,
  'ms-11': 15,
  'ms-12': 20,
  'ms-13': 20,
  'ms-14': 30,
  'ms-15': 30,
  'ms-16': 20,
  'ms-17': 20,
  'ms-18': 30,
  'ms-19': 30,
  'ms-20': 45,
  'ms-21': 20,
  'ms-22': 30,
  'ms-23': 45,
  'ms-24': 20,
  'ms-25': 30,
  'ms-26': 45,
  'ms-27': 30,
  'ms-28': 30,
  'ms-29': 45,
  'ms-30': 90,
  'ms-31': 90,
  'ms-32': 120,
};

const RAW_MICRO_STEPS: Array<Omit<MicroStep, 'targetSeconds'>> = [
  // =========================================================================
  // STUFE 1: ZAHLEN-GRUNDVERSTÄNDNIS (KLASSE 1)
  // =========================================================================
  {
    id: 'ms-01',
    order: 1,
    stageId: 'zahlen_basis',
    stageTitle: '1. Zahlen verstehen',
    gradeLabel: 'Klasse 1',
    title: 'Mengen zählen bis 10',
    subtitle: 'Punkte sicher erfassen und zählen (mit 5er-Struktur)',
    tutorTip:
      'Lass den Schüler erst die obere 5er-Reihe auf einen Blick erkennen („Das sind 5“) und dann weiterzählen („6, 7…“), statt bei 1 anzufangen.',
    celebrationText: 'Stark! Du erkennst Mengen bis 10 sicher auf einen Blick.',
    generateQuestion: (i): MicroQuestion => {
      const counts = [4, 7, 6, 9, 5, 8, 3, 10];
      const count = pick(counts, i);
      return {
        id: `ms-01-q-${i}`,
        stepId: 'ms-01',
        prompt: 'Wie viele Punkte siehst du?',
        inputMode: 'choice',
        options: makeChoiceOptions(count, [Math.max(1, count - 1), count + 1, Math.max(1, count - 2)]),
        correctAnswer: String(count),
        hint: count > 5 ? `In der oberen Reihe sind genau 5 Punkte. Zähle ab 5 weiter!` : 'Tippe jeden Punkt einmal an und zähle laut mit.',
        visualAid: { type: 'dots', count, groupSize: 5 },
      };
    },
  },
  {
    id: 'ms-02',
    order: 2,
    stageId: 'zahlen_basis',
    stageTitle: '1. Zahlen verstehen',
    gradeLabel: 'Klasse 1',
    title: 'Zahlen vergleichen bis 20',
    subtitle: 'Erkennen, welche Zahl größer oder kleiner ist',
    tutorTip:
      'Nutze den Zahlenstrahl: Weiter rechts bedeutet größer. Frage zwischendurch auch: „Wie viele Schritte weiter rechts?“',
    celebrationText: 'Super! Du weißt genau, welche Zahl bis 20 größer oder kleiner ist.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number, 'größer' | 'kleiner']> = [
        [7, 12, 'größer'],
        [15, 9, 'kleiner'],
        [14, 18, 'größer'],
        [11, 6, 'kleiner'],
        [19, 13, 'größer'],
        [8, 16, 'kleiner'],
      ];
      const [a, b, mode] = pick(pairs, i);
      const ans = mode === 'größer' ? Math.max(a, b) : Math.min(a, b);
      const other = ans === a ? b : a;
      return {
        id: `ms-02-q-${i}`,
        stepId: 'ms-02',
        prompt: `Welche Zahl ist ${mode}: ${a} oder ${b}?`,
        inputMode: 'choice',
        options: [String(a), String(b)],
        correctAnswer: String(ans),
        hint:
          mode === 'größer'
            ? `Die größere Zahl steht weiter rechts auf dem Zahlenstrahl (nicht ${other}).`
            : `Die kleinere Zahl steht weiter links auf dem Zahlenstrahl (näher an der 0).`,
        visualAid: { type: 'number_line', min: 0, max: 20, highlight: a },
      };
    },
  },
  {
    id: 'ms-03',
    order: 3,
    stageId: 'zahlen_basis',
    stageTitle: '1. Zahlen verstehen',
    gradeLabel: 'Klasse 1',
    title: 'Nachbarzahlen bis 20',
    subtitle: 'Vorgänger (−1) und Nachfolger (+1) finden',
    tutorTip:
      'Verbinde „davor“ mit einem Schritt nach links (−1) und „danach“ mit einem Schritt nach rechts (+1) auf dem Zahlenstrahl.',
    celebrationText: 'Klasse! Vorgänger und Nachfolger sitzen sicher.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ n: number; ask: 'danach' | 'davor' }> = [
        { n: 8, ask: 'danach' },
        { n: 12, ask: 'davor' },
        { n: 15, ask: 'danach' },
        { n: 10, ask: 'davor' },
        { n: 17, ask: 'davor' },
        { n: 19, ask: 'danach' },
      ];
      const item = pick(items, i);
      const ans = item.ask === 'danach' ? item.n + 1 : item.n - 1;
      return {
        id: `ms-03-q-${i}`,
        stepId: 'ms-03',
        prompt:
          item.ask === 'danach'
            ? `Welche Zahl kommt direkt nach der ${item.n}?`
            : `Welche Zahl kommt direkt vor der ${item.n}?`,
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [item.n, item.ask === 'danach' ? item.n - 1 : item.n + 1, ans + 2]),
        correctAnswer: String(ans),
        hint:
          item.ask === 'danach'
            ? `Gehe von der ${item.n} einen Schritt nach rechts (+1).`
            : `Gehe von der ${item.n} einen Schritt nach links (−1).`,
        visualAid: { type: 'number_line', min: 0, max: 20, highlight: item.n },
      };
    },
  },
  {
    id: 'ms-04',
    order: 4,
    stageId: 'zahlen_basis',
    stageTitle: '1. Zahlen verstehen',
    gradeLabel: 'Klasse 1–2',
    title: 'Zehner & Einer bis 100',
    subtitle: 'Verstehen, wie sich zweistellige Zahlen aufbauen',
    tutorTip:
      'Jede lange Stange ist genau ein Zehner (10), jeder kleine Würfel ein Einer (1). Zuerst die Zehner zählen (10, 20, 30…), dann die Einer dazu.',
    celebrationText: 'Stark! Du verstehst Zehner und Einer bis 100.',
    generateQuestion: (i): MicroQuestion => {
      const cases: Array<[number, number]> = [
        [2, 4],
        [3, 7],
        [4, 2],
        [5, 6],
        [1, 8],
        [6, 3],
      ];
      const [tens, ones] = pick(cases, i);
      const ans = tens * 10 + ones;
      return {
        id: `ms-04-q-${i}`,
        stepId: 'ms-04',
        prompt: `Welche Zahl zeigen ${tens} Zehner und ${ones} Einer?`,
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [ones * 10 + tens, ans + 10, Math.max(1, ans - 1)]),
        correctAnswer: String(ans),
        hint: `${tens} Zehner sind ${tens * 10}. Zähle die ${ones} Einer dazu: ${tens * 10} + ${ones}.`,
        visualAid: { type: 'place_value', tens, ones },
      };
    },
  },

  // =========================================================================
  // STUFE 2: ADDITION – SCHRITT FÜR SCHRITT (KLASSE 1–3)
  // =========================================================================
  {
    id: 'ms-05',
    order: 5,
    stageId: 'addition',
    stageTitle: '2. Plus rechnen (Addition)',
    gradeLabel: 'Klasse 1',
    title: 'Plus rechnen bis 10',
    subtitle: 'Zwei kleine Mengen zusammenzählen',
    tutorTip:
      'Immer von der größeren Zahl aus weiterzählen (bei 2 + 6 lieber 6 + 2 denken). Nutze die beiden Punktfarben als Stütze.',
    celebrationText: 'Super gemacht! Plus rechnen bis 10 klappt jetzt sicher.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [3, 4],
        [5, 2],
        [4, 5],
        [6, 3],
        [2, 6],
        [5, 4],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a + b;
      return {
        id: `ms-05-q-${i}`,
        stepId: 'ms-05',
        prompt: `${a} + ${b} = ?`,
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [ans - 1, ans + 1, ans + 2]),
        correctAnswer: String(ans),
        hint: `Starte bei ${Math.max(a, b)} und zähle ${Math.min(a, b)} Schritte weiter.`,
        visualAid: { type: 'dot_addition', left: a, right: b },
      };
    },
  },
  {
    id: 'ms-06',
    order: 6,
    stageId: 'addition',
    stageTitle: '2. Plus rechnen (Addition)',
    gradeLabel: 'Klasse 1',
    title: 'Verliebte Zahlen (bis 10 ergänzen)',
    subtitle: 'Wissen, wie viel bis zur 10 fehlt',
    tutorTip:
      'Die „verliebten Zahlen“ (1+9, 2+8, 3+7, 4+6, 5+5) sind das wichtigste Fundament für den späteren Zehnerübergang. Zähle im 10er-Feld die leeren Felder.',
    celebrationText: 'Mega! Du kennst die verliebten Zahlen bis 10.',
    generateQuestion: (i): MicroQuestion => {
      const starts = [7, 4, 8, 3, 6, 9, 5, 2];
      const start = pick(starts, i);
      const ans = 10 - start;
      return {
        id: `ms-06-q-${i}`,
        stepId: 'ms-06',
        prompt: `${start} + ___ = 10`,
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [ans + 1, Math.max(1, ans - 1), ans + 2]),
        correctAnswer: String(ans),
        hint: `Schau auf das 10er-Feld: ${start} Felder sind voll. Wie viele sind noch leer?`,
        visualAid: { type: 'ten_frame', filled: start },
      };
    },
  },
  {
    id: 'ms-07',
    order: 7,
    stageId: 'addition',
    stageTitle: '2. Plus rechnen (Addition)',
    gradeLabel: 'Klasse 1–2',
    title: 'Plus bis 20 (ohne Zehnerübergang)',
    subtitle: 'Kleine Aufgabe im Großen wiedererkennen (z. B. 12 + 5)',
    tutorTip:
      'Zeige die Zwerg- und Riesenaufgabe: Wenn 2 + 5 = 7 ist, dann ist 12 + 5 = 17. Der Zehner vorne bleibt einfach stehen!',
    celebrationText: 'Toll! Plus rechnen bis 20 ohne Übergang läuft rund.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [12, 5],
        [13, 4],
        [11, 6],
        [14, 5],
        [12, 7],
        [15, 3],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a + b;
      return {
        id: `ms-07-q-${i}`,
        stepId: 'ms-07',
        prompt: `${a} + ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Rechne erst die Einer: ${a - 10} + ${b} = ${a - 10 + b}. Dann den Zehner wieder davor!`,
        visualAid: { type: 'number_line', min: 10, max: 20, jumpFrom: a, jumpBy: b },
      };
    },
  },
  {
    id: 'ms-08',
    order: 8,
    stageId: 'addition',
    stageTitle: '2. Plus rechnen (Addition)',
    gradeLabel: 'Klasse 1–2',
    title: 'Plus bis 20 (mit Zehnerübergang)',
    subtitle: 'In zwei kleinen Schritten über die 10 springen (z. B. 8 + 5)',
    tutorTip:
      'Immer in 2 Mini-Schritten: Erst bis zur 10 auffüllen (verliebte Zahl!), dann den Rest dazu. Beispiel: 8 + 5 → erst 8 + 2 = 10, dann 10 + 3 = 13.',
    celebrationText: 'Riesen-Meilenstein! Du springst sicher über die 10!',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [8, 5],
        [7, 6],
        [9, 4],
        [6, 7],
        [8, 7],
        [9, 6],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a + b;
      const toTen = 10 - a;
      const rest = b - toTen;
      return {
        id: `ms-08-q-${i}`,
        stepId: 'ms-08',
        prompt: `${a} + ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Erst bis zur 10: ${a} + ${toTen} = 10. Es bleiben noch ${rest} übrig: 10 + ${rest} = ?`,
        visualAid: { type: 'number_line', min: 0, max: 20, jumpFrom: a, jumpBy: b },
      };
    },
  },
  {
    id: 'ms-09',
    order: 9,
    stageId: 'addition',
    stageTitle: '2. Plus rechnen (Addition)',
    gradeLabel: 'Klasse 2',
    title: 'Plus bis 100 (ohne Übertrag)',
    subtitle: 'Zehner zu Zehnern, Einer zu Einern',
    tutorTip:
      'Zerlege die zweite Zahl: erst die Zehner dazu, dann die Einer. Beispiel: 34 + 25 → 34 + 20 = 54, dann 54 + 5 = 59.',
    celebrationText: 'Stark! Du rechnest sicher Plus bis 100.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [34, 25],
        [41, 36],
        [23, 45],
        [52, 27],
        [61, 18],
        [35, 42],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a + b;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      return {
        id: `ms-09-q-${i}`,
        stepId: 'ms-09',
        prompt: `${a} + ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Schritt 1: ${a} + ${bTens} = ${a + bTens}. Schritt 2: ${a + bTens} + ${bOnes} = ?`,
      };
    },
  },
  {
    id: 'ms-10',
    order: 10,
    stageId: 'addition',
    stageTitle: '2. Plus rechnen (Addition)',
    gradeLabel: 'Klasse 2–3',
    title: 'Plus bis 100 (mit Übertrag)',
    subtitle: 'Zweistellige Zahlen addieren, wenn die Einer über 10 gehen',
    tutorTip:
      'Auch hier in kleinen Schritten: Erst die Zehner drauf, dann die Einer (erst zum nächsten vollen Zehner, dann der Rest). Alternativ auf Papier untereinander schreiben.',
    celebrationText: 'Fantastisch! Addition bis 100 mit Übertrag beherrschst du jetzt!',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [28, 15],
        [37, 26],
        [49, 24],
        [56, 28],
        [38, 35],
        [47, 19],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a + b;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      return {
        id: `ms-10-q-${i}`,
        stepId: 'ms-10',
        prompt: `${a} + ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Erst die Zehner: ${a} + ${bTens} = ${a + bTens}. Danach noch + ${bOnes}.`,
      };
    },
  },

  // =========================================================================
  // STUFE 3: SUBTRAKTION – SCHRITT FÜR SCHRITT (KLASSE 1–3)
  // =========================================================================
  {
    id: 'ms-11',
    order: 11,
    stageId: 'subtraktion',
    stageTitle: '3. Minus rechnen (Subtraktion)',
    gradeLabel: 'Klasse 1',
    title: 'Minus rechnen bis 10',
    subtitle: 'Etwas wegnehmen und zählen, was übrig bleibt',
    tutorTip:
      'Lass den Schüler die durchgestrichenen Punkte ausblenden und die übrigen Punkte mit der 5er-Struktur ablesen.',
    celebrationText: 'Super! Minus rechnen bis 10 sitzt.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [8, 3],
        [9, 4],
        [7, 2],
        [10, 4],
        [9, 6],
        [8, 5],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a - b;
      return {
        id: `ms-11-q-${i}`,
        stepId: 'ms-11',
        prompt: `${a} − ${b} = ?`,
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [ans + 1, Math.max(0, ans - 1), ans + 2]),
        correctAnswer: String(ans),
        hint: `Von ${a} Punkten werden ${b} weggenommen. Zähle die übrigen blauen Punkte.`,
        visualAid: { type: 'dot_subtraction', total: a, remove: b },
      };
    },
  },
  {
    id: 'ms-12',
    order: 12,
    stageId: 'subtraktion',
    stageTitle: '3. Minus rechnen (Subtraktion)',
    gradeLabel: 'Klasse 1–2',
    title: 'Minus bis 20 (ohne Zehnerübergang)',
    subtitle: 'Einfaches Abziehen im Zahlenraum bis 20',
    tutorTip:
      'Zwerg- und Riesenaufgabe: 8 − 3 = 5, also 18 − 3 = 15. Der Zehner bleibt unberührt!',
    celebrationText: 'Stark! Minus bis 20 ohne Übergang klappt super.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [18, 5],
        [17, 4],
        [19, 6],
        [16, 3],
        [18, 7],
        [15, 4],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a - b;
      return {
        id: `ms-12-q-${i}`,
        stepId: 'ms-12',
        prompt: `${a} − ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Rechne erst die Einer: ${a - 10} − ${b} = ${a - 10 - b}. Dann den Zehner wieder davor!`,
        visualAid: { type: 'number_line', min: 10, max: 20, jumpFrom: a, jumpBy: -b },
      };
    },
  },
  {
    id: 'ms-13',
    order: 13,
    stageId: 'subtraktion',
    stageTitle: '3. Minus rechnen (Subtraktion)',
    gradeLabel: 'Klasse 1–2',
    title: 'Minus bis 20 (mit Zehnerübergang)',
    subtitle: 'Erst zurück zur 10, dann den Rest abziehen',
    tutorTip:
      'Stopp bei der 10! Beispiel: 14 − 6 → erst 14 − 4 = 10, es müssen noch 2 weg → 10 − 2 = 8. Ein besonders wichtiger Baustein — hier ruhig ganz entspannt Zeit lassen!',
    celebrationText: 'Wow! Den schwierigen Zehnerübergang bei Minus hast du geknackt!',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [14, 6],
        [13, 5],
        [15, 7],
        [12, 5],
        [16, 8],
        [11, 4],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a - b;
      const toTen = a - 10;
      const rest = b - toTen;
      return {
        id: `ms-13-q-${i}`,
        stepId: 'ms-13',
        prompt: `${a} − ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Erst zurück zur 10: ${a} − ${toTen} = 10. Jetzt noch ${rest} abziehen: 10 − ${rest} = ?`,
        visualAid: { type: 'number_line', min: 0, max: 20, jumpFrom: a, jumpBy: -b },
      };
    },
  },
  {
    id: 'ms-14',
    order: 14,
    stageId: 'subtraktion',
    stageTitle: '3. Minus rechnen (Subtraktion)',
    gradeLabel: 'Klasse 2',
    title: 'Minus bis 100 (ohne Übertrag)',
    subtitle: 'Erst die Zehner weg, dann die Einer',
    tutorTip:
      'Immer erst den glatten Zehner abziehen: 68 − 23 → 68 − 20 = 48, dann 48 − 3 = 45.',
    celebrationText: 'Klasse! Minus bis 100 ohne Übertrag ist sicher.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [68, 23],
        [79, 34],
        [86, 42],
        [57, 25],
        [95, 51],
        [64, 32],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a - b;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      return {
        id: `ms-14-q-${i}`,
        stepId: 'ms-14',
        prompt: `${a} − ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Erst die Zehner weg: ${a} − ${bTens} = ${a - bTens}. Dann noch − ${bOnes}.`,
      };
    },
  },
  {
    id: 'ms-15',
    order: 15,
    stageId: 'subtraktion',
    stageTitle: '3. Minus rechnen (Subtraktion)',
    gradeLabel: 'Klasse 2–3',
    title: 'Minus bis 100 (mit Übertrag)',
    subtitle: 'Abziehen über den Zehner im Hunderterraum',
    tutorTip:
      'Schrittweise vorgehen: 52 − 17 → erst 52 − 10 = 42, dann 42 − 2 = 40, dann 40 − 5 = 35. Notizen auf Schmierzettel sind ausdrücklich erlaubt!',
    celebrationText: 'Riesenfortschritt! Minus bis 100 mit Übertrag geschafft!',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [52, 17],
        [63, 28],
        [71, 25],
        [84, 37],
        [45, 19],
        [92, 36],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a - b;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      return {
        id: `ms-15-q-${i}`,
        stepId: 'ms-15',
        prompt: `${a} − ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Schritt 1: ${a} − ${bTens} = ${a - bTens}. Schritt 2: ${a - bTens} − ${bOnes} = ?`,
      };
    },
  },

  // =========================================================================
  // STUFE 4: MULTIPLIKATION & EINMALEINS (KLASSE 2–4)
  // =========================================================================
  {
    id: 'ms-16',
    order: 16,
    stageId: 'multiplikation',
    stageTitle: '4. Malnehmen (Einmaleins)',
    gradeLabel: 'Klasse 2',
    title: 'Malnehmen verstehen (Punktefeld)',
    subtitle: 'Erkennen, dass „Mal“ schnelles Plusrechnen gleicher Gruppen ist',
    tutorTip:
      'Zeige die Reihen im Punktefeld: 3 Reihen mit je 4 Punkten sind 4 + 4 + 4 = 3 · 4 = 12.',
    celebrationText: 'Super! Du hast verstanden, was Malnehmen eigentlich bedeutet.',
    generateQuestion: (i): MicroQuestion => {
      const grids: Array<[number, number]> = [
        [3, 4],
        [2, 5],
        [4, 3],
        [3, 5],
        [2, 4],
        [3, 3],
      ];
      const [rows, cols] = pick(grids, i);
      const ans = rows * cols;
      return {
        id: `ms-16-q-${i}`,
        stepId: 'ms-16',
        prompt: `${rows} · ${cols} = ? (${rows} Reihen mit je ${cols} Punkten)`,
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [rows + cols, ans + cols, Math.max(1, ans - rows)]),
        correctAnswer: String(ans),
        hint: `Zähle ${rows}-mal die ${cols} zusammen: ${Array(rows).fill(cols).join(' + ')}.`,
        visualAid: { type: 'dot_grid', rows, cols },
      };
    },
  },
  {
    id: 'ms-17',
    order: 17,
    stageId: 'multiplikation',
    stageTitle: '4. Malnehmen (Einmaleins)',
    gradeLabel: 'Klasse 2',
    title: 'Leichtes Einmaleins (2er, 5er, 10er)',
    subtitle: 'Die Kernaufgaben des Einmaleins sicher abrufen',
    tutorTip:
      '2er-Reihe = verdoppeln, 10er-Reihe = eine Null anhängen, 5er-Reihe = die Hälfte von mal 10!',
    celebrationText: 'Klasse! Die 2er-, 5er- und 10er-Reihe sitzen wie eine Eins.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [6, 2],
        [7, 5],
        [8, 10],
        [9, 2],
        [6, 5],
        [4, 10],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a * b;
      return {
        id: `ms-17-q-${i}`,
        stepId: 'ms-17',
        prompt: `${a} · ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint:
          b === 2
            ? `Mal 2 heißt einfach verdoppeln: ${a} + ${a}.`
            : b === 10
              ? `Mal 10: Hänge einfach eine 0 an die ${a} an!`
              : `Zähle in 5er-Schritten (${a}-mal): 5, 10, 15…`,
      };
    },
  },
  {
    id: 'ms-18',
    order: 18,
    stageId: 'multiplikation',
    stageTitle: '4. Malnehmen (Einmaleins)',
    gradeLabel: 'Klasse 2–3',
    title: 'Mittleres Einmaleins (3er, 4er, 6er)',
    subtitle: 'Aufgaben aus der 3er-, 4er- und 6er-Reihe ableiten',
    tutorTip:
      'Niemand muss alles stur auswendig können! Leite von den Kernaufgaben ab: 6 · 4 = (5 · 4) + (1 · 4) = 20 + 4 = 24.',
    celebrationText: 'Stark! Auch die 3er-, 4er- und 6er-Reihe hast du jetzt drauf!',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [4, 6],
        [7, 3],
        [6, 6],
        [8, 4],
        [5, 3],
        [7, 4],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a * b;
      return {
        id: `ms-18-q-${i}`,
        stepId: 'ms-18',
        prompt: `${a} · ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Tipp über die 5er-Aufgabe: 5 · ${b} = ${5 * b}. ${
          a > 5
            ? `Plus ${a - 5} · ${b} (${(a - 5) * b}) dazu!`
            : `Minus ${5 - a} · ${b} (${(5 - a) * b})!`
        }`,
      };
    },
  },
  {
    id: 'ms-19',
    order: 19,
    stageId: 'multiplikation',
    stageTitle: '4. Malnehmen (Einmaleins)',
    gradeLabel: 'Klasse 3',
    title: 'Schwieriges Einmaleins (7er, 8er, 9er)',
    subtitle: 'Die Königsklasse des kleinen Einmaleins meistern',
    tutorTip:
      'Trick für die 9er-Reihe: Rechne mal 10 und ziehe die Zahl einmal ab (z. B. 7 · 9 = 70 − 7 = 63). Bei 7 · 8 hilft der Merksatz „5-6 = 7·8“ (56 = 7·8).',
    celebrationText: 'Champ! Du beherrschst das komplette kleine Einmaleins!',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [7, 8],
        [6, 9],
        [8, 8],
        [7, 9],
        [6, 7],
        [8, 9],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a * b;
      return {
        id: `ms-19-q-${i}`,
        stepId: 'ms-19',
        prompt: `${a} · ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint:
          b === 9
            ? `9er-Trick: Erst ${a} · 10 = ${a * 10}, dann minus ${a}.`
            : `Zerlege in 5er-Paket + Rest: (5 · ${b} = ${5 * b}) + (${a - 5} · ${b} = ${(a - 5) * b}).`,
      };
    },
  },
  {
    id: 'ms-20',
    order: 20,
    stageId: 'multiplikation',
    stageTitle: '4. Malnehmen (Einmaleins)',
    gradeLabel: 'Klasse 3–4',
    title: 'Halbschriftliches Malnehmen',
    subtitle: 'Zweistellige Zahlen zerlegen und malnehmen (z. B. 14 · 3)',
    tutorTip:
      'Immer in Zehner und Einer aufteilen: 14 · 3 = (10 · 3) + (4 · 3) = 30 + 12 = 42. Schreib die zwei Teilprodukte auf!',
    celebrationText: 'Super! Größere Malaufgaben zerlegst du jetzt ganz locker.',
    generateQuestion: (i): MicroQuestion => {
      const pairs: Array<[number, number]> = [
        [14, 3],
        [12, 4],
        [15, 3],
        [23, 3],
        [16, 4],
        [25, 4],
      ];
      const [a, b] = pick(pairs, i);
      const ans = a * b;
      const tens = Math.floor(a / 10) * 10;
      const ones = a % 10;
      return {
        id: `ms-20-q-${i}`,
        stepId: 'ms-20',
        prompt: `${a} · ${b} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Aufteilen: (${tens} · ${b} = ${tens * b}) + (${ones} · ${b} = ${ones * b}).`,
      };
    },
  },

  // =========================================================================
  // STUFE 5: DIVISION & PUNKT-VOR-STRICH (KLASSE 3–5)
  // =========================================================================
  {
    id: 'ms-21',
    order: 21,
    stageId: 'division_regeln',
    stageTitle: '5. Teilen & Rechenregeln',
    gradeLabel: 'Klasse 3',
    title: 'Einfaches Teilen (ohne Rest)',
    subtitle: 'Umkehraufgabe zum Einmaleins nutzen',
    tutorTip:
      'Stelle immer die Mal-Frage rückwärts: „Wie oft passt die 6 in die 24?“ → „Was mal 6 ist 24?“',
    celebrationText: 'Klasse! Einfaches Teilen sitzt sicher.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<[number, number]> = [
        [24, 6],
        [35, 5],
        [28, 4],
        [18, 3],
        [42, 7],
        [36, 6],
      ];
      const [total, divisor] = pick(items, i);
      const ans = total / divisor;
      return {
        id: `ms-21-q-${i}`,
        stepId: 'ms-21',
        prompt: `${total} : ${divisor} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint: `Drehe es um: Welche Zahl mal ${divisor} ergibt ${total}?`,
      };
    },
  },
  {
    id: 'ms-22',
    order: 22,
    stageId: 'division_regeln',
    stageTitle: '5. Teilen & Rechenregeln',
    gradeLabel: 'Klasse 3–4',
    title: 'Teilen mit Rest',
    subtitle: 'Erkennen, wie oft eine Zahl hineinpasst und was übrig bleibt',
    tutorTip:
      'Suche die größte Zahl aus der Malreihe, die noch kleiner ist als der Startwert. Der Unterschied ist der Rest!',
    celebrationText: 'Stark! Du findest den Rest beim Teilen ganz sicher.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<[number, number]> = [
        [17, 5],
        [14, 4],
        [23, 5],
        [19, 3],
        [26, 6],
        [13, 4],
      ];
      const [total, divisor] = pick(items, i);
      const q = Math.floor(total / divisor);
      const r = total % divisor;
      return {
        id: `ms-22-q-${i}`,
        stepId: 'ms-22',
        prompt: `${total} : ${divisor} = ${q} Rest ___ (Wie groß ist der Rest?)`,
        inputMode: 'choice',
        options: makeChoiceOptions(r, [r + 1, Math.max(0, r - 1), divisor]),
        correctAnswer: String(r),
        hint: `${q} · ${divisor} = ${q * divisor}. Wie viel fehlt von ${q * divisor} noch bis ${total}?`,
      };
    },
  },
  {
    id: 'ms-23',
    order: 23,
    stageId: 'division_regeln',
    stageTitle: '5. Teilen & Rechenregeln',
    gradeLabel: 'Klasse 4–5',
    title: 'Punkt-vor-Strich & Klammern',
    subtitle: 'Die richtige Reihenfolge beim Rechnen einhalten',
    tutorTip:
      'Merkregel: 1. Klammern zuerst, 2. Mal & Geteilt (Punkte), 3. Plus & Minus (Striche). Unterstreiche mit dem Schüler immer zuerst den Teil, der drankommt!',
    celebrationText: 'Super! Die Rechenregeln (Punkt-vor-Strich) hast du drauf.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ expr: string; ans: number; hint: string }> = [
        { expr: '3 + 4 · 5', ans: 23, hint: 'Erst Mal rechnen: 4 · 5 = 20. Dann 3 + 20.' },
        { expr: '(3 + 4) · 5', ans: 35, hint: 'Erst die Klammer: 3 + 4 = 7. Dann 7 · 5.' },
        { expr: '20 − 3 · 4', ans: 8, hint: 'Erst Mal rechnen: 3 · 4 = 12. Dann 20 − 12.' },
        { expr: '10 + 12 : 3', ans: 14, hint: 'Erst Geteilt rechnen: 12 : 3 = 4. Dann 10 + 4.' },
        { expr: '(12 − 4) · 3', ans: 24, hint: 'Erst die Klammer: 12 − 4 = 8. Dann 8 · 3.' },
        { expr: '2 · 6 + 5', ans: 17, hint: 'Erst Mal rechnen: 2 · 6 = 12. Dann 12 + 5.' },
      ];
      const item = pick(items, i);
      return {
        id: `ms-23-q-${i}`,
        stepId: 'ms-23',
        prompt: `${item.expr} = ?`,
        inputMode: 'number',
        correctAnswer: String(item.ans),
        hint: item.hint,
      };
    },
  },

  // =========================================================================
  // STUFE 6: BRÜCHE & DEZIMALZAHLEN (KLASSE 5–7)
  // =========================================================================
  {
    id: 'ms-24',
    order: 24,
    stageId: 'brueche_dezimal',
    stageTitle: '6. Brüche & Kommazahlen',
    gradeLabel: 'Klasse 5–6',
    title: 'Brüche am Balken erkennen',
    subtitle: 'Zähler (markierte Teile) und Nenner (alle Teile) ablesen',
    tutorTip:
      'Unten (Nenner) = in wie viele gleich große Stücke ist das Ganze geteilt? Oben (Zähler) = wie viele Stücke sind farbig angemalt?',
    celebrationText: 'Toll! Du kannst Brüche sicher am Bild ablesen.',
    generateQuestion: (i): MicroQuestion => {
      const fracs: Array<[number, number]> = [
        [1, 4],
        [3, 4],
        [2, 5],
        [1, 3],
        [3, 5],
        [5, 8],
      ];
      const [num, den] = pick(fracs, i);
      const ans = `${num}/${den}`;
      return {
        id: `ms-24-q-${i}`,
        stepId: 'ms-24',
        prompt: 'Welcher Bruch ist farbig markiert?',
        inputMode: 'choice',
        options: makeChoiceOptions(ans, [
          `${den}/${num}`,
          `${Math.min(den, num + 1)}/${den}`,
          `${num}/${den + 1}`,
        ]),
        correctAnswer: ans,
        hint: `Es gibt insgesamt ${den} Felder (unten). Davon sind ${num} angemalt (oben).`,
        visualAid: { type: 'fraction_bar', numerator: num, denominator: den },
      };
    },
  },
  {
    id: 'ms-25',
    order: 25,
    stageId: 'brueche_dezimal',
    stageTitle: '6. Brüche & Kommazahlen',
    gradeLabel: 'Klasse 6',
    title: 'Einfache Brüche kürzen',
    subtitle: 'Zähler und Nenner durch dieselbe Zahl teilen',
    tutorTip:
      'Kürzen verändert nicht die Größe des Stücks, sondern fasst nur Stücke zusammen (z. B. 2/4 einer Pizza ist genauso viel wie 1/2).',
    celebrationText: 'Stark! Brüche kürzen klappt jetzt richtig gut.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ raw: string; ans: string; divisor: number; opts: string[] }> = [
        { raw: '2/4', ans: '1/2', divisor: 2, opts: ['1/2', '1/4', '2/2', '1/3'] },
        { raw: '3/6', ans: '1/2', divisor: 3, opts: ['1/2', '1/3', '2/3', '3/2'] },
        { raw: '2/6', ans: '1/3', divisor: 2, opts: ['1/3', '1/2', '2/3', '1/4'] },
        { raw: '4/8', ans: '1/2', divisor: 4, opts: ['1/2', '2/3', '1/4', '3/4'] },
        { raw: '6/8', ans: '3/4', divisor: 2, opts: ['3/4', '2/4', '1/2', '3/8'] },
        { raw: '5/10', ans: '1/2', divisor: 5, opts: ['1/2', '1/5', '2/5', '5/2'] },
      ];
      const item = pick(items, i);
      return {
        id: `ms-25-q-${i}`,
        stepId: 'ms-25',
        prompt: `Kürze den Bruch ${item.raw} so weit wie möglich:`,
        inputMode: 'choice',
        options: item.opts,
        correctAnswer: item.ans,
        hint: `Teile oben und unten durch ${item.divisor}.`,
      };
    },
  },
  {
    id: 'ms-26',
    order: 26,
    stageId: 'brueche_dezimal',
    stageTitle: '6. Brüche & Kommazahlen',
    gradeLabel: 'Klasse 6–7',
    title: 'Kommazahlen addieren (Geld & Alltag)',
    subtitle: 'Dezimalzahlen sicher zusammenrechnen (z. B. 1,50 + 2,30)',
    tutorTip:
      'Denke an Euro und Cent! Erst die ganzen Euro zusammenzählen, dann die Cent. Komma bleibt immer unter Komma.',
    celebrationText: 'Super! Mit Kommazahlen rechnest du jetzt ganz sicher.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ a: string; b: string; ans: string; alt: string[]; hint: string }> = [
        { a: '1,5', b: '2,3', ans: '3,8', alt: ['3.8', '3,80'], hint: '1 + 2 = 3 und 0,5 + 0,3 = 0,8.' },
        { a: '2,4', b: '1,6', ans: '4', alt: ['4,0', '4.0'], hint: '2 + 1 = 3 und 0,4 + 0,6 = 1,0 — zähle beides zusammen.' },
        { a: '3,2', b: '2,5', ans: '5,7', alt: ['5.7', '5,70'], hint: '3 + 2 = 5 und 0,2 + 0,5 = 0,7.' },
        { a: '4,5', b: '1,5', ans: '6', alt: ['6,0', '6.0'], hint: 'Erst die ganzen Euros (4 + 1), dann 50 Cent + 50 Cent = 1 voller Euro.' },
        { a: '0,8', b: '0,5', ans: '1,3', alt: ['1.3', '1,30'], hint: '80 Cent + 50 Cent: erst bis 100 Cent (= 1 €) auffüllen, dann den Rest dazu.' },
        { a: '2,7', b: '1,2', ans: '3,9', alt: ['3.9', '3,90'], hint: '2 + 1 = 3 und 0,7 + 0,2 = 0,9.' },
      ];
      const item = pick(items, i);
      return {
        id: `ms-26-q-${i}`,
        stepId: 'ms-26',
        prompt: `${item.a} + ${item.b} = ?`,
        inputMode: 'number',
        correctAnswer: item.ans,
        acceptedAnswers: [item.ans, ...item.alt],
        hint: item.hint,
      };
    },
  },

  // =========================================================================
  // STUFE 7: NEGATIVE ZAHLEN & GRÖSSEN (KLASSE 6–8)
  // =========================================================================
  {
    id: 'ms-27',
    order: 27,
    stageId: 'negativ_groessen',
    stageTitle: '7. Negative Zahlen & Einheiten',
    gradeLabel: 'Klasse 7',
    title: 'Negative Zahlen (Thermometer)',
    subtitle: 'Plus = wärmer (nach rechts), Minus = kälter (nach links)',
    tutorTip:
      'Nutze das Thermometer oder Schulden/Guthaben: „Es sind −3 Grad und es wird 5 Grad wärmer.“ Erst 3 Schritte bis zur 0, dann noch 2 weiter → +2 Grad.',
    celebrationText: 'Klasse! Negative Zahlen auf dem Zahlenstrahl sind kein Problem mehr.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ start: number; delta: number }> = [
        { start: -3, delta: 5 },
        { start: -4, delta: 2 },
        { start: 2, delta: -5 },
        { start: -2, delta: -3 },
        { start: -6, delta: 8 },
        { start: 3, delta: -7 },
      ];
      const { start, delta } = pick(items, i);
      const ans = start + delta;
      const op = delta >= 0 ? `+ ${delta}` : `− ${Math.abs(delta)}`;
      return {
        id: `ms-27-q-${i}`,
        stepId: 'ms-27',
        prompt: `(${start}) ${op} = ?`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint:
          delta >= 0
            ? `Starte bei ${start} °C und gehe ${delta} Schritte nach rechts (wärmer).`
            : `Starte bei ${start} °C und gehe ${Math.abs(delta)} Schritte nach links (kälter).`,
        visualAid: { type: 'number_line', min: -8, max: 8, jumpFrom: start, jumpBy: delta, unit: '°C' },
      };
    },
  },
  {
    id: 'ms-28',
    order: 28,
    stageId: 'negativ_groessen',
    stageTitle: '7. Negative Zahlen & Einheiten',
    gradeLabel: 'Klasse 6–8',
    title: 'Einheiten umrechnen (Alltag)',
    subtitle: 'Meter/Zentimeter, Kilogramm/Gramm und Stunden/Minuten',
    tutorTip:
      'Die drei wichtigsten Umrechnungszahlen für den ESA: 1 m = 100 cm, 1 kg = 1000 g, 1 h = 60 min.',
    celebrationText: 'Super! Die wichtigsten Alltags-Einheiten rechnest du sicher um.',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ prompt: string; ans: string; opts: string[]; hint: string }> = [
        { prompt: 'Wie viele cm sind 2 m?', ans: '200', opts: ['20', '200', '2000', '100'], hint: '1 m = 100 cm, also 2 · 100.' },
        { prompt: 'Wie viele Minuten sind 2 Stunden?', ans: '120', opts: ['100', '120', '90', '60'], hint: '1 Stunde = 60 Minuten → 2 · 60.' },
        { prompt: 'Wie viele Gramm sind 1,5 kg?', ans: '1500', opts: ['150', '1050', '1500', '15000'], hint: '1 kg = 1000 g, 0,5 kg = 500 g.' },
        { prompt: 'Wie viele Meter sind 350 cm?', ans: '3,5', opts: ['0,35', '3,5', '35', '3500'], hint: 'Teile durch 100 (Komma 2 Stellen nach links).' },
        { prompt: 'Wie viele Minuten sind 1,5 Stunden?', ans: '90', opts: ['75', '90', '105', '150'], hint: '1 Stunde (60 min) + eine halbe Stunde (30 min).' },
        { prompt: 'Wie viele kg sind 2000 g?', ans: '2', opts: ['0,2', '2', '20', '200'], hint: '1000 g = 1 kg.' },
      ];
      const item = pick(items, i);
      return {
        id: `ms-28-q-${i}`,
        stepId: 'ms-28',
        prompt: item.prompt,
        inputMode: 'choice',
        options: item.opts,
        correctAnswer: item.ans,
        hint: item.hint,
      };
    },
  },

  // =========================================================================
  // STUFE 8: ESA-FIT (KLASSE 7–9 / HAUPTSCHULABSCHLUSS)
  // =========================================================================
  {
    id: 'ms-29',
    order: 29,
    stageId: 'esa_fit',
    stageTitle: '8. ESA-Basis (Prozent, Dreisatz, x)',
    gradeLabel: 'ESA / Kl. 7–8',
    title: 'Einfache Prozentrechnung (10 %, 25 %, 50 %)',
    subtitle: 'Prozente im Kopf über einfache Teile bestimmen',
    tutorTip:
      '50 % = die Hälfte (: 2), 25 % = ein Viertel (: 4), 10 % = durch 10 teilen (eine Null streichen). Damit löst man schon fast alle ESA-Prozent-Basics!',
    celebrationText: 'Mega! Du kannst die wichtigsten Prozentsätze für den ESA rechnen!',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ prompt: string; ans: number; hint: string }> = [
        { prompt: 'Wie viel sind 50 % von 80 €?', ans: 40, hint: '50 % ist genau die Hälfte: 80 : 2.' },
        { prompt: 'Wie viel sind 10 % von 200 €?', ans: 20, hint: '10 % heißt durch 10 teilen: 200 : 10.' },
        { prompt: 'Wie viel sind 25 % von 40 €?', ans: 10, hint: '25 % ist ein Viertel: 40 : 4.' },
        { prompt: 'Wie viel sind 10 % von 60 €?', ans: 6, hint: 'Teile 60 durch 10.' },
        { prompt: 'Wie viel sind 50 % von 120 €?', ans: 60, hint: 'Die Hälfte von 120 ist 120 : 2.' },
        { prompt: 'Wie viel sind 25 % von 100 €?', ans: 25, hint: '25 % ist genau ein Viertel: teile 100 durch 4.' },
      ];
      const item = pick(items, i);
      return {
        id: `ms-29-q-${i}`,
        stepId: 'ms-29',
        prompt: item.prompt,
        inputMode: 'number',
        correctAnswer: String(item.ans),
        hint: item.hint,
      };
    },
  },
  {
    id: 'ms-30',
    order: 30,
    stageId: 'esa_fit',
    stageTitle: '8. ESA-Basis (Prozent, Dreisatz, x)',
    gradeLabel: 'ESA / Kl. 7–9',
    title: 'Dreisatz im Alltag',
    subtitle: 'Erst auf 1 Stück herunterrechnen, dann hochrechnen',
    tutorTip:
      'Immer derselbe Zweischritt: 1. „Was kostet 1 Stück?“ (teilen), 2. „Was kosten X Stück?“ (malnehmen).',
    celebrationText: 'Stark! Der Dreisatz sitzt — ein echtes ESA-Schlüsselthema!',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ prompt: string; ans: string; alt: string[]; hint: string }> = [
        {
          prompt: '2 Brötchen kosten 1 €. Wie viel kosten 6 Brötchen? (in €)',
          ans: '3',
          alt: ['3,00', '3.00'],
          hint: 'Erst 1 Brötchen (1 € : 2 = 0,50 €), dann mal 6 — oder 3-mal so viele Brötchen → 3-mal so teuer.',
        },
        {
          prompt: '3 Hefte kosten 6 €. Wie viel kosten 5 Hefte? (in €)',
          ans: '10',
          alt: ['10,00', '10.00'],
          hint: 'Erst 1 Heft: 6 € : 3 = 2 €. Dann 5 Hefte: 5 · 2 € = ?',
        },
        {
          prompt: '4 Äpfel kosten 2 €. Wie viel kosten 8 Äpfel? (in €)',
          ans: '4',
          alt: ['4,00', '4.00'],
          hint: '8 Äpfel sind doppelt so viele wie 4 Äpfel → doppelter Preis!',
        },
        {
          prompt: '5 Stifte kosten 10 €. Wie viel kosten 3 Stifte? (in €)',
          ans: '6',
          alt: ['6,00', '6.00'],
          hint: '1 Stift kostet 10 € : 5 = 2 €. Also kosten 3 Stifte 3 · 2 €.',
        },
        {
          prompt: '2 Liter Saft kosten 4 €. Wie viel kosten 7 Liter? (in €)',
          ans: '14',
          alt: ['14,00', '14.00'],
          hint: '1 Liter kostet 4 € : 2 = 2 €. Dann 7 · 2 €.',
        },
        {
          prompt: '3 Tickets kosten 15 €. Wie viel kosten 4 Tickets? (in €)',
          ans: '20',
          alt: ['20,00', '20.00'],
          hint: '1 Ticket kostet 15 € : 3 = 5 €. Dann 4 · 5 €.',
        },
      ];
      const item = pick(items, i);
      return {
        id: `ms-30-q-${i}`,
        stepId: 'ms-30',
        prompt: item.prompt,
        inputMode: 'number',
        correctAnswer: item.ans,
        acceptedAnswers: [item.ans, ...item.alt],
        hint: item.hint,
      };
    },
  },
  {
    id: 'ms-31',
    order: 31,
    stageId: 'esa_fit',
    stageTitle: '8. ESA-Basis (Prozent, Dreisatz, x)',
    gradeLabel: 'ESA / Kl. 8–9',
    title: 'Einfache Gleichungen nach x lösen',
    subtitle: 'Die gesuchte Zahl x mit der Gegenoperation finden',
    tutorTip:
      'Stell dir x wie eine verschlossene Box vor: Bei „x + 7 = 15“ fragst du einfach „Welche Zahl plus 7 ergibt 15?“ (oder auf beiden Seiten −7 rechnen).',
    celebrationText: 'Hammer! Du kannst einfache Gleichungen nach x auflösen!',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ prompt: string; ans: number; hint: string }> = [
        { prompt: 'x + 7 = 15   →   x = ?', ans: 8, hint: 'Gegenoperation: 15 − 7 = ?' },
        { prompt: '3 · x = 21   →   x = ?', ans: 7, hint: 'Gegenoperation: 21 : 3 = ?' },
        { prompt: 'x − 5 = 12   →   x = ?', ans: 17, hint: 'Gegenoperation: 12 + 5 = ?' },
        { prompt: '4 · x = 24   →   x = ?', ans: 6, hint: 'Gegenoperation: 24 : 4 = ?' },
        { prompt: '2 · x + 1 = 9   →   x = ?', ans: 4, hint: 'Erst −1: 2 · x = 8. Dann : 2!' },
        { prompt: 'x + 9 = 20   →   x = ?', ans: 11, hint: 'Gegenoperation: 20 − 9 = ?' },
      ];
      const item = pick(items, i);
      return {
        id: `ms-31-q-${i}`,
        stepId: 'ms-31',
        prompt: item.prompt,
        inputMode: 'number',
        correctAnswer: String(item.ans),
        hint: item.hint,
      };
    },
  },
  {
    id: 'ms-32',
    order: 32,
    stageId: 'esa_fit',
    stageTitle: '8. ESA-Basis (Prozent, Dreisatz, x)',
    gradeLabel: 'ESA / Kl. 8–9',
    title: 'Fläche & Umfang beim Rechteck',
    subtitle: 'ESA-Grundlage Geometrie: Umfang = drumherum, Fläche = innen',
    tutorTip:
      'Eselsbrücke: Umfang = einmal den Zaun um das Feld laufen (a + b + a + b). Fläche = den Rasen innen auslegen (a · b).',
    celebrationText: 'ESA-Ziel erreicht! Fläche und Umfang beim Rechteck sitzen sicher!',
    generateQuestion: (i): MicroQuestion => {
      const items: Array<{ w: number; h: number; ask: 'area' | 'perimeter' }> = [
        { w: 5, h: 3, ask: 'area' },
        { w: 6, h: 4, ask: 'perimeter' },
        { w: 7, h: 2, ask: 'area' },
        { w: 5, h: 4, ask: 'perimeter' },
        { w: 8, h: 3, ask: 'area' },
        { w: 9, h: 2, ask: 'perimeter' },
      ];
      const item = pick(items, i);
      const ans = item.ask === 'area' ? item.w * item.h : 2 * (item.w + item.h);
      return {
        id: `ms-32-q-${i}`,
        stepId: 'ms-32',
        prompt:
          item.ask === 'area'
            ? `Berechne die Fläche (A) dieses Rechtecks (${item.w} cm × ${item.h} cm) in cm²:`
            : `Berechne den Umfang (u) dieses Rechtecks (${item.w} cm und ${item.h} cm) in cm:`,
        inputMode: 'number',
        correctAnswer: String(ans),
        hint:
          item.ask === 'area'
            ? `Fläche = Länge · Breite = ${item.w} · ${item.h}.`
            : `Umfang = einmal ganz herum = ${item.w} + ${item.h} + ${item.w} + ${item.h}.`,
        visualAid: { type: 'rectangle', width: item.w, height: item.h, unit: 'cm', ask: item.ask },
      };
    },
  },
];

export const MICRO_STEPS: MicroStep[] = RAW_MICRO_STEPS.map((step) => ({
  ...step,
  targetSeconds: ESA_TARGET_SECONDS[step.id] ?? 30,
}));

export const getMicroStepById = (stepId: string): MicroStep | undefined =>
  MICRO_STEPS.find((step) => step.id === stepId);

export const getNextMicroStep = (stepId: string): MicroStep | undefined => {
  const index = MICRO_STEPS.findIndex((step) => step.id === stepId);
  if (index === -1 || index + 1 >= MICRO_STEPS.length) return undefined;
  return MICRO_STEPS[index + 1];
};
