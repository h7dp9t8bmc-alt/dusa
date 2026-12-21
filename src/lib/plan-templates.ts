import { goalInfo, goals, type Goal } from "@/lib/cycles";
import { planDocumentSchema, type PlanDocument } from "@/lib/plan-transfer";

// Ready-made plan templates. Pure helpers: a template is only a starting point that
// becomes a normal, editable plan once it is taken over.
export const templateTypes = [
  { id: "machine", label: "Machines" },
  { id: "cable", label: "Cable" },
  { id: "free", label: "Free weights" },
  { id: "bodyweight", label: "Bodyweight" },
  { id: "mixed", label: "Mixed" },
] as const;
export type TemplateType = (typeof templateTypes)[number]["id"];

export const templateSplits = [
  { id: 1, label: "No split (full body)" },
  { id: 2, label: "2-day split" },
  { id: 3, label: "3-day split" },
] as const;
export type TemplateSplit = (typeof templateSplits)[number]["id"];

/** Sets and repetitions per goal; the repetitions stay inside the goal's range. */
export const templateTargets: Record<Goal, { sets: number; reps: number }> = {
  max_strength: { sets: 4, reps: 5 },
  hypertrophy: { sets: 3, reps: 10 },
  strength_endurance: { sets: 3, reps: 15 },
};

type Slot = "chestPress" | "chestFly" | "backPull" | "backRow" | "shoulderPress" | "lateralRaise" | "rearDelt"
  | "biceps" | "triceps" | "quad" | "quadSecond" | "hamstring" | "glute" | "calf" | "abs";

// Catalog names per movement; null where the exercise type has no fitting exercise.
const slots: Record<TemplateType, Record<Slot, string | null>> = {
  machine: {
    chestPress: "Chest press machine", chestFly: "Pec deck", backPull: "Wide-grip lat pulldown machine", backRow: "Seated row machine",
    shoulderPress: "Shoulder press machine", lateralRaise: "Lateral raise machine", rearDelt: "Reverse pec deck",
    biceps: "Biceps curl machine", triceps: "Triceps extension machine", quad: "Leg press", quadSecond: "Leg extension",
    hamstring: "Seated leg curl", glute: "Hip thrust machine", calf: "Standing calf raise", abs: "Abdominal crunch machine",
  },
  cable: {
    chestPress: "Standing cable chest press", chestFly: "Cable chest fly", backPull: "Lat pulldown", backRow: "Seated cable row",
    shoulderPress: "Cable shoulder press", lateralRaise: "Cable lateral raise", rearDelt: "Cable face pull",
    biceps: "Cable biceps curl", triceps: "Cable triceps pushdown", quad: "Cable squat", quadSecond: "Cable lunge",
    hamstring: "Cable pull-through", glute: "Cable glute kickback", calf: null, abs: "Cable crunch",
  },
  free: {
    chestPress: "Bench press", chestFly: "Dumbbell fly", backPull: "Single-arm dumbbell row", backRow: "Bent-over barbell row",
    shoulderPress: "Shoulder press", lateralRaise: "Lateral raise", rearDelt: "Reverse fly",
    biceps: "Barbell biceps curl", triceps: "French press / skull crusher", quad: "Barbell back squat", quadSecond: "Dumbbell lunge",
    hamstring: "Romanian deadlift", glute: "Hip thrust", calf: "Dumbbell standing calf raise", abs: "Weighted crunch",
  },
  bodyweight: {
    chestPress: "Push-up", chestFly: "Wide push-up", backPull: "Pull-up", backRow: "Australian pull-up",
    shoulderPress: "Pike push-up", lateralRaise: null, rearDelt: "Superman",
    biceps: "Chin-up", triceps: "Bench dip", quad: "Bodyweight squat", quadSecond: "Lunge",
    hamstring: "Sliding leg curl", glute: "Glute bridge", calf: "Bodyweight standing calf raise", abs: "Crunch",
  },
  mixed: {
    chestPress: "Bench press", chestFly: "Cable chest fly", backPull: "Lat pulldown", backRow: "Seated row machine",
    shoulderPress: "Shoulder press", lateralRaise: "Cable lateral raise", rearDelt: "Reverse pec deck",
    biceps: "Dumbbell biceps curl", triceps: "Cable triceps pushdown", quad: "Barbell back squat", quadSecond: "Leg extension",
    hamstring: "Seated leg curl", glute: "Hip thrust", calf: "Standing calf raise", abs: "Hanging knee raise",
  },
};

const days: Record<TemplateSplit, { label: string; slots: Slot[] }[]> = {
  1: [{ label: "Full body", slots: ["quad", "chestPress", "backRow", "hamstring", "shoulderPress", "backPull", "abs"] }],
  2: [
    { label: "Upper body", slots: ["chestPress", "backRow", "shoulderPress", "backPull", "chestFly", "biceps", "triceps"] },
    { label: "Lower body", slots: ["quad", "hamstring", "quadSecond", "glute", "calf", "abs"] },
  ],
  3: [
    { label: "Push", slots: ["chestPress", "shoulderPress", "chestFly", "lateralRaise", "triceps"] },
    { label: "Pull", slots: ["backPull", "backRow", "rearDelt", "biceps", "abs"] },
    { label: "Legs", slots: ["quad", "hamstring", "quadSecond", "glute", "calf"] },
  ],
};

export function toTemplateGoal(value: unknown): Goal {
  return goals.find((goal) => goal === value) ?? "hypertrophy";
}
export function toTemplateType(value: unknown): TemplateType {
  return templateTypes.find((type) => type.id === value)?.id ?? "machine";
}
export function toTemplateSplit(value: unknown): TemplateSplit {
  return templateSplits.find((split) => String(split.id) === String(value))?.id ?? 1;
}

export type TemplateDay = { label: string; document: PlanDocument };

/** One plan per training day of the split, named in the user's language, weights left at 0. */
export function templatePlans(goal: Goal, type: TemplateType, split: TemplateSplit, t: (text: string) => string = (text) => text): TemplateDay[] {
  const target = templateTargets[goal];
  const typeLabel = templateTypes.find((entry) => entry.id === type)?.label ?? "";
  return days[split].map((day) => ({
    label: day.label,
    document: planDocumentSchema.parse({
      version: 1,
      name: `${t(goalInfo[goal].label)} · ${t(typeLabel)} · ${t(day.label)}`,
      exercises: day.slots.flatMap((slot) => {
        const name = slots[type][slot];
        return name ? [{ name, sets: target.sets, reps: target.reps, weight: 0 }] : [];
      }),
    }),
  }));
}
