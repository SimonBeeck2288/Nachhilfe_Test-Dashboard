import type {
  DevBackupData,
  DevNote,
  DevNoteCategory,
  DevNotePriority,
  DevNoteStatus,
  FeatureTestStatus,
  AgentRunRecord,
  AgentAnomaly,
} from '../types/dev';

export const DEV_NOTES_STORAGE_KEY = 'nachhilfe_dev_notes_v1';
export const DEV_FEATURE_TESTS_STORAGE_KEY = 'nachhilfe_dev_feature_tests_v1';
export const DEV_AGENT_RUNS_STORAGE_KEY = 'nachhilfe_dev_agent_runs_v1';

let memoryDevNotes: DevNote[] = [];
let memoryFeatureStatuses: Record<string, FeatureTestStatus> = {};
let memoryAgentRuns: AgentRunRecord[] = [];

export const isStorageAvailable = (storage?: Storage | null): boolean => {
  if (!storage) return false;
  try {
    const testKey = '__dev_storage_test__';
    storage.setItem(testKey, testKey);
    storage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
};

const getStorage = (): Storage | null => {
  try {
    if (typeof window !== 'undefined' && isStorageAvailable(window.localStorage)) {
      return window.localStorage;
    }
    if (typeof localStorage !== 'undefined' && isStorageAvailable(localStorage)) {
      return localStorage;
    }
  } catch {
    // Ignore storage errors in headless/restricted environments
  }
  return null;
};

export const getDevNotes = (): DevNote[] => {
  const storage = getStorage();
  if (!storage) {
    return [...memoryDevNotes];
  }

  try {
    const data = storage.getItem(DEV_NOTES_STORAGE_KEY);
    if (!data) {
      memoryDevNotes = [];
      return [];
    }
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      memoryDevNotes = [];
      return [];
    }

    const notes: DevNote[] = parsed.map((item: Partial<DevNote>) => ({
      id: item.id || `dev_note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: item.title || 'Untitled Note',
      description: item.description || '',
      category: (item.category as DevNoteCategory) || 'general',
      priority: (item.priority as DevNotePriority) || 'medium',
      status: (item.status as DevNoteStatus) || 'open',
      createdAt: item.createdAt || new Date().toISOString(),
      updatedAt: item.updatedAt || new Date().toISOString(),
      route: item.route || '/',
      component: item.component,
      domSelector: item.domSelector,
      snapshotDataUrl: item.snapshotDataUrl,
      questionMetadata: item.questionMetadata,
      context: item.context,
    }));

    memoryDevNotes = [...notes];
    return notes;
  } catch (error) {
    console.error('Failed to read dev notes from storage:', error);
    return [...memoryDevNotes];
  }
};

export const getDevNoteById = (id: string): DevNote | null => {
  const notes = getDevNotes();
  return notes.find((n) => n.id === id) || null;
};

export const saveDevNote = (
  noteData: Omit<DevNote, 'id' | 'createdAt' | 'updatedAt'> & {
    id?: string;
    createdAt?: string;
    updatedAt?: string;
  }
): DevNote => {
  const notes = getDevNotes();
  const now = new Date().toISOString();

  const newNote: DevNote = {
    id: noteData.id || `dev_note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    title: noteData.title || 'Untitled Note',
    description: noteData.description || '',
    category: noteData.category || 'general',
    priority: noteData.priority || 'medium',
    status: noteData.status || 'open',
    createdAt: noteData.createdAt || now,
    updatedAt: noteData.updatedAt || now,
    route: noteData.route || '/',
    component: noteData.component,
    domSelector: noteData.domSelector,
    snapshotDataUrl: noteData.snapshotDataUrl,
    questionMetadata: noteData.questionMetadata,
    context: noteData.context,
  };

  const existingIndex = notes.findIndex((n) => n.id === newNote.id);
  if (existingIndex !== -1) {
    notes[existingIndex] = {
      ...newNote,
      updatedAt: now,
    };
  } else {
    // New notes placed at beginning
    notes.unshift(newNote);
  }

  memoryDevNotes = [...notes];
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DEV_NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch (error) {
      console.error('Failed to save dev note to storage:', error);
    }
  }

  return existingIndex !== -1 ? notes[existingIndex] : newNote;
};

export const updateDevNote = (id: string, updates: Partial<DevNote>): DevNote | null => {
  const notes = getDevNotes();
  const index = notes.findIndex((n) => n.id === id);
  if (index === -1) {
    return null;
  }

  const current = notes[index];
  const updatedNote: DevNote = {
    ...current,
    ...updates,
    id: current.id, // Immutable ID
    createdAt: current.createdAt, // Immutable creation timestamp
    updatedAt: new Date().toISOString(),
  };

  notes[index] = updatedNote;
  memoryDevNotes = [...notes];
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DEV_NOTES_STORAGE_KEY, JSON.stringify(notes));
    } catch (error) {
      console.error('Failed to update dev note in storage:', error);
    }
  }

  return updatedNote;
};

export const deleteDevNote = (id: string): boolean => {
  const notes = getDevNotes();
  const filtered = notes.filter((n) => n.id !== id);
  if (filtered.length === notes.length) {
    return false;
  }

  memoryDevNotes = [...filtered];
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DEV_NOTES_STORAGE_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Failed to delete dev note from storage:', error);
    }
  }

  return true;
};

export const clearDevNotes = (): void => {
  memoryDevNotes = [];
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(DEV_NOTES_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear dev notes storage:', error);
    }
  }
};

export const getFeatureTestStatuses = (): Record<string, FeatureTestStatus> => {
  const storage = getStorage();
  if (!storage) {
    return { ...memoryFeatureStatuses };
  }

  try {
    const data = storage.getItem(DEV_FEATURE_TESTS_STORAGE_KEY);
    if (!data) {
      memoryFeatureStatuses = {};
      return {};
    }
    const parsed = JSON.parse(data);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      memoryFeatureStatuses = {};
      return {};
    }
    memoryFeatureStatuses = { ...parsed };
    return { ...parsed };
  } catch (error) {
    console.error('Failed to read feature test statuses from storage:', error);
    return { ...memoryFeatureStatuses };
  }
};

export const getFeatureTestStatus = (testCaseId: string): FeatureTestStatus => {
  const statuses = getFeatureTestStatuses();
  return statuses[testCaseId] || 'untested';
};

export const saveFeatureTestStatus = (testCaseId: string, status: FeatureTestStatus): void => {
  const statuses = getFeatureTestStatuses();
  statuses[testCaseId] = status;
  memoryFeatureStatuses = { ...statuses };

  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DEV_FEATURE_TESTS_STORAGE_KEY, JSON.stringify(statuses));
    } catch (error) {
      console.error('Failed to save feature test status to storage:', error);
    }
  }
};

export const clearFeatureTestStatuses = (): void => {
  memoryFeatureStatuses = {};
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(DEV_FEATURE_TESTS_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear feature test statuses storage:', error);
    }
  }
};

export const getAgentRuns = (): AgentRunRecord[] => {
  const storage = getStorage();
  if (!storage) {
    return [...memoryAgentRuns];
  }

  try {
    const data = storage.getItem(DEV_AGENT_RUNS_STORAGE_KEY);
    if (!data) {
      memoryAgentRuns = [];
      return [];
    }
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      memoryAgentRuns = [];
      return [];
    }
    memoryAgentRuns = [...parsed];
    return parsed;
  } catch (error) {
    console.error('Failed to read agent runs from storage:', error);
    return [...memoryAgentRuns];
  }
};

export const getAgentRunById = (id: string): AgentRunRecord | null => {
  const runs = getAgentRuns();
  return runs.find((r) => r.id === id) || null;
};

export const saveAgentRun = (run: AgentRunRecord): AgentRunRecord => {
  const runs = getAgentRuns();
  const index = runs.findIndex((r) => r.id === run.id);

  if (index !== -1) {
    runs[index] = run;
  } else {
    runs.unshift(run);
  }

  // Keep last 50 runs to prevent unbounded storage growth
  const boundedRuns = runs.slice(0, 50);
  memoryAgentRuns = [...boundedRuns];

  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DEV_AGENT_RUNS_STORAGE_KEY, JSON.stringify(boundedRuns));
    } catch (error) {
      console.error('Failed to save agent run to storage:', error);
    }
  }

  return run;
};

export const deleteAgentRun = (id: string): boolean => {
  const runs = getAgentRuns();
  const filtered = runs.filter((r) => r.id !== id);
  if (filtered.length === runs.length) {
    return false;
  }

  memoryAgentRuns = [...filtered];
  const storage = getStorage();
  if (storage) {
    try {
      storage.setItem(DEV_AGENT_RUNS_STORAGE_KEY, JSON.stringify(filtered));
    } catch (error) {
      console.error('Failed to delete agent run from storage:', error);
    }
  }

  return true;
};

export const clearAgentRuns = (): void => {
  memoryAgentRuns = [];
  const storage = getStorage();
  if (storage) {
    try {
      storage.removeItem(DEV_AGENT_RUNS_STORAGE_KEY);
    } catch (error) {
      console.error('Failed to clear agent runs storage:', error);
    }
  }
};

export const syncAgentAnomalyToDevNote = (
  anomaly: AgentAnomaly,
  runTitle?: string
): DevNote => {
  const noteTitle = `[Autonomous Agent] ${anomaly.type}: ${anomaly.message.slice(0, 60)}`;
  const noteDesc = `### Autonomous Test Agent Anomaly Report\n- **Type:** \`${anomaly.type}\`\n- **Scenario:** ${runTitle || 'Automated Run'}\n- **Route:** \`${anomaly.route}\`\n- **Timestamp:** ${anomaly.timestamp}\n\n**Error Details:**\n\`\`\`\n${anomaly.message}\n${anomaly.stack ? `\nStack Trace:\n${anomaly.stack}` : ''}\n\`\`\``;

  const savedNote = saveDevNote({
    title: noteTitle,
    description: noteDesc,
    category: 'bug',
    priority: anomaly.type === 'page_error' ? 'critical' : 'high',
    status: 'open',
    route: anomaly.route || '/',
    component: anomaly.component || 'TestAgentTab',
    domSelector: anomaly.domSelector,
    context: {
      studentName: 'Autonomous Test Agent',
    },
  });

  anomaly.syncedToDevNotes = true;
  anomaly.devNoteId = savedNote.id;

  return savedNote;
};

export const exportDevDataJson = (): string => {
  const backup: DevBackupData = {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    notes: getDevNotes(),
    featureTestStatuses: getFeatureTestStatuses(),
    agentRuns: getAgentRuns(),
  };
  return JSON.stringify(backup, null, 2);
};

export const importDevDataJson = (
  jsonString: string
): { success: boolean; notesCount: number; error?: string } => {
  if (!jsonString || typeof jsonString !== 'string' || !jsonString.trim()) {
    return { success: false, notesCount: 0, error: 'Empty JSON payload' };
  }

  try {
    const parsed = JSON.parse(jsonString);
    let importedNotes: DevNote[] = [];
    let importedStatuses: Record<string, FeatureTestStatus> | undefined;
    let importedRuns: AgentRunRecord[] | undefined;

    if (Array.isArray(parsed)) {
      importedNotes = parsed;
    } else if (typeof parsed === 'object' && parsed !== null) {
      if (Array.isArray(parsed.notes)) {
        importedNotes = parsed.notes;
      } else if ('notes' in parsed) {
        return { success: false, notesCount: 0, error: 'Invalid notes array format in import data' };
      }
      if (parsed.featureTestStatuses && typeof parsed.featureTestStatuses === 'object' && !Array.isArray(parsed.featureTestStatuses)) {
        importedStatuses = parsed.featureTestStatuses;
      }
      if (Array.isArray(parsed.agentRuns)) {
        importedRuns = parsed.agentRuns;
      }
      if (!Array.isArray(parsed.notes) && !importedStatuses && !importedRuns) {
        return { success: false, notesCount: 0, error: 'No notes array found in import data' };
      }
    } else {
      return { success: false, notesCount: 0, error: 'Invalid JSON data format: expected object or array' };
    }

    // Merge or insert notes
    const currentNotes = getDevNotes();
    const notesMap = new Map<string, DevNote>();
    for (const note of currentNotes) {
      notesMap.set(note.id, note);
    }

    let addedOrUpdatedCount = 0;
    for (const raw of importedNotes) {
      if (!raw || typeof raw !== 'object') continue;
      const note: DevNote = {
        id: raw.id || `dev_note_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        title: raw.title || 'Untitled Note',
        description: raw.description || '',
        category: (raw.category as DevNoteCategory) || 'general',
        priority: (raw.priority as DevNotePriority) || 'medium',
        status: (raw.status as DevNoteStatus) || 'open',
        createdAt: raw.createdAt || new Date().toISOString(),
        updatedAt: raw.updatedAt || new Date().toISOString(),
        route: raw.route || '/',
        component: raw.component,
        domSelector: raw.domSelector,
        snapshotDataUrl: raw.snapshotDataUrl,
        questionMetadata: raw.questionMetadata,
        context: raw.context,
      };
      notesMap.set(note.id, note);
      addedOrUpdatedCount++;
    }

    const mergedNotes = Array.from(notesMap.values());
    memoryDevNotes = [...mergedNotes];
    const storage = getStorage();
    if (storage) {
      storage.setItem(DEV_NOTES_STORAGE_KEY, JSON.stringify(mergedNotes));
    }

    // Merge feature statuses if present
    if (importedStatuses) {
      const currentStatuses = getFeatureTestStatuses();
      const mergedStatuses = { ...currentStatuses, ...importedStatuses };
      memoryFeatureStatuses = { ...mergedStatuses };
      if (storage) {
        storage.setItem(DEV_FEATURE_TESTS_STORAGE_KEY, JSON.stringify(mergedStatuses));
      }
    }

    // Merge agent runs if present
    if (importedRuns && importedRuns.length > 0) {
      const currentRuns = getAgentRuns();
      const runMap = new Map<string, AgentRunRecord>();
      for (const run of currentRuns) {
        runMap.set(run.id, run);
      }
      for (const run of importedRuns) {
        if (run && run.id) {
          runMap.set(run.id, run);
        }
      }
      const mergedRuns = Array.from(runMap.values()).slice(0, 50);
      memoryAgentRuns = [...mergedRuns];
      if (storage) {
        storage.setItem(DEV_AGENT_RUNS_STORAGE_KEY, JSON.stringify(mergedRuns));
      }
    }

    return { success: true, notesCount: addedOrUpdatedCount };
  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : 'Unknown JSON parse error';
    return { success: false, notesCount: 0, error: `JSON Parse error: ${errorMsg}` };
  }
};

