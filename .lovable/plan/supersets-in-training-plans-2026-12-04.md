# Supersets in training plans

## Goal
While editing a plan, link two exercises into a superset. During a training, a superset is logged together, alternating sets: A1 → B1 → A2 → B2 → …

## Plan editor
- Each exercise card gets a "Superset with next" link button between it and the exercise below.
- Linked exercises appear inside one framed card labelled "Superset" with A / B tags; an "Unlink" button splits them again.
- Only pairs (two exercises); an exercise can be in at most one superset.
- Removing either exercise from the plan unlinks the other automatically.
- Sets, reps and kg targets stay per exercise. If set counts differ, the extra sets of the longer one come at the end.

## During a training
- On the exercise selection screen, a superset shows as one entry ("A + B") with the done marker for both.
- Tapping it opens a superset logging screen: one interleaved list of set rows, each tagged with its exercise name (A1, B1, A2, B2…), prefilled from each exercise's last entry or plan targets, using the same picker wheels.
- "Set done" follows the alternating order; the next set to do is highlighted.
- "Exercise done" saves both and returns to exercise selection.
- Exercises can still be logged on their own via search (free training unaffected).

## Sharing / import / export
- JSON plan format gets an optional superset marker per exercise (new version 2); version 1 files still import.
- Sharing links and the import function carry supersets over.

## Statistics
- Unchanged: sets are still saved per exercise, so history, "last entry" and charts keep working.

## Technical details
- Migration: add nullable `superset_group uuid` to `plan_exercises` (two rows sharing a value = one superset). No new table; RLS unchanged.
- Link: set the same new uuid on the two adjacent rows; unlink: set both to null; delete handler clears the partner.
- Ensure linked rows stay adjacent in `position` (move B directly after A when linking).
- New pure helper in `src/lib/workout.ts`: `interleaveSets(a, b)` → ordered rows; unit tests for equal and unequal set counts.
- New route `/train/$trainingId/superset/$groupId`, reusing SetPicker/NumberWheel; inserts `training_sets` per exercise with their own `set_number`.
- `plan-transfer.ts`: schema v2 with optional `superset: number` pair index; `import_training_plan` function updated to assign group uuids; tests extended.

## Optional ideas
- Supersets of 3+ exercises (giant sets), rest timer after each round.
