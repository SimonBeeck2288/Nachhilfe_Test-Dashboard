import type { MicroQuestion } from '../microsteps/types';
import type { BreakdownStep, TaskBreakdown } from './viceCityTypes';

function fmt(n: number): string {
  const rounded = Math.round(n * 100) / 100;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded).replace('.', ',');
}

function buildDecimalAcceptedAnswers(ans: number): string[] {
  const rounded = Math.round(ans * 100) / 100;
  const formatted = fmt(rounded);
  const dotFormatted = formatted.replace(',', '.');
  const oneDecDot = rounded.toFixed(1);
  const oneDecComma = oneDecDot.replace('.', ',');
  const twoDecDot = rounded.toFixed(2);
  const twoDecComma = twoDecDot.replace('.', ',');
  if (rounded === 0) {
    return Array.from(new Set(['0', '0,0', '0.0', '0,00', '0.00']));
  }
  return Array.from(
    new Set([formatted, dotFormatted, oneDecComma, oneDecDot, twoDecComma, twoDecDot])
  );
}

function getDecimalPlaces(n: number): number {
  const s = String(Math.round(Math.abs(n) * 100) / 100);
  const idx = s.indexOf('.');
  return idx === -1 ? 0 : s.length - idx - 1;
}

function parseBinary(prompt: string): { a: number; op: '+' | '−' | '·' | ':'; b: number } | null {
  // Handle negative-in-parens like "-5 + (-3) = ?"
  const negParen = prompt.match(/(-?\d+(?:[.,]\d+)?)\s*\+\s*\((-\d+(?:[.,]\d+)?)\)/);
  if (negParen) {
    return {
      a: Number(negParen[1].replace(',', '.')),
      op: '+',
      b: Number(negParen[2].replace(',', '.')),
    };
  }
  const m = prompt.match(/(-?\d+(?:[.,]\d+)?)(?:\s*([+−·:])\s*|\s+(-)\s+)(-?\d+(?:[.,]\d+)?)/);
  if (!m) return null;
  const rawOp = m[2] ?? m[3];
  const op = (rawOp === '-' ? '−' : rawOp) as '+' | '−' | '·' | ':';
  return {
    a: Number(m[1].replace(',', '.')),
    op,
    b: Number(m[4].replace(',', '.')),
  };
}

/**
 * Generates an interactive, step-by-step "Safe-Cracker" breakdown minigame
 * with foolproof, concrete German "Warum das klappt" explanations.
 */
export function buildTaskBreakdown(question: MicroQuestion, stepId: string): TaskBreakdown {
  const prompt = question.prompt;
  const bin = parseBinary(prompt);

  // =========================================================================
  // 1. NEGATIVE NUMBERS (Addition & Subtraction)
  // =========================================================================
  if (bin && (bin.a < 0 || bin.b < 0 || (bin.op === '−' && bin.a < bin.b))) {
    const { a, op, b } = bin;
    const result = Math.round((op === '+' ? a + b : a - b) * 10) / 10;

    // Case A: Negative + Negative (e.g. -5 + (-3) = -8)
    if (op === '+' && a < 0 && b < 0) {
      const absA = Math.abs(a);
      const absB = Math.abs(b);
      const sumAbs = Math.round((absA + absB) * 10) / 10;
      return {
        originalPrompt: prompt,
        title: 'Schulden + Schulden zerlegen',
        steps: [
          {
            label: 'Schloss 1 · Schulden zusammenzählen',
            prompt: `Erst ohne Minus rechnen: ${fmt(absA)} + ${fmt(absB)} = ?`,
            answer: fmt(sumAbs),
            hint: `Zähle einfach ${fmt(absA)} und ${fmt(absB)} zusammen.`,
          },
          {
            label: 'Schloss 2 · Minus-Zeichen davor',
            prompt: `Es bleiben Schulden — setze das Minus davor:`,
            answer: fmt(result),
            hint: `Schreibe einfach ein Minus-Zeichen direkt vor die ${fmt(sumAbs)}.`,
          },
        ],
        whyItWorks: `Stell dir dein Konto vor: Du hast ${fmt(absA)} € Schulden (${fmt(a)}) und machst noch ${fmt(absB)} € Schulden dazu. Schulden plus Schulden werden einfach mehr Schulden → insgesamt ${fmt(result)} €.`,
      };
    }

    // Case B: Negative + Positive (e.g. -5 + 3 = -2 OR -5 + 8 = 3)
    if (op === '+' && a < 0 && b > 0) {
      const absA = Math.abs(a);
      if (b <= absA) {
        return {
          originalPrompt: prompt,
          title: 'Am Thermometer nach oben klettern',
          steps: [
            {
              label: 'Schloss 1 · Wie viel weniger Schulden?',
              prompt: `Du bist ${fmt(absA)} unter 0 und gehst ${fmt(b)} hoch: ${fmt(absA)} − ${fmt(b)} = ?`,
              answer: fmt(Math.round((absA - b) * 10) / 10),
              hint: `Rechne einfach ${fmt(absA)} minus ${fmt(b)}.`,
            },
            {
              label: 'Schloss 2 · Endstand (noch unter 0?)',
              prompt: `Endstand am Thermometer (mit Minus, falls noch unter 0):`,
              answer: fmt(result),
              hint: result === 0 ? 'Du landest genau beim Nullpunkt — weder Plus noch Minus.' : 'Du bleibst noch unter Null: setze das Minus-Zeichen vor das Ergebnis aus Schloss 1.',
            },
          ],
          whyItWorks: `Du startest bei ${fmt(a)} Grad (unter Null). Wenn es ${fmt(b)} Grad wärmer wird, kommst du näher an die 0 heran — du bleibst aber noch bei ${fmt(result)} Grad.`,
        };
      }
      // Crosses 0 into positive (e.g. -5 + 8 = 3)
      const rest = Math.round((b - absA) * 10) / 10;
      return {
        originalPrompt: prompt,
        title: 'Zwischenstopp bei der 0',
        steps: [
          {
            label: 'Schloss 1 · Erst bis zur 0',
            prompt: `Von ${fmt(a)} bis zur 0 brauchst du ${fmt(absA)}. Wie viel bleibt von ${fmt(b)} noch übrig? (${fmt(b)} − ${fmt(absA)})`,
            answer: fmt(rest),
            hint: `Rechne ${fmt(b)} minus ${fmt(absA)}.`,
          },
          {
            label: 'Schloss 2 · Von der 0 ins Plus',
            prompt: `Jetzt von 0 noch ${fmt(rest)} nach oben: 0 + ${fmt(rest)} = ?`,
            answer: fmt(result),
            hint: 'Ab der 0 gehst du ins Plus — die Zahl bleibt positiv (ohne Minus).',
          },
        ],
        whyItWorks: `Bei ${fmt(a)} + ${fmt(b)} machst du immer kurz Halt bei der 0: Erst brauchst du ${fmt(absA)} Schritte bis zur 0, und die restlichen ${fmt(rest)} Schritte gehst du einfach ins Plus → ${fmt(result)}.`,
      };
    }

    // Case C: Positive − larger Positive (e.g. 3 − 5 = -2)
    if (op === '−' && a >= 0 && b > a) {
      const belowZero = Math.round((b - a) * 10) / 10;
      return {
        originalPrompt: prompt,
        title: 'Erst bis zur 0, dann ins Minus',
        steps: [
          {
            label: 'Schloss 1 · Bis zur 0 abziehen',
            prompt: `Von ${fmt(a)} ziehst du erst ${fmt(a)} ab (dann bist du bei 0). Wie viel musst du noch abziehen? (${fmt(b)} − ${fmt(a)})`,
            answer: fmt(belowZero),
            hint: `Rechne ${fmt(b)} minus ${fmt(a)}.`,
          },
          {
            label: 'Schloss 2 · Unter die 0 gehen',
            prompt: `Von 0 gehst du noch ${fmt(belowZero)} nach unten (Minus davor!):`,
            answer: fmt(result),
            hint: `Schreibe einfach ein Minus-Zeichen direkt vor das Ergebnis aus Schloss 1 (${fmt(belowZero)}).`,
          },
        ],
        whyItWorks: `Du hast ${fmt(a)} € und gibst ${fmt(b)} € aus. Erst sind deine ${fmt(a)} € weg (0 €), und dann fehlen noch ${fmt(belowZero)} € → Kontostand ${fmt(result)} €.`,
      };
    }

    // Case D: Negative − Positive (e.g. -2 − 4 = -6)
    if (op === '−' && a < 0 && b > 0) {
      const absA = Math.abs(a);
      const totalDown = Math.round((absA + b) * 10) / 10;
      return {
        originalPrompt: prompt,
        title: 'Noch weiter unter Null',
        steps: [
          {
            label: 'Schloss 1 · Schritte nach unten zählen',
            prompt: `Du bist ${fmt(absA)} unter 0 und gehst noch ${fmt(b)} tiefer: ${fmt(absA)} + ${fmt(b)} = ?`,
            answer: fmt(totalDown),
            hint: `Zähle ${fmt(absA)} und ${fmt(b)} zusammen.`,
          },
          {
            label: 'Schloss 2 · Minus davor setzen',
            prompt: `Weil alles unter 0 liegt, setze das Minus davor:`,
            answer: fmt(result),
            hint: `Setze einfach ein Minus-Zeichen direkt vor das Ergebnis aus Schloss 1 (${fmt(totalDown)}).`,
          },
        ],
        whyItWorks: `Es sind schon ${fmt(a)} Grad und es wird noch ${fmt(b)} Grad kälter. Auf dem Thermometer rutschst du einfach weiter nach unten → ${fmt(result)} Grad.`,
      };
    }
  }

  // =========================================================================
  // 2. POSITIVE DECIMALS (+ and −)
  // =========================================================================
  if (bin && (!Number.isInteger(bin.a) || !Number.isInteger(bin.b))) {
    const { a, op, b } = bin;
    const isHundredths = getDecimalPlaces(a) >= 2 || getDecimalPlaces(b) >= 2;
    const scale = isHundredths ? 100 : 10;
    const unitLabel = isHundredths ? 'Hundertstel' : 'Zehntel';
    const coinLabel = isHundredths ? '1-Cent-Münzen' : '10-Cent-Münzen';
    const titleCoin = isHundredths ? '1-Cent-Stücken' : '10-Cent-Stücken';
    const shiftWord = isHundredths ? '2 Stellen' : '1 Stelle';
    const zeroPrefix = isHundredths ? '0,0…' : '0,…';
    const centsA = Math.round(a * scale);
    const centsB = Math.round(b * scale);
    if (op === '+') {
      const totalCents = centsA + centsB;
      const ans = totalCents / scale;
      const formattedAns = fmt(ans);
      const isSingleDigitScale10 = !isHundredths && Math.abs(totalCents) > 0 && Math.abs(totalCents) < 10;
      return {
        originalPrompt: prompt,
        title: `Komma-Trick: In ${titleCoin} rechnen`,
        steps: [
          {
            label: 'Schloss 1 · Erst ohne Komma zählen',
            prompt: `Denk dir das Komma weg (${fmt(a)} → ${centsA}, ${fmt(b)} → ${centsB}): ${centsA} + ${centsB} = ?`,
            answer: String(totalCents),
            hint: `Erst ohne Komma rechnen: zähle ${centsA} und ${centsB} als ganze Zahlen zusammen. Das Komma kommt erst in Schloss 2!`,
          },
          {
            label: isSingleDigitScale10
              ? 'Schloss 2 · Jetzt wieder mit Komma (0,…)'
              : `Schloss 2 · Komma ${shiftWord} von rechts setzen`,
            prompt: isSingleDigitScale10
              ? `Jetzt wieder als Kommazahl (${totalCents} ${unitLabel} → ${zeroPrefix}):`
              : `Setze bei ${totalCents} das Komma ${shiftWord} von rechts:`,
            answer: formattedAns,
            acceptedAnswers: buildDecimalAcceptedAnswers(ans),
            hint: isSingleDigitScale10
              ? `Schreibe „0,“ direkt vor die ${totalCents} (mit Komma oder Punkt).`
              : `Rücke bei ${totalCents} das Komma genau ${shiftWord} von rechts nach links (z. B. 12 → 1,2 oder 20 → 2).`,
          },
        ],
        whyItWorks: `${fmt(a)} € sind ${centsA} Stück ${coinLabel} und ${fmt(b)} € sind ${centsB} Stück. Zusammen hast du ${totalCents} ${isHundredths ? 'Cent-Münzen' : 'Zehner-Münzen'} — und ${scale} Stück sind immer 1 voller Euro, also ${formattedAns} €.`,
      };
    }
    if (op === '−') {
      const diffCents = centsA - centsB;
      const ans = diffCents / scale;
      const formattedAns = fmt(ans);
      const isSingleDigitScale10 = !isHundredths && Math.abs(diffCents) > 0 && Math.abs(diffCents) < 10;
      return {
        originalPrompt: prompt,
        title: `Komma-Trick: In ${titleCoin} abziehen`,
        steps: [
          {
            label: 'Schloss 1 · Erst ohne Komma abziehen',
            prompt: `Denk dir das Komma weg (${fmt(a)} → ${centsA}, ${fmt(b)} → ${centsB}): ${centsA} − ${centsB} = ?`,
            answer: String(diffCents),
            hint: `Erst ohne Komma rechnen: ziehe ${centsB} von ${centsA} als ganze Zahlen ab. Das Komma kommt erst in Schloss 2!`,
          },
          {
            label: isSingleDigitScale10
              ? 'Schloss 2 · Jetzt wieder mit Komma (0,…)'
              : `Schloss 2 · Komma ${shiftWord} von rechts setzen`,
            prompt: isSingleDigitScale10
              ? `Jetzt wieder als Kommazahl (${diffCents} ${unitLabel} → ${zeroPrefix}):`
              : `Setze bei ${diffCents} das Komma ${shiftWord} von rechts:`,
            answer: formattedAns,
            acceptedAnswers: buildDecimalAcceptedAnswers(ans),
            hint: isSingleDigitScale10
              ? `Schreibe „0,“ direkt vor die ${diffCents} (mit Komma oder Punkt).`
              : `Rücke bei ${diffCents} das Komma genau ${shiftWord} von rechts nach links (z. B. 12 → 1,2 oder 20 → 2).`,
          },
        ],
        whyItWorks: `Wenn du beide Zahlen als ${coinLabel} siehst (${centsA} − ${centsB} = ${diffCents}), fällt das Komma beim Rechnen komplett weg. Am Ende machst du aus ${diffCents} ${unitLabel}n wieder ${formattedAns}.`,
      };
    }
  }

  // =========================================================================
  // 3. WHOLE NUMBER SUBTRACTION (e.g. 46 − 14 vs 64 − 28)
  // =========================================================================
  if (bin && bin.op === '−') {
    const { a, b } = bin;
    const ans = a - b;
    const aTens = Math.floor(a / 10) * 10;
    const aOnes = a % 10;
    const bTens = Math.floor(b / 10) * 10;
    const bOnes = b % 10;

    // Single-digit subtraction (Tier 1: 0-9)
    if (a < 10 && b < 10) {
      return {
        originalPrompt: prompt,
        title: 'Rückwärts zählen',
        steps: [
          {
            label: 'Schloss 1 · Rückwärts-Check',
            prompt: `Du hast ${a} und nimmst ${b} weg. Was bleibt übrig?`,
            answer: String(ans),
            hint: `Zähle von ${a} genau ${b} Schritte rückwärts.`,
          },
        ],
        whyItWorks: `Bei ${a} − ${b} kannst du auch rückwärts denken: „Wie viel fehlt von ${b} bis zur ${a}?“ Genau ${ans}!`,
      };
    }

    // NO BORROWING (e.g. 46 − 14: 6 >= 4!)
    if (aOnes >= bOnes && bTens > 0) {
      const tensDiff = aTens - bTens;
      const onesDiff = aOnes - bOnes;
      return {
        originalPrompt: prompt,
        title: 'Zehner & Einer getrennt abziehen',
        steps: [
          {
            label: 'Schloss 1 · Erst die Zehner',
            prompt: `${aTens} − ${bTens} = ?`,
            answer: String(tensDiff),
            hint: `Ziehe nur die glatten Zehner ab: ${aTens} minus ${bTens}.`,
          },
          {
            label: 'Schloss 2 · Dann die Einer',
            prompt: `${aOnes} − ${bOnes} = ?`,
            answer: String(onesDiff),
            hint: `Ziehe nur die kleinen Einer ab: ${aOnes} minus ${bOnes}.`,
          },
          {
            label: 'Schloss 3 · Beide Teile zusammenlegen',
            prompt: `${tensDiff} + ${onesDiff} = ?`,
            answer: String(ans),
            hint: `Lege die ${tensDiff} und die ${onesDiff} wieder zusammen.`,
          },
        ],
        whyItWorks: `Stell dir 10-Euro-Scheine und 1-Euro-Münzen vor: Weil ${aOnes} größer oder gleich ${bOnes} ist, kannst du erst die Scheine abziehen (${aTens} − ${bTens} = ${tensDiff}), dann die Münzen (${aOnes} − ${bOnes} = ${onesDiff}) und beides am Ende zusammenzählen (${ans}).`,
      };
    }

    // WITH BORROWING (e.g. 64 − 28: 4 < 8!)
    const afterTens = a - bTens;
    const toSmoothTen = afterTens % 10;
    const smoothTen = afterTens - toSmoothTen;
    const remainingOnes = bOnes - toSmoothTen;
    const steps: BreakdownStep[] = [];

    if (bTens > 0) {
      steps.push({
        label: 'Schloss 1 · Erst den glatten Zehner weg',
        prompt: `${a} − ${bTens} = ?`,
        answer: String(afterTens),
        hint: `Die hintere Ziffer (${aOnes}) bleibt gleich — nur vorne ${bTens / 10} Zehner abziehen.`,
      });
    }
    if (toSmoothTen > 0 && remainingOnes > 0) {
      steps.push({
        label: `Schloss ${steps.length + 1} · Stopp beim glatten Zehner`,
        prompt: `${afterTens} − ${toSmoothTen} = ?`,
        answer: String(smoothTen),
        hint: `Nimm genau die Einer (${toSmoothTen}) weg, sodass hinten eine 0 steht.`,
      });
      steps.push({
        label: `Schloss ${steps.length + 1} · Restliche ${remainingOnes} abziehen`,
        prompt: `Von ${bOnes} sind ${toSmoothTen} schon weg → jetzt noch ${smoothTen} − ${remainingOnes} = ?`,
        answer: String(ans),
        hint: `Zähle von ${smoothTen} noch ${remainingOnes} Schritte runter.`,
      });
    } else {
      steps.push({
        label: `Schloss ${steps.length + 1} · Einer abziehen`,
        prompt: `${afterTens} − ${bOnes} = ?`,
        answer: String(ans),
        hint: `Ziehe von ${afterTens} noch ${bOnes} ab.`,
      });
    }

    return {
      originalPrompt: prompt,
      title: 'Über den glatten Zehner springen',
      steps,
      whyItWorks:
        toSmoothTen > 0 && remainingOnes > 0
          ? `Wir zerlegen ${b} in ${bTens > 0 ? `${bTens} + ` : ''}${toSmoothTen} + ${remainingOnes}. Durch den Zwischenstopp bei der glatten ${smoothTen} musst du im Kopf nie kompliziert borgen — am Ende landest du sauber bei ${ans}.`
          : `Erst den glatten Zehner (${bTens}) wegnehmen, dann die ${bOnes} Einer — zwei kleine Schritte statt einer großen Kopfrechnung.`,
    };
  }

  // =========================================================================
  // 4. WHOLE NUMBER ADDITION (e.g. 24 + 15 vs 36 + 27)
  // =========================================================================
  if (bin && bin.op === '+') {
    const { a, b } = bin;
    const ans = a + b;
    const aTens = Math.floor(a / 10) * 10;
    const aOnes = a % 10;
    const bTens = Math.floor(b / 10) * 10;
    const bOnes = b % 10;

    if (a < 10 && b < 10) {
      return {
        originalPrompt: prompt,
        title: 'Weiterzählen',
        steps: [
          {
            label: 'Schloss 1 · Zusammenzählen',
            prompt: `Starte bei der größeren Zahl (${Math.max(a, b)}) und zähle ${Math.min(a, b)} weiter:`,
            answer: String(ans),
            hint: `Von ${Math.max(a, b)} genau ${Math.min(a, b)} Schritte nach oben.`,
          },
        ],
        whyItWorks: `Beim Plusrechnen darfst du die Reihenfolge tauschen: Bei der größeren Zahl starten (${Math.max(a, b)}) spart dir Zählschritte.`,
      };
    }

    // No carry
    if (aOnes + bOnes < 10) {
      const tensSum = aTens + bTens;
      const onesSum = aOnes + bOnes;
      return {
        originalPrompt: prompt,
        title: 'Zehner & Einer getrennt addieren',
        steps: [
          {
            label: 'Schloss 1 · Erst die Zehner',
            prompt: `${aTens} + ${bTens} = ?`,
            answer: String(tensSum),
            hint: `Addiere nur die glatten Zehner: ${aTens} + ${bTens}.`,
          },
          {
            label: 'Schloss 2 · Dann die Einer',
            prompt: `${aOnes} + ${bOnes} = ?`,
            answer: String(onesSum),
            hint: `Addiere nur die Einer: ${aOnes} + ${bOnes}.`,
          },
          {
            label: 'Schloss 3 · Zusammenlegen',
            prompt: `${tensSum} + ${onesSum} = ?`,
            answer: String(ans),
            hint: `Lege die ${tensSum} und die ${onesSum} wieder zusammen (Zehner vorne, Einer hinten).`,
          },
        ],
        whyItWorks: `Wie bei 10-Euro-Scheinen (${aTens} + ${bTens} = ${tensSum}) und 1-Euro-Münzen (${aOnes} + ${bOnes} = ${onesSum}): getrennt zählen und am Ende auf einen Haufen legen → ${ans}.`,
      };
    }

    // With carry
    const afterTens = a + bTens;
    const toNextTen = 10 - (afterTens % 10);
    const nextTen = afterTens + toNextTen;
    const rest = bOnes - toNextTen;
    return {
      originalPrompt: prompt,
      title: 'Bis zum nächsten glatten Zehner auffüllen',
      steps: [
        {
          label: 'Schloss 1 · Erst den Zehner dazu',
          prompt: `${a} + ${bTens} = ?`,
          answer: String(afterTens),
          hint: `Hinten bleibt die ${aOnes}, vorne kommen ${bTens / 10} Zehner dazu.`,
        },
        {
          label: 'Schloss 2 · Bis zum nächsten glatten Zehner auffüllen',
          prompt: `${afterTens} + ${toNextTen} = ?`,
          answer: String(nextTen),
          hint: `Addiere ${toNextTen} zu ${afterTens}, damit du beim nächsten glatten Zehner (hinten 0) landest.`,
        },
        {
          label: `Schloss 3 · Restliche ${rest} dazu`,
          prompt: `Von ${bOnes} sind ${toNextTen} schon verbraucht → ${nextTen} + ${rest} = ?`,
          answer: String(ans),
          hint: `Zähle von der glatten ${nextTen} noch ${rest} Schritte nach oben.`,
        },
      ],
      whyItWorks: `Wir teilen ${b} in ${bTens} + ${toNextTen} + ${rest}. Erst auf die glatte ${nextTen} zu springen macht den letzten Schritt (${nextTen} + ${rest}) kinderleicht!`,
    };
  }

  // =========================================================================
  // 5. MULTIPLICATION (a · b)
  // =========================================================================
  if (bin && bin.op === '·') {
    const { a, b } = bin;
    const ans = a * b;
    if (a > 5) {
      const part1 = 5 * b;
      const rem = a - 5;
      const part2 = rem * b;
      return {
        originalPrompt: prompt,
        title: 'In das leichte 5er-Paket zerlegen',
        steps: [
          {
            label: 'Schloss 1 · Das 5er-Paket',
            prompt: `5 · ${b} = ?`,
            answer: String(part1),
            hint: `Die 5er-Reihe geht leicht: 5 mal ${b}.`,
          },
          {
            label: `Schloss 2 · Das Rest-Paket (${rem} · ${b})`,
            prompt: `${rem} · ${b} = ?`,
            answer: String(part2),
            hint: `Es fehlen noch ${rem} Mal die ${b}.`,
          },
          {
            label: 'Schloss 3 · Beide Pakete addieren',
            prompt: `${part1} + ${part2} = ?`,
            answer: String(ans),
            hint: `Zähle ${part1} und ${part2} zusammen.`,
          },
        ],
        whyItWorks: `Jede schwierige Malaufgabe kannst du in zwei leichte aufteilen: ${a} · ${b} ist genau dasselbe wie 5 · ${b} (${part1}) plus ${rem} · ${b} (${part2}) = ${ans}.`,
      };
    }
    return {
      originalPrompt: prompt,
      title: 'Malnehmen als Plus-Kette',
      steps: [
        {
          label: 'Schloss 1 · Ergebnis berechnen',
          prompt: `${Array.from({ length: Math.min(a, 6) }).map(() => b).join(' + ')} = ?`,
          answer: String(ans),
          hint: `Zähle die ${b} genau ${a}-mal zusammen.`,
        },
      ],
      whyItWorks: `${a} · ${b} bedeutet einfach: du legst ${a} Haufen mit jeweils ${b} Teilen hin → zusammen ${ans}.`,
    };
  }

  // =========================================================================
  // 6. DIVISION (total : div)
  // =========================================================================
  if (bin && bin.op === ':') {
    const { a: total, b: div } = bin;
    const ans = total / div;
    return {
      originalPrompt: prompt,
      title: 'Teilen rückwärts als Malaufgabe lösen',
      steps: [
        {
          label: 'Schloss 1 · Umgekehrte Malaufgabe',
          prompt: `Welche Zahl mal ${div} ergibt genau ${total}? (? · ${div} = ${total})`,
          answer: String(ans),
          hint: `Gehe die ${div}er-Reihe hoch bis zur ${total}.`,
        },
      ],
      whyItWorks: `Teilen ist einfach das Gegenteil von Malnehmen: Weil ${ans} · ${div} = ${total} ist, passt die ${div} genau ${ans}-mal in die ${total}.`,
    };
  }

  // =========================================================================
  // 7. SQUARES & PYTHAGORAS EXPRESSIONS (a² + b², c² − a², b², √N, a²+b²=c²)
  // =========================================================================
  const sqAdd = prompt.match(/(\d+)²\s*\+\s*(\d+)²/);
  if (sqAdd) {
    const a = Number(sqAdd[1]);
    const b = Number(sqAdd[2]);
    return {
      originalPrompt: prompt,
      title: 'Erst quadrieren, dann addieren',
      steps: [
        { label: 'Schloss 1 · Erstes Quadrat', prompt: `${a}² = ${a} · ${a} = ?`, answer: String(a * a), hint: `Rechne ${a} mal sich selbst.` },
        { label: 'Schloss 2 · Zweites Quadrat', prompt: `${b}² = ${b} · ${b} = ?`, answer: String(b * b), hint: `Rechne ${b} mal sich selbst.` },
        { label: 'Schloss 3 · Beide Quadrate addieren', prompt: `${a * a} + ${b * b} = ?`, answer: String(a * a + b * b), hint: `Zähle ${a * a} und ${b * b} zusammen.` },
      ],
      whyItWorks: `Die Regel lautet immer: Erst jede Zahl mit sich selbst malnehmen (${a}² = ${a * a} und ${b}² = ${b * b}), und erst ganz zum Schluss zusammenzählen (${a * a + b * b}).`,
    };
  }

  const sqSub = prompt.match(/(\d+)²\s*−\s*(\d+)²/);
  if (sqSub) {
    const c = Number(sqSub[1]);
    const a = Number(sqSub[2]);
    return {
      originalPrompt: prompt,
      title: 'Erst quadrieren, dann abziehen',
      steps: [
        { label: 'Schloss 1 · Großes Quadrat', prompt: `${c}² = ${c} · ${c} = ?`, answer: String(c * c), hint: `Rechne ${c} mal ${c}.` },
        { label: 'Schloss 2 · Kleines Quadrat', prompt: `${a}² = ${a} · ${a} = ?`, answer: String(a * a), hint: `Rechne ${a} mal ${a}.` },
        { label: 'Schloss 3 · Abziehen', prompt: `${c * c} − ${a * a} = ?`, answer: String(c * c - a * a), hint: `Ziehe ${a * a} von ${c * c} ab.` },
      ],
      whyItWorks: `Wie bei zwei Flächen: Erst beide Quadratflächen ausrechnen (${c * c} und ${a * a}), dann die kleine Fläche von der großen abziehen → ${c * c - a * a}.`,
    };
  }

  const singleSq = prompt.match(/(\d+)²/);
  if (singleSq && (stepId === 'py-06' || stepId === 'py-07' || stepId === 'py-08')) {
    const b = Number(singleSq[1]);
    return {
      originalPrompt: prompt,
      title: 'Hoch 2 = Zahl mal sich selbst',
      steps: [
        {
          label: 'Schloss 1 · Als Malaufgabe rechnen',
          prompt: `${b}² bedeutet ${b} · ${b} = ?`,
          answer: String(b * b),
          hint: `Niemals mal 2 — rechne wirklich ${b} mal ${b}.`,
        },
      ],
      whyItWorks: `„Hoch 2“ meint immer ein echtes Quadrat mit ${b} Kästchen Breite und ${b} Kästchen Höhe. Deshalb rechnet man ${b} · ${b} = ${b * b}.`,
    };
  }

  const eqSq = prompt.match(/a²\s*\+\s*(\d+)\s*=\s*(\d+)/);
  if (eqSq) {
    const b2 = Number(eqSq[1]);
    const c2 = Number(eqSq[2]);
    const a2 = c2 - b2;
    const a = Math.round(Math.sqrt(a2));
    return {
      originalPrompt: prompt,
      title: 'Gleichung in 2 Schritten knacken',
      steps: [
        { label: 'Schloss 1 · Quadratzahl abziehen', prompt: `Erst a² allein stellen: ${c2} − ${b2} = ?`, answer: String(a2), hint: `Was auf der linken Seite + ${b2} steht, wird rechts − ${b2}.` },
        { label: 'Schloss 2 · Wurzel ziehen', prompt: `Welche Zahl mal sich selbst ergibt ${a2}? (√${a2})`, answer: String(a), hint: `Probiere Zahlen mal sich selbst im Kopf (z. B. ${a === 2 ? '3·3=9' : '2·2=4'} oder ${a === 5 ? '6·6=36' : '5·5=25'}), bis du ${a2} triffst.` },
      ],
      whyItWorks: `Zuerst schaufelst du a² frei (${c2} − ${b2} = ${a2}). Danach machst du das „hoch 2“ mit der Wurzel wieder rückgängig → a = ${a}.`,
    };
  }

  // Fallback for geometry / word / choice questions
  return {
    originalPrompt: prompt,
    title: 'Schritt-für-Schritt-Check',
    steps: [
      {
        label: 'Schloss 1 · Richtige Lösung eintragen',
        prompt: `${question.hint} → Was ist das richtige Ergebnis?`,
        answer: question.correctAnswer,
        acceptedAnswers: question.acceptedAnswers,
        hint: 'Lies den Tipp oben noch einmal Schritt für Schritt durch oder hol dir kurz den KI-Coach dazu.',
      },
    ],
    whyItWorks: `${question.hint} Deshalb ist hier ${question.correctAnswer} die sichere Lösung.`,
  };
}
