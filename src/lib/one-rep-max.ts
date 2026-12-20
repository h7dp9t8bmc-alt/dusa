// Epley estimate: weight × (1 + reps / 30). One rep is the lifted weight itself.
export function oneRepMax(weight: number, reps: number): number | null {
  if (!Number.isFinite(weight) || !Number.isFinite(reps) || weight <= 0 || reps < 1) return null;
  const whole = Math.floor(reps);
  const estimate = whole === 1 ? weight : weight * (1 + whole / 30);
  return Math.round(estimate * 10) / 10;
}
