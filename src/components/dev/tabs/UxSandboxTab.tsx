import React, { useState, useEffect } from 'react';
import {
  Gamepad2,
  Layers,
  Sliders,
  RotateCcw,
  X,
  Play,
  Lightbulb,
  User,
  Users,
  GitMerge,
  Bot,
  Clock,
  TrendingUp,
} from 'lucide-react';
import { AppleCatcher } from '../../minigames/AppleCatcher';
import { BubblePopper } from '../../minigames/BubblePopper';
import { MeditativeIntermission } from '../../minigames/MeditativeIntermission';
import { DidYouKnowModal } from '../../DidYouKnowModal';
import { AvatarCustomizerModal } from '../../AvatarCustomizerModal';
import { StudentSwitcherModal } from '../../StudentSwitcherModal';
import { MergePreviewDialog } from '../../MergePreviewDialog';
import { AiPromptModal } from '../../AiPromptModal';
import { TimeUpBanner } from '../../TimeUpBanner';
import LevelProposal from '../../../pages/LevelProposal';

export const UxSandboxTab: React.FC = () => {
  // Active minigame overlay state
  const [activeMinigame, setActiveMinigame] = useState<'apple' | 'bubble' | 'meditation' | null>(null);

  // Modal dialog preview states
  const [showDidYouKnow, setShowDidYouKnow] = useState(false);
  const [showAvatarCustomizer, setShowAvatarCustomizer] = useState(false);
  const [showStudentSwitcher, setShowStudentSwitcher] = useState(false);
  const [showMergePreview, setShowMergePreview] = useState(false);
  const [showAiPromptModal, setShowAiPromptModal] = useState(false);
  const [showTimeUpBanner, setShowTimeUpBanner] = useState(false);
  const [showLevelProposalModal, setShowLevelProposalModal] = useState(false);

  // Accessibility Matrix State (tracks active CSS classes on document.documentElement)
  const [a11yDyslexic, setA11yDyslexic] = useState(false);
  const [a11yHighContrast, setA11yHighContrast] = useState(false);
  const [a11yReducedSensory, setA11yReducedSensory] = useState(false);
  const [a11yLargeText, setA11yLargeText] = useState(false);

  // Sync a11y classes to document.documentElement
  useEffect(() => {
    const root = document.documentElement;

    if (a11yDyslexic) root.classList.add('font-dyslexic');
    else root.classList.remove('font-dyslexic');

    if (a11yHighContrast) root.classList.add('theme-high-contrast');
    else root.classList.remove('theme-high-contrast');

    if (a11yReducedSensory) root.classList.add('reduced-sensory');
    else root.classList.remove('reduced-sensory');

    if (a11yLargeText) root.classList.add('text-scale-large');
    else root.classList.remove('text-scale-large');
  }, [a11yDyslexic, a11yHighContrast, a11yReducedSensory, a11yLargeText]);

  const handleResetA11y = () => {
    setA11yDyslexic(false);
    setA11yHighContrast(false);
    setA11yReducedSensory(false);
    setA11yLargeText(false);

    const root = document.documentElement;
    root.classList.remove('font-dyslexic', 'theme-high-contrast', 'reduced-sensory', 'text-scale-large');
  };

  return (
    <div className="space-y-6" data-testid="ux-sandbox-tab">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold">🎮</span>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Modals, Minigames & UX Sandbox
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Trigger any modal dialog, launch standalone gamification minigames, and test the 4-way Accessibility Matrix with real-time UI overrides.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleResetA11y}
              data-testid="reset-a11y-matrix-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset A11y Overrides
            </button>
          </div>
        </div>
      </div>

      {/* Section 1: Minigame Launchers */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Intermission Minigame Launchers
          </h3>
        </div>
        <p className="text-xs text-slate-500">
          Launch intermission minigames in a live interactive overlay with score tracking, sound effects, and smooth unmount controls.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
          {/* Apple Catcher */}
          <div className="p-5 bg-gradient-to-br from-red-50 to-orange-50/30 border border-red-200 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <div className="text-2xl mb-1">🍎</div>
              <h4 className="font-bold text-slate-900 text-sm">Apple Catcher</h4>
              <p className="text-xs text-slate-600 mt-1">
                Move basket to catch falling apples and bonus golden apples.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveMinigame('apple')}
              data-testid="launch-apple-catcher-btn"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Launch Apple Catcher
            </button>
          </div>

          {/* Bubble Popper */}
          <div className="p-5 bg-gradient-to-br from-blue-50 to-indigo-50/30 border border-blue-200 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <div className="text-2xl mb-1">🫧</div>
              <h4 className="font-bold text-slate-900 text-sm">Bubble Popper</h4>
              <p className="text-xs text-slate-600 mt-1">
                Pop colorful floating bubbles before they float off-screen.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveMinigame('bubble')}
              data-testid="launch-bubble-popper-btn"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Launch Bubble Popper
            </button>
          </div>

          {/* Meditative Intermission */}
          <div className="p-5 bg-gradient-to-br from-emerald-50 to-teal-50/30 border border-emerald-200 rounded-2xl flex flex-col justify-between space-y-3">
            <div>
              <div className="text-2xl mb-1">🧘</div>
              <h4 className="font-bold text-slate-900 text-sm">Meditative Intermission</h4>
              <p className="text-xs text-slate-600 mt-1">
                Breathing rhythm visualizer with synthesized gong audio.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveMinigame('meditation')}
              data-testid="launch-meditation-btn"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-colors"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Launch Meditation
            </button>
          </div>
        </div>
      </div>

      {/* Section 2: Modal Dialog Previews */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600" />
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
            Modal Dialogs & Component Previews
          </h3>
        </div>
        <p className="text-xs text-slate-500">
          Trigger any app modal or system overlay in isolation with prefilled mock data.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 pt-1">
          {/* Did You Know */}
          <button
            type="button"
            onClick={() => setShowDidYouKnow(true)}
            data-testid="preview-did-you-know-btn"
            className="p-3 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-left transition-all space-y-1.5"
          >
            <Lightbulb className="w-5 h-5 text-amber-500" />
            <h4 className="font-bold text-slate-800 text-xs">Did You Know Mascot</h4>
            <p className="text-[11px] text-slate-500">Mascot motivational advice</p>
          </button>

          {/* Avatar Customizer */}
          <button
            type="button"
            onClick={() => setShowAvatarCustomizer(true)}
            data-testid="preview-avatar-customizer-btn"
            className="p-3 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-left transition-all space-y-1.5"
          >
            <User className="w-5 h-5 text-indigo-600" />
            <h4 className="font-bold text-slate-800 text-xs">Avatar Shop Modal</h4>
            <p className="text-[11px] text-slate-500">Hats, pets & backgrounds</p>
          </button>

          {/* Student Switcher */}
          <button
            type="button"
            onClick={() => setShowStudentSwitcher(true)}
            data-testid="preview-student-switcher-btn"
            className="p-3 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-left transition-all space-y-1.5"
          >
            <Users className="w-5 h-5 text-teal-600" />
            <h4 className="font-bold text-slate-800 text-xs">Student Switcher</h4>
            <p className="text-[11px] text-slate-500">Profile manager & roster</p>
          </button>

          {/* Merge Preview */}
          <button
            type="button"
            onClick={() => setShowMergePreview(true)}
            data-testid="preview-merge-dialog-btn"
            className="p-3 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-left transition-all space-y-1.5"
          >
            <GitMerge className="w-5 h-5 text-purple-600" />
            <h4 className="font-bold text-slate-800 text-xs">Merge Sync Dialog</h4>
            <p className="text-[11px] text-slate-500">Conflict resolution UI</p>
          </button>

          {/* AI Prompt Modal */}
          <button
            type="button"
            onClick={() => setShowAiPromptModal(true)}
            data-testid="preview-ai-prompt-btn"
            className="p-3 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-left transition-all space-y-1.5"
          >
            <Bot className="w-5 h-5 text-blue-600" />
            <h4 className="font-bold text-slate-800 text-xs">AI Prompt Generator</h4>
            <p className="text-[11px] text-slate-500">Socratic prompt modal</p>
          </button>

          {/* Time Up Banner */}
          <button
            type="button"
            onClick={() => setShowTimeUpBanner(!showTimeUpBanner)}
            data-testid="preview-time-up-btn"
            className="p-3 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-left transition-all space-y-1.5"
          >
            <Clock className="w-5 h-5 text-rose-500" />
            <h4 className="font-bold text-slate-800 text-xs">Time Up Banner</h4>
            <p className="text-[11px] text-slate-500">Toggle inline time-up alert</p>
          </button>

          {/* Level Proposal */}
          <button
            type="button"
            onClick={() => setShowLevelProposalModal(true)}
            data-testid="preview-level-proposal-btn"
            className="p-3 bg-slate-50 hover:bg-indigo-50/60 border border-slate-200 hover:border-indigo-300 rounded-2xl text-left transition-all space-y-1.5"
          >
            <TrendingUp className="w-5 h-5 text-emerald-600" />
            <h4 className="font-bold text-slate-800 text-xs">Level Proposal Card</h4>
            <p className="text-[11px] text-slate-500">Stroop level calibration</p>
          </button>
        </div>

        {/* Inline Time Up Banner Preview */}
        {showTimeUpBanner && (
          <div className="p-4 bg-amber-50 rounded-2xl border border-amber-200 mt-3 animate-in fade-in">
            <p className="text-xs font-bold text-amber-800 mb-2">Live Time Up Banner Preview:</p>
            <TimeUpBanner
              message="Richtzeit überschritten – Du kannst weiterknobeln oder zur nächsten Aufgabe wechseln"
              onFinishNow={() => setShowTimeUpBanner(false)}
              onFinishCurrentQuestion={() => setShowTimeUpBanner(false)}
            />
          </div>
        )}
      </div>

      {/* Section 3: Accessibility Matrix & Live Preview Card */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Accessibility Matrix & Typography Overrides
            </h3>
          </div>
          <span className="text-xs text-slate-400">Toggles live body CSS classes</span>
        </div>

        {/* 4 Interactive A11y Toggles */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-1">
          {/* Toggle 1: Dyslexia-friendly Font */}
          <label
            data-testid="toggle-dyslexic-font"
            className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer ${
              a11yDyslexic
                ? 'bg-indigo-50 border-indigo-300 text-indigo-900 shadow-sm'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-200'
            }`}
          >
            <input
              type="checkbox"
              checked={a11yDyslexic}
              onChange={(e) => setA11yDyslexic(e.target.checked)}
              className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <span className="font-bold text-xs block">🔤 Dyslexia-friendly Font</span>
              <span className="text-[11px] text-slate-500">Wide spacing & clear letterforms</span>
            </div>
          </label>

          {/* Toggle 2: High Contrast */}
          <label
            data-testid="toggle-high-contrast"
            className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer ${
              a11yHighContrast
                ? 'bg-indigo-50 border-indigo-300 text-indigo-900 shadow-sm'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-200'
            }`}
          >
            <input
              type="checkbox"
              checked={a11yHighContrast}
              onChange={(e) => setA11yHighContrast(e.target.checked)}
              className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <span className="font-bold text-xs block">🌓 High Contrast Theme</span>
              <span className="text-[11px] text-slate-500">Sharpened text & dark background</span>
            </div>
          </label>

          {/* Toggle 3: Reduced Sensory */}
          <label
            data-testid="toggle-reduced-sensory"
            className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer ${
              a11yReducedSensory
                ? 'bg-indigo-50 border-indigo-300 text-indigo-900 shadow-sm'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-200'
            }`}
          >
            <input
              type="checkbox"
              checked={a11yReducedSensory}
              onChange={(e) => setA11yReducedSensory(e.target.checked)}
              className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <span className="font-bold text-xs block">🧘 Reduced Sensory Mode</span>
              <span className="text-[11px] text-slate-500">Deactivates all bouncy animations</span>
            </div>
          </label>

          {/* Toggle 4: Large Text */}
          <label
            data-testid="toggle-large-text"
            className={`flex items-start gap-3 p-3.5 rounded-2xl border transition-all cursor-pointer ${
              a11yLargeText
                ? 'bg-indigo-50 border-indigo-300 text-indigo-900 shadow-sm'
                : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-200'
            }`}
          >
            <input
              type="checkbox"
              checked={a11yLargeText}
              onChange={(e) => setA11yLargeText(e.target.checked)}
              className="mt-0.5 rounded text-indigo-600 focus:ring-indigo-500"
            />
            <div>
              <span className="font-bold text-xs block">🔍 Large Text Scale (+15%)</span>
              <span className="text-[11px] text-slate-500">Increases base font size</span>
            </div>
          </label>
        </div>

        {/* Live A11y Preview Box */}
        <div
          data-testid="a11y-preview-card"
          className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="text-xs font-bold text-slate-800">
              Live Accessibility Rendering Preview Card
            </span>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold">
                Live DOM Render
              </span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <p className="text-base font-bold text-slate-900">
              Beispielaufgabe: Berechne den Flächeninhalt eines rechtwinkligen Dreiecks mit den Katheten a = 6 cm und b = 8 cm.
            </p>
            <p className="text-slate-600">
              Formel: <code className="font-mono bg-white px-2 py-0.5 border rounded font-bold">A = (a * b) / 2 = 24 cm²</code>
            </p>
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                className="px-4 py-2 bg-indigo-600 text-white rounded-xl font-bold text-xs shadow-sm hover:bg-indigo-700"
              >
                Beispiel Button
              </button>
              <span className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 rounded-xl text-xs font-semibold">
                Status Badge [D/R]
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Minigame Fullscreen Overlay Modal */}
      {activeMinigame && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/80 backdrop-blur-md p-4 animate-in fade-in"
          data-testid="minigame-overlay-modal"
        >
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-900 text-white">
              <div className="flex items-center gap-2">
                <span className="text-xl">
                  {activeMinigame === 'apple' ? '🍎' : activeMinigame === 'bubble' ? '🫧' : '🧘'}
                </span>
                <h3 className="font-bold text-base">
                  {activeMinigame === 'apple'
                    ? 'Apple Catcher Minigame'
                    : activeMinigame === 'bubble'
                    ? 'Bubble Popper Minigame'
                    : 'Meditative Intermission'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveMinigame(null)}
                data-testid="close-minigame-btn"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
                title="Close Minigame"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 flex-1 overflow-y-auto">
              {activeMinigame === 'apple' && <AppleCatcher />}
              {activeMinigame === 'bubble' && <BubblePopper />}
              {activeMinigame === 'meditation' && (
                <MeditativeIntermission
                  nextModuleTitle="Mathe Test"
                  onComplete={() => setActiveMinigame(null)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Did You Know Modal */}
      <DidYouKnowModal
        isOpen={showDidYouKnow}
        questionText="Was ist 3/4 + 1/2?"
        userAnswer="4/6"
        correctAnswer="5/4 oder 1 1/4"
        explanation="Zähler addieren geht erst nach Gleichnamigmachen: 3/4 + 2/4 = 5/4"
        hint="Achte darauf, Brüche vor dem Addieren immer auf denselben Hauptnenner zu erweitern!"
        onContinue={() => setShowDidYouKnow(false)}
      />

      {/* Avatar Customizer Modal */}
      <AvatarCustomizerModal
        isOpen={showAvatarCustomizer}
        onClose={() => setShowAvatarCustomizer(false)}
      />

      {/* Student Switcher Modal */}
      <StudentSwitcherModal
        isOpen={showStudentSwitcher}
        onClose={() => setShowStudentSwitcher(false)}
      />

      {/* Merge Preview Dialog */}
      <MergePreviewDialog
        isOpen={showMergePreview}
        onClose={() => setShowMergePreview(false)}
        onConfirm={(mode) => {
          setShowMergePreview(false);
          alert(`Merge confirmed with mode: ${mode}`);
        }}
        stats={{
          studentsAdded: 2,
          studentsUpdated: 1,
          sessionsAdded: 4,
        }}
      />

      {/* AI Prompt Modal */}
      <AiPromptModal
        isOpen={showAiPromptModal}
        onClose={() => setShowAiPromptModal(false)}
        context={{
          studentName: 'Maximilian Mustermann',
          mathLevel: 4,
          englishLevel: 5,
          accuracy: 78,
          weakTopics: ['Bruchrechnen', 'Past Tense'],
          strongTopics: ['Addition', 'Vokabeln'],
        }}
      />

      {/* Level Proposal Modal Preview */}
      {showLevelProposalModal && (
        <div
          className="fixed inset-0 z-[99999] flex items-center justify-center bg-slate-900/70 backdrop-blur-sm p-4 overflow-y-auto"
          onClick={() => setShowLevelProposalModal(false)}
          data-testid="level-proposal-modal"
        >
          <div
            className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl p-6 border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-slate-800 text-base">Level Proposal Component Preview</h3>
              <button
                type="button"
                onClick={() => setShowLevelProposalModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <LevelProposal />
          </div>
        </div>
      )}
    </div>
  );
};

export default UxSandboxTab;
