export type IntervalSettings = { work: number; rest: number; rounds: number };

export function validIntervals(s: IntervalSettings) {
  return Number.isInteger(s.work) && s.work >= 1 && s.work <= 3600 &&
    Number.isInteger(s.rest) && s.rest >= 0 && s.rest <= 3600 &&
    Number.isInteger(s.rounds) && s.rounds >= 1 && s.rounds <= 100;
}

// No trailing rest: the final work phase completes the circuit.
export function intervalPosition(elapsedMs: number, s: IntervalSettings) {
  const cycle = (s.work + s.rest) * 1000;
  const total = (s.rounds * s.work + (s.rounds - 1) * s.rest) * 1000;
  const elapsed = Math.max(0, Math.min(elapsedMs, total));
  const done = elapsed >= total;
  const index = Math.min(s.rounds - 1, Math.floor(elapsed / cycle));
  const within = elapsed - index * cycle;
  const resting = !done && s.rest > 0 && within >= s.work * 1000;
  const remaining = done ? 0 : (resting ? cycle : s.work * 1000) - within;
  const boundary = done ? (s.rest > 0 ? s.rounds * 2 - 1 : s.rounds) : index * (s.rest > 0 ? 2 : 1) + (resting ? 1 : 0);
  return { done, resting, round: index + 1, remaining, boundary, total };
}

export function timerClock(ms: number, countdown = false) {
  const seconds = Math.max(0, countdown ? Math.ceil(ms / 1000) : Math.floor(ms / 1000));
  const h = Math.floor(seconds / 3600), m = Math.floor(seconds / 60) % 60, s = seconds % 60;
  return `${h ? `${h}:${String(m).padStart(2, "0")}` : String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}