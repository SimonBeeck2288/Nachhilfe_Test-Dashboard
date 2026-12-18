import { describe, it, expect } from 'vitest';
import { deconstructNumber, calculateDayModulo, DAYS_OF_WEEK, BASE12_RELICS } from '../utils/numberLinguistics';

describe('numberLinguistics utility', () => {
  describe('deconstructNumber', () => {
    it('handles 0 correctly', () => {
      const result = deconstructNumber(0);
      expect(result.german.fullWord).toBe('null');
      expect(result.english.fullWord).toBe('zero');
      expect(result.german.isInverted).toBe(false);
    });

    it('handles single digits (1 to 9)', () => {
      const res1 = deconstructNumber(1);
      expect(res1.german.fullWord).toBe('eins');
      expect(res1.english.fullWord).toBe('one');

      const res7 = deconstructNumber(7);
      expect(res7.german.fullWord).toBe('sieben');
      expect(res7.english.fullWord).toBe('seven');
    });

    it('handles teen numbers with special relic etymologies (11 and 12)', () => {
      const res11 = deconstructNumber(11);
      expect(res11.german.fullWord).toBe('elf');
      expect(res11.english.fullWord).toBe('eleven');
      expect(res11.etymologyNote).toContain('ainlif');

      const res12 = deconstructNumber(12);
      expect(res12.german.fullWord).toBe('zwölf');
      expect(res12.english.fullWord).toBe('twelve');
      expect(res12.etymologyNote).toContain('Duodezimalsystem');
    });

    it('handles standard teens (13 to 19)', () => {
      const res14 = deconstructNumber(14);
      expect(res14.german.fullWord).toBe('vierzehn');
      expect(res14.english.fullWord).toBe('fourteen');
    });

    it('detects German inversion for two-digit numbers (21-99 with non-zero units)', () => {
      const res24 = deconstructNumber(24);
      expect(res24.german.fullWord).toBe('vierundzwanzig');
      expect(res24.german.isInverted).toBe(true);
      expect(res24.german.tokens.map(t => t.text)).toEqual(['vier', 'und', 'zwanzig']);

      expect(res24.english.fullWord).toBe('twenty-four');
      expect(res24.english.isInverted).toBe(false);

      const res21 = deconstructNumber(21);
      expect(res21.german.fullWord).toBe('einundzwanzig');
      expect(res21.english.fullWord).toBe('twenty-one');
    });

    it('handles clean tens without inversion (20, 30, 40, ...)', () => {
      const res30 = deconstructNumber(30);
      expect(res30.german.fullWord).toBe('dreißig');
      expect(res30.german.isInverted).toBe(false);
      expect(res30.english.fullWord).toBe('thirty');
    });

    it('handles hundreds and thousands', () => {
      const res142 = deconstructNumber(142);
      expect(res142.german.fullWord).toBe('einhundertzweiundvierzig');
      expect(res142.english.fullWord).toBe('one hundred forty-two');

      const res1024 = deconstructNumber(1024);
      expect(res1024.german.fullWord).toBe('eintausendvierundzwanzig');
      expect(res1024.english.fullWord).toBe('one thousand twenty-four');
    });
  });

  describe('calculateDayModulo', () => {
    it('calculates future offsets correctly (Monday + 23 days)', () => {
      // 0 = Montag. 23 mod 7 = 2. Montag + 2 = Mittwoch (index 2)
      const res = calculateDayModulo(0, 23);
      expect(res.startDay.germanName).toBe('Montag');
      expect(res.moduloResult).toBe(2);
      expect(res.targetDay.germanName).toBe('Mittwoch');
      expect(res.targetDay.englishName).toBe('Wednesday');
    });

    it('calculates full weeks correctly (Wednesday + 14 days)', () => {
      // 2 = Mittwoch. 14 mod 7 = 0. Target = Mittwoch
      const res = calculateDayModulo(2, 14);
      expect(res.moduloResult).toBe(0);
      expect(res.targetDay.germanName).toBe('Mittwoch');
    });

    it('calculates negative offsets (past days)', () => {
      // 0 = Montag. -1 day = Sonntag (index 6)
      const res = calculateDayModulo(0, -1);
      expect(res.targetDay.germanName).toBe('Sonntag');
    });
  });

  describe('DAYS_OF_WEEK & BASE12_RELICS constants', () => {
    it('contains all 7 days with valid etymologies', () => {
      expect(DAYS_OF_WEEK).toHaveLength(7);
      expect(DAYS_OF_WEEK[0].germanName).toBe('Montag');
      expect(DAYS_OF_WEEK[6].germanName).toBe('Sonntag');
    });

    it('contains Base-12 relics with historical context', () => {
      expect(BASE12_RELICS.length).toBeGreaterThanOrEqual(4);
      expect(BASE12_RELICS.some(r => r.term.includes('Dutzend'))).toBe(true);
      expect(BASE12_RELICS.some(r => r.term.includes('Gros'))).toBe(true);
    });
  });
});
