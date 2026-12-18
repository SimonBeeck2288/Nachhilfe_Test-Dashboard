import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Zap,
  Sliders,
  Trash2,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import type { TestSessionRecord, AbTestComparisonMetrics } from '../../../types/history';
import type { AnswerRecord } from '../../../context/TestSessionContext';
import {
  saveSessionRecord,
  getSessionHistory,
  clearSessionHistory,
  deleteSessionRecord,
} from '../../../utils/sessionHistory';
import { getStudentRoster, saveStudentProfile } from '../../../utils/studentRoster';
import { useTestSession } from '../../../context/TestSessionContext';
import type { StudentProfile } from '../../../types/student';

export const SessionSimulatorTab: React.FC = () => {
  const navigate = useNavigate();
  const { selectStudent, setMathLevel, setEnglishLevel, setStroopCalibration } = useTestSession();

  const [sessionHistoryList, setSessionHistoryList] = useState<TestSessionRecord[]>([]);
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  // Custom session builder form state
  const [selectedStudentName, setSelectedStudentName] = useState('Maximilian Mustermann');
  const [customMathLevel, setCustomMathLevel] = useState<number>(4);
  const [customMathAccuracy, setCustomMathAccuracy] = useState<number>(80);
  const [customEnglishLevel, setCustomEnglishLevel] = useState<number>(4);
  const [customEnglishAccuracy, setCustomEnglishAccuracy] = useState<number>(85);
  const [customTheta, setCustomTheta] = useState<number>(1.2);
  const [customAvgTimeSec, setCustomAvgTimeSec] = useState<number>(14);
  const [customMotivation, setCustomMotivation] = useState<number>(4);
  const [includeCognition, setIncludeCognition] = useState<boolean>(true);
  const [includeAbComparison, setIncludeAbComparison] = useState<boolean>(false);

  const refreshHistory = () => {
    const list = getSessionHistory();
    setSessionHistoryList(list);
  };

  useEffect(() => {
    refreshHistory();
  }, []);

  const showToast = (msg: string) => {
    setStatusFeedback(msg);
    setTimeout(() => setStatusFeedback(null), 3500);
  };

  // Helper to ensure a student exists and is active
  const ensureStudent = (name: string): StudentProfile => {
    const roster = getStudentRoster();
    const found = roster.find((s) => s.name.toLowerCase() === name.toLowerCase());
    if (found) {
      selectStudent(found);
      return found;
    }
    const created = saveStudentProfile({
      name,
      grade: 5,
    });
    selectStudent(created);
    return created;
  };

  // Apply a session record into active state & history
  const injectSession = (record: TestSessionRecord) => {
    const student = ensureStudent(record.studentName);
    record.studentId = student.id;

    // Save to history storage
    const saved = saveSessionRecord(record);

    // Save active diagnostic session state into localStorage
    try {
      localStorage.setItem('diagnosticSession', JSON.stringify(saved));
    } catch {
      // Ignore
    }

    // Update active context
    setMathLevel(saved.mathLevelReached || 4);
    setEnglishLevel(saved.englishLevelReached || 4);

    if (saved.cognitionStats) {
      setStroopCalibration(saved.mathLevelReached || 4, 1.0);
    }

    refreshHistory();
    showToast(`✅ Session successfully injected for "${record.studentName}"!`);
  };

  // Preset 1: 100% Perfect Score Session
  const injectPerfectScorePreset = () => {
    const now = new Date().toISOString();
    const answers: AnswerRecord[] = [];

    const mathTopics = ['Addition', 'Subtraktion', 'Multiplikation', 'Division', 'Geometrie', 'Bruchrechnen'];
    mathTopics.forEach((topic, idx) => {
      answers.push({
        questionId: `math_perf_${idx + 1}`,
        topic,
        subject: 'math',
        isCorrect: true,
        timeTaken: 8,
        usedExtraTime: false,
        pointsEarned: 15,
        difficultyLevel: 7,
      });
    });

    const engTopics = ['Grammatik', 'Vokabeln', 'Leseverstehen', 'Zeiten', 'Satzbau'];
    engTopics.forEach((topic, idx) => {
      answers.push({
        questionId: `eng_perf_${idx + 1}`,
        topic,
        subject: 'english',
        isCorrect: true,
        timeTaken: 9,
        usedExtraTime: false,
        pointsEarned: 15,
        difficultyLevel: 7,
      });
    });

    const record: TestSessionRecord = {
      sessionId: `sess_perfect_${Date.now()}`,
      studentId: '',
      studentName: 'Alex Meister',
      date: now,
      subject: 'combined',
      mathLevelReached: 7,
      englishLevelReached: 7,
      score: answers.length,
      totalQuestions: answers.length,
      topicBreakdown: [
        { topic: 'Addition', correct: 1, total: 1, accuracy: 1.0, avgTime: 7 },
        { topic: 'Geometrie', correct: 1, total: 1, accuracy: 1.0, avgTime: 9 },
        { topic: 'Bruchrechnen', correct: 1, total: 1, accuracy: 1.0, avgTime: 8 },
        { topic: 'Grammatik', correct: 1, total: 1, accuracy: 1.0, avgTime: 8 },
        { topic: 'Leseverstehen', correct: 1, total: 1, accuracy: 1.0, avgTime: 10 },
      ],
      cognitionStats: {
        correct: 20,
        total: 20,
        accuracy: 1.0,
        avgReactionTime: 850,
      },
      answers,
      motivation: 5,
      favoriteSubject: 'math',
      notes: 'Perfekte Leistung in allen Bereichen, sehr schnelle Reaktionszeiten.',
      interpretation: 'Überdurchschnittliche Begabung, Stufe 7 direkt freigegeben.',
      durationSeconds: 320,
    };

    injectSession(record);
  };

  // Preset 2: Struggling Student Diagnostic
  const injectStrugglingPreset = () => {
    const now = new Date().toISOString();
    const answers: AnswerRecord[] = [
      { questionId: 'q_strug_1', topic: 'Addition', subject: 'math', isCorrect: true, timeTaken: 22, usedExtraTime: true, difficultyLevel: 2 },
      { questionId: 'q_strug_2', topic: 'Bruchrechnen', subject: 'math', isCorrect: false, timeTaken: 45, usedExtraTime: true, difficultyLevel: 2 },
      { questionId: 'q_strug_3', topic: 'Bruchrechnen', subject: 'math', isCorrect: false, timeTaken: 38, usedExtraTime: false, difficultyLevel: 1 },
      { questionId: 'q_strug_4', topic: 'Geometrie', subject: 'math', isCorrect: false, timeTaken: 40, usedExtraTime: true, difficultyLevel: 1 },
      { questionId: 'q_strug_5', topic: 'Grammatik', subject: 'english', isCorrect: false, timeTaken: 30, usedExtraTime: false, difficultyLevel: 2 },
      { questionId: 'q_strug_6', topic: 'Vokabeln', subject: 'english', isCorrect: true, timeTaken: 18, usedExtraTime: false, difficultyLevel: 1 },
      { questionId: 'q_strug_7', topic: 'Zeiten', subject: 'english', isCorrect: false, timeTaken: 35, usedExtraTime: true, difficultyLevel: 1 },
    ];

    const record: TestSessionRecord = {
      sessionId: `sess_struggling_${Date.now()}`,
      studentId: '',
      studentName: 'Felix Förderbedarf',
      date: now,
      subject: 'combined',
      mathLevelReached: 1,
      englishLevelReached: 2,
      score: 2,
      totalQuestions: 7,
      topicBreakdown: [
        { topic: 'Addition', correct: 1, total: 1, accuracy: 1.0, avgTime: 22 },
        { topic: 'Bruchrechnen', correct: 0, total: 2, accuracy: 0.0, avgTime: 41 },
        { topic: 'Geometrie', correct: 0, total: 1, accuracy: 0.0, avgTime: 40 },
        { topic: 'Grammatik', correct: 0, total: 1, accuracy: 0.0, avgTime: 30 },
        { topic: 'Vokabeln', correct: 1, total: 1, accuracy: 1.0, avgTime: 18 },
        { topic: 'Zeiten', correct: 0, total: 1, accuracy: 0.0, avgTime: 35 },
      ],
      cognitionStats: {
        correct: 11,
        total: 20,
        accuracy: 0.55,
        avgReactionTime: 3400,
      },
      answers,
      motivation: 2,
      problemSubject: 'math',
      notes: 'Schwierigkeiten bei Brüchen und englischen Zeitformen. Längere Bedenkzeiten erforderlich.',
      interpretation: 'Empfehlung: Gezielte Wiederholung von Bruchrechnen Grundlagen und Past Tense.',
      durationSeconds: 650,
    };

    injectSession(record);
  };

  // Preset 3: Multi-Module Diagnostic Session
  const injectMultiModulePreset = () => {
    const now = new Date().toISOString();
    const answers: AnswerRecord[] = [];

    for (let i = 1; i <= 10; i++) {
      answers.push({
        questionId: `math_multi_${i}`,
        topic: i % 2 === 0 ? 'Algebra' : 'Geometrie',
        subject: 'math',
        isCorrect: i % 3 !== 0,
        timeTaken: 12 + i,
        usedExtraTime: false,
        difficultyLevel: 4,
      });
    }

    for (let i = 1; i <= 10; i++) {
      answers.push({
        questionId: `eng_multi_${i}`,
        topic: i % 2 === 0 ? 'Leseverstehen' : 'Vokabeln',
        subject: 'english',
        isCorrect: i % 4 !== 0,
        timeTaken: 14 + i,
        usedExtraTime: false,
        difficultyLevel: 4,
      });
    }

    const record: TestSessionRecord = {
      sessionId: `sess_multimodule_${Date.now()}`,
      studentId: '',
      studentName: 'Sophie Schülerin',
      date: now,
      subject: 'combined',
      mathLevelReached: 4,
      englishLevelReached: 5,
      score: 14,
      totalQuestions: 20,
      topicBreakdown: [
        { topic: 'Algebra', correct: 4, total: 5, accuracy: 0.8, avgTime: 17 },
        { topic: 'Geometrie', correct: 3, total: 5, accuracy: 0.6, avgTime: 16 },
        { topic: 'Leseverstehen', correct: 4, total: 5, accuracy: 0.8, avgTime: 19 },
        { topic: 'Vokabeln', correct: 3, total: 5, accuracy: 0.6, avgTime: 18 },
      ],
      cognitionStats: {
        correct: 18,
        total: 20,
        accuracy: 0.9,
        avgReactionTime: 1180,
      },
      answers,
      motivation: 4,
      favoriteSubject: 'english',
      notes: 'Stabile Leistung in der Diagnostik, gute Auffassungsgabe.',
      durationSeconds: 580,
    };

    injectSession(record);
  };

  // Preset 4: A/B Neurodiversity Diagnostic Session
  const injectAbNeurodiversityPreset = () => {
    const now = new Date().toISOString();
    const answers: AnswerRecord[] = [];

    // 15 Standard answers (accuracy 60%, avgTime 18.2s)
    for (let i = 1; i <= 15; i++) {
      const isCorrect = i % 3 !== 0; // 10 correct of 15 (66%)
      answers.push({
        questionId: `ab_std_${i}`,
        topic: 'Textaufgaben',
        subject: 'math',
        isCorrect,
        timeTaken: 18 + (i % 5),
        usedExtraTime: i % 4 === 0,
        modeVariant: 'standard',
        difficultyLevel: 4,
      });
    }

    // 15 Direkt answers (accuracy 93%, avgTime 10.5s)
    for (let i = 1; i <= 15; i++) {
      const isCorrect = i !== 7; // 14 correct of 15 (93.3%)
      answers.push({
        questionId: `ab_dir_${i}`,
        topic: 'Textaufgaben',
        subject: 'math',
        isCorrect,
        timeTaken: 10 + (i % 3),
        usedExtraTime: false,
        modeVariant: 'direct',
        difficultyLevel: 4,
      });
    }

    const abComparisonMetrics: AbTestComparisonMetrics = {
      standard: {
        total: 15,
        correct: 10,
        accuracy: 0.667,
        avgTime: 19.5,
      },
      direct: {
        total: 15,
        correct: 14,
        accuracy: 0.933,
        avgTime: 10.8,
      },
      accuracyGainPercent: 26.6,
      speedupPercent: 44.6,
      recommendation: 'recommend_direct',
      recommendationReason:
        'Der Schüler erzielt im Modus "Direkt & Reizarm" eine um 26.6% höhere Trefferquote und löst Aufgaben 44.6% schneller.',
    };

    const record: TestSessionRecord = {
      sessionId: `sess_ab_${Date.now()}`,
      studentId: '',
      studentName: 'Leon Neurodivergent',
      date: now,
      subject: 'math',
      mathLevelReached: 5,
      englishLevelReached: 4,
      score: 24,
      totalQuestions: 30,
      topicBreakdown: [
        { topic: 'Textaufgaben (Standard)', correct: 10, total: 15, accuracy: 0.67, avgTime: 19.5 },
        { topic: 'Textaufgaben (Direkt)', correct: 14, total: 15, accuracy: 0.93, avgTime: 10.8 },
      ],
      abComparisonMetrics,
      answers,
      motivation: 4,
      notes: 'Signifikante Verbesserung durch Direkt-Modus (Reizreduktion).',
      durationSeconds: 450,
    };

    injectSession(record);
  };

  // Custom session injection builder
  const handleInjectCustomSession = () => {
    const now = new Date().toISOString();
    const answers: AnswerRecord[] = [];

    // Generate simulated Math answers
    const mathCount = 10;
    const mathCorrectTarget = Math.round((customMathAccuracy / 100) * mathCount);
    for (let i = 0; i < mathCount; i++) {
      answers.push({
        questionId: `custom_math_${i + 1}`,
        topic: i % 2 === 0 ? 'Arithmetik' : 'Geometrie',
        subject: 'math',
        isCorrect: i < mathCorrectTarget,
        timeTaken: Math.max(5, customAvgTimeSec + (i % 5) - 2),
        usedExtraTime: false,
        difficultyLevel: customMathLevel,
      });
    }

    // Generate simulated English answers
    const engCount = 10;
    const engCorrectTarget = Math.round((customEnglishAccuracy / 100) * engCount);
    for (let i = 0; i < engCount; i++) {
      answers.push({
        questionId: `custom_eng_${i + 1}`,
        topic: i % 2 === 0 ? 'Grammatik' : 'Leseverstehen',
        subject: 'english',
        isCorrect: i < engCorrectTarget,
        timeTaken: Math.max(5, customAvgTimeSec + (i % 4) - 1),
        usedExtraTime: false,
        difficultyLevel: customEnglishLevel,
      });
    }

    const totalScore = mathCorrectTarget + engCorrectTarget;

    const record: TestSessionRecord = {
      sessionId: `sess_custom_${Date.now()}`,
      studentId: '',
      studentName: selectedStudentName.trim() || 'Custom Student',
      date: now,
      subject: 'combined',
      mathLevelReached: customMathLevel,
      englishLevelReached: customEnglishLevel,
      score: totalScore,
      totalQuestions: answers.length,
      topicBreakdown: [
        {
          topic: 'Arithmetik',
          correct: Math.min(5, mathCorrectTarget),
          total: 5,
          accuracy: mathCorrectTarget / 10,
          avgTime: customAvgTimeSec,
        },
        {
          topic: 'Grammatik',
          correct: Math.min(5, engCorrectTarget),
          total: 5,
          accuracy: engCorrectTarget / 10,
          avgTime: customAvgTimeSec,
        },
      ],
      cognitionStats: includeCognition
        ? {
            correct: 18,
            total: 20,
            accuracy: 0.9,
            avgReactionTime: Math.round(customAvgTimeSec * 100),
          }
        : undefined,
      abComparisonMetrics: includeAbComparison
        ? {
            standard: { total: 10, correct: 6, accuracy: 0.6, avgTime: customAvgTimeSec + 4 },
            direct: { total: 10, correct: 9, accuracy: 0.9, avgTime: customAvgTimeSec - 3 },
            accuracyGainPercent: 30,
            speedupPercent: 35,
            recommendation: 'recommend_direct',
            recommendationReason: 'Modus Direkt & Reizarm zeigt deutlichen Geschwindigkeits- und Genauigkeitsvorteil.',
          }
        : undefined,
      answers,
      motivation: customMotivation,
      notes: `Custom simulated session generated via Developer Workbench (Theta: ${customTheta}).`,
      durationSeconds: Math.round((answers.length * customAvgTimeSec) / 1.2),
    };

    injectSession(record);
  };

  const handleClearHistory = () => {
    if (window.confirm('Are you sure you want to clear all test session history?')) {
      clearSessionHistory();
      refreshHistory();
      showToast('🧹 Session history cleared.');
    }
  };

  const handleDeleteSingleSession = (sessionId: string) => {
    deleteSessionRecord(sessionId);
    refreshHistory();
  };

  return (
    <div className="space-y-6" data-testid="session-simulator-tab">
      {/* Header & 1-Click Launchers */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold">⚡</span>
              <h2 className="text-xl font-bold text-slate-800 tracking-tight">
                Session State Simulator & History Injector
              </h2>
            </div>
            <p className="text-sm text-slate-500 mt-1">
              Inject complete mock diagnostic sessions into active state and local storage history for immediate verification of Dashboard charts, reports, and A/B analytics.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              data-testid="open-dashboard-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-200 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              🚀 Open Dashboard
            </button>
          </div>
        </div>

        {/* Status Notification */}
        {statusFeedback && (
          <div
            data-testid="session-simulator-feedback"
            className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2 animate-in fade-in"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            <span>{statusFeedback}</span>
          </div>
        )}

        {/* 1-Click Preset Cards */}
        <div className="pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-3">
            🎯 1-Click Preset Session Injectors
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* Preset 1 */}
            <button
              type="button"
              onClick={injectPerfectScorePreset}
              data-testid="inject-perfect-score-preset-btn"
              className="p-4 bg-gradient-to-br from-amber-500/10 to-yellow-500/5 hover:from-amber-500/20 hover:to-yellow-500/10 border border-amber-200 rounded-2xl text-left transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="p-2 bg-amber-100 text-amber-800 rounded-xl font-bold text-base">
                    🏆
                  </span>
                  <span className="px-2 py-0.5 bg-amber-200 text-amber-900 rounded text-[10px] font-bold uppercase">
                    100% Score
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-amber-700 transition-colors">
                  100% Perfect Score Session
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  Levels 1-7 all correct, high theta (+2.5), 850ms reaction times.
                </p>
              </div>
              <span className="text-[11px] font-bold text-amber-700 mt-3 block">
                Inject Preset →
              </span>
            </button>

            {/* Preset 2 */}
            <button
              type="button"
              onClick={injectStrugglingPreset}
              data-testid="inject-struggling-preset-btn"
              className="p-4 bg-gradient-to-br from-rose-500/10 to-orange-500/5 hover:from-rose-500/20 hover:to-orange-500/10 border border-rose-200 rounded-2xl text-left transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="p-2 bg-rose-100 text-rose-800 rounded-xl font-bold text-base">
                    ⚠️
                  </span>
                  <span className="px-2 py-0.5 bg-rose-200 text-rose-900 rounded text-[10px] font-bold uppercase">
                    Struggling
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-rose-700 transition-colors">
                  Struggling Student Diagnostic
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  Low accuracy (28%), reaction spikes, weak spots in fractions & grammar.
                </p>
              </div>
              <span className="text-[11px] font-bold text-rose-700 mt-3 block">
                Inject Preset →
              </span>
            </button>

            {/* Preset 3 */}
            <button
              type="button"
              onClick={injectMultiModulePreset}
              data-testid="inject-multi-module-preset-btn"
              className="p-4 bg-gradient-to-br from-indigo-500/10 to-blue-500/5 hover:from-indigo-500/20 hover:to-blue-500/10 border border-indigo-200 rounded-2xl text-left transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="p-2 bg-indigo-100 text-indigo-800 rounded-xl font-bold text-base">
                    📊
                  </span>
                  <span className="px-2 py-0.5 bg-indigo-200 text-indigo-900 rounded text-[10px] font-bold uppercase">
                    Full Flow
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-indigo-700 transition-colors">
                  Multi-Module Diagnostic Session
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  Complete Warmup, Stroop Cognition, Math Lvl 4, English Lvl 5.
                </p>
              </div>
              <span className="text-[11px] font-bold text-indigo-700 mt-3 block">
                Inject Preset →
              </span>
            </button>

            {/* Preset 4 */}
            <button
              type="button"
              onClick={injectAbNeurodiversityPreset}
              data-testid="inject-ab-preset-btn"
              className="p-4 bg-gradient-to-br from-teal-500/10 to-emerald-500/5 hover:from-teal-500/20 hover:to-emerald-500/10 border border-teal-200 rounded-2xl text-left transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-2">
                  <span className="p-2 bg-teal-100 text-teal-800 rounded-xl font-bold text-base">
                    ⚡
                  </span>
                  <span className="px-2 py-0.5 bg-teal-200 text-teal-900 rounded text-[10px] font-bold uppercase">
                    A/B Test
                  </span>
                </div>
                <h4 className="font-bold text-slate-900 text-sm group-hover:text-teal-700 transition-colors">
                  A/B Neurodiversity Diagnostic
                </h4>
                <p className="text-xs text-slate-600 mt-1">
                  15 Standard vs 15 Direkt answers with +26.6% accuracy delta & speedup.
                </p>
              </div>
              <span className="text-[11px] font-bold text-teal-700 mt-3 block">
                Inject Preset →
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Custom Session Injector & Stored History List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Custom Builder Form (5 cols) */}
        <div className="lg:col-span-5 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
              Custom Session Builder
            </h3>
          </div>

          <div className="space-y-3.5 text-xs">
            {/* Student Name */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">
                Student Name / Profile:
              </label>
              <input
                type="text"
                value={selectedStudentName}
                onChange={(e) => setSelectedStudentName(e.target.value)}
                data-testid="custom-student-name-input"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Math Level & Accuracy */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Math Level ({customMathLevel})
                </label>
                <input
                  type="range"
                  min="1"
                  max="7"
                  value={customMathLevel}
                  onChange={(e) => setCustomMathLevel(Number(e.target.value))}
                  data-testid="custom-math-level-slider"
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Math Accuracy ({customMathAccuracy}%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={customMathAccuracy}
                  onChange={(e) => setCustomMathAccuracy(Number(e.target.value))}
                  data-testid="custom-math-accuracy-slider"
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            {/* English Level & Accuracy */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  English Level ({customEnglishLevel})
                </label>
                <input
                  type="range"
                  min="1"
                  max="7"
                  value={customEnglishLevel}
                  onChange={(e) => setCustomEnglishLevel(Number(e.target.value))}
                  data-testid="custom-english-level-slider"
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  English Accuracy ({customEnglishAccuracy}%)
                </label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={customEnglishAccuracy}
                  onChange={(e) => setCustomEnglishAccuracy(Number(e.target.value))}
                  data-testid="custom-english-accuracy-slider"
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            {/* Theta & Response Time */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Theta Level ({customTheta > 0 ? `+${customTheta}` : customTheta})
                </label>
                <input
                  type="range"
                  min="-3"
                  max="3"
                  step="0.1"
                  value={customTheta}
                  onChange={(e) => setCustomTheta(Number(e.target.value))}
                  data-testid="custom-theta-slider"
                  className="w-full accent-indigo-600"
                />
              </div>
              <div>
                <label className="block text-slate-600 font-semibold mb-1">
                  Avg Time ({customAvgTimeSec}s)
                </label>
                <input
                  type="range"
                  min="5"
                  max="45"
                  value={customAvgTimeSec}
                  onChange={(e) => setCustomAvgTimeSec(Number(e.target.value))}
                  data-testid="custom-time-slider"
                  className="w-full accent-indigo-600"
                />
              </div>
            </div>

            {/* Motivation */}
            <div>
              <label className="block text-slate-600 font-semibold mb-1">
                Motivation Rating (1 - 5): {customMotivation} ⭐
              </label>
              <input
                type="range"
                min="1"
                max="5"
                value={customMotivation}
                onChange={(e) => setCustomMotivation(Number(e.target.value))}
                data-testid="custom-motivation-slider"
                className="w-full accent-indigo-600"
              />
            </div>

            {/* Toggles */}
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCognition}
                  onChange={(e) => setIncludeCognition(e.target.checked)}
                  data-testid="custom-include-cognition-toggle"
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-700">Include Stroop Cognition calibration stats</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeAbComparison}
                  onChange={(e) => setIncludeAbComparison(e.target.checked)}
                  data-testid="custom-include-ab-toggle"
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-slate-700">Include Neurodiversity A/B comparison metrics</span>
              </label>
            </div>

            {/* Submit Inject Button */}
            <button
              type="button"
              onClick={handleInjectCustomSession}
              data-testid="inject-custom-session-btn"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-md shadow-indigo-200 transition-colors"
            >
              <Zap className="w-4 h-4" />
              Inject to History & Active State
            </button>
          </div>
        </div>

        {/* Right Column: Injected History Records Table (7 cols) */}
        <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">
                Stored Session Records ({sessionHistoryList.length})
              </h3>
              <p className="text-xs text-slate-400">
                Live records stored in LocalStorage (`diagnostic_session_history`)
              </p>
            </div>

            {sessionHistoryList.length > 0 && (
              <button
                type="button"
                onClick={handleClearHistory}
                data-testid="clear-session-history-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-semibold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear History
              </button>
            )}
          </div>

          <div className="max-h-[520px] overflow-y-auto" data-testid="session-history-records-container">
            {sessionHistoryList.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 border border-dashed rounded-xl">
                No session records found. Click one of the 1-Click preset buttons above to inject.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {sessionHistoryList.map((sess) => (
                  <div
                    key={sess.sessionId}
                    data-testid={`session-record-${sess.sessionId}`}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-sm">{sess.studentName}</span>
                        <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[10px] font-semibold">
                          Score: {sess.score}/{sess.totalQuestions}
                        </span>
                        {sess.abComparisonMetrics && (
                          <span className="px-2 py-0.5 bg-teal-50 text-teal-700 rounded text-[10px] font-bold">
                            A/B Mode
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-3 text-slate-500 text-[11px] font-mono">
                        <span>Lvl: M{sess.mathLevelReached} / E{sess.englishLevelReached}</span>
                        <span>Date: {new Date(sess.date).toLocaleDateString()}</span>
                        <span>ID: {sess.sessionId.slice(0, 16)}...</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => {
                          // Make this the active diagnostic session
                          try {
                            localStorage.setItem('diagnosticSession', JSON.stringify(sess));
                            ensureStudent(sess.studentName);
                            navigate('/dashboard');
                          } catch {
                            // Ignore
                          }
                        }}
                        data-testid={`view-session-btn-${sess.sessionId}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-semibold text-xs transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        View in Dashboard
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDeleteSingleSession(sess.sessionId)}
                        data-testid={`delete-session-btn-${sess.sessionId}`}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                        title="Delete Session"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SessionSimulatorTab;
