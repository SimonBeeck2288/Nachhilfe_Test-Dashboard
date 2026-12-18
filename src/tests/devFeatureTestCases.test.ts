import { describe, expect, it } from 'vitest';
import {
  DEV_FEATURE_TEST_CASES,
  getAllFeatureTestCases,
  getFeatureTestCaseById,
} from '../data/devFeatureTestCases';

describe('devFeatureTestCases Dataset and Lookup Suite', () => {
  it('contains at least 8 rich feature test cases', () => {
    expect(DEV_FEATURE_TEST_CASES.length).toBeGreaterThanOrEqual(8);
  });

  it('contains all required feature test scenario IDs', () => {
    const requiredIds = [
      'FT-ND-01',
      'FT-AB-01',
      'FT-LAB-01',
      'FT-PRAC-01',
      'FT-SYNC-01',
      'FT-DEV-01',
      'FT-GAME-01',
      'FT-TIME-01',
      'FT-AGENT-01',
    ];

    for (const id of requiredIds) {
      const found = getFeatureTestCaseById(id);
      expect(found, `Expected test case ${id} to exist`).toBeDefined();
    }
  });

  it('verifies that all test cases have valid structural properties', () => {
    const validCategories = [
      'accessibility',
      'diagnostic',
      'labs',
      'practice',
      'sync',
      'dev_workbench',
      'gamification',
    ];

    const validStatuses = ['untested', 'passed', 'failed', 'needs_revision'];
    const seenIds = new Set<string>();

    for (const tc of DEV_FEATURE_TEST_CASES) {
      // Unique non-empty ID
      expect(tc.id).toBeDefined();
      expect(tc.id.trim().length).toBeGreaterThan(0);
      expect(seenIds.has(tc.id)).toBe(false);
      seenIds.add(tc.id);

      // Metadata
      expect(tc.title).toBeDefined();
      expect(tc.title.length).toBeGreaterThan(3);
      expect(tc.description).toBeDefined();
      expect(tc.description.length).toBeGreaterThan(10);
      expect(validCategories).toContain(tc.category);
      expect(validStatuses).toContain(tc.status);

      // Route & Component
      expect(tc.targetRoute).toBeDefined();
      expect(tc.targetRoute.startsWith('/')).toBe(true);
      expect(tc.targetComponent).toBeDefined();
      expect(tc.targetComponent.length).toBeGreaterThan(0);

      // Interactive steps
      expect(Array.isArray(tc.interactiveSteps)).toBe(true);
      expect(tc.interactiveSteps.length).toBeGreaterThan(0);
      tc.interactiveSteps.forEach((step, idx) => {
        expect(step.stepNumber).toBe(idx + 1);
        expect(step.instruction).toBeDefined();
        expect(step.instruction.length).toBeGreaterThan(0);
        expect(step.expectedObservation).toBeDefined();
        expect(step.expectedObservation.length).toBeGreaterThan(0);
      });

      // Acceptance criteria
      expect(Array.isArray(tc.acceptanceCriteria)).toBe(true);
      expect(tc.acceptanceCriteria.length).toBeGreaterThan(0);
      for (const ac of tc.acceptanceCriteria) {
        expect(ac.id).toBeDefined();
        expect(ac.id.length).toBeGreaterThan(0);
        expect(ac.text).toBeDefined();
        expect(ac.text.length).toBeGreaterThan(0);
      }
    }
  });

  it('covers all 7 feature test categories across the test suite', () => {
    const categoriesInDataset = new Set(DEV_FEATURE_TEST_CASES.map((tc) => tc.category));
    expect(categoriesInDataset.has('accessibility')).toBe(true);
    expect(categoriesInDataset.has('diagnostic')).toBe(true);
    expect(categoriesInDataset.has('labs')).toBe(true);
    expect(categoriesInDataset.has('practice')).toBe(true);
    expect(categoriesInDataset.has('sync')).toBe(true);
    expect(categoriesInDataset.has('dev_workbench')).toBe(true);
    expect(categoriesInDataset.has('gamification')).toBe(true);
  });

  it('retrieves test cases by ID or returns undefined for non-existent IDs', () => {
    const directTest = getFeatureTestCaseById('FT-ND-01');
    expect(directTest).toBeDefined();
    expect(directTest?.targetRoute).toBe('/math');
    expect(directTest?.targetComponent).toBe('QuestionRenderer');

    const nonExistent = getFeatureTestCaseById('FT-DOES-NOT-EXIST');
    expect(nonExistent).toBeUndefined();
  });

  it('getAllFeatureTestCases returns a fresh array clone', () => {
    const all = getAllFeatureTestCases();
    expect(all.length).toBe(DEV_FEATURE_TEST_CASES.length);
    expect(all).not.toBe(DEV_FEATURE_TEST_CASES); // Cloned reference
  });
});
