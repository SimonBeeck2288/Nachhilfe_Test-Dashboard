import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  RefreshCw,
  Bug,
  CheckCircle2,
  XCircle,
  Edit3,
  Sliders,
  ChevronDown,
  ChevronUp,
  RotateCcw,
} from 'lucide-react';
import { englishQuestions, generateMathQuestion, type Question, type QuestionType } from '../../../data/questions';
import { QuestionRenderer } from '../../QuestionRenderer';
import { evaluateEnglishAnswer } from '../../../utils/evaluation';
import { DevNoteModal } from '../DevNoteModal';
import type { DevNote } from '../../../types/dev';

const SUBJECT_OPTIONS = [
  { id: 'all', label: 'All Subjects' },
  { id: 'math', label: '📐 Mathematics' },
  { id: 'english', label: '📖 English' },
];

const LEVEL_OPTIONS = [
  { id: 'all', label: 'All Levels (1-7)' },
  { id: '1', label: 'Level 1 (Basic / 5th Gr.)' },
  { id: '2', label: 'Level 2' },
  { id: '3', label: 'Level 3' },
  { id: '4', label: 'Level 4' },
  { id: '5', label: 'Level 5' },
  { id: '6', label: 'Level 6' },
  { id: '7', label: 'Level 7 (Adv. / 8th Gr.)' },
];

const TYPE_OPTIONS: Array<{ id: 'all' | QuestionType; label: string }> = [
  { id: 'all', label: 'All Question Types' },
  { id: 'multiple-choice', label: 'Multiple Choice' },
  { id: 'input', label: 'Text / Number Input' },
  { id: 'drag-sort', label: 'Drag & Sort' },
  { id: 'matching', label: 'Matching Pairs' },
  { id: 'fraction-pie', label: 'Fraction Pie Interactive' },
];

export const QuestionCatalogTab: React.FC = () => {
  // Pool of generated Math questions + static English questions
  const [mathQuestionsPool, setMathQuestionsPool] = useState<Question[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<'all' | 'math' | 'english'>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | QuestionType>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Selected question in sandbox
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);

  // Live text tweaking state
  const [tweakedText, setTweakedText] = useState('');
  const [tweakedDirectText, setTweakedDirectText] = useState('');
  const [sandboxModeVariant, setSandboxModeVariant] = useState<'standard' | 'direct'>('standard');

  // Interactive sandbox submission feedback
  const [submittedAnswer, setSubmittedAnswer] = useState<string | null>(null);
  const [isSubmissionCorrect, setIsSubmissionCorrect] = useState<boolean | null>(null);
  const [showSolutionInspector, setShowSolutionInspector] = useState(true);

  // DevNote modal prefill state
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [initialNoteForModal, setInitialNoteForModal] = useState<Partial<DevNote> | null>(null);

  // Generate a robust pool of Math questions across all levels 1 to 7
  const generateMathPool = () => {
    const pool: Question[] = [];
    const asked = new Set<string>();

    for (let lvl = 1; lvl <= 7; lvl++) {
      for (let i = 0; i < 6; i++) {
        const q = generateMathQuestion(lvl, asked);
        if (q) {
          asked.add(q.id);
          pool.push(q);
        }
      }
    }
    setMathQuestionsPool(pool);
  };

  useEffect(() => {
    generateMathPool();
  }, []);

  // Combined questions pool
  const allQuestions = useMemo(() => {
    return [...mathQuestionsPool, ...englishQuestions];
  }, [mathQuestionsPool]);

  // Set initial selected question once pool is populated
  useEffect(() => {
    if (!selectedQuestion && allQuestions.length > 0) {
      handleSelectQuestion(allQuestions[0]);
    }
  }, [allQuestions, selectedQuestion]);

  // Dynamic topic list
  const distinctTopics = useMemo(() => {
    const topics = new Set<string>();
    allQuestions.forEach((q) => {
      if (q.topic) topics.add(q.topic);
    });
    return Array.from(topics).sort();
  }, [allQuestions]);

  // Filtered list
  const filteredQuestions = useMemo(() => {
    return allQuestions.filter((q) => {
      if (selectedSubject !== 'all' && q.subject !== selectedSubject) return false;
      if (selectedLevel !== 'all' && q.level.toString() !== selectedLevel) return false;
      if (selectedType !== 'all' && q.type !== selectedType) return false;
      if (selectedTopic !== 'all' && q.topic !== selectedTopic) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesText = q.text.toLowerCase().includes(query);
        const matchesDirect = q.directText ? q.directText.toLowerCase().includes(query) : false;
        const matchesId = q.id.toLowerCase().includes(query);
        const matchesTopic = q.topic.toLowerCase().includes(query);
        if (!matchesText && !matchesDirect && !matchesId && !matchesTopic) {
          return false;
        }
      }
      return true;
    });
  }, [allQuestions, selectedSubject, selectedLevel, selectedType, selectedTopic, searchQuery]);

  // Handle selecting a question
  const handleSelectQuestion = (q: Question) => {
    setSelectedQuestion(q);
    setTweakedText(q.text || '');
    setTweakedDirectText(q.directText || '');
    setSubmittedAnswer(null);
    setIsSubmissionCorrect(null);
  };

  // Effective question for rendering (merges live tweaked text)
  const activeRenderingQuestion: Question | null = useMemo(() => {
    if (!selectedQuestion) return null;
    return {
      ...selectedQuestion,
      text: tweakedText,
      directText: tweakedDirectText || undefined,
    };
  }, [selectedQuestion, tweakedText, tweakedDirectText]);

  // Handle answer submission in sandbox
  const handleSandboxSubmit = (userAnswer: string) => {
    if (!selectedQuestion) return;
    setSubmittedAnswer(userAnswer);

    let isCorrect = false;
    const correctTarget = selectedQuestion.correctAnswer;

    if (selectedQuestion.subject === 'english') {
      isCorrect = evaluateEnglishAnswer(userAnswer, correctTarget);
    } else {
      // Math Evaluation
      if (Array.isArray(correctTarget)) {
        isCorrect = correctTarget.some(
          (ans) => ans.trim().toLowerCase() === userAnswer.trim().toLowerCase()
        );
      } else {
        const normUser = userAnswer.trim().toLowerCase().replace(',', '.');
        const normCorrect = String(correctTarget).trim().toLowerCase().replace(',', '.');
        isCorrect = normUser === normCorrect;
      }
    }

    setIsSubmissionCorrect(isCorrect);
  };

  // Reset Sandbox
  const handleResetSandbox = () => {
    setSubmittedAnswer(null);
    setIsSubmissionCorrect(null);
    if (selectedQuestion) {
      setTweakedText(selectedQuestion.text || '');
      setTweakedDirectText(selectedQuestion.directText || '');
    }
  };

  // Open Log Note modal with prefilled question context
  const handleLogQuestionIssue = () => {
    if (!selectedQuestion) return;
    setInitialNoteForModal({
      title: `[Question ${selectedQuestion.id}] Issue in ${selectedQuestion.topic}`,
      category: 'question_content',
      priority: 'medium',
      route: selectedQuestion.subject === 'math' ? '/math' : '/english',
      component: 'QuestionRenderer',
      description: `Observed question text:\n"${activeRenderingQuestion?.text}"\n\nDirect text variant:\n"${activeRenderingQuestion?.directText || 'N/A'}"\n\nExpected answer: ${Array.isArray(selectedQuestion.correctAnswer) ? selectedQuestion.correctAnswer.join(', ') : selectedQuestion.correctAnswer}`,
      questionMetadata: {
        questionId: selectedQuestion.id,
        subject: selectedQuestion.subject,
        topic: selectedQuestion.topic,
        level: selectedQuestion.level,
        questionText: activeRenderingQuestion?.text,
        correctAnswer: selectedQuestion.correctAnswer,
      },
    });
    setIsNoteModalOpen(true);
  };

  return (
    <div className="space-y-6" data-testid="question-catalog-tab">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold">🔍</span>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Question Catalog & Interactive Sandbox
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Browse Math & English questions across all levels, test interactive rendering, edit question phrasing in real time, and log defects.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={generateMathPool}
              data-testid="regenerate-math-pool-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Generate Fresh Math Pool
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search text, ID, topic..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="catalog-search-input"
              className="pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 w-full focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value as 'all' | 'math' | 'english')}
            data-testid="catalog-subject-filter"
            aria-label="Filter by subject"
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {SUBJECT_OPTIONS.map((sub) => (
              <option key={sub.id} value={sub.id}>
                {sub.label}
              </option>
            ))}
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            data-testid="catalog-level-filter"
            aria-label="Filter by level"
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {LEVEL_OPTIONS.map((lvl) => (
              <option key={lvl.id} value={lvl.id}>
                {lvl.label}
              </option>
            ))}
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as 'all' | QuestionType)}
            data-testid="catalog-type-filter"
            aria-label="Filter by type"
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            {TYPE_OPTIONS.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>

          <select
            value={selectedTopic}
            onChange={(e) => setSelectedTopic(e.target.value)}
            data-testid="catalog-topic-filter"
            aria-label="Filter by topic"
            className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Topics ({distinctTopics.length})</option>
            {distinctTopics.map((top) => (
              <option key={top} value={top}>
                {top}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main 2-Column Catalog & Sandbox Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Questions List (5 cols) */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-500">
            <span>Questions Catalog ({filteredQuestions.length})</span>
            <span>Click to test & edit</span>
          </div>

          <div
            className="space-y-2.5 max-h-[720px] overflow-y-auto pr-1"
            data-testid="catalog-questions-list"
          >
            {filteredQuestions.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center text-xs text-slate-400">
                No questions found matching your filter criteria.
              </div>
            ) : (
              filteredQuestions.map((q) => {
                const isSelected = selectedQuestion?.id === q.id;
                return (
                  <div
                    key={q.id}
                    onClick={() => handleSelectQuestion(q)}
                    data-testid={`question-item-${q.id}`}
                    className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50/80 border-indigo-500 shadow-sm ring-2 ring-indigo-500/20'
                        : 'bg-white border-slate-200 hover:border-indigo-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[10px] font-mono font-bold">
                          {q.id}
                        </span>
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded text-[10px] font-semibold">
                          Lvl {q.level}
                        </span>
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 rounded text-[10px] font-medium">
                          {q.subject}
                        </span>
                      </div>
                      <span className="text-[11px] font-medium text-slate-500 truncate max-w-[120px]">
                        {q.topic}
                      </span>
                    </div>

                    <p className="text-xs text-slate-800 font-medium line-clamp-2 leading-relaxed">
                      {q.text}
                    </p>

                    {q.directText && (
                      <p className="text-[11px] text-indigo-700 italic line-clamp-1 mt-1 font-mono">
                        Direct: {q.directText}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Live Sandbox & Text Tweaker (7 cols) */}
        <div className="lg:col-span-7 space-y-4">
          {selectedQuestion && activeRenderingQuestion ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
              {/* Sandbox Top Action Bar */}
              <div className="p-4 bg-gradient-to-r from-slate-900 to-indigo-950 text-white flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 bg-indigo-500/30 text-indigo-200 border border-indigo-400/30 rounded-lg text-xs font-mono font-bold">
                    {selectedQuestion.id}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold tracking-tight">
                      {selectedQuestion.topic} (Level {selectedQuestion.level})
                    </h3>
                    <p className="text-[11px] text-indigo-200/70">
                      Subject: {selectedQuestion.subject.toUpperCase()} • Type: {selectedQuestion.type}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Mode Variant Toggle */}
                  <div className="flex items-center bg-white/10 p-0.5 rounded-lg border border-white/20 text-xs">
                    <button
                      type="button"
                      onClick={() => setSandboxModeVariant('standard')}
                      data-testid="sandbox-mode-standard-btn"
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        sandboxModeVariant === 'standard'
                          ? 'bg-white text-slate-900 font-bold shadow-sm'
                          : 'text-indigo-200 hover:text-white'
                      }`}
                    >
                      Standard
                    </button>
                    <button
                      type="button"
                      onClick={() => setSandboxModeVariant('direct')}
                      data-testid="sandbox-mode-direct-btn"
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        sandboxModeVariant === 'direct'
                          ? 'bg-white text-slate-900 font-bold shadow-sm'
                          : 'text-indigo-200 hover:text-white'
                      }`}
                    >
                      Direkt [D/R]
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleLogQuestionIssue}
                    data-testid="log-question-issue-btn"
                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors"
                  >
                    <Bug className="w-3.5 h-3.5" />
                    Log Issue
                  </button>
                </div>
              </div>

              {/* Live Interactive Question Renderer Sandbox */}
              <div className="p-6 space-y-4" data-testid="question-sandbox-renderer-container">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                  <span>Interactive Question Sandbox</span>
                  <button
                    type="button"
                    onClick={handleResetSandbox}
                    data-testid="reset-sandbox-btn"
                    className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Reset State
                  </button>
                </div>

                {/* QuestionRenderer Component */}
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200">
                  <QuestionRenderer
                    question={activeRenderingQuestion}
                    onAnswerSubmit={handleSandboxSubmit}
                    modeVariant={sandboxModeVariant}
                  />
                </div>

                {/* Instant Submission Feedback Banner */}
                {submittedAnswer !== null && (
                  <div
                    data-testid="sandbox-submission-feedback"
                    className={`p-4 rounded-2xl border text-xs flex items-start gap-3 animate-in fade-in ${
                      isSubmissionCorrect
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-rose-50 border-rose-300 text-rose-900'
                    }`}
                  >
                    {isSubmissionCorrect ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <p className="font-bold text-sm">
                        {isSubmissionCorrect ? 'Correct! 🎉' : 'Incorrect ❌'}
                      </p>
                      <p>
                        Submitted answer: <code className="font-mono bg-white/70 px-1 py-0.5 rounded font-bold">{submittedAnswer}</code>
                      </p>
                      {!isSubmissionCorrect && (
                        <p>
                          Correct target:{' '}
                          <code className="font-mono bg-white/70 px-1 py-0.5 rounded font-bold">
                            {Array.isArray(selectedQuestion.correctAnswer)
                              ? selectedQuestion.correctAnswer.join(' OR ')
                              : selectedQuestion.correctAnswer}
                          </code>
                        </p>
                      )}
                      {selectedQuestion.explanation && (
                        <p className="italic text-slate-700 pt-1">
                          Explanation: {selectedQuestion.explanation}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Live Question Text & Phrasing Tweaking Panel */}
              <div className="p-6 bg-slate-50/50 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Edit3 className="w-3.5 h-3.5 text-indigo-600" />
                    Live Text & Phrasing Tweaker
                  </h4>
                  <span className="text-[11px] text-slate-400">Edits update sandbox immediately</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      Standard Question Text:
                    </label>
                    <textarea
                      rows={2}
                      value={tweakedText}
                      onChange={(e) => setTweakedText(e.target.value)}
                      data-testid="tweaked-question-text-input"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-600 font-semibold mb-1">
                      Direct & Reduced Sensory Text (`directText`):
                    </label>
                    <textarea
                      rows={2}
                      value={tweakedDirectText}
                      onChange={(e) => setTweakedDirectText(e.target.value)}
                      placeholder="Optional direct formulation..."
                      data-testid="tweaked-direct-text-input"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Solution, Explanation & Hint Inspector */}
              <div className="p-6 space-y-3">
                <button
                  type="button"
                  onClick={() => setShowSolutionInspector(!showSolutionInspector)}
                  data-testid="toggle-solution-inspector-btn"
                  className="w-full flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-700 hover:text-indigo-600"
                >
                  <span className="flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5" />
                    Solution, Explanation & Hints Inspector
                  </span>
                  {showSolutionInspector ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>

                {showSolutionInspector && (
                  <div
                    data-testid="solution-inspector-body"
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5 text-xs text-slate-700"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <span className="font-semibold text-slate-500 block mb-0.5">Correct Answer(s):</span>
                        <code className="font-mono bg-white px-2 py-1 border border-slate-200 rounded block font-bold text-emerald-700">
                          {Array.isArray(selectedQuestion.correctAnswer)
                            ? selectedQuestion.correctAnswer.join(' | ')
                            : selectedQuestion.correctAnswer}
                        </code>
                      </div>

                      <div>
                        <span className="font-semibold text-slate-500 block mb-0.5">Time Limit:</span>
                        <span className="bg-white px-2 py-1 border border-slate-200 rounded block font-mono text-slate-800">
                          {selectedQuestion.timeLimit} seconds
                        </span>
                      </div>
                    </div>

                    {selectedQuestion.explanation && (
                      <div>
                        <span className="font-semibold text-slate-500 block mb-0.5">Explanation:</span>
                        <p className="bg-white p-2.5 border border-slate-200 rounded-xl text-slate-800 leading-relaxed">
                          {selectedQuestion.explanation}
                        </p>
                      </div>
                    )}

                    {selectedQuestion.didYouKnowHint && (
                      <div>
                        <span className="font-semibold text-amber-600 block mb-0.5">💡 Mascot Hint:</span>
                        <p className="bg-amber-50/60 p-2.5 border border-amber-200 rounded-xl text-amber-900">
                          {selectedQuestion.didYouKnowHint}
                        </p>
                      </div>
                    )}

                    {selectedQuestion.diagramData && (
                      <div>
                        <span className="font-semibold text-slate-500 block mb-0.5">Diagram Geometry Data:</span>
                        <pre className="bg-white p-2 border border-slate-200 rounded-xl font-mono text-[11px] overflow-x-auto text-indigo-900">
                          {JSON.stringify(selectedQuestion.diagramData, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center text-slate-400 text-xs">
              Select a question on the left to start testing.
            </div>
          )}
        </div>
      </div>

      {/* Dev Note Modal for Question Defects */}
      <DevNoteModal
        isOpen={isNoteModalOpen}
        onClose={() => {
          setIsNoteModalOpen(false);
          setInitialNoteForModal(null);
        }}
        initialNote={initialNoteForModal}
      />
    </div>
  );
};

export default QuestionCatalogTab;
