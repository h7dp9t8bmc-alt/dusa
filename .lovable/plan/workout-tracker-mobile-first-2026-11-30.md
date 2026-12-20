# Workout Tracker (mobile-first)

## Goal
A mobile-optimized app to log workouts, manage training plans and view statistics. All data persistent and private per user.

## Screens
1. **Sign in / Sign up** – email + password. Every other screen requires sign-in.
2. **Home** – three large tap targets: Start training, Plan training, Statistics.
3. **Start training**
   - Tapping "Start training" immediately creates a training entry (id, date, time).
   - Choose: a saved plan, or Free training.
4. **Exercise selection** (during a training)
   - List of exercises (plan exercises first when a plan is chosen), search, and "Add new exercise".
   - Exercises already done in this training are marked.
   - "Training finished" button → ends the training, returns to Home.
5. **Exercise logging**
   - Shows the last time this exercise was done (sets with reps × weight).
   - Sets prefilled from the last entry (or plan targets); adjust reps and weight with +/- steppers.
   - "Set done" per set, "Add set", then "Exercise done" → back to exercise selection.
6. **Plan training** – list, create, edit, delete plans; a plan is a name plus ordered exercises with target sets/reps/weight.
7. **Statistics** – trainings per week, total volume, recent trainings history, and per-exercise progress chart (best weight over time).

## Design
Dark, high-contrast "gym" look with one energetic accent color, big thumb-friendly buttons, bottom-anchored primary actions, number steppers sized for one-handed use.

## Technical details
- Lovable Cloud: database + email/password sign-in.
- Tables (all with user_id, RLS: owner-only, grants per migration):
  - `exercises` (id, user_id, name, created_at)
  - `plans` (id, user_id, name, created_at)
  - `plan_exercises` (id, plan_id, exercise_id, position, target_sets, target_reps, target_weight)
  - `trainings` (id, user_id, plan_id nullable, started_at, finished_at nullable)
  - `training_sets` (id, training_id, exercise_id, set_number, reps, weight, completed_at)
- "Last entry" = sets of the most recent previous training containing that exercise.
- Routes: /auth, / (home), /train/$trainingId, /train/$trainingId/exercise/$exerciseId, /plans, /plans/$planId, /stats. Protected routes behind an auth guard.
- Unfinished training: Home shows "Resume training" if one exists.
- Charts with recharts.

## Optional ideas
- Rest timer between sets, a starter exercise library, user profiles.
