import React from 'react';
import { AlertTriangle, Pause, Play, Trash2, X } from 'lucide-react';

export interface TestExitGuardModalProps {
  isOpen: boolean;
  onStay: () => void;
  onPauseAndLeave: () => void;
  onForfeit: () => void;
  studentName?: string;
  activeModuleName?: string;
  questionsAnsweredCount?: number;
}

export const TestExitGuardModal: React.FC<TestExitGuardModalProps> = ({
  isOpen,
  onStay,
  onPauseAndLeave,
  onForfeit,
  studentName,
  activeModuleName = 'Diagnosetest',
  questionsAnsweredCount = 0,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-guard-title"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
        padding: '1rem',
      }}
      onClick={onStay}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: '520px',
          backgroundColor: '#FFFFFF',
          borderRadius: '16px',
          boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
          border: '1px solid #FCD34D',
          padding: '1.75rem',
          position: 'relative',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onStay}
          aria-label="Schließen und im Test bleiben"
          style={{
            position: 'absolute',
            top: '1.25rem',
            right: '1.25rem',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            color: '#64748B',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0.25rem',
            borderRadius: '6px',
          }}
        >
          <X size={20} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: '#FEF3C7',
              color: '#D97706',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <AlertTriangle size={26} />
          </div>
          <div>
            <h3 id="exit-guard-title" style={{ margin: 0, fontSize: '1.25rem', color: '#1E293B' }}>
              Test läuft noch!
            </h3>
            <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748B' }}>
              Möchtest du die Seite wirklich verlassen?
            </p>
          </div>
        </div>

        <div
          style={{
            backgroundColor: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: '10px',
            padding: '0.9rem 1rem',
            marginBottom: '1.5rem',
            fontSize: '0.9rem',
            lineHeight: 1.5,
            color: '#334155',
          }}
        >
          <div>
            <strong>Schüler:</strong> {studentName || 'Gast-Schüler'}
          </div>
          <div>
            <strong>Aktives Modul:</strong> {activeModuleName}
          </div>
          <div>
            <strong>Bisher beantwortete Fragen:</strong> {questionsAnsweredCount}
          </div>
        </div>

        <p style={{ fontSize: '0.88rem', color: '#475569', marginBottom: '1.5rem', lineHeight: 1.4 }}>
          Wenn du den Test jetzt verlässt, kannst du ihn <strong>pausieren</strong> und später jederzeit über die Leiste oben fortsetzen, oder ihn komplett <strong>verwerfen</strong>.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {/* Option 1: Stay (Primary) */}
          <button
            type="button"
            className="btn btn-primary"
            onClick={onStay}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              fontWeight: 700,
              fontSize: '0.95rem',
            }}
          >
            <Play size={18} />
            Im Test bleiben & weitermachen
          </button>

          {/* Option 2: Pause and leave (Safe Exit) */}
          <button
            type="button"
            className="btn"
            onClick={onPauseAndLeave}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              backgroundColor: '#FEF3C7',
              color: '#92400E',
              border: '1px solid #FCD34D',
              fontWeight: 600,
              fontSize: '0.92rem',
            }}
          >
            <Pause size={18} />
            Test pausieren & verlassen (Später fortsetzen)
          </button>

          {/* Option 3: Forfeit (Destructive) */}
          <button
            type="button"
            className="btn"
            onClick={onForfeit}
            style={{
              width: '100%',
              padding: '0.65rem 1rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
              backgroundColor: 'transparent',
              color: '#DC2626',
              border: '1px solid #FCA5A5',
              fontWeight: 500,
              fontSize: '0.88rem',
            }}
          >
            <Trash2 size={16} />
            Test abbrechen & verwerfen (Fortschritt löschen)
          </button>
        </div>
      </div>
    </div>
  );
};
