export type ChocolateTrap = "chocolate-pendulum" | "chocolate-stomper";
export function isChocolateTrap(kind: string): kind is ChocolateTrap {
  return kind === "chocolate-pendulum" || kind === "chocolate-stomper";
}

export const CHOCOLATE = { width: 5.49, height: 3.29, depth: 2.6 };

// Same local frame and timing for the moving sensor and the visible slab.
export function chocolatePose(kind: ChocolateTrap, time: number) {
  const swing = kind === "chocolate-pendulum";
  const wave = Math.sin((2 * Math.PI * time) / (swing ? 4.2 : 4.13));
  const x = swing ? 8 * wave : 0;
  const y = swing ? 2.17 + 4 * wave * wave : 1.97 + 9 * Math.max(0, wave + 0.25);
  return { x, y, roll: x * 0.085 };
}
