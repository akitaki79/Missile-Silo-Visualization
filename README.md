# Counterforce Strike Simulator

A web tool that illustrates how missile accuracy (CEP), weapon effects (lethal radius), and salvo
size interact against a field of hardened silos. It illustrates
uncertainty. It does **not** predict real outcomes.

By Dr. Cameron Tracy, Joseph Karlan and Aakash Koneru, affiliated with the
[Berkeley Risk and Security Lab](https://brsl.berkeley.edu/).

> **Status: Phase 2.** A volley-by-volley simulation and batch Monte Carlo, following
> Davis & Schilling (1973) and Lawrence (2026). See the in-app **About / Methodology** dialog
> (book icon in the sidebar header) for what is and isn't modelled.

## How to add a new base

1. Create `data/bases/<id>.json` by copying the template in [`data/README.md`](data/README.md).
2. Make sure `"id"` matches the filename. Set `"dataStatus"` to `"placeholder"` or `"verified"`.
3. Commit. The base appears in the dropdown automatically, and the map centres on its silos.

You don't need to change any code. See [`data/README.md`](data/README.md) for field definitions and tips.

## Repository layout

```
frontend/   Vite + React + TypeScript + Tailwind v4 + shadcn/ui + MapLibre
backend/    Minimal FastAPI app that serves data/bases (3 routes)
data/bases/ One JSON file per silo field: the only place data lives
scripts/    csv_to_base.py (spreadsheet CSV -> base JSON)
data/raw/   Original source files (CSV); not read by the app
render.yaml Render Blueprint (static site + web service)
```

## Local development

### Frontend (works on its own)

Requires Node 20.19+ or 22.12+.

```sh
cd frontend
npm install
npm run dev        # http://localhost:5173
```

With no `VITE_API_URL` set, the app reads `data/bases/*.json` directly at build time, so no
backend is needed. After adding a data file, reload the dev server so it picks the file up.

Other scripts: `npm test` (Vitest), `npm run build`, `npm run lint`, `npm run format`,
`npm run preview`.

The tests check the simulation against the papers' worked numbers (SSKP/TKP from Lawrence
Table 3, Davis & Schilling's worked examples and Wohlstetter reconstructions, the lethal-radius formula checked against Brode), that
Monte Carlo agrees with the analytic model, kill-rule edge cases, seed reproducibility, and that
every base file has unique silos at least 1 km apart.

### Backend (optional)

```sh
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
.venv/bin/uvicorn main:app --reload --port 8000
```

| Route                 | Returns                                                                            |
| --------------------- | ---------------------------------------------------------------------------------- |
| `GET /health`         | `{"status": "ok"}`                                                                 |
| `GET /api/bases`      | `[{ id, name, country, dataStatus, source, siloCount }]`. Rescans the folder on each request. |
| `GET /api/bases/{id}` | The file's full contents                                                           |

Env vars: `DATA_DIR` (default `../data/bases`) and `CORS_ORIGINS` (comma-separated, default
`http://localhost:5173`). Invalid files are skipped with a logged warning.

To point the frontend at it, put the following in `frontend/.env.local`:

```sh
VITE_API_URL=http://localhost:8000
```

Include the scheme. A bare host is assumed to be `https://`.

## Deploying (Render)

`render.yaml` defines both services. Create a Blueprint from the repo, then fill in the two
prompted values: `CORS_ORIGINS` on the API and `VITE_API_URL` on the static site. See the comments
in the file.

## Frontend architecture

- **Theme:** every colour, radius, and font lives in CSS variables in
  `frontend/src/index.css`. shadcn components read them, and so do the map paint colours. Files in
  `src/components/ui/` are shadcn-generated, so don't edit them by hand. A few carry small,
  commented local fixes: `button.tsx` (hover contrast, full-size fill, oklab colour mixes) and
  `scroll-area.tsx` (`viewportProps`, so a scroll region can be keyboard-focusable).
- **Data access:** `src/api/bases.ts` is the only module that knows where data comes from.
- **State:** `useSimulatorParams` (one reducer) holds all parameters and map options, and exposes
  `params`, which is fully validated or `null`. `usePanelState` holds the panel UI state separately.
- **Shareable scenarios:** the scenario is mirrored into the URL query (`src/lib/scenarioUrl.ts`;
  only non-default values, e.g. `?base=yumen&cep=120&seed=7`), so a link reopens the same run.
  The link button in the controls header copies it.
- **Layout:** left panel = the scenario (Target → Missile → Attack → Advanced, presets first);
  map display options live in the map's **Map layers** button; right panel = tabs (Single run,
  Monte Carlo, Model), and each run button switches to the tab that shows its output.
- **Defaults and presets:** `src/config/defaults.ts`. Missile presets and reliabilities are from
  Lawrence (2026), Tables 1, 3 and 5. Missiles per volley and volleys are placeholders.
- **Simulation:** `src/sim/` is plain TypeScript with no React. Each module's header cites the paper
  and the formula it implements. `useSimulation` sequences single runs, and `useBatch` runs Monte
  Carlo batches in a Web Worker (`sim/batch.worker.ts`). Extension points for fratricide, burst
  timing, miss distributions, and damage functions are marked `TODO(extension)`.

## Notes

- **Basemaps:** "Light" is Esri World Light Gray Canvas. CARTO Positron was the original choice,
  but CARTO now requires an API key for its raster tiles. "Satellite" is Esri World Imagery.
- **Silo labels** use MapLibre's free demo glyph server (`demotiles.maplibre.org`). It needs no
  key but comes with no uptime guarantee.
- **TypeScript** is pinned to 6.0 because `typescript-eslint` doesn't support TS 7 yet.
- **npm 11.5** crashes (`Cannot read properties of null (reading 'edgesOut')`) when *adding*
  Vitest 4/5, because of a peer-dependency cycle through Vite 8's devtools. Plain `npm install` / `npm ci`
  from the committed lockfile work fine. To change dev dependencies, use `npx npm@latest install …`.
- The map is lazy-loaded. Vite still warns about chunk size because MapLibre alone is about 1.1 MB minified.
