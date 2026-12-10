#!/usr/bin/env python3
"""Refresh public Steam libraries for the members in data/members.json."""
import json
import os
import time
import urllib.parse
import urllib.request
import urllib.error
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MEMBERS_PATH = ROOT / "data" / "members.json"
GAMES_PATH = ROOT / "data" / "games.json"
API_KEY = os.environ.get("STEAM_API_KEY", "").strip()
API = "https://api.steampowered.com"

def steam_get(interface, method, params):
    query = urllib.parse.urlencode({"key": API_KEY, **params})
    url = f"{API}/{interface}/{method}/v1/?{query}"
    request = urllib.request.Request(url, headers={"User-Agent": "FaweanTreasury/1.0"})
    with urllib.request.urlopen(request, timeout=30) as response:
        return json.loads(response.read().decode("utf-8"))

def fetch_member(member):
    steamid = member["steamid64"]
    owned = steam_get("IPlayerService", "GetOwnedGames", {
        "steamid": steamid,
        "include_appinfo": "1",
        "include_played_free_games": "1",
    }).get("response", {})
    # Steam omits the games field for private profiles and for accounts with no visible games.
    if "games" not in owned:
        return None, ""
    games = owned.get("games") or []
    # Avatar lookup is intentionally omitted: owned-game sync must not fail
    # because a profile-summary response has an unexpected shape.
    avatar = member.get("avatar", "")
    normalized = [{
        "appid": int(game["appid"]),
        "name": game.get("name") or f"App {game['appid']}",
        "playtime_forever": int(game.get("playtime_forever", 0)),
    } for game in games]
    return normalized, avatar

def main():
    if not API_KEY:
        raise SystemExit("STEAM_API_KEY secret is missing.")
    data = json.loads(MEMBERS_PATH.read_text(encoding="utf-8"))
    libraries = {}
    catalogue = {}
    for member in data.get("members", []):
        member_id = member["id"]
        steamid = str(member.get("steamid64", "")).strip()
        if not steamid.isdigit() or len(steamid) != 17:
            member["status"] = "error"
            member["game_count"] = 0
            print(f"Invalid SteamID64 for {member.get('name', member_id)}")
            continue
        try:
            games, avatar = fetch_member(member)
            if games is None:
                member["status"] = "private"
                member["game_count"] = 0
                libraries[member_id] = {
                    "status": "private",
                    "last_updated": datetime.now(timezone.utc).isoformat(),
                    "games": [],
                }
                print(f"{member['name']}: game details are private or unavailable")
            else:
                member["status"] = "available"
                member["game_count"] = len(games)
                if avatar:
                    member["avatar"] = avatar
                libraries[member_id] = {
                    "status": "available",
                    "last_updated": datetime.now(timezone.utc).isoformat(),
                    "games": games,
                }
                for game in games:
                    appid = str(game["appid"])
                    catalogue[appid] = {"appid": game["appid"], "name": game["name"]}
                print(f"{member['name']}: fetched {len(games)} games")
        except urllib.error.HTTPError as error:
            member["status"] = "error"
            member["game_count"] = 0
            libraries[member_id] = {
                "status": "error",
                "last_updated": datetime.now(timezone.utc).isoformat(),
                "games": [],
            }
            print(f"{member['name']}: Steam API returned HTTP {error.code}")
        except Exception as error:
            member["status"] = "error"
            member["game_count"] = 0
            libraries[member_id] = {
                "status": "error",
                "last_updated": datetime.now(timezone.utc).isoformat(),
                "games": [],
            }
            print(f"{member['name']}: {type(error).__name__}: {error!r}")
        time.sleep(1)
    data["libraries"] = libraries
    MEMBERS_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    all_games = []
    owners_by_app = {}
    for member in data.get("members", []):
        lib = libraries.get(member["id"], {})
        if lib.get("status") != "available":
            continue
        for game in lib.get("games", []):
            owners_by_app.setdefault(str(game["appid"]), []).append(member["name"])
    for appid, owners in owners_by_app.items():
        all_games.append({
            "appid": int(appid),
            "name": catalogue[appid]["name"],
            "owner_count": len(owners),
            "owners": owners,
        })
    all_games.sort(key=lambda game: (-game["owner_count"], game["name"].lower()))
    GAMES_PATH.write_text(json.dumps({
        "updated_at": datetime.now(timezone.utc).isoformat(),
        "games": all_games,
    }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Registry refreshed: {len(all_games)} unique games.")

if __name__ == "__main__":
    main()
