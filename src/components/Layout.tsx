import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { Brain, FlaskConical, Gamepad2, LayoutDashboard, Sprout, UserCheck, Users, Wand2, Zap } from 'lucide-react';
import { useTestSession } from '../context/TestSessionContext';
import { StudentSwitcherModal } from './StudentSwitcherModal';
import { DevWidget } from './dev/DevWidget';
import { TestExitGuardModal } from './TestExitGuardModal';
import { ActiveTestResumeBanner } from './ActiveTestResumeBanner';

const ACTIVE_TEST_ROUTES = ['/warmup', '/cognition', '/level-proposal', '/math', '/english'];

const Layout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { state, currentStudent, pauseTestSession, forfeitTestSession } = useTestSession();
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false);
  const [isExitGuardOpen, setIsExitGuardOpen] = useState(false);
  const [pendingNavigationPath, setPendingNavigationPath] = useState<string | null>(null);

  const isTestInProgress =
    state.testStatus === 'in_progress' &&
    ACTIVE_TEST_ROUTES.includes(location.pathname);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isTestInProgress) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isTestInProgress]);

  const handleNavClick = (e: React.MouseEvent, targetPath: string) => {
    if (isTestInProgress) {
      e.preventDefault();
      setPendingNavigationPath(targetPath);
      setIsExitGuardOpen(true);
    }
  };

  const handleOpenSwitcher = () => {
    if (isTestInProgress) {
      setPendingNavigationPath('OPEN_SWITCHER');
      setIsExitGuardOpen(true);
    } else {
      setIsSwitcherOpen(true);
    }
  };

  const handleStayInTest = () => {
    setIsExitGuardOpen(false);
    setPendingNavigationPath(null);
  };

  const handlePauseAndLeave = () => {
    pauseTestSession();
    setIsExitGuardOpen(false);
    const target = pendingNavigationPath;
    setPendingNavigationPath(null);
    if (target === 'OPEN_SWITCHER') {
      setIsSwitcherOpen(true);
    } else if (target) {
      navigate(target);
    }
  };

  const handleForfeitAndLeave = () => {
    forfeitTestSession();
    setIsExitGuardOpen(false);
    const target = pendingNavigationPath;
    setPendingNavigationPath(null);
    if (target === 'OPEN_SWITCHER') {
      setIsSwitcherOpen(true);
    } else if (target) {
      navigate(target);
    }
  };

  const getActiveModuleName = () => {
    switch (state.activeModule) {
      case 'math':
        return 'Mathematik-Test';
      case 'english':
        return 'Englisch-Test';
      case 'cognition':
        return 'Kognitionstest';
      case 'warmup':
        return 'Warm-up';
      case 'level-proposal':
        return 'Stufen-Empfehlung';
      default:
        return 'Diagnosetest';
    }
  };

  return (
    <div className="fade-in" style={{ width: '100%' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <Link
          to="/"
          onClick={(e) => handleNavClick(e, '/')}
          style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', gap: '0.5rem' }}
        >
          <Brain size={32} color="var(--primary)" />
          <h2>DiagnoseTool</h2>
          <span
            title="App-Version"
            style={{
              fontSize: '0.72rem',
              fontWeight: 600,
              color: '#64748B',
              backgroundColor: '#F1F5F9',
              border: '1px solid #E2E8F0',
              padding: '0.12rem 0.45rem',
              borderRadius: '999px',
              marginLeft: '0.2rem',
            }}
          >
            v0.1.0
          </span>
        </Link>
        
        <nav style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          {(currentStudent || state.studentName) && (
            <button
              type="button"
              onClick={handleOpenSwitcher}
              title="Aktiven Schüler ansehen / wechseln"
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                fontWeight: 600,
                color: 'var(--primary)',
                backgroundColor: '#F0F7FF',
                border: '1px solid #BFDBFE',
                padding: '0.4rem 0.75rem',
                borderRadius: 'var(--radius-md)',
                fontSize: '0.88rem'
              }}>
                <UserCheck size={16} />
                {currentStudent ? `${currentStudent.name} (Kl. ${currentStudent.gradeLevel})` : state.studentName}
                {(state.accessibilitySettings?.directQuestions || state.accessibilitySettings?.reducedSensory) && (
                  <span
                    style={{
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      backgroundColor: '#0284C7',
                      color: '#FFFFFF',
                      padding: '0.1rem 0.4rem',
                      borderRadius: '10px',
                      marginLeft: '0.2rem',
                    }}
                    title="Direkt & Reizarm Modus aktiv"
                  >
                    D/R
                  </span>
                )}
              </span>
            </button>
          )}

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleOpenSwitcher}
            style={{ padding: '0.5rem 0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <UserCheck size={18} />
            Schüler wechseln
          </button>

          {location.pathname !== '/' && (
            <Link
              to="/"
              onClick={(e) => handleNavClick(e, '/')}
              className="btn btn-secondary"
              style={{ padding: '0.5rem 1rem' }}
            >
              <Users size={18} />
              Roster
            </Link>
          )}

          <Link
            to="/pythagoras"
            onClick={(e) => handleNavClick(e, '/pythagoras')}
            className="btn"
            style={{
              padding: '0.5rem 0.95rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#0F1024',
              color: '#00F0FF',
              border: '1px solid #FF2E93',
              fontWeight: 800,
            }}
          >
            <Gamepad2 size={18} color="#FF2E93" />
            Vice City: Pythagoras
          </Link>

          <Link
            to="/microsteps"
            onClick={(e) => handleNavClick(e, '/microsteps')}
            className="btn"
            style={{
              padding: '0.5rem 0.9rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: '#ECFDF5',
              color: '#065F46',
              border: '1px solid #A7F3D0',
              fontWeight: 700,
            }}
          >
            <Sprout size={18} color="#059669" />
            Mathe
          </Link>

          {location.pathname !== '/lab' && (
            <Link
              to="/lab"
              onClick={(e) => handleNavClick(e, '/lab')}
              className="btn"
              style={{
                padding: '0.5rem 0.9rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: '#EEF2FF',
                color: '#4F46E5',
                border: '1px solid #C7D2FE',
                fontWeight: 700,
              }}
            >
              <FlaskConical size={18} color="#4F46E5" />
              Konzept-Labor
            </Link>
          )}

          {location.pathname !== '/practice' && (
            <Link
              to="/practice"
              onClick={(e) => handleNavClick(e, '/practice')}
              className="btn btn-secondary"
              style={{ padding: '0.5rem 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <Wand2 size={18} />
              Übungs-Generator
            </Link>
          )}

          {location.pathname !== '/ab-test' && (
            <Link
              to="/ab-test"
              onClick={(e) => handleNavClick(e, '/ab-test')}
              className="btn"
              style={{
                padding: '0.5rem 0.9rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                backgroundColor: '#EDE9FE',
                color: '#6D28D9',
                border: '1px solid #DDD6FE',
                fontWeight: 700,
              }}
            >
              <Zap size={18} color="#7C3AED" />
              Aufgaben-Check
            </Link>
          )}

          {location.pathname !== '/dashboard' && (
            <Link
              to="/dashboard"
              onClick={(e) => handleNavClick(e, '/dashboard')}
              className="btn btn-secondary"
              style={{ padding: '0.5rem 1rem' }}
            >
              <LayoutDashboard size={20} />
              Dashboard
            </Link>
          )}

          <Link
            to="/dev"
            data-testid="nav-dev-link"
            onClick={(e) => handleNavClick(e, '/dev')}
            className="btn"
            style={{
              padding: '0.5rem 0.9rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              backgroundColor: location.pathname === '/dev' ? '#1E1B4B' : '#F1F5F9',
              color: location.pathname === '/dev' ? '#FFFFFF' : '#334155',
              border: location.pathname === '/dev' ? '1px solid #312E81' : '1px solid #CBD5E1',
              fontWeight: 700,
            }}
          >
            <span>🛠️</span>
            <span>Dev</span>
          </Link>
        </nav>
      </header>

      <ActiveTestResumeBanner />

      <main>
        <Outlet />
      </main>

      <DevWidget />

      <StudentSwitcherModal
        isOpen={isSwitcherOpen}
        onClose={() => setIsSwitcherOpen(false)}
      />

      <TestExitGuardModal
        isOpen={isExitGuardOpen}
        studentName={state.studentName || currentStudent?.name}
        activeModuleName={getActiveModuleName()}
        questionsAnsweredCount={state.answers ? state.answers.length : 0}
        onStay={handleStayInTest}
        onPauseAndLeave={handlePauseAndLeave}
        onForfeit={handleForfeitAndLeave}
      />
    </div>
  );
};

export default Layout;
