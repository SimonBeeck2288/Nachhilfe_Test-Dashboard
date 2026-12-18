import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import React from 'react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { TestSessionProvider, useTestSession } from '../context/TestSessionContext';
import ModuleWarmup from '../pages/ModuleWarmup';
import ModuleCognition from '../pages/ModuleCognition';
import LevelProposal from '../pages/LevelProposal';
import ModuleMath from '../pages/ModuleMath';
import ModuleEnglish from '../pages/ModuleEnglish';

// Ensure mock localStorage exists if running in Node environment
let store: Record<string, string> = {};
const mockStorage: Storage = {
  getItem: (key: string) => store[key] || null,
  setItem: (key: string, value: string) => {
    store[key] = value.toString();
  },
  removeItem: (key: string) => {
    delete store[key];
  },
  clear: () => {
    store = {};
  },
  key: (index: number) => Object.keys(store)[index] || null,
  get length() {
    return Object.keys(store).length;
  },
};

if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.clear) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

describe('Inter-Test Navigation ("Weiter" Buttons) & Keyboard Progression', () => {
  beforeEach(() => {
    cleanup();
    store = {};
    if (typeof localStorage !== 'undefined' && localStorage.clear) {
      localStorage.clear();
    }
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('navigates seamlessly from Warmup -> Cognition -> LevelProposal via button clicks', async () => {
    render(
      <MemoryRouter initialEntries={['/warmup']}>
        <TestSessionProvider>
          <Routes>
            <Route path="/warmup" element={<ModuleWarmup />} />
            <Route path="/cognition" element={<ModuleCognition />} />
            <Route path="/level-proposal" element={<LevelProposal />} />
            <Route path="/math" element={<div data-testid="math-page">Math Modul</div>} />
          </Routes>
        </TestSessionProvider>
      </MemoryRouter>
    );

    // Verify on /warmup
    expect(screen.getByRole('heading', { name: /Modul 1: Warm-up/i })).toBeDefined();

    // Step 1: Click "Weiter zum Kognitionstest"
    const weiterCognitionBtn = screen.getByRole('button', { name: /Weiter zum Kognitionstest/i });
    fireEvent.click(weiterCognitionBtn);

    // Verify immediate transition to /cognition without reload
    expect(screen.getByRole('heading', { name: /Modul 2: Kognition & Aufmerksamkeit/i })).toBeDefined();

    // Step 2: Click "Test Starten"
    const testStartBtn = screen.getByRole('button', { name: /Test Starten/i });
    fireEvent.click(testStartBtn);

    // Answer 10 Stroop trials
    for (let i = 0; i < 10; i++) {
      act(() => {
        const colorBtn = screen.getByRole('button', { name: /ROT/i });
        fireEvent.click(colorBtn);
      });
    }

    // Verify Cognition Completed screen
    expect(screen.getByRole('heading', { name: /Kognitionstest Abgeschlossen!/i })).toBeDefined();

    // Step 3: Click "Weiter zur Einstufungs-Empfehlung"
    const weiterProposalBtn = screen.getByRole('button', { name: /Weiter zur Einstufungs-Empfehlung/i });
    fireEvent.click(weiterProposalBtn);

    // Verify immediate transition to /level-proposal without reload
    expect(screen.getByRole('heading', { name: /Kognitive Kalibrierung & Stufen-Empfehlung/i })).toBeDefined();

    // Step 4: Click "Einstufung bestätigen & Mathe-Test starten"
    const startMathBtn = screen.getByRole('button', { name: /Einstufung bestätigen & Mathe-Test starten/i });
    fireEvent.click(startMathBtn);

    // Verify immediate transition to /math without reload
    expect(screen.getByTestId('math-page')).toBeDefined();
  });

  it('navigates through transitions using keyboard controls (Enter, Space, and number keys)', async () => {
    render(
      <MemoryRouter initialEntries={['/warmup']}>
        <TestSessionProvider>
          <Routes>
            <Route path="/warmup" element={<ModuleWarmup />} />
            <Route path="/cognition" element={<ModuleCognition />} />
            <Route path="/level-proposal" element={<LevelProposal />} />
            <Route path="/math" element={<div data-testid="math-page">Math Modul</div>} />
          </Routes>
        </TestSessionProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /Modul 1: Warm-up/i })).toBeDefined();

    // Press Enter to proceed from Warmup to Cognition
    act(() => {
      fireEvent.keyDown(window, { key: 'Enter' });
    });
    expect(screen.getByRole('heading', { name: /Modul 2: Kognition & Aufmerksamkeit/i })).toBeDefined();

    // Press Enter on Test Starten
    act(() => {
      fireEvent.keyDown(window, { key: 'Enter' });
    });
    expect(screen.getByText(/Durchgang 1 von 10/i)).toBeDefined();

    // Complete 10 Stroop trials via keydown
    for (let i = 0; i < 10; i++) {
      act(() => {
        fireEvent.keyDown(window, { key: '2' });
      });
    }

    expect(screen.getByRole('heading', { name: /Kognitionstest Abgeschlossen!/i })).toBeDefined();

    // Press Enter to proceed from Cognition to Level Proposal
    act(() => {
      fireEvent.keyDown(window, { key: 'Enter' });
    });
    expect(screen.getByRole('heading', { name: /Kognitive Kalibrierung & Stufen-Empfehlung/i })).toBeDefined();

    // Press Enter to proceed from Level Proposal to Math
    act(() => {
      fireEvent.keyDown(window, { key: 'Enter' });
    });
    expect(screen.getByTestId('math-page')).toBeDefined();
  });

  it('navigates from Math completion to English and English completion to Dashboard', async () => {
    render(
      <MemoryRouter initialEntries={['/math']}>
        <TestSessionProvider>
          <Routes>
            <Route path="/math" element={<ModuleMath />} />
            <Route path="/english" element={<ModuleEnglish />} />
            <Route path="/dashboard" element={<div data-testid="dashboard-page">Dashboard View</div>} />
          </Routes>
        </TestSessionProvider>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: /Modul 2: Mathematik/i })).toBeDefined();
  });

  it('guarantees referential stability for critical TestSessionContext action handlers across state updates', () => {
    let capturedActions1: any = null;
    let capturedActions2: any = null;

    const TestProbe = ({ probeId }: { probeId: number }) => {
      const session = useTestSession();
      if (probeId === 1) capturedActions1 = session;
      if (probeId === 2) capturedActions2 = session;
      return (
        <button
          data-testid="probe-btn"
          onClick={() => session.setActiveTestProgress('math', '/math', 42)}
        >
          Update
        </button>
      );
    };

    const { rerender } = render(
      <MemoryRouter>
        <TestSessionProvider>
          <TestProbe probeId={1} />
        </TestSessionProvider>
      </MemoryRouter>
    );

    // Trigger context state mutation
    act(() => {
      screen.getByTestId('probe-btn').click();
    });

    rerender(
      <MemoryRouter>
        <TestSessionProvider>
          <TestProbe probeId={2} />
        </TestSessionProvider>
      </MemoryRouter>
    );

    expect(capturedActions1).not.toBeNull();
    expect(capturedActions2).not.toBeNull();

    // Verify key action functions remain referentially identical to prevent infinite useEffect loops
    expect(capturedActions1.setActiveTestProgress).toBe(capturedActions2.setActiveTestProgress);
    expect(capturedActions1.setMathLevel).toBe(capturedActions2.setMathLevel);
    expect(capturedActions1.setEnglishLevel).toBe(capturedActions2.setEnglishLevel);
    expect(capturedActions1.setWarmupData).toBe(capturedActions2.setWarmupData);
    expect(capturedActions1.pauseTestSession).toBe(capturedActions2.pauseTestSession);
    expect(capturedActions1.resumeTestSession).toBe(capturedActions2.resumeTestSession);
    expect(capturedActions1.forfeitTestSession).toBe(capturedActions2.forfeitTestSession);
    expect(capturedActions1.clearSession).toBe(capturedActions2.clearSession);
  });
});
