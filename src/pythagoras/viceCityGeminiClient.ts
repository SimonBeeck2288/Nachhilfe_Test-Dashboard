export interface CoachChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export type GeminiCoachModel =
  | 'gemini-3.5-flash-lite'
  | 'gemini-helium'
  | 'gemini-2.5-flash'
  | 'gemini-2.0-flash';

export const DEFAULT_GEMINI_MODEL: GeminiCoachModel = 'gemini-3.5-flash-lite';

const API_KEY_STORAGE_KEY = 'vice_city_gemini_api_key_v1';
const MODEL_STORAGE_KEY = 'vice_city_gemini_model_v1';

let memoryApiKey = '';
let memoryModel: GeminiCoachModel = DEFAULT_GEMINI_MODEL;
let sessionPreferredModel: string | null = null;

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function getSavedGeminiApiKey(): string {
  const storage = getStorage();
  const stored = storage ? storage.getItem(API_KEY_STORAGE_KEY) : memoryApiKey;
  if (stored && stored.trim()) {
    return stored.trim();
  }
  const envKey = (import.meta as unknown as { env?: Record<string, string | undefined> }).env
    ?.VITE_GEMINI_API_KEY;
  return envKey ? envKey.trim() : '';
}

export function saveGeminiApiKey(apiKey: string): void {
  const clean = apiKey.trim();
  memoryApiKey = clean;
  const storage = getStorage();
  if (!storage) return;
  try {
    if (clean) {
      storage.setItem(API_KEY_STORAGE_KEY, clean);
    } else {
      storage.removeItem(API_KEY_STORAGE_KEY);
    }
  } catch {
    // ignore quota error
  }
}

export function getSavedGeminiModel(): GeminiCoachModel {
  const storage = getStorage();
  const stored = storage ? storage.getItem(MODEL_STORAGE_KEY) : memoryModel;
  if (
    stored === 'gemini-3.5-flash-lite' ||
    stored === 'gemini-helium' ||
    stored === 'gemini-2.5-flash' ||
    stored === 'gemini-2.0-flash'
  ) {
    return stored;
  }
  return DEFAULT_GEMINI_MODEL;
}

export function saveGeminiModel(model: GeminiCoachModel): void {
  memoryModel = model;
  sessionPreferredModel = null;
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(MODEL_STORAGE_KEY, model);
  } catch {
    // ignore
  }
}

export interface SendCoachChatParams {
  apiKey: string;
  model?: GeminiCoachModel;
  systemInstruction: string;
  messages: Array<{ role: 'user' | 'model'; text: string }>;
  fetchImpl?: typeof fetch;
}

export interface SendCoachChatResult {
  replyText: string;
}

/**
 * Calls the Google Gemini REST API directly from the browser for a single Socratic tutor turn.
 * Keeps output concise (maxOutputTokens: 320) so a 16-year-old with short attention never faces text walls.
 */
export async function sendGeminiCoachTurn(
  params: SendCoachChatParams
): Promise<SendCoachChatResult> {
  const {
    apiKey,
    model = DEFAULT_GEMINI_MODEL,
    systemInstruction,
    messages,
    fetchImpl = fetch,
  } = params;

  const trimmedKey = apiKey.trim();
  if (!trimmedKey) {
    throw new Error('Kein Gemini API-Key hinterlegt. Bitte im Coach-Drawer oder direkt hier eintragen.');
  }

  const contents =
    messages.length > 0
      ? messages.map((m) => ({
          role: m.role,
          parts: [{ text: m.text }],
        }))
      : [
          {
            role: 'user',
            parts: [{ text: 'Bitte starte jetzt mit deiner ersten ganz kleinen Einstiegsfrage.' }],
          },
        ];

  const callModel = async (targetModel: string, withThinkingHint = true): Promise<Response> => {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      targetModel
    )}:generateContent?key=${encodeURIComponent(trimmedKey)}`;

    const generationConfig: Record<string, unknown> = {
      temperature: 0.35,
      maxOutputTokens: 500,
    };

    if (withThinkingHint) {
      if (targetModel === 'gemini-helium') {
        generationConfig.thinkingConfig = { thinkingLevel: 'minimal' };
      } else if (targetModel === 'gemini-2.5-flash') {
        generationConfig.thinkingConfig = { thinkingBudget: 0 };
      }
    }

    return fetchImpl(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: systemInstruction }],
        },
        contents,
        generationConfig,
      }),
    });
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const shouldFallback = (status: number) =>
    status === 404 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504;

  // Build ordered fallback chain starting with session-working model (if set) or selected model
  const baseChain = [
    model,
    'gemini-3.5-flash-lite',
    'gemini-helium',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash',
  ];
  const orderedCandidates = Array.from(
    new Set(sessionPreferredModel ? [sessionPreferredModel, ...baseChain] : baseChain)
  );

  let response: Response | null = null;
  try {
    for (const candidate of orderedCandidates) {
      const useThinking = candidate === 'gemini-helium' || candidate === 'gemini-2.5-flash';
      let res = await callModel(candidate, useThinking);

      // If a model rejects thinkingConfig with 400, retry cleanly without it
      if (res.status === 400 && useThinking) {
        res = await callModel(candidate, false);
      }

      // Brief retry on transient 5xx before falling back
      if (res.status >= 500 && res.status <= 504) {
        await sleep(450);
        res = await callModel(candidate, useThinking);
      }

      response = res;
      if (res.ok) {
        sessionPreferredModel = candidate;
        break;
      }

      if (!shouldFallback(res.status)) {
        break;
      }
    }
  } catch {
    throw new Error('Verbindung zu Gemini fehlgeschlagen. Prüfe kurz das Internet oder nutze den Prompt-Kopieren-Button.');
  }

  if (!response) {
    throw new Error('Keine Antwort von Gemini erhalten. Bitte nochmal versuchen.');
  }

  if (!response.ok) {
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new Error('Der Gemini API-Key wurde abgelehnt. Bitte Key im Coach-Drawer prüfen.');
    }
    if (response.status === 429) {
      throw new Error('Gemini-Limit kurz erreicht (429). Kurz warten oder „Prompt kopieren & Gemini öffnen“ nutzen.');
    }
    throw new Error(`Gemini-API Fehler (${response.status}). Bitte nochmal versuchen oder Prompt kopieren.`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      finishReason?: string;
      content?: {
        parts?: Array<{ text?: string; thought?: boolean }>;
      };
    }>;
    promptFeedback?: { blockReason?: string };
  };

  const parts = data?.candidates?.[0]?.content?.parts ?? [];
  const visibleParts = parts.filter((p) => !p.thought && typeof p.text === 'string');
  const replyText = visibleParts
    .map((p) => p.text ?? '')
    .join('')
    .trim();

  if (!replyText) {
    const reason = data?.promptFeedback?.blockReason || data?.candidates?.[0]?.finishReason || 'leer';
    throw new Error(`Gemini hat keine sichtbare Antwort geliefert (${reason}). Versuch es einfach nochmal.`);
  }

  return { replyText };
}
