import React, { useState } from 'react';
import { FlaskConical, Hash, Languages } from 'lucide-react';
import VirtualAbacusLab from '../components/lab/VirtualAbacusLab';
import BaseNExplorerLab from '../components/lab/BaseNExplorerLab';
import LinguisticNumbersLab from '../components/lab/LinguisticNumbersLab';

type LabTab = 'abacus' | 'basen' | 'linguistics';

export const ConceptLabPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<LabTab>('abacus');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '100%', maxWidth: '1100px', margin: '0 auto' }}>
      {/* Page Title & Intro Banner */}
      <div
        className="card"
        style={{
          background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
          color: '#FFFFFF',
          padding: '2rem',
          borderRadius: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <FlaskConical size={32} color="#FDE047" />
          <h1 style={{ margin: 0, color: '#FFFFFF', fontSize: '1.8rem', fontWeight: 800 }}>
            Konzept-Labor & Experimentierfeld
          </h1>
        </div>
        <p style={{ margin: 0, color: '#E0E7FF', fontSize: '1rem', maxWidth: '800px', lineHeight: '1.5' }}>
          Begreife Mathematik und Sprache mit interaktiven Anschauungs-Modellen:
          Vom <strong>Abakus-Stellenwert-Rahmen</strong> über <strong>Dual- und Duodezimalsysteme</strong> bis hin zum <strong>deutsch-englischen Zahlenwortbau</strong> und <strong>zyklischen Wochentagskreisen</strong>.
        </p>
      </div>

      {/* Tab Navigation */}
      <div
        style={{
          display: 'flex',
          gap: '0.75rem',
          borderBottom: '2px solid var(--border)',
          paddingBottom: '0.5rem',
          overflowX: 'auto',
        }}
      >
        <button
          type="button"
          onClick={() => setActiveTab('abacus')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            backgroundColor: activeTab === 'abacus' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'abacus' ? '#FFFFFF' : 'var(--text-main)',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <span>🧮</span>
          Abakus & Stellenwert
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('basen')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            backgroundColor: activeTab === 'basen' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'basen' ? '#FFFFFF' : 'var(--text-main)',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <Hash size={18} />
          Zahlensysteme (Base-N & Bits)
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('linguistics')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            padding: '0.75rem 1.25rem',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            backgroundColor: activeTab === 'linguistics' ? 'var(--primary)' : 'transparent',
            color: activeTab === 'linguistics' ? '#FFFFFF' : 'var(--text-main)',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <Languages size={18} />
          Sprach- & Zeitlabor (DE/EN & Wochentage)
        </button>
      </div>

      {/* Active Tab View */}
      <div style={{ marginTop: '0.5rem' }}>
        {activeTab === 'abacus' && <VirtualAbacusLab />}
        {activeTab === 'basen' && <BaseNExplorerLab />}
        {activeTab === 'linguistics' && <LinguisticNumbersLab />}
      </div>
    </div>
  );
};

export default ConceptLabPage;
