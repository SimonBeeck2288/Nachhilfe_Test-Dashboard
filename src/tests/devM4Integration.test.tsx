import React from 'react';
import { render, screen, fireEvent, act, renderHook, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import fs from 'fs';
import path from 'path';

import { TestSessionProvider } from '../context/TestSessionContext';
import Layout from '../components/Layout';
import DevWorkbench from '../views/DevWorkbench';
import { useQuestionTimer } from '../hooks/useQuestionTimer';
import { clearDevNotes, clearFeatureTestStatuses } from '../utils/devStorage';

// Mock minigame animations for test isolation
vi.mock('../components/minigames/AppleCatcher', () => ({
  AppleCatcher: () => <div data-testid="apple-catcher-mock">Apple Catcher Minigame</div>,
}));

vi.mock('../components/minigames/BubblePopper', () => ({
  BubblePopper: () => <div data-testid="bubble-popper-mock">Bubble Popper Minigame</div>,
}));

vi.mock('../components/minigames/MeditativeIntermission', () => ({
  MeditativeIntermission: () => <div data-testid="meditation-mock">Meditative Intermission</div>,
}));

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

describe('Milestone M4: Developer Workbench & Layout Integration Suite', () => {
  beforeEach(() => {
    cleanup();
    mockStorage.clear();
    clearDevNotes();
    clearFeatureTestStatuses();
  });

  afterEach(() => {
    cleanup();
    mockStorage.clear();
    vi.restoreAllMocks();
  });

  describe('1. Router & DevWorkbench Route Integration (/dev)', () => {
    it('renders DevWorkbench when navigating to /dev within Layout', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/dev']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route path="dev" element={<DevWorkbench />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Verify DevWorkbench top header and version badge
      expect(screen.getByTestId('dev-workbench')).toBeTruthy();
      expect(screen.getByText('Developer Workbench')).toBeTruthy();
      expect(screen.getByText('DEV v2.0')).toBeTruthy();
      expect(screen.getByText('Engineering & Quality Assurance Suite')).toBeTruthy();

      // Verify all 6 tabs exist in tablist
      expect(screen.getByTestId('tab-feature-matrix')).toBeTruthy();
      expect(screen.getByTestId('tab-issue-hub')).toBeTruthy();
      expect(screen.getByTestId('tab-test-agent')).toBeTruthy();
      expect(screen.getByTestId('tab-question-sandbox')).toBeTruthy();
      expect(screen.getByTestId('tab-session-simulator')).toBeTruthy();
      expect(screen.getByTestId('tab-ux-sandbox')).toBeTruthy();
    });

    it('allows switching between tabs on the /dev route', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/dev']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route path="dev" element={<DevWorkbench />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Default active tab is feature-matrix
      expect(screen.getByTestId('feature-matrix-tab')).toBeTruthy();

      // Switch to Issue Hub
      fireEvent.click(screen.getByTestId('tab-issue-hub'));
      expect(screen.getByTestId('issue-hub-tab')).toBeTruthy();

      // Switch to Test Agent
      fireEvent.click(screen.getByTestId('tab-test-agent'));
      expect(screen.getByTestId('test-agent-tab')).toBeTruthy();

      // Switch to Question Sandbox
      fireEvent.click(screen.getByTestId('tab-question-sandbox'));
      expect(screen.getByTestId('question-catalog-tab')).toBeTruthy();

      // Switch to Session Simulator
      fireEvent.click(screen.getByTestId('tab-session-simulator'));
      expect(screen.getByTestId('session-simulator-tab')).toBeTruthy();

      // Switch to UX Sandbox
      fireEvent.click(screen.getByTestId('tab-ux-sandbox'));
      expect(screen.getByTestId('ux-sandbox-tab')).toBeTruthy();
    });
  });

  describe('2. Navigation Header Link & Active Highlighting in Layout', () => {
    it('renders the "🛠️ Dev" navigation link in Layout header', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<div>Home View</div>} />
                <Route path="dev" element={<DevWorkbench />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      const devNavLink = screen.getByTestId('nav-dev-link');
      expect(devNavLink).toBeTruthy();
      expect(devNavLink.getAttribute('href')).toBe('/dev');
      expect(devNavLink.textContent).toContain('🛠️');
      expect(devNavLink.textContent).toContain('Dev');
    });

    it('highlights the Dev nav link when active on /dev route vs inactive on /', () => {
      // Inactive on '/'
      const { unmount } = render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<div>Home View</div>} />
                <Route path="dev" element={<DevWorkbench />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      const inactiveLink = screen.getByTestId('nav-dev-link');
      expect(inactiveLink.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);

      unmount();

      // Active on '/dev'
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/dev']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<div>Home View</div>} />
                <Route path="dev" element={<DevWorkbench />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      const activeLink = screen.getByTestId('nav-dev-link');
      expect(activeLink.style.backgroundColor).toMatch(/#1E1B4B|rgb\(30,\s*27,\s*75\)/i);
      expect(activeLink.style.color).toMatch(/#FFFFFF|rgb\(255,\s*255,\s*255\)/i);
    });
  });

  describe('3. Global DevWidget Mount in Layout', () => {
    it('mounts DevWidget at the bottom of Layout across application routes', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<div>Child Page Content</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Dev widget container and collapsed pill exist
      expect(screen.getByTestId('dev-widget')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-pill')).toBeTruthy();
      expect(screen.getAllByText('Dev').length).toBeGreaterThanOrEqual(1);
    });

    it('expands DevWidget menu when clicking pill and displays all quick actions', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<div>Child Page Content</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Click pill to expand
      fireEvent.click(screen.getByTestId('dev-widget-pill'));

      expect(screen.getByTestId('dev-widget-menu')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-note')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-inspect')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-timer-ff')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-timer-expire')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-workbench')).toBeTruthy();

      // Collapse widget
      fireEvent.click(screen.getByTestId('dev-widget-collapse-btn'));
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
      expect(screen.getByTestId('dev-widget-pill')).toBeTruthy();
    });

    it('toggles DevWidget with global keyboard shortcut Ctrl+Shift+D', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<div>Child Page Content</div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Press Ctrl+Shift+D
      fireEvent.keyDown(window, { key: 'D', ctrlKey: true, shiftKey: true });
      expect(screen.getByTestId('dev-widget-menu')).toBeTruthy();

      // Press again to collapse
      fireEvent.keyDown(window, { key: 'd', ctrlKey: true, shiftKey: true });
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
    });
  });

  describe('4. Timer Event Bridge in useQuestionTimer', () => {
    it('advances elapsed time by custom seconds on dev:timer-fast-forward event', () => {
      const { result } = renderHook(() => useQuestionTimer(45));

      expect(result.current.elapsedTime).toBe(0);
      expect(result.current.isExceeded).toBe(false);

      // Dispatch fast-forward by 30 seconds
      act(() => {
        window.dispatchEvent(
          new CustomEvent('dev:timer-fast-forward', {
            detail: { seconds: 30 },
          })
        );
      });

      expect(result.current.elapsedTime).toBe(30);
      expect(result.current.isExceeded).toBe(false);

      // Dispatch another fast-forward by 20 seconds (total 50 > 45)
      act(() => {
        window.dispatchEvent(
          new CustomEvent('dev:timer-fast-forward', {
            detail: { seconds: 20 },
          })
        );
      });

      expect(result.current.elapsedTime).toBe(50);
      expect(result.current.isExceeded).toBe(true);
    });

    it('uses 60 seconds default when seconds detail is omitted on dev:timer-fast-forward', () => {
      const { result } = renderHook(() => useQuestionTimer(45));

      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: {} }));
      });

      expect(result.current.elapsedTime).toBe(60);
      expect(result.current.isExceeded).toBe(true);
    });

    it('immediately sets elapsedTime beyond targetTime on dev:timer-expire event', () => {
      const { result } = renderHook(() => useQuestionTimer(45));

      expect(result.current.elapsedTime).toBe(0);
      expect(result.current.isExceeded).toBe(false);

      act(() => {
        window.dispatchEvent(
          new CustomEvent('dev:timer-expire', {
            detail: { expire: true },
          })
        );
      });

      expect(result.current.elapsedTime).toBeGreaterThanOrEqual(46);
      expect(result.current.isExceeded).toBe(true);
    });

    it('cleans up event listeners on unmount without throwing errors', () => {
      const { result, unmount } = renderHook(() => useQuestionTimer(45));

      expect(result.current.elapsedTime).toBe(0);

      // Unmount hook
      unmount();

      // Dispatching after unmount should not throw or cause React warnings
      expect(() => {
        act(() => {
          window.dispatchEvent(
            new CustomEvent('dev:timer-fast-forward', {
              detail: { seconds: 15 },
            })
          );
          window.dispatchEvent(
            new CustomEvent('dev:timer-expire', {
              detail: { expire: true },
            })
          );
        });
      }).not.toThrow();
    });
  });

  describe('5. Module-Level Timer Bridges (ModuleMath, ModuleEnglish, AbTestPage)', () => {
    it('dispatches timer control events from DevWidget and verifies custom event listener reception', () => {
      const fastForwardSpy = vi.fn();
      const expireSpy = vi.fn();

      window.addEventListener('dev:timer-fast-forward', fastForwardSpy);
      window.addEventListener('dev:timer-expire', expireSpy);

      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Layout />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Expand widget
      fireEvent.click(screen.getByTestId('dev-widget-pill'));

      // Click Fast Forward button
      fireEvent.click(screen.getByTestId('dev-widget-action-timer-ff'));
      expect(fastForwardSpy).toHaveBeenCalledTimes(1);
      expect(fastForwardSpy.mock.calls[0][0].detail).toEqual({ seconds: 60 });
      expect(screen.getByText('⏱️ +60s forwarded')).toBeTruthy();

      // Click Expire Timer button
      fireEvent.click(screen.getByTestId('dev-widget-action-timer-expire'));
      expect(expireSpy).toHaveBeenCalledTimes(1);
      expect(expireSpy.mock.calls[0][0].detail).toEqual({ expire: true });
      expect(screen.getByText('⏱️ Timer expired')).toBeTruthy();

      window.removeEventListener('dev:timer-fast-forward', fastForwardSpy);
      window.removeEventListener('dev:timer-expire', expireSpy);
    });
  });

  describe('6. AGENTS.md Developer Guidelines & Quality Gate Compliance', () => {
    it('contains documented rules for Developer Mode and Developer Workbench (/dev)', () => {
      const agentsMdPath = path.resolve(process.cwd(), 'AGENTS.md');
      expect(fs.existsSync(agentsMdPath)).toBe(true);

      const content = fs.readFileSync(agentsMdPath, 'utf-8');

      // Check Dev Mode & Workbench documentation
      expect(content).toContain('Developer Mode');
      expect(content).toContain('Developer Workbench');
      expect(content).toContain('/dev');
      expect(content).toContain('DevWidget');
      expect(content).toContain('Ctrl+Shift+D');
      expect(content).toContain('Feature Matrix');
      expect(content).toContain('Issue Hub');
      expect(content).toContain('Question Sandbox');
      expect(content).toContain('Session Simulator');
      expect(content).toContain('UX & A11y Sandbox');
    });

    it('mandates interactive FeatureTestCase registration in src/data/devFeatureTestCases.ts', () => {
      const agentsMdPath = path.resolve(process.cwd(), 'AGENTS.md');
      const content = fs.readFileSync(agentsMdPath, 'utf-8');

      expect(content).toContain('FeatureTestCase');
      expect(content).toContain('src/data/devFeatureTestCases.ts');
      expect(content).toContain('acceptanceCriteria');
      expect(content).toContain('statePreset');
    });

    it('reiterates mandatory quality gates: npm run test (100%), npm run lint (0 errors), npm run build', () => {
      const agentsMdPath = path.resolve(process.cwd(), 'AGENTS.md');
      const content = fs.readFileSync(agentsMdPath, 'utf-8');

      expect(content).toContain('npm run test');
      expect(content).toContain('npm run lint');
      expect(content).toContain('npm run build');
      expect(content).toContain('100%');
      expect(content).toContain('0 errors');
    });
  });
});
