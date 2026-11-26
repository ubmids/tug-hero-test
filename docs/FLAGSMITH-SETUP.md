# Flagsmith setup for this test

The exact configuration the experiment uses. Steps marked **(account owner)** need the person
who owns the Flagsmith account; the rest can be done by anyone with an Admin API key or a
signed-in dashboard.

## 1. Account, project, environments (account owner, about 10 minutes)

1. Sign up at https://app.flagsmith.com/signup (free plan, no card).
2. Organisation: `Tug`. Project: `tughq.com`.
3. Flagsmith creates **Development** and **Production**. Add an environment named **Simulation**
   (Project Settings > Environments > Create). Development is not used.
4. In **Production** and in **Simulation**: Environment Settings > Warehouse > **Flagsmith** >
   Enable > confirm. Then click "Send your first event" so the status moves from Created to Pending
   Connection. Processing the first events "can take up to a few hours", so do this first.
5. Organisation Settings > API Keys > create an **Admin API key** named `tug-hero-test`. Copy it and
   save it on the Mac without pasting it anywhere else:

   ```bash
   mkdir -p ~/.config/toggle-wars && pbpaste > ~/.config/toggle-wars/flagsmith-admin-key && chmod 600 ~/.config/toggle-wars/flagsmith-admin-key
   ```

6. Copy each environment's **client-side key** (Environment Settings > Keys) the same way:

   ```bash
   pbpaste > ~/.config/toggle-wars/prod-env-key     # with the Production key copied
   pbpaste > ~/.config/toggle-wars/sim-env-key      # with the Simulation key copied
   ```

## 2. Flag (project level, shared by all environments)

- Name `hero_variant`, type multivariate.
- Control value `control` (Flagsmith keys the baseline `control`).
- One variation: key `teardown`, value `teardown`.
- Allocation in Production and Simulation: `teardown` 50%, control 50%.
- Enabled in Production and Simulation.

## 3. Metrics (per environment, in Production and Simulation)

| Name | Event | Measure | Direction |
|---|---|---|---|
| Hero CTA click | `hero_cta_click` | Occurrence | Higher is better |
| Teardown request | `teardown_request_submitted` | Occurrence | Informational |

The event names are case-sensitive and must match `lib/experiments/hero-test.ts`.

## 4. Experiments

| Environment | Name | Flag | Primary metric | Rollout | When |
|---|---|---|---|---|---|
| Simulation | `Stage A: A/A check` | `hero_variant` | Hero CTA click | 100% | start, run `npm run simulate -- --stage A`, wait for results, then end it |
| Simulation | `Stage B: planted effect` | `hero_variant` | Hero CTA click | 100% | after Stage A has ended |
| Production | `Hero: teardown first vs product promise` | `hero_variant` | Hero CTA click, plus Teardown request | 100% | when tughq.com goes live |

Hypothesis text for every experiment: "A hero that leads with the free signup-flow teardown gets
more clicks on its main button than the current hero, which leads with the product promise."

The flag is locked while an experiment runs. Stage A must be ended before Stage B starts.

## 5. tughq.com (Vercel, Production only)

Two environment variables on the Vercel project, Production scope, then a redeploy:

- `HERO_TEST` = `on`
- `NEXT_PUBLIC_FLAGSMITH_ENV_KEY` = the **Production** environment's client-side key

Never the Simulation key. Removing `HERO_TEST` and redeploying turns the test off completely; ending
the experiment or disabling the flag in Flagsmith puts everyone on control straight away.

## 6. Checking it works

1. Open https://tughq.com in a normal browser window with the network panel open.
2. You should see one POST to `events.api.flagsmith.com/v1/events` containing a `$flag_exposure`
   event for `hero_variant`. Clicking the main hero button sends `hero_cta_click`.
3. Your own visits count as page views. Keep them to a minimum while the test runs, and use
   `https://tughq.com/?hero=teardown` to look at the variant: preview views are never enrolled.
4. Flagsmith's experiment page shows exposures once the warehouse has processed them.
