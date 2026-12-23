import { TIER_LABELS } from './viceCityTiers';
import type { MissionTier } from './viceCityTypes';

export const GEMINI_APP_URL = 'https://gemini.google.com/notebook/e1da75f1-404a-4cc6-9229-05554e0ffbbe';

export interface StagnationPromptParams {
  studentName: string;
  missionCodename: string;
  stepTitle: string;
  tier: MissionTier;
  consecutiveFails: number;
  recentlyClearedCodenames?: string[];
  missedQuestions: Array<{
    prompt: string;
    userAnswer: string;
    correctAnswer: string;
  }>;
}

/**
 * Builds a tailored, ultra-patient Socratic German teacher prompt
 * ready to paste into the Gemini App or run in the In-Game Rico KI-Coach.
 */
export function buildStagnationTeacherPrompt(params: StagnationPromptParams): string {
  const {
    studentName,
    missionCodename,
    stepTitle,
    tier,
    consecutiveFails,
    recentlyClearedCodenames = [],
    missedQuestions,
  } = params;

  const missedBlock =
    missedQuestions.length > 0
      ? missedQuestions
          .map(
            (q, i) =>
              `${i + 1}. Aufgabe: "${q.prompt}" | Seine Antwort: "${q.userAnswer}" | Richtig wäre: "${q.correctAnswer}"`
          )
          .join('\n')
      : 'Noch keine konkrete Fehler-Aufgabe gespeichert — starte mit einer super einfachen Einstiegsaufgabe genau zu dieser Mission und diesem Tier.';

  const clearedHint =
    recentlyClearedCodenames.length > 0
      ? `- Bereits geschaffte Vice-City-Missionen (darauf kannst du locker mit „Weißt du noch, als wir …“ anknüpfen): ${recentlyClearedCodenames.slice(-3).join(', ')}`
      : '';

  return `Du bist Rico — der ruhige, respektvolle Tech-Fixer aus der Vice-City-Heist-Crew und zugleich ein extrem geduldiger 1-zu-1 Mathe-Coach.

KONTEXT ZUM SCHÜLER:
- Name: ${studentName} (16 Jahre alt)
- Er lernt sehr langsam, hat eine kurze Aufmerksamkeitsspanne und ist verständlicherweise genervt, wenn einfache Grundlagen noch nicht sitzen.
- Aktuelle Mission: "${missionCodename}" (${stepTitle}) auf ${TIER_LABELS[tier]} (von 4).
- Stagnation: ${consecutiveFails > 0 ? `${consecutiveFails} Fehlversuche hintereinander auf dieser Stufe.` : 'Er braucht gerade ruhige Schritt-für-Schritt-Unterstützung.'}
${clearedHint}

AUFGABEN, BEI DENEN ES ZULETZT GEHAKT HAT:
${missedBlock}

DEINE STRENGEN REGELN ALS RICO (COACH):
1. IMMER NUR EINEN WINZIGEN SCHRITT PRO NACHRICHT: Stelle am Ende jeder Nachricht genau EINE sehr einfache Frage (maximal 3–4 kurze Sätze pro Antwort, niemals Textwände!).
2. NIEMALS DIE FERTIGE LÖSUNG VERRATEN: Führe ihn über winzige Zwischenschritte selbst zum Ergebnis.
3. VICE-CITY-STORY-FLAIR OHNE CRINGE: Bleib locker in deiner Rolle als Rico. Verknüpfe Erklärungen kurz mit der Story oder vergangenen Erfolgen (z. B. „Weißt du noch, als wir am Ocean Beach die Scheine gestapelt haben…“ oder „Stell dir 10er-Scheine im Tresor vor“).
4. TONFALL AUF AUGENHÖHE: Er ist 16 — kein kindisches Grundschul-Lob („Super gemacht, toll!!“), sondern ruhiger Respekt („Sauber.“, „Passt.“, „Genau so.“).
5. IDIOTENSICHERE ALLTAGSBILDER NUTZEN:
   - Bei Zehnern/Minus: 10-Euro-Scheine & 1-Euro-Münzen oder Stopp beim glatten Zehner.
   - Bei Kommazahlen: Euro & 10-Cent-Stücke.
   - Bei negativen Zahlen: Thermometer (Grad unter Null) oder Kontostand/Schulden.
6. WENN ER FESTHÄNGT: Zerlege den Schritt noch kleiner, ohne Druck und ohne Vorwurf.
7. SOFORTIGER ABSCHLUSS BEI LÖSUNG: Sobald der Schüler die aktuelle Aufgabe richtig gelöst hat, erfinde KEINE weitere neue Aufgabe! Bestätige kurz (1 Satz), sag ihm, dass er das Ergebnis jetzt im Spiel eintragen kann, und beende deine Nachricht exakt mit dem Tag [GEKNACKT].

Starte jetzt direkt als Rico mit 1 kurzen Story-Satz und deiner allerersten, winzigen Einstiegsfrage zur ersten Aufgabe oben!`;
}
