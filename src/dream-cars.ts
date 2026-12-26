import type { BestTimes } from "./best-times";
import type { GoldStars } from "./gold-stars";
import { isStarRelocated } from "./gold-star-migrations";
import {
  LEVEL_COLLECTIONS,
  type CollectionId,
} from "./level-collections";
import { hasGold } from "./level-unlocks";
import { getTrack } from "./tracks";
import { getVehicle } from "./vehicles";

/** Dream car per collection, in LEVEL_COLLECTIONS order. */
export const DREAM_CARS: { collection: CollectionId; car: string }[] = [
  { collection: "sweet-celebrations", car: "cake-cruiser" },
  { collection: "winter-wonderland", car: "gingerbread-glider" },
  { collection: "spooky-places", car: "haunted-hearse" },
  { collection: "toybox-adventures", car: "windup-wonder" },
  { collection: "stunt-parks", car: "loop-launcher" },
  { collection: "industrial-mayhem", car: "slag-hauler" },
  { collection: "outdoor-adventures", car: "canyon-camper" },
  { collection: "space", car: "meteor-prospector" },
  { collection: "hot-cauldron", car: "magma-hauler" },
  { collection: "lost-temple", car: "relic-runner" },
  { collection: "wild-west", car: "gold-rush-rig" },
  { collection: "buccaneer-bay", car: "jolly-roger" },
  { collection: "cloud-kingdom", car: "storm-chaser" },
  { collection: "medieval-kingdom", car: "siege-breaker" },
  { collection: "neon-city", car: "grid-runner" },
  { collection: "sakura-springs", car: "petal-drifter" },
  { collection: "farm-frenzy", car: "barnstormer" },
  { collection: "underwater-kingdom", car: "abyss-diver" },
  { collection: "insect-kingdom", car: "firefly-roadster" },
  { collection: "clockwork-kingdom", car: "clockwork-coupe" },
  { collection: "kitchen-catastrophe", car: "turbo-toaster" },
  { collection: "digital-dimension", car: "data-runner" },
  { collection: "egyptian-empire", car: "sun-chariot" },
  { collection: "midnight-switchyard", car: "night-porter" },
  { collection: "thunderfoot-valley", car: "ridgeback" },
  { collection: "paperbound-seas", car: "bookworm" },
  { collection: "magical-mines", car: "brimstone" },
  { collection: "brass-crescendo", car: "downbeat" },
  { collection: "glowcap-hollow", car: "dewdrop" },
  { collection: "silver-screen-studios", car: "matinee" },
  { collection: "clockwork-observatory", car: "perihelion" },
  { collection: "pearlwater-reef", car: "nautilus" },
  { collection: "saffron-bazaar", car: "caravan" },
  { collection: "windward-festival", car: "tailwind" },
  { collection: "porcelain-court", car: "crazing" },
  { collection: "aurora-relay", car: "solstice" },
];

export function dreamCarForCollection(collection: CollectionId): string {
  return DREAM_CARS.find((d) => d.collection === collection)!.car;
}

export function dreamCarCollection(carId: string): CollectionId | undefined {
  return DREAM_CARS.find((d) => d.car === carId)?.collection;
}

export function isDreamCar(carId: string): boolean {
  return DREAM_CARS.some((d) => d.car === carId);
}

/**
 * Dream-car gate: gold medal AND the dream level's gold star banked.
 * Derived from existing records, so earned cars unlock immediately.
 */
export function isDreamCarUnlocked(
  carId: string,
  scores: BestTimes,
  starBank?: GoldStars,
): boolean {
  const collectionId = dreamCarCollection(carId);
  if (!collectionId) return true;
  const collection = LEVEL_COLLECTIONS.find((c) => c.id === collectionId)!;
  const dream = collection.dream;
  if (!dream) return true;
  if (!hasGold(dream, scores)) return false;
  for (const s of getTrack(dream).goldStars ?? [])
    if (!starBank?.isLit(dream, s, isStarRelocated(dream, s.id))) return false;
  return true;
}

/** Garage copy for a locked dream car. */
export function dreamCarRequirement(carId: string): string {
  const collectionId = dreamCarCollection(carId);
  const collection = LEVEL_COLLECTIONS.find((c) => c.id === collectionId)!;
  const car = getVehicle(carId);
  return `Locked — earn a gold medal and find the gold star on ${getTrack(collection.dream!).name} to unlock the ${car.name}.`;
}
