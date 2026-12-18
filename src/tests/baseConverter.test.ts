import { describe, it, expect } from 'vitest';
import {
  formatDigitGlyph,
  getRadixInfo,
  getAllRadixInfos,
  getBinaryBits,
  getDuodecimalBreakdown,
} from '../utils/baseConverter';

describe('baseConverter utility', () => {
  describe('formatDigitGlyph', () => {
    it('formats digits up to 9 as strings', () => {
      expect(formatDigitGlyph(5, 10)).toBe('5');
      expect(formatDigitGlyph(5, 12)).toBe('5');
    });

    it('formats duodecimal 10 and 11 as A and B', () => {
      expect(formatDigitGlyph(10, 12)).toBe('A');
      expect(formatDigitGlyph(11, 12)).toBe('B');
    });

    it('formats hexadecimal 10-15 as A-F', () => {
      expect(formatDigitGlyph(10, 16)).toBe('A');
      expect(formatDigitGlyph(15, 16)).toBe('F');
    });
  });

  describe('getRadixInfo', () => {
    it('converts 0 properly across all radices', () => {
      const dec = getRadixInfo(0, 10);
      expect(dec.digitsStr).toBe('0');
      expect(dec.columns).toHaveLength(1);

      const bin = getRadixInfo(0, 2);
      expect(bin.digitsStr).toBe('0');
    });

    it('converts 24 to binary, duodecimal, hex, and octal correctly', () => {
      const dec = getRadixInfo(24, 10);
      expect(dec.digitsStr).toBe('24');

      // 24 in binary is 11000 (16 + 8)
      const bin = getRadixInfo(24, 2);
      expect(bin.digitsStr).toBe('11000');

      // 24 in duodecimal is 20 (2 dozens, 0 units)
      const duo = getRadixInfo(24, 12);
      expect(duo.digitsStr).toBe('20');

      // 24 in hex is 18 (1*16 + 8)
      const hex = getRadixInfo(24, 16);
      expect(hex.digitsStr).toBe('18');

      // 24 in octal is 30 (3*8)
      const oct = getRadixInfo(24, 8);
      expect(oct.digitsStr).toBe('30');
    });

    it('handles Duodecimal digits with A and B', () => {
      // 142 in duodecimal: 142 = 11*12 + 10 = BA_12
      const duo = getRadixInfo(142, 12);
      expect(duo.digitsStr).toBe('BA');
    });

    it('builds expanded formula properly', () => {
      const bin = getRadixInfo(5, 2); // 101_2
      expect(bin.formula).toContain('5₍₁₀₎');
      expect(bin.formula).toContain('(1 × 4)');
      expect(bin.formula).toContain('(0 × 2)');
      expect(bin.formula).toContain('(1 × 1)');
    });
  });

  describe('getAllRadixInfos', () => {
    it('returns information for 10, 2, 12, 16, 8', () => {
      const all = getAllRadixInfos(12);
      expect(all[10].digitsStr).toBe('12');
      expect(all[2].digitsStr).toBe('1100');
      expect(all[12].digitsStr).toBe('10');
      expect(all[16].digitsStr).toBe('C');
      expect(all[8].digitsStr).toBe('14');
    });
  });

  describe('getBinaryBits', () => {
    it('breaks down 8-bit numbers correctly', () => {
      const bits = getBinaryBits(5, 8); // 4 + 1 -> weights 4 and 1 are ON
      expect(bits).toHaveLength(8);
      const activeWeights = bits.filter(b => b.bit === 1).map(b => b.weight);
      expect(activeWeights).toEqual([4, 1]);
    });

    it('returns all 1s for 255', () => {
      const bits = getBinaryBits(255, 8);
      expect(bits.every(b => b.bit === 1)).toBe(true);
    });
  });

  describe('getDuodecimalBreakdown', () => {
    it('calculates gross, dozens, and units correctly', () => {
      // 150 = 1 gross (144) + 0 dozen (0) + 6 units (6)
      const res = getDuodecimalBreakdown(150);
      expect(res.gross).toBe(1);
      expect(res.dozens).toBe(0);
      expect(res.units).toBe(6);
      expect(res.symbolicStr).toBe('106₍₁₂₎');
    });

    it('handles dozens and single units for 26', () => {
      // 26 = 0 gross + 2 dozens (24) + 2 units (2)
      const res = getDuodecimalBreakdown(26);
      expect(res.gross).toBe(0);
      expect(res.dozens).toBe(2);
      expect(res.units).toBe(2);
      expect(res.symbolicStr).toBe('022₍₁₂₎');
    });
  });
});
