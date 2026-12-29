import type { ActivityId, SceneId } from "@/store/experience-store";

/**
 * Every activity that can really be done, in the order the journal suggests them. `done` is how the journal remembers it.
 * An activity that is not built yet (baking, hot chocolate, the wish, the snowman) is not listed until it can be finished.
 */
export interface Activity { id: ActivityId; scene: SceneId; todo: string; done: string }
export const ACTIVITIES: Activity[] = [
  { id: "tree", scene: "livingRoom", todo: "Decorate the Christmas tree", done: "Decorated the Christmas tree" },
  { id: "stockings", scene: "livingRoom", todo: "Fill the four stockings", done: "Filled the four stockings" },
  { id: "presents", scene: "livingRoom", todo: "Open the presents", done: "Opened the presents" },
  { id: "lightUpLondon", scene: "london", todo: "Light up London", done: "Lit up all of London" },
  { id: "snowGlobe", scene: "livingRoom", todo: "Step inside the snow globe", done: "Stepped inside the snow globe" },
  { id: "village", scene: "winterVillage", todo: "Find every place in the village", done: "Found every place in the village" },
  { id: "train", scene: "winterVillage", todo: "Ride the Christmas train", done: "Rode the Christmas train" },
  { id: "market", scene: "christmasMarket", todo: "Buy something at every stall", done: "Bought something at every stall" },
  { id: "fairground", scene: "christmasMarket", todo: "Ride the carousel and the train, and skate a lap", done: "Rode the carousel and the train, and skated a lap" },
  { id: "selfie", scene: "selfie", todo: "Take a Christmas picture", done: "Took a Christmas picture" },
  { id: "gallery", scene: "gallery", todo: "Visit the memory gallery", done: "Visited the memory gallery" },
];

export const PLACE: Partial<Record<SceneId, string>> = {
  livingRoom: "The living room",
  winterVillage: "The winter village",
  christmasMarket: "The Christmas market",
  london: "Little London",
  selfie: "The photo studio",
  gallery: "The memory gallery",
};

/** Up to `n` things to do next: what is close by, then the rest. */
export function suggestions(completed: ActivityId[], here: SceneId, n = 3) {
  const rank = (a: Activity) => (a.scene === here ? 0 : 1);
  return ACTIVITIES.filter((a) => !completed.includes(a.id))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, n);
}

const NUMBER = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
export const count = (n: number) => NUMBER[n] ?? String(n);
