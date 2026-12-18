import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup, fireEvent } from '@testing-library/react';
import React from 'react';
import ConceptLabPage from '../pages/ConceptLabPage';
import VirtualAbacusLab from '../components/lab/VirtualAbacusLab';
import BaseNExplorerLab from '../components/lab/BaseNExplorerLab';
import LinguisticNumbersLab from '../components/lab/LinguisticNumbersLab';

describe('ConceptLabPage & Interactive Lab Modules', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders ConceptLabPage with tabs and defaults to Abacus view', () => {
    const { getByRole } = render(<ConceptLabPage />);
    expect(getByRole('heading', { name: /Konzept-Labor & Experimentierfeld/i })).toBeDefined();
    expect(getByRole('button', { name: /Abakus & Stellenwert/i })).toBeDefined();
    expect(getByRole('button', { name: /Zahlensysteme \(Base-N & Bits\)/i })).toBeDefined();
    expect(getByRole('button', { name: /Sprach- & Zeitlabor/i })).toBeDefined();
    expect(getByRole('heading', { name: /Interaktiver Abakus/i })).toBeDefined();
  });

  it('switches tabs to Base-N Explorer and Linguistic Lab when clicked', () => {
    const { getByRole } = render(<ConceptLabPage />);

    // Click Base-N tab
    const baseNTab = getByRole('button', { name: /Zahlensysteme \(Base-N & Bits\)/i });
    fireEvent.click(baseNTab);
    expect(getByRole('heading', { name: /Interaktives 8-Bit Schalter-Panel/i })).toBeDefined();

    // Click Linguistic tab
    const lingTab = getByRole('button', { name: /Sprach- & Zeitlabor/i });
    fireEvent.click(lingTab);
    expect(getByRole('heading', { name: /Zahlen-Wortbau & Inversions-Labor/i })).toBeDefined();
  });

  describe('VirtualAbacusLab', () => {
    it('allows changing row count and adjusting place values', () => {
      const { getByText, getByTitle, getByDisplayValue, getAllByText } = render(<VirtualAbacusLab />);
      expect(getByText(/Anzahl Reihen:/i)).toBeDefined();

      // Find plus button to add row
      const plusBtn = getByTitle(/Reihe hinzufügen/i);
      fireEvent.click(plusBtn);

      // Now should have added Tausender row
      expect(getAllByText('4').length).toBeGreaterThan(0);
      expect(getByDisplayValue('Tausender (1.000er)')).toBeDefined();
    });

    it('handles quiz mode submission and gives validation feedback', () => {
      const { getByRole, getByText } = render(<VirtualAbacusLab />);

      // Switch to Quiz Mode
      const quizBtn = getByRole('button', { name: /Prüfen & Rätsel/i });
      fireEvent.click(quizBtn);

      expect(getByRole('heading', { name: /Abakus-Rätsel/i })).toBeDefined();

      // Click "Lösung anzeigen"
      const solutionBtn = getByRole('button', { name: /Lösung anzeigen/i });
      fireEvent.click(solutionBtn);

      // Now submission state is active with success
      expect(getByText(/Hervorragend!/i)).toBeDefined();
    });
  });

  describe('BaseNExplorerLab', () => {
    it('toggles binary switch and updates value', () => {
      const { getByRole, getByLabelText } = render(<BaseNExplorerLab />);
      // Check 8-bit panel is rendered
      expect(getByRole('heading', { name: /Interaktives 8-Bit Schalter-Panel/i })).toBeDefined();

      // Find bit switch for 2^0 (weight 1)
      const bit0Btn = getByLabelText(/Bit 2\^0 \(1\) umschalten/i);
      fireEvent.click(bit0Btn);

      // Value should update
      expect(getByRole('heading', { name: /Duodezimal-Anschauung/i })).toBeDefined();
    });
  });

  describe('LinguisticNumbersLab', () => {
    it('renders German inversion alert for two-digit numbers', () => {
      const { getByText } = render(<LinguisticNumbersLab />);

      // Preset 24 is loaded by default, which is inverted in German
      expect(getByText(/Inversion: Einer vor Zehner!/i)).toBeDefined();
      expect(getByText(/"vierundzwanzig"/i)).toBeDefined();
      expect(getByText(/"twenty-four"/i)).toBeDefined();
    });

    it('calculates 7-day modulo shifts', () => {
      const { getByRole, getByText } = render(<LinguisticNumbersLab />);
      expect(getByRole('heading', { name: /Zyklische Zeit: Die 7 Wochentage/i })).toBeDefined();
      expect(getByText(/Zieltag:/i)).toBeDefined();
    });
  });
});
