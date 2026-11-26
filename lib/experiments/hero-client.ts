import type { IFlagsmith } from "@flagsmith/flagsmith";
import {
  classifySource,
  HERO_CTA_EVENT,
  HERO_FLAG,
  isViewId,
  TEARDOWN_EVENT,
  type HeroVariant,
  type TrafficSource,
} from "./hero-test";

/**
 * Browser half of the hero test, using the Flagsmith JS SDK for events only.
 * The variant was already chosen on the server, so the SDK never fetches
 * flags here (`preventFetch`); it records the exposure and the two events.
 *
 * State lives in this module's memory, never in cookies or storage. It
 * survives in-app navigation (Next.js keeps the page's JavaScript running),
 * so a click on the home page that leads to /sprint can still be joined to
 * the page view. A full reload starts over.
 */

interface PageView {
  viewId: string;
  variant: HeroVariant;
  src: TrafficSource;
}

let current: PageView | null = null;
let sdk: Promise<IFlagsmith | null> | null = null;

// Events are sent with keepalive so a navigation can't cancel them mid-flight.
// If a browser refuses keepalive on this cross-origin request, send it plainly.
const keepaliveFetch: typeof fetch = async (input, init) => {
  try {
    return await fetch(input, { ...init, keepalive: true });
  } catch {
    return fetch(input, init);
  }
};

function load(): Promise<IFlagsmith | null> {
  const key = process.env.NEXT_PUBLIC_FLAGSMITH_ENV_KEY;
  if (!key) return Promise.resolve(null);
  if (!sdk) {
    sdk = import("@flagsmith/flagsmith")
      .then(async ({ default: flagsmith }) => {
        await flagsmith.init({
          environmentID: key,
          enableEvents: true,
          preventFetch: true,
          defaultFlags: { [HERO_FLAG]: { enabled: false, value: null } },
          fetch: keepaliveFetch,
          eventProcessorConfig: { flushInterval: 2000 },
        });
        return flagsmith;
      })
      .catch((err: unknown) => {
        console.warn("[hero-test] Flagsmith SDK failed to start", err);
        return null;
      });
  }
  return sdk;
}

/** Called once the hero is on screen, only for enrolled page views. */
export function recordExposure(viewId: string, variant: HeroVariant): void {
  if (!isViewId(viewId)) return;
  const src = classifySource(window.location.search, document.referrer, window.location.hostname);
  current = { viewId, variant, src };
  void load().then((flagsmith) => {
    if (!flagsmith) return;
    flagsmith.trackExposureEvent(HERO_FLAG, { identifier: viewId, value: variant, metadata: { src } });
    void flagsmith.flushEvents();
  });
}

function track(event: string): void {
  const view = current;
  if (!view) return;
  void load().then((flagsmith) => {
    if (!flagsmith) return;
    flagsmith.trackEvent(event, {
      identifier: view.viewId,
      metadata: { src: view.src, variant: view.variant },
    });
    void flagsmith.flushEvents();
  });
}

/** Primary metric: the hero's main button was clicked. */
export function recordHeroClick(): void {
  track(HERO_CTA_EVENT);
}

/** Secondary metric: a teardown request was sent in the same visit. Safe to call when no test is running. */
export function recordTeardownRequest(): void {
  track(TEARDOWN_EVENT);
}
