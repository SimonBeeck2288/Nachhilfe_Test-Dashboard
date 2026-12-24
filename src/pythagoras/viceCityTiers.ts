import { PYTHAGORAS_STEPS } from '../microsteps/pythagorasCurriculum';
import type { MicroQuestion } from '../microsteps/types';
import type { MissionTier } from './viceCityTypes';

export const TIER_LABELS: Record<MissionTier, string> = {
  1: 'Tier 1 · Einstieg',
  2: 'Tier 2 · Sicher',
  3: 'Tier 3 · Standard',
  4: 'Tier 4 · Profi',
};

/**
 * Pedagogically ordered list of all 32 Vice City missions:
 * - Basics (0-9 -> tens -> mixed +/- -> mult/div)
 * - Coral Keys (Decimals strictly separate -> Negatives strictly separate -> Careful combination)
 * - Squares -> Roots -> Equations -> Triangles -> Pythagoras -> Everyday Finale
 */
export const ALL_VICE_STEP_IDS: string[] = [
  // District 1: Ocean Beach
  'py-01',
  'py-02',
  'py-03',
  'vc-mix-1',
  'py-04',
  'py-05',
  // District 2: Coral Keys (Decimals & Negatives strictly separated first!)
  'vc-dec-1',
  'vc-dec-2',
  'vc-neg-1',
  'vc-neg-2',
  'vc-mix-2',
  // District 3: Little Havana
  'py-06',
  'py-07',
  'py-08',
  'py-09',
  'py-10',
  // District 4: Downtown Docks
  'py-11',
  'py-12',
  // District 5: Starfish Island
  'py-13',
  'py-14',
  // District 6: Vice Point
  'py-15',
  'py-16',
  'py-17',
  'py-18',
  // District 7: Neon Strip
  'py-19',
  'py-20',
  'py-21',
  'py-22',
  'py-23',
  // District 8: Vice Tower
  'py-24',
  'py-25',
  'py-26',
];

export const EXTRA_MISSION_TITLES: Record<string, string> = {
  'vc-mix-1': 'Plus & Minus gemischt (Zeichen-Check)',
  'vc-dec-1': 'Kommazahlen addieren (ohne Negative)',
  'vc-dec-2': 'Kommazahlen abziehen (ohne Negative)',
  'vc-neg-1': 'Negative Zahlen verstehen & plus rechnen',
  'vc-neg-2': 'Negative Zahlen minus rechnen',
  'vc-mix-2': 'Komma & Negative behutsam kombinieren',
};

export function getMissionTitle(stepId: string): string {
  if (EXTRA_MISSION_TITLES[stepId]) return EXTRA_MISSION_TITLES[stepId];
  return PYTHAGORAS_STEPS.find((s) => s.id === stepId)?.title ?? stepId;
}

function fmtDec(n: number): string {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1).replace('.', ',');
}

function makeNumQ(
  stepId: string,
  tier: MissionTier,
  idx: number,
  prompt: string,
  answer: number | string,
  hint: string,
  opts?: { numericTolerance?: number }
): MicroQuestion {
  const ansStr = typeof answer === 'number' ? fmtDec(answer) : answer;
  return {
    id: `${stepId}-t${tier}-q-${idx}`,
    stepId,
    prompt,
    inputMode: 'number',
    correctAnswer: ansStr,
    hint,
    numericTolerance: opts?.numericTolerance,
  };
}

function makeChoiceQ(
  stepId: string,
  tier: MissionTier,
  idx: number,
  prompt: string,
  options: string[],
  correctAnswer: string,
  hint: string
): MicroQuestion {
  return {
    id: `${stepId}-t${tier}-q-${idx}`,
    stepId,
    prompt,
    inputMode: 'choice',
    options,
    correctAnswer,
    hint,
  };
}

function pickCycle<T>(items: T[], count: number, seedOffset: number): T[] {
  const out: T[] = [];
  for (let i = 0; i < count; i++) {
    out.push(items[(Math.abs(seedOffset) + i) % items.length]);
  }
  return out;
}

/**
 * Generates 4 questions for a mission at the given adaptive Tier (1 = easiest, 4 = toughest).
 */
export function generateTieredMissionQuestions(
  stepId: string,
  tier: MissionTier,
  seedOffset = 0,
  count = 4
): MicroQuestion[] {
  switch (stepId) {
    // -------------------------------------------------------------------------
    // py-01: Zahlen vergleichen
    // -------------------------------------------------------------------------
    case 'py-01': {
      const banks: Record<MissionTier, Array<[number, number, number]>> = {
        1: [[3, 8, 5], [9, 4, 6], [2, 7, 5], [6, 9, 3], [8, 2, 7]],
        2: [[12, 8, 15], [19, 14, 7], [11, 20, 16], [9, 18, 13], [17, 12, 22]],
        3: [[25, 42, 38], [64, 59, 71], [83, 49, 78], [34, 61, 57], [92, 88, 79]],
        4: [[120, 98, 145], [210, 195, 204], [350, 410, 399], [508, 499, 512]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, b, c], idx) => {
        const ans = Math.max(a, b, c);
        return makeChoiceQ(
          stepId,
          tier,
          idx,
          `Welche Zahl ist am größten: ${a}, ${b} oder ${c}?`,
          [String(a), String(b), String(c)],
          String(ans),
          'Vergleiche zuerst die vorderste Stelle. Mehr Stellen = größere Zahl.'
        );
      });
    }

    // -------------------------------------------------------------------------
    // py-02: Plus rechnen (strictly whole positive numbers across 4 gentle tiers)
    // -------------------------------------------------------------------------
    case 'py-02': {
      const banks: Record<MissionTier, Array<[number, number]>> = {
        // Tier 1: 0-9 (no carry)
        1: [[3, 4], [5, 2], [4, 5], [6, 3], [2, 7], [1, 8]],
        // Tier 2: Tens without carry (ones sum <= 9)
        2: [[24, 15], [42, 30], [31, 26], [53, 14], [61, 25], [35, 12]],
        // Tier 3: Tens WITH carry
        3: [[27, 15], [36, 25], [48, 16], [29, 34], [57, 18], [38, 24]],
        // Tier 4: Larger up to 100
        4: [[49, 36], [64, 28], [58, 37], [46, 48], [67, 26], [55, 39]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${a} + ${b} = ?`,
          a + b,
          `Zerlege ${b} in Zehner und Einer und addiere Schritt für Schritt.`
        )
      );
    }

    // -------------------------------------------------------------------------
    // py-03: Minus rechnen (0-9 -> tens NO borrow -> tens WITH borrow -> up to 100)
    // -------------------------------------------------------------------------
    case 'py-03': {
      const banks: Record<MissionTier, Array<[number, number]>> = {
        // Tier 1: 0-9
        1: [[8, 3], [9, 4], [7, 2], [6, 5], [9, 6], [8, 5]],
        // Tier 2: Tens WITHOUT borrowing (a ones >= b ones)
        2: [[46, 14], [58, 20], [69, 25], [37, 12], [85, 31], [74, 23]],
        // Tier 3: Tens WITH gentle borrowing
        3: [[25, 9], [42, 16], [53, 18], [64, 28], [52, 16], [71, 24]],
        // Tier 4: Harder borrowing up to 100
        4: [[81, 36], [100, 36], [75, 29], [92, 47], [84, 58], [90, 34]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${a} − ${b} = ?`,
          a - b,
          `Erst den Zehner abziehen, dann in kleinen Sprüngen den Rest wegnehmen.`
        )
      );
    }

    // -------------------------------------------------------------------------
    // vc-mix-1: Street Mix (+ & − mixed at same safe cognitive level!)
    // -------------------------------------------------------------------------
    case 'vc-mix-1': {
      const banks: Record<MissionTier, Array<[number, '+' | '−', number]>> = {
        1: [[4, '+', 5], [9, '−', 3], [6, '+', 2], [8, '−', 5], [3, '+', 6], [7, '−', 4]],
        2: [[24, '+', 13], [48, '−', 15], [32, '+', 25], [67, '−', 24], [51, '+', 18], [76, '−', 32]],
        3: [[28, '+', 15], [43, '−', 17], [36, '+', 26], [54, '−', 18], [47, '+', 16], [62, '−', 25]],
        4: [[58, '+', 27], [82, '−', 36], [49, '+', 34], [91, '−', 45], [66, '+', 28], [100, '−', 43]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, op, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${a} ${op} ${b} = ?`,
          op === '+' ? a + b : a - b,
          op === '+' ? 'Achte auf das Plus (+): zusammenzählen.' : 'Achte auf das Minus (−): abziehen.'
        )
      );
    }

    // -------------------------------------------------------------------------
    // py-04: Einmaleins (2/5/10 -> 3/4 -> 6/7 -> 8/9)
    // -------------------------------------------------------------------------
    case 'py-04': {
      const banks: Record<MissionTier, Array<[number, number]>> = {
        1: [[2, 4], [5, 3], [10, 4], [2, 7], [5, 6], [10, 7]],
        2: [[3, 4], [4, 5], [3, 6], [4, 7], [3, 8], [4, 6]],
        3: [[6, 4], [7, 5], [6, 6], [7, 6], [6, 8], [7, 7]],
        4: [[8, 6], [9, 4], [7, 8], [8, 8], [9, 6], [9, 7]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${a} · ${b} = ?`,
          a * b,
          `Zerlege in einfache Pakete (z. B. 5 · ${b} und den Rest dazu).`
        )
      );
    }

    // -------------------------------------------------------------------------
    // py-05: Teilen (÷2/5/10 -> ÷3/4 -> ÷6/7 -> ÷8/9)
    // -------------------------------------------------------------------------
    case 'py-05': {
      const banks: Record<MissionTier, Array<[number, number]>> = {
        1: [[10, 2], [15, 5], [30, 10], [16, 2], [25, 5], [40, 10]],
        2: [[12, 3], [20, 4], [18, 3], [28, 4], [24, 4], [27, 3]],
        3: [[24, 6], [35, 7], [36, 6], [42, 7], [48, 6], [56, 7]],
        4: [[32, 8], [45, 9], [48, 8], [63, 9], [64, 8], [72, 9]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([total, div], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${total} : ${div} = ?`,
          total / div,
          `Dreh es um: Welche Zahl mal ${div} ergibt ${total}?`
        )
      );
    }

    // -------------------------------------------------------------------------
    // vc-dec-1: Kommazahlen addieren (STRICTLY NO NEGATIVES!)
    // -------------------------------------------------------------------------
    case 'vc-dec-1': {
      const banks: Record<MissionTier, Array<[number, number]>> = {
        // Tier 1: Tenths below 1 (no carry)
        1: [[0.2, 0.3], [0.4, 0.5], [0.1, 0.6], [0.3, 0.4], [0.2, 0.5]],
        // Tier 2: Tenths making exact 1.0
        2: [[0.3, 0.7], [0.5, 0.5], [0.4, 0.6], [0.2, 0.8], [0.1, 0.9]],
        // Tier 3: Whole + tenths without carry
        3: [[1.4, 2.3], [3.2, 1.5], [2.1, 4.6], [5.3, 2.4], [1.2, 3.5]],
        // Tier 4: With carry across the whole number (e.g. 0,3 + 1,7)
        4: [[0.3, 1.7], [1.8, 2.5], [2.6, 1.7], [3.9, 1.4], [2.4, 1.8]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${fmtDec(a)} + ${fmtDec(b)} = ?`,
          Math.round((a + b) * 10) / 10,
          'Denk an Euro & 10-Cent-Stücke: Erst die Cents zusammen, dann die vollen Euros.',
          { numericTolerance: 0.01 }
        )
      );
    }

    // -------------------------------------------------------------------------
    // vc-dec-2: Kommazahlen abziehen (STRICTLY NO NEGATIVES!)
    // -------------------------------------------------------------------------
    case 'vc-dec-2': {
      const banks: Record<MissionTier, Array<[number, number]>> = {
        // Tier 1: Tenths without borrow
        1: [[0.8, 0.3], [0.9, 0.4], [0.7, 0.2], [0.6, 0.5], [0.9, 0.2]],
        // Tier 2: Subtract from exact whole (1,0 − 0,3)
        2: [[1.0, 0.3], [1.0, 0.6], [2.0, 0.5], [1.0, 0.2], [2.0, 0.4]],
        // Tier 3: Whole + tenths without borrow
        3: [[4.6, 1.2], [5.8, 2.3], [6.9, 3.4], [3.7, 1.5], [7.5, 2.1]],
        // Tier 4: With borrow across the comma (6,4 − 2,8)
        4: [[6.4, 2.8], [5.2, 1.7], [4.1, 1.6], [7.3, 2.9], [3.2, 1.5]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${fmtDec(a)} − ${fmtDec(b)} = ?`,
          Math.round((a - b) * 10) / 10,
          'Denk an Euro & Cents: Erst die vollen Euros abziehen, dann die Cents.',
          { numericTolerance: 0.01 }
        )
      );
    }

    // -------------------------------------------------------------------------
    // vc-neg-1: Negative Zahlen verstehen & plus (STRICTLY NO DECIMALS!)
    // -------------------------------------------------------------------------
    case 'vc-neg-1': {
      if (tier === 1) {
        // Tier 1: Pure understanding — which temperature/balance is higher (warmer)?
        const pairs: Array<[number, number]> = [
          [-2, -7],
          [-5, -1],
          [0, -4],
          [-9, -3],
          [-6, -2],
        ];
        return pickCycle(pairs, count, seedOffset).map(([a, b], idx) => {
          const bigger = Math.max(a, b);
          return makeChoiceQ(
            stepId,
            tier,
            idx,
            `Welche Zahl ist größer (wärmer am Thermometer): ${a} oder ${b}?`,
            [String(a), String(b)],
            String(bigger),
            'Auf dem Thermometer liegt die größere Zahl weiter oben (näher an 0 oder im Plus).'
          );
        });
      }
      if (tier === 2) {
        // Tier 2: Moving UP from negative toward 0 (-5 + 3 = -2)
        const pairs: Array<[number, number]> = [[-5, 3], [-6, 2], [-8, 5], [-4, 4], [-7, 4]];
        return pickCycle(pairs, count, seedOffset).map(([a, b], idx) =>
          makeNumQ(
            stepId,
            tier,
            idx,
            `${a} + ${b} = ?`,
            a + b,
            `Starte bei ${a} Grad und gehe ${b} Grad nach oben (wärmer).`
          )
        );
      }
      if (tier === 3) {
        // Tier 3: Negative + Negative (-5 + (-5) = -10)
        const pairs: Array<[number, number]> = [[-5, -5], [-4, -3], [-2, -6], [-7, -3], [-6, -5]];
        return pickCycle(pairs, count, seedOffset).map(([a, b], idx) =>
          makeNumQ(
            stepId,
            tier,
            idx,
            `${a} + (${b}) = ?`,
            a + b,
            `Du hast ${Math.abs(a)} € Schulden und es kommen ${Math.abs(b)} € Schulden dazu.`
          )
        );
      }
      // Tier 4: Crossing 0 into positive (-5 + 8 = 3)
      const pairs: Array<[number, number]> = [[-5, 8], [-3, 7], [-6, 10], [-4, 9], [-7, 12]];
      return pickCycle(pairs, count, seedOffset).map(([a, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${a} + ${b} = ?`,
          a + b,
          `Erst von ${a} bis zur 0 hochgehen, dann den Rest ins Plus weiter.`
        )
      );
    }

    // -------------------------------------------------------------------------
    // vc-neg-2: Negative Zahlen minus rechnen (STRICTLY NO DECIMALS!)
    // -------------------------------------------------------------------------
    case 'vc-neg-2': {
      const banks: Record<MissionTier, Array<[number, number]>> = {
        // Tier 1: Small step just below 0 (3 − 5 = -2)
        1: [[3, 5], [2, 4], [1, 3], [4, 6], [2, 5]],
        // Tier 2: Starting negative and going further down (-2 − 4 = -6)
        2: [[-2, 4], [-3, 5], [-1, 6], [-4, 3], [-5, 2]],
        // Tier 3: Bigger drop below 0 (5 − 12 = -7)
        3: [[5, 12], [3, 10], [4, 11], [2, 9], [6, 14]],
        // Tier 4: Larger negative minus (-6 − 7 = -13)
        4: [[-6, 7], [-8, 5], [-9, 6], [-7, 8], [-10, 6]],
      };
      return pickCycle(banks[tier], count, seedOffset).map(([a, b], idx) =>
        makeNumQ(
          stepId,
          tier,
          idx,
          `${a} − ${b} = ?`,
          a - b,
          `Starte bei ${a} auf dem Thermometer und gehe ${b} Schritte nach unten (kälter).`
        )
      );
    }

    // -------------------------------------------------------------------------
    // vc-mix-2: Komma & Negative behutsam kombinieren (ONLY AFTER BOTH ARE LEARNED!)
    // -------------------------------------------------------------------------
    case 'vc-mix-2': {
      const banks: Record<MissionTier, Array<{ prompt: string; ans: number; hint: string }>> = {
        1: [
          { prompt: '2,5 − 1,0 = ?', ans: 1.5, hint: 'Erst 1 vollen Euro von 2,50 € abziehen.' },
          { prompt: '-3 + 2 = ?', ans: -1, hint: 'Von -3 zwei Schritte Richtung 0.' },
          { prompt: '1,2 + 0,8 = ?', ans: 2, hint: '20 Cent + 80 Cent = 1 voller Euro.' },
          { prompt: '2 − 5 = ?', ans: -3, hint: 'Erst bis 0 (−2), dann noch 3 ins Minus.' },
        ],
        2: [
          { prompt: '0,5 − 1,5 = ?', ans: -1, hint: 'Erst 0,5 bis zur 0, dann noch 1,0 ins Minus.' },
          { prompt: '1,0 − 2,5 = ?', ans: -1.5, hint: 'Erst 1,0 bis zur 0, dann noch 1,5 ins Minus.' },
          { prompt: '-1,5 + 1,0 = ?', ans: -0.5, hint: 'Von -1,5 einen ganzen Schritt Richtung 0.' },
          { prompt: '0,5 − 2,0 = ?', ans: -1.5, hint: 'Erst 0,5 bis zur 0, dann noch 1,5 ins Minus.' },
        ],
        3: [
          { prompt: '-1,5 + (-0,5) = ?', ans: -2, hint: '1,50 € Schulden plus 0,50 € Schulden: erst zusammenzählen, dann Minus davor.' },
          { prompt: '-2,0 + (-1,5) = ?', ans: -3.5, hint: 'Beides Schulden: zusammenzählen und Minus davor.' },
          { prompt: '-0,5 + (-2,5) = ?', ans: -3, hint: '0,50 € Schulden plus 2,50 € Schulden: erst zusammenzählen, dann Minus davor.' },
          { prompt: '-1,2 + (-0,8) = ?', ans: -2, hint: '1,20 € Schulden plus 0,80 € Schulden: erst zusammenzählen, dann Minus davor.' },
        ],
        4: [
          { prompt: '1,2 − 3,2 = ?', ans: -2, hint: 'Erst 1,2 bis zur 0, dann noch 2,0 ins Minus.' },
          { prompt: '-2,5 + 4,0 = ?', ans: 1.5, hint: 'Erst 2,5 bis zur 0, dann noch 1,5 ins Plus.' },
          { prompt: '0,8 − 2,3 = ?', ans: -1.5, hint: 'Erst 0,8 bis zur 0, dann noch 1,5 ins Minus.' },
          { prompt: '-1,4 − 1,6 = ?', ans: -3, hint: 'Du bist bei -1,4 und gehst noch 1,6 tiefer ins Minus.' },
        ],
      };
      return pickCycle(banks[tier], count, seedOffset).map((item, idx) =>
        makeNumQ(stepId, tier, idx, item.prompt, item.ans, item.hint, { numericTolerance: 0.01 })
      );
    }

    // -------------------------------------------------------------------------
    // py-06..py-26: Adaptive 4-Tier wrapper over PYTHAGORAS_STEPS
    // Tier 1 converts numeric questions to gentle 4-option multiple choice!
    // Tier 2-4 step through progressively higher variants.
    // -------------------------------------------------------------------------
    default: {
      const step = PYTHAGORAS_STEPS.find((s) => s.id === stepId) ?? PYTHAGORAS_STEPS[0];
      const tierOffset = tier === 1 ? 0 : tier === 2 ? 0 : tier === 3 ? 2 : 4;
      const questions: MicroQuestion[] = [];
      for (let i = 0; i < count; i++) {
        const q = step.generateQuestion(seedOffset + tierOffset + i);
        if (tier === 1 && q.inputMode === 'number' && !q.allowCalculator) {
          const numAns = Number(q.correctAnswer.replace(',', '.'));
          if (Number.isFinite(numAns)) {
            const deltaA = numAns >= 10 ? 2 : 1;
            const deltaB = numAns >= 20 ? 5 : 2;
            const opts = Array.from(
              new Set([
                q.correctAnswer,
                fmtDec(Math.max(0, numAns - deltaA)),
                fmtDec(numAns + deltaA),
                fmtDec(numAns + deltaB),
              ])
            ).sort((x, y) => Number(x.replace(',', '.')) - Number(y.replace(',', '.')));
            questions.push({
              ...q,
              id: `${q.id}-t1`,
              inputMode: 'choice',
              options: opts,
            });
            continue;
          }
        }
        questions.push({ ...q, id: `${q.id}-t${tier}` });
      }
      return questions;
    }
  }
}
