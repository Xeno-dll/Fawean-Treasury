#!/usr/bin/env python3
<<<<<<< HEAD
"""Fetch public Steam libraries listed in registry/members.json and write site/data/*.json.
Requires env STEAM_API_KEY. The key is never written to any output file or log."""
import json, os, re, sys, time, pathlib, datetime as dt
import requests

ROOT = pathlib.Path(__file__).resolve().parent.parent
REG, OUT = ROOT/"registry/members.json", ROOT/"site/data"
LIBS, CACHE = OUT/"libraries", ROOT/"cache/appdetails.json"
KEY = os.environ.get("STEAM_API_KEY", "").strip()
MAX_DETAILS = int(os.environ.get("MAX_DETAILS_PER_RUN", "150"))
DETAIL_TTL = 30 * 86400
API = "https://api.steampowered.com"
NOW = dt.datetime.now(dt.timezone.utc)
S = requests.Session(); S.headers["User-Agent"] = "FaweanTreasury/1.0"

def rj(p, default):
    try: return json.loads(pathlib.Path(p).read_text("utf-8"))
    except (OSError, ValueError): return default
def wj(p, d):
    p = pathlib.Path(p); p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp"); tmp.write_text(json.dumps(d, ensure_ascii=False, indent=1), "utf-8"); tmp.replace(p)

def get(url, params=None, tries=4):
    """GET with retries/backoff. Exceptions are re-raised WITHOUT the URL (it contains the key)."""
    for i in range(tries):
        try:
            r = S.get(url, params=params, timeout=25)
            if r.status_code in (429, 500, 502, 503, 504): raise RuntimeError(f"HTTP {r.status_code}")
            if r.status_code in (401, 403): raise PermissionError(f"HTTP {r.status_code} (check STEAM_API_KEY)")
            r.raise_for_status(); return r.json()
        except PermissionError: raise
        except Exception as e:
            if i == tries - 1: raise RuntimeError(type(e).__name__) from None
            time.sleep(3 * 2 ** i)

def fetch_library(sid):
    """Returns (status, profile, games). status: available|private|error."""
    pl = get(f"{API}/ISteamUser/GetPlayerSummaries/v2/", {"key": KEY, "steamids": sid})["response"]["players"]
    if not pl: raise RuntimeError("player not found")
    p = pl[0]
    prof = {"avatar": p.get("avatarfull", ""), "profile_url": p.get("profileurl", "")}
    if p.get("communityvisibilitystate") != 3: return "private", prof, []
    r = get(f"{API}/IPlayerService/GetOwnedGames/v1/", {"key": KEY, "steamid": sid, "include_appinfo": 1, "include_played_free_games": 1})["response"]
    if "games" in r: return "available", prof, [{"id": g["appid"], "name": g.get("name") or f"App {g['appid']}"} for g in r["games"]]
    if r.get("game_count") == 0: return "available", prof, []
    return "private", prof, []   # empty response = game details hidden

def main():
    if not KEY: sys.exit("STEAM_API_KEY is not set.")
    members = rj(REG, {}).get("members", [])
    prev = {m["slug"]: m for m in rj(OUT/"members.json", {}).get("members", [])}
    pubm, libs = [], {}
    for m in members:
        slug = re.sub(r"[^a-z0-9]+", "-", m["username"].lower()).strip("-")
        old = prev.get(slug, {})
        e = {"slug": slug, "username": m["username"], "steamid64": m["steamid64"], "registered": m.get("registered", ""),
             "avatar": m.get("avatar") or old.get("avatar", ""), "profile_url": old.get("profile_url") or f"https://steamcommunity.com/profiles/{m['steamid64']}",
             "status": "pending", "game_count": 0, "updated": old.get("updated", "")}
        if m.get("library_visibility", "public") != "public":
            e["status"] = "private"; wj(LIBS/f"{slug}.json", {"games": []})
        else:
            try:
                st, prof, games = fetch_library(m["steamid64"])
                e["status"] = st; e["updated"] = NOW.isoformat(timespec="seconds")
                if prof["avatar"] and not m.get("avatar"): e["avatar"] = prof["avatar"]
                e["profile_url"] = prof["profile_url"] or e["profile_url"]
                if st == "available":
                    if not games and old.get("game_count"):   # suspicious empty result: keep old data
                        raise RuntimeError("empty library while previous data exists")
                    wj(LIBS/f"{slug}.json", {"games": games})
                else: wj(LIBS/f"{slug}.json", {"games": []})   # private: do not retain data
            except Exception as ex:
                print(f"[error] {m['username']}: {ex}"); e["status"] = "error" if old else "error"
            time.sleep(0.5)
        g = rj(LIBS/f"{slug}.json", {}).get("games", [])
        e["game_count"] = len(g) if e["status"] == "available" else 0
        if e["status"] == "available": libs[slug] = g
        pubm.append(e)
    # catalogue (only available libraries)
    old_games = {g["id"]: g for g in rj(OUT/"games.json", {}).get("games", [])}
    cache = rj(CACHE, {}); cat = {}
    for slug, gl in libs.items():
        for g in gl:
            c = cat.setdefault(g["id"], {"id": g["id"], "name": g["name"], "owners": []}); c["owners"].append(slug)
    fetched = 0
    for gid in sorted(cat):
        d = cache.get(str(gid))
        if (not d or "price" not in d or time.time() - d.get("ts", 0) > DETAIL_TTL) and fetched < MAX_DETAILS:
            fetched += 1
            try:
                j = get("https://store.steampowered.com/api/appdetails", {"appids": gid, "l": "english", "cc": "us"}).get(str(gid), {})
                dd = j.get("data", {}) if j.get("success") else {}
                po = dd.get("price_overview"); price = po["final"] if po else (0 if dd.get("is_free") else None)
                cache[str(gid)] = {"publishers": dd.get("publishers", []), "genres": [x["description"] for x in dd.get("genres", [])], "price": price, "ts": time.time()}
            except Exception as ex: print(f"[detail] {gid}: {ex}")
            time.sleep(1.6)   # Store API is rate limited (~200 req / 5 min)
        d = cache.get(str(gid), {})
        cat[gid].update(price=d.get("price"), publishers=d.get("publishers", []), genres=d.get("genres", []),
                        first_seen=old_games.get(gid, {}).get("first_seen") or NOW.date().isoformat())
    wj(CACHE, cache)
    wj(OUT/"games.json", {"generated": NOW.isoformat(timespec="seconds"), "games": sorted(cat.values(), key=lambda x: x["name"].lower())})
    wj(OUT/"members.json", {"sample": False, "generated": NOW.isoformat(timespec="seconds"), "members": pubm})
    print(f"Done: {len(pubm)} members, {len(cat)} games, {fetched} detail lookups.")
if __name__ == "__main__": main()
=======
"""Fetch public Steam libraries and regenerate static site JSON data."""
from __future__ import annotations
import json, os, sys, time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError

ROOT = Path(__file__).resolve().parents[1]
MEMBERS_FILE = ROOT / "data" / "members.json"
GAMES_FILE = ROOT / "data" / "games.json"
API_KEY = os.environ.get("STEAM_API_KEY", "").strip()
BASE = "https://api.steampowered.com/IPlayerService/GetOwnedGames/v1/"

def read_json(path, default):
    try:
        with path.open(encoding="utf-8") as f: return json.load(f)
    except (FileNotFoundError, json.JSONDecodeError): return default

def atomic_write(path, payload):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.replace(path)

def fetch_owned_games(steamid):
    params = urlencode({"key": API_KEY, "steamid": steamid, "include_appinfo": 1, "include_played_free_games": 1})
    req = Request(BASE + "?" + params, headers={"User-Agent": "FaweanTreasury/1.0"})
    with urlopen(req, timeout=25) as response:
        body = json.loads(response.read().decode("utf-8"))
    return body.get("response", {})

def main():
    if not API_KEY:
        print("ERROR: STEAM_API_KEY environment variable is missing.", file=sys.stderr); return 2
    source = read_json(MEMBERS_FILE, {})
    members = source.get("members", [])
    if not isinstance(members, list):
        print("ERROR: data/members.json must contain a members array.", file=sys.stderr); return 2
    previous = source.get("libraries", {})
    public_members, libraries = [], {}
    for member in members:
        required = ("id", "name", "steamid64")
        if any(not member.get(k) for k in required):
            print(f"Skipping malformed member record: {member.get('id', '(unknown)')}"); continue
        mid, steamid = str(member["id"]), str(member["steamid64"])
        old = previous.get(mid, {})
        try:
            response = fetch_owned_games(steamid)
            games = response.get("games")
            if games is None:
                # Steam may omit games when the library is private or the account has no
                # eligible games. The API does not reliably distinguish those cases.
                status = "private"
                library = {"status": status, "last_updated": None, "games": []}
                print(f"{member['name']}: no visible games returned; marked private/empty.")
            else:
                normalized = []
                for g in games:
                    if not g.get("appid"): continue
                    normalized.append({
                        "appid": int(g["appid"]),
                        "name": str(g.get("name") or f"Steam App {g['appid']}"),
                        "playtime_forever": int(g.get("playtime_forever", 0))
                    })
                library = {"status": "available", "last_updated": datetime.now(timezone.utc).isoformat(),
                           "games": normalized}
                print(f"{member['name']}: retrieved {len(normalized)} games.")
        except (HTTPError, URLError, TimeoutError, json.JSONDecodeError, OSError, ValueError) as exc:
            print(f"{member['name']}: retrieval failed: {exc}", file=sys.stderr)
            # Preserve last known good library on transient errors; mark status error only
            # when there is no prior successful snapshot.
            if old.get("status") == "available" and old.get("games"):
                library = old
                library["refresh_warning"] = "Latest refresh failed; showing last successful snapshot."
            else:
                library = {"status": "error", "last_updated": None, "games": []}
        libraries[mid] = library
        public_members.append({
            "id": mid, "name": str(member["name"]), "steamid64": steamid,
            "avatar": str(member.get("avatar", "")),
            "registered": str(member.get("registered", "")),
            "status": library.get("status", "pending"),
            "game_count": len(library.get("games", [])) if library.get("status") == "available" else 0
        })
        time.sleep(0.25)  # modest pacing between Steam API requests

    # Preserve the public data schema; never copy admin notes into the generated site data.
    atomic_write(MEMBERS_FILE, {"members": public_members, "libraries": libraries,
                                "generated_at": datetime.now(timezone.utc).isoformat()})
    aggregate = {}
    names = {m["id"]: m["name"] for m in public_members}
    for mid, lib in libraries.items():
        if lib.get("status") != "available": continue
        for game in lib.get("games", []):
            appid = int(game["appid"])
            if appid not in aggregate: aggregate[appid] = {"appid": appid, "name": game["name"], "owners": []}
            aggregate[appid]["owners"].append(names.get(mid, mid))
    games = sorted([dict(g, owner_count=len(g["owners"])) for g in aggregate.values()],
                   key=lambda x: (-x["owner_count"], x["name"].casefold()))
    atomic_write(GAMES_FILE, {"games": games, "generated_at": datetime.now(timezone.utc).isoformat()})
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
>>>>>>> 1fd8e1e (Initial Commit)
