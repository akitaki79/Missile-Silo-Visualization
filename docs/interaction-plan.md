# Interaction plan

How people use the simulator, and the rules each control follows. Use this when changing
the UI: every journey below should still work, and every control should obey its state rule.

## Layout: simulation vs. view

| Where | What | Changes the outcome? |
| --- | --- | --- |
| Left panel: **Target, Missile, Attack** | The scenario: silo field, warheads per silo, presets, CEP, lethal radius, reliabilities, missiles per volley, volleys, damage assessment, reprogramming | Yes (except warheads per silo, which only scales results) |
| Left panel: **Run settings** (collapsed) | How it's run: random seed, Monte Carlo trials | Seed yes; trials only sizes the batch |
| Map: **Map layers** button | Basemap, projection, impacts, rings, labels, greyscale | No |
| Right panel: **Results** tabs | Single run, Monte Carlo, Model (assumptions, formulas, data sources) | No |

Explanations live behind an ⓘ next to the thing they explain (hover shows, click keeps it
open, click again / outside / Esc closes). Per Apple's HIG (offering-help › Be brief) a hint is
one short sentence, at most 75 characters, that doesn't repeat the control's name; depth goes in
About & methodology. One hint is open at a time, with an arrow pointing at its ⓘ. Inline text is reserved for things that must be
seen: validation errors, the invalid-fields and stale-run banners.

## Journeys

1. **First visit.** Yumen loads and the map fits it. W76 preset selected, all values at their
   defaults. Inactive: Clear run, Restore defaults, Fit to base (already fitted), Reset north.
2. **Configure.** Pick a preset (fills CEP, LR, both reliabilities); edit any of them → Custom.
   "From yield & hardness" offers a computed LR; its button is inactive when that value is
   already in use.
3. **Invalid input.** Inline error under the field; a banner above the run buttons says how many
   fields need fixing, with **Show** to focus the first. Run buttons inactive until fixed.
   Run settings opens itself if one of its fields is invalid, and stays open while you edit.
4. **Run settings.** Collapsed by default; its header says "n changed" when hidden values
   differ from the defaults.
5. **Restore defaults.** Bottom of the controls. Inactive at the defaults; otherwise shows how
   many values changed. Keeps the silo field and map layers. Toast offers **Undo**.
6. **Single run.** Run volley 1 → Fire volley 2 of N … → "All N volleys fired" (inactive).
   Fire switches the Results panel to Single run; on phones it closes the controls sheet so the
   impacts are visible. **Clear run** is active only once a run exists. Changing a parameter
   mid-run shows a notice and the fire button becomes "Start new run".
7. **Monte Carlo.** Run trials switches to the Monte Carlo tab, which shows progress and Cancel
   (focus returns to the trials button). When finished: a toast (with **View results** only
   if the result isn't already on screen), and the button reads "N trials up to date"
   (inactive) until a parameter, the seed or the trial count changes. Warheads per silo
   rescales the shown result without a rerun.
8. **Map.** Zoom in/out inactive at the zoom limits; Reset north active only when rotated or
   tilted; Fit to base active only after the view moves or the map resizes.
9. **Share / reload.** The URL holds every non-default value; the link button copies it. Reload
   or open the link → same scenario, same seed, same run.
10. **Panels.** `[` / `]` collapse or expand the panels; collapsed rails jump to a section
    (left) or open a tab (right). Phones use sheets.

## Control state rules

- A control is active only when using it would change something.
- Buttons that can disable themselves when used (Fire, Clear run, Restore defaults, Run trials,
  map view controls) use `softDisabled`: `aria-disabled`, still focusable, so keyboard focus
  isn't dropped to the page.
- Destructive actions are undoable (Restore defaults) or cheap to redo (Clear run: the seed
  reproduces the run).
- Motion answers an action and respects `prefers-reduced-motion`: numbers count to new values,
  silo colours fade between states, collapsibles ease open. Frequent interactions (tab switches,
  typing errors) don't animate, and the impact animation can be skipped (HIG motion).
- Toasts with an action (Undo, View results) stay 10 s and pause on hover.
- Field and checkbox outlines keep ≥ 3:1 contrast against their background.
