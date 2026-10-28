#!/usr/bin/env python3
"""Validates the ResQ AI seed JSON files. Run from inside the seed-data folder."""
import json, os, sys
from collections import Counter
HERE = os.path.dirname(os.path.abspath(__file__))
NAMES = ["cities","hospitals","shelters","rescue_teams","warehouses","resources","warehouse_stock","fire_stations"]
errors = []
def err(m): errors.append(m)

data = {}
for n in NAMES:
    p = os.path.join(HERE, n + ".json")
    try:
        with open(p, encoding="utf-8") as f: data[n] = json.load(f)
    except Exception as e:
        err(f"{n}.json: cannot parse ({e})"); data[n] = []

for n, rows in data.items():
    ids = [r.get("id") for r in rows]
    if len(ids) != len(set(ids)): err(f"{n}: duplicate IDs")
    if any(i is None for i in ids): err(f"{n}: missing id")
    for r in rows:
        for k, v in r.items():
            if isinstance(v, (int, float)) and not isinstance(v, bool) and v < 0 and k not in ("latitude", "longitude"):
                err(f"{n} id={r['id']}: negative {k}")

cities = {c["id"]: c for c in data["cities"]}
keys = [(c["city"].lower(), c["state"].lower()) for c in data["cities"]]
if len(keys) != len(set(keys)): err("cities: duplicate city/state")
alts = Counter(a.lower() for c in data["cities"] for a in c["alternateNames"])
names = {c["city"].lower() for c in data["cities"]}
for a, k in alts.items():
    if k > 1 or a in names: err(f"cities: alternate name '{a}' collides with another city/alternate")

coords = Counter()
for n in ["hospitals","shelters","rescue_teams","warehouses","fire_stations"]:
    for r in data[n]:
        c = cities.get(r["cityId"])
        if not c: err(f"{n} id={r['id']}: invalid cityId"); continue
        if r["city"] != c["city"] or r["state"] != c["state"]: err(f"{n} id={r['id']}: city/state mismatch")
        if abs(r["latitude"]-c["latitude"]) > 0.08 or abs(r["longitude"]-c["longitude"]) > 0.08:
            err(f"{n} id={r['id']}: too far from city centre")
        coords[(r["latitude"], r["longitude"])] += 1
    per = Counter(r["cityId"] for r in data[n])
    need = 1 if n == "warehouses" else 2
    for cid in cities:
        if per[cid] < need: err(f"{n}: city {cid} has {per[cid]} (< {need})")
if any(v > 1 for v in coords.values()): err("duplicate facility coordinates found")

for h in data["hospitals"]:
    if h["availableBeds"] > h["totalBeds"]: err(f"hospital {h['id']}: availableBeds > totalBeds")
for s in data["shelters"]:
    if s["currentOccupancy"] > s["capacity"]: err(f"shelter {s['id']}: occupancy > capacity")
    if s["availableCapacity"] != s["capacity"] - s["currentOccupancy"]: err(f"shelter {s['id']}: availableCapacity wrong")
for t in data["rescue_teams"]:
    if t["availableMembers"] > t["teamSize"]: err(f"team {t['id']}: availableMembers > teamSize")
for f in data["fire_stations"]:
    if f["availableFireEngines"] > f["fireEngines"]: err(f"fire station {f['id']}: available engines > total")

wh = {w["id"] for w in data["warehouses"]}; rs = {r["id"] for r in data["resources"]}
seen = Counter()
for s in data["warehouse_stock"]:
    if s["warehouseId"] not in wh: err(f"stock {s['id']}: invalid warehouseId")
    if s["resourceId"] not in rs: err(f"stock {s['id']}: invalid resourceId")
    if s["availableQuantity"] != s["totalQuantity"] - s["reservedQuantity"] - s["assignedQuantity"]: err(f"stock {s['id']}: availableQuantity wrong")
    seen[(s["warehouseId"], s["resourceId"])] += 1
for w in wh:
    for r in rs:
        if seen[(w, r)] != 1: err(f"warehouse {w} resource {r}: expected exactly 1 stock record, found {seen[(w, r)]}")

print("Record counts:")
for n in NAMES: print(f"  {n:16s} {len(data[n])}")
low_wh = {s["warehouseId"] for s in data["warehouse_stock"] if s["totalQuantity"] and s["availableQuantity"]/s["totalQuantity"] < 0.15}
print(f"Low-stock warehouses (any resource <15% available): {len(low_wh)}")
print(f"Nearly full/full shelters: {sum(1 for s in data['shelters'] if s['status'] != 'OPEN')}")
if errors:
    print(f"\nFAILED with {len(errors)} error(s):"); [print(" -", e) for e in errors[:50]]; sys.exit(1)
print("\nAll validation checks passed.")
