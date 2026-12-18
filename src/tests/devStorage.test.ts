import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearDevNotes,
  clearFeatureTestStatuses,
  deleteDevNote,
  DEV_FEATURE_TESTS_STORAGE_KEY,
  DEV_NOTES_STORAGE_KEY,
  exportDevDataJson,
  getDevNoteById,
  getDevNotes,
  getFeatureTestStatus,
  getFeatureTestStatuses,
  importDevDataJson,
  isStorageAvailable,
  saveDevNote,
  saveFeatureTestStatus,
  updateDevNote,
} from '../utils/devStorage';
import type { DevNote } from '../types/dev';

const isStorageWorking = (storage: unknown): boolean => {
  if (!storage || typeof storage !== 'object') return false;
  try {
    const testKey = '__test__';
    (storage as Storage).setItem(testKey, testKey);
    (storage as Storage).removeItem(testKey);
    return true;
  } catch {
    return false;
  }
};

if (!isStorageWorking(globalThis.localStorage)) {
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
  (globalThis as Record<string, unknown>).localStorage = mockStorage;
  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).localStorage = mockStorage;
  }
}

describe('devStorage Utility Suite', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.clear === 'function') {
      localStorage.clear();
    }
    clearDevNotes();
    clearFeatureTestStatuses();
  });

  describe('isStorageAvailable', () => {
    it('returns true when storage setItem and removeItem succeed', () => {
      const mockStorage = {
        setItem: vi.fn(),
        removeItem: vi.fn(),
        getItem: vi.fn(),
        clear: vi.fn(),
        key: vi.fn(),
        length: 0,
      } as unknown as Storage;

      expect(isStorageAvailable(mockStorage)).toBe(true);
      expect(mockStorage.setItem).toHaveBeenCalled();
      expect(mockStorage.removeItem).toHaveBeenCalled();
    });

    it('returns false when storage is null or throws an error', () => {
      expect(isStorageAvailable(null)).toBe(false);
      expect(isStorageAvailable(undefined)).toBe(false);

      const faultyStorage = {
        setItem: () => {
          throw new Error('QuotaExceededError');
        },
      } as unknown as Storage;

      expect(isStorageAvailable(faultyStorage)).toBe(false);
    });
  });

  describe('Dev Notes CRUD Operations', () => {
    it('returns empty array when no notes exist', () => {
      const notes = getDevNotes();
      expect(notes).toEqual([]);
    });

    it('saves a new note with default fields, auto-generated id and timestamps', () => {
      const created = saveDevNote({
        title: 'Broken Layout on Mobile',
        description: 'Sidebar overflows viewport',
        category: 'bug',
        priority: 'high',
        status: 'open',
        route: '/dashboard',
      });

      expect(created.id).toBeDefined();
      expect(created.id).toContain('dev_note_');
      expect(created.title).toBe('Broken Layout on Mobile');
      expect(created.description).toBe('Sidebar overflows viewport');
      expect(created.category).toBe('bug');
      expect(created.priority).toBe('high');
      expect(created.status).toBe('open');
      expect(created.route).toBe('/dashboard');
      expect(created.createdAt).toBeDefined();
      expect(created.updatedAt).toBeDefined();

      const notes = getDevNotes();
      expect(notes.length).toBe(1);
      expect(notes[0].id).toBe(created.id);
    });

    it('saves a note with custom id and optional fields', () => {
      const customNote = saveDevNote({
        id: 'custom_id_123',
        title: 'Question Formula Typos',
        description: 'Exponent is missing in question Q42',
        category: 'question_content',
        priority: 'critical',
        status: 'in_progress',
        route: '/math',
        component: 'QuestionRenderer',
        domSelector: '.math-formula-box',
        snapshotDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        questionMetadata: {
          questionId: 'math_q42',
          subject: 'math',
          topic: 'Potenzen',
          level: 4,
          questionText: 'Berechne 2^3',
          correctAnswer: '8',
        },
        context: {
          studentName: 'Max Mustermann',
          viewport: { width: 1280, height: 720 },
          userAgent: 'Mozilla/5.0 Vitest Test Environment',
        },
      });

      expect(customNote.id).toBe('custom_id_123');
      expect(customNote.component).toBe('QuestionRenderer');
      expect(customNote.domSelector).toBe('.math-formula-box');
      expect(customNote.questionMetadata?.questionId).toBe('math_q42');
      expect(customNote.context?.studentName).toBe('Max Mustermann');

      const retrieved = getDevNoteById('custom_id_123');
      expect(retrieved).not.toBeNull();
      expect(retrieved?.title).toBe('Question Formula Typos');
    });

    it('retrieves note by id and returns null if not found', () => {
      expect(getDevNoteById('non_existent_id')).toBeNull();

      const note = saveDevNote({
        title: 'Sample Note',
        description: 'Testing lookup',
        category: 'general',
        priority: 'low',
        status: 'open',
        route: '/lab',
      });

      expect(getDevNoteById(note.id)).toEqual(note);
    });

    it('updates an existing note and preserves immutable id and createdAt', async () => {
      const initial = saveDevNote({
        title: 'Initial Title',
        description: 'Initial Desc',
        category: 'feature',
        priority: 'medium',
        status: 'open',
        route: '/practice',
      });

      // Small delay to ensure timestamp difference
      await new Promise((resolve) => setTimeout(resolve, 5));

      const updated = updateDevNote(initial.id, {
        title: 'Updated Title',
        status: 'resolved',
        priority: 'low',
      });

      expect(updated).not.toBeNull();
      expect(updated?.id).toBe(initial.id);
      expect(updated?.createdAt).toBe(initial.createdAt);
      expect(updated?.title).toBe('Updated Title');
      expect(updated?.status).toBe('resolved');
      expect(updated?.priority).toBe('low');
      expect(updated?.description).toBe('Initial Desc');
      expect(updated?.updatedAt).not.toBe(initial.updatedAt);

      // Updating non-existent note returns null
      const nonExistentUpdate = updateDevNote('invalid_id_999', { title: 'Test' });
      expect(nonExistentUpdate).toBeNull();
    });

    it('deletes a note by id', () => {
      const note1 = saveDevNote({
        title: 'Note 1',
        description: 'Desc 1',
        category: 'ux',
        priority: 'low',
        status: 'open',
        route: '/dashboard',
      });
      const note2 = saveDevNote({
        title: 'Note 2',
        description: 'Desc 2',
        category: 'performance',
        priority: 'high',
        status: 'open',
        route: '/math',
      });

      expect(getDevNotes().length).toBe(2);

      const deleted = deleteDevNote(note1.id);
      expect(deleted).toBe(true);
      expect(getDevNotes().length).toBe(1);
      expect(getDevNoteById(note1.id)).toBeNull();
      expect(getDevNoteById(note2.id)).not.toBeNull();

      // Deleting again or invalid id returns false
      expect(deleteDevNote('unknown_id')).toBe(false);
    });

    it('clears all dev notes', () => {
      saveDevNote({
        title: 'Note A',
        description: 'A',
        category: 'general',
        priority: 'low',
        status: 'open',
        route: '/',
      });
      saveDevNote({
        title: 'Note B',
        description: 'B',
        category: 'general',
        priority: 'low',
        status: 'open',
        route: '/',
      });

      expect(getDevNotes().length).toBe(2);
      clearDevNotes();
      expect(getDevNotes()).toEqual([]);
      expect(localStorage.getItem(DEV_NOTES_STORAGE_KEY)).toBeNull();
    });

    it('handles corrupted localStorage JSON data gracefully', () => {
      localStorage.setItem(DEV_NOTES_STORAGE_KEY, '{ invalid json');
      const notes = getDevNotes();
      expect(Array.isArray(notes)).toBe(true);
    });
  });

  describe('Feature Test Case Status Persistence', () => {
    it('returns empty object initially', () => {
      const statuses = getFeatureTestStatuses();
      expect(statuses).toEqual({});
    });

    it('returns "untested" for unknown test case IDs', () => {
      expect(getFeatureTestStatus('FT-UNKNOWN-99')).toBe('untested');
    });

    it('saves and updates test case statuses', () => {
      saveFeatureTestStatus('FT-ND-01', 'passed');
      saveFeatureTestStatus('FT-AB-01', 'failed');

      expect(getFeatureTestStatus('FT-ND-01')).toBe('passed');
      expect(getFeatureTestStatus('FT-AB-01')).toBe('failed');

      const allStatuses = getFeatureTestStatuses();
      expect(allStatuses['FT-ND-01']).toBe('passed');
      expect(allStatuses['FT-AB-01']).toBe('failed');

      // Update status
      saveFeatureTestStatus('FT-AB-01', 'needs_revision');
      expect(getFeatureTestStatus('FT-AB-01')).toBe('needs_revision');
    });

    it('clears all feature test statuses', () => {
      saveFeatureTestStatus('FT-LAB-01', 'passed');
      clearFeatureTestStatuses();

      expect(getFeatureTestStatuses()).toEqual({});
      expect(getFeatureTestStatus('FT-LAB-01')).toBe('untested');
      expect(localStorage.getItem(DEV_FEATURE_TESTS_STORAGE_KEY)).toBeNull();
    });
  });

  describe('Backup Export & Import', () => {
    it('exports notes and feature statuses as structured JSON', () => {
      saveDevNote({
        id: 'export_note_1',
        title: 'Export Test Note',
        description: 'Testing export functionality',
        category: 'bug',
        priority: 'high',
        status: 'open',
        route: '/practice',
      });
      saveFeatureTestStatus('FT-PRAC-01', 'passed');

      const jsonStr = exportDevDataJson();
      expect(typeof jsonStr).toBe('string');

      const parsed = JSON.parse(jsonStr);
      expect(parsed.version).toBe('1.0');
      expect(parsed.exportedAt).toBeDefined();
      expect(Array.isArray(parsed.notes)).toBe(true);
      expect(parsed.notes.length).toBe(1);
      expect(parsed.notes[0].id).toBe('export_note_1');
      expect(parsed.featureTestStatuses['FT-PRAC-01']).toBe('passed');
    });

    it('imports backup JSON object and merges notes and feature statuses', () => {
      const backupPayload = {
        version: '1.0',
        exportedAt: '2026-08-23T12:00:00.000Z',
        notes: [
          {
            id: 'imported_note_1',
            title: 'Imported Note 1',
            description: 'Import test desc',
            category: 'feature',
            priority: 'medium',
            status: 'open',
            route: '/dev',
          },
        ] as DevNote[],
        featureTestStatuses: {
          'FT-DEV-01': 'passed',
        },
      };

      const result = importDevDataJson(JSON.stringify(backupPayload));
      expect(result.success).toBe(true);
      expect(result.notesCount).toBe(1);

      const imported = getDevNoteById('imported_note_1');
      expect(imported).not.toBeNull();
      expect(imported?.title).toBe('Imported Note 1');
      expect(getFeatureTestStatus('FT-DEV-01')).toBe('passed');
    });

    it('imports array of notes directly', () => {
      const notesArray = [
        {
          id: 'arr_note_1',
          title: 'Array Note 1',
          description: 'From raw array import',
          category: 'ux',
          priority: 'low',
          status: 'resolved',
          route: '/lab',
        },
      ];

      const result = importDevDataJson(JSON.stringify(notesArray));
      expect(result.success).toBe(true);
      expect(result.notesCount).toBe(1);
      expect(getDevNoteById('arr_note_1')?.title).toBe('Array Note 1');
    });

    it('handles invalid or empty JSON imports with descriptive errors', () => {
      expect(importDevDataJson('')).toEqual({
        success: false,
        notesCount: 0,
        error: 'Empty JSON payload',
      });

      expect(importDevDataJson('   ')).toEqual({
        success: false,
        notesCount: 0,
        error: 'Empty JSON payload',
      });

      const invalidJson = importDevDataJson('not a json string');
      expect(invalidJson.success).toBe(false);
      expect(invalidJson.error).toContain('JSON Parse error');

      const nonObjectPayload = importDevDataJson('"hello"');
      expect(nonObjectPayload.success).toBe(false);
      expect(nonObjectPayload.error).toContain('Invalid JSON data format: expected object or array');

      const missingNotesPayload = importDevDataJson(JSON.stringify({ someKey: 123 }));
      expect(missingNotesPayload.success).toBe(false);
      expect(missingNotesPayload.error).toContain('No notes array found in import data');
    });
  });
});
