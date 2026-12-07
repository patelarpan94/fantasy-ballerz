"""The NBA schedule built into the app came with Arp's week board, made before the
NBA filled its Cup dates (early December). sched_fix.json holds every day where ESPN's
real schedule differs; both builds apply it. The app also pulls the next two weeks
from ESPN at run time (nba.sch), so later changes heal themselves.

    python3 tools/sched_fix.py fetch     # rebuild src/sched_fix.json from ESPN's scoreboard
"""
import json, os, sys, datetime, subprocess, concurrent.futures as cf
from zoneinfo import ZoneInfo
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FIX = os.path.join(ROOT, "src", "sched_fix.json")
DAY1, LAST = datetime.date(2026, 10, 20), 160
ESPN = "https://site.api.espn.com/apis/site/v2/sports/basketball/nba/scoreboard?dates="

def parse(S):
    """team -> {sp: (opp, home, min)} from the week board's "sp.OPP.home.min;..." strings"""
    out = {}
    for t, s in S.items():
        d = out.setdefault(t, {})
        for g in (s.split(";") if s else []):
            sp, o, hm, m = g.split(".")
            d[int(sp)] = (o, hm, m)
    return out

def dump(P):
    return {t: ";".join(f"{sp}.{o}.{hm}.{m}" for sp, (o, hm, m) in sorted(d.items())) for t, d in P.items()}

def apply(S):
    """S with every day in sched_fix.json replaced by ESPN's games ("HOME.AWAY.min;...")"""
    if not os.path.exists(FIX): return S
    P = parse(S)
    for sp, day in json.load(open(FIX)).items():
        sp = int(sp)
        for d in P.values(): d.pop(sp, None)
        for g in (day.split(";") if day else []):
            h, a, m = g.split(".")
            P.setdefault(h, {})[sp] = (a, "1", m); P.setdefault(a, {})[sp] = (h, "0", m)
    return dump(P)

def espn_day(sp):
    d = DAY1 + datetime.timedelta(sp - 1)
    j = json.loads(subprocess.run(["curl", "-sf", f"{ESPN}{d:%Y%m%d}&limit=50"], capture_output=True, check=True).stdout)
    gs = []
    for ev in j.get("events", []):
        c = ev["competitions"][0]
        if (c.get("type") or {}).get("abbreviation") == "CC": continue          # the Cup final doesn't count
        if ((c.get("status") or {}).get("type") or {}).get("name") == "STATUS_POSTPONED": continue
        tm = {x["homeAway"]: x["team"]["abbreviation"] for x in c["competitors"]}
        if "TBD" in tm.values(): continue
        t = datetime.datetime.fromisoformat(ev["date"].replace("Z", "+00:00")).astimezone(ZoneInfo("America/New_York"))
        gs.append(f"{tm['home']}.{tm['away']}.{t.hour * 60 + t.minute}")
    return ";".join(gs)

if __name__ == "__main__" and sys.argv[1:] == ["fetch"]:
    b = open(os.path.join(ROOT, "src", "baseline-week-board.html"), encoding="utf-8").read().split("\n")
    P = parse(json.loads(b[490][len("const DATA="):].rstrip(";"))["S"])
    with cf.ThreadPoolExecutor(8) as ex: days = dict(zip(range(1, LAST + 1), ex.map(espn_day, range(1, LAST + 1))))
    fix = {}
    for sp, day in days.items():
        want = {}
        for g in (day.split(";") if day else []):
            h, a, m = g.split("."); want[h] = (a, "1"); want[a] = (h, "0")
        have = {t: d[sp][:2] for t, d in P.items() if sp in d}
        if want != have: fix[str(sp)] = day
    json.dump(fix, open(FIX, "w"), indent=0)
    print("days fixed:", sorted(map(int, fix)))
