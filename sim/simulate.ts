/**
 * Traffic simulator for Stages A and B (see PREREG.md).
 *
 *   node sim/simulate.ts --stage A --dry-run     no network, shows what a run looks like
 *   node sim/simulate.ts --stage A               sends to the SIMULATION environment
 *
 * Each simulated page view is assigned by Flagsmith itself (the same Node SDK
 * call and the same enrolment rule the site uses), then clicks with the
 * stage's pre-registered probability for its arm. Only the click is scripted.
 *
 * Safety: it reads only FLAGSMITH_SIM_ENV_KEY, and refuses to run unless
 * FLAGSMITH_PROD_ENV_KEY is also set and different, so simulated visitors
 * can never reach the production experiment.
 */
import { Flagsmith } from "@flagsmith/nodejs";
import { mkdirSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import {
  assignmentFromFlag,
  HERO_CTA_EVENT,
  HERO_FLAG,
  HERO_VARIANTS,
  type HeroVariant,
} from "../lib/experiments/hero-test.ts";
import { mulberry32, STAGES, type Stage } from "./stages.ts";

const { values } = parseArgs({
  options: {
    stage: { type: "string" },
    "dry-run": { type: "boolean", default: false },
    visitors: { type: "string" },
    concurrency: { type: "string", default: "8" },
  },
});

const stage: Stage | undefined = values.stage === "A" || values.stage === "B" ? STAGES[values.stage] : undefined;
if (!stage) {
  console.error("Usage: node sim/simulate.ts --stage A|B [--dry-run] [--visitors N] [--concurrency N]");
  process.exit(2);
}
const dryRun = values["dry-run"] === true;
const visitors = values.visitors ? Number(values.visitors) : stage.visitors;
if (!Number.isInteger(visitors) || visitors < 1) {
  console.error("--visitors must be a positive whole number");
  process.exit(2);
}
const concurrency = Math.max(1, Math.min(32, Number(values.concurrency) || 8));

const simKey = process.env.FLAGSMITH_SIM_ENV_KEY ?? "";
const prodKey = process.env.FLAGSMITH_PROD_ENV_KEY ?? "";
if (!dryRun) {
  if (!simKey) fail("Set FLAGSMITH_SIM_ENV_KEY to the simulation environment's client-side key.");
  if (!prodKey) fail("Set FLAGSMITH_PROD_ENV_KEY too, so the simulator can check it is not about to write to production.");
  if (simKey === prodKey) fail("FLAGSMITH_SIM_ENV_KEY is the production key. Refusing: simulated visitors never go to production.");
}

const runId = `${stage.id}-${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z")}`;
const clickDraw = mulberry32(stage.seed);
const coin = mulberry32(stage.seed + 7919); // dry run only: stands in for Flagsmith's 50/50 split

interface Arm {
  exposures: number;
  clicks: number;
}
const tally: Record<HeroVariant, Arm> = { control: { exposures: 0, clicks: 0 }, teardown: { exposures: 0, clicks: 0 } };
let notEnrolled = 0;
let errors = 0;

const client = dryRun
  ? null
  : new Flagsmith({ environmentKey: simKey, enableEvents: true, requestTimeoutSeconds: 5, retries: 2 });

// Draw every visitor's click number up front, in order, so the run is repeatable
// whatever order the network answers in.
const draws = Array.from({ length: visitors }, () => ({ click: clickDraw(), coin: coin() }));

async function visit(i: number): Promise<void> {
  const identifier = `sim-${runId}-${i}`;
  let variant: HeroVariant;
  if (client) {
    try {
      const flags = await client.getIdentityFlags(identifier, undefined, true);
      const assignment = assignmentFromFlag(flags.getFlag(HERO_FLAG));
      if (!assignment.enrolled) {
        notEnrolled++;
        return;
      }
      variant = assignment.variant;
    } catch (err) {
      errors++;
      if (errors <= 3) console.error(`visitor ${i}:`, err instanceof Error ? err.message : err);
      return;
    }
    client.trackExposureEvent(HERO_FLAG, { identifier, value: variant, metadata: { src: "simulated", stage: stage!.id, run: runId } });
  } else {
    variant = draws[i].coin < 0.5 ? "control" : "teardown";
  }
  tally[variant].exposures++;
  if (draws[i].click < stage!.clickRate[variant]) {
    tally[variant].clicks++;
    client?.trackEvent(HERO_CTA_EVENT, { identifier, metadata: { src: "simulated", stage: stage!.id, run: runId, variant } });
  }
}

console.log(`Stage ${stage.id}: ${stage.name}`);
console.log(`${dryRun ? "DRY RUN, Flagsmith is not contacted" : "Sending to the simulation environment"}; ${visitors} page views, run ${runId}`);
if (visitors !== stage.visitors) console.log(`Note: ${visitors} differs from the pre-registered ${stage.visitors}. Write this up as a deviation.`);

let next = 0;
const started = Date.now();
await Promise.all(
  Array.from({ length: concurrency }, async () => {
    while (next < visitors) {
      const i = next++;
      await visit(i);
      if (client && i > 0 && i % 250 === 0) await client.flushEvents();
    }
  }),
);
if (client) await client.close(15_000);

const rows = HERO_VARIANTS.map((v) => ({
  arm: v,
  exposures: tally[v].exposures,
  clicks: tally[v].clicks,
  observed: tally[v].exposures ? tally[v].clicks / tally[v].exposures : 0,
  planted: stage.clickRate[v],
}));
console.table(
  rows.map((r) => ({ ...r, observed: `${(r.observed * 100).toFixed(2)}%`, planted: `${(r.planted * 100).toFixed(1)}%` })),
);
console.log(`not enrolled: ${notEnrolled}, errors: ${errors}, took ${((Date.now() - started) / 1000).toFixed(1)} s`);
console.log(`Flagsmith should show: ${stage.expect}`);

const out = {
  run: runId,
  stage: stage.id,
  name: stage.name,
  dryRun,
  preRegisteredVisitors: stage.visitors,
  visitors,
  seed: stage.seed,
  clickRate: stage.clickRate,
  arms: rows,
  notEnrolled,
  errors,
  expect: stage.expect,
  finishedAt: new Date().toISOString(),
};
mkdirSync(new URL("./out/", import.meta.url), { recursive: true });
const file = new URL(`./out/stage-${runId}${dryRun ? "-dry" : ""}.json`, import.meta.url);
writeFileSync(file, JSON.stringify(out, null, 2) + "\n");
console.log(`Tally written to ${file.pathname}`);

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
