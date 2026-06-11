import { useCallback, useEffect, useRef, useState } from "react";
import { Mic, Square, Copy, Check, Trash2, Settings, Loader2, Zap } from "lucide-react";
import { toast } from "sonner";
import logo from "@/assets/logo.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRecorder } from "@/hooks/use-recorder";
import {
  MODEL_OPTIONS,
  type HistoryItem,
  type TranscribeSettings,
  loadHistory,
  loadSettings,
  saveHistory,
  saveSettings,
  transcribeAudio,
} from "@/lib/transcribe";

function formatTime(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export default function Dictation() {
  const { state, error, start, stop } = useRecorder();
  const [settings, setSettings] = useState<TranscribeSettings>(loadSettings);
  const [draft, setDraft] = useState<TranscribeSettings>(settings);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [transcript, setTranscript] = useState("");
  const [busy, setBusy] = useState(false);
  const [autoCopy, setAutoCopy] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [copied, setCopied] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  useEffect(() => {
    if (state === "recording") {
      const startedAt = Date.now();
      setElapsed(0);
      timerRef.current = setInterval(() => setElapsed(Date.now() - startedAt), 100);
    } else if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [state]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const handleStop = useCallback(async () => {
    const result = await stop();
    if (!result) return;
    setBusy(true);
    try {
      const text = await transcribeAudio(result.blob, settings);
      if (!text) {
        toast.message("No speech detected.");
        return;
      }
      setTranscript(text);
      const item: HistoryItem = {
        id: crypto.randomUUID(),
        text,
        createdAt: Date.now(),
        durationMs: result.durationMs,
      };
      const next = [item, ...history];
      setHistory(next);
      saveHistory(next);
      if (autoCopy && (await copyText(text))) {
        toast.success("Transcribed & copied to clipboard");
      } else {
        toast.success("Transcribed");
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Transcription failed");
    } finally {
      setBusy(false);
    }
  }, [stop, settings, history, autoCopy]);

  const toggle = useCallback(() => {
    if (busy) return;
    if (state === "recording") void handleStop();
    else void start();
  }, [busy, state, handleStop, start]);

  // Push-to-talk: hold Space (when not typing in a field)
  useEffect(() => {
    const isTyping = (el: EventTarget | null) =>
      el instanceof HTMLElement &&
      (el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.isContentEditable);
    const down = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || isTyping(e.target) || settingsOpen) return;
      e.preventDefault();
      if (state === "idle" && !busy) void start();
    };
    const up = (e: KeyboardEvent) => {
      if (e.code !== "Space" || isTyping(e.target) || settingsOpen) return;
      e.preventDefault();
      if (state === "recording") void handleStop();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [state, busy, start, handleStop, settingsOpen]);

  const persistSettings = () => {
    setSettings(draft);
    saveSettings(draft);
    setSettingsOpen(false);
    toast.success("Settings saved");
  };

  const recording = state === "recording";

  return (
    <main className="bg-hero relative flex min-h-screen flex-col items-center px-4 py-8">
      <header className="flex w-full max-w-2xl items-center justify-between">
        <div className="flex items-center gap-3">
          <img src={logo} alt="Parakeet Flow logo" width={40} height={40} className="h-10 w-10" />
          <div>
            <h1 className="text-lg font-semibold leading-tight">Parakeet Flow</h1>
            <p className="text-xs text-muted-foreground">Local voice dictation</p>
          </div>
        </div>
        <Dialog
          open={settingsOpen}
          onOpenChange={(o) => {
            setSettingsOpen(o);
            if (o) setDraft(settings);
          }}
        >
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Settings">
              <Settings className="h-5 w-5" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Server settings</DialogTitle>
              <DialogDescription>
                Point this at your local Parakeet container.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label htmlFor="baseUrl">Server URL</Label>
                <Input
                  id="baseUrl"
                  value={draft.baseUrl}
                  onChange={(e) => setDraft({ ...draft, baseUrl: e.target.value })}
                  placeholder="http://localhost:5092"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="model">Model</Label>
                <Select
                  value={draft.model}
                  onValueChange={(v) => setDraft({ ...draft, model: v })}
                >
                  <SelectTrigger id="model">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {MODEL_OPTIONS.map((m) => (
                      <SelectItem key={m.value} value={m.value}>
                        {m.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="apiKey">API key (optional)</Label>
                <Input
                  id="apiKey"
                  value={draft.apiKey}
                  onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                  placeholder="sk-no-key-required"
                />
              </div>
              <Button className="w-full" onClick={persistSettings}>
                Save
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </header>

      <section className="mt-16 flex flex-col items-center">
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-label={recording ? "Stop recording" : "Start recording"}
          className={`flex h-36 w-36 items-center justify-center rounded-full transition-transform active:scale-95 disabled:opacity-70 ${
            recording
              ? "mic-recording bg-destructive text-destructive-foreground"
              : "mic-glow bg-primary text-primary-foreground hover:scale-105"
          }`}
        >
          {busy ? (
            <Loader2 className="h-12 w-12 animate-spin" />
          ) : recording ? (
            <Square className="h-12 w-12" fill="currentColor" />
          ) : (
            <Mic className="h-14 w-14" />
          )}
        </button>

        <div className="mt-6 h-7 text-center">
          {recording ? (
            <div className="flex items-center gap-3">
              <div className="flex h-5 items-end gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className="eq-bar w-1 rounded-full bg-destructive"
                    style={{ height: "20px", animationDelay: `${i * 0.12}s` }}
                  />
                ))}
              </div>
              <span className="font-mono text-sm tabular-nums text-foreground">
                {formatTime(elapsed)}
              </span>
            </div>
          ) : busy ? (
            <span className="text-sm text-muted-foreground">Transcribing…</span>
          ) : (
            <span className="text-sm text-muted-foreground">
              Tap the mic or hold <kbd className="rounded bg-secondary px-1.5 py-0.5 text-xs">Space</kbd>
            </span>
          )}
        </div>
      </section>

      <section className="mt-10 w-full max-w-2xl">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Latest transcript</span>
          <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
            Auto-copy
            <Switch checked={autoCopy} onCheckedChange={setAutoCopy} />
          </label>
        </div>
        <div className="mt-2 min-h-28 rounded-xl border border-border bg-card p-4">
          {transcript ? (
            <div className="flex items-start justify-between gap-3">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">{transcript}</p>
              <Button
                variant="ghost"
                size="icon"
                className="shrink-0"
                aria-label="Copy"
                onClick={async () => {
                  if (await copyText(transcript)) {
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1500);
                  }
                }}
              >
                {copied ? <Check className="h-4 w-4 text-primary" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              Your transcription will appear here, ready to paste anywhere.
            </p>
          )}
        </div>
      </section>

      {history.length > 0 && (
        <section className="mt-8 w-full max-w-2xl">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">History</span>
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              onClick={() => {
                setHistory([]);
                saveHistory([]);
              }}
            >
              <Trash2 className="mr-1 h-3.5 w-3.5" /> Clear
            </Button>
          </div>
          <ul className="mt-2 space-y-2">
            {history.map((h) => (
              <li
                key={h.id}
                className="group flex items-start justify-between gap-3 rounded-xl border border-border bg-card/60 p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm">{h.text}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(h.createdAt).toLocaleTimeString()} · {formatTime(h.durationMs)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="shrink-0 opacity-0 transition group-hover:opacity-100"
                  aria-label="Copy entry"
                  onClick={() => copyText(h.text).then((ok) => ok && toast.success("Copied"))}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <footer className="mt-auto pt-10 text-center text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <Zap className="h-3 w-3 text-primary" /> Runs fully local · {settings.baseUrl}
        </span>
      </footer>
    </main>
  );
}