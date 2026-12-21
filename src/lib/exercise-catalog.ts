// Small, fixed starter selection; only selected exercises become account-owned rows.
export const bodyAreas = [
  { name: "Upper body", groups: ["Chest", "Back muscles", "Shoulders", "Arms", "Abs"] },
  { name: "Lower body", groups: ["Hips & glutes", "Legs – front thighs", "Legs – back thighs", "Legs – lower legs"] },
] as const;

const entries = [
  ["Chest", "Bench press", "Bankdrücken"],
  ["Chest", "Dumbbell bench press", "Kurzhantel-Bankdrücken"],
  ["Chest", "Incline bench press", "Schrägbankdrücken"],
  ["Chest", "Push-up", "Liegestütze"],
  ["Back muscles", "Lat pulldown", "Latziehen"],
  ["Back muscles", "Pull-up", "Klimmzüge"],
  ["Back muscles", "Seated cable row", "Rudern am Kabelzug"],
  ["Back muscles", "Dumbbell row", "Kurzhantelrudern"],
  ["Shoulders", "Shoulder press", "Schulterdrücken"],
  ["Shoulders", "Lateral raise", "Seitheben"],
  ["Shoulders", "Reverse fly", "Reverse Flys"],
  ["Arms", "Dumbbell biceps curl", "Bizepscurls mit Kurzhanteln"],
  ["Arms", "Hammer curl", "Hammercurls"],
  ["Arms", "Cable triceps pushdown", "Trizepsdrücken am Kabelzug"],
  ["Arms", "Overhead triceps extension", "Trizepsstrecken über Kopf"],
  ["Abs", "Crunch", "Crunches"],
  ["Abs", "Reverse crunch", "Reverse Crunches"],
  ["Abs", "Hanging knee raise", "Hängendes Knieheben"],
  ["Hips & glutes", "Hip thrust", "Hip Thrust"],
  ["Hips & glutes", "Glute bridge", "Beckenheben"],
  ["Hips & glutes", "Hip abduction machine", "Hüftabduktion an der Maschine"],
  ["Hips & glutes", "Hip adduction machine", "Hüftadduktion an der Maschine"],
  ["Legs – front thighs", "Squat", "Kniebeugen"],
  ["Legs – front thighs", "Leg press", "Beinpresse"],
  ["Legs – front thighs", "Leg extension", "Beinstrecken"],
  ["Legs – front thighs", "Lunge", "Ausfallschritte"],
  ["Legs – back thighs", "Romanian deadlift", "Rumänisches Kreuzheben"],
  ["Legs – back thighs", "Seated leg curl", "Beinbeugen sitzend"],
  ["Legs – back thighs", "Lying leg curl", "Beinbeugen liegend"],
  ["Legs – lower legs", "Standing calf raise", "Wadenheben stehend"],
  ["Legs – lower legs", "Seated calf raise", "Wadenheben sitzend"],
  ["Legs – lower legs", "Tibialis raise (dorsiflexion)", "Fußheben (Dorsalflexion)"],
] as const;
export const exerciseCatalog = entries.map(([group, name, de]) => ({ group, name, de }));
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
export function exercisesForGroup(group: string) {
  return exerciseCatalog.filter((entry) => entry.group === group);
}
