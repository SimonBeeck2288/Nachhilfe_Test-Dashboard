export interface AbacusRowConfig {
  id: string;
  placeValue: number; // e.g. 1, 10, 100, 1000, 10000, 100000
  power: number; // 0, 1, 2, 3, 4, 5
  label: string; // e.g. "Einer (1er)", "Zehner (10er)", "Hunderter (100er)"
  color: string; // bead/row accent color
  activeCount: number; // 0 to 10
  totalBeads: number; // default 10
}

export interface AbacusQuizState {
  rowAnswers: Record<string, string>;
  totalAnswer: string;
  isSubmitted: boolean;
  rowResults: Record<string, boolean>;
  totalResult: boolean | null;
}

export type SupportedRadix = 2 | 8 | 10 | 12 | 16;

export interface PowerColumnBreakdown {
  power: number;
  weight: number;
  digitVal: number;
  digitGlyph: string;
  subtotal: number;
}

export interface RadixSystemInfo {
  radix: SupportedRadix;
  name: string;
  shortName: string;
  digitsStr: string;
  digitsGlyphs: string[];
  columns: PowerColumnBreakdown[];
  formula: string;
  realWorldMetaphor: string;
}

export interface WordMorphologyToken {
  text: string;
  type: 'ones' | 'connector' | 'tens' | 'hundreds' | 'thousands' | 'irregular';
  label: string;
  color: string; // for UI badge
}

export interface LinguisticDeconstruction {
  value: number;
  german: {
    fullWord: string;
    tokens: WordMorphologyToken[];
    isInverted: boolean; // German ones-before-tens rule (einer vor zehner)
    explanation: string;
  };
  english: {
    fullWord: string;
    tokens: WordMorphologyToken[];
    isInverted: boolean;
    explanation: string;
  };
  etymologyNote?: string;
}

export interface DayOfWeekCycle {
  index: number; // 0 = Montag / Monday ... 6 = Sonntag / Sunday
  dayNumber: number; // 1 to 7
  germanName: string;
  englishName: string;
  shortDe: string;
  shortEn: string;
  celestialRoot: string;
  mythologicalOrigin: string;
  icon: string;
  funFact: string;
}

export interface Base12Relic {
  term: string;
  meaning: string;
  germanWord: string;
  englishWord: string;
  historicalRoot: string;
  significance: string;
}
