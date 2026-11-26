/**
 * The tughq.com hero A/B test (Toggle Wars entry, pre-registered in PREREG.md).
 *
 * Pure module: no framework, no SDK, no I/O, no imports. The same file is
 * published in the public experiment repo, and both the Next.js page and the
 * traffic simulator read the names below, so they cannot drift.
 *
 * Unit of randomisation: one page view. The server mints a random ID for each
 * render of the home page; nothing is stored on the visitor's device.
 */

/** The Flagsmith multivariate flag. Its variation keys must be the HeroVariant values. */
export const HERO_FLAG = "hero_variant";

/** Primary metric: a click on the hero's main button. */
export const HERO_CTA_EVENT = "hero_cta_click";

/** Secondary metric (reported, never used to decide): a sent teardown request. */
export const TEARDOWN_EVENT = "teardown_request_submitted";

/** Flagsmith treats the variation keyed "control" as the baseline. */
export const HERO_VARIANTS = ["control", "teardown"] as const;
export type HeroVariant = (typeof HERO_VARIANTS)[number];
export const DEFAULT_VARIANT: HeroVariant = "control";

export interface HeroCopy {
  /** First headline line. */
  headline: string;
  /** Second headline line, shown in italics. */
  headlineAccent: string;
  sub: string;
  cta: { label: string; href: string };
  secondary: { label: string; href: string };
  /** Small print under the buttons; `noteWide` only shows from the sm breakpoint. */
  note: string;
  noteWide?: string;
}

export const HERO_COPY: Record<HeroVariant, HeroCopy> = {
  // Today's hero, word for word (tughq.com, 26 Nov 2026).
  control: {
    headline: "Turn more signups",
    headlineAccent: "into active users.",
    sub: "Tug brings back the people who get stuck in your product, and shows you how many it saved.",
    cta: { label: "Start free trial", href: "/signup" },
    secondary: { label: "See the 90 second demo", href: "/demo" },
    note: "14 days free, no card.",
    noteWide: " Works with PostHog, our SDK, or a plain REST call.",
  },
  // Leads with the free signup-flow teardown. Every claim here is already made on /sprint.
  teardown: {
    headline: "Get a free teardown",
    headlineAccent: "of your signup flow.",
    sub: "One page, back within one working day: where new users could stall in your public signup flow, three or four fixes, and how to measure each one.",
    cta: { label: "Get my free teardown", href: "/sprint#request" },
    secondary: { label: "See the 90 second demo", href: "/demo" },
    note: "No call needed.",
    noteWide: " Written from your public pages only.",
  },
};

/** Any unknown, missing or disabled value falls back to control. */
export function parseVariant(value: unknown): HeroVariant {
  return typeof value === "string" && (HERO_VARIANTS as readonly string[]).includes(value)
    ? (value as HeroVariant)
    : DEFAULT_VARIANT;
}

/** The flag fields we read, in the shape both Flagsmith SDKs return. */
export interface FlagLike {
  enabled: boolean;
  variant?: string;
  experiment?: { inExperiment: boolean } | null;
}

export interface Assignment {
  variant: HeroVariant;
  /** True only when Flagsmith says this identity is enrolled in a running experiment. */
  enrolled: boolean;
}

/**
 * Turn a flag into what the page shows. Not enrolled (flag off, experiment
 * not running, outside the rollout, or no flag at all) means control and no
 * exposure, so nothing is counted.
 */
export function assignmentFromFlag(flag: FlagLike | null | undefined): Assignment {
  if (!flag || !flag.enabled || !flag.experiment?.inExperiment) {
    return { variant: DEFAULT_VARIANT, enrolled: false };
  }
  const known = typeof flag.variant === "string" && (HERO_VARIANTS as readonly string[]).includes(flag.variant);
  if (!known) return { variant: DEFAULT_VARIANT, enrolled: false };
  return { variant: flag.variant as HeroVariant, enrolled: true };
}

/** Where a visit came from, recorded as event metadata so results can be split later. */
export type TrafficSource =
  | "email"
  | "x"
  | "reddit"
  | "linkedin"
  | "hn"
  | "search"
  | "internal"
  | "direct"
  | "other";

const MAIL_HOSTS = [
  "mail.google.com",
  "outlook.live.com",
  "outlook.office.com",
  "outlook.office365.com",
  "mail.yahoo.com",
  "mail.proton.me",
  "mail.aol.com",
  "app.fastmail.com",
  "www.icloud.com",
  "mail.zoho.com",
  "mail.zoho.eu",
];

const SEARCH_HOSTS = /(^|\.)(google\.[a-z.]+|bing\.com|duckduckgo\.com|search\.yahoo\.com|kagi\.com|ecosia\.org|search\.brave\.com)$/;

/**
 * Classify a visit from its URL query and document.referrer.
 * An explicit `src` or `utm_source` wins over the referrer.
 */
export function classifySource(search: string, referrer: string, ownHost?: string): TrafficSource {
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
  const tag = (params.get("src") ?? params.get("utm_source") ?? "").trim().toLowerCase();
  const medium = (params.get("utm_medium") ?? "").trim().toLowerCase();
  if (tag === "email" || medium === "email") return "email";
  if (tag === "x" || tag === "twitter") return "x";
  if (tag === "reddit") return "reddit";
  if (tag === "linkedin") return "linkedin";
  if (tag === "hn" || tag === "hackernews") return "hn";

  if (!referrer) return tag ? "other" : "direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return "other";
  }
  if (ownHost && (host === ownHost || host === `www.${ownHost}` || `www.${host}` === ownHost)) return "internal";
  if (MAIL_HOSTS.includes(host) || /(^|\.)mail\./.test(host) || /^webmail\./.test(host)) return "email";
  if (host === "x.com" || host === "t.co" || host.endsWith(".x.com") || host === "twitter.com" || host.endsWith(".twitter.com")) return "x";
  if (host === "reddit.com" || host.endsWith(".reddit.com")) return "reddit";
  if (host === "linkedin.com" || host.endsWith(".linkedin.com") || host === "lnkd.in") return "linkedin";
  if (host === "news.ycombinator.com") return "hn";
  if (SEARCH_HOSTS.test(host)) return "search";
  return "other";
}

/** Crawlers and link unfurlers get control and are never evaluated or counted. */
const BOT_UA =
  /bot|crawl|spider|slurp|preview|fetch|monitor|headless|lighthouse|pagespeed|facebookexternalhit|embedly|quora link|whatsapp|telegram|discord|slack|vercel|curl|wget|python-requests|httpclient|go-http|node-fetch|axios/i;

export function isLikelyBot(userAgent: string | null | undefined): boolean {
  if (!userAgent) return true;
  return BOT_UA.test(userAgent);
}

/** Page-view IDs are random UUIDs; anything else is ignored. */
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

export function isViewId(value: unknown): value is string {
  return typeof value === "string" && ID_RE.test(value);
}

/** `?hero=teardown` shows a version without enrolling or recording anything (for review only). */
export function previewVariant(value: unknown): HeroVariant | null {
  return typeof value === "string" && (HERO_VARIANTS as readonly string[]).includes(value)
    ? (value as HeroVariant)
    : null;
}
