import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTestSession } from '../context/TestSessionContext';
import { getStudentRoster } from '../utils/studentRoster';
import { saveSessionRecord } from '../utils/sessionHistory';
import type { StudentProfile } from '../types/student';
import type { TestSessionRecord } from '../types/history';
import {
  type VisualLogicQuestion,
  type TierStats,
  pickNextQuestion,
  generateDiagnosticInterpretation,
} from '../data/visualLogicQuestions';
import { VisualPatternBoard } from '../components/visualLogic/VisualPatternBoard';
import {
  Puzzle,
  Play,
  CheckCircle2,
  Brain,
  RotateCcw,
  Printer,
  ChevronLeft,
  Award,
  FileText,
  UserCheck,
} from 'lucide-react';

interface AnswerLog {
  questionId: string;
  tier: number;
  isCorrect: boolean;
  reactionTimeMs: number;
  userChoiceIndex: number;
  correctIndex: number;
}

export const VisualLogicPage: React.FC = () => {
  const navigate = useNavigate();
  const { state, selectStudent } = useTestSession();

  // Student selection state
  const [roster, setRoster] = useState<StudentProfile[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    state.currentStudent?.id || null
  );
  const [guestName, setGuestName] = useState<string>(state.studentName || '');

  // Test state
  const [phase, setPhase] = useState<'intro' | 'test' | 'completed'>('intro');
  const [currentTier, setCurrentTier] = useState<number>(1);
  const [consecutiveCorrectInTier, setConsecutiveCorrectInTier] = useState<number>(0);
  const [errorsInTier, setErrorsInTier] = useState<number>(0);
  const [askedIds, setAskedIds] = useState<Set<string>>(new Set());
  const [currentQuestion, setCurrentQuestion] = useState<VisualLogicQuestion | null>(null);
  const [selectedOptionIndex, setSelectedOptionIndex] = useState<number | null>(null);
  const [answers, setAnswers] = useState<AnswerLog[]>([]);
  const [highestTierReached, setHighestTierReached] = useState<number>(1);
  const [isSaved, setIsSaved] = useState<boolean>(false);

  // Timing
  const questionStartTimeRef = useRef<number>(Date.now());

  // Load roster
  useEffect(() => {
    const list = getStudentRoster();
    setRoster(list);
    if (list.length > 0 && !selectedStudentId) {
      setSelectedStudentId(list[0].id);
    }
  }, [selectedStudentId]);

  const activeStudent = roster.find((s) => s.id === selectedStudentId) || state.currentStudent;
  const displayName = activeStudent?.name || guestName.trim() || 'Schüler/in';

  // Start Test
  const handleStartTest = useCallback(() => {
    if (activeStudent) {
      selectStudent(activeStudent);
    }
    const initialAsked = new Set<string>();
    const initial = pickNextQuestion(1, 0, 0, initialAsked);
    if (initial.nextQuestion) {
      initialAsked.add(initial.nextQuestion.id);
      setAskedIds(initialAsked);
      setCurrentQuestion(initial.nextQuestion);
      setCurrentTier(1);
      setConsecutiveCorrectInTier(0);
      setErrorsInTier(0);
      setAnswers([]);
      setHighestTierReached(1);
      setSelectedOptionIndex(null);
      setIsSaved(false);
      setPhase('test');
      questionStartTimeRef.current = Date.now();
    }
  }, [activeStudent, selectStudent]);

  // Handle Option Select
  const handleSelectOption = useCallback(
    (choiceIndex: number) => {
      if (!currentQuestion || selectedOptionIndex !== null) return;

      const reactionTimeMs = Date.now() - questionStartTimeRef.current;
      const isCorrect = choiceIndex === currentQuestion.correctIndex;
      setSelectedOptionIndex(choiceIndex);

      const log: AnswerLog = {
        questionId: currentQuestion.id,
        tier: currentQuestion.tier,
        isCorrect,
        reactionTimeMs,
        userChoiceIndex: choiceIndex,
        correctIndex: currentQuestion.correctIndex,
      };

      const updatedAnswers = [...answers, log];
      setAnswers(updatedAnswers);

      let nextConsecutive = isCorrect ? consecutiveCorrectInTier + 1 : 0;
      let nextErrors = isCorrect ? errorsInTier : errorsInTier + 1;

      if (isCorrect && currentQuestion.tier > highestTierReached) {
        setHighestTierReached(currentQuestion.tier);
      }

      // Check tier escalation
      let nextTierCandidate = currentTier;
      if (nextConsecutive >= 2) {
        // Leveled up! Reset tier counters for the new tier
        nextConsecutive = 0;
        nextErrors = 0;
        nextTierCandidate = Math.min(5, currentTier + 1);
        if (nextTierCandidate > highestTierReached) {
          setHighestTierReached(nextTierCandidate);
        }
      }

      // Gentle pause of 300ms before showing next question or finishing
      setTimeout(() => {
        const next = pickNextQuestion(
          nextTierCandidate,
          nextConsecutive,
          nextErrors,
          askedIds
        );

        if (next.isCompleted || !next.nextQuestion) {
          setPhase('completed');
          setCurrentQuestion(null);
        } else {
          const nextAsked = new Set(askedIds);
          nextAsked.add(next.nextQuestion.id);
          setAskedIds(nextAsked);
          setCurrentQuestion(next.nextQuestion);
          setCurrentTier(next.newTier);
          setConsecutiveCorrectInTier(nextConsecutive);
          setErrorsInTier(nextErrors);
          setSelectedOptionIndex(null);
          questionStartTimeRef.current = Date.now();
        }
      }, 300);
    },
    [
      currentQuestion,
      selectedOptionIndex,
      answers,
      consecutiveCorrectInTier,
      errorsInTier,
      highestTierReached,
      currentTier,
      askedIds,
    ]
  );

  // Compute stats for results
  const tierStats: TierStats[] = [1, 2, 3, 4, 5].map((t) => {
    const tierAnswers = answers.filter((a) => a.tier === t);
    return {
      tier: t,
      attempted: tierAnswers.length,
      correct: tierAnswers.filter((a) => a.isCorrect).length,
    };
  });

  const totalAttempted = answers.length;
  const totalCorrect = answers.filter((a) => a.isCorrect).length;
  const totalAccuracy = totalAttempted > 0 ? totalCorrect / totalAttempted : 0;
  const avgReactionTimeSec =
    totalAttempted > 0
      ? answers.reduce((acc, a) => acc + a.reactionTimeMs, 0) / (totalAttempted * 1000)
      : 0;

  const interpretation = generateDiagnosticInterpretation(
    highestTierReached,
    tierStats,
    totalAccuracy
  );

  // Save to history
  const handleSaveToHistory = useCallback(() => {
    const record: TestSessionRecord = {
      sessionId: `vl_${Date.now()}`,
      studentId: activeStudent?.id || 'guest',
      studentName: displayName,
      date: new Date().toISOString(),
      subject: 'cognition',
      mathLevelReached: 1,
      englishLevelReached: 1,
      score: totalCorrect,
      totalQuestions: totalAttempted,
      topicBreakdown: [
        {
          topic: 'Non-Verbale Logik',
          correct: totalCorrect,
          total: totalAttempted,
          accuracy: totalAccuracy,
          avgTime: avgReactionTimeSec,
        },
      ],
      cognitionStats: {
        correct: totalCorrect,
        total: totalAttempted,
        accuracy: totalAccuracy,
        avgReactionTime: Math.round(avgReactionTimeSec * 1000),
      },
      interpretation: `${interpretation.headline} - ${interpretation.tierSummary} | ${interpretation.languageVersusLogicVerdict}`,
      answers: answers.map((a) => ({
        questionId: a.questionId,
        topic: `Tier ${a.tier} Logik`,
        subject: 'cognition',
        isCorrect: a.isCorrect,
        timeTaken: a.reactionTimeMs / 1000,
        usedExtraTime: false,
        reactionTime: a.reactionTimeMs,
        userAnswer: `Option ${a.userChoiceIndex + 1}`,
        correctAnswer: `Option ${a.correctIndex + 1}`,
      })),
    };

    saveSessionRecord(record);
    setIsSaved(true);
  }, [
    activeStudent?.id,
    displayName,
    totalCorrect,
    totalAttempted,
    totalAccuracy,
    avgReactionTimeSec,
    interpretation,
    answers,
  ]);

  return (
    <div style={{ maxWidth: '840px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingBottom: '3rem' }}>
      {/* Top Header / Navigation */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <button
          className="btn btn-secondary"
          onClick={() => navigate('/')}
          style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem' }}
        >
          <ChevronLeft size={16} />
          Zurück zur Übersicht
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              backgroundColor: '#F3E8FF',
              color: '#7E22CE',
              padding: '0.3rem 0.75rem',
              borderRadius: '9999px',
              fontSize: '0.82rem',
              fontWeight: 700,
            }}
          >
            <Brain size={14} />
            Sprachfrei & Untimed
          </span>
          {activeStudent && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                backgroundColor: '#EFF6FF',
                color: '#1E40AF',
                padding: '0.3rem 0.75rem',
                borderRadius: '9999px',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              <UserCheck size={14} />
              {displayName}
            </span>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* PHASE 1: INTRO                                                        */}
      {/* ===================================================================== */}
      {phase === 'intro' && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', padding: '2rem' }}>
          <div style={{ textAlign: 'center' }}>
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '16px',
                backgroundColor: '#FAF5FF',
                color: '#9333EA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                border: '1px solid #E9D5FF',
              }}
            >
              <Puzzle size={34} />
            </div>
            <h1 style={{ fontSize: '1.85rem', color: 'var(--text-color)', marginBottom: '0.5rem' }}>
              Muster & Formen: Non-Verbale Logik
            </h1>
            <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto', lineHeight: '1.6' }}>
              Dieser Test erfasst logisches Denkvermögen und Mustererkennung <strong>völlig unabhängig von deutscher Sprache, Vokabeln oder Mathe-Formeln</strong>.
            </p>
          </div>

          {/* Calming Principles */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1rem',
            }}
          >
            <div style={{ padding: '1rem', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, color: '#1E293B', marginBottom: '0.25rem' }}>⏱ Kein Zeitdruck</div>
              <div style={{ fontSize: '0.85rem', color: '#64748B', lineHeight: '1.4' }}>
                Keine tickende Uhr. Der Schüler kann in völliger Ruhe nachdenken und auswählen.
              </div>
            </div>
            <div style={{ padding: '1rem', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, color: '#1E293B', marginBottom: '0.25rem' }}>🗣 Kein Sprechzwang</div>
              <div style={{ fontSize: '0.85rem', color: '#64748B', lineHeight: '1.4' }}>
                Kein Lautes Denken, kein Ausfragen. Ein einfacher Klick oder Tastendruck [1–4] genügt.
              </div>
            </div>
            <div style={{ padding: '1rem', borderRadius: '12px', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
              <div style={{ fontWeight: 700, color: '#1E293B', marginBottom: '0.25rem' }}>📈 Passt sich an</div>
              <div style={{ fontSize: '0.85rem', color: '#64748B', lineHeight: '1.4' }}>
                Startet mit leichten Rhythmen und wird bei Erfolg schrittweise anspruchsvoller.
              </div>
            </div>
          </div>

          {/* Student Profile Selection */}
          <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '1.25rem' }}>
            <label style={{ display: 'block', fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem', color: '#334155' }}>
              Schüler/in auswählen:
            </label>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              {roster.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudentId(s.id);
                    selectStudent(s);
                  }}
                  style={{
                    padding: '0.5rem 1rem',
                    borderRadius: '8px',
                    border: `2px solid ${selectedStudentId === s.id ? 'var(--primary)' : '#CBD5E1'}`,
                    backgroundColor: selectedStudentId === s.id ? '#EFF6FF' : '#FFFFFF',
                    color: selectedStudentId === s.id ? 'var(--primary)' : '#334155',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontSize: '0.9rem',
                  }}
                >
                  {s.name} (Kl. {s.gradeLevel})
                </button>
              ))}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input
                  type="text"
                  placeholder="Oder Gastname..."
                  value={guestName}
                  onChange={(e) => {
                    setGuestName(e.target.value);
                    setSelectedStudentId(null);
                  }}
                  style={{
                    padding: '0.5rem 0.75rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Start Button */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '0.5rem' }}>
            <button
              className="btn btn-primary"
              onClick={handleStartTest}
              style={{
                fontSize: '1.1rem',
                padding: '0.85rem 2.5rem',
                borderRadius: '12px',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                backgroundColor: '#7C3AED',
                borderColor: '#6D28D9',
              }}
            >
              <Play size={20} />
              Diagnose starten
            </button>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* PHASE 2: ACTIVE ADAPTIVE TEST                                         */}
      {/* ===================================================================== */}
      {phase === 'test' && currentQuestion && (
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', padding: '2rem' }}>
          {/* Header Tier Indicator */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span
                style={{
                  backgroundColor: '#7C3AED',
                  color: '#FFFFFF',
                  padding: '0.3rem 0.8rem',
                  borderRadius: '6px',
                  fontWeight: 800,
                  fontSize: '0.85rem',
                }}
              >
                Stufe {currentQuestion.tier} von 5
              </span>
              <span style={{ fontSize: '0.95rem', fontWeight: 600, color: '#334155' }}>
                {currentQuestion.title}
              </span>
            </div>

            <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
              Gelöste Aufgaben: {answers.length}
            </div>
          </div>

          {/* Visual Tier Step Meter */}
          <div style={{ display: 'flex', gap: '0.35rem' }}>
            {[1, 2, 3, 4, 5].map((t) => (
              <div
                key={t}
                style={{
                  flex: 1,
                  height: '6px',
                  borderRadius: '3px',
                  backgroundColor:
                    t < currentQuestion.tier
                      ? '#10B981'
                      : t === currentQuestion.tier
                      ? '#7C3AED'
                      : '#E2E8F0',
                  transition: 'all 0.3s ease',
                }}
              />
            ))}
          </div>

          {/* Stimulus & Choices Board */}
          <VisualPatternBoard
            question={currentQuestion}
            selectedOptionIndex={selectedOptionIndex}
            onSelectOption={handleSelectOption}
            disabled={selectedOptionIndex !== null}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* PHASE 3: COMPLETED / DIAGNOSTIC REPORT                                 */}
      {/* ===================================================================== */}
      {phase === 'completed' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Student Friendly Celebration Card */}
          <div
            className="card"
            style={{
              textAlign: 'center',
              padding: '2.5rem 1.5rem',
              background: 'linear-gradient(135deg, #FAF5FF 0%, #FFFFFF 100%)',
              borderColor: '#E9D5FF',
            }}
          >
            <div
              style={{
                width: '72px',
                height: '72px',
                borderRadius: '50%',
                backgroundColor: '#F3E8FF',
                color: '#9333EA',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
              }}
            >
              <Award size={40} />
            </div>

            <h1 style={{ fontSize: '2rem', color: '#581C87', marginBottom: '0.5rem' }}>
              Großartig gemacht, {displayName}!
            </h1>
            <p style={{ fontSize: '1.1rem', color: '#4C1D95', maxWidth: '540px', margin: '0 auto 1.5rem', lineHeight: '1.5' }}>
              Du hast die Aufgaben konzentriert bearbeitet und gezeigt, wie aufmerksam du Muster erkennen kannst.
            </p>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '1rem',
                backgroundColor: '#FFFFFF',
                padding: '0.75rem 1.5rem',
                borderRadius: '12px',
                border: '1px solid #E9D5FF',
                boxShadow: '0 2px 8px rgba(124, 58, 237, 0.08)',
              }}
            >
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>Erreichte Stufe</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#7C3AED' }}>
                  Stufe {highestTierReached} / 5
                </div>
              </div>
              <div style={{ width: '1px', height: '36px', backgroundColor: '#E2E8F0' }} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>Richtige Lösungen</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#10B981' }}>
                  {totalCorrect} von {totalAttempted}
                </div>
              </div>
            </div>
          </div>

          {/* Tutor / Educator Diagnostic Card */}
          <div className="card" style={{ padding: '2rem', borderLeft: '5px solid #7C3AED' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
              <FileText size={22} color="#7C3AED" />
              <h2 style={{ fontSize: '1.35rem', color: '#1E293B', margin: 0 }}>
                Pädagogische Förderdiagnostik (Für Nachhilfe / Eltern)
              </h2>
            </div>

            {/* Headline Verdict */}
            <div
              style={{
                padding: '1rem 1.25rem',
                borderRadius: '10px',
                backgroundColor:
                  interpretation.reasoningAssessment === 'high'
                    ? '#F0FDF4'
                    : interpretation.reasoningAssessment === 'solid'
                    ? '#EFF6FF'
                    : '#FFFBEB',
                border: `1px solid ${
                  interpretation.reasoningAssessment === 'high'
                    ? '#BBF7D0'
                    : interpretation.reasoningAssessment === 'solid'
                    ? '#BFDBFE'
                    : '#FDE68A'
                }`,
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0F172A', marginBottom: '0.35rem' }}>
                {interpretation.headline}
              </div>
              <div style={{ fontSize: '0.92rem', color: '#334155', lineHeight: '1.5' }}>
                {interpretation.tierSummary}
              </div>
            </div>

            {/* The Critical Verdict: Language vs. Logic */}
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', color: '#0F172A', marginBottom: '0.5rem' }}>
                🔍 Logik vs. Sprachbarriere (Die Kernfrage):
              </h3>
              <p style={{ fontSize: '0.95rem', color: '#334155', lineHeight: '1.6', margin: 0 }}>
                {interpretation.languageVersusLogicVerdict}
              </p>
            </div>

            {/* Action Recommendations */}
            <div style={{ marginBottom: '1.5rem' }}>
              <h3 style={{ fontSize: '1.05rem', color: '#0F172A', marginBottom: '0.5rem' }}>
                📌 Konkrete Empfehlungen für die nächsten Nachhilfestunden:
              </h3>
              <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                {interpretation.actionRecommendations.map((rec, idx) => (
                  <li key={idx} style={{ fontSize: '0.92rem', color: '#334155', lineHeight: '1.5' }}>
                    {rec}
                  </li>
                ))}
              </ul>
            </div>

            {/* Detailed Tier Breakdown Table */}
            <div style={{ borderTop: '1px solid #E2E8F0', paddingTop: '1.25rem' }}>
              <h4 style={{ fontSize: '0.95rem', color: '#475569', marginBottom: '0.75rem' }}>
                Leistung nach Stufen:
              </h4>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '0.5rem' }}>
                {tierStats.map((ts) => (
                  <div
                    key={ts.tier}
                    style={{
                      padding: '0.6rem',
                      borderRadius: '8px',
                      backgroundColor: ts.attempted > 0 ? '#F8FAFC' : '#F1F5F9',
                      textAlign: 'center',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Stufe {ts.tier}</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 700, color: ts.attempted > 0 ? '#0F172A' : '#94A3B8' }}>
                      {ts.attempted > 0 ? `${ts.correct}/${ts.attempted}` : '—'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Action Toolbar */}
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              className="btn btn-primary"
              onClick={handleSaveToHistory}
              disabled={isSaved}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <CheckCircle2 size={16} />
              {isSaved ? 'Im Verlauf gespeichert ✓' : 'Ergebnis speichern'}
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => window.print()}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Printer size={16} />
              Drucken / PDF
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => {
                setPhase('intro');
                setIsSaved(false);
              }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <RotateCcw size={16} />
              Neuer Durchlauf
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => navigate('/')}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              Zurück zum Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
