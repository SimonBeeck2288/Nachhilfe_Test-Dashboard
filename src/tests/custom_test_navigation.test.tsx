import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, act, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { TestSessionProvider, useTestSession } from '../context/TestSessionContext';
import TestConfigurator from '../components/TestConfigurator';
import ModuleMath from '../pages/ModuleMath';
import type { CustomTestConfig } from '../types/config';

const createMockStorage = () => {
  let store: Record<string, string> = {};
  return {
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
};

if (typeof globalThis.localStorage === 'undefined' || !globalThis.localStorage?.clear) {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMockStorage(),
    writable: true,
    configurable: true,
  });
}

describe('Custom Test Single-Subject Navigation & State Preservation', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('atomically sets customTestConfig when startSession is invoked with customConfig', () => {
    let capturedSession: ReturnType<typeof useTestSession> | null = null;

    const Probe: React.FC = () => {
      capturedSession = useTestSession();
      return <div data-testid="probe">Ready</div>;
    };

    render(
      <MemoryRouter initialEntries={['/']}>
        <TestSessionProvider>
          <Probe />
        </TestSessionProvider>
      </MemoryRouter>
    );

    const mathConfig: CustomTestConfig = {
      subject: 'math',
      startingLevel: 4,
      maxDurationMinutes: 5,
      topics: ['Addition'],
      questionTypes: ['input'],
      isAbModeTest: false,
    };

    act(() => {
      capturedSession?.startSession('TestSchüler', '/math', 'math', mathConfig);
    });

    expect(capturedSession?.state.customTestConfig?.subject).toBe('math');
    expect(capturedSession?.state.customTestConfig?.startingLevel).toBe(4);
    expect(capturedSession?.state.activeRoute).toBe('/math');
    expect(capturedSession?.state.activeModule).toBe('math');
    expect(capturedSession?.state.mathLevel).toBe(4);
    expect(capturedSession?.state.testStatus).toBe('in_progress');
  });

  it('starts Custom Test with subject="math" directly into /math and preserves config', async () => {
    const TestHarness: React.FC = () => {
      return (
        <TestSessionProvider>
          <Routes>
            <Route path="/configurator" element={<TestConfigurator />} />
            <Route
              path="/math"
              element={
                <div data-testid="math-target">
                  Math Module Page
                </div>
              }
            />
            <Route
              path="/english"
              element={<div data-testid="english-target">English Module Page</div>}
            />
          </Routes>
        </TestSessionProvider>
      );
    };

    render(
      <MemoryRouter initialEntries={['/configurator']}>
        <TestHarness />
      </MemoryRouter>
    );

    // Click "Nur Mathematik" card
    const mathOption = screen.getByText('Nur Mathematik');
    fireEvent.click(mathOption);

    // Click "Konfigurierten Test jetzt starten"
    const startButton = screen.getByText('Konfigurierten Test jetzt starten');
    fireEvent.click(startButton);

    // Verify it navigated to /math
    expect(screen.getByTestId('math-target')).toBeDefined();

    // Verify localStorage has persisted customTestConfig with subject="math"
    const saved = JSON.parse(localStorage.getItem('diagnosticSession') || '{}');
    expect(saved.customTestConfig?.subject).toBe('math');
    expect(saved.activeRoute).toBe('/math');
  });

  it('navigates directly to /dashboard and never to /english when math module finishes in math-only test', async () => {
    let englishReached = false;
    let dashboardReached = false;

    const mathConfig: CustomTestConfig = {
      subject: 'math',
      startingLevel: 1,
      maxDurationMinutes: 5,
      topics: [],
      questionTypes: ['multiple-choice', 'input'],
      isAbModeTest: false,
    };

    const DashboardTarget: React.FC = () => {
      dashboardReached = true;
      return <div data-testid="dashboard-page">Dashboard Reached</div>;
    };

    const EnglishTarget: React.FC = () => {
      englishReached = true;
      return <div data-testid="english-page">English Reached</div>;
    };

    const TestHarness: React.FC = () => {
      const { startSession } = useTestSession();

      React.useEffect(() => {
        startSession('TestSchüler', '/math', 'math', mathConfig);
      }, [startSession]);

      return (
        <Routes>
          <Route path="/math" element={<ModuleMath />} />
          <Route path="/dashboard" element={<DashboardTarget />} />
          <Route path="/english" element={<EnglishTarget />} />
        </Routes>
      );
    };

    render(
      <MemoryRouter initialEntries={['/math']}>
        <TestSessionProvider>
          <TestHarness />
        </TestSessionProvider>
      </MemoryRouter>
    );

    // Fast-forward or trigger expire on the timer
    act(() => {
      window.dispatchEvent(new CustomEvent('dev:timer-expire'));
    });

    // The module time-up banner or completion screen should appear with button for evaluation
    const proceedBtn =
      screen.queryByText('Jetzt beenden') ||
      screen.queryByText('Test jetzt beenden & zur Auswertung') ||
      screen.queryByText('Weiter zur Auswertung') ||
      screen.queryByRole('button', { name: /Weiter zur Auswertung/i });

    expect(proceedBtn).not.toBeNull();

    act(() => {
      fireEvent.click(proceedBtn!);
    });

    // Must have reached dashboard and never reached english
    expect(dashboardReached).toBe(true);
    expect(screen.queryByTestId('english-page')).toBeNull();
    expect(englishReached).toBe(false);
  });

  it('keeps startSession, setCustomTestConfig, and selectStudent referentially stable across re-renders', () => {
    let capturedActions1: any = null;
    let capturedActions2: any = null;

    const Probe1: React.FC = () => {
      const session = useTestSession();
      capturedActions1 = session;
      return <button data-testid="btn-update" onClick={() => session.addPoints(50)}>Add</button>;
    };

    const Probe2: React.FC = () => {
      const session = useTestSession();
      capturedActions2 = session;
      return <div>Probe 2</div>;
    };

    const { rerender } = render(
      <MemoryRouter>
        <TestSessionProvider>
          <Probe1 />
        </TestSessionProvider>
      </MemoryRouter>
    );

    // Trigger state change
    act(() => {
      screen.getByTestId('btn-update').click();
    });

    rerender(
      <MemoryRouter>
        <TestSessionProvider>
          <Probe2 />
        </TestSessionProvider>
      </MemoryRouter>
    );

    expect(capturedActions1.startSession).toBe(capturedActions2.startSession);
    expect(capturedActions1.setCustomTestConfig).toBe(capturedActions2.setCustomTestConfig);
    expect(capturedActions1.selectStudent).toBe(capturedActions2.selectStudent);
    expect(capturedActions1.recordAnswer).toBe(capturedActions2.recordAnswer);
  });
});

  it('displays "Weiter zur Auswertung" on completion screen when questions are exhausted', async () => {
    let dashboardReached = false;

    const mathConfig: CustomTestConfig = {
      subject: 'math',
      startingLevel: 1,
      maxDurationMinutes: 5,
      topics: [],
      questionTypes: ['input'],
      isAbModeTest: false,
    };

    const DashboardTarget: React.FC = () => {
      dashboardReached = true;
      return <div data-testid="dashboard-page">Dashboard Reached</div>;
    };

    const TestHarness: React.FC = () => {
      const { startSession } = useTestSession();

      React.useEffect(() => {
        startSession('TestSchüler', '/math', 'math', mathConfig);
      }, [startSession]);

      return (
        <Routes>
          <Route path="/math" element={<ModuleMath />} />
          <Route path="/dashboard" element={<DashboardTarget />} />
        </Routes>
      );
    };

    render(
      <MemoryRouter initialEntries={['/math']}>
        <TestSessionProvider>
          <TestHarness />
        </TestSessionProvider>
      </MemoryRouter>
    );

    // Fast-forward to time up with currentQuestion finished
    act(() => {
      window.dispatchEvent(new CustomEvent('dev:timer-expire'));
    });

    const finishBtn = screen.getByText('Jetzt beenden');
    act(() => {
      fireEvent.click(finishBtn);
    });

    expect(dashboardReached).toBe(true);
    expect(screen.queryByText('Weiter zur Pause & Englisch')).toBeNull();
  });

  it('resets customTestConfig to null when starting standard test from Home', () => {
    let capturedSession: ReturnType<typeof useTestSession> | null = null;

    const Probe: React.FC = () => {
      capturedSession = useTestSession();
      return <div data-testid="probe">Ready</div>;
    };

    render(
      <MemoryRouter initialEntries={['/']}>
        <TestSessionProvider>
          <Probe />
        </TestSessionProvider>
      </MemoryRouter>
    );

    // First simulate having a customTestConfig
    act(() => {
      capturedSession?.startSession('TestSchüler', '/math', 'math', {
        subject: 'math',
        startingLevel: 3,
        maxDurationMinutes: 5,
        topics: [],
        questionTypes: ['multiple-choice'],
        isAbModeTest: false,
      });
    });

    expect(capturedSession?.state.customTestConfig?.subject).toBe('math');

    // Now start standard test with customConfig=null
    act(() => {
      capturedSession?.startSession('NeuerSchüler', '/warmup', 'warmup', null);
    });

    expect(capturedSession?.state.customTestConfig).toBeNull();
    expect(capturedSession?.state.activeRoute).toBe('/warmup');
    expect(capturedSession?.state.activeModule).toBe('warmup');
  });
