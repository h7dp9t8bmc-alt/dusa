// Small, fixed starter selection; only selected exercises become account-owned rows.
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
] as const;
export const exerciseCatalog = entries.map(([group, name, de, type]) => ({ group, name, de, type }));
export type CatalogExercise = (typeof exerciseCatalog)[number];
const normalize = (name: string) => name.trim().toLocaleLowerCase();
export function catalogEntry(name: string) {
  return exerciseCatalog.find((entry) => normalize(entry.name) === normalize(name) || normalize(entry.de) === normalize(name));
}
export function exerciseLabel(name: string, language: "en" | "de") {
  const entry = catalogEntry(name);
  return entry ? language === "de" ? entry.de : entry.name : name;
}
export function matchingExercise<T extends { name: string }>(entry: CatalogExercise, exercises: readonly T[]) {
  return exercises.find((exercise) => normalize(exercise.name) === normalize(entry.name) || normalize(exercise.name) === normalize(entry.de));
}
export function exercisesForGroup(group: string, type?: ExerciseType) {
  return exerciseCatalog.filter((entry) => entry.group === group && (!type || entry.type === type));
}
