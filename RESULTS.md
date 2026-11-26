# Results

Filled in from Flagsmith's own results pages and `npm run export`, following
[PREREG.md](PREREG.md). Numbers are copied exactly as Flagsmith shows them. Simulated stages
are labelled as simulated and are never mixed with real visitors.

Status: **Stage C running** since Thursday 26 November 2026, 19:25 UTC. Nothing below is a result yet.

## Stage A: A/A check (simulated, Simulation environment)

- Run: _(simulator run id, date)_
- Simulator tally: _(paste from `sim/out/`)_
- Flagsmith results: _(paste the table from `npm run export -- --env <simulation key> --experiment "Stage A" --tally sim/out/<file>.json`)_
- Screenshot: _(docs/img/stage-a.png)_
- Passed? _(yes / no, against the expectation in PREREG.md section 7)_

## Stage B: planted effect (simulated, Simulation environment)

- Run: _(simulator run id, date)_
- Simulator tally: _(paste)_
- Flagsmith results: _(paste)_
- Screenshot: _(docs/img/stage-b.png)_
- Passed? _(yes / no)_

## Stage C: real visitors on tughq.com (Production environment)

- Live from: Thursday 26 November 2026, 19:25 UTC (Flagsmith experiment id 724, "tughq.com hero: product promise vs free teardown", Production, 100% rollout, 50/50, primary metric Hero CTA click, expected direction increase)
- Snapshot for the hackathon: Sunday 29 November 2026, 07:00 UTC
- Flagsmith results at the snapshot: _(paste the export table)_
- Screenshot: _(docs/img/stage-c.png)_
- Verdict under PREREG.md section 5: _(one of: teardown better, teardown worse, no clear
  difference, underpowered; this entry demonstrates the method)_
- What happens next: _(ship, keep control, or keep running until 430 per arm or 31 January 2027)_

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
