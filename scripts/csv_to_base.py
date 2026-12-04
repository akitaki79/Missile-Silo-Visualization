#!/usr/bin/env python3
"""Convert a structures CSV (e.g. data/raw/yumen-artifacts.csv) into a base file.

Expected columns: Latitude, Longitude, Status, Structure Number, Type of Structure.
Only rows whose type is "Silo" become silos; other structures are skipped.

Silo ids:
  --prefix Y          "Silo 7" -> "Y007" (trailing number, zero-padded)
  --ids-from-names    keep the source's designation ("A-02", "K5"); use when numbers repeat
                      across letters, as in Minuteman flights or the Hami field
Each silo keeps its original name and status as extra fields.

Usage:
  python3 scripts/csv_to_base.py data/raw/yumen-artifacts.csv \\
      --id yumen --name Yumen --country China --country-code CN --prefix Y \\
      --source "Where the CSV came from" \\
      --source-url "Label|https://..." [--source-url ...] \\
      [--location "Gansu Province"] [--status placeholder|published|verified] \\
      [--warheads-per-silo 1] [--exclude "Silo 69" ...] [--only-status-prefix Active ...]

Standard library only. Prints warnings for duplicate coordinates.
"""

import argparse
import csv
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

BASES_DIR = Path(__file__).resolve().parent.parent / "data" / "bases"


def main() -> None:
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("csv", type=Path)
    p.add_argument("--id", required=True, help="base id; also the output filename")
    p.add_argument("--name", required=True)
    p.add_argument("--country", required=True)
    p.add_argument("--country-code", help="ISO 3166-1 alpha-2, e.g. CN (drives the flag)")
    p.add_argument("--location", help='e.g. "Gansu Province" or "Montana"')
    ids = p.add_mutually_exclusive_group(required=True)
    ids.add_argument("--prefix", help="silo id prefix, e.g. Y")
    ids.add_argument("--ids-from-names", action="store_true", help="use the structure designation as the id")
    p.add_argument("--source", required=True, help="plain-text citation")
    p.add_argument(
        "--source-url",
        action="append",
        default=[],
        metavar="LABEL|URL",
        help='clickable source, e.g. "FAS / Kate Kohn (Tableau)|https://..." (repeatable)',
    )
    p.add_argument("--status", choices=["placeholder", "published", "verified"], default="placeholder")
    p.add_argument("--warheads-per-silo", type=int)
    p.add_argument(
        "--exclude",
        action="append",
        default=[],
        metavar="NAME",
        help='structure name to leave out, e.g. "Silo 69" (repeatable)',
    )
    p.add_argument(
        "--only-status-prefix",
        action="append",
        default=[],
        metavar="TEXT",
        help='keep only silos whose Status starts with TEXT, e.g. "Active" (repeatable)',
    )
    args = p.parse_args()

    sources = []
    for item in args.source_url:
        label, sep, url = item.partition("|")
        if not sep or not re.match(r"^https?://\S+$", url.strip()):
            sys.exit(f"--source-url must be 'Label|https://...', got {item!r}")
        sources.append({"label": label.strip(), "url": url.strip()})

    silos = []
    skipped = defaultdict(int)
    with args.csv.open(encoding="utf-8-sig", newline="") as f:
        for line, row in enumerate(csv.DictReader(f), start=2):
            kind = row["Type of Structure"].strip()
            if kind.lower() != "silo":
                skipped[kind] += 1
                continue
            name = row["Structure Number"].strip()
            status = row["Status"].strip()
            if name in args.exclude:
                print(f"Excluding {name} (line {line})", file=sys.stderr)
                continue
            if args.only_status_prefix and not any(status.startswith(s) for s in args.only_status_prefix):
                skipped[f"silo with status {status!r}"] += 1
                continue
            if args.ids_from_names:
                silo_id = re.sub(r"\s+", "", name)
            else:
                match = re.search(r"(\d+)\s*$", name)
                if not match:
                    sys.exit(f"line {line}: can't find a number in structure name {name!r}")
                silo_id = f"{args.prefix}{int(match.group(1)):03d}"
            silos.append(
                {
                    "id": silo_id,
                    "lat": round(float(row["Latitude"]), 6),
                    "lon": round(float(row["Longitude"]), 6),
                    "name": name,
                    "status": status,
                }
            )

    silos.sort(key=lambda s: natural_key(s["id"]))
    ids = [s["id"] for s in silos]
    if len(set(ids)) != len(ids):
        dupes = sorted({i for i in ids if ids.count(i) > 1})
        sys.exit(f"duplicate silo ids: {dupes} (try --ids-from-names)")

    by_coord = defaultdict(list)
    for s in silos:
        by_coord[(s["lat"], s["lon"])].append(s["name"])
    for coord, names in by_coord.items():
        if len(names) > 1:
            print(f"WARNING: {', '.join(names)} share coordinates {coord}", file=sys.stderr)

    base = {
        "id": args.id,
        "name": args.name,
        "country": args.country,
        **({"countryCode": args.country_code.upper()} if args.country_code else {}),
        **({"location": args.location} if args.location else {}),
        "dataStatus": args.status,
        "source": args.source,
        **({"sources": sources} if sources else {}),
        **({"warheadsPerSilo": args.warheads_per_silo} if args.warheads_per_silo else {}),
        "silos": silos,
    }
    out = BASES_DIR / f"{args.id}.json"
    out.write_text(json.dumps(base, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    skipped_desc = ", ".join(f"{n} {k}" for k, n in sorted(skipped.items())) or "none"
    print(f"Wrote {len(silos)} silos to {out} (skipped: {skipped_desc})")


def natural_key(s: str):
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", s)]


if __name__ == "__main__":
    main()
