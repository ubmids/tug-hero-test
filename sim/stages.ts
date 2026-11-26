/**
 * The simulated stages, fixed before any data (PREREG.md quotes these).
 * Changing a number here after a run is a deviation and must be written up.
 */
import type { HeroVariant } from "../lib/experiments/hero-test.ts";

export interface Stage {
  id: "A" | "B";
  name: string;
  /** Simulated page views to send. Each is one Flagsmith identity. */
  visitors: number;
  /** Chance that an enrolled page view clicks the hero's main button, per arm. */
  clickRate: Record<HeroVariant, number>;
  /** Seed for the click draws, so a run can be repeated exactly. */
  seed: number;
  /** What Flagsmith should report if the setup is sound. */
  expect: string;
}

export const STAGES: Record<Stage["id"], Stage> = {
  A: {
    id: "A",
    name: "A/A check: both arms identical",
    visitors: 1000,
    clickRate: { control: 0.06, teardown: 0.06 },
    seed: 101,
    expect:
      "No winner: chance to beat control between 5% and 95%, the interval crosses zero, no sample ratio warning, and Flagsmith's counts equal this run's tally.",
  },
  B: {
    id: "B",
    name: "Planted effect: teardown arm clicks more often",
    visitors: 3000,
    clickRate: { control: 0.05, teardown: 0.09 },
    seed: 202,
    expect:
      "Teardown wins: chance to beat control above 95%, the interval excludes zero and contains the planted lift of +80%, and Flagsmith's counts equal this run's tally.",
  },
};

/** Small, fast, seedable PRNG (mulberry32). Good enough for coin flips, not for cryptography. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
