import React from 'react';
import { render, screen, fireEvent, act, renderHook, cleanup, within } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryRouter, Routes, Route, useNavigate } from 'react-router-dom';
import fs from 'fs';
import path from 'path';

import { TestSessionProvider } from '../context/TestSessionContext';
import Layout from '../components/Layout';
import DevWorkbench from '../views/DevWorkbench';
import { DevWidget } from '../components/dev/DevWidget';
import { useDevKeyboardShortcut } from '../hooks/useDevKeyboardShortcut';
import { useQuestionTimer } from '../hooks/useQuestionTimer';
import { getAllFeatureTestCases, getFeatureTestCaseById } from '../data/devFeatureTestCases';

// Mock child view components for test isolation
const MockHome = () => <div data-testid="mock-home">Home View Content</div>;
const MockMath = () => <div data-testid="mock-math">Math Module Content</div>;
const MockEnglish = () => <div data-testid="mock-english">English Module Content</div>;
const MockDashboard = () => <div data-testid="mock-dashboard">Dashboard Content</div>;
const MockLab = () => <div data-testid="mock-lab">Concept Lab Content</div>;
const MockPractice = () => <div data-testid="mock-practice">Practice View Content</div>;
const MockAbTest = () => <div data-testid="mock-ab-test">A/B Test Content</div>;

// Navigation helper component to test in-app dynamic route changes
const RouteSwitcher = () => {
  const navigate = useNavigate();
  return (
    <div data-testid="route-switcher">
      <button data-testid="go-to-dev" onClick={() => navigate('/dev')}>Go Dev</button>
      <button data-testid="go-to-math" onClick={() => navigate('/math')}>Go Math</button>
      <button data-testid="go-to-home" onClick={() => navigate('/')}>Go Home</button>
      <button data-testid="go-to-dashboard" onClick={() => navigate('/dashboard')}>Go Dashboard</button>
    </div>
  );
};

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

describe('Challenger M4.2: Layout Navigation, DevWidget Floating & AGENTS.md Invariants', () => {
  beforeEach(() => {
    cleanup();
    mockStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    cleanup();
    mockStorage.clear();
    vi.restoreAllMocks();
  });

  describe('1. Layout Navigation & Header /dev Active Highlighting Across Route Changes', () => {
    it('applies active styling to /dev nav link when on /dev route and inactive on other routes', () => {
      // Inactive on '/'
      const { unmount } = render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<MockHome />} />
                <Route path="dev" element={<DevWorkbench />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      const navDevLinkRoot = screen.getByTestId('nav-dev-link');
      expect(navDevLinkRoot).toBeTruthy();
      expect(navDevLinkRoot.getAttribute('href')).toBe('/dev');
      expect(navDevLinkRoot.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);
      expect(navDevLinkRoot.style.color).toMatch(/#334155|rgb\(51,\s*65,\s*85\)/i);
      expect(navDevLinkRoot.style.border).toMatch(/1px solid #CBD5E1|1px solid rgb\(203,\s*213,\s*225\)/i);

      unmount();

      // Active on '/dev'
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/dev']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<MockHome />} />
                <Route path="dev" element={<DevWorkbench />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      const navDevLinkActive = screen.getByTestId('nav-dev-link');
      expect(navDevLinkActive.style.backgroundColor).toMatch(/#1E1B4B|rgb\(30,\s*27,\s*75\)/i);
      expect(navDevLinkActive.style.color).toMatch(/#FFFFFF|rgb\(255,\s*255,\s*255\)/i);
      expect(navDevLinkActive.style.border).toMatch(/1px solid #312E81|1px solid rgb\(49,\s*46,\s*129\)/i);
    });

    it('dynamically switches /dev active styles upon seamless client-side navigation without remount', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<RouteSwitcher />} />
                <Route path="dev" element={<div><RouteSwitcher /><div data-testid="dev-page">Dev View</div></div>} />
                <Route path="math" element={<div><RouteSwitcher /><MockMath /></div>} />
                <Route path="dashboard" element={<div><RouteSwitcher /><MockDashboard /></div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      const navDevLink = screen.getByTestId('nav-dev-link');
      // Initially at '/' -> Inactive
      expect(navDevLink.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);

      // Navigate to /dev
      fireEvent.click(screen.getByTestId('go-to-dev'));
      expect(screen.getByTestId('dev-page')).toBeTruthy();
      expect(navDevLink.style.backgroundColor).toMatch(/#1E1B4B|rgb\(30,\s*27,\s*75\)/i);
      expect(navDevLink.style.color).toMatch(/#FFFFFF|rgb\(255,\s*255,\s*255\)/i);

      // Navigate to /math -> Should revert to Inactive
      fireEvent.click(screen.getByTestId('go-to-math'));
      expect(screen.getByTestId('mock-math')).toBeTruthy();
      expect(navDevLink.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);
      expect(navDevLink.style.color).toMatch(/#334155|rgb\(51,\s*65,\s*85\)/i);

      // Navigate to /dashboard -> Inactive
      fireEvent.click(screen.getByTestId('go-to-dashboard'));
      expect(screen.getByTestId('mock-dashboard')).toBeTruthy();
      expect(navDevLink.style.backgroundColor).toMatch(/#F1F5F9|rgb\(241,\s*245,\s*249\)/i);

      // Navigate back to /dev -> Active again
      fireEvent.click(screen.getByTestId('go-to-dev'));
      expect(navDevLink.style.backgroundColor).toMatch(/#1E1B4B|rgb\(30,\s*27,\s*75\)/i);
    });

    it('verifies conditional header navigation links hiding when on their respective active route', () => {
      const routesToTest = [
        { path: '/', expectedMissingText: 'Roster', expectedPresentText: 'Dashboard' },
        { path: '/lab', expectedMissingText: 'Konzept-Labor', expectedPresentText: 'Dashboard' },
        { path: '/practice', expectedMissingText: 'Übungs-Generator', expectedPresentText: 'Dashboard' },
        { path: '/ab-test', expectedMissingText: 'Aufgaben-Check', expectedPresentText: 'Dashboard' },
        { path: '/dashboard', expectedMissingText: 'Dashboard', expectedPresentText: 'Roster' },
      ];

      routesToTest.forEach(({ path: routePath, expectedMissingText, expectedPresentText }) => {
        const { unmount } = render(
          <TestSessionProvider>
            <MemoryRouter initialEntries={[routePath]}>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<MockHome />} />
                  <Route path="lab" element={<MockLab />} />
                  <Route path="practice" element={<MockPractice />} />
                  <Route path="ab-test" element={<MockAbTest />} />
                  <Route path="dashboard" element={<MockDashboard />} />
                  <Route path="dev" element={<DevWorkbench />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </TestSessionProvider>
        );

        // Header always keeps the Dev link visible across all routes
        expect(screen.getByTestId('nav-dev-link')).toBeTruthy();

        // The active route's own button is omitted from the top bar to avoid redundancy
        expect(screen.queryByRole('link', { name: new RegExp(expectedMissingText, 'i') })).toBeNull();

        // Other route buttons are present
        expect(screen.getByRole('link', { name: new RegExp(expectedPresentText, 'i') })).toBeTruthy();

        unmount();
      });
    });

    it('displays student indicator and opens student switcher modal', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Layout />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Student switcher trigger is available in header
      const switcherBtn = screen.getByRole('button', { name: /Schüler wechseln/i });
      expect(switcherBtn).toBeTruthy();

      // Clicking switcher button opens modal
      fireEvent.click(switcherBtn);
      expect(screen.getByText(/Wähle ein Profil aus oder erstelle ein neues/i)).toBeTruthy();
    });
  });

  describe('2. DevWidget Floating Pill Across Child Routes & Inspector Controls', () => {
    const childRoutes = ['/', '/math', '/english', '/dashboard', '/lab', '/practice', '/ab-test', '/dev'];

    childRoutes.forEach((routePath) => {
      it(`renders DevWidget floating pill on child route: ${routePath}`, () => {
        const { unmount } = render(
          <TestSessionProvider>
            <MemoryRouter initialEntries={[routePath]}>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<MockHome />} />
                  <Route path="math" element={<MockMath />} />
                  <Route path="english" element={<MockEnglish />} />
                  <Route path="dashboard" element={<MockDashboard />} />
                  <Route path="lab" element={<MockLab />} />
                  <Route path="practice" element={<MockPractice />} />
                  <Route path="ab-test" element={<MockAbTest />} />
                  <Route path="dev" element={<DevWorkbench />} />
                </Route>
              </Routes>
            </MemoryRouter>
          </TestSessionProvider>
        );

        // Check widget presence and pill
        const devWidget = screen.getByTestId('dev-widget');
        expect(devWidget).toBeTruthy();
        expect(screen.getByTestId('dev-widget-pill')).toBeTruthy();
        expect(within(devWidget).getByText(/Dev/i)).toBeTruthy();

        unmount();
      });
    });

    it('expands DevWidget menu upon click and provides all 4 quick actions', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/math']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route path="math" element={<MockMath />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Click pill to expand
      fireEvent.click(screen.getByTestId('dev-widget-pill'));

      expect(screen.getByTestId('dev-widget-menu')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-note')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-inspect')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-timer-ff')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-timer-expire')).toBeTruthy();
      expect(screen.getByTestId('dev-widget-action-workbench')).toBeTruthy();

      // Collapse back to pill
      fireEvent.click(screen.getByTestId('dev-widget-collapse-btn'));
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();
      expect(screen.getByTestId('dev-widget-pill')).toBeTruthy();
    });

    it('opens DevNoteModal when clicking "Log Note & Snapshot" quick action', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/practice']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route path="practice" element={<MockPractice />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      fireEvent.click(screen.getByTestId('dev-widget-pill'));
      fireEvent.click(screen.getByTestId('dev-widget-action-note'));

      // Modal opens
      expect(screen.getByTestId('dev-note-modal')).toBeTruthy();
      expect(screen.getByText(/Log Developer Note & Snapshot/i)).toBeTruthy();

      // Close modal
      fireEvent.click(screen.getByTestId('dev-note-cancel-btn'));
      expect(screen.queryByTestId('dev-note-modal')).toBeNull();
    });

    it('activates DOM crosshair inspector when clicking "Inspect Element" action and allows cancellation', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/math']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route path="math" element={<MockMath />} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      fireEvent.click(screen.getByTestId('dev-widget-pill'));
      fireEvent.click(screen.getByTestId('dev-widget-action-inspect'));

      // Inspector active banner appears
      expect(screen.getByText(/Click any element on screen to log a note/i)).toBeTruthy();
      expect(screen.getByTestId('dev-inspector-stop-btn')).toBeTruthy();

      // Stop inspector via button
      fireEvent.click(screen.getByTestId('dev-inspector-stop-btn'));
      expect(screen.queryByText(/Click any element on screen to log a note/i)).toBeNull();
    });

    it('navigates to /dev via custom onNavigateToWorkbench prop when provided', () => {
      const navigateSpy = vi.fn();
      render(<DevWidget initialExpanded={true} onNavigateToWorkbench={navigateSpy} />);

      fireEvent.click(screen.getByTestId('dev-widget-action-workbench'));
      expect(navigateSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe('3. Global Keyboard Shortcut (Ctrl+Shift+D & Cmd+Shift+D) In-Depth Stress Testing', () => {
    it('triggers toggle with Ctrl+Shift+D and Ctrl+Shift+d', () => {
      const toggleSpy = vi.fn();
      renderHook(() => useDevKeyboardShortcut(toggleSpy));

      // Key 'D' with Ctrl and Shift
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', ctrlKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).toHaveBeenCalledTimes(1);

      // Key 'd' (lowercase) with Ctrl and Shift
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', ctrlKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).toHaveBeenCalledTimes(2);
    });

    it('triggers toggle with Mac Cmd+Shift+D and Cmd+Shift+d (metaKey)', () => {
      const toggleSpy = vi.fn();
      renderHook(() => useDevKeyboardShortcut(toggleSpy));

      // Key 'D' with Cmd (metaKey) and Shift
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', metaKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).toHaveBeenCalledTimes(1);

      // Key 'd' with Cmd and Shift
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', metaKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).toHaveBeenCalledTimes(2);

      // code: 'KeyD' with Cmd and Shift
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', metaKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).toHaveBeenCalledTimes(3);
    });

    it('does NOT trigger on adversarial / non-matching keyboard combinations', () => {
      const toggleSpy = vi.fn();
      renderHook(() => useDevKeyboardShortcut(toggleSpy));

      const nonMatchingEvents = [
        { key: 'd' }, // Plain d
        { key: 'D' }, // Plain D
        { key: 'd', ctrlKey: true }, // Ctrl+d without Shift (Bookmark default)
        { key: 'd', metaKey: true }, // Cmd+d without Shift
        { key: 'd', shiftKey: true }, // Shift+d (Capital letter typing)
        { key: 'd', altKey: true, shiftKey: true }, // Alt+Shift+D without Ctrl/Meta
        { key: 'e', ctrlKey: true, shiftKey: true }, // Wrong key
        { key: 'Escape', ctrlKey: true, shiftKey: true }, // Wrong key
        { key: 'Enter', ctrlKey: true, shiftKey: true }, // Wrong key
      ];

      nonMatchingEvents.forEach((ev) => {
        act(() => {
          window.dispatchEvent(new KeyboardEvent('keydown', { ...ev, bubbles: true }));
        });
      });

      expect(toggleSpy).not.toHaveBeenCalled();
    });

    it('respects enabled: false parameter and stops listening', () => {
      const toggleSpy = vi.fn();
      const { rerender } = renderHook(
        ({ enabled }) => useDevKeyboardShortcut({ onTrigger: toggleSpy, enabled }),
        { initialProps: { enabled: false } }
      );

      // Press Ctrl+Shift+D when disabled
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', ctrlKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).not.toHaveBeenCalled();

      // Enable and press again
      rerender({ enabled: true });
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', ctrlKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).toHaveBeenCalledTimes(1);
    });

    it('removes window event listener on unmount to prevent memory leaks', () => {
      const removeListenerSpy = vi.spyOn(window, 'removeEventListener');
      const toggleSpy = vi.fn();
      const { unmount } = renderHook(() => useDevKeyboardShortcut(toggleSpy));

      unmount();
      expect(removeListenerSpy).toHaveBeenCalledWith('keydown', expect.any(Function));

      // Keydown after unmount should not invoke toggleSpy
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', ctrlKey: true, shiftKey: true, bubbles: true }));
      });
      expect(toggleSpy).not.toHaveBeenCalled();
    });

    it('maintains reliable shortcut toggle across dynamic route transitions in Layout', () => {
      render(
        <TestSessionProvider>
          <MemoryRouter initialEntries={['/']}>
            <Routes>
              <Route path="/" element={<Layout />}>
                <Route index element={<RouteSwitcher />} />
                <Route path="math" element={<div><RouteSwitcher /><MockMath /></div>} />
                <Route path="dev" element={<div><RouteSwitcher /><div data-testid="dev-view">Dev View</div></div>} />
              </Route>
            </Routes>
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Shortcut on '/' -> Expand
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', ctrlKey: true, shiftKey: true, bubbles: true }));
      });
      expect(screen.getByTestId('dev-widget-menu')).toBeTruthy();

      // Navigate to '/math'
      fireEvent.click(screen.getByTestId('go-to-math'));
      expect(screen.getByTestId('mock-math')).toBeTruthy();

      // Shortcut on '/math' -> Collapse
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'D', metaKey: true, shiftKey: true, bubbles: true }));
      });
      expect(screen.queryByTestId('dev-widget-menu')).toBeNull();

      // Shortcut on '/math' -> Expand
      act(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'd', ctrlKey: true, shiftKey: true, bubbles: true }));
      });
      expect(screen.getByTestId('dev-widget-menu')).toBeTruthy();
    });
  });

  describe('4. Timer Bridge (dev:timer-fast-forward & dev:timer-expire) Invariants', () => {
    it('dispatches dev:timer-fast-forward with +60s and updates feedback badge in DevWidget', () => {
      const fastForwardListener = vi.fn();
      window.addEventListener('dev:timer-fast-forward', fastForwardListener);

      render(<DevWidget initialExpanded={true} />);

      fireEvent.click(screen.getByTestId('dev-widget-action-timer-ff'));

      expect(fastForwardListener).toHaveBeenCalledTimes(1);
      const customEv = fastForwardListener.mock.calls[0][0] as CustomEvent;
      expect(customEv.detail).toEqual({ seconds: 60 });
      expect(screen.getByText(/⏱️ \+60s forwarded/i)).toBeTruthy();

      window.removeEventListener('dev:timer-fast-forward', fastForwardListener);
    });

    it('dispatches dev:timer-expire and updates feedback badge in DevWidget', () => {
      const expireListener = vi.fn();
      window.addEventListener('dev:timer-expire', expireListener);

      render(<DevWidget initialExpanded={true} />);

      fireEvent.click(screen.getByTestId('dev-widget-action-timer-expire'));

      expect(expireListener).toHaveBeenCalledTimes(1);
      const customEv = expireListener.mock.calls[0][0] as CustomEvent;
      expect(customEv.detail).toEqual({ expire: true });
      expect(screen.getByText(/⏱️ Timer expired/i)).toBeTruthy();

      window.removeEventListener('dev:timer-expire', expireListener);
    });

    it('supports useQuestionTimer receiving multiple fast-forwards and custom second values', () => {
      const { result } = renderHook(() => useQuestionTimer(60));

      expect(result.current.elapsedTime).toBe(0);
      expect(result.current.isExceeded).toBe(false);

      // Fast forward by custom 25s
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 25 } }));
      });
      expect(result.current.elapsedTime).toBe(25);
      expect(result.current.isExceeded).toBe(false);

      // Fast forward by custom 40s (total 65s > 60s)
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-fast-forward', { detail: { seconds: 40 } }));
      });
      expect(result.current.elapsedTime).toBe(65);
      expect(result.current.isExceeded).toBe(true);

      // Expire immediately sets beyond targetTime
      act(() => {
        window.dispatchEvent(new CustomEvent('dev:timer-expire', { detail: { expire: true } }));
      });
      expect(result.current.elapsedTime).toBeGreaterThanOrEqual(61);
    });
  });

  describe('5. AGENTS.md Guidelines & Feature Test Cases Registry Conformance', () => {
    it('verifies that AGENTS.md contains all mandated sections and quality gates', () => {
      const agentsMdPath = path.resolve(process.cwd(), 'AGENTS.md');
      expect(fs.existsSync(agentsMdPath)).toBe(true);

      const content = fs.readFileSync(agentsMdPath, 'utf-8');

      // Section 1: Dev Mode & Workbench
      expect(content).toMatch(/## 1\. Developer Mode & Developer Workbench \(`\/dev`\)/);
      expect(content).toContain('DevWidget');
      expect(content).toContain('Ctrl+Shift+D');
      expect(content).toContain('Cmd+Shift+D');
      expect(content).toContain('src/components/Layout.tsx');
      expect(content).toContain('Log Note & Snapshot');
      expect(content).toContain('Inspect Element');
      expect(content).toContain('Timer Controls');
      expect(content).toContain('dev:timer-fast-forward');
      expect(content).toContain('dev:timer-expire');
      expect(content).toContain('Feature Matrix');
      expect(content).toContain('Issue Hub');
      expect(content).toContain('Question Sandbox');
      expect(content).toContain('Session Simulator');
      expect(content).toContain('UX & A11y Sandbox');

      // Section 2: Registration Mandate
      expect(content).toMatch(/## 2\. Feature & Change Registration Mandate/);
      expect(content).toContain('FeatureTestCase');
      expect(content).toContain('src/data/devFeatureTestCases.ts');
      expect(content).toContain('targetRoute');
      expect(content).toContain('statePreset');
      expect(content).toContain('steps');
      expect(content).toContain('acceptanceCriteria');
      expect(content).toContain('status');

      // Section 3: Quality Gates
      expect(content).toMatch(/## 3\. Mandatory Quality Gate & Verification Rules/);
      expect(content).toContain('npm run test');
      expect(content).toContain('100%');
      expect(content).toContain('npm run lint');
      expect(content).toContain('0 errors');
      expect(content).toContain('npm run build');
      expect(content).toContain('@3-test');
      expect(content).toContain('@2-build');
      expect(content).toContain('@4-debug');
    });

    it('verifies all registered feature test cases in devFeatureTestCases.ts strictly adhere to AGENTS.md schema', () => {
      const allCases = getAllFeatureTestCases();
      expect(allCases.length).toBeGreaterThanOrEqual(8);

      const validCategories = new Set([
        'accessibility',
        'diagnostic',
        'labs',
        'practice',
        'sync',
        'dev_workbench',
        'gamification',
      ]);

      const seenIds = new Set<string>();

      allCases.forEach((tc) => {
        // ID format check
        expect(tc.id).toMatch(/^FT-[A-Z0-9_-]+$/);
        expect(seenIds.has(tc.id)).toBe(false);
        seenIds.add(tc.id);

        // Core fields
        expect(tc.title.length).toBeGreaterThan(3);
        expect(tc.description.length).toBeGreaterThan(10);
        expect(tc.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        expect(tc.version).toMatch(/^v\d+\.\d+$/);

        // Category conformance
        expect(validCategories.has(tc.category)).toBe(true);

        // Target route conformance
        expect(tc.targetRoute.startsWith('/')).toBe(true);
        expect(tc.targetComponent.length).toBeGreaterThan(0);

        // Interactive steps validation
        expect(tc.interactiveSteps.length).toBeGreaterThanOrEqual(2);
        tc.interactiveSteps.forEach((step, idx) => {
          expect(step.stepNumber).toBe(idx + 1);
          expect(step.instruction.length).toBeGreaterThan(5);
          expect(step.expectedObservation.length).toBeGreaterThan(5);
        });

        // Acceptance criteria validation
        expect(tc.acceptanceCriteria.length).toBeGreaterThanOrEqual(2);
        tc.acceptanceCriteria.forEach((crit) => {
          expect(crit.id).toMatch(/^AC-[A-Z0-9_-]+$/);
          expect(crit.text.length).toBeGreaterThan(5);
          expect(typeof crit.completed === 'boolean' || crit.completed === undefined).toBe(true);
        });

        // Status validation
        expect(['untested', 'passed', 'failed', 'needs_revision']).toContain(tc.status);
      });
    });

    it('fetches specific feature test case by ID correctly', () => {
      const ftDev = getFeatureTestCaseById('FT-DEV-01');
      expect(ftDev).toBeDefined();
      expect(ftDev?.title).toContain('Developer Mode Widget');
      expect(ftDev?.targetRoute).toBe('/dev');
      expect(ftDev?.category).toBe('dev_workbench');

      const nonExistent = getFeatureTestCaseById('FT-NON-EXISTENT');
      expect(nonExistent).toBeUndefined();
    });
  });
});
