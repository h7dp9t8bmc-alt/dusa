import { useEffect, useRef, useState } from "react";
import { Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { usePreferences } from "./PreferencesProvider";
import { intervalPosition, timerClock, validIntervals } from "@/lib/interval-timer";

export function HomeTimer({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { t } = usePreferences();
  const [mode, setMode] = useState<"watch" | "interval">("watch");
  const [work, setWork] = useState("60"), [rest, setRest] = useState("0"), [rounds, setRounds] = useState("10");
  const [elapsed, setElapsed] = useState(0), [running, setRunning] = useState(false);
  const [sound, setSound] = useState(true), [audioError, setAudioError] = useState(false);
  const [signal, setSignal] = useState(0);
  const origin = useRef(0), boundary = useRef(0), audio = useRef<AudioContext | null>(null);
  const settings = { work: Number(work), rest: Number(rest), rounds: Number(rounds) };
  const valid = [work, rest, rounds].every((v) => v.trim() !== "") && validIntervals(settings);
  const position = intervalPosition(elapsed, valid ? settings : { work: 60, rest: 0, rounds: 10 });
  const locked = running || elapsed > 0;

  function beep() {
    const ctx = audio.current;
    if (!ctx || ctx.state !== "running") { setAudioError(true); return; }
    try {
      const oscillator = ctx.createOscillator(), gain = ctx.createGain();
      oscillator.frequency.value = 880;
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(); oscillator.stop(ctx.currentTime + 0.35);
      setAudioError(false);
    } catch { setAudioError(true); }
  }
  async function prepareAudio() {
    try {
      audio.current ??= new AudioContext();
      await audio.current.resume();
      if (audio.current.state !== "running") throw new Error("audio unavailable");
      setAudioError(false);
    } catch { setAudioError(true); }
  }
  useEffect(() => () => { void audio.current?.close(); }, []);
  useEffect(() => {
    if (!running) return;
    function tick() {
      const next = Math.max(0, Date.now() - origin.current);
      if (mode === "interval") {
        const p = intervalPosition(next, { work: Number(work), rest: Number(rest), rounds: Number(rounds) });
        if (p.boundary > boundary.current) {
          boundary.current = p.boundary;
          setSignal((n) => n + 1);
          if (sound) beep();
        }
        setElapsed(Math.min(next, p.total));
        if (p.done) setRunning(false);
      } else setElapsed(next);
    }
    tick();
    const id = window.setInterval(tick, 100);
    return () => window.clearInterval(id);
  }, [running, mode, work, rest, rounds, sound]);

  function reset() { setRunning(false); setElapsed(0); boundary.current = 0; setSignal(0); }
  async function start() {
    if (mode === "interval" && (!valid || position.done)) return;
    if (sound && mode === "interval") await prepareAudio();
    origin.current = Date.now() - elapsed;
    setRunning(true);
  }

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl">
      <DialogTitle className="flex items-center gap-2 pr-6 font-display text-2xl"><Timer className="text-primary" />{t("Stopwatch/Timer")}</DialogTitle>
      <DialogDescription>{t("Measure time or repeat work and rest phases for circuit training.")}</DialogDescription>
      <div className="flex gap-2">
        {(["watch", "interval"] as const).map((m) => <Button key={m} variant={mode === m ? "default" : "secondary"} disabled={locked} aria-pressed={mode === m} onClick={() => { reset(); setMode(m); }}>{t(m === "watch" ? "Stopwatch" : "Interval timer")}</Button>)}
      </div>
      {mode === "interval" ? <fieldset disabled={locked} className="space-y-3 disabled:opacity-70">
        <div className="flex flex-wrap gap-2">{[30, 60, 120].map((seconds) => <Button key={seconds} variant="secondary" size="sm" onClick={() => setWork(String(seconds))}>{seconds === 30 ? "30 s" : `${seconds / 60} min`}</Button>)}</div>
        <div className="grid grid-cols-2 gap-3">
          {[["Work phase (seconds)", work, setWork, 1, 3600], ["Rest phase (seconds, 0 = none)", rest, setRest, 0, 3600], ["Rounds", rounds, setRounds, 1, 100]].map(([label, value, setter, min, max]) => <label key={String(label)} className="text-sm font-medium">{t(String(label))}<input type="number" inputMode="numeric" min={Number(min)} max={Number(max)} value={String(value)} onChange={(e) => (setter as (v: string) => void)(e.target.value)} className="mt-1 h-11 w-full rounded-xl border border-border bg-secondary px-3" /></label>)}
        </div>
        {!valid ? <p role="alert" className="text-sm text-destructive">{t("Work: 1–3600 seconds, rest: 0–3600 seconds, rounds: 1–100. Use whole numbers.")}</p> : null}
      </fieldset> : null}
      <div className={`rounded-2xl border p-5 text-center ${mode === "interval" && position.resting ? "border-accent bg-accent/10" : "border-primary/40 bg-primary/10"}`}>
        <p role="status" className="mb-2 font-semibold">{mode === "interval" ? position.done ? t("Circuit complete") : `${t(position.resting ? "Rest phase" : "Work phase")} · ${t("Round")} ${position.round}/${rounds}` : t("Elapsed time")}</p>
        <div role="timer" aria-label={t(mode === "watch" ? "Elapsed time" : "Time remaining")} className="font-display text-6xl font-bold tabular-nums">{timerClock(mode === "watch" ? elapsed : position.remaining, mode === "interval")}</div>
        {mode === "interval" ? <p className="mt-2 text-sm text-muted-foreground">{t("Signals")}: <span data-testid="timer-signals">{signal}</span></p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button disabled={mode === "interval" && (!valid || position.done)} onClick={() => { if (running) { setElapsed(Math.min(Date.now() - origin.current, mode === "interval" ? position.total : Infinity)); setRunning(false); } else void start(); }}>{t(running ? "Stop" : elapsed > 0 ? "Continue" : "Start")}</Button>
        <Button variant="secondary" onClick={reset}>{t("Reset")}</Button>
        <Button variant="ghost" onClick={() => onOpenChange(false)}>{t("Close")}</Button>
      </div>
      {mode === "interval" ? <div className="space-y-2">
        <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" checked={sound} onChange={(e) => { setSound(e.target.checked); if (e.target.checked) void prepareAudio(); }} />{t("Sound at each phase change")}</label>
        <Button size="sm" variant="secondary" onClick={async () => { await prepareAudio(); beep(); }}>{t("Test signal")}</Button>
        {audioError ? <p role="alert" className="text-sm text-destructive">{t("Sound is unavailable. Check your device volume and try Test signal.")}</p> : null}
      </div> : null}
      <p className="text-xs text-muted-foreground">{t("Keep this home screen open for reliable signals. Closing this panel does not stop the timer. Leaving the home screen or reloading resets it; a locked phone or background browser may delay signals. Nothing is saved to your workout.")}</p>
    </DialogContent>
  </Dialog>;
}