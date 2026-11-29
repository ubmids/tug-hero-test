# Results

Filled in from Flagsmith's own results pages and `npm run export`, following
[PREREG.md](PREREG.md). Numbers are copied exactly as Flagsmith shows them. Simulated stages
are labelled as simulated and are never mixed with real visitors.

Status: **Stages A and B passed** (simulated, 28 Nov 2026). **Stage C at the hackathon snapshot (29 Nov 07:00 UTC): underpowered**, 4 enrolled page views; it keeps running.

## Stage A: A/A check (simulated, Simulation environment)

- Run: `A-20261128T170641Z`, 28 Nov 2026 17:06 UTC, seed 101. Flagsmith experiment "Stage A" (id 1736), Simulation environment only.
- Simulator tally (`sim/out/stage-A-20261128T170641Z.json`): control 504 exposures, 31 clicks (6.15%); teardown 496 exposures, 24 clicks (4.84%). Not enrolled 0, errors 0.
- Flagsmith results, read from its results page at 17:07 UTC (copied exactly as shown):

  | Variant | Exposures | Occurrence rate | Delta | 95% credible interval | Win probability |
  |---|---|---|---|---|---|
  | Control | 504 | 6.2% | baseline | baseline | 85% |
  | teardown | 496 | 4.8% | -21.3% | [-62.1%, 19.5%] | 15% |

  No sample ratio warning was shown. Flagsmith's banner reads "Control is the winner" (85% chance to be best); see the note below.
- Counts check: Flagsmith's exposures (504 / 496) equal the tally exactly, and its rates match the tally's clicks (31/504 = 6.2%, 24/496 = 4.8%).
- Screenshot: `docs/img/stage-a.png`
- Passed? **Yes.** Against PREREG.md section 7: teardown's chance to beat control is 15%, inside the 5% to 95% band, so there is no winner under the pre-registered rule; the interval crosses zero; no sample ratio warning; counts equal. Flagsmith's own banner calls control "the winner" at 85%, which is below the 95% bar this test set in advance, so it is not read as a winner. A 4.8% vs 6.2% split from identical 6% arms is ordinary noise at 500 per arm.

## Stage B: planted effect (simulated, Simulation environment)

- Run: `B-20261128T172743Z`, 28 Nov 2026 17:27 UTC, seed 202. Flagsmith experiment "Stage B" (id 1743), Simulation environment only.
- Simulator tally (`sim/out/stage-B-20261128T172743Z.json`): control 1,519 exposures, 80 clicks (5.27%); teardown 1,481 exposures, 135 clicks (9.12%). Not enrolled 0, errors 0.
- Flagsmith results, read from its results page at 17:29 UTC:

  | Variant | Exposures | Occurrence rate | Delta | 95% credible interval | Win probability |
  |---|---|---|---|---|---|
  | Control | 1,519 | 5.3% | baseline | baseline | < 1% |
  | teardown | 1,481 | 9.1% | +73.1% | [26.8%, 119.3%] | > 99% |

  No sample ratio warning was shown.
- Counts check: exposures (1,519 / 1,481) equal the tally exactly; rates match (80/1,519 = 5.3%, 135/1,481 = 9.1%).
- Screenshot: `docs/img/stage-b.png`
- Passed? **Yes.** Teardown's chance to beat control is above 99% (bar: 95%), the interval [26.8%, 119.3%] excludes zero and contains the planted +80%, no sample ratio warning, counts equal.

**How the Flagsmith numbers were read.** `scripts/export.ts` needs an organisation Admin API key, which this project does not have, so the Stage A and B numbers above were copied by hand from Flagsmith's results pages, and the screenshots are the record. The tally comparison was done by hand against the simulator's files. Both stages ran on 28 Nov 2026 (planned for that day). Both experiments were ended afterwards with control served in Simulation; Production experiment 724 was not touched.

## Stage C: real visitors on tughq.com (Production environment)

- Live from: Thursday 26 November 2026, 19:25 UTC (Flagsmith experiment id 724, "tughq.com hero: product promise vs free teardown", Production, 100% rollout, 50/50, primary metric Hero CTA click, expected direction increase)
- Snapshot for the hackathon: Sunday 29 November 2026, 07:00 UTC
- Flagsmith results at the snapshot, read from its results page at 07:01 UTC (exposures recomputed with "Compute now" first):

  | | Control | teardown |
  |---|---|---|
  | Page views enrolled (exposures) | 3 | 1 |
  | Occurrence rate, delta, interval, win probability | not shown | not shown ("Collecting data...") |

  Users enrolled: 4 in total. Flagsmith shows no rate, lift or interval: it withholds a result below 50 identities and 5 conversions per arm. No result is claimed here.
- Screenshot: `docs/img/stage-c.png`
- Verdict under PREREG.md section 5: **Underpowered; this entry demonstrates the method.** Both arms are far below the 430 exposures each that a decision needs (3 and 1). As registered, no lift is claimed.
- What happens next: the experiment keeps running in Production (not ended) until both arms reach 430 exposures or until 31 January 2027, whichever comes first; then the final result is added below under outcome 1, 2, 3 or 4. Everyone keeps seeing a 50/50 split until then; the kill switch is unchanged.

## Deviations from the plan

1. **Started a day early.** PREREG.md planned the start for Friday 27 November; the experiment
   went live Thursday 26 November at 19:25 UTC. The readout time (Sunday 07:00 UTC), metric,
   split and decision rule are unchanged.
2. **Secondary metric not attached to the experiment.** Flagsmith's experiment form takes one
   metric, so only the primary (`hero_cta_click`) is attached. `teardown_request_submitted` is
   still sent as an event and stays informational, as registered.
3. **Setup checks before any visitor data:** 30 direct assignment calls to Flagsmith (15 control,
   15 teardown, all enrolled) and 12 page loads without JavaScript (6 and 6). Neither records an
   exposure, since exposure is sent by the browser SDK, so neither appears in the counts.

## Final result (after the hackathon)

_(added when the experiment ends)_
