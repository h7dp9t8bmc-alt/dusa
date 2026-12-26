# Current work

# Numeric controls
- [ ] Open the wheel directly inside the tapped number field, with translucent immediate neighbors; check native touch scrolling, confirmation and typing.
- [x] Keep typing and add plus/minus and staged number wheels to plan, circuit and interval settings, plus existing set wheels.
- [x] Verify typing, stepping, wheel confirmation/cancellation and phone layout: 152 tests pass; real touch wheel in timer and saving/reloading circuit rounds checked with a separate test account, test plan removed.

# Warm-up / Cool-down
- [x] Add cardio equipment and minutes under a new row in Add exercise; persist and edit durations in the plan.
- [x] Show and log minutes in training without strength/deload rules; preserve minutes in plan transfer.
- [x] Test validation, saving/reloading, undo and both stages in the running app, German/English and phone width; 88 tests passed, owner's plans preserved.
- [x] Remove the remaining imported test plan with the owner's approval; all known test plan IDs verified absent after cleanup.

# Menu, language and personalization
- [x] Replace the sign-out button on home with a menu button; sign out moves into the menu.
- [x] Add English/German and translate every screen.
- [x] Add a Settings page with account data, privacy and terms.
- [x] Let users pick the accent color.
- [x] Let users move, resize and hide the home tiles.
- [x] Add clearly marked draft privacy information and terms; operator/contact details remain to be supplied.
- [x] Use a visibly labeled placeholder contact email in the legal drafts, as requested.

# Waiting for the owner
- [ ] Complete and review the draft legal notices before public launch: real operator/contact/address, legal bases, retention periods and provider details.

# Health data
- [x] Health data tile on home with body weight, diagnoses and complaints.

# Later (asked for the future)
- [ ] Connect with the iPhone Health app, the Android equivalent, nutrition and fitness trackers (needs a phone app; the owner said "not yet" on 2026-12-21).
- [ ] Let an AI adapt the training plan to the entered health data.
- [ ] Let an AI propose whole cycles including deload weeks.
- [ ] Suggest training weights per phase from the 1RM table.
- [ ] Rep adjustment for shoulder/single-joint exercises (e.g. 10–15), once the owner confirms the rule.

# Exercise selection
- [x] Add upper/lower body, muscle groups and exercise suggestions in every plan editor.
- [x] Verify selecting and saving suggestions, duplicate protection and both languages.

# Training cycles
- [x] Create macrocycles with phases (4–8 weeks, goal, deload every 4th or 5th week) and weekly overview.
- [x] Show the current phase in training and apply the deload automatically (half the sets, 10 % less weight).
- [x] Open cycles from Plan training instead of a home tile.

# Calendar
- [x] Calendar bar on home below Start training that expands to a month view with month and year switching.
- [x] Put plans on days (once or weekly), one color per plan, cycle weeks and deload weeks shown.

# Menu rework
- [x] Language and Appearance collapsed in the menu, eight accent colors, "Connect apps" entry with an overview page.

# Direct home editing
- [x] Replace the separate layout dialog with marked widgets, drag/reorder and resize controls directly on home; keep save/cancel and show/hide.
- [x] Check mouse/touch editing, side-by-side tiles, saving and cancelling in the running app (settings requests stubbed to leave the owner's layout untouched).

# Touch drag refinement
- [x] Add hold-to-lift on tile surfaces and a floating tile that follows the finger, with edge scrolling and cancel cleanup.
- [x] Verify hold, touch movement, dropping, scrolling and existing mouse/resize controls in the browser (settings writes stubbed to preserve the owner's layout); 72 tests passed.

# Exercise types
- [x] Add machine, cable, free-weight and bodyweight selection between body area and muscle group, keeping existing exercise names and plan contents.
- [x] Test category filtering and verify the hierarchy in both languages and on a phone-sized screen; save one exercise of each type in a separate test plan and clean up. Testplan 1 left unchanged; 74 tests passed.

# Uploaded machine exercise list
- [x] Add the supplied machine exercises and individual variants to the existing muscle groups, preserving existing exercises and plans.
- [x] Check classification tests and the machine selection in the running app: 84 tests passed; all muscle groups, German/English and phone width checked without changing Testplan 1.

# Uploaded cable exercise list
- [x] Add all supplied cable exercises and individual variants to the existing body regions, without duplicating existing entries.
- [x] Check classification tests and cable selection in the running app: 96 tests passed; all cable entries checked in German/English and phone width, without changing the owner’s plans.

# Uploaded free-weight exercise list
- [x] Add supplied free-weight exercises and variants to existing body regions, retaining existing names and plans; mark full-body movements explicitly.
- [x] Check classification tests and German/English free-weight selection on desktop and phone: 105 tests passed; all entries checked in the running app without changing plans.

# Uploaded bodyweight exercise list
- [x] Add supplied bodyweight exercises and individual variants to existing body regions; retain existing entries and mark full-body movements explicitly.
- [x] Check classification tests and German/English bodyweight selection on desktop and phone: 114 tests passed; all entries checked in the running app without changing plans.

# Cardio training selection
- [x] Add Cardiotraining below Lower body with 12 equipment options, 20 free/outdoor activities and minutes, preserving warm-up/cool-down.
- [x] Test categories, timed recognition and transfer: 118 tests passed; adding, reloading, export and training with both categories checked in a separate test plan, German/English and phone width; test data removed.

# Cardio values
- [x] Log optional distance (with average), training zone, heart rate and watts for cardio; only time required: 122 tests passed, checked in the running app on desktop and phone, test data removed.

# Cardio stopwatch and statistics
- [x] Stopwatch on the cardio training screen that fills in the duration, and a cardio progress section in Statistics: 124 tests passed, checked in the running app with a separate test plan, test data removed.
- [ ] Take over cardio values from a connected Health app: waits on the phone app.

# Overall training progress
- [x] Add an overall completed-session view with volume, sets, reps and cardio minutes; retain the individual views.
- [x] Check calculations and the running statistics page on desktop and phone: 125 tests passed; all four metrics, reload, German/English and full SQL totals with 1001 sets checked; own test data removed.

# Menu information and navigation help
- [x] Add separate menu entries and pages for imprint, contact and navigation questions, in German/English.
- [x] Check menu navigation, question expansion and phone layout: all three pages, all ten FAQ toggles, German/English and public signed-out access checked; 125 tests passed.
- [x] Use explicit placeholders for operator identity, address and contact email, as requested; no working contact action. Real details and legal review remain prerequisites for public operation, not part of this placeholder request.

# Ready-made plan templates
- [x] Third category under Plan training (130 tests passed; selecting, preview, taking over a 3-day split, editing and phone width checked, test plans removed): templates by goal, exercise type (incl. mixed) and split (none, 2, 3) that become editable plans.

# Home stopwatch / interval timer
- [x] Add a narrow bar below Health data and a small tile, with stopwatch and configurable work/rest intervals plus signals.
- [x] Check timing, pause/resume, phase changes, actual audio oscillators and phone layout with a separate test account; 137 tests passed, no training data modified.

# Circuit training
- [x] Circuits as own plan and as block in a normal plan, with own work/rest time per exercise, rounds and round pause.
- [x] Circuit screen in training with interval clock, total timer, signals and reps/weight logging per round.
- [x] Keep circuits in plan export/import; 149 tests passed and full browser flow checked with a separate test account: phases/audio, pause/resume, measured seconds, reps/weight, reload/undo, statistics, German labels and phone layout. All test-created plans, trainings and exercises removed.
