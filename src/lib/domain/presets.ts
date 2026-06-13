import { makeCriterion, makeDecision, makeOption } from "./factory";
import { Decision } from "./types";

export interface PresetDef {
  id: string;
  name: string;
  tagline: string;
  emoji: string;
  build: () => Decision;
}

function preset(
  name: string,
  optionLabels: string[],
  criteria: [string, number][]
): Decision {
  return makeDecision(
    {
      name,
      options: optionLabels.map(makeOption),
      criteria: criteria.map(([label, weight]) => makeCriterion(label, weight)),
    },
    "preset"
  );
}

export const PRESETS: PresetDef[] = [
  {
    id: "job-offer",
    name: "Job offer",
    tagline: "Compare competing offers across pay, growth and life fit.",
    emoji: "💼",
    build: () =>
      preset(
        "Job offer comparison",
        ["Offer A", "Offer B"],
        [
          ["Base salary", 5],
          ["Career growth", 4],
          ["Work-life balance", 4],
          ["Commute / location", 3],
          ["Team & culture", 3],
          ["Benefits & equity", 3],
        ]
      ),
  },
  {
    id: "relocation",
    name: "Relocation",
    tagline: "Weigh cities on cost, climate, career and closeness to people.",
    emoji: "🌍",
    build: () =>
      preset(
        "Where should I relocate?",
        ["City A", "City B"],
        [
          ["Cost of living", 5],
          ["Job opportunities", 5],
          ["Climate", 3],
          ["Proximity to family", 4],
          ["Safety", 4],
          ["Lifestyle & culture", 3],
        ]
      ),
  },
  {
    id: "training-plan",
    name: "Training plan",
    tagline: "Pick the program that best fits your goals and schedule.",
    emoji: "🏋️",
    build: () =>
      preset(
        "Which training plan?",
        ["Plan A", "Plan B"],
        [
          ["Goal alignment", 5],
          ["Time commitment", 4],
          ["Cost", 3],
          ["Difficulty fit", 3],
          ["Coaching / support", 3],
        ]
      ),
  },
];

export const getPreset = (id: string): PresetDef | undefined =>
  PRESETS.find((p) => p.id === id);
