import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  assignmentFromFlag,
  classifySource,
  HERO_COPY,
  HERO_VARIANTS,
  isLikelyBot,
  isViewId,
  parseVariant,
  previewVariant,
} from "./hero-test.ts";

const BANNED = /\b(guaranteed?|ai-powered|10x|revolutionary|game-changer|supercharge|unlock|leverage)\b|—|–/i;

describe("hero copy", () => {
  it("keeps to the house rules", () => {
    assert.doesNotMatch(JSON.stringify(HERO_COPY), BANNED);
    assert.doesNotMatch(JSON.stringify(HERO_COPY), /mailto:|@/);
  });

  it("control is today's hero, word for word", () => {
    const c = HERO_COPY.control;
    assert.equal(`${c.headline} ${c.headlineAccent}`, "Turn more signups into active users.");
    assert.equal(c.sub, "Tug brings back the people who get stuck in your product, and shows you how many it saved.");
    assert.deepEqual(c.cta, { label: "Start free trial", href: "/signup" });
    assert.deepEqual(c.secondary, { label: "See the 90 second demo", href: "/demo" });
    assert.equal(`${c.note}${c.noteWide}`, "14 days free, no card. Works with PostHog, our SDK, or a plain REST call.");
  });

  it("the teardown version sends people to the request form and changes nothing else below the hero", () => {
    assert.equal(HERO_COPY.teardown.cta.href, "/sprint#request");
    assert.deepEqual(HERO_COPY.teardown.secondary, HERO_COPY.control.secondary);
  });
});

describe("assignment", () => {
  it("falls back to control for anything unknown", () => {
    assert.equal(parseVariant(undefined), "control");
    assert.equal(parseVariant("Teardown"), "control");
    assert.equal(parseVariant("teardown"), "teardown");
  });

  it("only counts identities Flagsmith enrolled", () => {
    assert.deepEqual(assignmentFromFlag(null), { variant: "control", enrolled: false });
    assert.deepEqual(assignmentFromFlag({ enabled: false, variant: "teardown", experiment: { inExperiment: true } }), {
      variant: "control",
      enrolled: false,
    });
    // Outside the rollout an identity still gets a variant, but is not enrolled.
    assert.deepEqual(assignmentFromFlag({ enabled: true, variant: "teardown", experiment: { inExperiment: false } }), {
      variant: "control",
      enrolled: false,
    });
    assert.deepEqual(assignmentFromFlag({ enabled: true, variant: "teardown" }), { variant: "control", enrolled: false });
    assert.deepEqual(assignmentFromFlag({ enabled: true, variant: "other", experiment: { inExperiment: true } }), {
      variant: "control",
      enrolled: false,
    });
    for (const v of HERO_VARIANTS) {
      assert.deepEqual(assignmentFromFlag({ enabled: true, variant: v, experiment: { inExperiment: true } }), {
        variant: v,
        enrolled: true,
      });
    }
  });

  it("preview never invents a variant", () => {
    assert.equal(previewVariant("teardown"), "teardown");
    assert.equal(previewVariant(["teardown"]), null);
    assert.equal(previewVariant("x"), null);
  });
});

describe("traffic source", () => {
  it("prefers an explicit tag", () => {
    assert.equal(classifySource("?src=email", "https://x.com/"), "email");
    assert.equal(classifySource("?utm_source=newsletter&utm_medium=email", ""), "email");
    assert.equal(classifySource("?utm_source=reddit", ""), "reddit");
  });

  it("reads the referrer", () => {
    assert.equal(classifySource("", ""), "direct");
    assert.equal(classifySource("", "https://mail.google.com/"), "email");
    assert.equal(classifySource("", "https://outlook.live.com/mail/0/"), "email");
    assert.equal(classifySource("", "https://t.co/abc"), "x");
    assert.equal(classifySource("", "https://x.com/someone/status/1"), "x");
    assert.equal(classifySource("", "https://old.reddit.com/r/SaaS/"), "reddit");
    assert.equal(classifySource("", "https://www.linkedin.com/feed/"), "linkedin");
    assert.equal(classifySource("", "https://lnkd.in/abc"), "linkedin");
    assert.equal(classifySource("", "https://news.ycombinator.com/item?id=1"), "hn");
    assert.equal(classifySource("", "https://www.google.com/"), "search");
    assert.equal(classifySource("", "https://duckduckgo.com/"), "search");
    assert.equal(classifySource("", "https://tughq.com/pricing", "tughq.com"), "internal");
    assert.equal(classifySource("", "https://example.org/"), "other");
    assert.equal(classifySource("", "not a url"), "other");
  });
});

describe("bots and ids", () => {
  it("treats crawlers and empty user agents as bots", () => {
    assert.equal(isLikelyBot(null), true);
    assert.equal(isLikelyBot("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
    assert.equal(isLikelyBot("facebookexternalhit/1.1"), true);
    assert.equal(isLikelyBot("Slackbot-LinkExpanding 1.0"), true);
    assert.equal(
      isLikelyBot("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15"),
      false,
    );
  });

  it("accepts only random v4 UUIDs as page-view ids", () => {
    assert.equal(isViewId(crypto.randomUUID()), true);
    assert.equal(isViewId("sim-a-1"), false);
    assert.equal(isViewId(undefined), false);
  });
});
