#!/usr/bin/env python3
"""Build artex-graph/risk-layer.json from official sources, fetched live.

Sources: CISA KEV JSON, NVD CVE API 2.0, FIRST EPSS API, MITRE ATT&CK Enterprise STIX.
ATT&CK IDs come only from what the cited reports print (FBI FLASH table, Microsoft
mapping table, ReversingLabs inline IDs); MITRE STIX supplies names and tactics.
Usage: python3 build_risk.py [--cache DIR]   (DIR keeps the raw responses)
"""
import json, sys, os, time, datetime as dt, urllib.request

CVES = {"CVE-2026-102489": "cve-489", "CVE-2026-102490": "cve-490"}
REPORTS = {
  "FBI": {"node": "src-fbi", "label": "FBI FLASH-20261113-001 maps ARTEX activity to",
          "t": "FBI FLASH-20261113-001, Nov 13, 2026 (ATT&CK table)", "u": "https://www.ic3.gov/CSA/2026/261113.pdf"},
  "Microsoft": {"node": "src-ms", "label": "Microsoft maps observed ARTEX activity to",
          "t": "Microsoft, Nov 25, 2026 (ATT&CK mapping table)", "u": "https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/"},
  "ReversingLabs": {"node": "src-rl", "label": "ReversingLabs tags ARTEX capability as",
          "t": "ReversingLabs, detection strategies for ARTEX and forks", "u": "https://www.reversinglabs.com/blog/threat-researchers-notebook-detection-strategies-for-artex-and-related-forks"},
}
# Technique IDs as printed in each report. The FBI table prints "T11558.003"
# next to "Steal or Forge"; we read it as T1558.003 and say so on the page.
CITED = {"T1003.006": ["Microsoft"], "T1003.008": ["Microsoft"], "T1005": ["FBI"], "T1021": ["Microsoft"], "T1021.004": ["ReversingLabs"], "T1021.006": ["FBI"], "T1036": ["ReversingLabs"], "T1036.005": ["FBI"], "T1046": ["ReversingLabs"], "T1059": ["FBI", "Microsoft"], "T1059.001": ["FBI"], "T1069.003": ["FBI"], "T1071.001": ["FBI"], "T1074.001": ["FBI"], "T1074.002": ["FBI"], "T1078": ["FBI", "Microsoft"], "T1078.004": ["FBI", "Microsoft"], "T1087.002": ["FBI", "Microsoft"], "T1087.004": ["FBI", "Microsoft"], "T1090": ["FBI", "Microsoft"], "T1090.003": ["FBI"], "T1098.001": ["FBI", "Microsoft"], "T1098.003": ["FBI", "Microsoft"], "T1102.002": ["Microsoft"], "T1105": ["FBI"], "T1110.001": ["Microsoft"], "T1110.003": ["Microsoft"], "T1114.002": ["FBI"], "T1133": ["FBI"], "T1134.001": ["FBI"], "T1190": ["FBI", "Microsoft"], "T1195": ["FBI"], "T1199": ["FBI", "Microsoft"], "T1213.006": ["Microsoft"], "T1505.003": ["FBI", "Microsoft"], "T1518.001": ["FBI"], "T1526": ["FBI"], "T1530": ["FBI", "Microsoft"], "T1550.002": ["FBI"], "T1550.003": ["FBI"], "T1552.001": ["FBI", "Microsoft"], "T1552.005": ["FBI", "Microsoft"], "T1552.006": ["FBI"], "T1555": ["FBI"], "T1555.006": ["FBI"], "T1557.001": ["FBI"], "T1558.003": ["FBI", "Microsoft"], "T1572": ["FBI"], "T1574.001": ["FBI"], "T1580": ["FBI", "Microsoft"], "T1588.002": ["Microsoft"], "T1588.007": ["Microsoft"], "T1590.002": ["ReversingLabs"], "T1594": ["Microsoft"], "T1595": ["FBI"], "T1595.001": ["Microsoft", "ReversingLabs"], "T1595.002": ["Microsoft"], "T1595.003": ["Microsoft"], "T1606": ["FBI"], "T1606.002": ["FBI"], "T1651": ["Microsoft"], "T1656": ["ReversingLabs"]}

URLS = {
  "kev": "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
  "nvd": "https://services.nvd.nist.gov/rest/json/cves/2.0?cveId={}",
  "epss": "https://api.first.org/data/v1/epss?cve=" + ",".join(CVES),
  "attack": "https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json",
}
cache = sys.argv[sys.argv.index("--cache") + 1] if "--cache" in sys.argv else None
fetched = {}
def now(): return dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
def get(key, url, fname):
    p = os.path.join(cache, fname) if cache else None
    if p and os.path.exists(p):
        fetched.setdefault(key, dt.datetime.fromtimestamp(os.path.getmtime(p), dt.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"))
        return json.load(open(p))
    req = urllib.request.Request(url, headers={"User-Agent": "KorvixPrime-research (korvixprime.github.io)"})
    raw = urllib.request.urlopen(req, timeout=180).read()
    fetched.setdefault(key, now())
    if p: open(p, "wb").write(raw)
    return json.loads(raw)

kev = get("kev", URLS["kev"], "kev.json")
kev_by = {v["cveID"]: v for v in kev["vulnerabilities"]}
epss = {d["cve"]: d for d in get("epss", URLS["epss"], "epss.json")["data"]}
cves = []
for i, (cid, nid) in enumerate(CVES.items()):
    if i and not cache: time.sleep(7)
    v = get("nvd", URLS["nvd"].format(cid), f"nvd-{cid}.json")["vulnerabilities"][0]["cve"]
    m = v.get("metrics", {})
    cv31 = [x for x in m.get("cvssMetricV31", []) if x.get("type") == "Primary"] or m.get("cvssMetricV31", [])
    cv40 = m.get("cvssMetricV40", [])
    k = kev_by.get(cid); e = epss.get(cid)
    cves.append({
      "cve": cid, "node": nid,
      "kev": None if not k else {"dateAdded": k["dateAdded"], "dueDate": k["dueDate"], "name": k["vulnerabilityName"],
             "ransomware": k["knownRansomwareCampaignUse"], "cwes": k.get("cwes", []), "short": k["shortDescription"]},
      "nvd": {"published": v["published"][:10], "lastModified": v["lastModified"][:10], "status": v["vulnStatus"],
              "cvss31": None if not cv31 else {"score": cv31[0]["cvssData"]["baseScore"], "severity": cv31[0]["cvssData"]["baseSeverity"], "source": cv31[0].get("source")},
              "cvss40": None if not cv40 else {"score": cv40[0]["cvssData"]["baseScore"], "severity": cv40[0]["cvssData"]["baseSeverity"], "source": cv40[0].get("source")},
              "url": f"https://nvd.nist.gov/vuln/detail/{cid}"},
      "epss": None if not e else {"score": float(e["epss"]), "percentile": float(e["percentile"]), "date": e["date"]},
    })

stix = get("attack", URLS["attack"], "enterprise-attack.json")
objs = stix["objects"]; byref = {o["id"]: o for o in objs}
col = next(o for o in objs if o["type"] == "x-mitre-collection")
tactic_name = {o["x_mitre_shortname"]: o["name"] for o in objs if o["type"] == "x-mitre-tactic" and not o.get("revoked")}
ap = {}
for o in objs:
    if o["type"] == "attack-pattern":
        for r in o.get("external_references", []):
            if r.get("source_name") == "mitre-attack": ap.setdefault(r["external_id"], []).append(o)
def ext(o): return next(r["external_id"] for r in o["external_references"] if r.get("source_name") == "mitre-attack")
revoked_by = {r["source_ref"]: r["target_ref"] for r in objs if r["type"] == "relationship" and r.get("relationship_type") == "revoked-by"}
def tech(tid):
    cands = ap[tid]; o = next((c for c in cands if not c.get("revoked")), cands[0])
    name = o["name"]
    if "." in tid: name = ap[tid.split(".")[0]][0]["name"] + ": " + name
    tac = [tactic_name.get(p["phase_name"], p["phase_name"]) for p in o.get("kill_chain_phases", []) if p["kill_chain_name"] == "mitre-attack"]
    return o, name, tac
attack = []
for tid in sorted(CITED):
    o, name, tac = tech(tid)
    row = {"id": tid, "name": name, "tactics": tac, "cited_by": CITED[tid], "url": "https://attack.mitre.org/techniques/" + tid.replace(".", "/") + "/"}
    if o.get("revoked"):
        nid = ext(byref[revoked_by[o["id"]]]); _, nn, nt = tech(nid)
        row.update(revoked=True, replaced_by=nid, replaced_name=nn, tactics=nt, url="https://attack.mitre.org/techniques/" + nid.replace(".", "/") + "/")
    attack.append(row)

out = {
  "built": now(),
  "sources": [
    {"name": "CISA Known Exploited Vulnerabilities catalog", "url": URLS["kev"], "version": kev["catalogVersion"], "released": kev["dateReleased"][:10], "count": kev["count"], "fetched": fetched["kev"]},
    {"name": "NVD CVE API 2.0", "url": "https://services.nvd.nist.gov/rest/json/cves/2.0", "fetched": fetched["nvd"]},
    {"name": "FIRST EPSS API", "url": URLS["epss"], "scoreDate": next(iter(epss.values()))["date"] if epss else None, "fetched": fetched["epss"]},
    {"name": "MITRE ATT&CK Enterprise (STIX 2.1)", "url": URLS["attack"], "version": col.get("x_mitre_version"), "modified": col.get("modified", "")[:10], "fetched": fetched["attack"]},
  ],
  "reports": REPORTS, "cves": cves, "attack": attack,
  "notes": ["The FBI FLASH table prints T11558.003 beside \u201cSteal or Forge\u201d; we read it as T1558.003 (Kerberoasting), which Microsoft also lists."],
}
here = os.path.dirname(os.path.abspath(__file__))
json.dump(out, open(os.path.join(here, "risk-layer.json"), "w"), indent=1, ensure_ascii=False)
print("risk-layer.json:", len(cves), "CVEs,", len(attack), "ATT&CK techniques;", {s["name"]: s["fetched"] for s in out["sources"]})
