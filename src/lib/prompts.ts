import type { TaskId } from "../engine/types";

export interface PromptPreset {
  label: string;
  text: string;
}

export const IMAGE_PROMPTS: PromptPreset[] = [
  {
    label: "Lighthouse at dusk",
    text: "A weathered stone lighthouse on a cliff at dusk, tall grass bending in the sea wind, warm lantern light against storm-blue clouds, oil painting, thick impasto brushstrokes",
  },
  {
    label: "Icy bonsai",
    text: "An icy bonsai tree in a rainy forest, snow-dusted mountains behind it, soft fog between the pines, photorealistic macro photography, cool morning light",
  },
  {
    label: "Kyoto in autumn",
    text: "A quiet street in Kyoto in autumn, red maple leaves drifting past wooden machiya houses, a paper lantern glowing in a doorway, soft evening light, 35 mm film photo",
  },
  {
    label: "Neon noodles",
    text: "A tiny ramen stall in a rain-soaked neon alley, steam rising from the broth, reflections in puddles, cinematic cyberpunk still, shallow depth of field",
  },
  {
    label: "Porcelain fox",
    text: "A porcelain fox with kintsugi gold cracks sitting in a field of wildflowers, soft studio lighting, pastel background, editorial product photograph",
  },
  {
    label: "Saturn travel poster",
    text: "A retro-futurist travel poster for a city on Saturn's rings, bold geometric shapes, limited palette of teal, cream and vermilion, mid-century screen print grain",
  },
  {
    label: "Walnut kitchen",
    text: "A miniature chef cooking inside a giant walnut shell kitchen, tiny copper pots and herbs, tilt-shift macro photo, warm tungsten light, whimsical",
  },
  {
    label: "Glass botanical",
    text: "A botanical illustration of a monstera leaf made from hand-blown glass, refraction and caustics on a linen backdrop, studio macro, ultra detailed",
  },
  {
    label: "Moonlit whale",
    text: "A whale swimming through clouds above a sleeping village, a full moon behind it, storybook illustration in gouache, deep indigo and cream",
  },
  {
    label: "Claymation camp",
    text: "A stop-motion claymation campsite in a misty pine forest at dawn, little felt tents, plasticine campfire, visible fingerprints, soft cinematic lighting",
  },
  {
    label: "Espresso macro",
    text: "Macro shot of espresso pouring into a glass cup with crema swirling, dark background, dramatic side light, commercial food photography",
  },
  {
    label: "Paper skyline",
    text: "A papercraft city skyline at sunrise, layered origami buildings, pastel gradient sky, soft shadows, handcrafted studio photograph",
  },
];

export const EDIT_PROMPTS: PromptPreset[] = [
  {
    label: "Watercolor wash",
    text: "Turn Picture 1 into a loose watercolor painting with soft blooms and visible paper grain",
  },
  {
    label: "Claymation still",
    text: "Re-render Picture 1 as a miniature claymation still, keeping every character, pose and object in place",
  },
  {
    label: "Snowy ridge",
    text: "Place the subject from Picture 1 on a snowy mountain ridge at sunrise, cinematic photograph, keep the subject unchanged",
  },
  {
    label: "1970s Polaroid",
    text: "Make Picture 1 look like a 1970s Polaroid snapshot, warm faded colors, soft vignette and gentle film grain",
  },
  {
    label: "Swap the backdrop",
    text: "Change the background of Picture 1 to a neon-lit Tokyo street at night after rain, keep the subject and lighting on it unchanged",
  },
  {
    label: "Studio product shot",
    text: "Restage Picture 1 as a clean studio product photograph on a soft gradient backdrop with crisp reflections",
  },
  {
    label: "Restore & sharpen",
    text: "Restore Picture 1: remove noise and scratches, sharpen fine details, keep the original colors and composition",
  },
];

export const VIDEO_PROMPTS: PromptPreset[] = [
  {
    label: "Fox in the snow",
    text: "A red fox trots from left to right across fresh snow in a birch forest, camera tracking beside it at eye level in one continuous shot, each paw kicking up a small puff of powder, soft blue winter shadows and warm late-afternoon rim light.",
  },
  {
    label: "Paper boat",
    text: "A small paper boat drifts down a rain-fed street gutter after a summer storm, camera gliding low just behind it, yellow rain boots splash past in the background, overcast soft light, shallow depth of field.",
  },
  {
    label: "Morning tea",
    text: "A glass teapot of jasmine tea steams on a wooden windowsill as morning light sweeps slowly across the table, dust motes floating in the beam, slow push-in, calm cinematic still life.",
  },
  {
    label: "Night market",
    text: "A night market in the rain, neon signs flickering overhead, steam curling from a noodle pot, camera panning right past smiling vendors, reflected colors on wet asphalt, anamorphic lens look.",
  },
  {
    label: "Robot gardener",
    text: "A small round robot gardener waters rows of glowing mushrooms inside a misty greenhouse, slow dolly forward, warm lantern light against cool teal fog, gentle mechanical movements.",
  },
  {
    label: "Train window",
    text: "Seen through a train window, autumn hills and a winding river roll past at golden hour, power lines flicker in the foreground, gentle handheld sway, nostalgic 16 mm film look.",
  },
];

export interface SongPreset {
  label: string;
  style: string;
  lyrics: string;
  bpm: number;
  keyscale: string;
  timesignature: string;
  duration: number;
  instrumental?: boolean;
}

export const SONG_PRESETS: SongPreset[] = [
  {
    label: "Paper lanterns",
    style: "Intimate indie folk ballad, fingerpicked acoustic guitar, upright bass, warm male vocals, gentle waltz feel, soft room ambience",
    lyrics: `[Verse]
Paper lanterns on the wire
Swinging low above the street
Every window holds a story
Every story holds a seat

[Chorus]
Light them up and let them glow
We were never meant to go
Slow and easy, let it ride
Paper lanterns, side by side`,
    bpm: 76,
    keyscale: "D major",
    timesignature: "3",
    duration: 60,
  },
  {
    label: "Midnight arcade",
    style: "Dreamy synthwave, analog arpeggios, gated drums, shimmering pads, airy female vocals, neon night-drive energy",
    lyrics: `[Verse]
Quarter in the slot, the screen wakes up in blue
Pixel constellations turning into you
Chrome and city rain are spinning on the reel
Tell me what the high score knows, is any of it real

[Chorus]
Meet me at the midnight arcade
Where the lights never fade
We can play forever, you and I
Under pixelated sky`,
    bpm: 104,
    keyscale: "A minor",
    timesignature: "4",
    duration: 60,
  },
  {
    label: "Sunday coffee",
    style: "Laid-back neo-soul, warm Rhodes chords, soft brushed drums, round bass line, mellow female vocals, lo-fi tape warmth",
    lyrics: `[Verse]
Sunday coffee cooling slow
Curtains breathing in the glow
Nothing here to rush or chase
Just your laugh and open space

[Chorus]
Stay a little longer now
Let the morning show us how
Easy as a favorite song
We can hum the whole day long`,
    bpm: 84,
    keyscale: "F major",
    timesignature: "4",
    duration: 45,
  },
  {
    label: "Tiny galaxies",
    style: "Bright electro-pop, punchy synth bass, handclaps, sparkling lead, playful male and female duet vocals, upbeat festival energy",
    lyrics: `[Verse]
Fireflies in your backyard, spinning round the yard
Every little mason jar is holding back the dark
You say that the universe is bigger than it seems
I see tiny galaxies when you smile at me

[Chorus]
Oh, we are tiny galaxies tonight
Turning every spark into a light
Spin me round and round until the morning
Oh, we are tiny galaxies tonight`,
    bpm: 118,
    keyscale: "C major",
    timesignature: "4",
    duration: 45,
  },
  {
    label: "Instrumental tape loop",
    style: "Cinematic lo-fi hip-hop instrumental, dusty felt piano, vinyl crackle, warm upright bass, mellow swing drums, rainy-window atmosphere",
    lyrics: "",
    bpm: 88,
    keyscale: "G minor",
    timesignature: "4",
    duration: 60,
    instrumental: true,
  },
];



export const SECTION_TAGS = ["[Verse]", "[Chorus]", "[Bridge]", "[Outro]", "[Instrumental]"] as const;

export const VOCAL_LANGUAGES: { code: string; label: string }[] = [
  { code: "en", label: "English" },
  { code: "zh", label: "Chinese · 中文" },
  { code: "ja", label: "Japanese · 日本語" },
  { code: "ko", label: "Korean · 한국어" },
  { code: "es", label: "Spanish" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "it", label: "Italian" },
  { code: "pt", label: "Portuguese" },
];

export const TIME_SIGNATURES: { value: string; label: string }[] = [
  { value: "4", label: "4/4 · Common" },
  { value: "3", label: "3/4 · Waltz" },
  { value: "6", label: "6/8 · Lilting" },
  { value: "2", label: "2/4 · March" },
];

const ROOTS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
export const KEY_SCALES: string[] = ROOTS.flatMap((root) => [`${root} major`, `${root} minor`]);

/** Deterministic when given an rng (used in tests), random by default. */
export function randomPrompt(task: TaskId, rng: () => number = Math.random): string {
  const pick = <T,>(list: readonly T[]): T => list[Math.floor(rng() * list.length) % list.length]!;
  if (task === "edit") {
    return pick(EDIT_PROMPTS).text;
  }
  if (task === "video") {
    const subjects = [
      "a paper boat sailing down a rain gutter",
      "a fox padding through fresh snow",
      "a glass teapot steaming on a windowsill",
      "a small robot tending glowing mushrooms",
      "a night market stall in the rain",
      "a cyclist weaving through autumn streets",
    ];
    const cameras = [
      "camera tracking alongside at eye level in one continuous shot",
      "slow push-in with shallow depth of field",
      "gentle handheld pan from left to right",
      "low-angle dolly moving backward",
    ];
    const light = [
      "warm golden-hour rim light and soft blue shadows",
      "overcast diffused light with rich reflections",
      "neon glow reflecting off wet asphalt",
      "cinematic teal and amber color grade",
    ];
    return `${capitalize(pick(subjects))}, ${pick(cameras)}, ${pick(light)}, 16 mm film look.`;
  }
  const subjects = [
    "a lighthouse on a cliff",
    "a glass greenhouse full of orchids",
    "a vintage camper van in a lavender field",
    "a snow leopard on a mossy rock",
    "a floating market at dawn",
    "an old bookshop cat asleep on a stack of atlases",
    "a paper crane larger than a house",
    "a cup of tea on a rainy balcony",
  ];
  const details = [
    "with drifting fog and tiny highlights of dew",
    "surrounded by wildflowers swaying in the wind",
    "with reflections rippling across wet stone",
    "while lanterns glow softly in the background",
    "with dust motes catching a single shaft of light",
  ];
  const styles = [
    "oil painting with thick impasto brushstrokes",
    "photorealistic, 50 mm lens, shallow depth of field",
    "cinematic still, anamorphic lens flare",
    "storybook gouache illustration",
    "macro photograph, ultra detailed textures",
    "risograph print with subtle grain",
    "studio product photograph on a soft gradient backdrop",
  ];
  const light = [
    "golden-hour side light",
    "cool overcast morning light",
    "moody blue-hour twilight",
    "warm tungsten interior glow",
    "crisp high-key studio lighting",
  ];
  return `${capitalize(pick(subjects))} ${pick(details)}, ${pick(light)}, ${pick(styles)}`;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
