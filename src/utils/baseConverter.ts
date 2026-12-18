import type { SupportedRadix, RadixSystemInfo, PowerColumnBreakdown } from '../types/conceptLab';

const DUODECIMAL_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B'];
const HEX_DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', 'A', 'B', 'C', 'D', 'E', 'F'];

export function formatDigitGlyph(val: number, radix: SupportedRadix): string {
  if (radix === 12) {
    return DUODECIMAL_DIGITS[val] || `${val}`;
  }
  if (radix === 16) {
    return HEX_DIGITS[val] || `${val}`;
  }
  return `${val}`;
}

export function getRadixInfo(value: number, radix: SupportedRadix): RadixSystemInfo {
  const safeVal = Math.max(0, Math.min(65535, Math.floor(value)));

  let name = 'Dezimalsystem';
  let shortName = 'Dezimal (10)';
  let realWorldMetaphor = '10 Finger an beiden Händen – unser alltägliches Zählsystem.';

  switch (radix) {
    case 2:
      name = 'Binärsystem (Dualsystem)';
      shortName = 'Binär (2)';
      realWorldMetaphor = 'Computer & Stromschalter: Nur An (1) oder Aus (0).';
      break;
    case 8:
      name = 'Oktalsystem';
      shortName = 'Oktal (8)';
      realWorldMetaphor = 'Historisch in der Informatik (3 Bits = 1 Oktalziffer).';
      break;
    case 10:
      name = 'Dezimalsystem (Zehnersystem)';
      shortName = 'Dezimal (10)';
      realWorldMetaphor = 'Basis 10: Zehnerbündelung durch unsere 10 Finger.';
      break;
    case 12:
      name = 'Duodezimalsystem (Zwölfersystem)';
      shortName = 'Duodezimal (12)';
      realWorldMetaphor = 'Dutzend & Gros: 12 Stunden auf der Uhr, 12 Eier im Karton.';
      break;
    case 16:
      name = 'Hexadezimalsystem (Sechzehnersystem)';
      shortName = 'Hexadezimal (16)';
      realWorldMetaphor = 'HTML-Farbcodes (#FF00AA) & Speicheradressen (4 Bits = 1 Nibble).';
      break;
  }

  // Calculate digits and power columns
  const columns: PowerColumnBreakdown[] = [];
  let temp = safeVal;
  let power = 0;

  if (safeVal === 0) {
    columns.push({
      power: 0,
      weight: 1,
      digitVal: 0,
      digitGlyph: '0',
      subtotal: 0,
    });
  } else {
    while (temp > 0) {
      const digitVal = temp % radix;
      const weight = Math.pow(radix, power);
      columns.push({
        power,
        weight,
        digitVal,
        digitGlyph: formatDigitGlyph(digitVal, radix),
        subtotal: digitVal * weight,
      });
      temp = Math.floor(temp / radix);
      power++;
    }
  }

  // Digits representation in standard reading order (highest power first)
  const digitsGlyphs = [...columns].reverse().map(c => c.digitGlyph);
  const digitsStr = digitsGlyphs.join('');

  // Formula string: e.g. "1×100 + 4×10 + 2×1 = 142"
  const formulaParts = [...columns]
    .reverse()
    .map(c => `(${c.digitGlyph} × ${c.weight})`);
  const formula = formulaParts.length > 0
    ? `${digitsStr}₍${radix}₎ = ${formulaParts.join(' + ')} = ${safeVal}₍₁₀₎`
    : `0₍${radix}₎ = 0₍₁₀₎`;

  return {
    radix,
    name,
    shortName,
    digitsStr,
    digitsGlyphs,
    columns: [...columns].reverse(), // highest power first for display
    formula,
    realWorldMetaphor,
  };
}

export function getAllRadixInfos(value: number): Record<SupportedRadix, RadixSystemInfo> {
  const radices: SupportedRadix[] = [10, 2, 12, 16, 8];
  const result = {} as Record<SupportedRadix, RadixSystemInfo>;
  for (const r of radices) {
    result[r] = getRadixInfo(value, r);
  }
  return result;
}

export function getBinaryBits(value: number, bitCount = 8): Array<{ index: number; power: number; weight: number; bit: 0 | 1 }> {
  const safeVal = Math.max(0, Math.min(255, Math.floor(value)));
  const bits: Array<{ index: number; power: number; weight: number; bit: 0 | 1 }> = [];

  for (let i = bitCount - 1; i >= 0; i--) {
    const weight = Math.pow(2, i);
    const bit = ((safeVal & weight) !== 0) ? 1 : 0;
    bits.push({
      index: i,
      power: i,
      weight,
      bit,
    });
  }

  return bits;
}

export function getDuodecimalBreakdown(value: number): {
  gross: number; // 144
  dozens: number; // 12
  units: number; // 1
  grossTotal: number;
  dozensTotal: number;
  unitsTotal: number;
  symbolicStr: string;
} {
  const safeVal = Math.max(0, Math.floor(value));
  const gross = Math.floor(safeVal / 144);
  const remainderAfterGross = safeVal % 144;
  const dozens = Math.floor(remainderAfterGross / 12);
  const units = remainderAfterGross % 12;

  const grossGlyph = formatDigitGlyph(gross, 12);
  const dozensGlyph = formatDigitGlyph(dozens, 12);
  const unitsGlyph = formatDigitGlyph(units, 12);

  return {
    gross,
    dozens,
    units,
    grossTotal: gross * 144,
    dozensTotal: dozens * 12,
    unitsTotal: units,
    symbolicStr: `${grossGlyph}${dozensGlyph}${unitsGlyph}₍₁₂₎`,
  };
}
