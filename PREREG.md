# Pre-registration: the tughq.com hero test

Written on Thursday 26 November 2026, before any data was collected, by Subomi Olagoke.
The first commit of this file in this repository is the timestamp. Any later change to this
file is listed under "Changes after registration" at the bottom, with the date and the reason.

## 1. What is being tested

Tug (https://tughq.com) is a product I sell. Its home page hero is the first thing a visitor
reads. Today it leads with the product promise and a free trial. Tug also offers a free,
one page teardown of a company's signup flow, and the people reaching the site now (cold
email and replies on X, Reddit and LinkedIn) are mostly strangers who may not want to start
a trial on a first visit.

**Hypothesis.** A hero that leads with the free signup-flow teardown gets more clicks on its
main button than the current hero, which leads with the product promise.

## 2. The two versions

Both versions keep everything else on the page the same: the badge, the second button
("See the 90 second demo"), the navigation and every section below the hero. The exact text
lives in `lib/experiments/hero-test.ts` (`HERO_COPY`), and a test checks that control matches
the live hero word for word.

| | Control (today's hero) | Teardown |
|---|---|---|
| Headline | Turn more signups *into active users.* | Get a free teardown *of your signup flow.* |
| Line below | Tug brings back the people who get stuck in your product, and shows you how many it saved. | One page, back within one working day: where new users could stall in your public signup flow, three or four fixes, and how to measure each one. |
| Main button | Start free trial (goes to /signup) | Get my free teardown (goes to /sprint#request) |
| Small print | 14 days free, no card. Works with PostHog, our SDK, or a plain REST call. | No call needed. Written from your public pages only. |

## 3. Flag, unit and assignment

- **Flag:** Flagsmith multivariate flag `hero_variant`. Variation keys `control` and
  `teardown`, 50/50. The experiment's rollout is 100% of eligible page views.
- **Unit: one page view.** For each render of the home page the server makes a random ID
  (a v4 UUID) and asks Flagsmith for the flag with that ID as a transient identity. Nothing is
  stored on the visitor's device, so a reload is a new page view and may show the other
  version. This keeps the site free of cookies and consent banners. The cost: one person who
  loads the page three times counts three times, and the counts are page views, not people.
- **Eligible:** browsers that run JavaScript and are not on the bot list in
  `isLikelyBot` (crawlers, link previews, uptime checks). Ineligible views get control and are
  never sent to Flagsmith.
- **Exposure:** recorded by the Flagsmith JS SDK when the hero has rendered in the browser,
  only for page views Flagsmith reports as enrolled.
- **Failures:** if Flagsmith doesn't answer within 1.5 seconds, the page shows control and the
  view is not enrolled, so it is not counted.

## 4. Metrics

- **Primary (decides the test):** `hero_cta_click`, Flagsmith aggregation *Occurrence*
  (did this page view click the main hero button at least once), higher is better. Only the
  main button counts; the demo button and the navigation do not.
- **Secondary (reported, never used to decide):** `teardown_request_submitted`, Occurrence,
  informational. It fires when the /sprint request form is sent in the same visit. Because
  nothing is stored on the device, it is only joined to the page view when the visitor moves
  from the home page to /sprint inside the site. A full reload or a new tab loses the link, so
  this number undercounts, and it is expected to be close to zero during the hackathon.
- **Traffic source** (email, X, Reddit, LinkedIn, Hacker News, search, direct, other) is
  recorded on every event as metadata, from the link tag or the referring site. Flagsmith's
  results view does not split by it (as of 26 Nov 2026), so no result per source is claimed.

## 5. Analysis and decision rule

All numbers come from Flagsmith's own results page (Bayesian engine: lift, 95% credible
interval, chance to beat control, sample ratio check). I do not re-analyse the data with other
methods, change the metric, drop data after the fact, or report subgroups.

**Minimum sample: 430 exposures in each arm** before any decision. Reasoning: if about 5% of
page views click the main button, 430 per arm gives roughly an 80% chance of detecting a
doubling (5% to 10%) at the usual 5% two-sided level. That is a frequentist planning
estimate used only to set the bar; the readout itself is Flagsmith's.

Outcomes, decided mechanically from Flagsmith's numbers:

1. **Teardown better:** both arms at 430 or more, chance to beat control above 95%, no sample
   ratio warning. Ship the teardown hero to everyone through the same flag.
2. **Teardown worse:** both arms at 430 or more, chance to beat control below 5%. Keep control.
3. **No clear difference:** both arms at 430 or more, anything in between. Keep control.
4. **Underpowered:** either arm below 430. The result is reported as *"underpowered; this
   entry demonstrates the method"*, with the counts exactly as Flagsmith shows them. No lift is
   claimed, even if Flagsmith displays one (it shows numbers from 50 identities and 5
   conversions per arm).

If Flagsmith's sample ratio warning fires at any point, the test is paused and the cause found
before any result is read.

**Expected outcome by the hackathon deadline: underpowered.** The site is pre-launch. Traffic
from 27 to 29 November is a handful of cold emails a day (the first email in each sequence has
no link) and replies on X, Reddit and LinkedIn, so I expect well under 100 enrolled page views
in total.

## 6. Stopping rule

- **Start:** when the flag goes live on tughq.com (planned Friday 27 November 2026).
- **Hackathon readout:** frozen at **Sunday 29 November 2026, 07:00 UTC (08:00 Lagos)**. That
  snapshot is what the entry reports, whatever it shows.
- **After the hackathon:** the experiment keeps running until both arms reach 430 exposures or
  until 31 January 2027, whichever comes first. Then I end it in Flagsmith and add the final
  result to RESULTS.md under outcome 1, 2, 3 or 4.
- **No early stop for a good-looking result.** Bayesian results can be read at any time
  without inflating error the way repeated p-values do, but the decision waits for the
  minimum sample.
- **Stop for harm only:** if the page breaks or the hero causes errors, the flag is switched off
  (everyone gets control) and the stop is reported.

## 7. Checking the setup first (simulated, separate environment)

Before reading real data, the same flag, events and metric are tested with scripted visitors
in a separate Flagsmith environment called **Simulation**. Simulated visitors never touch the
Production environment: the simulator only accepts the simulation key and refuses to run if
it equals the production key. Simulated numbers are never reported as visitor behaviour.

The parameters are fixed in `sim/stages.ts`:

| Stage | Page views | Click rate, control | Click rate, teardown | Seed | Pass if Flagsmith shows |
|---|---|---|---|---|---|
| A: A/A check | 1,000 | 6% | 6% | 101 | no winner (chance to beat control between 5% and 95%, interval crosses zero), no sample ratio warning |
| B: planted effect | 3,000 | 5% | 9% (+80%) | 202 | teardown wins (above 95%), interval excludes zero and contains +80% |

In both stages, Flagsmith's exposure and conversion counts must equal the simulator's own
tally exactly (`scripts/export.ts --tally` checks this). Flagsmith assigns each simulated
visitor through the same Node SDK call the site uses; only the click is scripted.

Known limits: an A/A test flags a false winner about 10% of the time by design (two 5% tails),
so one false flag is reported as such, not re-run until it looks clean. Stage B's interval
contains the true lift about 95% of the time, not always. Count mismatches are a real failure
either way.

## Changes after registration

None yet.
