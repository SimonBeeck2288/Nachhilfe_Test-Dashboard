import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Wrench,
  CheckSquare,
  ClipboardList,
  Search,
  Zap,
  Gamepad2,
  Plus,
  Download,
  ArrowLeft,
  User,
  Bot,
} from 'lucide-react';
import { FeatureMatrixTab } from '../components/dev/tabs/FeatureMatrixTab';
import { IssueHubTab } from '../components/dev/tabs/IssueHubTab';
import { QuestionCatalogTab } from '../components/dev/tabs/QuestionCatalogTab';
import { SessionSimulatorTab } from '../components/dev/tabs/SessionSimulatorTab';
import { UxSandboxTab } from '../components/dev/tabs/UxSandboxTab';
import { TestAgentTab } from '../components/dev/tabs/TestAgentTab';
import { DevNoteModal } from '../components/dev/DevNoteModal';
import { StudentSwitcherModal } from '../components/StudentSwitcherModal';
import { exportDevDataJson, getDevNotes, getFeatureTestStatuses } from '../utils/devStorage';
import { getAllFeatureTestCases } from '../data/devFeatureTestCases';
import { useTestSession } from '../context/TestSessionContext';

export type DevWorkbenchTabId =
  | 'feature-matrix'
  | 'issue-hub'
  | 'test-agent'
  | 'question-sandbox'
  | 'session-simulator'
  | 'ux-sandbox';

interface TabItem {
  id: DevWorkbenchTabId;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const TABS: TabItem[] = [
  {
    id: 'feature-matrix',
    label: 'Feature Matrix',
    shortLabel: 'Matrix',
    icon: CheckSquare,
    description: 'Interactive test runner & feature verification matrix',
  },
  {
    id: 'issue-hub',
    label: 'Issue Hub',
    shortLabel: 'Issues',
    icon: ClipboardList,
    description: 'Logged notes, screenshot inspector & Antigravity prompts',
  },
  {
    id: 'test-agent',
    label: '🤖 Test Agent',
    shortLabel: 'Agent',
    icon: Bot,
    description: 'Autonomous browser test agent runner, execution history & anomaly sync',
  },
  {
    id: 'question-sandbox',
    label: 'Question Sandbox',
    shortLabel: 'Questions',
    icon: Search,
    description: 'Catalog, live text tweaking & interactive question testing',
  },
  {
    id: 'session-simulator',
    label: 'Session Simulator',
    shortLabel: 'Sessions',
    icon: Zap,
    description: '1-click session injector & mock state generator',
  },
  {
    id: 'ux-sandbox',
    label: 'UX Sandbox',
    shortLabel: 'UX / A11y',
    icon: Gamepad2,
    description: 'Modals, intermission minigames & A11y matrix',
  },
];

export const DevWorkbench: React.FC = () => {
  const navigate = useNavigate();
  const { currentStudent } = useTestSession();

  const [activeTab, setActiveTab] = useState<DevWorkbenchTabId>('feature-matrix');
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);

  // Quick stats
  const [openNotesCount, setOpenNotesCount] = useState(0);
  const [passedFeaturesCount, setPassedFeaturesCount] = useState(0);
  const [totalFeaturesCount, setTotalFeaturesCount] = useState(0);

  const refreshQuickStats = () => {
    const notes = getDevNotes();
    setOpenNotesCount(notes.filter((n) => n.status === 'open').length);

    const testCases = getAllFeatureTestCases();
    setTotalFeaturesCount(testCases.length);
    const statuses = getFeatureTestStatuses();
    const passed = testCases.filter((tc) => (statuses[tc.id] || tc.status) === 'passed').length;
    setPassedFeaturesCount(passed);
  };

  useEffect(() => {
    refreshQuickStats();
  }, [activeTab]);

  const handleQuickExportJson = () => {
    const jsonString = exportDevDataJson();
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nachhilfe-dev-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-800 pb-16" data-testid="dev-workbench">
      {/* Top Sticky Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Logo & Title */}
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-900 text-white rounded-xl shadow-sm flex items-center justify-center font-mono">
                <Wrench className="w-5 h-5 text-indigo-400" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-base font-bold text-slate-900 tracking-tight leading-none">
                    Developer Workbench
                  </h1>
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 font-mono text-[10px] font-bold rounded-md border border-indigo-100">
                    DEV v2.0
                  </span>
                </div>
                <p className="text-xs text-slate-400 font-medium">
                  Engineering & Quality Assurance Suite
                </p>
              </div>
            </div>

            {/* Middle: Active Student Badge */}
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs">
              <User className="w-3.5 h-3.5 text-indigo-600" />
              <span className="text-slate-500 font-medium">Active Student:</span>
              <span className="font-bold text-slate-800">
                {currentStudent?.name || 'Maximilian Mustermann'}
              </span>
              <button
                type="button"
                onClick={() => setIsStudentModalOpen(true)}
                data-testid="dev-switch-student-btn"
                className="ml-1 text-indigo-600 hover:text-indigo-800 font-semibold underline"
              >
                Switch
              </button>
            </div>

            {/* Quick Actions Header Toolbar */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsNoteModalOpen(true)}
                data-testid="workbench-new-note-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>+ Log Note</span>
              </button>

              <button
                type="button"
                onClick={handleQuickExportJson}
                data-testid="workbench-export-json-btn"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                title="Quick Export JSON Backup"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Backup JSON</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/')}
                data-testid="workbench-back-to-app-btn"
                className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                title="Return to Student Dashboard"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Student App</span>
              </button>
            </div>
          </div>

          {/* Tab Navigation List */}
          <div
            className="flex space-x-1 sm:space-x-2 overflow-x-auto py-2 border-t border-slate-100"
            role="tablist"
            aria-label="Developer Workbench Navigation"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  data-testid={`tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                      : 'bg-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                  <span>{tab.label}</span>
                  {tab.id === 'feature-matrix' && (
                    <span
                      className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        isActive ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {passedFeaturesCount}/{totalFeaturesCount}
                    </span>
                  )}
                  {tab.id === 'issue-hub' && openNotesCount > 0 && (
                    <span
                      className={`ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                        isActive ? 'bg-rose-500 text-white' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {openNotesCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {activeTab === 'feature-matrix' && <FeatureMatrixTab />}
        {activeTab === 'issue-hub' && <IssueHubTab />}
        {activeTab === 'test-agent' && <TestAgentTab />}
        {activeTab === 'question-sandbox' && <QuestionCatalogTab />}
        {activeTab === 'session-simulator' && <SessionSimulatorTab />}
        {activeTab === 'ux-sandbox' && <UxSandboxTab />}
      </main>

      {/* DevNoteModal */}
      <DevNoteModal
        isOpen={isNoteModalOpen}
        onClose={() => setIsNoteModalOpen(false)}
        onSave={() => {
          setIsNoteModalOpen(false);
          refreshQuickStats();
        }}
      />

      {/* Student Switcher Modal */}
      <StudentSwitcherModal
        isOpen={isStudentModalOpen}
        onClose={() => setIsStudentModalOpen(false)}
      />
    </div>
  );
};

export default DevWorkbench;
