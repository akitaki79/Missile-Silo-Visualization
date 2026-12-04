#!/bin/sh
# Rebuild every base file in data/bases from the raw source files in data/raw.
# Each call records where the coordinates came from (--source / --source-url).
set -eu
cd "$(dirname "$0")/.."
PY=python3
TABLEAU="Kate Kohn (FAS), Tableau Public"
WIKI="Wikipedia"

$PY scripts/csv_to_base.py data/raw/yumen-artifacts.csv \
  --id yumen --name Yumen --country China --country-code CN --location "Gansu" \
  --prefix Y --exclude "Silo 69" --status published \
  --source "Open-source satellite-imagery dataset by Kate Kohn (FAS), published on Tableau Public; same rows as the project's 'Artifacts - Yumen' spreadsheet. Silo 69 excluded: its coordinates duplicate Silo 62 in the source." \
  --source-url "$TABLEAU: Yumen Missile Silo Field|https://public.tableau.com/app/profile/kate.kohn/viz/YumenMissileSiloField/Dashboard1"

$PY scripts/csv_to_base.py data/raw/hami-artifacts.csv \
  --id hami --name Hami --country China --country-code CN --location "Xinjiang" \
  --ids-from-names --status published \
  --source "Open-source satellite-imagery dataset by Kate Kohn (FAS), published on Tableau Public; view snapshot dated 2022-02-23." \
  --source-url "$TABLEAU: Hami Missile Silo Field|https://public.tableau.com/app/profile/kate.kohn/viz/HamiMissileSiloField/Dashboard1"

$PY scripts/csv_to_base.py data/raw/hanggin-banner-artifacts.csv \
  --id hanggin-banner --name "Hanggin Banner" --country China --country-code CN \
  --location "Ordos, Inner Mongolia" --prefix H --status published \
  --source "Open-source satellite-imagery dataset by Kate Kohn (FAS), published on Tableau Public as 'Ordos Missile Silo Field'; view snapshot dated 2021-11-26." \
  --source-url "$TABLEAU: Ordos (Hanggin Banner) Missile Silo Field|https://public.tableau.com/app/profile/kate.kohn/viz/OrdosMissileSiloField/Dashboard1"

$PY scripts/csv_to_base.py data/raw/malmstrom-launch-sites.csv \
  --id malmstrom --name "Malmstrom AFB" --country "United States" --country-code US \
  --location "Montana (341st Missile Wing)" --ids-from-names --only-status-prefix Active --status published \
  --source "Launch-facility coordinates from Wikipedia (revision 1316608271), which cites a public launch-site listing; active squadrons only (10th, 12th, 490th MS). The inactive 564th MS silos are omitted." \
  --source-url "$WIKI: 341st Missile Wing LGM-30 Minuteman missile launch sites|https://en.wikipedia.org/w/index.php?title=341st_Missile_Wing_LGM-30_Minuteman_missile_launch_sites&oldid=1316608271"

$PY scripts/csv_to_base.py data/raw/minot-launch-sites.csv \
  --id minot --name "Minot AFB" --country "United States" --country-code US \
  --location "North Dakota (91st Missile Wing)" --ids-from-names --only-status-prefix Active --status published \
  --source "Launch-facility coordinates from Wikipedia (revision 1366867550), which cites a public launch-site listing; 740th, 741st and 742nd MS." \
  --source-url "$WIKI: 91st Missile Wing LGM-30 Minuteman missile launch sites|https://en.wikipedia.org/w/index.php?title=91st_Missile_Wing_LGM-30_Minuteman_missile_launch_sites&oldid=1366867550"

$PY scripts/csv_to_base.py data/raw/warren-launch-sites.csv \
  --id warren --name "F.E. Warren AFB" --country "United States" --country-code US \
  --location "Wyoming, Nebraska, Colorado (90th Missile Wing)" --ids-from-names --only-status-prefix Active --status published \
  --source "Launch-facility coordinates from Wikipedia (revision 1284682964), which cites a public launch-site listing; active squadrons only (319th, 320th, 321st MS). The former Peacekeeper silos of the inactive 400th MS are omitted." \
  --source-url "$WIKI: 90th Missile Wing LGM-30 Minuteman Missile Launch Sites|https://en.wikipedia.org/w/index.php?title=90th_Missile_Wing_LGM-30_Minuteman_Missile_Launch_Sites&oldid=1284682964"
