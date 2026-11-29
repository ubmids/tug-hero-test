# Testing the test: a pre-registered A/B test on tughq.com

My entry for **Toggle Wars** (Flagsmith x WeMakeDevs), **Track 01: Test Something Real**.

[Tug](https://tughq.com) is a product I build and sell. Its whole pitch is measuring a change
against a holdout and reporting an honest interval, even one that includes zero. So for this
hackathon I ran one real experiment on Tug's own home page, with Flagsmith, the way Tug tells its
customers to: hypothesis written down first, two versions behind a flag, a metric from real
events, and results reported exactly as Flagsmith shows them.

**The question:** does a hero that leads with a free signup-flow teardown get more clicks on its
main button than the current hero, which leads with the product promise?

| Control (today) | Teardown |
|---|---|
| ![Control hero](docs/img/hero-control-desktop.png) | ![Teardown hero](docs/img/hero-teardown-desktop.png) |

- Plan, written before any data: [PREREG.md](PREREG.md)
- What happened: [RESULTS.md](RESULTS.md)
- Demo video: https://youtu.be/W0F3yHRDtGo

**About the code.** The production site is closed source. This repository publishes only the
experiment code, copied as it runs on tughq.com (`lib/experiments/`,
`components/hero-experiment.tsx`), plus a small runnable copy of the hero with both versions, the
traffic simulator, the export script and the write-up.

## The test runs in three stages

| Stage | Where | Visitors | What it shows |
|---|---|---|---|
| A: A/A check | Flagsmith environment **Simulation** | 1,000 scripted page views, same click rate in both arms | Flagsmith should report no winner, and its counts must match what was sent |
| B: planted effect | **Simulation** | 3,000 scripted page views, 5% vs 9% click rate | Flagsmith should find the effect I planted, and its counts must match |
| C: the real test | **Production**, tughq.com | real visitors | the answer, or an honest "not enough data yet" |

Stages A and B test the measurement before trusting it with real visitors. Simulated visitors
can never reach Production: the simulator only takes the simulation key and refuses to run if it
equals the production key.

The site is pre-launch, so Stage C will very likely end the hackathon **underpowered**: fewer
than the 430 page views per arm that PREREG.md sets as the minimum. If so, that is what this entry
reports. It does not claim a lift the data doesn't show. The experiment keeps running after the
deadline until it reaches the minimum or 31 January 2027.

## How Flagsmith is used

Flagsmith is the experiment: it assigns the version, receives the events, stores them and does
the statistics.

1. **Flag.** A multivariate flag `hero_variant` with variation keys `control` and `teardown`,
   split 50/50.
2. **Assignment on the server** (`lib/experiments/hero-server.ts`). For each view of the home
   page, the Next.js server makes a random ID and calls the Flagsmith **Node SDK**
   (`getIdentityFlags(id, undefined, true)`, a transient identity) before sending any HTML, so
   the page never flickers between versions. Only identities Flagsmith reports as enrolled
   (`flag.experiment.inExperiment`) see the variant and are counted. Any failure or a response
   slower than 1.5 s means control and no enrolment.
3. **Exposure and events in the browser** (`lib/experiments/hero-client.ts`). The Flagsmith
   **JS SDK**, initialised with `enableEvents: true` and `preventFetch: true` (the browser never
   fetches flags), records `trackExposureEvent("hero_variant")` once the hero has rendered,
   `trackEvent("hero_cta_click")` on the main button and `trackEvent("teardown_request_submitted")`
   when the request form is sent. Each event carries the traffic source as metadata.
4. **Warehouse.** Flagsmith's managed warehouse, one per environment (Production and Simulation).
5. **Metric and experiment.** Metric "Hero CTA click" = event `hero_cta_click`, Occurrence,
   higher is better. Experiment on `hero_variant`, 100% rollout, hypothesis from PREREG.md.
   Flagsmith's Bayesian engine gives lift, a 95% credible interval and the chance to beat control.
6. **Export** (`scripts/export.ts`). Reads the experiment, exposures and results through the
   Flagsmith Admin API, saves the raw JSON and prints a table for RESULTS.md. It does no
   statistics of its own.
7. **Kill switch.** Ending the experiment or turning the flag off in Flagsmith puts every visitor
   back on control at once. On tughq.com the whole test is also off unless `HERO_TEST=on`.

## Privacy

Nothing is stored on the visitor's device: no cookie, no localStorage, no sessionStorage. The ID
is random, made per page view, and tied to nothing else. The cost is that the unit is a page view
rather than a person (see PREREG.md section 3). Flagsmith receives that ID, the version shown, the
traffic source and the two events. Tug's privacy page lists Flagsmith and says all of this.

## Run it yourself

Needs Node 22.18 or later (the scripts are TypeScript run directly by Node).

```bash
git clone https://github.com/ubmids/tug-hero-test
cd tug-hero-test
npm install
npm test                                     # checks the copy rules, assignment and source parsing
npm run dev                                  # http://localhost:3000, control hero, no Flagsmith calls
node sim/simulate.ts --stage A --dry-run     # what a simulated run looks like, no network
```

### With your own Flagsmith project

1. Sign up at https://app.flagsmith.com (free plan) and create a project with two environments,
   for example **Production** and **Simulation**.
2. In each environment: Environment Settings > Warehouse > Flagsmith > Enable. The first events can
   take a few hours to process.
3. Create the flag `hero_variant`: multivariate, value `control`, one variation with key and value
   `teardown`, 50% allocation.
4. In each environment create the metric "Hero CTA click": event `hero_cta_click`, Occurrence,
   higher is better. Optionally "Teardown request": `teardown_request_submitted`, Occurrence,
   informational.
5. Create an experiment on `hero_variant` with that metric, rollout 100%, and start it.
6. Copy `.env.example` to `.env.local` and fill in the keys, then:

```bash
HERO_TEST=on NEXT_PUBLIC_FLAGSMITH_ENV_KEY=<your env client key> npm run dev
# open http://localhost:3000 in a browser; the panel under the hero shows the version and page view id

set -a; source .env.local; set +a
npm run simulate -- --stage A                # sends 1,000 scripted page views to the Simulation environment
npm run export -- --env "$FLAGSMITH_SIM_ENV_KEY" --tally sim/out/<tally file>.json
```

The step by step setup I used, with screenshots, is in
[docs/FLAGSMITH-SETUP.md](docs/FLAGSMITH-SETUP.md).

## What is where

| Path | What it is |
|---|---|
| `lib/experiments/hero-test.ts` | Flag and event names, both versions' copy, enrolment rule, traffic source, bot filter. No dependencies. |
| `lib/experiments/hero-server.ts` | Server side assignment with the Flagsmith Node SDK |
| `lib/experiments/hero-client.ts` | Browser side exposure and events with the Flagsmith JS SDK |
| `components/hero-experiment.tsx` | The two React pieces the page uses: exposure on mount, tracked main button |
| `app/` | The runnable copy of the hero (simplified styling) and stub /sprint, /signup, /demo pages |
| `sim/` | Traffic simulator and the pre-registered stage parameters |
| `scripts/export.ts` | Results export through the Flagsmith Admin API |
| `PREREG.md`, `RESULTS.md` | The plan and the outcome |
| `docs/` | Setup notes, video script, submission text, screenshots |

## What existed before the hackathon

Tug itself (the product, the site, the /sprint teardown request form) existed before 26 November
2026. Everything in this repository, and the flag, events and privacy text on tughq.com, was built
during the hackathon (26 to 29 November 2026). I used AI coding assistants while building it, as
the rules allow, and I can explain every line.

## Licence

MIT. See [LICENSE](LICENSE).
