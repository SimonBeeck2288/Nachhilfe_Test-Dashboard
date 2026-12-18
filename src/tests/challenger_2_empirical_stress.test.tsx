import React from 'react';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { TestSessionProvider } from '../context/TestSessionContext';
import TestAgentTab, { AGENT_SCENARIOS } from '../components/dev/tabs/TestAgentTab';
import {
  getAgentRuns,
  getAgentRunById,
  saveAgentRun,
  clearAgentRuns,
  syncAgentAnomalyToDevNote,
  exportDevDataJson,
  importDevDataJson,
  getDevNotes,
  clearDevNotes,
  clearFeatureTestStatuses,
  DEV_NOTES_STORAGE_KEY,
} from '../utils/devStorage';
import { generateAntigravityPrompt } from '../utils/devPromptGenerator';
import { getFeatureTestCaseById, getAllFeatureTestCases } from '../data/devFeatureTestCases';
import type { AgentRunRecord, AgentAnomaly, DevNote } from '../types/dev';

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

describe('Challenger 2 Empirical Verification: Dev Workbench & Agent System Stress Harness', () => {
  beforeEach(() => {
    cleanup();
    mockStorage.clear();
    clearAgentRuns();
    clearDevNotes();
    clearFeatureTestStatuses();
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    mockStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // -------------------------------------------------------------
  // Test 1: TestAgentTab Rendering & Interactive State Transitions
  // -------------------------------------------------------------
  describe('1. TestAgentTab Rendering & State Transitions', () => {
    it('verifies all 5 registered scenarios definition contracts', () => {
      expect(AGENT_SCENARIOS).toHaveLength(5);

      const expectedGoals = [
        'golden-path',
        'route-audit',
        'a11y-matrix',
        'chaos-fuzzing',
        'storage-sync',
      ];

      for (const goal of expectedGoals) {
        const sc = AGENT_SCENARIOS.find((s) => s.goal === goal);
        expect(sc, `Scenario for goal ${goal} should exist`).toBeDefined();
        expect(sc?.title).toBeDefined();
        expect(sc?.targetRoute).toBeDefined();
        expect(sc?.steps.length).toBeGreaterThan(0);
        expect(sc?.stepsCount).toBe(sc?.steps.length);
      }
    });

    it('renders scenario cards, triggers live state machine runner, and handles state progression', async () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <TestAgentTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      // Verify scenario cards exist
      expect(screen.getByTestId('scenario-card-golden-path')).toBeTruthy();
      expect(screen.getByTestId('scenario-card-route-audit')).toBeTruthy();
      expect(screen.getByTestId('scenario-card-a11y-matrix')).toBeTruthy();
      expect(screen.getByTestId('scenario-card-chaos-fuzzing')).toBeTruthy();
      expect(screen.getByTestId('scenario-card-storage-sync')).toBeTruthy();

      // Trigger Golden Path Scenario Run
      const runBtn = screen.getByTestId('run-scenario-btn-golden-path');
      fireEvent.click(runBtn);

      // Verify Live Runner mounts
      const liveRunner = screen.getByTestId('agent-live-runner');
      expect(liveRunner).toBeTruthy();

      // Progress through all 8 steps
      for (let i = 0; i < 8; i++) {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(300);
        });
      }

      // Verify completion state
      expect(screen.getByText(/Scenario Completed in/i)).toBeTruthy();

      // Check that a run record was saved
      const runs = getAgentRuns();
      expect(runs.length).toBe(1);
      expect(runs[0].goal).toBe('golden-path');
      expect(runs[0].status).toBe('passed');
      expect(runs[0].steps.length).toBe(8);
    });

    it('executes Run All Scenarios sequentially and records all 5 runs', async () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <TestAgentTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const runAllBtn = screen.getByTestId('agent-run-all-btn');
      fireEvent.click(runAllBtn);

      // Total steps across all 5 scenarios: 8 + 12 + 6 + 5 + 5 = 36 steps
      // Each step takes ~220ms + 200ms inter-scenario delay
      await act(async () => {
        await vi.advanceTimersByTimeAsync(36 * 300 + 2000);
      });

      const runs = getAgentRuns();
      expect(runs.length).toBe(5);
      expect(runs.every((r) => r.status === 'passed')).toBe(true);
    });

    it('filters history by search query, goal dropdown, and status dropdown', async () => {
      const runA: AgentRunRecord = {
        id: 'run_alpha',
        goal: 'golden-path',
        title: 'Golden Path Special Alpha',
        timestamp: new Date(Date.now() - 10000).toISOString(),
        durationMs: 4000,
        status: 'passed',
        currentState: 'COMPLETED',
        totalSteps: 8,
        passedSteps: 8,
        failedSteps: 0,
        steps: [],
        anomalies: [],
      };
      const runB: AgentRunRecord = {
        id: 'run_beta',
        goal: 'chaos-fuzzing',
        title: 'Chaos Stress Beta',
        timestamp: new Date().toISOString(),
        durationMs: 2000,
        status: 'failed',
        currentState: 'COMPLETED',
        totalSteps: 5,
        passedSteps: 4,
        failedSteps: 1,
        steps: [],
        anomalies: [],
      };

      saveAgentRun(runA);
      saveAgentRun(runB);

      render(
        <TestSessionProvider>
          <MemoryRouter>
            <TestAgentTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      expect(screen.getByTestId('history-run-item-run_alpha')).toBeTruthy();
      expect(screen.getByTestId('history-run-item-run_beta')).toBeTruthy();

      // Filter by Search Query "Beta"
      const searchInput = screen.getByPlaceholderText('Search runs...');
      fireEvent.change(searchInput, { target: { value: 'Beta' } });

      expect(screen.queryByTestId('history-run-item-run_alpha')).toBeNull();
      expect(screen.getByTestId('history-run-item-run_beta')).toBeTruthy();

      // Clear search
      fireEvent.change(searchInput, { target: { value: '' } });

      // Filter by Goal "golden-path"
      const goalSelect = screen.getByDisplayValue('All Goals');
      fireEvent.change(goalSelect, { target: { value: 'golden-path' } });

      expect(screen.getByTestId('history-run-item-run_alpha')).toBeTruthy();
      expect(screen.queryByTestId('history-run-item-run_beta')).toBeNull();

      // Filter by Status "failed"
      fireEvent.change(goalSelect, { target: { value: 'all' } });
      const statusSelect = screen.getByDisplayValue('All Statuses');
      fireEvent.change(statusSelect, { target: { value: 'failed' } });

      expect(screen.queryByTestId('history-run-item-run_alpha')).toBeNull();
      expect(screen.getByTestId('history-run-item-run_beta')).toBeTruthy();
    });
  });

  // -------------------------------------------------------------
  // Test 2: Synthetic Anomaly Generation & DevNote Persistence
  // -------------------------------------------------------------
  describe('2. Synthetic Anomaly Generation & DevNote Persistence in nachhilfe_dev_notes_v1', () => {
    it('simulates synthetic anomaly, transitions to ANOMALY_DETECTED then RECOVERING, and verifies DOM feedback', async () => {
      render(
        <TestSessionProvider>
          <MemoryRouter>
            <TestAgentTab />
          </MemoryRouter>
        </TestSessionProvider>
      );

      const simulateBtn = screen.getByTestId('agent-simulate-anomaly-btn');
      fireEvent.click(simulateBtn);

      // Advance through steps to trigger mid-way anomaly
      await act(async () => {
        await vi.advanceTimersByTimeAsync(3500);
      });

      // Anomaly section should appear
      expect(screen.getByTestId('agent-anomalies-section')).toBeTruthy();

      const runs = getAgentRuns();
      expect(runs.length).toBe(1);
      expect(runs[0].anomalies.length).toBeGreaterThan(0);
      const anomaly = runs[0].anomalies[0];
      expect(anomaly.type).toBe('layout_anomaly');
      expect(anomaly.message).toContain('Synthetic Anomaly Intercepted');
    });

    it('persists DevNote directly into nachhilfe_dev_notes_v1 via syncAgentAnomalyToDevNote', () => {
      const anomaly: AgentAnomaly = {
        id: 'anom_stress_01',
        type: 'page_error',
        message: 'Uncaught TypeError: Cannot read properties of undefined (reading "score")',
        route: '/dashboard',
        timestamp: new Date().toISOString(),
        component: 'CompetencyRadarChart',
        domSelector: '#radar-canvas',
        stack: 'TypeError: Cannot read properties\n    at renderRadar (src/components/Radar.tsx:42:10)',
      };

      const devNote = syncAgentAnomalyToDevNote(anomaly, 'Adversarial Radar Stress');

      // Verify DevNote properties
      expect(devNote).toBeDefined();
      expect(devNote.category).toBe('bug');
      expect(devNote.priority).toBe('critical'); // page_error is critical
      expect(devNote.route).toBe('/dashboard');
      expect(devNote.component).toBe('CompetencyRadarChart');
      expect(devNote.domSelector).toBe('#radar-canvas');
      expect(devNote.description).toContain('Uncaught TypeError');
      expect(devNote.description).toContain('Stack Trace:');

      // Verify localStorage persistence in DEV_NOTES_STORAGE_KEY
      const rawStored = mockStorage.getItem(DEV_NOTES_STORAGE_KEY);
      expect(rawStored).toBeTruthy();
      const parsedStored: DevNote[] = JSON.parse(rawStored!);
      expect(parsedStored.length).toBe(1);
      expect(parsedStored[0].id).toBe(devNote.id);
      expect(parsedStored[0].title).toContain('[Autonomous Agent] page_error');
    });

    it('synchronizes multiple anomalies with different error types without collisions or corruptions', () => {
      const anomalyConsole: AgentAnomaly = {
        id: 'anom_console_01',
        type: 'console_error',
        message: 'Warning: Failed prop type in QuestionRenderer',
        route: '/math',
        timestamp: new Date().toISOString(),
        component: 'QuestionRenderer',
      };

      const anomalyAssertion: AgentAnomaly = {
        id: 'anom_assert_01',
        type: 'assertion_failure',
        message: 'Assertion failed: expected 5 items, found 4',
        route: '/practice',
        timestamp: new Date().toISOString(),
        component: 'PracticeView',
      };

      const note1 = syncAgentAnomalyToDevNote(anomalyConsole, 'Math Module Run');
      const note2 = syncAgentAnomalyToDevNote(anomalyAssertion, 'Practice Worksheet Run');

      expect(note1.id).not.toBe(note2.id);
      expect(note1.priority).toBe('high');
      expect(note2.priority).toBe('high');

      const allNotes = getDevNotes();
      expect(allNotes.length).toBe(2);
      expect(allNotes[0].id).toBe(note2.id); // unshifted at top
      expect(allNotes[1].id).toBe(note1.id);
    });
  });

  // -------------------------------------------------------------
  // Test 3: generateAntigravityPrompt Generation for Agent Anomalies
  // -------------------------------------------------------------
  describe('3. generateAntigravityPrompt Generation for Agent Anomalies', () => {
    it('generates a reproduction-ready Markdown prompt containing all necessary metadata and suggested files', () => {
      const devNote: DevNote = {
        id: 'dev_note_agent_test_01',
        title: '[Autonomous Agent] page_error: Uncaught RangeError: Maximum call stack size exceeded',
        description:
          '### Autonomous Browser Test Agent Anomaly Report\n- **Type:** `page_error`\n- **Route:** `/math`\n- **Selector:** `[data-testid="calc-display"]`\n\n**Error Payload:**\n```\nRangeError: Maximum call stack size exceeded\n    at evalMathExpression (src/utils/calc.ts:25:5)\n```',
        category: 'bug',
        priority: 'critical',
        status: 'open',
        createdAt: '2026-08-24T02:00:00.000Z',
        updatedAt: '2026-08-24T02:00:00.000Z',
        route: '/math',
        component: 'QuestionRenderer',
        domSelector: '[data-testid="calc-display"]',
        context: {
          studentName: 'Autonomous Test Agent',
          userAgent: 'Mozilla/5.0 (Playwright Chromium)',
          viewport: { width: 1280, height: 800 },
        },
      };

      const prompt = generateAntigravityPrompt(devNote);

      // Verify Markdown structure
      expect(prompt).toContain('# 🐛 [BUG]: [Autonomous Agent] page_error');
      expect(prompt).toContain('## 📌 Note Metadata');
      expect(prompt).toContain('- **Note ID:** `dev_note_agent_test_01`');
      expect(prompt).toContain('- **Priority:** 🔥 Critical');
      expect(prompt).toContain('- **Target Route:** `/math`');
      expect(prompt).toContain('- **Target Component:** `QuestionRenderer`');
      expect(prompt).toContain('- **DOM Selector:** `[data-testid="calc-display"]`');

      // Verify Client Context
      expect(prompt).toContain('## 💻 Client Context');
      expect(prompt).toContain('- **Active Student:** Autonomous Test Agent');
      expect(prompt).toContain('- **Viewport Dimensions:** 1280x800px');

      // Verify Suggested Files includes relevant component & route
      expect(prompt).toContain('## 🔍 Suggested Investigation Files');
      expect(prompt).toContain('src/components/QuestionRenderer.tsx');

      // Verify Instructions
      expect(prompt).toContain('## 🛠️ Instructions for Antigravity AI');
      expect(prompt).toContain('npm run test');
      expect(prompt).toContain('npm run lint');
      expect(prompt).toContain('npm run build');
    });

    it('suggests TestAgentTab and test-agent script when component is TestAgentTab', () => {
      const agentDevNote: DevNote = {
        id: 'dev_note_agent_02',
        title: '[Autonomous Agent] state_transition_error',
        description: 'Agent state machine transition failed',
        category: 'bug',
        priority: 'high',
        status: 'open',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        route: '/dev',
        component: 'TestAgentTab',
      };

      const prompt = generateAntigravityPrompt(agentDevNote);
      expect(prompt).toContain('src/components/dev/tabs/TestAgentTab.tsx');
      expect(prompt).toContain('scripts/test-agent.ts');
    });
  });

  // -------------------------------------------------------------
  // Test 4: Backup JSON Export/Import Cycle with AgentRunRecord
  // -------------------------------------------------------------
  describe('4. Backup JSON Export/Import Cycle with AgentRunRecord Data', () => {
    it('exports complete DevBackupData schema containing notes, feature statuses, and agent runs', () => {
      // Setup DevNotes
      syncAgentAnomalyToDevNote({
        id: 'anom_exp_1',
        type: 'layout_anomaly',
        message: 'Layout anomaly on /lab',
        route: '/lab',
        timestamp: new Date().toISOString(),
      });

      // Setup AgentRunRecord
      const runRecord: AgentRunRecord = {
        id: 'run_export_test',
        goal: 'a11y-matrix',
        title: 'A11y Theme Verification',
        timestamp: new Date().toISOString(),
        durationMs: 1850,
        status: 'passed',
        currentState: 'COMPLETED',
        totalSteps: 6,
        passedSteps: 6,
        failedSteps: 0,
        steps: [
          {
            stepNumber: 1,
            action: 'Toggle large text',
            state: 'INTERACTING',
            timestamp: new Date().toISOString(),
            durationMs: 120,
            route: '/dev',
            observation: 'Class applied',
            status: 'passed',
          },
        ],
        anomalies: [],
      };
      saveAgentRun(runRecord);

      const jsonPayload = exportDevDataJson();
      const parsed = JSON.parse(jsonPayload);

      expect(parsed.version).toBe('1.0');
      expect(parsed.exportedAt).toBeDefined();
      expect(Array.isArray(parsed.notes)).toBe(true);
      expect(parsed.notes.length).toBe(1);
      expect(Array.isArray(parsed.agentRuns)).toBe(true);
      expect(parsed.agentRuns.length).toBe(1);
      expect(parsed.agentRuns[0].id).toBe('run_export_test');
    });

    it('imports and merges agent runs accurately without losing existing unique runs', () => {
      // Existing run in storage
      const existingRun: AgentRunRecord = {
        id: 'run_existing_01',
        goal: 'golden-path',
        title: 'Existing Golden Path',
        timestamp: '2026-08-24T01:00:00.000Z',
        durationMs: 6500,
        status: 'passed',
        currentState: 'COMPLETED',
        totalSteps: 8,
        passedSteps: 8,
        failedSteps: 0,
        steps: [],
        anomalies: [],
      };
      saveAgentRun(existingRun);

      // Incoming payload with new run and updated existing run
      const incomingPayload = JSON.stringify({
        version: '1.0',
        exportedAt: new Date().toISOString(),
        notes: [],
        featureTestStatuses: { 'FT-AGENT-01': 'passed' },
        agentRuns: [
          {
            id: 'run_existing_01',
            goal: 'golden-path',
            title: 'Updated Golden Path Run',
            timestamp: '2026-08-24T01:00:00.000Z',
            durationMs: 7000,
            status: 'passed',
            currentState: 'COMPLETED',
            totalSteps: 8,
            passedSteps: 8,
            failedSteps: 0,
            steps: [],
            anomalies: [],
          },
          {
            id: 'run_incoming_02',
            goal: 'chaos-fuzzing',
            title: 'Incoming Chaos Run',
            timestamp: '2026-08-24T02:00:00.000Z',
            durationMs: 1500,
            status: 'passed',
            currentState: 'COMPLETED',
            totalSteps: 5,
            passedSteps: 5,
            failedSteps: 0,
            steps: [],
            anomalies: [],
          },
        ],
      });

      const res = importDevDataJson(incomingPayload);
      expect(res.success).toBe(true);

      const allRuns = getAgentRuns();
      expect(allRuns.length).toBe(2);

      const run1 = getAgentRunById('run_existing_01');
      expect(run1?.title).toBe('Updated Golden Path Run');
      expect(run1?.durationMs).toBe(7000);

      const run2 = getAgentRunById('run_incoming_02');
      expect(run2?.title).toBe('Incoming Chaos Run');
    });

    it('safely bounds agent runs to maximum 50 records to prevent memory/storage overflow', () => {
      // Generate 60 runs
      for (let i = 1; i <= 60; i++) {
        saveAgentRun({
          id: `run_bounded_${i}`,
          goal: 'route-audit',
          title: `Route Audit #${i}`,
          timestamp: new Date().toISOString(),
          durationMs: 500,
          status: 'passed',
          currentState: 'COMPLETED',
          totalSteps: 12,
          passedSteps: 12,
          failedSteps: 0,
          steps: [],
          anomalies: [],
        });
      }

      const runs = getAgentRuns();
      expect(runs.length).toBe(50);
      // Most recent should be at the front
      expect(runs[0].id).toBe('run_bounded_60');
    });

    it('rejects invalid, malformed, or empty JSON import payloads gracefully', () => {
      expect(importDevDataJson('').success).toBe(false);
      expect(importDevDataJson('   ').success).toBe(false);
      expect(importDevDataJson('{ invalid json').success).toBe(false);
      expect(importDevDataJson('12345').success).toBe(false);
      expect(importDevDataJson('true').success).toBe(false);
    });
  });

  // -------------------------------------------------------------
  // Test 5: Feature Matrix Execution & Verification of FT-AGENT-01
  // -------------------------------------------------------------
  describe('5. Feature Matrix Registration & Compliance of FT-AGENT-01', () => {
    it('verifies FT-AGENT-01 registration adheres strictly to AGENTS.md rules', () => {
      const tc = getFeatureTestCaseById('FT-AGENT-01');
      expect(tc).toBeDefined();

      // Rule: Unique id
      expect(tc?.id).toBe('FT-AGENT-01');

      // Rule: Clear title & description
      expect(tc?.title).toBe('Autonomous Browser Test Agent & E2E Suite');
      expect(tc?.description).toContain('autonomous browser test agent');

      // Rule: Category must be dev_workbench
      expect(tc?.category).toBe('dev_workbench');

      // Rule: Target route & component
      expect(tc?.targetRoute).toBe('/dev');
      expect(tc?.targetComponent).toBe('DevWorkbench');

      // Rule: State preset
      expect(tc?.statePreset).toEqual({ activeTab: 'test-agent' });

      // Rule: Interactive steps
      expect(tc?.interactiveSteps.length).toBe(4);
      expect(tc?.interactiveSteps[0].instruction).toContain('Test Agent');
      expect(tc?.interactiveSteps[1].instruction).toContain('Run Scenario');
      expect(tc?.interactiveSteps[2].instruction).toContain('Simulate Anomaly');
      expect(tc?.interactiveSteps[3].instruction).toContain('npm run test:agent');

      // Rule: Acceptance criteria
      expect(tc?.acceptanceCriteria.length).toBe(5);
      const acIds = tc?.acceptanceCriteria.map((ac) => ac.id);
      expect(acIds).toEqual([
        'AC-AGENT-01',
        'AC-AGENT-02',
        'AC-AGENT-03',
        'AC-AGENT-04',
        'AC-AGENT-05',
      ]);
      expect(tc?.acceptanceCriteria.every((ac) => ac.completed)).toBe(true);
      expect(tc?.status).toBe('passed');
    });

    it('confirms FT-AGENT-01 is included in getAllFeatureTestCases list', () => {
      const allCases = getAllFeatureTestCases();
      const found = allCases.find((c) => c.id === 'FT-AGENT-01');
      expect(found).toBeDefined();
    });
  });
});
