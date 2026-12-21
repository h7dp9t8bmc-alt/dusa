import { describe, expect, it } from "vitest";
import { bodyAreas, exerciseTypes, exercisesForGroup, matchingExercise, exerciseCatalog, exerciseLabel, cardioCatalog, cardioDevices, cardioEntry, cardioTrainingCatalog, cardioTrainingTypes, outdoorCardioActivities, parseMinutes } from "@/lib/exercise-catalog";

describe("muscle-group exercise selection", () => {
  it("offers every ergometer under equipment cardio and every outdoor activity under free cardio", () => {
    expect(cardioTrainingTypes.map((type) => type.name)).toEqual(["Equipment cardio", "Free cardio"]);
    expect(cardioTrainingCatalog.filter((entry) => entry.category === "equipment").map((entry) => entry.name)).toEqual(cardioDevices.map((device) => `Cardio · ${device.name}`));
    expect(cardioTrainingCatalog.filter((entry) => entry.category === "free").map((entry) => entry.name)).toEqual(outdoorCardioActivities.map((activity) => `Cardio · ${activity.name}`));
    expect(outdoorCardioActivities.map((activity) => activity.de)).toEqual(expect.arrayContaining(["Laufen / Joggen", "Radfahren", "Wandern", "Schwimmen", "Skilanglauf"]));
  });
  it("recognizes cardio training bilingually without confusing it with warm-up or cool-down", () => {
    expect(cardioEntry("Cardio · Fahrradergometer")?.name).toBe("Cardio · Stationary bike");
    expect(exerciseLabel("Cardio · Running / jogging", "de")).toBe("Cardio · Laufen / Joggen");
    expect(cardioEntry("Warm-up · Stationary bike")?.phase).toBe("Warm-up");
    for (const entry of cardioTrainingCatalog) {
      expect(cardioEntry(entry.name)?.phase).toBe("Cardio training");
      expect(cardioEntry(entry.de)?.name).toBe(entry.name);
      expect(matchingExercise(entry, [{ id: "existing", name: entry.de }])?.id).toBe("existing");
    }
    const names = [...cardioCatalog, ...cardioTrainingCatalog].map((entry) => entry.name);
    expect(new Set(names).size).toBe(names.length);
  });
  it("offers each cardio device independently for warm-up and cool-down", () => {
    for (const device of cardioDevices) {
      expect(cardioCatalog.filter((entry) => entry.name.endsWith(` · ${device.name}`)).map((entry) => entry.phase)).toEqual(["Warm-up", "Cool-down"]);
    }
    expect(cardioEntry("Warm-up · Laufband")?.name).toBe("Warm-up · Treadmill");
    expect(exerciseLabel("Cool-down · Stationary bike", "de")).toBe("Cool-down · Fahrradergometer");
    expect(cardioEntry("Bench press")).toBeUndefined();
  });
  it("accepts minutes with a decimal comma but rejects empty, zero, negative or invalid durations", () => {
    expect(parseMinutes("7,5")).toBe(7.5);
    expect(parseMinutes("10")).toBe(10);
    for (const value of ["", "0", "-5", "601", "abc", "Infinity"]) expect(parseMinutes(value)).toBeNull();
  });
  it("offers the four requested exercise types for both body areas", () => {
    expect(exerciseTypes.map((type) => type.name)).toEqual(["Machine exercises", "Cable exercises", "Free-weight exercises", "Bodyweight exercises"]);
    for (const area of bodyAreas) for (const type of exerciseTypes) {
      expect(area.groups.flatMap((group) => exercisesForGroup(group, type.id)).length).toBeGreaterThan(0);
    }
  });
  it("filters a muscle group by machine, cable, free-weight or bodyweight", () => {
    expect(exercisesForGroup("Chest", "machine").map((e) => e.name)).toEqual(["Chest press machine", "Pec deck", "Flat chest press machine", "Incline chest press machine", "Decline chest press machine"]);
    expect(exercisesForGroup("Chest", "cable").map((e) => e.name)).toEqual(["Cable chest fly", "High-to-low cable fly", "Mid-height cable fly", "Low-to-high cable fly", "Standing cable chest press", "Bench cable chest press"]);
    expect(exercisesForGroup("Chest", "free").map((e) => e.name)).toEqual(["Bench press", "Dumbbell bench press", "Incline bench press", "Decline barbell bench press", "Incline dumbbell bench press", "Decline dumbbell bench press", "Dumbbell fly", "Dumbbell pullover"]);
    expect(exercisesForGroup("Chest", "bodyweight").map((e) => e.name)).toEqual(["Push-up", "Wide push-up", "Hands-elevated push-up", "Feet-elevated push-up", "Burpee"]);
    expect(exercisesForGroup("Legs – front thighs", "machine").map((e) => e.name)).toEqual(["Leg press", "Leg extension", "Horizontal leg press", "45-degree leg press", "Hack squat machine", "Pendulum squat machine", "V-squat machine", "Belt squat machine"]);
    expect(exercisesForGroup("Legs – lower legs", "bodyweight").map((e) => e.name)).toContain("Tibialis raise (dorsiflexion)");
    expect(exercisesForGroup("Legs – lower legs", "cable")).toEqual([]);
  });
  it("lists arms, abs and back under upper body and hips and legs under lower body", () => {
    expect(bodyAreas[0].groups).toEqual(expect.arrayContaining(["Arms", "Abs", "Back muscles"]));
    expect(bodyAreas[1].groups).toEqual(expect.arrayContaining(["Hips & glutes", "Legs – front thighs", "Legs – back thighs", "Legs – lower legs"]));
  });
  it.each([
    ["Chest", ["Chest press machine", "Flat chest press machine", "Incline chest press machine", "Decline chest press machine", "Pec deck"]],
    ["Back muscles", ["Wide-grip lat pulldown machine", "Close-grip lat pulldown machine", "Underhand lat pulldown machine", "Chest-supported seated row machine", "Unsupported seated row machine", "Chest-supported T-bar row", "Pullover machine", "Assisted pull-up machine", "Back extension machine"]],
    ["Shoulders", ["Shoulder press machine", "Lateral raise machine", "Reverse pec deck", "Shrug machine"]],
    ["Arms", ["Biceps curl machine", "Preacher curl machine", "Seated triceps extension machine", "Overhead triceps extension machine", "Dip machine", "Assisted dip machine", "Forearm machine"]],
    ["Legs – front thighs", ["Horizontal leg press", "45-degree leg press", "Hack squat machine", "Pendulum squat machine", "V-squat machine", "Belt squat machine", "Leg extension"]],
    ["Legs – back thighs", ["Lying leg curl", "Seated leg curl", "Standing leg curl"]],
    ["Legs – lower legs", ["Standing calf raise", "Seated calf raise", "Tibialis machine"]],
    ["Hips & glutes", ["Hip thrust machine", "Glute kickback machine", "Hip abduction machine", "Hip adduction machine"]],
    ["Abs", ["Abdominal crunch machine", "Torso rotation machine"]],
  ])("sorts the uploaded machine exercises into %s", (group, names) => {
    expect(exercisesForGroup(group as string, "machine").map((entry) => entry.name)).toEqual(expect.arrayContaining(names as string[]));
  });
  it.each([
  [
    "Chest",
    [
      "High-to-low cable fly",
      "Mid-height cable fly",
      "Low-to-high cable fly",
      "Standing cable chest press",
      "Bench cable chest press"
    ]
  ],
  [
    "Back muscles",
    [
      "Single-arm cable lat pulldown",
      "Kneeling cable lat pulldown",
      "Standing cable row",
      "Straight-arm cable pulldown",
      "Cable back extension",
      "Lat pulldown",
      "Seated cable row"
    ]
  ],
  [
    "Shoulders",
    [
      "Cable front raise",
      "Cable reverse fly",
      "Cable face pull",
      "Cable shoulder press",
      "Cable upright row",
      "Cable shrug",
      "Cable external rotation",
      "Cable internal rotation",
      "Cable lateral raise"
    ]
  ],
  [
    "Arms",
    [
      "Bar cable biceps curl",
      "Rope cable biceps curl",
      "Single-arm cable biceps curl",
      "Rope cable hammer curl",
      "Bayesian cable curl",
      "Cable preacher curl",
      "Cable reverse curl",
      "Cable wrist curl",
      "Cable wrist extension",
      "Bar cable triceps pushdown",
      "V-bar cable triceps pushdown",
      "Rope cable triceps pushdown",
      "Cable overhead triceps extension",
      "Cable triceps kickback",
      "Cross-body single-arm cable triceps extension",
      "Cable biceps curl",
      "Cable triceps pushdown"
    ]
  ],
  [
    "Hips & glutes",
    [
      "Cable hip adduction",
      "Cable hip flexion",
      "Cable glute kickback",
      "Cable hip abduction"
    ]
  ],
  [
    "Legs – front thighs",
    [
      "Cable lunge",
      "Ankle-strap cable leg extension",
      "Cable squat"
    ]
  ],
  [
    "Legs – back thighs",
    [
      "Cable Romanian deadlift",
      "Ankle-strap cable leg curl",
      "Cable pull-through"
    ]
  ],
  [
    "Abs",
    [
      "Kneeling cable crunch",
      "Cable woodchopper",
      "Cable Pallof press",
      "Cable side bend",
      "Cable torso rotation"
    ]
  ]
])("sorts the uploaded cable exercises into %s", (group, names) => {
    expect(exercisesForGroup(group as string, "cable").map((entry) => entry.name)).toEqual(expect.arrayContaining(names as string[]));
    for (const name of names) expect(exerciseCatalog.find((entry) => entry.name === name)?.group).toBe(group);
  });
  it.each([
  [
    "Chest",
    [
      "Decline barbell bench press",
      "Incline dumbbell bench press",
      "Decline dumbbell bench press",
      "Dumbbell fly",
      "Dumbbell pullover",
      "Bench press",
      "Dumbbell bench press",
      "Incline bench press"
    ]
  ],
  [
    "Back muscles",
    [
      "Conventional deadlift",
      "Sumo deadlift",
      "Trap bar deadlift",
      "Bent-over barbell row",
      "Pendlay row",
      "Single-arm dumbbell row",
      "Incline bench dumbbell row",
      "T-bar row"
    ]
  ],
  [
    "Shoulders",
    [
      "Seated barbell shoulder press",
      "Standing barbell shoulder press",
      "Seated dumbbell shoulder press",
      "Standing dumbbell shoulder press",
      "Arnold press",
      "Dumbbell front raise",
      "Bent-over dumbbell lateral raise",
      "Barbell upright row",
      "Dumbbell shrug",
      "Barbell snatch",
      "Barbell jerk",
      "Lateral raise"
    ]
  ],
  [
    "Arms",
    [
      "Barbell biceps curl",
      "EZ-bar biceps curl",
      "Incline dumbbell curl",
      "Concentration curl",
      "Free-weight preacher curl",
      "Free-weight wrist curl",
      "Free-weight wrist extension",
      "Close-grip bench press",
      "French press / skull crusher",
      "Dumbbell triceps kickback",
      "Dumbbell biceps curl",
      "Hammer curl",
      "Overhead triceps extension"
    ]
  ],
  [
    "Legs – front thighs",
    [
      "Barbell back squat",
      "Barbell front squat",
      "Goblet squat",
      "Dumbbell lunge",
      "Bulgarian split squat",
      "Weighted step-up"
    ]
  ],
  [
    "Legs – back thighs",
    [
      "Good morning",
      "Romanian deadlift"
    ]
  ],
  [
    "Legs – lower legs",
    [
      "Barbell standing calf raise",
      "Dumbbell standing calf raise"
    ]
  ],
  [
    "Hips & glutes",
    [
      "Kettlebell swing",
      "Barbell clean",
      "Hip thrust"
    ]
  ],
  [
    "Abs",
    [
      "Weighted Russian twist",
      "Dumbbell side bend",
      "Farmer's walk",
      "Turkish get-up"
    ]
  ]
])("sorts the uploaded free-weight exercises into %s", (group, names) => {
    expect(exercisesForGroup(group as string, "free").map((entry) => entry.name)).toEqual(expect.arrayContaining(names as string[]));
    for (const name of names) expect(exerciseCatalog.find((entry) => entry.name === name)?.group).toBe(group);
  });
  it.each([
  [
    "Chest",
    [
      "Wide push-up",
      "Hands-elevated push-up",
      "Feet-elevated push-up",
      "Burpee",
      "Push-up"
    ]
  ],
  [
    "Arms",
    [
      "Close-grip push-up",
      "Parallel-bar dip",
      "Bench dip",
      "Bodyweight dip"
    ]
  ],
  [
    "Back muscles",
    [
      "Overhand pull-up",
      "Neutral-grip pull-up",
      "Chin-up",
      "Australian pull-up",
      "Bodyweight back extension",
      "Superman",
      "Pull-up"
    ]
  ],
  [
    "Shoulders",
    [
      "Handstand push-up",
      "Pike push-up"
    ]
  ],
  [
    "Legs – front thighs",
    [
      "Bodyweight Bulgarian split squat",
      "Pistol squat",
      "Bodyweight step-up",
      "Reverse Nordic curl",
      "Wall sit",
      "Box jump",
      "Bodyweight squat",
      "Lunge"
    ]
  ],
  [
    "Hips & glutes",
    [
      "Single-leg glute bridge",
      "Bodyweight hip thrust",
      "Single-leg bodyweight hip thrust",
      "Glute bridge"
    ]
  ],
  [
    "Legs – back thighs",
    [
      "Nordic curl"
    ]
  ],
  [
    "Abs",
    [
      "Plank",
      "Side plank",
      "Sit-up",
      "Lying leg raise",
      "Hanging leg raise",
      "Ab-wheel rollout",
      "Dead bug",
      "Bird dog",
      "Mountain climber",
      "Hollow hold",
      "Bear crawl",
      "Crunch"
    ]
  ],
  [
    "Legs – lower legs",
    [
      "Bodyweight standing calf raise"
    ]
  ]
])("sorts the uploaded bodyweight exercises into %s", (group, names) => {
    expect(exercisesForGroup(group as string, "bodyweight").map((entry) => entry.name)).toEqual(expect.arrayContaining(names as string[]));
    for (const name of names) expect(exerciseCatalog.find((entry) => entry.name === name)?.group).toBe(group);
  });
  it("keeps every catalog name unique in each language", () => {
    expect(new Set(exerciseCatalog.map((entry) => entry.name)).size).toBe(exerciseCatalog.length);
    expect(new Set(exerciseCatalog.map((entry) => entry.de)).size).toBe(exerciseCatalog.length);
  });
  it("offers only the selected group's exercises and gives each group multiple choices", () => {
    expect(exercisesForGroup("Arms").map((entry) => entry.name)).toContain("Hammer curl");
    expect(exercisesForGroup("Arms").map((entry) => entry.name)).not.toContain("Squat");
    for (const area of bodyAreas) for (const group of area.groups) expect(exercisesForGroup(group).length).toBeGreaterThan(1);
  });
  it("includes dorsiflexion alongside calf raises in the lower-leg group", () => {
    expect(exercisesForGroup("Legs – lower legs").map((entry) => entry.name)).toEqual(expect.arrayContaining([
      "Standing calf raise", "Seated calf raise", "Tibialis raise (dorsiflexion)",
    ]));
  });
  it("reuses an existing exercise in either language rather than duplicating it", () => {
    const squat = exerciseCatalog.find((entry) => entry.name === "Squat")!;
    expect(matchingExercise(squat, [{ id: "own", name: " Kniebeugen " }])?.id).toBe("own");
    expect(matchingExercise(squat, [{ id: "own", name: "SQUAT" }])?.id).toBe("own");
    expect(matchingExercise(squat, [{ id: "other", name: "Leg press" }])).toBeUndefined();
  });
  it("displays catalog exercises bilingually without changing individual names", () => {
    expect(exerciseLabel("Squat", "de")).toBe("Kniebeugen");
    expect(exerciseLabel("Kniebeugen", "en")).toBe("Squat");
    expect(exerciseLabel("My special exercise", "de")).toBe("My special exercise");
  });
});
