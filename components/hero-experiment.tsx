"use client";

import Link from "next/link";
import { useEffect, type ReactNode } from "react";
import { recordExposure, recordHeroClick } from "@/lib/experiments/hero-client";
import type { HeroVariant } from "@/lib/experiments/hero-test";

/**
 * Records the Flagsmith exposure once the hero has rendered in a real browser.
 * Renders nothing. Only mounted for page views Flagsmith enrolled, so bots and
 * clients without JavaScript are never counted.
 */
export function HeroExposure({ viewId, variant }: { viewId: string; variant: HeroVariant }) {
  useEffect(() => {
    recordExposure(viewId, variant);
  }, [viewId, variant]);
  return null;
}

/** The hero's main button. Sends `hero_cta_click` when a test is running; otherwise a plain link. */
export function HeroCtaLink({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link href={href} className={className} onClick={recordHeroClick}>
      {children}
    </Link>
  );
}
