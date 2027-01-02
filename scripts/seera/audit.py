#!/usr/bin/env python3
"""Automated accuracy guards; run before every push. Fails loudly."""
import json, pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parents[2]
D = ROOT / "data"
load = lambda n: json.loads((D / f"{n}.json").read_text())
events, chars, places = load("events"), {c["id"] for c in load("characters")}, load("locations")
parts, locs, rels = load("event-participants"), load("event-locations"), load("relationship-claims")
sources = load("sources")
errors = []
# Known-place coordinates (lon, lat) checked against modern geography, tol degrees
KNOWN = {
 "place-mecca": (39.826, 21.423, .15), "place-kaaba": (39.826, 21.423, .15),
 "place-yathrib": (39.611, 24.467, .2), "place-taif": (40.415, 21.270, .25),
 "place-busra": (36.481, 32.511, .2), "place-abyssinia": (38.724, 14.121, .3),
 "place-jerusalem": (35.235, 31.778, .15), "place-hira": (39.859, 21.457, .1),
 "place-abwa": (39.09, 23.11, .3), "place-aqaba": (39.872, 21.421, .1),
 "place-safa": (39.827, 21.423, .05),
}
for p in places:
    g = p.get("geometry")
    if g:
        lon, lat = g["coordinates"]
        if not (30 < lon < 60 and 10 < lat < 40):
            errors.append(f"{p['id']}: coordinates outside Arabia/Levant/Abyssinia bounds {lon},{lat}")
        if p["id"] in KNOWN:
            klon, klat, tol = KNOWN[p["id"]]
            if abs(lon - klon) > tol or abs(lat - klat) > tol:
                errors.append(f"{p['id']}: coord {lon},{lat} far from known {klon},{klat}")
    if p.get("accuracy") not in ("approximate", "precise"):
        errors.append(f"{p['id']}: accuracy not marked")
    if not p.get("featureType"):
        errors.append(f"{p['id']}: place category missing")
hist = [s["id"] for s in sources if s["kind"] == "book"]
if set(hist) != {"source-raheeq", "source-ibn-hisham", "source-ibn-kathir"}:
    errors.append(f"historical sources must be exactly the 3, got {hist}")
place_ids = {p["id"] for p in places}
for e in events:
    eid = e["id"]
    ep = [x for x in parts if x["eventId"] == eid]
    travelers = [x["personId"] for x in ep if x["role"] == "traveler"]
    el = [x for x in locs if x["eventId"] == eid]
    dest = [x for x in el if x["role"] == "destination"]
    origin = [x for x in el if x["role"] == "origin"]
    if dest and origin and dest[0]["locationId"] != origin[0]["locationId"] and not travelers:
        errors.append(f"{eid}: journey {origin[0]['locationId']}->{dest[0]['locationId']} has no declared travelers (order-giver must not move)")
    for x in ep:
        if x["personId"] not in chars:
            errors.append(f"{eid}: unknown participant {x['personId']}")
    for x in el:
        if x["locationId"] not in place_ids:
            errors.append(f"{eid}: unknown place {x['locationId']}")
    texts = (e.get("readings") or {}).get("sourceTexts") or []
    if texts and texts[0]["sourceId"] != "source-ibn-hisham":
        errors.append(f"{eid}: Ibn Hisham must be primary/first source text")
    h = next((t for t in texts if t["sourceId"] == "source-ibn-hisham"), None)
    if h and len(h["text"]) < 1200:
        errors.append(f"{eid}: Ibn Hisham detail too short ({len(h['text'])} chars, need detailed summary >=1200)")
    r = next((t for t in texts if t["sourceId"] == "source-raheeq"), None)
    if r and len(r["text"]) < 650:
        errors.append(f"{eid}: Raheeq text too short ({len(r['text'])} chars, need detailed summary >=650)")
    if h and r and len(h["text"]) <= len(r["text"]):
        errors.append(f"{eid}: Ibn Hisham must be more detailed than Raheeq")
    k = next((t for t in texts if t["sourceId"] == "source-ibn-kathir"), None)
    if not k or len(k["text"]) < 850:
        errors.append(f"{eid}: Ibn Kathir detail too short ({len(k['text']) if k else 0} chars, need >=850)")
    if len(texts) != 3:
        errors.append(f"{eid}: must have exactly 3 source texts, got {len(texts)}")
    if not e.get("citationIds"):
        errors.append(f"{eid}: no citations")
for r in rels:
    if r["fromPersonId"] not in chars or r["toPersonId"] not in chars:
        errors.append(f"relation {r['id']}: unknown person")
if errors:
    print("AUDIT FAILED:"); [print(" -", e) for e in errors]; sys.exit(1)
print(f"audit ok: {len(events)} events, {len(chars)} characters, {len(places)} places, travelers/geography/sources checked")
