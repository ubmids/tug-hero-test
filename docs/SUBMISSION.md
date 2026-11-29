# Submission text

For the WeMakeDevs Toggle Wars form. Result line filled from RESULTS.md at the Sunday snapshot.

**Project name:** Testing the test: a pre-registered A/B test on tughq.com

**Track:** Track 01, Test Something Real

**Team:** Subomi Olagoke (solo)

**Repository:** https://github.com/ubmids/tug-hero-test

**Demo video:** https://youtu.be/W0F3yHRDtGo

**One line:** One real experiment on a live product's home page, pre-registered, checked with an
A/A test and a planted effect first, and reported exactly as Flagsmith shows it.

**Description:**

Tug (tughq.com) is a product I sell. Its pitch is honest measurement: every change against a
holdout, and intervals that are allowed to include zero. For Toggle Wars I ran one experiment on
Tug's own home page with Flagsmith, the way Tug tells its customers to.

The question: does a hero that leads with a free signup-flow teardown get more clicks on its main
button than the current hero, which leads with the product promise? I wrote the hypothesis, the
metric, a minimum sample of 430 page views per arm and the rule for what counts as a result in
PREREG.md before collecting any data.

How Flagsmith is used: a multivariate flag `hero_variant` decides the version on the server with
the Node SDK, per page view and before any HTML is sent, so there is no flicker and any failure
falls back to control. The JS SDK records the exposure and the `hero_cta_click` and
`teardown_request_submitted` events. Flagsmith's managed warehouse stores them, and its experiment
engine gives the lift, the credible interval and the chance to beat control. A small script
exports the results through the Admin API without doing any statistics of its own. Nothing is
stored on the visitor's device.

The test runs in three stages. Stages A and B use scripted visitors in a separate Flagsmith
environment: an A/A run, where Flagsmith should find nothing, and a planted 5% vs 9% gap, where it
should find the effect. In both, Flagsmith's counts must match what the simulator sent. Stage C is
real visitors on tughq.com.

Result at the Sunday snapshot (29 November, 07:00 UTC): underpowered. Flagsmith enrolled 4 real page views, 3 on control and 1 on the teardown hero, against the 430 per arm the plan requires, and it shows no rate or interval yet ("Collecting data"). As registered, no lift is claimed. The site is
pre-launch, so this was always likely to be underpowered, and the write-up says so rather than
claiming a lift. The experiment keeps running until it reaches the minimum sample or 31 January
2027.

**What existed before the hackathon:** Tug itself and its site. Everything in the repository, plus
the flag, events and privacy text on tughq.com, was built from 26 to 29 November 2026. The
production site is closed source; the repository publishes the experiment code as it runs there,
a runnable copy of the hero, the simulator, the export script and the write-up.

**AI tools:** I used AI coding assistants while building this, as the rules allow, and I can
explain all of the code.
