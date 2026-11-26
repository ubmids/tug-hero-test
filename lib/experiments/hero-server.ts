import { Flagsmith } from "@flagsmith/nodejs";
import { assignmentFromFlag, DEFAULT_VARIANT, HERO_FLAG, isLikelyBot, type HeroVariant } from "./hero-test";

/**
 * Server half of the hero test. Evaluates `hero_variant` for one page view
 * with the Flagsmith Node SDK, before the HTML is sent, so the page never
 * flickers from one hero to the other.
 *
 * Off unless HERO_TEST=on and NEXT_PUBLIC_FLAGSMITH_ENV_KEY is set. When off,
 * the caller never asks for a request, so "/" stays a static page.
 *
 * The identity is a random ID per page view and is sent as `transient`, so
 * Flagsmith doesn't store it as an identity. Nothing is stored on the device.
 */

export interface HeroServing {
  variant: HeroVariant;
  /** Page-view ID shared with the browser so exposure and clicks join up; null when not enrolled. */
  viewId: string | null;
  enrolled: boolean;
}

export const CONTROL_SERVING: HeroServing = { variant: DEFAULT_VARIANT, viewId: null, enrolled: false };

/** The test is on only when both switches are set. Read at request time. */
export function heroTestEnabled(): boolean {
  return process.env.HERO_TEST === "on" && Boolean(process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY);
}

// One client per server instance. API mode: no polling, no background work.
let client: Flagsmith | null = null;
function flagsmith(): Flagsmith {
  if (!client) {
    client = new Flagsmith({
      environmentKey: process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY,
      requestTimeoutSeconds: 1.2,
      retries: 0,
      // Any failure (timeout, bad key, Flagsmith down) reads as the flag being off: control.
      defaultFlagHandler: () => ({ enabled: false, isDefault: true, value: undefined }),
    });
  }
  return client;
}

/** Bound on the whole evaluation, on top of the SDK's own request timeout. */
const BUDGET_MS = 1500;

export async function serveHero(userAgent: string | null): Promise<HeroServing> {
  if (!heroTestEnabled() || isLikelyBot(userAgent)) return CONTROL_SERVING;
  const viewId = crypto.randomUUID();
  try {
    const flags = await Promise.race([
      flagsmith().getIdentityFlags(viewId, undefined, true),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), BUDGET_MS)),
    ]);
    if (!flags) return CONTROL_SERVING;
    const assignment = assignmentFromFlag(flags.getFlag(HERO_FLAG));
    return assignment.enrolled ? { ...assignment, viewId } : CONTROL_SERVING;
  } catch (err) {
    console.warn("[hero-test] flag evaluation failed, serving control", err instanceof Error ? err.message : err);
    return CONTROL_SERVING;
  }
}
