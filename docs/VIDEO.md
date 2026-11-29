# Demo video: plan and script

The rules ask for "a short demo video of the working project" with no length limit. Target
**2 min 30 s**, hard cap 3 min. Screen capture with on-screen captions; no voice needed (an
optional voice-over script is the same as the captions). 1920x1080, 30 fps, uploaded unlisted to
YouTube under Subomi's own account, link added to the README and the submission.

Judging criteria to hit on screen: the problem, the build, and Flagsmith's role.

**Honesty rules for the edit.** Every number on screen comes from a Flagsmith page or a terminal
run shown in full. Simulated stages carry a "SIMULATED" label in the corner for their whole
duration. Stage C shows whatever Flagsmith shows at the Sunday 07:00 UTC snapshot. No lift is
spoken or captioned unless Flagsmith shows it and PREREG.md's minimum sample is met.

## Shot list

| Time | On screen | Caption |
|---|---|---|
| 0:00 to 0:12 | tughq.com hero, slow scroll back to top | "Tug sells honest measurement: every change against a holdout, intervals that can include zero. So I tested Tug's own home page the same way." |
| 0:12 to 0:30 | PREREG.md in the editor, highlight hypothesis, metric, minimum 430 per arm, outcome 4 | "Written before any data: one hypothesis, one metric, a minimum sample, and what counts as a result. Including 'underpowered'." |
| 0:30 to 0:50 | Control and teardown heroes side by side (`?hero=teardown` preview) | "Control: today's hero. Variant: lead with the free signup teardown. Nothing else on the page changes." |
| 0:50 to 1:10 | Flagsmith: flag `hero_variant` with variations; then `hero-server.ts` around `getIdentityFlags` | "Flagsmith assigns the version on the server, per page view, before any HTML is sent. No flicker. Any failure falls back to control." |
| 1:10 to 1:25 | Browser devtools: Network shows the POST to events.api.flagsmith.com with `$flag_exposure`, click the button, `hero_cta_click` appears; Application tab shows no cookie or storage | "The browser records the exposure and the click with Flagsmith's JS SDK. Nothing is stored on your device." |
| 1:25 to 1:50 | SIMULATED. Terminal: `npm run simulate -- --stage A`, then Flagsmith Stage A results | "Stage A, simulated: both arms identical. Flagsmith should see no winner, and its counts should match what was sent." |
| 1:50 to 2:10 | SIMULATED. Terminal Stage B, Flagsmith Stage B results, `npm run export -- --tally` output with "Match: yes" | "Stage B, simulated: I planted a 5% vs 9% gap. Flagsmith should find it. That tells me the pipeline can be trusted." |
| 2:10 to 2:25 | Flagsmith Production experiment page at the snapshot, exposures panel | "Stage C, real visitors on tughq.com. [Verdict exactly as RESULTS.md states it, e.g. 'Underpowered: N and M page views so far. This entry demonstrates the method.']" |
| 2:25 to 2:35 | Flagsmith flag toggle; README in GitHub | "One switch in Flagsmith puts everyone back on control. The test keeps running until it has enough data. Code and plan: github.com/ubmids/tug-hero-test" |

## Recording notes

- Record the local demo (`npm run dev`) for the code and devtools shots if tughq.com isn't live
  yet; label it "local copy of the hero".
- Flagsmith dashboard shots need the account owner's browser session. Zoom the browser to 125% so
  tables read on a phone.
- Captions: white on a dark bar, 40 px, one line where possible, on screen at least 3 s each.
- Music: none, or a quiet CC0 track. No stock footage.
- Before upload, check every caption for the banned words list and for dashes.

## Rendered cut (29 Nov 2026)

`python3 scripts/make_video.py out/demo.mp4` builds a 2 min 16 s cut from the real screenshots in
`docs/img` and text cards taken from PREREG.md and `hero-server.ts`, with the captions above and a
SIMULATED label on stages A and B. The devtools shot (1:10 to 1:25) is replaced by a caption on the
code card, since the screen was not recorded. Upload `out/demo.mp4` to YouTube (unlisted) under
Subomi's account and add the link to the README and the submission.
