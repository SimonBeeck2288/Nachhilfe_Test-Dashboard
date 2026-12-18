import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  getAgentRuns,
  getAgentRunById,
  saveAgentRun,
  deleteAgentRun,
  clearAgentRuns,
  syncAgentAnomalyToDevNote,
  exportDevDataJson,
  importDevDataJson,
  getDevNotes,
  clearDevNotes,
  clearFeatureTestStatuses,
} from '../utils/devStorage';
import type { AgentRunRecord, AgentAnomaly } from '../types/dev';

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

describe('Test Agent Run Storage & Anomaly Sync Suite', () => {
  beforeEach(() => {
    mockStorage.clear();
    clearAgentRuns();
    clearDevNotes();
    clearFeatureTestStatuses();
  });

  afterEach(() => {
    mockStorage.clear();
  });

  it('saves and retrieves agent run records from storage', () => {
    const run: AgentRunRecord = {
      id: 'run_test_01',
      goal: 'golden-path',
      title: 'Golden Path Test Run',
      timestamp: new Date().toISOString(),
      durationMs: 4500,
      status: 'passed',
      currentState: 'COMPLETED',
      totalSteps: 8,
      passedSteps: 8,
      failedSteps: 0,
      steps: [
        {
          stepNumber: 1,
          action: 'Navigate to root',
          state: 'NAVIGATING',
          timestamp: new Date().toISOString(),
          durationMs: 200,
          route: '/',
          observation: 'Root clean',
          status: 'passed',
        },
      ],
      anomalies: [],
    };

    saveAgentRun(run);

    const retrieved = getAgentRuns();
    expect(retrieved.length).toBe(1);
    expect(retrieved[0].id).toBe('run_test_01');
    expect(retrieved[0].goal).toBe('golden-path');

    const byId = getAgentRunById('run_test_01');
    expect(byId).toBeDefined();
    expect(byId?.title).toBe('Golden Path Test Run');
  });

  it('updates existing agent run when saving identical ID', () => {
    const run: AgentRunRecord = {
      id: 'run_update_01',
      goal: 'route-audit',
      title: 'Route Audit',
      timestamp: new Date().toISOString(),
      durationMs: 1200,
      status: 'running',
      currentState: 'NAVIGATING',
      totalSteps: 12,
      passedSteps: 5,
      failedSteps: 0,
      steps: [],
      anomalies: [],
    };

    saveAgentRun(run);

    const updated: AgentRunRecord = {
      ...run,
      status: 'passed',
      currentState: 'COMPLETED',
      durationMs: 2500,
      passedSteps: 12,
    };

    saveAgentRun(updated);

    const retrieved = getAgentRuns();
    expect(retrieved.length).toBe(1);
    expect(retrieved[0].status).toBe('passed');
    expect(retrieved[0].durationMs).toBe(2500);
  });

  it('deletes an agent run record by ID', () => {
    saveAgentRun({
      id: 'run_to_delete',
      goal: 'chaos-fuzzing',
      title: 'Chaos Test',
      timestamp: new Date().toISOString(),
      durationMs: 800,
      status: 'passed',
      currentState: 'COMPLETED',
      totalSteps: 5,
      passedSteps: 5,
      failedSteps: 0,
      steps: [],
      anomalies: [],
    });

    expect(getAgentRuns().length).toBe(1);
    const deleted = deleteAgentRun('run_to_delete');
    expect(deleted).toBe(true);
    expect(getAgentRuns().length).toBe(0);

    const deletedAgain = deleteAgentRun('non_existent');
    expect(deletedAgain).toBe(false);
  });

  it('synchronizes an intercepted anomaly directly into Issue Hub DevNotes', () => {
    const anomaly: AgentAnomaly = {
      id: 'anom_unit_01',
      type: 'layout_anomaly',
      message: 'Container overflow on /practice',
      route: '/practice',
      timestamp: new Date().toISOString(),
      component: 'PracticeView',
      domSelector: '.worksheet-container',
      stack: 'Error: Overflow at checkBounds',
    };

    const savedNote = syncAgentAnomalyToDevNote(anomaly, 'Practice Worksheet Run');

    expect(savedNote).toBeDefined();
    expect(savedNote.title).toContain('[Autonomous Agent] layout_anomaly');
    expect(savedNote.route).toBe('/practice');
    expect(savedNote.category).toBe('bug');
    expect(anomaly.syncedToDevNotes).toBe(true);
    expect(anomaly.devNoteId).toBe(savedNote.id);

    const notesInStorage = getDevNotes();
    expect(notesInStorage.length).toBe(1);
    expect(notesInStorage[0].id).toBe(savedNote.id);
  });

  it('exports and imports agent run history within full dev data JSON payload', () => {
    const run: AgentRunRecord = {
      id: 'run_export_01',
      goal: 'storage-sync',
      title: 'Storage Sync Verification',
      timestamp: new Date().toISOString(),
      durationMs: 1500,
      status: 'passed',
      currentState: 'COMPLETED',
      totalSteps: 5,
      passedSteps: 5,
      failedSteps: 0,
      steps: [],
      anomalies: [],
    };

    saveAgentRun(run);

    const exportedJson = exportDevDataJson();
    expect(exportedJson).toContain('run_export_01');
    expect(exportedJson).toContain('storage-sync');

    clearAgentRuns();
    expect(getAgentRuns().length).toBe(0);

    const importResult = importDevDataJson(exportedJson);
    expect(importResult.success).toBe(true);

    const importedRuns = getAgentRuns();
    expect(importedRuns.length).toBe(1);
    expect(importedRuns[0].id).toBe('run_export_01');
  });
});
