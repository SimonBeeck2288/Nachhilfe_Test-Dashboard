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
import type { DevNote, FeatureTestStatus } from '../types/dev';

describe('devStorage Adversarial Stress & Hardening Harness', () => {
  beforeEach(() => {
    if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.clear === 'function') {
      localStorage.clear();
    }
    clearDevNotes();
    clearFeatureTestStatuses();
    vi.restoreAllMocks();
  });

  describe('Adversarial Test Suite 1: Storage In-Memory Fallback & Quota Resilience', () => {
    it('seamlessly operates purely in memory when storage is completely unavailable / throws on all operations', () => {
      // Mock faulty storage that throws on setItem and getItem
      const brokenStorage = {
        getItem: () => {
          throw new Error('SecurityError: Access denied');
        },
        setItem: () => {
          throw new Error('QuotaExceededError: LocalStorage limit reached');
        },
        removeItem: () => {
          throw new Error('SecurityError: Not permitted');
        },
        clear: () => {
          throw new Error('SecurityError: Not permitted');
        },
        key: () => null,
        length: 0,
      } as unknown as Storage;

      expect(isStorageAvailable(brokenStorage)).toBe(false);

      // Overwrite global localStorage with brokenStorage
      const originalStorage = globalThis.localStorage;
      (globalThis as Record<string, unknown>).localStorage = brokenStorage;

      try {
        // Saving a note should still succeed in-memory
        const note = saveDevNote({
          title: 'In-Memory Resilient Note',
          description: 'Testing survival when storage fails',
          category: 'bug',
          priority: 'high',
          status: 'open',
          route: '/dev',
        });

        expect(note.id).toBeDefined();
        expect(getDevNotes().length).toBe(1);
        expect(getDevNoteById(note.id)?.title).toBe('In-Memory Resilient Note');

        // Updating note in-memory
        const updated = updateDevNote(note.id, { title: 'Updated In-Memory' });
        expect(updated?.title).toBe('Updated In-Memory');
        expect(getDevNoteById(note.id)?.title).toBe('Updated In-Memory');

        // Feature test statuses in-memory
        saveFeatureTestStatus('FT-MEM-01', 'passed');
        expect(getFeatureTestStatus('FT-MEM-01')).toBe('passed');
        expect(getFeatureTestStatuses()['FT-MEM-01']).toBe('passed');

        // Export in-memory data
        const exported = exportDevDataJson();
        const parsed = JSON.parse(exported);
        expect(parsed.notes.length).toBe(1);
        expect(parsed.featureTestStatuses['FT-MEM-01']).toBe('passed');

        // Deleting note in-memory
        expect(deleteDevNote(note.id)).toBe(true);
        expect(getDevNotes().length).toBe(0);

        // Clear in-memory
        clearFeatureTestStatuses();
        expect(getFeatureTestStatuses()).toEqual({});
      } finally {
        (globalThis as Record<string, unknown>).localStorage = originalStorage;
      }
    });

    it('handles localStorage throwing on setItem when storage is marked unavailable', () => {
      // Mock storage where setItem throws (e.g. private browsing quota=0 or restricted sandbox)
      const zeroQuotaStorage = {
        getItem: () => null,
        setItem: () => {
          throw new DOMException('QuotaExceededError: Dom Storage quota exceeded', 'QuotaExceededError');
        },
        removeItem: () => {},
        clear: () => {},
        key: () => null,
        length: 0,
      } as unknown as Storage;

      expect(isStorageAvailable(zeroQuotaStorage)).toBe(false);

      const originalStorage = globalThis.localStorage;
      (globalThis as Record<string, unknown>).localStorage = zeroQuotaStorage;

      try {
        // Save note under zero-quota / unavailable storage
        const note = saveDevNote({
          title: 'Zero Quota Resilient Note',
          description: 'A'.repeat(2000),
          category: 'performance',
          priority: 'critical',
          status: 'open',
          route: '/math',
        });

        expect(note.id).toBeDefined();
        // Under unavailable storage, memory copy retains the note
        expect(getDevNotes().length).toBe(1);
        expect(getDevNotes()[0].description.length).toBe(2000);
      } finally {
        (globalThis as Record<string, unknown>).localStorage = originalStorage;
      }
    });
  });

  describe('Adversarial Test Suite 2: Corrupted JSON & Malformed Storage Payloads', () => {
    it('gracefully survives corrupted JSON in DEV_NOTES_STORAGE_KEY', () => {
      const corruptPayloads = [
        '{ truncated json',
        'undefined',
        'NaN',
        '<<<XML NOT JSON>>>',
        '{"id": "incomplete',
        '{"title": null, "description": }',
      ];

      for (const corrupt of corruptPayloads) {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(DEV_NOTES_STORAGE_KEY, corrupt);
        }
        const notes = getDevNotes();
        expect(Array.isArray(notes)).toBe(true);
        expect(notes.length).toBe(0);
      }
    });

    it('gracefully survives non-array JSON root in DEV_NOTES_STORAGE_KEY', () => {
      const nonArrayPayloads = [
        JSON.stringify(12345),
        JSON.stringify('a plain string'),
        JSON.stringify(true),
        JSON.stringify({ someKey: 'not an array' }),
      ];

      for (const payload of nonArrayPayloads) {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(DEV_NOTES_STORAGE_KEY, payload);
        }
        const notes = getDevNotes();
        expect(Array.isArray(notes)).toBe(true);
        expect(notes.length).toBe(0);
      }
    });

    it('handles arrays containing null, primitive, or malformed items in storage', () => {
      const mixedArray = [
        null,
        123,
        'string-item',
        false,
        { id: 'valid_1', title: 'Valid Note 1', category: 'bug' },
        { id: null, title: undefined, category: 'invalid_category' },
      ];

      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(DEV_NOTES_STORAGE_KEY, JSON.stringify(mixedArray));
      }

      const notes = getDevNotes();
      expect(Array.isArray(notes)).toBe(true);
    });

    it('gracefully survives corrupted or non-object JSON in DEV_FEATURE_TESTS_STORAGE_KEY', () => {
      const badFeaturePayloads = [
        '{ broken json',
        JSON.stringify([1, 2, 3]), // array instead of record object
        JSON.stringify('string'),
        JSON.stringify(42),
        JSON.stringify(null),
      ];

      for (const badPayload of badFeaturePayloads) {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(DEV_FEATURE_TESTS_STORAGE_KEY, badPayload);
        }
        const statuses = getFeatureTestStatuses();
        expect(typeof statuses).toBe('object');
        expect(statuses).not.toBeNull();
        expect(Array.isArray(statuses)).toBe(false);
        expect(getFeatureTestStatus('FT-ANY')).toBe('untested');
      }
    });
  });

  describe('Adversarial Test Suite 3: Adversarial JSON Import & Security Edge Cases', () => {
    it('rejects prototype pollution attempts in imported JSON without polluting Object.prototype', () => {
      const pollutionPayload = JSON.stringify({
        version: '1.0',
        exportedAt: new Date().toISOString(),
        notes: [
          {
            id: '__proto__',
            title: 'Prototype Injection Attempt',
            description: 'Trying to inject admin property',
            category: 'bug',
            priority: 'high',
            status: 'open',
            route: '/dev',
          },
        ],
        featureTestStatuses: {
          __proto__: 'passed',
          constructor: 'failed',
          isPolluted: 'true',
        },
      });

      const res = importDevDataJson(pollutionPayload);
      expect(res.success).toBe(true);

      // Verify Object.prototype is NOT polluted
      const cleanObj: Record<string, unknown> = {};
      expect(cleanObj.isPolluted).toBeUndefined();
      expect(cleanObj.admin).toBeUndefined();
      expect(({} as Record<string, unknown>)['isPolluted']).toBeUndefined();
    });

    it('rejects invalid JSON formats and reports informative error messages', () => {
      // Empty / whitespace
      expect(importDevDataJson('').success).toBe(false);
      expect(importDevDataJson('   \n\t').success).toBe(false);

      // Malformed JSON syntax
      const syntaxErr = importDevDataJson('{"notes": [ { id: "bad" } ]}');
      expect(syntaxErr.success).toBe(false);
      expect(syntaxErr.error).toContain('JSON Parse error');

      // Object without notes or featureTestStatuses
      const emptyObj = importDevDataJson(JSON.stringify({ randomField: 123 }));
      expect(emptyObj.success).toBe(false);
      expect(emptyObj.error).toContain('No notes array found in import data');

      // Object with notes field that is not an array
      const invalidNotesField = importDevDataJson(JSON.stringify({ notes: 'not an array' }));
      expect(invalidNotesField.success).toBe(false);
      expect(invalidNotesField.error).toContain('Invalid notes array format');

      // Primitive JSON values
      expect(importDevDataJson(JSON.stringify(12345)).success).toBe(false);
      expect(importDevDataJson(JSON.stringify(true)).success).toBe(false);
    });

    it('imports backup containing only featureTestStatuses without notes', () => {
      const statusOnlyBackup = JSON.stringify({
        version: '1.0',
        exportedAt: new Date().toISOString(),
        featureTestStatuses: {
          'FT-STATUS-ONLY-1': 'passed',
          'FT-STATUS-ONLY-2': 'needs_revision',
        },
      });

      const res = importDevDataJson(statusOnlyBackup);
      expect(res.success).toBe(true);
      expect(getFeatureTestStatus('FT-STATUS-ONLY-1')).toBe('passed');
      expect(getFeatureTestStatus('FT-STATUS-ONLY-2')).toBe('needs_revision');
    });

    it('handles imported notes with missing, null, or corrupted attributes by sanitizing defaults', () => {
      const messyImport = JSON.stringify([
        {
          // Completely empty note object
        },
        {
          id: 'partial_1',
          title: null,
          description: null,
          category: 'not_a_valid_category',
          priority: 'ultra_high',
          status: 'non_existent_status',
        },
      ]);

      const res = importDevDataJson(messyImport);
      expect(res.success).toBe(true);
      expect(res.notesCount).toBe(2);

      const notes = getDevNotes();
      expect(notes.length).toBe(2);

      const partial = getDevNoteById('partial_1');
      expect(partial).not.toBeNull();
      expect(partial?.title).toBe('Untitled Note');
      expect(partial?.description).toBe('');
      expect(partial?.category).toBe('not_a_valid_category');
      expect(partial?.priority).toBe('ultra_high');
      expect(partial?.status).toBe('non_existent_status');
      expect(partial?.route).toBe('/');
      expect(partial?.createdAt).toBeDefined();
    });

    it('handles merging and deduplication when importing duplicate note IDs', () => {
      saveDevNote({
        id: 'dup_note_1',
        title: 'Original Title',
        description: 'Original Desc',
        category: 'general',
        priority: 'low',
        status: 'open',
        route: '/lab',
      });

      const importPayload = JSON.stringify([
        {
          id: 'dup_note_1',
          title: 'Overwritten Import Title',
          description: 'Updated from import',
          category: 'feature',
          priority: 'high',
          status: 'resolved',
          route: '/lab',
        },
        {
          id: 'brand_new_note',
          title: 'Brand New Note',
          description: 'New',
          category: 'ux',
          priority: 'medium',
          status: 'open',
          route: '/dev',
        },
      ]);

      const res = importDevDataJson(importPayload);
      expect(res.success).toBe(true);
      expect(getDevNotes().length).toBe(2);

      const overwritten = getDevNoteById('dup_note_1');
      expect(overwritten?.title).toBe('Overwritten Import Title');
      expect(overwritten?.status).toBe('resolved');
    });
  });

  describe('Adversarial Test Suite 4: High-Volume CRUD & Sequential Stress Harness', () => {
    it('executes 100 sequential note creations, updates, queries, and deletions without data corruption', () => {
      const TOTAL_NOTES = 100;
      const createdIds: string[] = [];

      // 1. Creation Stress
      for (let i = 0; i < TOTAL_NOTES; i++) {
        const note = saveDevNote({
          id: `stress_note_${i}`,
          title: `Stress Test Note #${i}`,
          description: `Description for note #${i} with payload data ${(i * 37) % 100}`,
          category: (['bug', 'feature', 'ux', 'question_content', 'performance', 'general'] as const)[i % 6],
          priority: (['low', 'medium', 'high', 'critical'] as const)[i % 4],
          status: 'open',
          route: i % 2 === 0 ? '/math' : '/english',
          component: `Component_${i % 10}`,
        });
        createdIds.push(note.id);
      }

      expect(getDevNotes().length).toBe(TOTAL_NOTES);

      // 2. Query Stress
      for (let i = 0; i < TOTAL_NOTES; i++) {
        const note = getDevNoteById(`stress_note_${i}`);
        expect(note).not.toBeNull();
        expect(note?.title).toBe(`Stress Test Note #${i}`);
      }

      // 3. Update Stress (modify every even-indexed note)
      for (let i = 0; i < TOTAL_NOTES; i += 2) {
        const updated = updateDevNote(`stress_note_${i}`, {
          title: `UPDATED Note #${i}`,
          status: 'resolved',
          priority: 'critical',
        });
        expect(updated).not.toBeNull();
        expect(updated?.title).toBe(`UPDATED Note #${i}`);
        expect(updated?.status).toBe('resolved');
      }

      // Verify updates persisted
      const allNotes = getDevNotes();
      expect(allNotes.length).toBe(TOTAL_NOTES);
      expect(getDevNoteById('stress_note_0')?.status).toBe('resolved');
      expect(getDevNoteById('stress_note_1')?.status).toBe('open');

      // 4. Deletion Stress (delete 50 notes)
      for (let i = 0; i < 50; i++) {
        const deleted = deleteDevNote(createdIds[i]);
        expect(deleted).toBe(true);
      }

      expect(getDevNotes().length).toBe(50);

      // 5. Clear remaining
      clearDevNotes();
      expect(getDevNotes().length).toBe(0);
    });

    it('enforces ID and createdAt immutability even when adversarial updates attempt to overwrite them', () => {
      const note = saveDevNote({
        id: 'immutable_test_note',
        title: 'Original Immutability Note',
        description: 'Testing property shielding',
        category: 'bug',
        priority: 'high',
        status: 'open',
        route: '/practice',
      });

      const originalId = note.id;
      const originalCreatedAt = note.createdAt;

      // Attempt to tamper with id and createdAt via updateDevNote
      const tampered = updateDevNote(originalId, {
        id: 'tampered_fake_id',
        createdAt: '1970-01-01T00:00:00.000Z',
        title: 'Tampered Title',
      } as unknown as Partial<DevNote>);

      expect(tampered?.id).toBe(originalId);
      expect(tampered?.createdAt).toBe(originalCreatedAt);
      expect(tampered?.title).toBe('Tampered Title');

      // Searching by fake id returns null
      expect(getDevNoteById('tampered_fake_id')).toBeNull();
      // Searching by original id returns the updated note
      expect(getDevNoteById(originalId)?.title).toBe('Tampered Title');
    });

    it('handles 50+ rapid feature test status mutations without loss', () => {
      const statuses: FeatureTestStatus[] = ['untested', 'passed', 'failed', 'needs_revision'];

      for (let i = 0; i < 60; i++) {
        const id = `FT-STRESS-${i}`;
        const status = statuses[i % statuses.length];
        saveFeatureTestStatus(id, status);
      }

      const allStatuses = getFeatureTestStatuses();
      expect(Object.keys(allStatuses).length).toBe(60);

      for (let i = 0; i < 60; i++) {
        const id = `FT-STRESS-${i}`;
        const expected = statuses[i % statuses.length];
        expect(getFeatureTestStatus(id)).toBe(expected);
      }
    });
  });

  describe('Adversarial Test Suite 5: Extreme Strings, Injection & Boundary Values', () => {
    it('handles XSS injection strings, HTML tags, and null bytes in note fields', () => {
      const xssPayload = '<script>alert("XSS")</script><img src="x" onerror="alert(1)">\0\r\n\t"\'&<>';
      const specialNote = saveDevNote({
        title: `XSS Title: ${xssPayload}`,
        description: `XSS Description: ${xssPayload}`,
        category: 'bug',
        priority: 'critical',
        status: 'open',
        route: `/xss/${xssPayload}`,
        component: `<Component>${xssPayload}</Component>`,
        domSelector: `div[data-attack="${xssPayload}"]`,
      });

      const retrieved = getDevNoteById(specialNote.id);
      expect(retrieved).not.toBeNull();
      expect(retrieved?.title).toContain('<script>alert("XSS")</script>');
      expect(retrieved?.description).toContain(xssPayload);

      // Verify export and re-import preserves payload exactly
      const exported = exportDevDataJson();
      clearDevNotes();
      const reimported = importDevDataJson(exported);
      expect(reimported.success).toBe(true);

      const restored = getDevNoteById(specialNote.id);
      expect(restored?.title).toBe(specialNote.title);
      expect(restored?.description).toBe(specialNote.description);
    });

    it('handles extreme string sizes (50,000+ characters) in description and snapshotDataUrl', () => {
      const hugeDescription = 'Large description content: '.padEnd(50000, 'X');
      const hugeSnapshot = 'data:image/png;base64,' + 'A'.repeat(50000);

      const largeNote = saveDevNote({
        title: 'Extreme Size Note',
        description: hugeDescription,
        category: 'performance',
        priority: 'high',
        status: 'open',
        route: '/lab',
        snapshotDataUrl: hugeSnapshot,
      });

      const retrieved = getDevNoteById(largeNote.id);
      expect(retrieved?.description.length).toBe(50000);
      expect(retrieved?.snapshotDataUrl?.length).toBe(50022);
    });
  });
});
