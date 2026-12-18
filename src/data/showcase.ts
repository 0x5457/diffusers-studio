import type { TaskId } from "../engine/types";

export interface ShowcaseExample {
  id: string;
  title: string;
  image: string;
  alt: string;
  prompt: string;
  seed: number;
  modelId: string;
  modelName: string;
  task: TaskId;
  blurb: string;
  settings: {
    aspect: string;
    base: number;
    steps: number;
  };
  generationSeconds: number;
  firstRunSeconds?: number;
  /** Marks examples produced by a real generation in this studio. */
  measured: true;
}

function asset(name: string): string {
  return `${import.meta.env.BASE_URL}showcase/${name}`;
}

export const SHOWCASE_EXAMPLES: ShowcaseExample[] = [
  {
    id: "lighthouse",
    title: "Lighthouse at dusk",
    image: asset("lighthouse.webp"),
    alt: "Oil painting of a weathered stone lighthouse on a cliff at dusk, warm lantern light against storm-blue clouds",
    prompt:
      "A weathered stone lighthouse on a cliff at dusk, tall grass bending in the sea wind, warm lantern light against storm-blue clouds, oil painting, thick impasto brushstrokes",
    seed: 2688475715,
    modelId: "prism-ml/bonsai-image-ternary-4B-mlx-2bit",
    modelName: "Bonsai Image 4B",
    task: "image",
    blurb: "The very first cold-start image. 5 min 21 s of weight streaming, then 12 s of sampling.",
    settings: { aspect: "1:1", base: 1024, steps: 4 },
    generationSeconds: 12,
    firstRunSeconds: 336,
    measured: true,
  },
  {
    id: "kyoto",
    title: "Kyoto in autumn",
    image: asset("kyoto.webp"),
    alt: "A quiet Kyoto street in autumn with red maple leaves, wooden machiya houses and glowing paper lanterns, 35 mm film photo",
    prompt:
      "A quiet street in Kyoto in autumn, red maple leaves drifting past wooden machiya houses, a paper lantern glowing in a doorway, soft evening light, 35 mm film photo",
    seed: 1553887948,
    modelId: "prism-ml/bonsai-image-ternary-4B-mlx-2bit",
    modelName: "Bonsai Image 4B",
    task: "image",
    blurb: "From a warm cache: 4 steps at 1024 × 1024 took 11.6 s on the same 8 GB card.",
    settings: { aspect: "1:1", base: 1024, steps: 4 },
    generationSeconds: 11.6,
    measured: true,
  },
  {
    id: "icy-bonsai",
    title: "Icy bonsai",
    image: asset("icy-bonsai.webp"),
    alt: "An icy bonsai tree in a rainy forest with snowy mountains in the background, photorealistic macro photograph",
    prompt:
      "An icy bonsai tree in a rainy forest, snow-dusted mountains behind it, soft fog between the pines, photorealistic macro photography, cool morning light",
    seed: 2418406848,
    modelId: "prism-ml/bonsai-image-ternary-4B-mlx-2bit",
    modelName: "Bonsai Image 4B",
    task: "image",
    blurb: "A third real run on the same 8 GB card: cached weights restored in seconds, 4 steps in 10.5 s.",
    settings: { aspect: "1:1", base: 1024, steps: 4 },
    generationSeconds: 10.5,
    measured: true,
  },
];

export function showcaseForTask(task: TaskId): ShowcaseExample[] {
  return SHOWCASE_EXAMPLES.filter((example) => example.task === task);
}
