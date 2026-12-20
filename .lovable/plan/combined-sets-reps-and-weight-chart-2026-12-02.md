# Combined Sets, Reps and Weight chart

## Goal
On the Statistics screen, the "Exercise progress" card shows sets, reps and weight for the chosen exercise in one chart, one point per training.

## What the user sees
- Same exercise picker as today.
- One chart per exercise, one point per training (date on the bottom axis):
  - **Sets** as bars (number of sets done that training).
  - **Reps** as a line (average reps per set).
  - **Weight** as a second line (best weight in kg).
- Two vertical scales: left for sets and reps (counts), right for weight (kg), so the small and large numbers both stay readable.
- A legend under the chart; tapping a legend entry hides or shows that series.
- Tapping a point shows a tooltip, e.g. "12 May · 4 sets · 8.5 reps · 60 kg".
- "No data yet." when the exercise has no logged sets.

## Technical details
- New pure helper in src/lib/workout.ts: `exerciseSummaryPerTraining(sets, exerciseId)` returns `{ date, sets, avgReps, maxWeight }[]` ordered by date, grouped by training_id (avgReps rounded to 1 decimal).
- Replace the LineChart in src/routes/_authenticated/stats.tsx with a recharts `ComposedChart`: `Bar dataKey="sets" yAxisId="count"`, `Line dataKey="avgReps" yAxisId="count"`, `Line dataKey="maxWeight" yAxisId="kg"`, two `YAxis` (left/right), `Legend` with click-to-toggle via local state, `Tooltip`.
- Colors from existing theme tokens (primary, accent, muted foreground).
- Add tests in src/test/workout.test.ts for the helper: grouping per training, set count, average reps, max weight.
- No database changes; data already loaded by the stats query.

## Optional ideas
- Switch reps line between average and total reps.
- Show volume (reps × weight) as an extra series.
