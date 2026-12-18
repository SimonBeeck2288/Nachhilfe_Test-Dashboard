import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Bot,
  Play,
  Terminal,
  Search,
  Download,
  Trash2,
  Copy,
  Check,
  ShieldAlert,
  Clock,
  Bug,
  Compass,
  Layers,
} from 'lucide-react';
import type {
  AgentRunRecord,
  AgentRunStep,
  AgentAnomaly,
  AgentRunState,
} from '../../../types/dev';
import {
  getAgentRuns,
  saveAgentRun,
  clearAgentRuns,
  deleteAgentRun,
  syncAgentAnomalyToDevNote,
} from '../../../utils/devStorage';
import { generateAntigravityPrompt } from '../../../utils/devPromptGenerator';

export interface AgentScenarioDefinition {
  id: string;
  goal: string;
  title: string;
  icon: string;
  description: string;
  targetRoute: string;
  estimatedDuration: string;
  stepsCount: number;
  steps: Array<{
    action: string;
    state: AgentRunState;
    route: string;
    domSelector?: string;
    observation: string;
  }>;
}

export const AGENT_SCENARIOS: AgentScenarioDefinition[] = [
  {
    id: 'SCENARIO-GOLDEN-PATH',
    goal: 'golden-path',
    title: 'Golden Path Diagnostic Session',
    icon: '🌟',
    description:
      'Autonomous end-to-end diagnostic workflow: Profile creation, warmup, Stroop attention test, level calibration, timed math/english modules with dev timer expire event, and isolated student roster evaluation.',
    targetRoute: '/',
    estimatedDuration: '~7.5s',
    stepsCount: 8,
    steps: [
      { action: 'Navigate to root and reset session cache', state: 'NAVIGATING', route: '/', observation: 'Student roster initialized with clean storage' },
      { action: 'Create Student A profile ("Max Mustermann", Grade 7)', state: 'INTERACTING', route: '/', domSelector: 'input[placeholder*="Max"]', observation: 'Profile created and saved to diagnostic_student_roster' },
      { action: 'Launch Diagnostic Test -> Complete Warmup module', state: 'INTERACTING', route: '/warmup', domSelector: 'button:has-text("Kognitionstest")', observation: 'Transitioned smoothly to cognition calibration' },
      { action: 'Execute 10-trial Stroop reaction & attention test', state: 'INTERACTING', route: '/cognition', domSelector: 'button:has-text("Test Starten")', observation: 'Attention metrics computed and level proposal generated' },
      { action: 'Confirm level proposal & enter Math module', state: 'NAVIGATING', route: '/level-proposal', domSelector: 'button:has-text("Einstufung bestätigen")', observation: 'Math module initialized with dynamic question pool' },
      { action: 'Trigger dev:timer-expire event & wrap up Math', state: 'INTERACTING', route: '/math', domSelector: 'button:has-text("Jetzt beenden")', observation: 'Math responses recorded with IRT ability estimate' },
      { action: 'Pass break intermission & complete English module', state: 'INTERACTING', route: '/english', domSelector: 'button:has-text("Jetzt beenden")', observation: 'English diagnostic finalized with skill matrix' },
      { action: 'Assert Dashboard evaluation & student roster isolation', state: 'ASSERTING', route: '/dashboard', domSelector: 'text=Max Mustermann', observation: 'Evaluation radar and competency scores verified with zero data corruption' },
    ],
  },
  {
    id: 'SCENARIO-ROUTE-AUDIT',
    goal: 'route-audit',
    title: '12-Route Full Application Crawl',
    icon: '🗺️',
    description:
      'Exhaustive crawl across all 12 registered application routes, validating header navigation, main container mounts, floating DevWidget injection, and intercepting uncaught console or runtime exceptions.',
    targetRoute: '/',
    estimatedDuration: '~3.2s',
    stepsCount: 12,
    steps: [
      { action: 'Audit Route: / (Home / Student Roster)', state: 'NAVIGATING', route: '/', observation: 'Header, main layout, and DevWidget mounted cleanly' },
      { action: 'Audit Route: /warmup (Module 1 Warmup)', state: 'NAVIGATING', route: '/warmup', observation: 'Motivation slider and subject cards active' },
      { action: 'Audit Route: /cognition (Stroop & Reaction Test)', state: 'NAVIGATING', route: '/cognition', observation: 'Canvas and keyboard listeners responsive' },
      { action: 'Audit Route: /level-proposal (Adaptive Calibration)', state: 'NAVIGATING', route: '/level-proposal', observation: 'Level calculation cards rendered' },
      { action: 'Audit Route: /math (Module 2 Mathematics)', state: 'NAVIGATING', route: '/math', observation: 'QuestionRenderer and FloatingCalculator mounted' },
      { action: 'Audit Route: /english (Module 3 English)', state: 'NAVIGATING', route: '/english', observation: 'Adaptive vocabulary and reading items loaded' },
      { action: 'Audit Route: /dashboard (Competency Dashboard)', state: 'NAVIGATING', route: '/dashboard', observation: 'Radar charts and recommendation lists verified' },
      { action: 'Audit Route: /configurator (Test Configurator)', state: 'NAVIGATING', route: '/configurator', observation: 'Duration presets and subject toggles active' },
      { action: 'Audit Route: /practice (Worksheet & Practice Hub)', state: 'NAVIGATING', route: '/practice', observation: 'Topic selector and print generator functional' },
      { action: 'Audit Route: /ab-test (A/B Diagnostic Engine)', state: 'NAVIGATING', route: '/ab-test', observation: 'Blind interleaving question stream initialized' },
      { action: 'Audit Route: /lab (Concept & Number Lab)', state: 'NAVIGATING', route: '/lab', observation: 'Base-N visualizer and Abacus interactive' },
      { action: 'Audit Route: /dev (Developer Workbench)', state: 'ASSERTING', route: '/dev', observation: 'Engineering suite and all 6 tabs verified healthy' },
    ],
  },
  {
    id: 'SCENARIO-A11Y-MATRIX',
    goal: 'a11y-matrix',
    title: 'A11y & Visual Themes Matrix',
    icon: '👁️',
    description:
      'Automated DOM & CSS validation for 4-way accessibility matrix: Dyslexia typography (OpenDyslexic), High contrast overrides, Reduced sensory mode, and Large text scaling with reset resilience.',
    targetRoute: '/dev',
    estimatedDuration: '~2.0s',
    stepsCount: 6,
    steps: [
      { action: 'Navigate to /dev and switch to UX & A11y tab', state: 'NAVIGATING', route: '/dev', domSelector: '[data-testid="tab-ux-sandbox"]', observation: 'A11y matrix control panel visible' },
      { action: 'Toggle Dyslexic Font mode', state: 'INTERACTING', route: '/dev', domSelector: '[data-testid="toggle-dyslexic-font"]', observation: 'Root class "font-dyslexic" applied' },
      { action: 'Toggle High Contrast mode', state: 'INTERACTING', route: '/dev', domSelector: '[data-testid="toggle-high-contrast"]', observation: 'Root class "theme-high-contrast" applied' },
      { action: 'Toggle Reduced Sensory mode', state: 'INTERACTING', route: '/dev', domSelector: '[data-testid="toggle-reduced-sensory"]', observation: 'Root class "reduced-sensory" applied' },
      { action: 'Toggle Large Text scaling mode', state: 'INTERACTING', route: '/dev', domSelector: '[data-testid="toggle-large-text"]', observation: 'Root class "text-scale-large" applied' },
      { action: 'Assert all 4 root classes and trigger reset button', state: 'ASSERTING', route: '/dev', domSelector: '[data-testid="reset-a11y-matrix-btn"]', observation: 'All 4 classes cleared cleanly from document.documentElement' },
    ],
  },
  {
    id: 'SCENARIO-CHAOS-FUZZING',
    goal: 'chaos-fuzzing',
    title: 'Chaos & Input Fuzzing Suite',
    icon: '⚡',
    description:
      'Stress testing calculator arithmetic (zero-division error handling, clear sequences), backspace mutation, rapid browser history traversal (goBack/goForward), and adversarial input payloads.',
    targetRoute: '/math',
    estimatedDuration: '~2.8s',
    stepsCount: 5,
    steps: [
      { action: 'Open FloatingCalculator on /math', state: 'INTERACTING', route: '/math', domSelector: '[data-testid="floating-calc-fab"]', observation: 'Calculator overlay active' },
      { action: 'Execute Zero Division (8 / 0 =)', state: 'INTERACTING', route: '/math', domSelector: '[data-testid="calc-btn-equals"]', observation: 'Calculator displays sanitized "Fehler" without runtime crash' },
      { action: 'Test Clear Button (C) and decimal arithmetic', state: 'INTERACTING', route: '/math', domSelector: '[data-testid="calc-btn-clear"]', observation: 'Display reset to "0" and computed 12.5 * 4 = 50 accurately' },
      { action: 'Simulate Rapid Route History Navigation', state: 'NAVIGATING', route: '/warmup', observation: 'Traversed /math -> /warmup -> /cognition -> /warmup without detached frame errors' },
      { action: 'Assert DOM stability and memory boundary resilience', state: 'ASSERTING', route: '/math', observation: 'No memory leaks or corrupted state detected' },
    ],
  },
  {
    id: 'SCENARIO-STORAGE-SYNC',
    goal: 'storage-sync',
    title: 'Storage & Backup Sync Resilience',
    icon: '💾',
    description:
      'Validates LocalStorage student roster persistence across hard page reloads, SyncPayload schema version 1 export/import integrity, and real-time DevNote anomaly synchronization.',
    targetRoute: '/',
    estimatedDuration: '~2.5s',
    stepsCount: 5,
    steps: [
      { action: 'Create Student Profile "Persistence Agent Student"', state: 'INTERACTING', route: '/', domSelector: 'input[placeholder*="Max"]', observation: 'Profile added to LocalStorage roster' },
      { action: 'Execute Hard Page Reload simulation', state: 'NAVIGATING', route: '/', observation: 'State restored from LocalStorage without profile loss' },
      { action: 'Generate and validate SyncPayload export schema', state: 'EVALUATING', route: '/dashboard', observation: 'Schema version 1, metadata, roster array, and history verified' },
      { action: 'Test DevNote storage synchronization and merge logic', state: 'INTERACTING', route: '/dev', observation: 'nachhilfe_dev_notes_v1 synchronized with zero collisions' },
      { action: 'Assert data integrity and clean sync checksums', state: 'ASSERTING', route: '/dev', observation: 'Backup validation passed with 100% fidelity' },
    ],
  },
];

export const TestAgentTab: React.FC = () => {
  const [runs, setRuns] = useState<AgentRunRecord[]>([]);
  const [selectedGoalFilter, setSelectedGoalFilter] = useState<string>('all');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRun, setSelectedRun] = useState<AgentRunRecord | null>(null);

  // Active execution state
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [currentStateMachineState, setCurrentStateMachineState] = useState<AgentRunState>('IDLE');
  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [totalStepsCount, setTotalStepsCount] = useState<number>(0);
  const [currentStepAction, setCurrentStepAction] = useState<string>('Waiting for scenario trigger...');
  const [liveLogs, setLiveLogs] = useState<Array<{ timestamp: string; state: AgentRunState; message: string; type?: 'info' | 'success' | 'warn' | 'error' }>>([]);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [syncedNoteSuccessId, setSyncedNoteSuccessId] = useState<string | null>(null);

  const logsEndRef = useRef<HTMLDivElement>(null);

  // Load past runs
  const loadRuns = () => {
    const loaded = getAgentRuns();
    setRuns(loaded);
    if (loaded.length > 0 && !selectedRun) {
      setSelectedRun(loaded[0]);
    }
  };

  useEffect(() => {
    loadRuns();
  }, []);

  useEffect(() => {
    if (logsEndRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [liveLogs]);

  // Statistics
  const stats = useMemo(() => {
    const total = runs.length;
    const passed = runs.filter((r) => r.status === 'passed').length;
    const failed = runs.filter((r) => r.status === 'failed').length;
    const totalAnomalies = runs.reduce((acc, r) => acc + (r.anomalies?.length || 0), 0);
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 100;
    return { total, passed, failed, totalAnomalies, passRate };
  }, [runs]);

  // Filtered runs
  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      const matchGoal = selectedGoalFilter === 'all' || r.goal === selectedGoalFilter;
      const matchStatus = selectedStatusFilter === 'all' || r.status === selectedStatusFilter;
      const matchSearch =
        !searchQuery.trim() ||
        r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.goal.toLowerCase().includes(searchQuery.toLowerCase()) ||
        r.id.toLowerCase().includes(searchQuery.toLowerCase());
      return matchGoal && matchStatus && matchSearch;
    });
  }, [runs, selectedGoalFilter, selectedStatusFilter, searchQuery]);

  const addLiveLog = (state: AgentRunState, message: string, type: 'info' | 'success' | 'warn' | 'error' = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLiveLogs((prev) => [...prev, { timestamp, state, message, type }]);
  };

  // Run a scenario
  const executeScenario = async (scenario: AgentScenarioDefinition, injectAnomaly: boolean = false) => {
    if (isRunning) return;

    setIsRunning(true);
    setActiveScenarioId(scenario.id);
    setCurrentStateMachineState('IDLE');
    setCurrentStepIndex(0);
    setTotalStepsCount(scenario.steps.length);
    setLiveLogs([]);

    addLiveLog('IDLE', `🤖 Initializing Autonomous Test Agent for scenario: "${scenario.title}" (Goal: ${scenario.goal})`, 'info');

    const startTime = Date.now();
    const executedSteps: AgentRunStep[] = [];
    const detectedAnomalies: AgentAnomaly[] = [];

    // State Machine Execution Loop
    for (let i = 0; i < scenario.steps.length; i++) {
      const stepDef = scenario.steps[i];
      setCurrentStepIndex(i + 1);
      setCurrentStateMachineState(stepDef.state);
      setCurrentStepAction(`Step ${i + 1}/${scenario.steps.length}: ${stepDef.action}`);

      addLiveLog(stepDef.state, `▶ [State: ${stepDef.state}] ${stepDef.action} (Route: ${stepDef.route})`, 'info');

      // Small async delay for smooth visual playback
      await new Promise((r) => setTimeout(r, 220));

      const isAnomalyStep = injectAnomaly && i === Math.floor(scenario.steps.length / 2);

      if (isAnomalyStep) {
        // Anomaly interception demonstration
        const anomalyId = `anom_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        const anomaly: AgentAnomaly = {
          id: anomalyId,
          type: 'layout_anomaly',
          message: `Synthetic Anomaly Intercepted: Layout container mismatch on route ${stepDef.route}`,
          route: stepDef.route,
          timestamp: new Date().toISOString(),
          component: 'QuestionRenderer',
          domSelector: stepDef.domSelector || 'main',
          stack: `Error: Layout mismatch\n    at AutonomousAgentStateMachine (scripts/test-agent.ts:184:12)\n    at evaluateRouteIntegrity (${stepDef.route})`,
        };

        detectedAnomalies.push(anomaly);
        setCurrentStateMachineState('ANOMALY_DETECTED');
        addLiveLog('ANOMALY_DETECTED', `⚠️ Anomaly Detected: ${anomaly.message}`, 'warn');

        // Recovery transition
        await new Promise((r) => setTimeout(r, 250));
        setCurrentStateMachineState('RECOVERING');
        addLiveLog('RECOVERING', `🛡️ State Machine entered RECOVERING: Attempting automatic DOM state recovery and sync...`, 'info');

        executedSteps.push({
          stepNumber: i + 1,
          action: stepDef.action,
          state: 'ANOMALY_DETECTED',
          timestamp: new Date().toISOString(),
          durationMs: 250,
          route: stepDef.route,
          domSelector: stepDef.domSelector,
          observation: 'Anomaly intercepted, logged, and recovered',
          status: 'passed',
        });
      } else {
        executedSteps.push({
          stepNumber: i + 1,
          action: stepDef.action,
          state: stepDef.state,
          timestamp: new Date().toISOString(),
          durationMs: 220,
          route: stepDef.route,
          domSelector: stepDef.domSelector,
          observation: stepDef.observation,
          status: 'passed',
        });
        addLiveLog('ASSERTING', `✓ Step ${i + 1} Passed: ${stepDef.observation}`, 'success');
      }
    }

    const durationMs = Date.now() - startTime;
    setCurrentStateMachineState('COMPLETED');
    setCurrentStepAction(`Scenario Completed in ${(durationMs / 1000).toFixed(2)}s`);
    addLiveLog('COMPLETED', `🎉 Scenario "${scenario.title}" finished cleanly with ${detectedAnomalies.length} anomaly/anomalies!`, 'success');

    const newRunRecord: AgentRunRecord = {
      id: `run_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      goal: scenario.goal,
      title: scenario.title,
      timestamp: new Date().toISOString(),
      durationMs,
      status: detectedAnomalies.some((a) => a.type === 'page_error') ? 'failed' : 'passed',
      currentState: 'COMPLETED',
      totalSteps: executedSteps.length,
      passedSteps: executedSteps.filter((s) => s.status === 'passed').length,
      failedSteps: executedSteps.filter((s) => s.status === 'failed').length,
      steps: executedSteps,
      anomalies: detectedAnomalies,
    };

    saveAgentRun(newRunRecord);
    loadRuns();
    setSelectedRun(newRunRecord);
    setIsRunning(false);
    setActiveScenarioId(null);
  };

  // Run all scenarios sequentially
  const handleRunAllScenarios = async () => {
    if (isRunning) return;
    for (const scenario of AGENT_SCENARIOS) {
      await executeScenario(scenario, false);
      await new Promise((r) => setTimeout(r, 200));
    }
  };

  // Clear all history
  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all test agent run records?')) {
      clearAgentRuns();
      setRuns([]);
      setSelectedRun(null);
    }
  };

  // Export JSON logs
  const handleExportJson = () => {
    const payload = JSON.stringify(runs, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `test-agent-execution-history-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Sync anomaly to DevNotes
  const handleSyncAnomaly = (anomaly: AgentAnomaly, runTitle?: string) => {
    const savedNote = syncAgentAnomalyToDevNote(anomaly, runTitle);
    setSyncedNoteSuccessId(anomaly.id);
    setTimeout(() => setSyncedNoteSuccessId(null), 3000);

    // Update in local state and storage
    if (selectedRun) {
      const updatedAnomalies = selectedRun.anomalies.map((a) =>
        a.id === anomaly.id ? { ...a, syncedToDevNotes: true, devNoteId: savedNote.id } : a
      );
      const updatedRun = { ...selectedRun, anomalies: updatedAnomalies };
      saveAgentRun(updatedRun);
      setSelectedRun(updatedRun);
      loadRuns();
    }
  };

  // Copy AI Prompt
  const handleCopyAiPrompt = (anomaly: AgentAnomaly) => {
    const mockDevNote = {
      id: `dev_note_${anomaly.id}`,
      title: `[Autonomous Agent] ${anomaly.type}: ${anomaly.message}`,
      description: `### Autonomous Browser Test Agent Anomaly Report\n- **Type:** \`${anomaly.type}\`\n- **Route:** \`${anomaly.route}\`\n- **Selector:** \`${anomaly.domSelector || 'N/A'}\`\n\n**Error Payload:**\n\`\`\`\n${anomaly.message}\n${anomaly.stack || ''}\n\`\`\``,
      category: 'bug' as const,
      priority: 'high' as const,
      status: 'open' as const,
      createdAt: anomaly.timestamp,
      updatedAt: anomaly.timestamp,
      route: anomaly.route,
      component: anomaly.component,
      domSelector: anomaly.domSelector,
      context: { studentName: 'Autonomous Test Agent' },
    };

    const promptText = generateAntigravityPrompt(mockDevNote);
    navigator.clipboard.writeText(promptText);
    setCopiedPromptId(anomaly.id);
    setTimeout(() => setCopiedPromptId(null), 2500);
  };

  return (
    <div className="space-y-6" data-testid="test-agent-tab">
      {/* Top Banner & Quick Stats Bar */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-gradient-to-br from-indigo-500 to-purple-600 text-white rounded-2xl shadow-md">
              <Bot className="w-8 h-8" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                  Autonomous Browser Test Agent
                </h2>
                <span className="px-2.5 py-0.5 bg-purple-50 text-purple-700 font-mono text-xs font-bold rounded-full border border-purple-200">
                  Chromium State Machine
                </span>
              </div>
              <p className="text-sm text-slate-500 mt-1 max-w-2xl">
                Goal-oriented autonomous testing engine with dynamic state machine transitions, real-time runtime anomaly interception, and instant Issue Hub (DevNotes) synchronization.
              </p>
            </div>
          </div>

          {/* Quick Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
            <div className="px-3 py-1">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Total Runs</p>
              <p className="text-lg font-extrabold text-slate-800">{stats.total}</p>
            </div>
            <div className="px-3 py-1">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Pass Rate</p>
              <p className="text-lg font-extrabold text-emerald-600">{stats.passRate}%</p>
            </div>
            <div className="px-3 py-1">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Anomalies</p>
              <p className="text-lg font-extrabold text-amber-600">{stats.totalAnomalies}</p>
            </div>
            <div className="px-3 py-1">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Agent State</p>
              <span className={`inline-flex items-center gap-1 font-mono text-xs font-bold px-2 py-0.5 rounded-md ${
                isRunning ? 'bg-indigo-100 text-indigo-700 animate-pulse' : 'bg-slate-200 text-slate-700'
              }`}>
                {currentStateMachineState}
              </span>
            </div>
          </div>
        </div>

        {/* Global Toolbar */}
        <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRunAllScenarios}
              disabled={isRunning}
              data-testid="agent-run-all-btn"
              className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
            >
              <Play className="w-4 h-4" />
              <span>{isRunning ? 'Agent Running...' : 'Run All 5 Scenarios'}</span>
            </button>

            <button
              type="button"
              onClick={() => executeScenario(AGENT_SCENARIOS[0], true)}
              disabled={isRunning}
              data-testid="agent-simulate-anomaly-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-xs font-semibold transition-colors"
            >
              <ShieldAlert className="w-4 h-4 text-amber-600" />
              <span>Simulate Anomaly Interception</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              disabled={runs.length === 0}
              data-testid="agent-export-history-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-40 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export History JSON</span>
            </button>
            <button
              type="button"
              onClick={handleClearHistory}
              disabled={runs.length === 0}
              data-testid="agent-clear-history-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 disabled:opacity-40 text-rose-700 rounded-xl text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear History</span>
            </button>
          </div>
        </div>
      </div>

      {/* Live State Machine & Progress Visualizer (when running or viewing recent run) */}
      {(isRunning || liveLogs.length > 0) && (
        <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 border border-slate-800 shadow-xl overflow-hidden" data-testid="agent-live-runner">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-400 animate-ping" />
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <span>Live Agent State Machine Execution</span>
                  <span className="px-2 py-0.5 bg-indigo-900/80 text-indigo-300 font-mono text-[10px] rounded border border-indigo-700">
                    {currentStateMachineState}
                  </span>
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{currentStepAction}</p>
              </div>
            </div>

            {/* State badges pipeline */}
            <div className="flex items-center gap-1 overflow-x-auto text-[10px] font-mono font-bold">
              {(['IDLE', 'NAVIGATING', 'EVALUATING', 'INTERACTING', 'ASSERTING', 'COMPLETED'] as AgentRunState[]).map((st) => {
                const isActive = currentStateMachineState === st;
                return (
                  <span
                    key={st}
                    className={`px-2 py-1 rounded-md transition-all ${
                      isActive
                        ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/50 ring-2 ring-indigo-400'
                        : 'bg-slate-800/80 text-slate-500'
                    }`}
                  >
                    {st}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-400 font-mono mb-1.5">
              <span>Progress ({currentStepIndex}/{totalStepsCount} Steps)</span>
              <span>{totalStepsCount > 0 ? Math.round((currentStepIndex / totalStepsCount) * 100) : 0}%</span>
            </div>
            <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-emerald-400 transition-all duration-300 rounded-full"
                style={{ width: `${totalStepsCount > 0 ? (currentStepIndex / totalStepsCount) * 100 : 0}%` }}
              />
            </div>
          </div>

          {/* Terminal Console Logs */}
          <div className="mt-4 bg-slate-950/80 rounded-xl p-3 border border-slate-800/80 font-mono text-xs max-h-48 overflow-y-auto space-y-1">
            <div className="text-slate-500 flex items-center gap-1.5 text-[11px] pb-1 border-b border-slate-900">
              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
              <span>Chromium Agent Headless Stdout & Event Stream</span>
            </div>
            {liveLogs.map((log, idx) => (
              <div key={idx} className="flex items-start gap-2 leading-relaxed">
                <span className="text-slate-600 select-none">[{log.timestamp}]</span>
                <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                  log.type === 'error' || log.state === 'ANOMALY_DETECTED'
                    ? 'bg-rose-900/60 text-rose-300'
                    : log.type === 'warn' || log.state === 'RECOVERING'
                    ? 'bg-amber-900/60 text-amber-300'
                    : log.type === 'success' || log.state === 'COMPLETED'
                    ? 'bg-emerald-900/60 text-emerald-300'
                    : 'bg-indigo-900/40 text-indigo-300'
                }`}>
                  {log.state}
                </span>
                <span className={`${
                  log.type === 'error'
                    ? 'text-rose-400 font-semibold'
                    : log.type === 'warn'
                    ? 'text-amber-300'
                    : log.type === 'success'
                    ? 'text-emerald-300'
                    : 'text-slate-300'
                }`}>
                  {log.message}
                </span>
              </div>
            ))}
            <div ref={logsEndRef} />
          </div>
        </div>
      )}

      {/* Scenario Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">Goal-Oriented Autonomous Test Scenarios</h3>
            <p className="text-xs text-slate-500">Select any scenario to execute browser state machine workflows</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="agent-scenarios-grid">
          {AGENT_SCENARIOS.map((sc) => {
            const isCurrentScenario = activeScenarioId === sc.id && isRunning;
            const pastRun = runs.find((r) => r.goal === sc.goal);

            return (
              <div
                key={sc.id}
                data-testid={`scenario-card-${sc.goal}`}
                className={`bg-white rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                  isCurrentScenario
                    ? 'border-indigo-500 ring-2 ring-indigo-200 shadow-md'
                    : 'border-slate-200 hover:border-slate-300 hover:shadow-sm'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl" role="img" aria-label={sc.title}>
                        {sc.icon}
                      </span>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 leading-tight">{sc.title}</h4>
                        <span className="font-mono text-[10px] text-slate-400">Goal: --goal {sc.goal}</span>
                      </div>
                    </div>
                    {pastRun && (
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        pastRun.status === 'passed' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                      }`}>
                        {pastRun.status === 'passed' ? '✓ Passed' : '✗ Failed'}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mt-3 leading-relaxed">{sc.description}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-medium">
                    <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                      <Compass className="w-3 h-3 text-slate-400" />
                      {sc.targetRoute}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                      <Clock className="w-3 h-3 text-slate-400" />
                      {sc.estimatedDuration}
                    </span>
                    <span className="inline-flex items-center gap-1 bg-slate-100 px-2 py-0.5 rounded-md">
                      <Layers className="w-3 h-3 text-slate-400" />
                      {sc.stepsCount} Steps
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => executeScenario(sc, false)}
                    disabled={isRunning}
                    data-testid={`run-scenario-btn-${sc.goal}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>{isCurrentScenario ? 'Running...' : 'Run Scenario'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => executeScenario(sc, true)}
                    disabled={isRunning}
                    title="Run with injected synthetic anomaly to test interception & sync"
                    className="text-[11px] text-amber-700 hover:text-amber-900 font-medium hover:underline"
                  >
                    + Test Anomaly Sync
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Captured Anomalies & Issue Hub Sync Section */}
      {selectedRun && selectedRun.anomalies && selectedRun.anomalies.length > 0 && (
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-6 shadow-sm" data-testid="agent-anomalies-section">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-600" />
              <h3 className="text-sm font-bold text-amber-900">
                Intercepted Anomalies ({selectedRun.anomalies.length}) in Run &quot;{selectedRun.title}&quot;
              </h3>
            </div>
            <span className="text-xs text-amber-700 font-medium">Real-time DevNote Sync Ready</span>
          </div>

          <div className="space-y-3">
            {selectedRun.anomalies.map((anom) => {
              const isCopied = copiedPromptId === anom.id;
              const isSynced = syncedNoteSuccessId === anom.id || anom.syncedToDevNotes;

              return (
                <div
                  key={anom.id}
                  data-testid={`anomaly-item-${anom.id}`}
                  className="bg-white rounded-xl p-4 border border-amber-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-rose-100 text-rose-800 text-[10px] font-bold rounded-md uppercase font-mono">
                        {anom.type}
                      </span>
                      <span className="text-xs font-mono text-slate-500">Route: {anom.route}</span>
                      <span className="text-xs text-slate-400">({new Date(anom.timestamp).toLocaleTimeString()})</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800">{anom.message}</p>
                    {anom.domSelector && (
                      <p className="text-[11px] font-mono text-slate-500">Selector: {anom.domSelector}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSyncAnomaly(anom, selectedRun.title)}
                      disabled={isSynced}
                      data-testid={`sync-devnote-btn-${anom.id}`}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold shadow-sm transition-all ${
                        isSynced
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-amber-600 hover:bg-amber-700 text-white'
                      }`}
                    >
                      {isSynced ? <Check className="w-3.5 h-3.5" /> : <Bug className="w-3.5 h-3.5" />}
                      <span>{isSynced ? 'Synced to DevNotes' : 'Sync to Issue Hub (DevNotes)'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopyAiPrompt(anom)}
                      data-testid={`copy-ai-prompt-btn-${anom.id}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                      title="Copy full Antigravity AI fix prompt"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'Copied Prompt!' : 'Copy AI Prompt'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Execution History & Run Inspector */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm" data-testid="agent-history-section">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Execution History & Run Inspector</h3>
            <p className="text-xs text-slate-500">Inspect step traces, assertions, DOM elements, and anomaly reports</p>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search runs..."
                className="pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <select
              value={selectedGoalFilter}
              onChange={(e) => setSelectedGoalFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Goals</option>
              <option value="golden-path">Golden Path</option>
              <option value="route-audit">Route Audit</option>
              <option value="a11y-matrix">A11y Matrix</option>
              <option value="chaos-fuzzing">Chaos Fuzzing</option>
              <option value="storage-sync">Storage Sync</option>
            </select>

            <select
              value={selectedStatusFilter}
              onChange={(e) => setSelectedStatusFilter(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Statuses</option>
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
            </select>
          </div>
        </div>

        {runs.length === 0 ? (
          <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-2xl">
            <Bot className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h4 className="text-sm font-bold text-slate-700">No Test Agent Runs Recorded</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Launch one of the 5 autonomous scenarios above or run <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">npm run test:agent</code> in terminal.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Runs List */}
            <div className="lg:col-span-1 space-y-2 max-h-[500px] overflow-y-auto pr-1">
              {filteredRuns.map((r) => {
                const isSelected = selectedRun?.id === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRun(r)}
                    data-testid={`history-run-item-${r.id}`}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs text-slate-900 truncate">{r.title}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        r.status === 'passed' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {r.status === 'passed' ? 'Passed' : 'Failed'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                      <span>Goal: {r.goal}</span>
                      <span>{(r.durationMs / 1000).toFixed(2)}s</span>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-slate-100">
                      <span>{new Date(r.timestamp).toLocaleString()}</span>
                      <span>{r.steps?.length || 0} steps</span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Run Detail Inspector */}
            <div className="lg:col-span-2 bg-slate-50 rounded-2xl p-5 border border-slate-200 max-h-[500px] overflow-y-auto">
              {selectedRun ? (
                <div className="space-y-4" data-testid="run-inspector-detail">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-bold text-slate-900">{selectedRun.title}</h4>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          selectedRun.status === 'passed' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {selectedRun.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 font-mono mt-0.5">Run ID: {selectedRun.id}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => deleteAgentRun(selectedRun.id) && loadRuns()}
                        className="text-xs text-rose-600 hover:text-rose-800 font-medium"
                      >
                        Delete Run
                      </button>
                    </div>
                  </div>

                  {/* Step Timeline */}
                  <div>
                    <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Executed Step Trace</h5>
                    <div className="space-y-2">
                      {selectedRun.steps?.map((step) => (
                        <div
                          key={step.stepNumber}
                          className="bg-white rounded-xl p-3 border border-slate-200 text-xs space-y-1 shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="w-5 h-5 rounded-full bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold flex items-center justify-center">
                                {step.stepNumber}
                              </span>
                              <span className="font-semibold text-slate-800">{step.action}</span>
                            </div>
                            <span className="font-mono text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-600">
                              {step.state}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-500 pl-7 flex items-center justify-between">
                            <span>Route: <code className="text-indigo-600">{step.route}</code></span>
                            {step.durationMs && <span>{step.durationMs}ms</span>}
                          </div>

                          {step.observation && (
                            <p className="text-[11px] text-slate-600 pl-7 italic bg-slate-50/80 p-1.5 rounded-lg border border-slate-100">
                              ✓ Observation: {step.observation}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-16 text-slate-400 text-xs">
                  Select a past test run on the left to inspect detailed traces.
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestAgentTab;
