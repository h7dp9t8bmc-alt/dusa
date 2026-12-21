import { z } from "zod";

// Fixed exercise selection; only selected exercises become account-owned rows.
export const bodyAreas = [
  { name: "Upper body", groups: ["Chest", "Back muscles", "Shoulders", "Arms", "Abs"] },
  { name: "Lower body", groups: ["Hips & glutes", "Legs – front thighs", "Legs – back thighs", "Legs – lower legs"] },
] as const;

export const exerciseTypes = [
  { id: "machine", name: "Machine exercises" },
  { id: "cable", name: "Cable exercises" },
  { id: "free", name: "Free-weight exercises" },
  { id: "bodyweight", name: "Bodyweight exercises" },
] as const;
export type ExerciseType = (typeof exerciseTypes)[number]["id"];

const entries = [
  ["Chest", "Bench press", "Bankdrücken", "free"],
  ["Chest", "Dumbbell bench press", "Kurzhantel-Bankdrücken", "free"],
  ["Chest", "Incline bench press", "Schrägbankdrücken", "free"],
  ["Chest", "Push-up", "Liegestütze", "bodyweight"],
  ["Back muscles", "Lat pulldown", "Latziehen", "cable"],
  ["Back muscles", "Pull-up", "Klimmzüge", "bodyweight"],
  ["Back muscles", "Seated cable row", "Rudern am Kabelzug", "cable"],
  ["Back muscles", "Dumbbell row", "Kurzhantelrudern", "free"],
  ["Shoulders", "Shoulder press", "Schulterdrücken", "free"],
  ["Shoulders", "Lateral raise", "Seitheben", "free"],
  ["Shoulders", "Reverse fly", "Reverse Flys", "free"],
  ["Arms", "Dumbbell biceps curl", "Bizepscurls mit Kurzhanteln", "free"],
  ["Arms", "Hammer curl", "Hammercurls", "free"],
  ["Arms", "Cable triceps pushdown", "Trizepsdrücken am Kabelzug", "cable"],
  ["Arms", "Overhead triceps extension", "Trizepsstrecken über Kopf", "free"],
  ["Abs", "Crunch", "Crunches", "bodyweight"],
  ["Abs", "Reverse crunch", "Reverse Crunches", "bodyweight"],
  ["Abs", "Hanging knee raise", "Hängendes Knieheben", "bodyweight"],
  ["Hips & glutes", "Hip thrust", "Hip Thrust", "free"],
  ["Hips & glutes", "Glute bridge", "Beckenheben", "bodyweight"],
  ["Hips & glutes", "Hip abduction machine", "Hüftabduktion an der Maschine", "machine"],
  ["Hips & glutes", "Hip adduction machine", "Hüftadduktion an der Maschine", "machine"],
  ["Legs – front thighs", "Squat", "Kniebeugen", "free"],
  ["Legs – front thighs", "Leg press", "Beinpresse", "machine"],
  ["Legs – front thighs", "Leg extension", "Beinstrecken", "machine"],
  ["Legs – front thighs", "Lunge", "Ausfallschritte", "bodyweight"],
  ["Legs – back thighs", "Romanian deadlift", "Rumänisches Kreuzheben", "free"],
  ["Legs – back thighs", "Seated leg curl", "Beinbeugen sitzend", "machine"],
  ["Legs – back thighs", "Lying leg curl", "Beinbeugen liegend", "machine"],
  ["Legs – lower legs", "Standing calf raise", "Wadenheben stehend", "machine"],
  ["Legs – lower legs", "Seated calf raise", "Wadenheben sitzend", "machine"],
  ["Legs – lower legs", "Tibialis raise (dorsiflexion)", "Fußheben (Dorsalflexion)", "bodyweight"],
  ["Chest", "Chest press machine", "Brustpresse an der Maschine", "machine"],
  ["Chest", "Pec deck", "Butterfly an der Maschine", "machine"],
  ["Chest", "Cable chest fly", "Flys am Kabelzug", "cable"],
  ["Back muscles", "Seated row machine", "Rudern an der Maschine", "machine"],
  ["Shoulders", "Shoulder press machine", "Schulterdrücken an der Maschine", "machine"],
  ["Shoulders", "Reverse pec deck", "Reverse Butterfly an der Maschine", "machine"],
  ["Shoulders", "Cable lateral raise", "Seitheben am Kabelzug", "cable"],
  ["Shoulders", "Pike push-up", "Pike-Liegestütze", "bodyweight"],
  ["Arms", "Biceps curl machine", "Bizepscurls an der Maschine", "machine"],
  ["Arms", "Triceps extension machine", "Trizepsstrecken an der Maschine", "machine"],
  ["Arms", "Cable biceps curl", "Bizepscurls am Kabelzug", "cable"],
  ["Arms", "Bodyweight dip", "Dips mit Körpergewicht", "bodyweight"],
  ["Abs", "Abdominal crunch machine", "Bauchpresse an der Maschine", "machine"],
  ["Abs", "Cable crunch", "Crunches am Kabelzug", "cable"],
  ["Abs", "Weighted crunch", "Crunches mit Zusatzgewicht", "free"],
  ["Hips & glutes", "Cable glute kickback", "Kickbacks am Kabelzug", "cable"],
  ["Hips & glutes", "Cable hip abduction", "Hüftabduktion am Kabelzug", "cable"],
  ["Legs – front thighs", "Cable squat", "Kniebeugen am Kabelzug", "cable"],
  ["Legs – front thighs", "Bodyweight squat", "Kniebeugen mit Körpergewicht", "bodyweight"],
  ["Legs – back thighs", "Cable pull-through", "Pull-Through am Kabelzug", "cable"],
  ["Legs – back thighs", "Sliding leg curl", "Beinbeugen gleitend mit Körpergewicht", "bodyweight"],
  ["Legs – lower legs", "Dumbbell standing calf raise", "Wadenheben stehend mit Kurzhanteln", "free"],
  ["Legs – lower legs", "Bodyweight standing calf raise", "Wadenheben stehend mit Körpergewicht", "bodyweight"],
  ["Chest", "Flat chest press machine", "Brustpresse flach", "machine"],
  ["Chest", "Incline chest press machine", "Brustpresse schräg", "machine"],
  ["Chest", "Decline chest press machine", "Brustpresse negativ", "machine"],
  ["Back muscles", "Wide-grip lat pulldown machine", "Latzug am Gerät – breiter Griff", "machine"],
  ["Back muscles", "Close-grip lat pulldown machine", "Latzug am Gerät – enger Griff", "machine"],
  ["Back muscles", "Underhand lat pulldown machine", "Latzug am Gerät – Untergriff", "machine"],
  ["Back muscles", "Chest-supported seated row machine", "Rudermaschine sitzend mit Brustpolster", "machine"],
  ["Back muscles", "Unsupported seated row machine", "Rudermaschine sitzend ohne Brustpolster", "machine"],
  ["Back muscles", "Chest-supported T-bar row", "T-Bar-Rudern mit Brustpolster", "machine"],
  ["Back muscles", "Pullover machine", "Pullover-Maschine", "machine"],
  ["Back muscles", "Assisted pull-up machine", "Klimmzugmaschine mit Unterstützung", "machine"],
  ["Back muscles", "Back extension machine", "Rückenstrecker am Gerät", "machine"],
  ["Shoulders", "Lateral raise machine", "Seithebemaschine", "machine"],
  ["Shoulders", "Shrug machine", "Shrug-Maschine", "machine"],
  ["Arms", "Preacher curl machine", "Scottcurl-Maschine", "machine"],
  ["Arms", "Seated triceps extension machine", "Trizepsstrecken am Gerät – sitzend", "machine"],
  ["Arms", "Overhead triceps extension machine", "Trizepsstrecken am Gerät – über Kopf", "machine"],
  ["Arms", "Dip machine", "Dipmaschine", "machine"],
  ["Arms", "Assisted dip machine", "Dips mit Unterstützung", "machine"],
  ["Arms", "Forearm machine", "Unterarmmaschine", "machine"],
  ["Legs – front thighs", "Horizontal leg press", "Beinpresse horizontal", "machine"],
  ["Legs – front thighs", "45-degree leg press", "Beinpresse 45°", "machine"],
  ["Legs – front thighs", "Hack squat machine", "Hackenschmidt-Kniebeuge", "machine"],
  ["Legs – front thighs", "Pendulum squat machine", "Pendelkniebeuge", "machine"],
  ["Legs – front thighs", "V-squat machine", "V-Squat", "machine"],
  ["Legs – front thighs", "Belt squat machine", "Belt Squat", "machine"],
  ["Legs – back thighs", "Standing leg curl", "Beinbeugen stehend", "machine"],
  ["Legs – lower legs", "Tibialis machine", "Tibialis-Maschine", "machine"],
  ["Hips & glutes", "Hip thrust machine", "Hip-Thrust-Maschine", "machine"],
  ["Hips & glutes", "Glute kickback machine", "Glute-Kickback-Maschine", "machine"],
  ["Abs", "Torso rotation machine", "Rotationsmaschine", "machine"],
  ["Chest", "High-to-low cable fly", "Flys am Kabelzug von oben", "cable"],
  ["Chest", "Mid-height cable fly", "Flys am Kabelzug auf Brusthöhe", "cable"],
  ["Chest", "Low-to-high cable fly", "Flys am Kabelzug von unten", "cable"],
  ["Chest", "Standing cable chest press", "Brustpresse am Kabelzug stehend", "cable"],
  ["Chest", "Bench cable chest press", "Brustpresse am Kabelzug auf der Bank", "cable"],
  ["Back muscles", "Single-arm cable lat pulldown", "Latziehen am Kabelzug einarmig", "cable"],
  ["Back muscles", "Kneeling cable lat pulldown", "Latziehen am Kabelzug kniend", "cable"],
  ["Back muscles", "Standing cable row", "Rudern am Kabelzug stehend", "cable"],
  ["Back muscles", "Straight-arm cable pulldown", "Überzüge am Kabelzug mit gestreckten Armen", "cable"],
  ["Back muscles", "Cable back extension", "Rückenstrecken am Kabelzug", "cable"],
  ["Shoulders", "Cable front raise", "Frontheben am Kabelzug", "cable"],
  ["Shoulders", "Cable reverse fly", "Reverse Flys am Kabelzug", "cable"],
  ["Shoulders", "Cable face pull", "Face Pulls am Kabelzug", "cable"],
  ["Shoulders", "Cable shoulder press", "Schulterdrücken am Kabelzug", "cable"],
  ["Shoulders", "Cable upright row", "Aufrechtes Rudern am Kabelzug", "cable"],
  ["Shoulders", "Cable shrug", "Shrugs am Kabelzug", "cable"],
  ["Shoulders", "Cable external rotation", "Außenrotation am Kabelzug", "cable"],
  ["Shoulders", "Cable internal rotation", "Innenrotation am Kabelzug", "cable"],
  ["Arms", "Bar cable biceps curl", "Bizepscurls am Kabelzug mit Stange", "cable"],
  ["Arms", "Rope cable biceps curl", "Bizepscurls am Kabelzug mit Seil", "cable"],
  ["Arms", "Single-arm cable biceps curl", "Bizepscurls am Kabelzug einarmig", "cable"],
  ["Arms", "Rope cable hammer curl", "Hammercurls am Kabelzug mit Seil", "cable"],
  ["Arms", "Bayesian cable curl", "Bayesian Curls am Kabelzug (Arm hinter dem Körper)", "cable"],
  ["Arms", "Cable preacher curl", "Scottcurls am Kabelzug", "cable"],
  ["Arms", "Cable reverse curl", "Reverse Curls am Kabelzug", "cable"],
  ["Arms", "Cable wrist curl", "Handgelenkbeugen am Kabelzug", "cable"],
  ["Arms", "Cable wrist extension", "Handgelenkstrecken am Kabelzug", "cable"],
  ["Arms", "Bar cable triceps pushdown", "Trizepsdrücken am Kabelzug mit Stange", "cable"],
  ["Arms", "V-bar cable triceps pushdown", "Trizepsdrücken am Kabelzug mit V-Griff", "cable"],
  ["Arms", "Rope cable triceps pushdown", "Trizepsdrücken am Kabelzug mit Seil", "cable"],
  ["Arms", "Cable overhead triceps extension", "Überkopfstrecken am Kabelzug", "cable"],
  ["Arms", "Cable triceps kickback", "Trizeps-Kickbacks am Kabelzug", "cable"],
  ["Arms", "Cross-body single-arm cable triceps extension", "Trizepsstrecken am Kabelzug einarmig quer vor dem Körper", "cable"],
  ["Hips & glutes", "Cable hip adduction", "Hüftadduktion am Kabelzug", "cable"],
  ["Hips & glutes", "Cable hip flexion", "Hüftbeugen am Kabelzug (Knie anziehen)", "cable"],
  ["Legs – front thighs", "Cable lunge", "Ausfallschritte am Kabelzug", "cable"],
  ["Legs – front thighs", "Ankle-strap cable leg extension", "Beinstrecken am Kabelzug mit Fußschlaufe", "cable"],
  ["Legs – back thighs", "Cable Romanian deadlift", "Rumänisches Kreuzheben am Kabelzug", "cable"],
  ["Legs – back thighs", "Ankle-strap cable leg curl", "Beinbeugen am Kabelzug mit Fußschlaufe", "cable"],
  ["Abs", "Kneeling cable crunch", "Kabelcrunches kniend", "cable"],
  ["Abs", "Cable woodchopper", "Holzhacker am Kabelzug (Woodchopper)", "cable"],
  ["Abs", "Cable Pallof press", "Pallof Press am Kabelzug", "cable"],
  ["Abs", "Cable side bend", "Seitbeugen am Kabelzug", "cable"],
  ["Abs", "Cable torso rotation", "Rumpfrotation am Kabelzug", "cable"],
] as const;
export const exerciseCatalog = entries.map(([group, name, de, type]) => ({ group, name, de, type }));
export type CatalogExercise = (typeof exerciseCatalog)[number];
const normalize = (name: string) => name.trim().toLocaleLowerCase();
export const cardioDevices = [
  { name: "Treadmill", de: "Laufband" },
  { name: "Stationary bike", de: "Fahrradergometer" },
  { name: "Recumbent bike", de: "Liegeergometer" },
  { name: "Elliptical trainer", de: "Crosstrainer" },
  { name: "Rowing machine", de: "Ruderergometer" },
  { name: "Stair climber", de: "Stairmaster / Treppensteiger" },
  { name: "Air bike", de: "Air Bike" },
  { name: "Ski ergometer", de: "Ski-Ergometer" },
] as const;
export const cardioPhases = ["Warm-up", "Cool-down"] as const;
export type CardioPhase = (typeof cardioPhases)[number];
export const durationSchema = z.number().positive().max(600);
export function parseMinutes(value: string): number | null {
  const parsed = durationSchema.safeParse(Number(value.trim().replace(",", ".")));
  return parsed.success ? parsed.data : null;
}
export const cardioCatalog = cardioPhases.flatMap((phase) => cardioDevices.map((device) => ({
  name: `${phase} · ${device.name}`, de: `${phase} · ${device.de}`, phase,
})));
export type CardioExercise = (typeof cardioCatalog)[number];
export function cardioEntry(name: string) {
  return cardioCatalog.find((entry) => normalize(entry.name) === normalize(name) || normalize(entry.de) === normalize(name));
}
export function catalogEntry(name: string) {
  return exerciseCatalog.find((entry) => normalize(entry.name) === normalize(name) || normalize(entry.de) === normalize(name));
}
export function exerciseLabel(name: string, language: "en" | "de") {
  const entry = catalogEntry(name) ?? cardioEntry(name);
  return entry ? language === "de" ? entry.de : entry.name : name;
}
export function matchingExercise<T extends { name: string }>(entry: { name: string; de: string }, exercises: readonly T[]) {
  return exercises.find((exercise) => normalize(exercise.name) === normalize(entry.name) || normalize(exercise.name) === normalize(entry.de));
}
export function exercisesForGroup(group: string, type?: ExerciseType) {
  return exerciseCatalog.filter((entry) => entry.group === group && (!type || entry.type === type));
}
