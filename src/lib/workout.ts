// Pure workout helpers (no I/O) so they can be unit tested.

export type SetRow = {
  training_id: string;
  exercise_id: string;
  set_number: number;
  reps: number;
  weight: number;
  completed_at: string;
};

/** Volume of a set list: sum of reps × weight. */
export function totalVolume(sets: Pick<SetRow, "reps" | "weight">[]): number {
  return sets.reduce((sum, s) => sum + Number(s.reps) * Number(s.weight), 0);
}

export type OverallTrainingRow = {
  training_id: string; started_at: string; volume: number; sets: number; reps: number; cardio_minutes: number;
};
export const overallMetrics = [
  { id: "volume", label: "Training volume (kg)", unit: "kg" },
  { id: "sets", label: "Sets", unit: "" },
  { id: "reps", label: "Reps", unit: "" },
  { id: "cardio_minutes", label: "Cardio time (min)", unit: "min" },
] as const;

/** SQL supplies complete session totals; normalize numbers and put sessions in chart order. */
export function overallTrainingPoints(rows: OverallTrainingRow[], language: "de" | "en") {
  return [...rows].sort((a, b) => a.started_at.localeCompare(b.started_at) || a.training_id.localeCompare(b.training_id))
    .map((row) => ({ ...row,
      volume: Number(row.volume), sets: Number(row.sets), reps: Number(row.reps), cardio_minutes: Number(row.cardio_minutes),
      date: new Date(row.started_at).toLocaleDateString(language, { day: "2-digit", month: "2-digit", year: "2-digit" }),
    }));
}

/**
 * Last entry of an exercise: all sets from the most recent training
 * (other than the current one) that contains this exercise, ordered by set number.
 */
export function lastEntry(sets: SetRow[], currentTrainingId: string): SetRow[] {
  const previous = sets.filter((s) => s.training_id !== currentTrainingId);
  if (previous.length === 0) return [];
  const latest = previous.reduce((a, b) => (a.completed_at >= b.completed_at ? a : b));
  return previous
    .filter((s) => s.training_id === latest.training_id)
    .sort((a, b) => a.set_number - b.set_number);
}

/** Monday 00:00 (local) of the week containing d. */
export function weekStart(d: Date): Date {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x;
}

/** Number of trainings per week for the last `weeks` weeks, oldest first. */
export function trainingsPerWeek(
  startedAt: string[],
  weeks: number,
  now: Date = new Date(),
): { week: string; count: number }[] {
  const current = weekStart(now);
  const buckets: { start: Date; week: string; count: number }[] = [];
  for (let i = weeks - 1; i >= 0; i--) {
    const start = new Date(current);
    start.setDate(start.getDate() - i * 7);
    buckets.push({
      start,
      week: start.toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" }),
      count: 0,
    });
  }
  for (const s of startedAt) {
    const ws = weekStart(new Date(s)).getTime();
    const b = buckets.find((x) => x.start.getTime() === ws);
    if (b) b.count++;
  }
  return buckets.map(({ week, count }) => ({ week, count }));
}

/** Best (max) weight per training for one exercise, oldest first. */
export function bestWeightPerTraining(
  sets: SetRow[],
  exerciseId: string,
): { date: string; weight: number }[] {
  const map = new Map<string, { at: string; weight: number }>();
  for (const s of sets) {
    if (s.exercise_id !== exerciseId) continue;
    const cur = map.get(s.training_id);
    const w = Number(s.weight);
    if (!cur) map.set(s.training_id, { at: s.completed_at, weight: w });
    else if (w > cur.weight) cur.weight = w;
  }
  return [...map.values()]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((v) => ({
      date: new Date(v.at).toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" }),
      weight: v.weight,
    }));
}

/** Per training for one exercise: set count, average reps, best weight; oldest first. */
export function exerciseSummaryPerTraining(
  sets: SetRow[],
  exerciseId: string,
): { date: string; sets: number; avgReps: number; maxWeight: number }[] {
  const map = new Map<string, { at: string; n: number; reps: number; max: number }>();
  for (const s of sets) {
    if (s.exercise_id !== exerciseId) continue;
    const w = Number(s.weight);
    const cur = map.get(s.training_id);
    if (!cur) map.set(s.training_id, { at: s.completed_at, n: 1, reps: Number(s.reps), max: w });
    else {
      cur.n += 1;
      cur.reps += Number(s.reps);
      if (w > cur.max) cur.max = w;
      if (s.completed_at < cur.at) cur.at = s.completed_at;
    }
  }
  return [...map.values()]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((v) => ({
      date: new Date(v.at).toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" }),
      sets: v.n,
      avgReps: Math.round((v.reps / v.n) * 10) / 10,
      maxWeight: v.max,
    }));
}

/**
 * Improvements per training: an exercise counts as improved when, compared with the previous
 * training containing it, its best weight went up (even if reps dropped), or its best weight
 * stayed the same and its total reps went up. Oldest first; first appearances never count.
 */
export function improvementsPerTraining(sets: SetRow[]): { date: string; improvements: number }[] {
  const per = new Map<string, { at: string; ex: Map<string, { max: number; reps: number }> }>();
  for (const s of sets) {
    let t = per.get(s.training_id);
    if (!t) per.set(s.training_id, (t = { at: s.completed_at, ex: new Map() }));
    if (s.completed_at < t.at) t.at = s.completed_at;
    const e = t.ex.get(s.exercise_id);
    const w = Number(s.weight);
    if (!e) t.ex.set(s.exercise_id, { max: w, reps: Number(s.reps) });
    else { e.max = Math.max(e.max, w); e.reps += Number(s.reps); }
  }
  const prev = new Map<string, { max: number; reps: number }>();
  return [...per.values()]
    .sort((a, b) => a.at.localeCompare(b.at))
    .map((t) => {
      let n = 0;
      for (const [id, cur] of t.ex) {
        const p = prev.get(id);
        if (p && (cur.max > p.max || (cur.max === p.max && cur.reps > p.reps))) n++;
        prev.set(id, cur);
      }
      return { date: new Date(t.at).toLocaleDateString(undefined, { day: "2-digit", month: "2-digit" }), improvements: n };
    });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatDuration(startIso: string, endIso: string | null): string {
  if (!endIso) return "in progress";
  const mins = Math.max(0, Math.round((Date.parse(endIso) - Date.parse(startIso)) / 60000));
  return mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins} min`;
}

/** A plan item on its own, or a superset pair of two items sharing a superset group. */
export type PlanBlock<T> =
  | { kind: "single"; item: T }
  | { kind: "superset"; group: string; items: [T, T] }
  | { kind: "circuit"; group: string; items: T[] };

/** Groups ordered plan items into blocks; a group only counts as a superset with exactly two members. */
export function planBlocks<T extends { superset_group: string | null; circuit_id?: string | null }>(items: T[]): PlanBlock<T>[] {
  const out: PlanBlock<T>[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    if (item.circuit_id) {
      const key = `circuit:${item.circuit_id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ kind: "circuit", group: item.circuit_id, items: items.filter((x) => x.circuit_id === item.circuit_id) });
      continue;
    }
    const g = item.superset_group;
    if (g && seen.has(g)) continue;
    const members = g ? items.filter((x) => x.superset_group === g) : [];
    if (g && members.length === 2 && members[0] && members[1]) {
      seen.add(g);
      out.push({ kind: "superset", group: g, items: [members[0], members[1]] });
    } else out.push({ kind: "single", item });
  }
  return out;
}

/** Move one visible plan block, keeping linked exercises together and positions contiguous. */
export function movePlanBlock<T extends { position: number; superset_group: string | null; circuit_id?: string | null }>(
  items: T[], index: number, direction: -1 | 1,
): T[] {
  const blocks = planBlocks(items);
  const destination = index + direction;
  const moving = blocks[index];
  const neighbor = blocks[destination];
  if (!moving || !neighbor) return items;
  blocks[index] = neighbor;
  blocks[destination] = moving;
  return blocks.flatMap((block) => block.kind === "single" ? [block.item] : block.items)
    .map((item, position) => ({ ...item, position }));
}

/** Alternating superset order A1, B1, A2, B2…; leftover sets of the longer exercise come last. */
export function interleaveSets<T>(a: T[], b: T[]): { side: 0 | 1; index: number; value: T }[] {
  const out: { side: 0 | 1; index: number; value: T }[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const x = a[i];
    const y = b[i];
    if (x !== undefined) out.push({ side: 0, index: i, value: x });
    if (y !== undefined) out.push({ side: 1, index: i, value: y });
  }
  return out;
}

export type WorkoutDraftSet = { id?: string; reps: number; weight: number; done: boolean };

/** Add one unfinished set to each exercise, independently retaining its latest values. */
export function appendSupersetRound(sets: [WorkoutDraftSet[], WorkoutDraftSet[]]): [WorkoutDraftSet[], WorkoutDraftSet[]] {
  const append = (rows: WorkoutDraftSet[]) => [...rows, { reps: rows.at(-1)?.reps ?? 10, weight: rows.at(-1)?.weight ?? 0, done: false }];
  return [append(sets[0]), append(sets[1])];
}
