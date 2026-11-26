/**
 * Export an experiment's results exactly as Flagsmith computed them.
 *
 *   node scripts/export.ts --env <environment client key> [--experiment <id or name>]
 *                          [--refresh] [--tally sim/out/stage-....json]
 *
 * Reads the Flagsmith Admin API (beta experiment endpoints): the experiment,
 * its exposures and its results. It does no statistics of its own. It saves
 * the raw JSON to results/ and prints a Markdown table to paste into
 * RESULTS.md, plus the PREREG.md verdict that follows mechanically from
 * Flagsmith's own numbers. With --tally it also checks Flagsmith's counts
 * against what the simulator sent.
 *
 * Needs FLAGSMITH_ADMIN_API_KEY (an organisation Admin API key).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { HERO_CTA_EVENT, HERO_FLAG } from "../lib/experiments/hero-test.ts";

/** PREREG.md: no decision before this many exposures in each arm. */
export const MIN_PER_ARM = 430;
/** Flagsmith withholds a result below these per arm (its "Collecting data" state). */
const FLAGSMITH_MIN_IDENTITIES = 50;
const FLAGSMITH_MIN_CONVERSIONS = 5;

const { values } = parseArgs({
  options: {
    env: { type: "string" },
    experiment: { type: "string" },
    refresh: { type: "boolean", default: false },
    tally: { type: "string" },
    out: { type: "string", default: "results" },
  },
});

const apiKey = process.env.FLAGSMITH_ADMIN_API_KEY ?? "";
const envKey = values.env ?? process.env.FLAGSMITH_EXPORT_ENV_KEY ?? "";
const base = (process.env.FLAGSMITH_API_URL ?? "https://api.flagsmith.com/api/v1").replace(/\/$/, "");
if (!apiKey || !envKey) {
  console.error("Set FLAGSMITH_ADMIN_API_KEY and pass --env <environment client key>.");
  process.exit(2);
}

type Json = Record<string, unknown>;

async function api(path: string, method: "GET" | "POST" = "GET"): Promise<unknown> {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { Authorization: process.env.FLAGSMITH_AUTH_HEADER ?? `Api-Key ${apiKey}`, Accept: "application/json" },
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : null;
}

const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const pct = (v: number | null, digits = 1) => (v === null ? "n/a" : `${(v * 100).toFixed(digits)}%`);

const env = encodeURIComponent(envKey);
const listed = await api(`/environments/${env}/experiments/?page_size=100`);
const experiments: Json[] = Array.isArray(listed) ? (listed as Json[]) : ((obj(listed).results as Json[]) ?? []);
const wanted = experiments.filter((e) => {
  if (values.experiment) return String(e.id) === values.experiment || String(e.name ?? "").includes(values.experiment);
  return obj(e.feature).name === HERO_FLAG;
});
if (wanted.length === 0) {
  console.error(`No experiment found${values.experiment ? ` matching "${values.experiment}"` : ` on flag ${HERO_FLAG}`}.`);
  console.error(`Experiments in this environment: ${experiments.map((e) => `${e.id} "${e.name}"`).join(", ") || "none"}`);
  process.exit(1);
}

const tally = values.tally ? (JSON.parse(readFileSync(values.tally, "utf8")) as { arms: { arm: string; exposures: number; clicks: number }[]; run: string }) : null;
mkdirSync(values.out, { recursive: true });

for (const exp of wanted) {
  const id = String(exp.id);
  if (values.refresh) {
    for (const what of ["results", "exposures"]) {
      try {
        await api(`/environments/${env}/experiments/${id}/${what}/refresh/`, "POST");
        console.log(`Asked Flagsmith to recompute ${what} for experiment ${id}. Run again in a few minutes.`);
      } catch (err) {
        console.log(`Refresh of ${what} not accepted: ${err instanceof Error ? err.message : err}`);
      }
    }
  }
  const detail = obj(await api(`/environments/${env}/experiments/${id}/`));
  const exposures = obj(obj(await api(`/environments/${env}/experiments/${id}/exposures/`)).exposures);
  const results = obj(obj(await api(`/environments/${env}/experiments/${id}/results/`)).results);
  const payload = obj(results.payload);

  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  const file = `${values.out}/experiment-${id}-${stamp}.json`;
  // The environment key is left out on purpose: exports get committed, keys never do.
  writeFileSync(file, JSON.stringify({ exportedAt: new Date().toISOString(), detail, exposures, results }, null, 2) + "\n");

  const metricNames = new Map<number, { name: string; event: string }>();
  for (const m of (detail.metrics as Json[] | undefined) ?? []) {
    const metric = obj(m.metric);
    const mid = num(metric.id) ?? num(m.metric) ?? num(m.id);
    const definition = obj(metric.definition ?? m.definition);
    if (mid !== null) metricNames.set(mid, { name: String(metric.name ?? m.name ?? `metric ${mid}`), event: String(definition.event ?? "") });
  }

  const lines: string[] = [];
  lines.push(`### ${String(detail.name ?? exp.name)} (experiment ${id})`, "");
  lines.push(`- Status: ${String(detail.status ?? "unknown")}; started ${String(detail.started_at ?? "not started")}; ended ${String(detail.ended_at ?? "not ended")}`);
  lines.push(`- Results as of: ${String(results.as_of ?? "never computed")}${results.is_final ? " (final)" : ""}`);
  const srm = num(payload.srm_p_value);
  lines.push(`- Sample ratio check (p): ${srm === null ? "not run (Flagsmith runs it from 100 identities)" : srm.toPrecision(3)}`);
  lines.push(`- Raw export: \`${file}\``, "");

  const metrics = (payload.metrics as Json[] | undefined) ?? [];
  if (metrics.length === 0) lines.push("Flagsmith has not computed results for this experiment yet.", "");

  let verdict = "underpowered";
  for (const m of metrics) {
    const mid = num(m.metric_id);
    const meta = mid !== null ? metricNames.get(mid) : undefined;
    lines.push(`**${meta?.name ?? `metric ${mid}`}**${meta?.event ? ` (event \`${meta.event}\`)` : ""}`, "");
    lines.push("| Arm | Exposed | Converted | Rate | Lift vs control | 95% interval | Chance to beat control |");
    lines.push("|---|---|---|---|---|---|---|");
    const variants = obj(m.variants);
    const inference = obj(m.inference);
    let smallest = Infinity;
    let fewestConversions = Infinity;
    for (const [arm, raw] of Object.entries(variants)) {
      const s = obj(raw);
      const n = num(s.n) ?? 0;
      const sum = num(s.sum) ?? 0;
      smallest = Math.min(smallest, n);
      fewestConversions = Math.min(fewestConversions, sum);
      const inf = obj(inference[arm]);
      const hasInf = Object.keys(inf).length > 0;
      lines.push(
        `| ${arm} | ${n} | ${sum} | ${n ? pct(sum / n, 2) : "n/a"} | ${hasInf ? pct(num(inf.lift)) : arm === "control" ? "baseline" : "not shown"} | ${hasInf ? `${pct(num(inf.ci_low))} to ${pct(num(inf.ci_high))}` : ""} | ${hasInf ? pct(num(inf.chance_to_win)) : ""} |`,
      );
    }
    lines.push("");
    if (smallest < FLAGSMITH_MIN_IDENTITIES || fewestConversions < FLAGSMITH_MIN_CONVERSIONS) {
      lines.push(`Flagsmith state: collecting data (it shows no result below ${FLAGSMITH_MIN_IDENTITIES} identities and ${FLAGSMITH_MIN_CONVERSIONS} conversions per arm).`, "");
    }
    if (meta?.event === HERO_CTA_EVENT || (!meta && metrics.length === 1)) {
      const t = obj(inference.teardown);
      const chance = num(t.chance_to_win);
      if (smallest < MIN_PER_ARM) verdict = `underpowered (smallest arm ${smallest} < ${MIN_PER_ARM}); this run demonstrates the method`;
      else if (srm !== null && srm < 0.001) verdict = "on hold: Flagsmith's sample ratio warning fired; investigate before reading results";
      else if (chance !== null && chance > 0.95) verdict = "teardown hero better (Flagsmith chance to beat control > 95%)";
      else if (chance !== null && chance < 0.05) verdict = "teardown hero worse (Flagsmith chance to beat control < 5%)";
      else verdict = "no clear difference (keep control)";
    }
  }
  lines.push(`**Verdict under PREREG.md (Stage C rule; for Stages A and B compare with their expectations):** ${verdict}`, "");

  if (tally) {
    lines.push(`**Check against simulator tally \`${tally.run}\`:**`, "");
    lines.push("| Arm | Sent exposures | Sent clicks | Flagsmith exposed | Flagsmith converted | Match |", "|---|---|---|---|---|---|");
    const first = obj(metrics[0]);
    const variants = obj(first.variants);
    for (const a of tally.arms) {
      const s = obj(variants[a.arm]);
      const n = num(s.n);
      const sum = num(s.sum);
      lines.push(`| ${a.arm} | ${a.exposures} | ${a.clicks} | ${n ?? "n/a"} | ${sum ?? "n/a"} | ${n === a.exposures && sum === a.clicks ? "yes" : "no"} |`);
    }
    lines.push("");
  }

  console.log(lines.join("\n"));
}
