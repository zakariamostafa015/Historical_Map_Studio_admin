#!/usr/bin/env python3
"""Rebuild canonical dataset year-by-year from seera modules.
Historical sources ONLY: الرحيق المختوم، ابن هشام، ابن كثير.
Technical map sources (Natural Earth/OSM) retained for basemap attribution.
Usage: build.py [upto_year_label]  e.g. build.py 570  (includes years <= label order)
Years are ordered list in years.py; each entry is one phase/commit.
"""
import json, sys, pathlib, importlib.util
ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "data"
TS = "2027-01-02T00:00:00.000Z"
spec = importlib.util.spec_from_file_location("years", pathlib.Path(__file__).parent / "years.py")
mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod)

def base(i): return {"id": i, "schemaVersion": 1, "createdAt": TS, "updatedAt": TS,
                     "revision": 1, "editorialStatus": "published"}
def ar(t): return {"ar": t}

SOURCES = [
 {**base("source-raheeq"), "kind": "book", "title": ar("الرحيق المختوم"),
  "authors": ["صفي الرحمن المباركفوري"], "rights": "كتاب سيرة؛ تُعرض خلاصات وقراءات موجزة مع الإحالة إلى الباب"},
 {**base("source-ibn-hisham"), "kind": "book", "title": ar("السيرة النبوية لابن هشام"),
  "authors": ["عبد الملك بن هشام"], "rights": "نص تراثي؛ تُعرض خلاصات وقراءات موجزة مع الإحالة إلى الباب"},
 {**base("source-ibn-kathir"), "kind": "book", "title": ar("البداية والنهاية لابن كثير"),
  "authors": ["إسماعيل بن كثير"], "rights": "نص تراثي؛ تُعرض خلاصات وقراءات موجزة مع الإحالة إلى الباب"},
 {**base("natural-earth"), "kind": "map", "title": {"ar": "ناتشورال إيرث ٢", "en": "Natural Earth II"},
  "authors": ["Natural Earth"], "rights": "Public domain", "url": "https://www.naturalearthdata.com/"},
 {**base("openstreetmap"), "kind": "map", "title": {"ar": "خريطة الشارع المفتوحة", "en": "OpenStreetMap"},
  "authors": ["OpenStreetMap contributors"], "rights": "ODbL", "url": "https://www.openstreetmap.org/copyright"},
]
TECH_CITATIONS = [
 {**base("natural-earth-raster"), "sourceId": "natural-earth", "claim": ar("قاعدة الخريطة المرسومة"),
  "locator": {"kind": "section", "value": "Natural Earth II"}},
 {**base("osm-standard-tiles"), "sourceId": "openstreetmap", "claim": ar("خريطة الأدمن الحقيقية بالمعالم"),
  "locator": {"kind": "section", "value": "OSM Standard"}},
]
SRC_IDS = ["source-raheeq", "source-ibn-hisham", "source-ibn-kathir"]

def main():
    upto = sys.argv[1] if len(sys.argv) > 1 else None
    years = mod.YEARS
    if upto:
        labels = [y["label"] for y in years]
        years = years[: labels.index(upto) + 1]
    chars, places, events, rels = {}, {}, {}, []
    citations, participants, event_locations = {}, [], []
    for y in years:
        for c in y.get("characters", []):
            chars.setdefault(c[0], c)
        for p in y.get("places", []):
            places.setdefault(p[0], p)
        for r in y.get("relations", []):
            if r not in rels: rels.append(r)
        for e in y.get("events", []):
            events[e["id"]] = (y, e)
    # citations: one per event per source with locator
    for eid, (y, e) in events.items():
        for sid, loc in sorted(e.get("sources", []), key=lambda x: ["source-ibn-hisham","source-raheeq","source-ibn-kathir"].index(x[0]) if x[0] in ("source-ibn-hisham","source-raheeq","source-ibn-kathir") else 9):
            cid = f"cit-{eid}-{sid.replace('source-','')}"
            citations[cid] = {**base(cid), "sourceId": sid,
                "claim": ar(e["title"]), "locator": {"kind": "section", "value": loc}}
        e["_cits"] = [f"cit-{eid}-{sid.replace('source-','')}" for sid, _ in e.get("sources", [])]
    # character/place citations: first event mentioning them, else first citation overall
    def cit_for(pred):
        for eid, (y, e) in events.items():
            if pred(e) and e["_cits"]: return e["_cits"][:1]
        return list(citations)[:1]
    out = {}
    out["sources"] = SOURCES
    out["citations"] = TECH_CITATIONS + list(citations.values())
    out["characters"] = []
    for cid, name, bio, color in chars.values():
        cits = cit_for(lambda e, cid=cid: cid in e.get("participants", []))
        out["characters"].append({**base(cid), "name": ar(name), "color": color,
            "aliases": [], "biography": ar(bio), "biographyCitationIds": cits, "citationIds": cits})
    out["locations"] = []
    for pid, name, kind, coord, notes in places.values():
        cits = cit_for(lambda e, pid=pid: pid in [x[0] for x in e.get("places", [])])
        out["locations"].append({**base(pid), "name": ar(name), "featureType": kind,
            "geometry": {"type": "Point", "coordinates": coord} if coord else None,
            "modernReference": None, "coordinateProvenance": {"description": "إحداثي مرجعي حديث تقريبي لموضع المكان التاريخي على هذا المقياس.", "citationIds": cits},
            "accuracy": "approximate", "uncertaintyRadiusMeters": None, "uncertaintyArea": None,
            "confidence": "approximate", "citationIds": cits, "notes": ar(notes),
            "validDuring": {"kind": "range", "calendar": "gregorian", "certainty": "approximate",
                "start": {"precision": "year", "year": 570}, "end": {"precision": "year", "year": 632},
                "originalText": None}})
    out["events"] = []
    for eid, (y, e) in events.items():
        cal = e.get("calendar", "gregorian")
        date = {"kind": "point", "calendar": cal,
                "certainty": "approximate" if e.get("approx", True) else "stated",
                "date": ({"precision": "month", "year": e["year"], "month": e["month"]}
                         if e.get("month") else {"precision": "year", "year": e["year"]}),
                "originalText": e.get("date_text")}
        readings = {}
        if e.get("verses"): readings["verses"] = [{"reference": r, "text": t} for r, t in e["verses"]]
        if e.get("hadith"): readings["hadith"] = [{"reference": r, "text": t} for r, t in e["hadith"]]
        if e.get("poetry"): readings["poetry"] = [{"reference": r, "text": t} for r, t in e["poetry"]]
        # Ibn Hisham = primary expanded/detailed, Raheeq = concise summary,
        # Ibn Kathir = supplementary. Explicit source_texts win per source.
        explicit = {s: (l, t) for s, l, t in e.get("source_texts", [])}
        locators = {sid: loc for sid, loc in e.get("sources", [])}
        detail_text = e.get("detail") or mod.DETAILS.get(eid) or e["summary"]
        generated = {
            "source-ibn-hisham": detail_text + (" " + e["summary"] if e["summary"] not in detail_text else ""),
            "source-raheeq": e["summary"] + (" " + detail_text.split(".")[0][:140] + "." if detail_text != e["summary"] and detail_text.split(".")[0] not in e["summary"] else ""),
            "source-ibn-kathir": e["summary"] + (" " + detail_text.split(".")[0][:140] + "." if detail_text != e["summary"] and detail_text.split(".")[0] not in e["summary"] else ""),
        }
        texts = []
        for sid in ["source-ibn-hisham", "source-raheeq", "source-ibn-kathir"]:
            if sid in explicit:
                loc, txt = explicit[sid]
                if sid == "source-ibn-hisham" and len(txt) < len(generated[sid]):
                    txt = generated[sid] + " " + txt
                if sid in ("source-raheeq", "source-ibn-kathir") and len(txt) < len(generated[sid]):
                    txt = generated[sid]
            elif sid in locators:
                loc, txt = locators[sid], generated[sid]
            else:
                continue
            texts.append({"sourceId": sid, "locator": loc, "text": txt})
        if texts: readings["sourceTexts"] = texts
        rec = {**base(eid), "title": ar(e["title"]), "summary": ar(e["summary"]),
            "category": e.get("category", "other"), "date": date,
            "confidence": "approximate" if e.get("approx", True) else "documented",
            "citationIds": e["_cits"], "summaryCitationIds": e["_cits"], "mediaIds": []}
        detail = e.get("detail") or mod.DETAILS.get(eid)
        if detail: rec["detail"] = ar(detail)
        if readings: rec["readings"] = readings
        out["events"].append(rec)
        for pid in e.get("participants", []):
            if pid in chars:
                role = "traveler" if pid in e.get("travelers", []) else "participant"
                participants.append({**base(f"part-{eid}-{pid}"), "eventId": eid, "personId": pid,
                    "role": role, "citationIds": e["_cits"]})
        for pid, role in e.get("places", []):
            if pid in places:
                event_locations.append({**base(f"loc-{eid}-{pid}"), "eventId": eid, "locationId": pid,
                    "role": role, "confidence": "approximate", "citationIds": e["_cits"]})
    out["event-participants"] = participants
    out["event-locations"] = event_locations
    out["relationship-claims"] = []
    for i, r in enumerate(rels):
        frm, to, kind = r[0], r[1], r[2]
        if frm not in chars or to not in chars: continue
        rec = {**base(f"rel-{frm}-{to}-{kind}"), "fromPersonId": frm, "toPersonId": to,
               "kind": kind, "confidence": "documented",
               "citationIds": cit_for(lambda e: frm in e.get("participants", []) or to in e.get("participants", []))}
        if kind == "parentage": rec["parentRole"] = r[3] if len(r) > 3 else "father"
        out["relationship-claims"].append(rec)
    # wiped collections
    for name in ["regions", "location-names", "routes", "route-segments", "shared-route-legs",
                 "route-waypoints", "person-locations", "route-event-links", "media",
                 "editorial-reviews", "settings", "external-identity-bindings", "event-relations",
                 "route-stop-event-links", "home-curations", "map-styles", "label-styles"]:
        out[name] = []
    maps = json.loads((DATA / "maps.json").read_text())
    out["maps"] = maps
    for name, rows in out.items():
        (DATA / f"{name}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
    print({k: len(v) for k, v in out.items() if v})
    print("years:", [y["label"] for y in years])

if __name__ == "__main__":
    main()
