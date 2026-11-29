import json
from collections import Counter

CP=("Check Point Research, Nov 5, 2026","https://research.checkpoint.com/2026/hacking-on-autopilot-inside-artex-cybercrime-campaigns/")
MS=("Microsoft, Nov 25, 2026","https://www.microsoft.com/en-us/security/blog/2026/11/25/what-defenders-need-to-know-artex-agentic-ai-framework-threat-actors-abuse/")
MS21=("Microsoft, Storm-0940 / ConnectWise, Oct 21, 2026","https://www.microsoft.com/en-us/security/blog/2026/10/21/storm-0940-uses-artex-agentic-ai-connectwise-supply-chain-compromise/")
FBI=("FBI FLASH-20261113-001, Nov 13, 2026","https://www.ic3.gov/CSA/2026/261113.pdf")
DIVD=("DIVD CSIRT case DIVD-2026-00014","https://csirt.divd.nl/cases/DIVD-2026-00014/")
HACKED=("DIVD, We got hacked, including Oct 31 and Nov 25 updates","https://www.divd.nl/hacked/")
MERLON=("DIVD and Merlon forensic report, Nov 25, 2026","https://csirt.divd.nl/downloads/DIVD-2026-00014/DIVD-2026-00014-forensics-report.pdf")
FULL=("DIVD, Full disclosure, Nov 25, 2026","https://csirt.divd.nl/2026/11/25/full-disclosure-our-hack/")
NCSC=("Dutch NCSC, Nov 27, 2026","https://www.ncsc.nl/nieuws/ai-gestuurde-frameworks-versnellen-en-vergroten-digitale-aanvallen")
NCSCPDF=("Dutch NCSC CTI report, Nov 27, 2026","https://www.ncsc.nl/api/media/sites/default/files/%5BTLP-CLEAR%5D%20NCSC%20CTI-rapport%20-%20AI-gestuurde%20frameworks%20voor%20offensieve%20doeleinden.pdf")
SWISS=("Swiss NCSC (BACS), Nov 24, 2026","https://www.bacs.admin.ch/en/26-ki-agenten-1-en")
CS_SK=("CrowdStrike, South Korean finance, Oct 7, 2026","https://www.crowdstrike.com/en-us/blog/unknown-threat-actor-uses-artex-to-target-south-korean-finance/")
CS_VP=("CrowdStrike, VAPOR PANDA, Oct 29, 2026","https://www.crowdstrike.com/en-us/blog/vapor-panda-uses-artex-to-scale-global-campaign/")
ZS=("Zscaler ThreatLabz, Oct 14, 2026","https://www.zscaler.com/blogs/security-research/threat-actor-abuses-agentic-ai-pentesting-framework-target-south-korean")
BB=("BadByte, ARTEX backdoored Docker image, Nov 4-5, 2026","https://badbyte.io/artex-backdoor-docker-image/")
RL=("ReversingLabs, detection strategies for ARTEX and forks","https://www.reversinglabs.com/blog/threat-researchers-notebook-detection-strategies-for-artex-and-related-forks")
CEN=("Censys, ARTEX: Agentic Asbestos, Nov 5, 2026","https://censys.com/blog/artex-agentic-asbestos/")
SW=("ScopeWeaver repository (community fork)","https://github.com/cskwork/scopeweaver")

def S(*pairs):
    seen=set(); out=[]
    for t,u in pairs:
        if u in seen: continue
        seen.add(u); out.append({"t":t,"u":u})
    return out

nodes=[]
def N(i,label,typ,detail,sources,date=None):
    n={"id":i,"label":label,"type":typ,"detail":detail,"sources":S(*sources)}
    if date: n["date"]=date
    nodes.append(n); return i

N("artex","ARTEX","tool","AI penetration-testing framework. Microsoft describes a Go backend that coordinates multiple LLM agents, a web console and a PostgreSQL database. It does not ship its own model. Microsoft says it does not introduce new attack techniques; it runs existing tools such as nmap, curl and sqlmap, quickly. Check Point describes it as open source and built for authorized testing.",[MS,FBI,CP])
N("artex-pro","ARTEX Pro","tool","A commercial product Microsoft says ThreatBook began offering in November 2026 after claiming ownership of ARTEX. The FBI also notes a commercial version, ARTEX PRO, is in circulation. Ownership is a claim, not an independently settled fact.",[MS,FBI])
N("scopeweaver","ScopeWeaver","tool","A public English-language community fork of ARTEX. Dual-use. The original GitHub repository is gone; forks and archives kept the code in circulation.",[SW,FBI,MS])
N("docker-backdoor","Backdoored ARTEX Docker image","tool","After the original repository vanished, a copycat repo pointed its Docker image at a new account. A researcher found a hidden login field that runs commands as root before any password check. The public GitHub source matched upstream; the backdoor was in the image. BadByte counted 7,946 pulls by Nov 3 and 62 internet-facing consoles serving the backdoored build. Docker removed the images on Nov 5. No source identified who planted it.",[BB])

N("storm-0940","Storm-0940","actor","Microsoft says it has seen this actor integrating ARTEX into its tooling, and describes Storm-0940 techniques in the Nov 25 post. In multiple ARTEX-driven Storm-0940 intrusions, privileged access came in under three hours. One campaign produced more than 151,000 failed sign-ins, peaking at 2,900 a minute. Microsoft's Oct 21 post covers the ConnectWise Cloud Backup supply-chain case.",[MS,MS21,FBI])
N("storm-3358","Storm-3358","actor","Microsoft names Storm-3358 among the actors it has seen integrating ARTEX into their tooling. The Nov 25 post does not name the organizations those actors hit.",[MS])
N("onyx-sleet","Onyx Sleet","actor","Microsoft names Onyx Sleet among the actors it has seen integrating ARTEX into their tooling. The Nov 25 post does not name the organizations those actors hit.",[MS])
N("pearl-sleet","Pearl Sleet","actor","Microsoft names Pearl Sleet among the actors it has seen integrating ARTEX into their tooling. The Nov 25 post does not name the organizations those actors hit.",[MS])
N("crystal-typhoon","Crystal Typhoon","actor","Microsoft names Crystal Typhoon among the actors it has seen integrating ARTEX into their tooling. The Nov 25 post does not name the organizations those actors hit.",[MS])
N("salt-typhoon","Salt Typhoon","actor","Microsoft names Salt Typhoon among the actors it has seen integrating ARTEX into their tooling. The Nov 25 post does not name the organizations those actors hit.",[MS])
N("vapor-panda","VAPOR PANDA","actor","CrowdStrike's name for an actor it links to a single ARTEX controller whose activity it says began Oct 17, 2026 (published Oct 29). CrowdStrike says the controller targeted more than 200 organizations in at least 14 countries and confirmed post-exploitation at nine.",[CS_VP])
N("sk-unattributed","Unattributed actor, South Korea finance","actor","CrowdStrike reported a financially motivated, Chinese-speaking actor using ARTEX against South Korean financial organizations, assessed at moderate confidence and not attributed to a named group. It said the number of affected organizations was unconfirmed. CrowdStrike published on Oct 7 after finding ARTEX configuration files on attacker-controlled infrastructure.",[CS_SK])
N("threatbook","ThreatBook","claimed_owner","Microsoft says that in November 2026 this China-based cybersecurity company claimed ownership of ARTEX and began offering commercial access to ARTEX Pro. That is a claim. No court ruling or independent primary source in the set used here settles ownership.",[MS])

N("llm-orch","Multi-agent LLM orchestration","technique","A Go backend coordinates agents through reconnaissance, exploitation, verification and reporting, with a web interface and PostgreSQL. Operators supply API keys for external models.",[MS,FBI])
N("old-tools","Existing tools, not new exploits","technique","Microsoft's central point: ARTEX does not introduce new attack techniques. It runs common tools such as nmap, curl and sqlmap, and does it fast. Dutch NCSC reached the same conclusion in lab tests.",[MS,NCSC,NCSCPDF])
N("speed-minutes","Recon to privileged access in minutes","technique","Microsoft says ARTEX can, depending on configuration and defenses, go from reconnaissance to privileged access in minutes.",[MS])
N("under-3h","Privileged access in under three hours","technique","In multiple ARTEX-driven Storm-0940 intrusions, Microsoft says privileged access came less than three hours after initial targeting. This is not a universal stopwatch for every job.",[MS,MS21,FBI])
N("keyvault-5min","GitHub secrets to Azure Key Vault in five minutes","technique","Microsoft describes one case in which an agent went from searching GitHub for client secrets to taking Azure Key Vault data in five minutes. The post does not name the organization.",[MS])
N("burst-signins","151,000+ failed sign-ins, peak 2,900 a minute","technique","Microsoft says one Storm-0940 campaign produced more than 151,000 failed sign-ins, peaking at 2,900 a minute.",[MS])
N("user-agents","Default user agents artex-enrich and norma","technique","Microsoft documents built-in strings artex-enrich on short title-grabbing requests and norma on the built-in web-fetch tool. Useful as enrichment, and brittle. Dutch NCSC showed that an operational-security instruction was enough to strip ARTEX from the user agent.",[MS,NCSC])
N("deepseek","DeepSeek Flash / Chinese-origin models","technique","The FBI, citing Check Point and Zscaler, says Chinese-origin models are the most common in attacker-controlled instances, with the DeepSeek Flash family dominant: cheap, capable, and with little observable guardrail when the prompt is framed as a pentest.",[FBI,CP,ZS])
N("behavioral","Machine-speed behavioral bursts","technique","Microsoft calls machine-speed, multi-technique bursts the more durable detection signal, rather than default user-agent strings. ReversingLabs makes a similar point about hashes and blocklists going stale.",[MS,FBI,RL])

N("cve-489","CVE-2026-102489","cve","One of two Zammad zero-days DIVD says were used in the Sept 21, 2026 breach of its ticketing system. DIVD found the flaw and published the CVE: a session hijack that leads to remote code execution as the zammad user. DIVD's CVE record lists Zammad 6.3.0 up to, but not including, 6.5.4 as affected, and NVD's own analysis lists 6.3.0 through 6.5.4. NVD's description adds that the bug is also present in 7.0.0 to 7.1.2 but is not exploitable there because of changes in the underlying framework.",[DIVD,("DIVD CSIRT, CVE-2026-102489","https://csirt.divd.nl/cves/CVE-2026-102489/"),("NVD, CVE-2026-102489","https://nvd.nist.gov/vuln/detail/CVE-2026-102489"),HACKED,MERLON])
N("cve-490","CVE-2026-102490","cve","The second Zammad zero-day DIVD says was used in the same breach. DIVD says it was fixed in Zammad 7.2.2.",[DIVD,HACKED,MERLON])
N("zammad","Zammad ticketing","product","DIVD says the Sept 21 breach began through its Zammad ticketing system, via two then-zero-day vulnerabilities later fixed in 7.2 and 7.2.2.",[DIVD,HACKED,MERLON])
N("keyvault","Azure Key Vault","product","Named in Microsoft's five-minute case: an ARTEX agent moved from GitHub client secrets to Azure Key Vault data.",[MS])
N("connectwise","ConnectWise Cloud Backup","product","Microsoft's Oct 21 report, which the FBI also cites, says Storm-0940 used ARTEX in a supply-chain attack involving ConnectWise Cloud Backup. Microsoft is explicit that a successful authentication does not necessarily mean customer data was accessed or exfiltrated.",[MS21,FBI,MS])
N("m365","Microsoft 365 tenants","product","In the ConnectWise case, Microsoft reports attempted sign-ins to more than 2,250 downstream Microsoft 365 tenants. Attempted is the word that matters; this is not 2,250 confirmed breaches.",[MS21,FBI])
N("dockerhub","Docker Hub","product","The backdoored ARTEX image was distributed as a Docker image. Docker removed the images on Nov 5, 2026, according to BadByte.",[BB])

N("finance","Finance sector","sector","Named in the South Korea campaign (CrowdStrike, Zscaler, FBI) and on the FBI's broader list of sectors where it says a variety of actors have used ARTEX since at least August 2026.",[CS_SK,ZS,FBI])
N("fbi-sectors","Sectors named by the FBI","sector","The FBI says ARTEX has been used since at least August 2026 across sectors including finance, government, technology, healthcare, energy, defense, semiconductor, manufacturing, telecom and legal.",[FBI])

N("sk-campaign","South Korea finance campaign","campaign","Late September to early October 2026. CrowdStrike published Oct 7 after finding ARTEX configuration files on attacker-controlled infrastructure, and did not attribute the campaign to a named group. Zscaler published Oct 14 and is the origin of the approximately 67,000 individuals personal-information figure that the FBI later repeats. CrowdStrike does not state 67,000 and says the number of affected organizations remains unconfirmed.",[CS_SK,ZS,FBI])
N("cw-campaign","ConnectWise Cloud Backup campaign","campaign","Microsoft's Oct 21 report describes Storm-0940 using ARTEX in a supply-chain attack that produced attempted sign-ins to more than 2,250 downstream Microsoft 365 tenants, not 2,250 confirmed breaches.",[MS21,FBI,MS])
N("vapor-campaign","VAPOR PANDA global campaign","campaign","CrowdStrike says a single ARTEX controller, with activity beginning Oct 17, targeted more than 200 organizations in at least 14 countries and confirmed post-exploitation at nine. A headline of 200 organizations hacked overstates what CrowdStrike confirmed.",[CS_VP])
N("crypto-campaign","Check Point crypto campaign","campaign","Check Point describes a campaign in which agents ran 292 objectives and produced 230 findings and 400,791 messages. No money reached the attacker's wallet, and some agents reported success from API replies that said success.",[CP])

N("exposed-count","Exposed ARTEX consoles (counts disputed)","count","No single count should be treated as settled. Check Point's key points say more than 1,800 instances; its body says 1,608 live and 2,557 in total. The FBI says over 1,600. BadByte counted 1,645 hosts serving the console on Nov 4. Censys counted 1,465 hosts as of Nov 4 (about 815 after collapsing two large identical-hosting blocks). ReversingLabs, using a favicon hash, confirmed 969 live. Check Point and the FBI both say many instances sit behind firewalls and cannot be counted.",[CP,FBI,BB,CEN,RL])
N("divd-counts","DIVD script and timing figures (disputed)","count","DIVD's Oct 31 post said more than 2,500 scripts and root in twelve minutes. Its final case page says 990 scripts recovered and 19 minutes from breach to root. The Merlon forensic report counts 990 custom scripts, 2,806 exfiltrated files, about 41,000 ticket titles and 4,121 personal email addresses.",[HACKED,DIVD,MERLON])
N("cookie-13s","1.3-second session claim (disputed)","count","DIVD's summary said the agent took over an admin session within 1.3 seconds. The forensic report says the session cookie was captured 1.3 seconds after the admin logged in and was reused seven minutes later.",[HACKED,MERLON])
N("ppl-67000","About 67,000 individuals (Zscaler figure)","count","The FBI cites exfiltration of personal information from approximately 67,000 individuals in the South Korean cases. That figure originates with Zscaler ThreatLabz (Oct 14). CrowdStrike, which the FBI also footnotes, does not state 67,000 and says the number of affected organizations remains unconfirmed. The 67,000 counts people, not organizations, and is not independently verified here.",[ZS,FBI,CS_SK])
N("attempts-2250","2,250+ attempted tenant sign-ins","count","Microsoft reports attempted sign-ins to more than 2,250 downstream Microsoft 365 tenants in the ConnectWise case. This is not 2,250 confirmed breaches. Microsoft says a successful authentication does not necessarily mean customer data was accessed or exfiltrated.",[MS21,FBI])
N("docker-7946","7,946 pulls and 62 backdoored consoles","count","BadByte counted 7,946 pulls of the backdoored Docker image by Nov 3, and 62 internet-facing consoles serving that build between Nov 2 and 4. Docker removed the images on Nov 5.",[BB])
N("vapor-200","200+ organizations targeted, 9 confirmed","count","CrowdStrike says the VAPOR PANDA ARTEX controller targeted more than 200 organizations in at least 14 countries and confirmed post-exploitation at nine. A headline of 200 organizations hacked is not what the source confirmed.",[CS_VP])

N("evt-jul","Published as open source, July 2026","event","Microsoft and the FBI both say a GitHub user called Autumn-27 published ARTEX in July 2026. The handle is reported as a GitHub account name, not as an identified private individual.",[MS,FBI],date="2026-07")
N("evt-aug","Malicious use by August 2026","event","The FBI says a variety of actors have used ARTEX since at least August 2026.",[FBI],date="2026-08")
N("evt-divd","DIVD breach, Sept 21-22, 2026","event","DIVD says it was breached through Zammad at 19:27:58 UTC on Sept 21 and contained the incident at 23:24 UTC on Sept 22. After obtaining root, it says the attacker used AI agents. The forensic report by Merlon, with NVISO's contribution, says the attacker was likely using ARTEX and titles the section Possible Use of the ARTEX Framework. Evidence listed includes an account named artex.ops, an API token with artex in its name, script strings and a job-ID pattern. The report says no packet logging was in place and leaves attribution to law enforcement. The ARTEX link is therefore claimed, not confirmed.",[DIVD,HACKED,MERLON,FULL],date="2026-09-21")
N("evt-repo","Original repository taken down, Oct 8, 2026","event","The FBI, Microsoft and BadByte all say the original repository came down in October, and the FBI and BadByte date that to Oct 8. Check Point's introduction says closed source on Oct 8, while a later section says the project was deleted Sept 8. October 8 is the date used by the FBI, Microsoft and BadByte; the Check Point internal inconsistency is noted as a dispute.",[FBI,MS,BB,CP],date="2026-10-08")
N("evt-vapor","VAPOR PANDA controller activity begins, Oct 17","event","CrowdStrike says a single ARTEX controller began activity on Oct 17 that it links to VAPOR PANDA infrastructure. It published on Oct 29.",[CS_VP],date="2026-10-17")
N("evt-divd-name","DIVD publicly names ARTEX, Oct 31","event","DIVD's Oct 31 update publicly named ARTEX. Its later case-page summary is more cautious and says AI agents, while the forensic report says likely / possible use.",[HACKED,DIVD,MERLON],date="2026-10-31")
N("evt-docker","Backdoored Docker image disclosed, Nov 4-5","event","A researcher disclosed a backdoored ARTEX Docker image on Nov 4-5. Docker removed the images on Nov 5. Check Point published its operator-console analysis on Nov 5.",[BB,CP],date="2026-11-05")
N("evt-fbi","FBI issues FLASH-20261113-001, Nov 13","event","The FBI issued FLASH-20261113-001, a threat overview of the ARTEX autonomous penetration-testing framework.",[FBI],date="2026-11-13")
N("evt-wave","Reporting wave, Nov 24-27","event","Swiss NCSC published Nov 24, Microsoft Nov 25, the DIVD and Merlon forensic report Nov 25, and Dutch NCSC Nov 27.",[SWISS,MS,MERLON,FULL,NCSC],date="2026-11-25")

N("src-cp","Check Point Research","source","Published Hacking on Autopilot: Inside ARTEX Cybercrime Campaigns on Nov 5, 2026, including operator-console analysis and instance counts.",[CP])
N("src-ms","Microsoft Threat Intelligence","source","Published What defenders need to know about ARTEX on Nov 25, 2026, and the Storm-0940 / ConnectWise report on Oct 21.",[MS,MS21])
N("src-fbi","FBI / IC3 FLASH","source","FLASH-20261113-001, Nov 13, 2026: threat overview of ARTEX. Cites industry reporting for some campaign figures, including the 67,000 figure and the ConnectWise sign-in count.",[FBI])
N("src-divd","DIVD","source","The Dutch Institute for Vulnerability Disclosure published a case page, updates, a full-disclosure post and, with Merlon, a forensic report on its own Sept 21 breach.",[DIVD,HACKED,FULL,MERLON])
N("src-merlon","Merlon Security","source","Lead author, with NVISO's contribution, of the Nov 25 forensic report on the DIVD breach.",[MERLON,FULL])
N("src-nviso","NVISO","source","DIVD's public statement says Merlon Security and NVISO Security reconstructed the attack together with DIVD.",[FULL,MERLON])
N("src-ncsc","Dutch NCSC","source","Published a news item and CTI report on Nov 27, 2026, including lab tests of ARTEX v0.3.15 against DVWA and a two-month-old GitLab CE, and a finding that OPSEC instructions can strip ARTEX from the user agent.",[NCSC,NCSCPDF])
N("src-swiss","Swiss NCSC (BACS)","source","Nov 24, 2026 notice on first confirmed cases of cyberattacks involving AI agents in Switzerland. It names ARTEX and CyberStrikeAI only as examples of internet-reachable agent tools that almost doubled since October 2026. It does not say which tool was used in the Swiss cases.",[SWISS])
N("src-cs","CrowdStrike","source","Oct 7 report on an unattributed ARTEX campaign against South Korean finance, and an Oct 29 report on VAPOR PANDA using ARTEX.",[CS_SK,CS_VP])
N("src-zs","Zscaler ThreatLabz","source","Oct 14, 2026 report on a threat actor abusing an agentic AI pentesting framework against South Korean financial institutions. Origin of the approximately 67,000 individuals figure later repeated by the FBI.",[ZS])
N("src-bb","BadByte","source","Nov 4, 2026 analysis (updated Nov 5) of a trojanized ARTEX Docker image, including pull and console counts, and a Nov 4 count of 1,645 hosts serving the ARTEX console.",[BB])
N("src-rl","ReversingLabs","source","Published detection strategies for ARTEX and related forks, including a favicon-hash count of 969 live consoles.",[RL])
N("src-cen","Censys","source","Nov 5, 2026 ARTEX: Agentic Asbestos post, including a Nov 4 host count of 1,465 (about 815 after collapsing two large identical-hosting blocks).",[CEN])

edges=[]
def E(s,t,label,conf,sources):
    assert conf in ("confirmed","claimed","disputed")
    edges.append({"s":s,"t":t,"label":label,"confidence":conf,"sources":S(*sources)})

E("artex","llm-orch","architecture described as","confirmed",[MS,FBI])
E("artex","old-tools","does not add new techniques; runs","confirmed",[MS,NCSC])
E("artex","speed-minutes","can achieve, depending on defenses","confirmed",[MS])
E("artex","user-agents","ships default strings","confirmed",[MS])
E("artex","deepseek","FBI, citing Check Point and Zscaler, says these models dominate attacker-controlled instances","confirmed",[FBI,CP,ZS])
E("artex","behavioral","durable detection signal","confirmed",[MS,FBI,RL])
E("artex","scopeweaver","public community fork of","confirmed",[SW,FBI,MS])
E("artex","artex-pro","commercial version offered after a claim of ownership","claimed",[MS,FBI])
E("threatbook","artex","claimed ownership of","claimed",[MS])
E("threatbook","artex-pro","Microsoft says it began offering","claimed",[MS])
E("artex","docker-backdoor","copycat image circulated after the original repo vanished","confirmed",[BB])
E("docker-backdoor","dockerhub","distributed on","confirmed",[BB])
E("docker-backdoor","docker-7946","pull and console counts from","confirmed",[BB])
E("docker-backdoor","evt-docker","disclosed and removed","confirmed",[BB,CP])

for a in ("storm-0940","storm-3358","onyx-sleet","pearl-sleet","crystal-typhoon","salt-typhoon"):
    E(a,"artex","Microsoft reports integrating ARTEX into tooling","confirmed",[MS])
E("storm-0940","under-3h","multiple ARTEX-driven intrusions","confirmed",[MS,MS21,FBI])
E("storm-0940","burst-signins","one campaign produced","confirmed",[MS])
E("storm-0940","keyvault-5min","Microsoft describes this case in the same reporting","confirmed",[MS])
E("storm-0940","cw-campaign","Microsoft attributes this supply-chain case to","confirmed",[MS21,FBI])
E("keyvault-5min","keyvault","reached","confirmed",[MS])
E("vapor-panda","artex","CrowdStrike reports use of","confirmed",[CS_VP])
E("vapor-panda","vapor-campaign","CrowdStrike links the controller to","confirmed",[CS_VP])
E("vapor-panda","evt-vapor","activity CrowdStrike dates to","confirmed",[CS_VP])
E("vapor-campaign","vapor-200","CrowdStrike's targeting and confirmation figures","confirmed",[CS_VP])
E("sk-unattributed","artex","CrowdStrike reports use of","confirmed",[CS_SK])
E("sk-unattributed","sk-campaign","CrowdStrike describes this actor in","confirmed",[CS_SK])

E("sk-campaign","finance","targeted, according to CrowdStrike and Zscaler","confirmed",[CS_SK,ZS])
E("sk-campaign","ppl-67000","FBI repeats a Zscaler figure for","claimed",[ZS,FBI])
E("ppl-67000","src-zs","originates with","confirmed",[ZS])
E("ppl-67000","src-fbi","repeats the Zscaler figure","confirmed",[FBI])
E("ppl-67000","src-cs","CrowdStrike does not state 67,000 and leaves org counts unconfirmed","disputed",[CS_SK,FBI])
E("cw-campaign","connectwise","Microsoft describes a supply-chain attack involving","confirmed",[MS21,FBI])
E("cw-campaign","m365","attempted sign-ins to downstream tenants","confirmed",[MS21,FBI])
E("cw-campaign","attempts-2250","Microsoft's attempted-sign-in count, not confirmed breaches","confirmed",[MS21,FBI])
E("crypto-campaign","artex","Check Point describes agents running this campaign in","confirmed",[CP])
E("crypto-campaign","src-cp","reported by","confirmed",[CP])

E("evt-divd","zammad","breach began through, according to DIVD","confirmed",[DIVD,HACKED,MERLON])
E("evt-divd","cve-489","DIVD says this zero-day was used","confirmed",[DIVD,HACKED,MERLON])
E("evt-divd","cve-490","DIVD says this zero-day was used","confirmed",[DIVD,HACKED,MERLON])
E("cve-489","zammad","vulnerability in","confirmed",[DIVD,HACKED])
E("cve-490","zammad","vulnerability in","confirmed",[DIVD,HACKED])
E("evt-divd","artex","forensic report says likely / possible use; not a confirmed attribution","claimed",[MERLON,HACKED,DIVD])
E("evt-divd","divd-counts","earlier public figures disagree with the final report","disputed",[HACKED,DIVD,MERLON])
E("evt-divd","cookie-13s","summary wording disagrees with the forensic timeline","disputed",[HACKED,MERLON])
E("evt-divd","src-divd","DIVD's own case","confirmed",[DIVD,HACKED,FULL])
E("evt-divd","src-merlon","forensic report","confirmed",[MERLON,FULL])
E("src-merlon","src-nviso","DIVD says they reconstructed the attack together","confirmed",[FULL,MERLON])
E("evt-divd-name","artex","Oct 31 update named ARTEX; later pages are more cautious","claimed",[HACKED,DIVD,MERLON])

E("evt-jul","artex","Microsoft and the FBI date publication to","confirmed",[MS,FBI])
E("evt-aug","artex","FBI dates malicious use to at least","confirmed",[FBI])
E("evt-aug","fbi-sectors","FBI lists sectors of use from this period","confirmed",[FBI])
E("finance","fbi-sectors","finance is also on the FBI's sector list","confirmed",[FBI])
E("evt-repo","artex","original repository taken down","confirmed",[FBI,MS,BB])
E("evt-repo","src-cp","Check Point's own sections disagree (Oct 8 vs Sept 8)","disputed",[CP,FBI,MS])
E("user-agents","src-ncsc","lab test: OPSEC instructions stripped ARTEX from the user agent","confirmed",[NCSC])
E("old-tools","src-ncsc","lab tests on DVWA and GitLab CE support the old techniques, new speed point","confirmed",[NCSC,NCSCPDF])

E("exposed-count","artex","public console counts, methods and dates differ","disputed",[CP,FBI,BB,CEN,RL])
E("exposed-count","src-cp","more than 1,800 in key points; 1,608 live and 2,557 total in the body","disputed",[CP])
E("exposed-count","src-fbi","over 1,600","disputed",[FBI])
E("exposed-count","src-bb","1,645 hosts on Nov 4","disputed",[BB])
E("exposed-count","src-cen","1,465 hosts on Nov 4; about 815 after collapsing identical hosting","disputed",[CEN])
E("exposed-count","src-rl","969 live, by favicon hash","disputed",[RL])

E("src-swiss","artex","named as an example of internet-reachable agent tools; the notice does not say which tool was used in the Swiss cases","claimed",[SWISS])
E("src-swiss","evt-wave","published during","confirmed",[SWISS])
E("src-ms","evt-wave","published during","confirmed",[MS])
E("src-divd","evt-wave","forensic report published during","confirmed",[MERLON,FULL])
E("src-ncsc","evt-wave","published during","confirmed",[NCSC])
E("src-fbi","evt-fbi","issued","confirmed",[FBI])
E("src-cp","crypto-campaign","documented","confirmed",[CP])
E("src-cs","sk-campaign","documented, without naming a group","confirmed",[CS_SK])
E("src-cs","vapor-campaign","documented","confirmed",[CS_VP])
E("src-zs","sk-campaign","documented","confirmed",[ZS])
E("src-ms","cw-campaign","documented","confirmed",[MS21,MS])
E("src-fbi","cw-campaign","cites Microsoft's attempted-sign-in figure","confirmed",[FBI,MS21])
E("src-fbi","sk-campaign","cites industry reporting, including the 67,000 figure","claimed",[FBI,ZS])

for sid,src in [
    ("src-cp",CP),("src-ms",MS),("src-fbi",FBI),("src-divd",DIVD),
    ("src-ncsc",NCSC),("src-cs",CS_SK),("src-zs",ZS),("src-bb",BB),
    ("src-rl",RL),("src-cen",CEN),("src-merlon",MERLON)
]:
    if not any(e["s"]==sid and e["t"]=="artex" for e in edges):
        E(sid,"artex","published a report or advisory that names","confirmed",[src])

E("artex","sk-campaign","CrowdStrike and Zscaler describe ARTEX use in","confirmed",[CS_SK,ZS])
E("artex","cw-campaign","Microsoft describes ARTEX use in","confirmed",[MS21,MS,FBI])
E("artex","vapor-campaign","CrowdStrike describes ARTEX use in","confirmed",[CS_VP])
E("under-3h","cw-campaign","under-three-hour figure is from multiple Storm-0940 intrusions, including this reporting","confirmed",[MS,MS21])

types={
  "tool":"Tool / variant",
  "actor":"Threat actor / cluster",
  "claimed_owner":"Claimed owner",
  "technique":"Technique / capability",
  "cve":"CVE",
  "product":"Product / platform",
  "sector":"Sector",
  "campaign":"Campaign",
  "count":"Figure (read the label)",
  "event":"Event",
  "source":"Reporting source",
}

deg=Counter()
for e in edges:
    deg[e["s"]]+=1; deg[e["t"]]+=1
ids={n["id"] for n in nodes}
missing=[e for e in edges if e["s"] not in ids or e["t"] not in ids]
assert not missing, missing
assert not [e for e in edges if e["s"]==e["t"]]
for n in nodes:
    n["degree"]=deg[n["id"]]
    n["docs"]=n["degree"]+len(n["sources"])

out={
  "generated":"2026-11-28",
  "title":"ARTEX entity graph",
  "types":types,
  "nodes":nodes,
  "edges":edges,
  "confidence":{
    "confirmed":"The cited source states this as its own finding or description.",
    "claimed":"The cited source reports a claim, a likely or possible finding, or repeats another source.",
    "disputed":"Cited sources disagree, or a later official figure replaced an earlier one."
  }
}
path="/workspace/site-clean/artex-graph/graph-public.json"
json.dump(out,open(path,"w"),indent=1,ensure_ascii=False)
print("nodes",len(nodes),"edges",len(edges))
print(Counter(n["type"] for n in nodes))
print(Counter(e["confidence"] for e in edges))
for n in sorted(nodes,key=lambda x:-x["degree"])[:12]:
    print(f"  {n['degree']:2d}  {n['label']} ({n['type']})")
