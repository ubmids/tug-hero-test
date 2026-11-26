import Link from "next/link";
import { connection } from "next/server";
import { headers } from "next/headers";
import { HeroCtaLink, HeroExposure } from "@/components/hero-experiment";
import { HERO_COPY, previewVariant } from "@/lib/experiments/hero-test";
import { CONTROL_SERVING, heroTestEnabled, serveHero, type HeroServing } from "@/lib/experiments/hero-server";

/**
 * A small copy of the tughq.com home page hero. The decision logic is the
 * same as production (app/(marketing)/page.tsx in the private Tug repo); only
 * the styling is simplified.
 */

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function heroServing(searchParams: SearchParams): Promise<HeroServing> {
  if (!heroTestEnabled()) return CONTROL_SERVING;
  await connection();
  // ?hero=teardown shows a version for review; it never enrols or records anything.
  const preview = previewVariant((await searchParams).hero);
  if (preview) return { variant: preview, viewId: null, enrolled: false };
  return serveHero((await headers()).get("user-agent"));
}

export default async function Page({ searchParams }: { searchParams: SearchParams }) {
  const serving = await heroServing(searchParams);
  const copy = HERO_COPY[serving.variant];
  return (
    <main>
      <section className="hero" data-hero-variant={serving.variant}>
        {serving.enrolled && serving.viewId ? <HeroExposure viewId={serving.viewId} variant={serving.variant} /> : null}
        <span className="badge">
          <b>Beta</b> For product teams on PostHog
        </span>
        <h1>
          {copy.headline}
          <br />
          <em>{copy.headlineAccent}</em>
        </h1>
        <p className="sub">{copy.sub}</p>
        <div className="ctas">
          <HeroCtaLink href={copy.cta.href} className="btn btn-primary">
            {copy.cta.label}
          </HeroCtaLink>
          <Link href={copy.secondary.href} className="btn btn-ghost">
            {copy.secondary.label}
          </Link>
        </div>
        <p className="note">
          {copy.note}
          {copy.noteWide ? <span className="wide">{copy.noteWide}</span> : null}
        </p>
      </section>
      <DebugPanel serving={serving} />
    </main>
  );
}

/** Demo only: shows what the server decided, so the video can show it. Not on tughq.com. */
function DebugPanel({ serving }: { serving: HeroServing }) {
  return (
    <aside className="debug" aria-label="Experiment state (demo only)">
      <div>
        <span>test</span> {heroTestEnabled() ? "on" : "off (control, no Flagsmith calls)"}
      </div>
      <div>
        <span>variant</span> {serving.variant}
      </div>
      <div>
        <span>enrolled</span> {serving.enrolled ? "yes (exposure recorded in the browser)" : "no (nothing recorded)"}
      </div>
      <div>
        <span>page view id</span> {serving.viewId ?? "none"}
      </div>
    </aside>
  );
}
