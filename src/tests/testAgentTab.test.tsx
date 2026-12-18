import React from 'react';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import TestAgentTab from '../components/dev/tabs/TestAgentTab';
import { clearAgentRuns, saveAgentRun, getDevNotes, clearDevNotes } from '../utils/devStorage';
import type { AgentRunRecord } from '../types/dev';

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

describe('TestAgentTab UI & State Machine Verification Suite', () => {
  beforeEach(() => {
    cleanup();
    mockStorage.clear();
    clearAgentRuns();
    clearDevNotes();
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    mockStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders the Test Agent Tab overview, quick stats, and all 5 scenario cards', () => {
    render(
      <TestSessionProvider>
        <MemoryRouter>
          <TestAgentTab />
        </MemoryRouter>
      </TestSessionProvider>
    );

    expect(screen.getByTestId('test-agent-tab')).toBeTruthy();
    expect(screen.getByText('Autonomous Browser Test Agent')).toBeTruthy();
    expect(screen.getByText('Chromium State Machine')).toBeTruthy();

    // Verify all 5 scenario cards
    expect(screen.getByTestId('scenario-card-golden-path')).toBeTruthy();
    expect(screen.getByTestId('scenario-card-route-audit')).toBeTruthy();
    expect(screen.getByTestId('scenario-card-a11y-matrix')).toBeTruthy();
    expect(screen.getByTestId('scenario-card-chaos-fuzzing')).toBeTruthy();
    expect(screen.getByTestId('scenario-card-storage-sync')).toBeTruthy();
  });

  it('executes a scenario interactively and advances through state machine steps', async () => {
    render(
      <TestSessionProvider>
        <MemoryRouter>
          <TestAgentTab />
        </MemoryRouter>
      </TestSessionProvider>
    );

    const runGoldenPathBtn = screen.getByTestId('run-scenario-btn-golden-path');
    expect(runGoldenPathBtn).toBeTruthy();

    // Click run
    fireEvent.click(runGoldenPathBtn);

    // Should mount live runner
    expect(screen.getByTestId('agent-live-runner')).toBeTruthy();

    // Fast-forward all async delays
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });

    // Verification of completion
    expect(screen.getByText(/Scenario Completed in/i)).toBeTruthy();
  });

  it('handles anomaly simulation and triggers Issue Hub DevNote synchronization', async () => {
    // Mock navigator.clipboard
    const clipboardWriteSpy = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: clipboardWriteSpy,
      },
      writable: true,
      configurable: true,
    });

    render(
      <TestSessionProvider>
        <MemoryRouter>
          <TestAgentTab />
        </MemoryRouter>
      </TestSessionProvider>
    );

    const simulateAnomalyBtn = screen.getByTestId('agent-simulate-anomaly-btn');
    fireEvent.click(simulateAnomalyBtn);

    // Fast-forward execution
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3500);
    });

    // Anomaly section should now be visible
    expect(screen.getByTestId('agent-anomalies-section')).toBeTruthy();

    // Find and click sync button
    const syncButtons = screen.getAllByText(/Sync to Issue Hub/i);
    expect(syncButtons.length).toBeGreaterThan(0);

    fireEvent.click(syncButtons[0]);

    // Check dev notes in storage
    const devNotes = getDevNotes();
    expect(devNotes.length).toBeGreaterThan(0);
    expect(devNotes[0].category).toBe('bug');

    // Find and click copy AI prompt button
    const copyButtons = screen.getAllByText(/Copy AI Prompt/i);
    expect(copyButtons.length).toBeGreaterThan(0);
    fireEvent.click(copyButtons[0]);

    expect(clipboardWriteSpy).toHaveBeenCalled();
  });

  it('renders and filters past execution history items', () => {
    const pastRun: AgentRunRecord = {
      id: 'run_hist_01',
      goal: 'a11y-matrix',
      title: 'A11y & Visual Themes Matrix',
      timestamp: new Date().toISOString(),
      durationMs: 2100,
      status: 'passed',
      currentState: 'COMPLETED',
      totalSteps: 6,
      passedSteps: 6,
      failedSteps: 0,
      steps: [
        {
          stepNumber: 1,
          action: 'Toggle dyslexic mode',
          state: 'INTERACTING',
          timestamp: new Date().toISOString(),
          durationMs: 150,
          route: '/dev',
          observation: 'Class font-dyslexic applied',
          status: 'passed',
        },
      ],
      anomalies: [],
    };

    saveAgentRun(pastRun);

    render(
      <TestSessionProvider>
        <MemoryRouter>
          <TestAgentTab />
        </MemoryRouter>
      </TestSessionProvider>
    );

    expect(screen.getByTestId('agent-history-section')).toBeTruthy();
    expect(screen.getByTestId('history-run-item-run_hist_01')).toBeTruthy();
    expect(screen.getByTestId('run-inspector-detail')).toBeTruthy();
    expect(screen.getByText(/Class font-dyslexic applied/i)).toBeTruthy();
  });
});
