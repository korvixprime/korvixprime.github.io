#!/usr/bin/env python3
"""Aggregate @P7RIM3 reply stats for reply-playbook.html. Outputs aggregates only:
no post text, no post IDs, no account handles.
Input: the merged X export table (posts-merged-2026-10-19_2026-11-23.csv), kept off the site."""
import csv, json, sys, os, statistics as st, collections
SRC = sys.argv[1]  # path to the merged export CSV (private, not in this repo)
rows = [r for r in csv.DictReader(open(SRC)) if r["kind"] == "reply"]
def stats(lst):
    v = sorted(int(r["imp"]) for r in lst)
    return {"n": len(v), "median": st.median(v) if v else None,
            "p100": round(sum(1 for x in v if x >= 100) / len(v), 3) if v else None,
            "liked": round(sum(1 for r in lst if int(r["likes"]) > 0) / len(lst), 3) if lst else None,
            "median_likes": st.median(int(r["likes"]) for r in lst) if lst else None}
def binner(key, edges, labels):
    def f(r):
        x = float(r[key])
        for e, l in zip(edges, labels):
            if x < e: return l
    return f, labels
DIMS = {
  "size": ("Followers of the account we replied to", *binner("to_f", [1e3, 1e4, 1e5, 1e6, float("inf")], ["Under 1K", "1K to 10K", "10K to 100K", "100K to 1M", "1M+"])),
  "lag": ("Minutes between their post and our reply", *binner("lag", [5, 15, 60, 240, float("inf")], ["0 to 5 min", "5 to 15 min", "15 to 60 min", "1 to 4 h", "4 h+"])),
  "length": ("Reply length (characters, without @mentions and links)", *binner("chars", [40, 80, 130, 200, float("inf")], ["Under 40", "40 to 79", "80 to 129", "130 to 199", "200+"])),
  "hour": ("Time of day we replied (ET)", *binner("hour", [6, 12, 18, 24], ["Midnight to 6 AM", "6 AM to noon", "Noon to 6 PM", "6 PM to midnight"])),
}
out = {"range": {"first": min(r["created"] for r in rows), "last": max(r["created"] for r in rows), "label": "Oct 19 to Nov 23, 2026 (export ends Nov 23, 3:00 PM ET)"},
       "overall": stats(rows), "dims": {}, "cross": {}}
v = sorted((int(r["imp"]) for r in rows), reverse=True)
out["overall"].update(total_views=sum(v), mean=round(sum(v) / len(v)), top10_share=round(sum(v[:10]) / sum(v), 3))
for k, (title, f, labels) in DIMS.items():
    g = collections.defaultdict(list)
    for r in rows: g[f(r)].append(r)
    out["dims"][k] = {"title": title, "groups": [dict(label=l, **stats(g[l])) for l in labels]}
# 2x2: big vs small target, fast vs slow
def big(r): return "100K+ followers" if float(r["to_f"]) >= 1e5 else "Under 100K"
def fast(r): return "Within 15 min" if float(r["lag"]) < 15 else "After 15 min"
g = collections.defaultdict(list)
for r in rows: g[(big(r), fast(r))].append(r)
out["cross"] = {"title": "Target size by reply speed", "rows": ["100K+ followers", "Under 100K"], "cols": ["Within 15 min", "After 15 min"],
                "cells": {a + "|" + b: stats(g[(a, b)]) for a in ["100K+ followers", "Under 100K"] for b in ["Within 15 min", "After 15 min"]}}
mk = collections.Counter("media" if r["media"] else "none" for r in rows); lk = collections.Counter(r["ext_link"] for r in rows)
out["too_small"] = {"with_media": mk["media"], "with_link": lk["1"]}
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "stats.json"), "w"), indent=1)
print(json.dumps(out, indent=1))
