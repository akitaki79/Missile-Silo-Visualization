# Control inventory

Every interactive control in the UI, grouped by what it does. Generated from a browser walk of
every state (panels, popovers, dialogs, collapsed rails, phone layout), then grouped by hand.
Keep this table current when adding a control: put it in the group that matches its effect.

## 1. Scenario: common (always visible, Controls panel)

The values people change most. Everything else has a sensible default.

| Control | Section | Effect |
| --- | --- | --- |
| Silo field (select) + "ⓘ Open-source data" + "View source ↗" | Target | Which silo field is attacked; where its coordinates came from |
| Missile preset (per target country) or Custom | Missile | Fills CEP, lethal radius, both reliabilities. While a preset is selected, CEP and LR are locked; clicking/typing in them or choosing Custom unlocks them with the same values |
| CEP (m) | Missile | Accuracy |
| Lethal radius (m) ⇄ Yield (kt) + Silo hardness (psi) | Missile | Kill distance, entered directly or computed (Davis & Schilling). Switching modes keeps the same LR (yield is solved for it) |
| Missiles per volley | Attack | Attack size |
| Volleys | Attack | Number of volleys |

## 2. Advanced (collapsed; "n changed"; Controls panel)

Simulation values that are rarely changed, grouped by what they do, plus the reset.

| Group | Controls |
| --- | --- |
| Reliability | Delivery, Warhead |
| Attacker capabilities | Attacker knows which silos were destroyed; Reprogram detected boost failures |
| Target data | Warheads per silo |
| Randomness and sampling | Random seed; Monte Carlo trials |
| Reset | Restore simulation defaults (inactive at defaults; Undo in toast) |

## 3. Display (collapsed; "n changed"; Controls panel, also opened from the map)

How the map looks; never changes an outcome.

| Control | Effect |
| --- | --- |
| Basemap: Light / Satellite | Background imagery |
| Projection: Web Mercator / Globe | Map projection |
| Impacts | Show impact dots |
| CEP circles around silos | Dashed CEP circle around each aim point |
| Lethal radius around detonations | Kill radius around each detonation, coloured by volley |
| Silo labels | Silo IDs |
| Greyscale (for figures) | Desaturates the basemap |
| Reset display | Back to display defaults (inactive at defaults; Undo in toast) |

## 4. Run (pinned under the Controls panel)

| Control | Active when |
| --- | --- |
| Run volley 1 / Fire volley n of N / Skip animation / Start new run | Inputs valid; not after the last volley (unless parameters changed) |
| Clear run | A run exists |
| Run N trials / Running… / N trials up to date | Inputs valid and a rerun would give something new |
| Cancel trials | Trials running |
| Show (invalid fields) | Some field is invalid |

## 5. Map navigation (on the map)

Zoom in, Zoom out (inactive at the limits) · Fit to base (inactive when already fitted) ·
Display settings (opens group 3). The map is north-up and flat: no rotate or tilt gestures, so
no Reset north.

## 6. Results and export (Results panel)

Tabs: Single run, Monte Carlo, Model · Single run: Export CSV, Export JSON · Monte Carlo: Run N×10
trials for a tighter mean, Summary CSV, Every trial CSV · hints on result figures (CI, convergence)
· chart tooltips · Model: source and reference links.

## 7. App and navigation

Copy link to this scenario · About and methodology (dialog, Close) · panel rails (always
visible on desktop; collapse/expand toggle plus one icon per section or tab, current one
highlighted) · `[` / `]` shortcuts · phone: Open controls, Open results panel · toasts:
Undo, View results.
