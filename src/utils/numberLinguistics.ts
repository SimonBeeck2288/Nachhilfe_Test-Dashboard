import type { LinguisticDeconstruction, WordMorphologyToken, DayOfWeekCycle, Base12Relic } from '../types/conceptLab';

const GERMAN_ONES: Record<number, string> = {
  0: 'null',
  1: 'eins',
  2: 'zwei',
  3: 'drei',
  4: 'vier',
  5: 'fünf',
  6: 'sechs',
  7: 'sieben',
  8: 'acht',
  9: 'neun',
};

const GERMAN_TEENS: Record<number, string> = {
  10: 'zehn',
  11: 'elf',
  12: 'zwölf',
  13: 'dreizehn',
  14: 'vierzehn',
  15: 'fünfzehn',
  16: 'sechzehn',
  17: 'siebzehn',
  18: 'achtzehn',
  19: 'neunzehn',
};

const GERMAN_TENS: Record<number, string> = {
  20: 'zwanzig',
  30: 'dreißig',
  40: 'vierzig',
  50: 'fünfzig',
  60: 'sechzig',
  70: 'siebzig',
  80: 'achtzig',
  90: 'neunzig',
};

const ENGLISH_ONES: Record<number, string> = {
  0: 'zero',
  1: 'one',
  2: 'two',
  3: 'three',
  4: 'four',
  5: 'five',
  6: 'six',
  7: 'seven',
  8: 'eight',
  9: 'nine',
};

const ENGLISH_TEENS: Record<number, string> = {
  10: 'ten',
  11: 'eleven',
  12: 'twelve',
  13: 'thirteen',
  14: 'fourteen',
  15: 'fifteen',
  16: 'sixteen',
  17: 'seventeen',
  18: 'eighteen',
  19: 'nineteen',
};

const ENGLISH_TENS: Record<number, string> = {
  20: 'twenty',
  30: 'thirty',
  40: 'forty',
  50: 'fifty',
  60: 'sixty',
  70: 'seventy',
  80: 'eighty',
  90: 'ninety',
};

export const COLOR_ONES = '#10B981'; // Green
export const COLOR_CONNECTOR = '#6B7280'; // Gray
export const COLOR_TENS = '#3B82F6'; // Blue
export const COLOR_HUNDREDS = '#EC4899'; // Pink
export const COLOR_THOUSANDS = '#8B5CF6'; // Purple
export const COLOR_IRREGULAR = '#F59E0B'; // Amber

export function deconstructNumber(n: number): LinguisticDeconstruction {
  const value = Math.max(0, Math.min(9999, Math.floor(n)));

  // German Deconstruction
  const germanTokens: WordMorphologyToken[] = [];
  let germanFullWord = '';
  let germanIsInverted = false;
  let germanExplanation = '';

  // English Deconstruction
  const englishTokens: WordMorphologyToken[] = [];
  let englishFullWord = '';
  let englishIsInverted = false;
  let englishExplanation = '';

  if (value === 0) {
    germanTokens.push({ text: 'null', type: 'ones', label: 'Einer (0)', color: COLOR_ONES });
    germanFullWord = 'null';
    germanExplanation = 'Null steht für das Fehlen einer Menge.';

    englishTokens.push({ text: 'zero', type: 'ones', label: 'Ones (0)', color: COLOR_ONES });
    englishFullWord = 'zero';
    englishExplanation = 'Zero represents the null quantity.';
  } else {
    // Breakdown into components
    const thousands = Math.floor(value / 1000);
    const remainderAfterThousands = value % 1000;
    const hundreds = Math.floor(remainderAfterThousands / 100);
    const remainderAfterHundreds = remainderAfterThousands % 100;
    const tensDigit = Math.floor(remainderAfterHundreds / 10);
    const onesDigit = remainderAfterHundreds % 10;

    // --- GERMAN BUILDER ---
    if (thousands > 0) {
      const prefix = thousands === 1 ? 'ein' : GERMAN_ONES[thousands];
      germanTokens.push({
        text: `${prefix}tausend`,
        type: 'thousands',
        label: `Tausender (${thousands}x1000)`,
        color: COLOR_THOUSANDS,
      });
    }

    if (hundreds > 0) {
      const prefix = hundreds === 1 ? 'ein' : GERMAN_ONES[hundreds];
      germanTokens.push({
        text: `${prefix}hundert`,
        type: 'hundreds',
        label: `Hunderter (${hundreds}x100)`,
        color: COLOR_HUNDREDS,
      });
    }

    if (remainderAfterHundreds > 0) {
      if (remainderAfterHundreds < 10) {
        const text = (thousands === 0 && hundreds === 0 && remainderAfterHundreds === 1)
          ? 'eins'
          : (remainderAfterHundreds === 1 ? 'eins' : GERMAN_ONES[remainderAfterHundreds]);
        germanTokens.push({
          text,
          type: 'ones',
          label: `Einer (${remainderAfterHundreds})`,
          color: COLOR_ONES,
        });
      } else if (remainderAfterHundreds >= 10 && remainderAfterHundreds <= 19) {
        germanTokens.push({
          text: GERMAN_TEENS[remainderAfterHundreds],
          type: 'irregular',
          label: `Zehner-Sonderform (${remainderAfterHundreds})`,
          color: COLOR_IRREGULAR,
        });
      } else {
        // 20-99
        if (onesDigit === 0) {
          germanTokens.push({
            text: GERMAN_TENS[tensDigit * 10],
            type: 'tens',
            label: `Zehner (${tensDigit * 10})`,
            color: COLOR_TENS,
          });
        } else {
          // Inversion rule: Einer + und + Zehner
          germanIsInverted = true;
          const onesText = onesDigit === 1 ? 'ein' : GERMAN_ONES[onesDigit];
          germanTokens.push({
            text: onesText,
            type: 'ones',
            label: `Einer (${onesDigit}) [Zuerst gesprochen!]`,
            color: COLOR_ONES,
          });
          germanTokens.push({
            text: 'und',
            type: 'connector',
            label: 'Bindewort (und)',
            color: COLOR_CONNECTOR,
          });
          germanTokens.push({
            text: GERMAN_TENS[tensDigit * 10],
            type: 'tens',
            label: `Zehner (${tensDigit * 10}) [Danach gesprochen!]`,
            color: COLOR_TENS,
          });
        }
      }
    }

    germanFullWord = germanTokens.map(t => t.text).join('');
    if (germanIsInverted) {
      germanExplanation = `Im Deutschen sprechen wir bei zweistelligen Zahlen erst die Einer ("${onesDigit === 1 ? 'ein' : GERMAN_ONES[onesDigit]}"), verbinden sie mit "und" und nennen danach die Zehner ("${GERMAN_TENS[tensDigit * 10]}").`;
    } else if (remainderAfterHundreds >= 11 && remainderAfterHundreds <= 12) {
      germanExplanation = `"${GERMAN_TEENS[remainderAfterHundreds]}" ist eine historische germanische Sonderform für "eins/zwei übrig nach zehn" (Althochdeutsch: einlif / zwalif).`;
    } else {
      germanExplanation = `Reguläre Zusammensetzung von links nach rechts (${germanTokens.map(t => t.label).join(' + ')}).`;
    }

    // --- ENGLISH BUILDER ---
    if (thousands > 0) {
      const prefix = ENGLISH_ONES[thousands];
      englishTokens.push({
        text: `${prefix} thousand`,
        type: 'thousands',
        label: `Thousands (${thousands}x1000)`,
        color: COLOR_THOUSANDS,
      });
    }

    if (hundreds > 0) {
      const prefix = ENGLISH_ONES[hundreds];
      englishTokens.push({
        text: `${prefix} hundred`,
        type: 'hundreds',
        label: `Hundreds (${hundreds}x100)`,
        color: COLOR_HUNDREDS,
      });
    }

    if (remainderAfterHundreds > 0) {
      if (remainderAfterHundreds < 10) {
        englishTokens.push({
          text: ENGLISH_ONES[remainderAfterHundreds],
          type: 'ones',
          label: `Ones (${remainderAfterHundreds})`,
          color: COLOR_ONES,
        });
      } else if (remainderAfterHundreds >= 10 && remainderAfterHundreds <= 19) {
        englishTokens.push({
          text: ENGLISH_TEENS[remainderAfterHundreds],
          type: 'irregular',
          label: `Teens (${remainderAfterHundreds})`,
          color: COLOR_IRREGULAR,
        });
      } else {
        // 20-99
        if (onesDigit === 0) {
          englishTokens.push({
            text: ENGLISH_TENS[tensDigit * 10],
            type: 'tens',
            label: `Tens (${tensDigit * 10})`,
            color: COLOR_TENS,
          });
        } else {
          // Direct rule: Tens - Ones
          englishTokens.push({
            text: ENGLISH_TENS[tensDigit * 10],
            type: 'tens',
            label: `Tens (${tensDigit * 10}) [Spoken First!]`,
            color: COLOR_TENS,
          });
          englishTokens.push({
            text: '-',
            type: 'connector',
            label: 'Hyphen (-)',
            color: COLOR_CONNECTOR,
          });
          englishTokens.push({
            text: ENGLISH_ONES[onesDigit],
            type: 'ones',
            label: `Ones (${onesDigit}) [Spoken Second!]`,
            color: COLOR_ONES,
          });
        }
      }
    }

    // Build English full word string
    const engParts: string[] = [];
    for (let i = 0; i < englishTokens.length; i++) {
      const token = englishTokens[i];
      if (token.type === 'connector') {
        // Hyphen connects directly
        const prev = engParts.pop() || '';
        const next = englishTokens[i + 1]?.text || '';
        engParts.push(`${prev}-${next}`);
        i++; // skip next
      } else {
        engParts.push(token.text);
      }
    }
    englishFullWord = engParts.join(' ');

    if (remainderAfterHundreds > 20 && onesDigit > 0) {
      englishExplanation = `In English, we say the Tens first ("${ENGLISH_TENS[tensDigit * 10]}") followed by the Ones ("${ENGLISH_ONES[onesDigit]}"), directly matching Arabic numeral order ($24 \\to 20 + 4$).`;
    } else if (remainderAfterHundreds >= 11 && remainderAfterHundreds <= 12) {
      englishExplanation = `"${ENGLISH_TEENS[remainderAfterHundreds]}" stems from Old English "endleofan" / "twelf" meaning "one / two left over" after counting to ten on fingers.`;
    } else {
      englishExplanation = `Left-to-right standard English number naming structure.`;
    }
  }

  let etymologyNote: string | undefined;
  if (value === 11) {
    etymologyNote = `💡 Wusstest du schon? "Elf" (Englisch: eleven) stammt vom altgermanischen "*ainlif" (eins übrig nach zehn). Erst ab 13 beginnt das regelmäßige Zehn-Muster (drei-zehn, thir-teen)!`;
  } else if (value === 12) {
    etymologyNote = `💡 Wusstest du schon? "Zwölf" (Englisch: twelve) stammt vom altgermanischen "*twalif" (zwei übrig nach zehn). 12 ist die Basis des Duodezimalsystems (Dutzend)!`;
  } else if (value === 60) {
    etymologyNote = `💡 60 ist die Basis des babylonischen Zahlensystems! Wir nutzen sie noch heute für 60 Sekunden pro Minute und 60 Minuten pro Stunde, weil sie sich glatt durch 2, 3, 4, 5, 6, 10, 12, 15, 20 und 30 teilen lässt.`;
  }

  return {
    value,
    german: {
      fullWord: germanFullWord,
      tokens: germanTokens,
      isInverted: germanIsInverted,
      explanation: germanExplanation,
    },
    english: {
      fullWord: englishFullWord,
      tokens: englishTokens,
      isInverted: englishIsInverted,
      explanation: englishExplanation,
    },
    etymologyNote,
  };
}

export const DAYS_OF_WEEK: DayOfWeekCycle[] = [
  {
    index: 0,
    dayNumber: 1,
    germanName: 'Montag',
    englishName: 'Monday',
    shortDe: 'Mo',
    shortEn: 'Mon',
    celestialRoot: 'Mond / Moon 🌙',
    mythologicalOrigin: 'Lateinisch: Dies Lunae (Tag des Mondes)',
    icon: 'Moon',
    funFact: 'Sowohl im Deutschen als auch im Englischen nach dem Erdtrabanten Mond benannt.',
  },
  {
    index: 1,
    dayNumber: 2,
    germanName: 'Dienstag',
    englishName: 'Tuesday',
    shortDe: 'Di',
    shortEn: 'Tue',
    celestialRoot: 'Mars / Tyr / Thingsus ⚔️',
    mythologicalOrigin: 'Germ. Tyr / Tiu (Gott des Kampfes) / Thing (Volksgericht)',
    icon: 'Shield',
    funFact: 'Im Französischen "Mardi" (Mars), im Englischen "Tuesday" nach dem germanischen Gott Tiw.',
  },
  {
    index: 2,
    dayNumber: 3,
    germanName: 'Mittwoch',
    englishName: 'Wednesday',
    shortDe: 'Mi',
    shortEn: 'Wed',
    celestialRoot: 'Merkur / Wodan 🦉',
    mythologicalOrigin: 'Deutsch: "Mitte der Woche". Englisch: Wodan\'s Day (Odin).',
    icon: 'Compass',
    funFact: 'Im Deutschen ersetzte die Kirche den heidnischen Namen Wodanstag durch die neutrale Lage in der Woche: Mittwoch.',
  },
  {
    index: 3,
    dayNumber: 4,
    germanName: 'Donnerstag',
    englishName: 'Thursday',
    shortDe: 'Do',
    shortEn: 'Thu',
    celestialRoot: 'Jupiter / Donar / Thor ⚡',
    mythologicalOrigin: 'Donar / Thor (Gott des Donners und Wetters)',
    icon: 'Zap',
    funFact: 'Englisch "Thor\'s day", Deutsch "Donners Tag" – beides verweist auf den Donnergott mit dem Hammer.',
  },
  {
    index: 4,
    dayNumber: 5,
    germanName: 'Freitag',
    englishName: 'Friday',
    shortDe: 'Fr',
    shortEn: 'Fri',
    celestialRoot: 'Venus / Frija / Freyja 🌸',
    mythologicalOrigin: 'Göttin Frija / Freyja (Liebe, Schönheit und Fruchtbarkeit)',
    icon: 'Heart',
    funFact: 'Entspricht dem römischen "Dies Veneris" (Tag der Venus, vgl. franz. Vendredi).',
  },
  {
    index: 5,
    dayNumber: 6,
    germanName: 'Samstag',
    englishName: 'Saturday',
    shortDe: 'Sa',
    shortEn: 'Sat',
    celestialRoot: 'Saturn / Sabbat 🪐',
    mythologicalOrigin: 'Englisch: Saturn\'s Day. Deutsch: vom hebräischen "Schabbat" (Ruhetag).',
    icon: 'Coffee',
    funFact: 'In Norddeutschland auch "Sonnabend" genannt (der Abend vor dem Sonntag).',
  },
  {
    index: 6,
    dayNumber: 7,
    germanName: 'Sonntag',
    englishName: 'Sunday',
    shortDe: 'So',
    shortEn: 'Sun',
    celestialRoot: 'Sonne / Sun ☀️',
    mythologicalOrigin: 'Lateinisch: Dies Solis (Tag der Sonne)',
    icon: 'Sun',
    funFact: 'Erster Tag der Schöpfung und im antiken Sonnenkult der höchste Festtag.',
  },
];

export function calculateDayModulo(startDayIndex: number, offsetDays: number): {
  targetIndex: number;
  moduloResult: number;
  targetDay: DayOfWeekCycle;
  startDay: DayOfWeekCycle;
  explanation: string;
} {
  const normOffset = offsetDays;
  const start = ((startDayIndex % 7) + 7) % 7;
  const mod = ((normOffset % 7) + 7) % 7;
  const targetIndex = (start + mod) % 7;

  const startDay = DAYS_OF_WEEK[start];
  const targetDay = DAYS_OF_WEEK[targetIndex];

  const weeks = Math.floor(Math.abs(normOffset) / 7);
  const sign = normOffset >= 0 ? '+' : '-';
  const explanation = `${normOffset >= 0 ? 'In' : 'Vor'} ${Math.abs(normOffset)} Tagen = ${weeks} volle Woche(n) ${sign}${mod} Tage (${normOffset} mod 7 = ${mod}). Wenn heute ${startDay.germanName} ist, ist es in ${normOffset} Tagen ein ${targetDay.germanName}.`;

  return {
    targetIndex,
    moduloResult: mod,
    targetDay,
    startDay,
    explanation,
  };
}

export const BASE12_RELICS: Base12Relic[] = [
  {
    term: '11 & 12 Sonderformen',
    meaning: 'Elf & Zwölf (Eleven & Twelve)',
    germanWord: 'elf / zwölf',
    englishWord: 'eleven / twelve',
    historicalRoot: 'Altgermanisch *ain-lif (1 übrig) und *twa-lif (2 übrig nach 10)',
    significance: 'Erst ab 13 beginnt die regelmäßige Endung "-zehn" / "-teen". Elf und Zwölf stammen aus uralten 12er-Zähltraditionen.',
  },
  {
    term: 'Dutzend (Dozen)',
    meaning: '12 Stück',
    germanWord: 'Dutzend (12)',
    englishWord: 'Dozen (12)',
    historicalRoot: 'Aus dem Altfranzösischen dozeine, vom Lateinischen duodecim (2+10)',
    significance: '12 lässt sich perfekt durch 2, 3, 4 und 6 teilen! Ideal für Eier, Flaschen und Brötchen.',
  },
  {
    term: 'Gros (Gross)',
    meaning: '12 Dutzend = 144 Stück (12²)',
    germanWord: 'Gros (144)',
    englishWord: 'Gross (144)',
    historicalRoot: 'Vom Französischen grosse douzaine (großes Dutzend)',
    significance: 'Handelsmaß für Kleinteile wie Knöpfe, Schrauben, Stifte oder Papier.',
  },
  {
    term: 'Großes Gros (Great Gross)',
    meaning: '12 Gros = 1.728 Stück (12³)',
    germanWord: 'Großes Gros (1.728)',
    englishWord: 'Great Gross (1,728)',
    historicalRoot: '12³ = 12 × 12 × 12',
    significance: 'Historisches Großhandelsmaß für Massenwaren.',
  },
  {
    term: 'Uhrzeit & Winkel',
    meaning: '24 Stunden, 60 Minuten, 360 Grad',
    germanWord: '12h Zifferblatt / 24h Tag',
    englishWord: '12h clock face / 360° circle',
    historicalRoot: 'Sumerisch-babylonisches 60er & 12er System',
    significance: 'Die 12 Fingerknöchel (4 Finger mit je 3 Knöcheln, mit dem Daumen abgezählt) ermöglichten das Zählen bis 12 und 60 an einer Hand!',
  },
];
