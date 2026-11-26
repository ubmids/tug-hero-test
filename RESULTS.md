# Results

Filled in from Flagsmith's own results pages and `npm run export`, following
[PREREG.md](PREREG.md). Numbers are copied exactly as Flagsmith shows them. Simulated stages
are labelled as simulated and are never mixed with real visitors.

Status: **not started.** Nothing below is a result yet.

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

- Live from: _(date and time the flag went live)_
- Snapshot for the hackathon: Sunday 29 November 2026, 07:00 UTC
- Flagsmith results at the snapshot: _(paste the export table)_
- Screenshot: _(docs/img/stage-c.png)_
- Verdict under PREREG.md section 5: _(one of: teardown better, teardown worse, no clear
  difference, underpowered; this entry demonstrates the method)_
- What happens next: _(ship, keep control, or keep running until 430 per arm or 31 January 2027)_

## Deviations from the plan

_(none yet)_

## Final result (after the hackathon)

_(added when the experiment ends)_
