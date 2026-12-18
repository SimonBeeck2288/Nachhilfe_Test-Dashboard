import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTestSession } from '../context/TestSessionContext';
import { Play, Trash2, AlertCircle } from 'lucide-react';

export const ActiveTestResumeBanner: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { state, resumeTestSession, forfeitTestSession } = useTestSession();

  const isTestInterrupted =
    (state.testStatus === 'in_progress' || state.testStatus === 'paused') &&
    Boolean(state.activeRoute) &&
    location.pathname !== state.activeRoute;

  if (!isTestInterrupted) return null;

  const getModuleName = () => {
    switch (state.activeModule) {
      case 'math':
        return 'Mathematik-Test';
      case 'english':
        return 'Englisch-Test';
      case 'cognition':
        return 'Kognitionstest';
      case 'warmup':
        return 'Warm-up & Selbsteinschätzung';
      case 'level-proposal':
        return 'Stufen-Empfehlung';
      case 'practice':
        return 'Übungssitzung';
      default:
        return 'Diagnosetest';
    }
  };

  const handleResume = () => {
    resumeTestSession();
    if (state.activeRoute) {
      navigate(state.activeRoute);
    }
  };

  const handleForfeit = () => {
    if (window.confirm('Möchtest du den unterbrochenen Test wirklich verwerfen? Alle bisher erfassten Antworten dieser Sitzung werden gelöscht.')) {
      forfeitTestSession();
    }
  };

  const answerCount = state.answers ? state.answers.length : 0;

  return (
    <div
      data-testid="active-test-resume-banner"
      style={{
        backgroundColor: '#EFF6FF',
        border: '1.5px solid #3B82F6',
        borderRadius: '12px',
        padding: '0.85rem 1.25rem',
        marginBottom: '1.5rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 4px 6px -1px rgba(59, 130, 246, 0.1), 0 2px 4px -2px rgba(59, 130, 246, 0.1)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '50%',
            backgroundColor: '#DBEAFE',
            color: '#1D4ED8',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <AlertCircle size={22} />
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: '0.98rem', color: '#1E3A8A' }}>
              Laufender Test unterbrochen: {getModuleName()}
            </span>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                backgroundColor: state.testStatus === 'paused' ? '#FEF3C7' : '#DCFCE7',
                color: state.testStatus === 'paused' ? '#92400E' : '#166534',
                padding: '0.15rem 0.5rem',
                borderRadius: '9999px',
                border: state.testStatus === 'paused' ? '1px solid #FDE68A' : '1px solid #BBF7D0',
              }}
            >
              {state.testStatus === 'paused' ? '⏸️ Pausiert' : '⏱️ Läuft'}
            </span>
          </div>
          <div style={{ fontSize: '0.84rem', color: '#4B5563', marginTop: '0.15rem' }}>
            Schüler: <strong>{state.studentName || state.currentStudent?.name || 'Gast'}</strong> • {answerCount} Antwort{answerCount === 1 ? '' : 'en'} gespeichert
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
        <button
          type="button"
          className="btn btn-primary"
          onClick={handleResume}
          data-testid="resume-test-button"
          style={{
            padding: '0.5rem 1.1rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontWeight: 700,
            fontSize: '0.9rem',
          }}
        >
          <Play size={16} />
          Test fortsetzen
        </button>

        <button
          type="button"
          className="btn"
          onClick={handleForfeit}
          data-testid="forfeit-test-button"
          title="Test verwerfen und Fortschritt löschen"
          style={{
            padding: '0.5rem 0.8rem',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.35rem',
            backgroundColor: '#FFFFFF',
            color: '#DC2626',
            border: '1px solid #FCA5A5',
            fontWeight: 600,
            fontSize: '0.85rem',
          }}
        >
          <Trash2 size={15} />
          Verwerfen
        </button>
      </div>
    </div>
  );
};
