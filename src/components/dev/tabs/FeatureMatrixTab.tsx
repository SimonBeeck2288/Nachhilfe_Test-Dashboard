import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  HelpCircle,
  Copy,
  Check,
  Filter,
  Search,
  RotateCcw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { getAllFeatureTestCases } from '../../../data/devFeatureTestCases';
import type { FeatureTestCase, FeatureTestCategory, FeatureTestStatus } from '../../../types/dev';
import {
  getFeatureTestStatuses,
  saveFeatureTestStatus,
  clearFeatureTestStatuses,
} from '../../../utils/devStorage';
import { generateFeatureFailurePrompt } from '../../../utils/devPromptGenerator';
import { useTestSession } from '../../../context/TestSessionContext';
import { saveStudentProfile } from '../../../utils/studentRoster';
import type { StudentProfile } from '../../../types/student';

const CATEGORY_OPTIONS: Array<{ id: 'all' | FeatureTestCategory; label: string }> = [
  { id: 'all', label: 'All Categories' },
  { id: 'accessibility', label: '♿ Accessibility & ND' },
  { id: 'diagnostic', label: '📊 Diagnostic & A/B' },
  { id: 'labs', label: '🧪 Concept Labs' },
  { id: 'practice', label: '📝 Practice & Worksheets' },
  { id: 'sync', label: '🔄 Backup & Sync' },
  { id: 'gamification', label: '🎮 Gamification & Avatars' },
  { id: 'dev_workbench', label: '🛠️ Dev Workbench' },
];

const STATUS_OPTIONS: Array<{ id: 'all' | FeatureTestStatus; label: string; color: string }> = [
  { id: 'all', label: 'All Statuses', color: 'text-slate-600' },
  { id: 'passed', label: 'Passed', color: 'text-emerald-600' },
  { id: 'failed', label: 'Failed', color: 'text-rose-600' },
  { id: 'needs_revision', label: 'Needs Revision', color: 'text-amber-600' },
  { id: 'untested', label: 'Untested', color: 'text-slate-500' },
];

export const FeatureMatrixTab: React.FC = () => {
  const navigate = useNavigate();
  const { selectStudent, setCustomTestConfig, setAccessibilitySettings } = useTestSession();

  const [testCases, setTestCases] = useState<FeatureTestCase[]>([]);
  const [statuses, setStatuses] = useState<Record<string, FeatureTestStatus>>({});
  const [selectedCategory, setSelectedCategory] = useState<'all' | FeatureTestCategory>('all');
  const [selectedStatus, setSelectedStatus] = useState<'all' | FeatureTestStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Per-testcase interaction state
  const [completedSteps, setCompletedSteps] = useState<Record<string, Record<number, boolean>>>({});
  const [criteriaStatus, setCriteriaStatus] = useState<Record<string, Record<string, boolean>>>({});
  const [testerNotes, setTesterNotes] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  // Load all test cases and merge with stored statuses
  const reloadData = () => {
    const rawCases = getAllFeatureTestCases();
    const storedStatuses = getFeatureTestStatuses();
    setStatuses(storedStatuses);

    const merged = rawCases.map((tc) => ({
      ...tc,
      status: storedStatuses[tc.id] || tc.status || 'untested',
    }));
    setTestCases(merged);

    // Expand all cards by default
    const initialExpanded: Record<string, boolean> = {};
    merged.forEach((tc) => {
      initialExpanded[tc.id] = true;
    });
    setExpandedCards(initialExpanded);
  };

  useEffect(() => {
    reloadData();
  }, []);

  // Filtered test cases
  const filteredCases = useMemo(() => {
    return testCases.filter((tc) => {
      const currentStatus = statuses[tc.id] || tc.status;
      if (selectedCategory !== 'all' && tc.category !== selectedCategory) return false;
      if (selectedStatus !== 'all' && currentStatus !== selectedStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = tc.title.toLowerCase().includes(q);
        const matchesId = tc.id.toLowerCase().includes(q);
        const matchesDesc = tc.description.toLowerCase().includes(q);
        const matchesComponent = tc.targetComponent.toLowerCase().includes(q);
        const matchesRoute = tc.targetRoute.toLowerCase().includes(q);
        if (!matchesTitle && !matchesId && !matchesDesc && !matchesComponent && !matchesRoute) {
          return false;
        }
      }
      return true;
    });
  }, [testCases, statuses, selectedCategory, selectedStatus, searchQuery]);

  // Summary Metrics
  const totalCount = testCases.length;
  const passedCount = testCases.filter((tc) => (statuses[tc.id] || tc.status) === 'passed').length;
  const failedCount = testCases.filter((tc) => (statuses[tc.id] || tc.status) === 'failed').length;
  const revisionCount = testCases.filter((tc) => (statuses[tc.id] || tc.status) === 'needs_revision').length;
  const untestedCount = testCases.filter((tc) => (statuses[tc.id] || tc.status) === 'untested').length;
  const progressPercent = totalCount > 0 ? Math.round((passedCount / totalCount) * 100) : 0;

  // Handle status update
  const handleStatusChange = (testCaseId: string, newStatus: FeatureTestStatus) => {
    saveFeatureTestStatus(testCaseId, newStatus);
    setStatuses((prev) => ({ ...prev, [testCaseId]: newStatus }));
    setTestCases((prev) =>
      prev.map((tc) => (tc.id === testCaseId ? { ...tc, status: newStatus } : tc))
    );
  };

  // Toggle step completion
  const handleToggleStep = (testCaseId: string, stepNumber: number) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [testCaseId]: {
        ...(prev[testCaseId] || {}),
        [stepNumber]: !(prev[testCaseId]?.[stepNumber]),
      },
    }));
  };

  // Toggle criterion completion
  const handleToggleCriterion = (testCaseId: string, criterionId: string) => {
    setCriteriaStatus((prev) => ({
      ...prev,
      [testCaseId]: {
        ...(prev[testCaseId] || {}),
        [criterionId]: !(prev[testCaseId]?.[criterionId]),
      },
    }));
  };

  // Toggle card expansion
  const toggleCard = (testCaseId: string) => {
    setExpandedCards((prev) => ({
      ...prev,
      [testCaseId]: !prev[testCaseId],
    }));
  };

  // Launch interactive test environment
  const handleLaunchTest = (testCase: FeatureTestCase) => {
    if (testCase.statePreset) {
      const preset = testCase.statePreset;

      // Handle student profile preset
      if (preset.studentProfile && typeof preset.studentProfile === 'object') {
        const prof = preset.studentProfile as Partial<StudentProfile>;
        const saved = saveStudentProfile({
          name: prof.name || 'Test Student',
          grade: prof.grade || 5,
          accessibilitySettings: prof.accessibilitySettings,
        });
        selectStudent(saved);
        if (prof.accessibilitySettings) {
          setAccessibilitySettings(prof.accessibilitySettings);
        }
      }

      // Handle A/B Test Config or Custom Test Config preset
      if (preset.isAbModeTest) {
        setCustomTestConfig({
          subject: (preset.subject as 'math' | 'english' | 'all') || 'math',
          startingLevel: 1,
          maxDurationMinutes: (preset.durationMinutes as number) || 5,
          topics: [],
          questionTypes: ['multiple-choice', 'input'],
          isAbModeTest: true,
        });
      } else if (preset.customTestConfig) {
        setCustomTestConfig(preset.customTestConfig as CustomTestConfig);
      }

      // Handle Practice Config preset
      if (preset.practiceConfig) {
        try {
          localStorage.setItem('nachhilfe_active_practice_config', JSON.stringify(preset.practiceConfig));
        } catch {
          // Ignore
        }
      }
    }

    navigate(testCase.targetRoute);
  };

  // Copy Antigravity failure prompt
  const handleCopyPrompt = (testCase: FeatureTestCase) => {
    const currentCriteria = criteriaStatus[testCase.id] || {};
    const failedCriteria: string[] = [];

    testCase.acceptanceCriteria.forEach((crit) => {
      // If unchecked, it failed
      if (!currentCriteria[crit.id]) {
        failedCriteria.push(`[${crit.id}] ${crit.text}`);
      }
    });

    const notes = testerNotes[testCase.id] || '';
    const promptMarkdown = generateFeatureFailurePrompt(testCase, failedCriteria, notes);

    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(promptMarkdown).then(() => {
        setCopiedId(testCase.id);
        setTimeout(() => setCopiedId(null), 2000);
      }).catch(() => {
        setCopiedId(testCase.id);
        setTimeout(() => setCopiedId(null), 2000);
      });
    } else {
      setCopiedId(testCase.id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  // Reset all statuses
  const handleResetAllStatuses = () => {
    if (window.confirm('Reset all feature verification statuses to "untested"?')) {
      clearFeatureTestStatuses();
      setCompletedSteps({});
      setCriteriaStatus({});
      reloadData();
    }
  };

  return (
    <div className="space-y-6" data-testid="feature-matrix-tab">
      {/* Header & Progress Bar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold">✨</span>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Feature & Change Verification Matrix
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Interactive test runner with 1-click test launches, checklist verification, and Antigravity failure prompts.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetAllStatuses}
              data-testid="reset-all-statuses-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Statuses
            </button>
          </div>
        </div>

        {/* Progress bar and summary cards */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-slate-700">
              Verification Progress: {passedCount} of {totalCount} verified ({progressPercent}%)
            </span>
            <div className="flex items-center gap-3 text-slate-500">
              <span className="flex items-center gap-1 text-emerald-600">
                <CheckCircle2 className="w-3.5 h-3.5" /> {passedCount} Passed
              </span>
              <span className="flex items-center gap-1 text-rose-600">
                <XCircle className="w-3.5 h-3.5" /> {failedCount} Failed
              </span>
              <span className="flex items-center gap-1 text-amber-600">
                <AlertTriangle className="w-3.5 h-3.5" /> {revisionCount} Revision
              </span>
              <span className="flex items-center gap-1 text-slate-400">
                <HelpCircle className="w-3.5 h-3.5" /> {untestedCount} Untested
              </span>
            </div>
          </div>

          <div
            className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex border border-slate-200"
            data-testid="feature-matrix-progress-bar"
          >
            <div
              className="bg-emerald-500 transition-all duration-300"
              style={{ width: `${(passedCount / (totalCount || 1)) * 100}%` }}
              title={`Passed: ${passedCount}`}
            />
            <div
              className="bg-rose-500 transition-all duration-300"
              style={{ width: `${(failedCount / (totalCount || 1)) * 100}%` }}
              title={`Failed: ${failedCount}`}
            />
            <div
              className="bg-amber-500 transition-all duration-300"
              style={{ width: `${(revisionCount / (totalCount || 1)) * 100}%` }}
              title={`Needs Revision: ${revisionCount}`}
            />
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="pt-3 border-t border-slate-100 flex flex-col md:flex-row gap-3 items-center justify-between">
          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search scenarios or components..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="feature-search-input"
                className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'all' | FeatureTestCategory)}
              data-testid="feature-category-filter"
              aria-label="Filter by category"
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>

            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value as 'all' | FeatureTestStatus)}
              data-testid="feature-status-filter"
              aria-label="Filter by status"
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {STATUS_OPTIONS.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          <div className="text-xs text-slate-500 font-medium self-end md:self-center">
            Showing {filteredCases.length} of {totalCount} scenarios
          </div>
        </div>
      </div>

      {/* Feature Test Cases List */}
      <div className="space-y-4" data-testid="feature-test-cases-list">
        {filteredCases.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center space-y-3">
            <Filter className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="text-base font-semibold text-slate-700">No matching test scenarios found</h3>
            <p className="text-xs text-slate-400">
              Try adjusting your category, status, or search filters above.
            </p>
          </div>
        ) : (
          filteredCases.map((tc) => {
            const currentStatus = statuses[tc.id] || tc.status;
            const isExpanded = expandedCards[tc.id] ?? true;
            const cardSteps = completedSteps[tc.id] || {};
            const cardCriteria = criteriaStatus[tc.id] || {};

            return (
              <div
                key={tc.id}
                data-testid={`feature-card-${tc.id}`}
                className={`bg-white rounded-2xl border transition-all shadow-sm overflow-hidden ${
                  currentStatus === 'passed'
                    ? 'border-emerald-200 bg-emerald-50/10'
                    : currentStatus === 'failed'
                    ? 'border-rose-200 bg-rose-50/10'
                    : currentStatus === 'needs_revision'
                    ? 'border-amber-200 bg-amber-50/10'
                    : 'border-slate-200'
                }`}
              >
                {/* Card Header */}
                <div className="p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 bg-slate-900 text-white rounded-md text-xs font-mono font-bold tracking-wider">
                        {tc.id}
                      </span>
                      <span className="px-2.5 py-0.5 bg-indigo-50 text-indigo-700 rounded-md text-xs font-semibold border border-indigo-100">
                        {tc.category}
                      </span>
                      <span className="text-xs text-slate-400 font-mono">
                        {tc.version} • {tc.date}
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        Route: <code className="text-indigo-600 bg-indigo-50 px-1 py-0.5 rounded">{tc.targetRoute}</code>
                      </span>
                      <span className="text-xs text-slate-500 font-mono">
                        Component: <code className="text-slate-700 bg-slate-100 px-1 py-0.5 rounded">{tc.targetComponent}</code>
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 tracking-tight">
                      {tc.title}
                    </h3>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {tc.description}
                    </p>
                  </div>

                  {/* Actions & Status Selector */}
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleLaunchTest(tc)}
                      data-testid={`launch-test-btn-${tc.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      🚀 Launch Interactive Test
                    </button>

                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => handleStatusChange(tc.id, 'untested')}
                        data-testid={`status-btn-untested-${tc.id}`}
                        className={`px-2 py-1 rounded-lg text-xs font-medium transition-all ${
                          currentStatus === 'untested'
                            ? 'bg-white text-slate-800 shadow-sm'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title="Mark untested"
                      >
                        Untested
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(tc.id, 'passed')}
                        data-testid={`status-btn-passed-${tc.id}`}
                        className={`px-2 py-1 rounded-lg text-xs font-bold transition-all ${
                          currentStatus === 'passed'
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-emerald-700 hover:bg-emerald-100/50'
                        }`}
                        title="Mark passed"
                      >
                        ✓ Passed
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(tc.id, 'failed')}
                        data-testid={`status-btn-failed-${tc.id}`}
                        className={`px-2 py-1 rounded-lg text-xs font-bold transition-all ${
                          currentStatus === 'failed'
                            ? 'bg-rose-600 text-white shadow-sm'
                            : 'text-rose-700 hover:bg-rose-100/50'
                        }`}
                        title="Mark failed"
                      >
                        ✗ Failed
                      </button>
                      <button
                        type="button"
                        onClick={() => handleStatusChange(tc.id, 'needs_revision')}
                        data-testid={`status-btn-revision-${tc.id}`}
                        className={`px-2 py-1 rounded-lg text-xs font-bold transition-all ${
                          currentStatus === 'needs_revision'
                            ? 'bg-amber-600 text-white shadow-sm'
                            : 'text-amber-700 hover:bg-amber-100/50'
                        }`}
                        title="Mark needs revision"
                      >
                        ⚠ Revision
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleCard(tc.id)}
                      data-testid={`toggle-card-btn-${tc.id}`}
                      aria-label="Toggle details"
                      className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Card Body (Steps & Criteria) */}
                {isExpanded && (
                  <div className="p-5 bg-slate-50/50 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                    {/* Interactive Steps Checklist */}
                    <div className="space-y-2.5">
                      <h4 className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                        <span>📋 Interactive Reproduction Steps</span>
                      </h4>
                      <div className="space-y-2">
                        {tc.interactiveSteps.map((step) => {
                          const isDone = Boolean(cardSteps[step.stepNumber]);
                          return (
                            <label
                              key={step.stepNumber}
                              data-testid={`step-item-${tc.id}-${step.stepNumber}`}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                                isDone
                                  ? 'bg-emerald-50/60 border-emerald-200 text-slate-800'
                                  : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={isDone}
                                onChange={() => handleToggleStep(tc.id, step.stepNumber)}
                                data-testid={`step-checkbox-${tc.id}-${step.stepNumber}`}
                                className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                              />
                              <div className="space-y-0.5">
                                <p className="font-semibold">
                                  {step.stepNumber}. {step.instruction}
                                </p>
                                <p className="text-slate-500 text-[11px] italic">
                                  Expected: {step.expectedObservation}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Acceptance Criteria & Prompt Copier */}
                    <div className="space-y-2.5 flex flex-col justify-between">
                      <div>
                        <h4 className="font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5 mb-2.5">
                          <span>🎯 Acceptance Criteria</span>
                        </h4>
                        <div className="space-y-2">
                          {tc.acceptanceCriteria.map((criterion) => {
                            const isMet = Boolean(cardCriteria[criterion.id]);
                            return (
                              <label
                                key={criterion.id}
                                data-testid={`criterion-item-${tc.id}-${criterion.id}`}
                                className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer ${
                                  isMet
                                    ? 'bg-emerald-50/60 border-emerald-200 text-slate-800'
                                    : 'bg-white border-slate-200 text-slate-700 hover:border-indigo-300'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={isMet}
                                  onChange={() => handleToggleCriterion(tc.id, criterion.id)}
                                  data-testid={`criterion-checkbox-${tc.id}-${criterion.id}`}
                                  className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                                />
                                <div>
                                  <span className="font-mono text-slate-400 font-semibold mr-1">
                                    [{criterion.id}]
                                  </span>
                                  <span>{criterion.text}</span>
                                </div>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                      {/* Tester Observation & Copy Antigravity Prompt Button */}
                      <div className="pt-3 border-t border-slate-200 space-y-2">
                        <input
                          type="text"
                          placeholder="Optional tester observations / fail notes..."
                          value={testerNotes[tc.id] || ''}
                          onChange={(e) =>
                            setTesterNotes((prev) => ({ ...prev, [tc.id]: e.target.value }))
                          }
                          data-testid={`tester-notes-input-${tc.id}`}
                          className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        />

                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(tc)}
                          data-testid={`copy-failure-prompt-btn-${tc.id}`}
                          className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                            copiedId === tc.id
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-white border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-600 shadow-sm'
                          }`}
                        >
                          {copiedId === tc.id ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Prompt Copied to Clipboard! 📋</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>📋 Copy Antigravity Issue Prompt</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default FeatureMatrixTab;
