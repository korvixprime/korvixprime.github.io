#!/usr/bin/env python3
"""Build usaid-files-graph/money-layer.json from USAspending.gov (live API).

Measure: net obligated dollars on USAID-awarded prime award transactions with an
action date from Oct 1, 2019 to Sep 30, 2024 (fiscal years 2020 to 2024).
Recipients are matched by exact UEI after a name search; every match is listed
on the page. Countries use primary place of performance.
"""
import json, os, time, datetime as dt, urllib.request

API = "https://api.usaspending.gov/api/v2/"
FILTERS = {"agencies": [{"type": "awarding", "tier": "toptier", "name": "Agency for International Development"}],
           "time_period": [{"start_date": "2019-10-01", "end_date": "2024-09-30"}]}
# node id -> (search text, [accepted UEIs])
MATCH = {
 "ngo:atlantic-council-dfrlab": ("Atlantic Council", ["LQTJNBUD91Q3"]),
 "ngo:bbc-bbc-media-action": ("BBC Media Action", ["R4MCLXNCK5F4"]),
 "ngo:cepps": ("Consortium for Elections", ["E3U6WMW4XSK7"]),
 "ngo:chemonics": ("Chemonics", ["DSUSFJFR9A33"]),
 "ngo:fhi-360": ("Family Health International", ["VRAASTY11EA3"]),
 "ngo:freedom-house": ("Freedom House", ["LAMCXMJQUMG3"]),
 "ngo:icfj": ("International Center for Journalists", ["TAJFSQ1SGGX6"]),
 "ngo:ifes": ("International Foundation for Electoral", ["WKADQBU65FC6"]),
 "ngo:international-republican-institute-iri": ("International Republican Institute", ["V2DWM1KMJNK5"]),
 "ngo:internews": ("Internews", ["MHD7RBNTAB45"]),
 "ngo:irex": ("International Research and Exchanges", ["E7S6S8EQGTH9"]),
 "ngo:national-democratic-institute-ndi": ("National Democratic Institute", ["GN36K2UPR245"]),
 "ngo:norc": ("National Opinion Research", ["MPYFY5UMSDP4"]),
 "university:harvard": ("Harvard", ["LN53LCFJFL45", "MJJXCN1DELJ5"]),
 "university:mit": ("Massachusetts Institute of Technology", ["E2NYLCDML6V1"]),
 "university:university-of-chicago": ("University of Chicago", ["ZUE9HKT2CLC9"]),
 "vendor:apple": ("Apple Inc", ["HJAKCN4NEU95"]),
 "vendor:meta": ("Facebook", ["KY1AMFLK4UE5"]),
 "vendor:microsoft": ("Microsoft", ["FMVPEWNJGLM1"]),
 "gov:unicef": ("UNICEF", ["MRMSDA8LK7H5"]),
 "gov:oecd": ("Organisation for Economic", ["EEGWTBHFNYA4"]),
 "gov:osce": ("Organization for Security", ["EHYCCM5NV1A5"]),
}
# Searched with no USAID prime award recipient found under the name in this window.
NO_MATCH = {
 "ngo:access-now": ["Access Now"], "ngo:alliance-for-securing-democracy": ["Alliance for Securing Democracy", "German Marshall Fund"],
 "ngo:article-19": ["Article 19"], "ngo:carnegie-endowment": ["Carnegie Endowment"], "ngo:first-draft": ["First Draft"],
 "ngo:global-disinformation-index-gdi": ["Global Disinformation Index"], "ngo:global-network-initiative": ["Global Network Initiative"],
 "ngo:poynter-ifcn": ["Poynter"], "vendor:cloudflare": ["Cloudflare"], "vendor:google": ["Google"], "vendor:linkedin": ["LinkedIn"],
 "vendor:reddit": ["Reddit"], "vendor:snap": ["Snap Inc"], "vendor:telegram": ["Telegram"], "vendor:tiktok": ["TikTok", "ByteDance"],
 "vendor:twitter-x": ["Twitter", "X Corp"], "vendor:whatsapp": ["WhatsApp"], "vendor:youtube": ["YouTube"], "vendor:zoom": ["Zoom Video"],
}
COUNTRY_NAME = {"Congo": "CONGO (KINSHASA)", "Burma": "BURMA", "Myanmar": "BURMA", "Macedonia": "MACEDONIA"}
COUNTRY_NOTE = {"Congo": "The files\u2019 mentions of Congo refer to the Democratic Republic of the Congo, so we use USAspending\u2019s CONGO (KINSHASA).",
                "Burma": "Burma and Myanmar are separate names in the files but one country in USAspending (BURMA), so both show the same total.",
                "Myanmar": "Burma and Myanmar are separate names in the files but one country in USAspending (BURMA), so both show the same total.",
                "Macedonia": "USAspending lists North Macedonia as MACEDONIA."}

def post(ep, body):
    req = urllib.request.Request(API + ep, data=json.dumps(body).encode(), headers={"Content-Type": "application/json"})
    for i in range(4):
        try: return json.load(urllib.request.urlopen(req, timeout=180))
        except Exception:
            if i == 3: raise
            time.sleep(3 * (i + 1))

fetched = dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
here = os.path.dirname(os.path.abspath(__file__))
graph = json.load(open(os.path.join(here, "graph-public.json")))
labels = {n["id"]: n["label"] for n in graph["nodes"]}
nodes = {}
for nid, (term, ueis) in MATCH.items():
    res = post("search/spending_by_category/recipient/", {"filters": dict(FILTERS, recipient_search_text=[term]), "limit": 100, "page": 1, "spending_level": "transactions"})["results"]
    recs = [r for r in res if r.get("uei") in ueis]
    assert recs, (nid, term)
    fy = {}
    for r in recs:
        for x in post("search/spending_over_time/", {"group": "fiscal_year", "filters": dict(FILTERS, recipient_id=r["recipient_id"]), "spending_level": "transactions"})["results"]:
            k = x["time_period"]["fiscal_year"]; fy[k] = round(fy.get(k, 0) + x["aggregated_amount"], 2)
        time.sleep(.3)
    total = round(sum(r["amount"] for r in recs), 2)
    assert abs(total - sum(fy.values())) < 1, (nid, total, fy)
    nodes[nid] = {"kind": "recipient", "amount": total, "by_fy": dict(sorted(fy.items())), "search": term,
                  "recipients": [{"name": r["name"], "uei": r["uei"], "url": "https://www.usaspending.gov/recipient/" + r["recipient_id"] + "/latest", "amount": r["amount"]} for r in recs]}
    print(nid, total)
for nid, terms in NO_MATCH.items():
    nodes[nid] = {"kind": "recipient", "amount": None, "search": " / ".join(terms)}
countries = []
page = 1
while True:
    d = post("search/spending_by_category/country/", {"filters": FILTERS, "limit": 100, "page": page, "spending_level": "transactions"})
    countries += d["results"]
    if not d["page_metadata"]["hasNext"]: break
    page += 1
cby = {c["name"]: c for c in countries}
for n in graph["nodes"]:
    if n["type"] != "country": continue
    name = COUNTRY_NAME.get(n["label"], n["label"].upper())
    c = cby.get(name)
    assert c, n["label"]
    nodes[n["id"]] = {"kind": "country", "amount": round(c["amount"], 2), "usaspending_name": c["name"], "code": c["code"], "note": COUNTRY_NOTE.get(n["label"])}
out = {
  "fetched": fetched,
  "source": {"name": "USAspending.gov API", "site": "https://www.usaspending.gov/",
             "endpoints": [API + "search/spending_by_category/recipient/", API + "search/spending_over_time/", API + "search/spending_by_category/country/"],
             "filters": FILTERS, "spending_level": "transactions",
             "measure": "Net obligated amount on prime award transactions awarded by USAID (Agency for International Development), action dates Oct 1, 2019 to Sep 30, 2024 (FY2020 to FY2024). Deobligations count as negative amounts.",
             "search_url": "https://www.usaspending.gov/search"},
  "not_sized_types": ["usaid_unit", "program", "media"],
  "nodes": nodes,
}
json.dump(out, open(os.path.join(here, "money-layer.json"), "w"), indent=1, ensure_ascii=False)
print("money-layer.json:", sum(1 for v in nodes.values() if v["amount"] is not None), "sized,", len(nodes), "checked; fetched", fetched)
