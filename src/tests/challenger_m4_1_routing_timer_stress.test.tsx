import React from 'react';
import { render, screen, fireEvent, act, renderHook, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom';
import fs from 'fs';
import path from 'path';

import { TestSessionProvider, useTestSession } from '../context/TestSessionContext';
import Layout from '../components/Layout';
import DevWorkbench from '../views/DevWorkbench';
import { useQuestionTimer } from '../hooks/useQuestionTimer';
import { clearDevNotes, clearFeatureTestStatuses } from '../utils/devStorage';
import { getAllFeatureTestCases, getFeatureTestCaseById } from '../data/devFeatureTestCases';

// Mock localStorage for test isolation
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
if (typeof window !== 'undefined' && (!window.localStorage || !window.localStorage?.clear)) {
  Object.defineProperty(window, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
}

// Mock child view components to isolate routing & layout stress tests
const DummyHome = () => <div data-testid="page-home">Home View</div>;
const DummyWarmup = () => <div data-testid="page-warmup">Warmup View</div>;
const DummyMath = () => <div data-testid="page-math">Math Module View</div>;
const DummyEnglish = () => <div data-testid="page-english">English Module View</div>;
const DummyCognition = () => <div data-testid="page-cognition">Cognition View</div>;
const DummyLevelProposal = () => <div data-testid="page-level-proposal">Level Proposal View</div>;
const DummyDashboard = () => <div data-testid="page-dashboard">Dashboard View</div>;
const DummyConfigurator = () => <div data-testid="page-configurator">Configurator View</div>;
const DummyPractice = () => <div data-testid="page-practice">Practice View</div>;
const DummyAbTest = () => <div data-testid="page-ab-test">A/B Test View</div>;
const DummyLab = () => <div data-testid="page-lab">Concept Lab View</div>;

// In-App dynamic route dispatcher
const DynamicRouteNavigator: React.FC<{ targetPath: string }> = ({ targetPath }) => {
  const navigate = useNavigate();
  return (
    <button data-testid="navigate-btn" onClick={() => navigate(targetPath)}>
      Go to {targetPath}
    </button>
  );
};

// Component that sets active student and accessibility settings to verify retention across routing
const SessionStateMutator: React.FC = () => {
  const { selectStudent, setAccessibilitySettings } = useTestSession();
  return (
    <div>
      <button
        data-testid="set-student-btn"
        onClick={() => {
          selectStudent({
            id: 'stu_stress_1',
            name: 'Clara Stress',
            gradeLevel: 5,
            favoriteSubject: 'Mathe',
            problemSubject: 'Englisch',
          });
          setAccessibilitySettings({
            preset: 'direct_reduced_sensory',
            directQuestions: true,
            reducedSensory: true,
          });
        }}
      >
        Set Student & D/R Mode
      </button>
    </div>
  );
};

describe('Challenger M4.1: Routing, Layout & Timer Bridge Empirical Stress Suite', () => {
  beforeEach(() => {
    cleanup();
    mockStorage.clear();
    clearDevNotes();
    clearFeatureTestStatuses();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    mockStorage.clear();
    vi.restoreAllMocks();
  });

  describe('1. Routing & Layout Transition Stress Testing', () => {
    const allRoutes = [
      { path: '/', testId: 'page-home', label: 'Home' },
      { path: '/warmup', testId: 'page-warmup', label: 'Warmup' },
      { path: '/cognition', testId: 'page-cognition', label: 'Cognition' },
      { path: '/level-proposal', testId: 'page-level-proposal', label: 'Level Proposal' },
      { path: '/math', testId: 'page-math', label: 'Math' },
      { path: '/english', testId: 'page-english', label: 'English' },
      { path: '/dashboard', testId: 'page-dashboard', label: 'Dashboard' },
      { path: '/configurator', testId: 'page-configurator', label: 'Configurator' },
      { path: '/practice', testId: 'page-practice', label: 'Practice' },
      { path: '/ab-test', testId: 'page-ab-test', label: 'A/B Test' },
      { path: '/lab', testId: 'page-lab', label: 'Concept Lab' },
      { path: '/dev', testId: 'dev-workbench', label: 'Developer Workbench' },
    ];

    it('renders all 12 core application routes cleanly within Layout without errors', () => {
      allRoutes.forEach(({ path: routePath, testId }) => {
        const { unmount } = render(
          <TestSessionProvider>
            <MemoryRouter initialEntries={[routePath]}>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<DummyHome />} />
                  <Route path="warmup" element={<DummyWarmup />} />
                  <Route path="cognition" element={<DummyCognition />} />
                  <Route path="level-proposal" element={<DummyLevelProposal />} />
                  <Route path="math" element={<DummyMath />} />
                  <Route path="english" element={<DummyEnglish />} />
                  <Route path="dashboard" element={<DummyDashboard />} />
                  <Route path="configurator" element={<DummyConfigurator />} />
                  <Route path="practice" element={<DummyPractice />} />
                  <Route path="ab-test" element={<DummyAbTest />} />
                  <Route path="lab" element={<DummyLab />} />
                  <Route path="dev" element={<DevWorkbench />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </TestSessionProvider>
        );

        expect(screen.getByTestId(testId)).toBeTruthy();
        expect(screen.getByTestId('nav-dev-link')).toBeTruthy();
        expect(screen.getByTestId('dev-widget')).toBeTruthy();

        unmount();
      });
    });

    it('redirects unknown / 404 wildcard routes to root (Home) without crashing', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/unknown-non-existent-subpath-123']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<DummyHome />} />
                <Route path="dev" element={<DevWorkbench />} />
                <Route path="*" element={<DummyHome />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.getByTestId('page-home')).toBeTruthy();
      expect(screen.getByTestId('nav-dev-link')).toBeTruthy();
    });

    it('executes rapid route cycling (50 transitions between /dev and child views) without leaks or degradation', () => {
      let currentPath = '/';
      const RouteHost: React.FC = () => {
        const navigate = useNavigate();
        return (
          <div>
            <div data-testid="current-route-display">{currentPath}</div>
            <button data-testid="btn-to-dev" onClick={() => { currentPath = '/dev'; navigate('/dev'); }}>To Dev</button>
            <button data-testid="btn-to-math" onClick={() => { currentPath = '/math'; navigate('/math'); }}>To Math</button>
            <button data-testid="btn-to-dash" onClick={() => { currentPath = '/dashboard'; navigate('/dashboard'); }}>To Dash</button>
            <button data-testid="btn-to-lab" onClick={() => { currentPath = '/lab'; navigate('/lab'); }}>To Lab</button>
          </div>
        );
      };

      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<RouteHost />} />
                <Route path="dev" element={<div><RouteHost /><div data-testid="dev-view">Dev</div></div>} />
                <Route path="math" element={<div><RouteHost /><div data-testid="math-view">Math</div></div>} />
                <Route path="dashboard" element={<div><RouteHost /><div data-testid="dash-view">Dash</div></div>} />
                <Route path="lab" element={<div><RouteHost /><div data-testid="lab-view">Lab</div></div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      const navDevLink = screen.getByTestId('nav-dev-link');

      // Rapidly toggle 50 times across routes
      for (let i = 0; i < 50; i++) {
        if (i % 4 === 0) {
          fireEvent.click(screen.getByTestId('btn-to-dev'));
          expect(navDevLink.style.backgroundColor).toMatch(/#1E1B4B|rgb\(30,\s*27,\s*75\)/i);
          expect(navDevLink.style.color).toMatch(/#FFFFFF|rgb\(255,\s*255,\s*255\)/i);
        } else if (i % 4 === 1) {
          fireEvent.click(screen.getByTestId('btn-to-math'));
          expect(navDevLink.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);
        } else if (i % 4 === 2) {
          fireEvent.click(screen.getByTestId('btn-to-dash'));
          expect(navDevLink.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);
        } else {
          fireEvent.click(screen.getByTestId('btn-to-lab'));
          expect(navDevLink.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);
        }
      }
    });

    it('preserves student state and D/R indicator in Layout header across transitions to /dev and back', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<div><SessionStateMutator /><DynamicRouteNavigator targetPath="/dev" /></div>} />
                <Route path="dev" element={<div><DynamicRouteNavigator targetPath="/" /><div data-testid="dev-page">Dev View</div></div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Mutate state on root
      fireEvent.click(screen.getByTestId('set-student-btn'));

      // Check student header badge
      expect(screen.getByText(/Clara Stress \(Kl\. 5\)/i)).toBeTruthy();
      expect(screen.getByText('D/R')).toBeTruthy();

      // Navigate to /dev
      fireEvent.click(screen.getByTestId('navigate-btn'));
      expect(screen.getByTestId('dev-page')).toBeTruthy();

      // Header must still display student and D/R indicator on /dev
      expect(screen.getByText(/Clara Stress \(Kl\. 5\)/i)).toBeTruthy();
      expect(screen.getByText('D/R')).toBeTruthy();

      // Navigate back to /
      fireEvent.click(screen.getByTestId('navigate-btn'));
      expect(screen.getByText(/Clara Stress \(Kl\. 5\)/i)).toBeTruthy();
      expect(screen.getByText('D/R')).toBeTruthy();
    });
  });

  describe('2. Timer Event Bridge Payload Stress Testing (useQuestionTimer)', () => {
    it('handles detail.seconds = 0 (adds 0 seconds, elapsed time unchanged, not default 60)', () => {
      const { result } = renderHook(() => useQuestionTimer(45));
      expect(result.current.elapsedTime).toBe(0);

      act(() => {
        window.dispatchEvent(
          new CustomEvent('dev:timer-fast-forward', {
            detail: { seconds: 0 },
          })
        );
      });

      // 0 ?? 60 is 0, so 0 is added
      expect(result.current.elapsedTime).toBe(0);
      expect(result.current.isExceeded).toBe(false);
    });

    it('handles detail.seconds = 1000 (large jump, exceeds target immediately)', () => {
      const { result } = renderHook(() => useQuestionTimer(45));

      act(() => {
        window.dispatchEvent(
          new CustomEvent('dev:timer-fast-forward', {
            detail: { seconds: 1000 },
          })
        );
      });

      expect(result.current.elapsedTime).toBe(1000);
      expect(result.current.isExceeded).toBe(true);
    });

    it('handles missing detail / null detail / undefined detail by defaulting safely to 60s', () => {
      const { result } = renderHook(() => useQuestionTimer(200));

      // Event without detail object
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward'));
      });
      expect(result.current.elapsedTime).toBe(60);

      // Event with empty detail {}
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: {} }));
      });
      expect(result.current.elapsedTime).toBe(120);

      // Event with detail.seconds as undefined
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: undefined } }));
      });
      expect(result.current.elapsedTime).toBe(180);
    });

    it('handles negative seconds payload gracefully', () => {
      const { result } = renderHook(() => useQuestionTimer(45));

      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 50 } }));
      });
      expect(result.current.elapsedTime).toBe(50);

      // Fast forward with negative seconds
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: -20 } }));
      });
      expect(result.current.elapsedTime).toBe(30);
      expect(result.current.isExceeded).toBe(false);
    });

    it('handles fast bursts of 500 consecutive timer events without dropping counts or crashing', () => {
      const { result } = renderHook(() => useQuestionTimer(10000));

      act(() => {
        for (let i = 0; i < 500; i++) {
          window.dispatchEvent(
            new CustomEvent('dev:timer-fast-forward', {
              detail: { seconds: 2 },
            })
          );
        }
      });

      // 500 * 2s = 1000s
      expect(result.current.elapsedTime).toBe(1000);
      expect(result.current.isExceeded).toBe(false);
    });

    it('handles dev:timer-expire under various payload states and bursts', () => {
      const { result } = renderHook(() => useQuestionTimer(45));

      expect(result.current.elapsedTime).toBe(0);
      expect(result.current.isExceeded).toBe(false);

      // Trigger expire without payload
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-expire'));
      });

      expect(result.current.elapsedTime).toBeGreaterThanOrEqual(46);
      expect(result.current.isExceeded).toBe(true);

      const elapsedAfterFirstExpire = result.current.elapsedTime;

      // Burst of 50 expire events
      act(() => {
        for (let i = 0; i < 50; i++) {
          window.dispatchEvent(new CustomEvent('dev:timer-expire', { detail: { expire: true } }));
        }
      });

      expect(result.current.elapsedTime).toBe(elapsedAfterFirstExpire);
      expect(result.current.isExceeded).toBe(true);
    });

    it('handles dev:timer-expire when elapsed is already past targetTime', () => {
      const { result } = renderHook(() => useQuestionTimer(30));

      // Fast forward to 100s
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 100 } }));
      });
      expect(result.current.elapsedTime).toBe(100);

      // Expire should maintain max(100, 31) = 100
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-expire'));
      });
      expect(result.current.elapsedTime).toBe(100);
      expect(result.current.isExceeded).toBe(true);
    });
  });

  describe('3. Timer Hook Unmount Cleanup, Leak & Multi-Listener Safety', () => {
    it('properly removes event listeners on unmount and prevents state updates on unmounted hook', () => {
      const { result, unmount } = renderHook(() => useQuestionTimer(45));
      expect(result.current.elapsedTime).toBe(0);

      unmount();

      // Dispatching after unmount must not throw
      expect(() => {
        act(() => {
          window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 10 } }));
          window.dispatchEvent(new CustomEvent('dev:timer-expire'));
        });
      }).not.toThrow();
    });

    it('supports 50 mount and unmount cycles without listener leaks or double-fire accumulation', () => {
      const listenerRecord: number[] = [];

      for (let i = 0; i < 50; i++) {
        const { result, unmount } = renderHook(() => useQuestionTimer(60));

        act(() => {
          window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 5 } }));
        });

        listenerRecord.push(result.current.elapsedTime);
        unmount();
      }

      // Every cycle should have seen exactly 1 addition of 5 seconds (not 5 * i)
      expect(listenerRecord.every((val) => val === 5)).toBe(true);
      expect(listenerRecord.length).toBe(50);
    });

    it('broadcasts timer events simultaneously to multiple mounted timer hooks without interference', () => {
      const hook1 = renderHook(() => useQuestionTimer(30));
      const hook2 = renderHook(() => useQuestionTimer(60));
      const hook3 = renderHook(() => useQuestionTimer(90));

      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 35 } }));
      });

      expect(hook1.result.current.elapsedTime).toBe(35);
      expect(hook1.result.current.isExceeded).toBe(true); // 35 > 30

      expect(hook2.result.current.elapsedTime).toBe(35);
      expect(hook2.result.current.isExceeded).toBe(false); // 35 <= 60

      expect(hook3.result.current.elapsedTime).toBe(35);
      expect(hook3.result.current.isExceeded).toBe(false); // 35 <= 90

      // Unmount hook1, dispatch again
      hook1.unmount();

      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 30 } }));
      });

      expect(hook2.result.current.elapsedTime).toBe(65);
      expect(hook2.result.current.isExceeded).toBe(true); // 65 > 60

      expect(hook3.result.current.elapsedTime).toBe(65);
      expect(hook3.result.current.isExceeded).toBe(false); // 65 <= 90

      hook2.unmount();
      hook3.unmount();
    });

    it('maintains timer reset and stop operations alongside dev event dispatches', () => {
      const { result } = renderHook(() => useQuestionTimer(50));

      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 40 } }));
      });
      expect(result.current.elapsedTime).toBe(40);

      // Reset timer
      act(() => {
        result.current.resetTimer(80);
      });
      expect(result.current.elapsedTime).toBe(0);
      expect(result.current.targetTime).toBe(80);
      expect(result.current.isExceeded).toBe(false);

      // Fast forward again
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 85 } }));
      });
      expect(result.current.elapsedTime).toBe(85);
      expect(result.current.isExceeded).toBe(true);

      // Stop timer
      act(() => {
        result.current.stopTimer();
      });
      expect(result.current.isActive).toBe(false);
    });
  });

  describe('4. AGENTS.md Invariants & Feature Registration Quality Gate', () => {
    it('verifies AGENTS.md exists and contains all required developer mode sections and commands', () => {
      const agentsMdPath = path.resolve(process.cwd(), 'AGENTS.md');
      expect(fs.existsSync(agentsMdPath)).toBe(true);

      const content = fs.readFileSync(agentsMdPath, 'utf-8');

      // Sections & Key terms
      expect(content).toContain('# Agent Guidelines & Testing Rules');
      expect(content).toContain('1. Developer Mode & Developer Workbench (`/dev`)');
      expect(content).toContain('2. Feature & Change Registration Mandate');
      expect(content).toContain('3. Mandatory Quality Gate & Verification Rules');

      // Specific tool / event references
      expect(content).toContain('DevWidget');
      expect(content).toContain('Ctrl+Shift+D');
      expect(content).toContain('Cmd+Shift+D');
      expect(content).toContain('dev:timer-fast-forward');
      expect(content).toContain('dev:timer-expire');
      expect(content).toContain('src/data/devFeatureTestCases.ts');
      expect(content).toContain('npm run test');
      expect(content).toContain('npm run lint');
      expect(content).toContain('npm run build');
    });

    it('verifies registered feature test cases provide robust acceptance criteria and presets', () => {
      const cases = getAllFeatureTestCases();
      expect(cases.length).toBeGreaterThanOrEqual(8);

      const dev01 = getFeatureTestCaseById('FT-DEV-01');
      expect(dev01).toBeDefined();
      expect(dev01?.category).toBe('dev_workbench');
      expect(dev01?.targetRoute).toBe('/dev');

      const ab01 = getFeatureTestCaseById('FT-AB-01');
      expect(ab01).toBeDefined();
      expect(ab01?.category).toBe('diagnostic');
      expect(ab01?.targetRoute).toBe('/ab-test');

      const nd01 = getFeatureTestCaseById('FT-ND-01');
      expect(nd01).toBeDefined();
      expect(nd01?.category).toBe('accessibility');
      expect(nd01?.targetRoute).toBe('/math');
    });
  });
});
