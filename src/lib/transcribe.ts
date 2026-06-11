export interface TranscribeSettings {
  baseUrl: string;
  model: string;
  apiKey: string;
}

export const DEFAULT_SETTINGS: TranscribeSettings = {
  baseUrl: "http://localhost:5092",
  model: "parakeet-tdt-0.6b-v3",
  apiKey: "sk-no-key-required",
};

export const MODEL_OPTIONS = [
  { value: "parakeet-tdt-0.6b-v3", label: "INT8 — fastest (recommended)" },
  { value: "grikdotnet/parakeet-tdt-0.6b-fp16", label: "FP16 — balanced" },
  { value: "istupakov/parakeet-tdt-0.6b-v3-onnx", label: "FP32 — most accurate" },
];

const SETTINGS_KEY = "parakeet.settings";
const HISTORY_KEY = "parakeet.history";

export function loadSettings(): TranscribeSettings {
  if (typeof localStorage === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: TranscribeSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export interface HistoryItem {
  id: string;
  text: string;
  createdAt: number;
  durationMs: number;
}

export function loadHistory(): HistoryItem[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? (JSON.parse(raw) as HistoryItem[]) : [];
  } catch {
    return [];
  }
}

export function saveHistory(items: HistoryItem[]) {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 100)));
}

/**
 * Send a recorded audio blob to the local Parakeet (OpenAI-compatible) server.
 * Returns the transcribed text.
 */
export async function transcribeAudio(
  blob: Blob,
  settings: TranscribeSettings,
): Promise<string> {
  const isDev = typeof window !== "undefined" && window.location.hostname === "localhost";
  const baseUrl = isDev ? "" : settings.baseUrl.replace(/\/$/, "");
  const url = `${baseUrl}/v1/audio/transcriptions`;
  const ext = blob.type.includes("ogg")
    ? "ogg"
    : blob.type.includes("mp4")
      ? "mp4"
      : "webm";

  const form = new FormData();
  form.append("file", blob, `recording.${ext}`);
  form.append("model", settings.model);
  form.append("response_format", "json");

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: settings.apiKey
        ? { Authorization: `Bearer ${settings.apiKey}` }
        : undefined,
      body: form,
    });
  } catch {
    throw new Error(
      `Could not reach the server at ${settings.baseUrl}. Make sure the Parakeet container is running and that it allows requests from this page (CORS).`,
    );
  }

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(
      `Server responded ${res.status}. ${detail.slice(0, 200)}`.trim(),
    );
  }

  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) {
    const data = (await res.json()) as { text?: string };
    return (data.text ?? "").trim();
  }
  return (await res.text()).trim();
}