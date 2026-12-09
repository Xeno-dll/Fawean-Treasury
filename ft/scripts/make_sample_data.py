#!/usr/bin/env python3
"""Writes PLACEHOLDER data into site/data for local testing. Not real members or libraries."""
import json, random, pathlib
O = pathlib.Path(__file__).resolve().parent.parent/"site/data"; (O/"libraries").mkdir(parents=True, exist_ok=True)
G = [(730,"Counter-Strike 2","Valve"),(570,"Dota 2","Valve"),(620,"Portal 2","Valve"),(550,"Left 4 Dead 2","Valve"),(4000,"Garry's Mod","Valve"),
(292030,"The Witcher 3: Wild Hunt","CD PROJEKT RED"),(1091500,"Cyberpunk 2077","CD PROJEKT RED"),(105600,"Terraria","Re-Logic"),(413150,"Stardew Valley","ConcernedApe"),
(252490,"Rust","Facepunch Studios"),(346110,"ARK: Survival Evolved","Studio Wildcard"),(271590,"Grand Theft Auto V","Rockstar Games"),(1245620,"ELDEN RING","Bandai Namco"),
(367520,"Hollow Knight","Team Cherry"),(322330,"Don't Starve Together","Klei Entertainment"),(244850,"Space Engineers","Keen Software House"),(892970,"Valheim","Coffee Stain Publishing"),
(548430,"Deep Rock Galactic","Coffee Stain Publishing"),(1086940,"Baldur's Gate 3","Larian Studios"),(108600,"Project Zomboid","The Indie Stone"),(252950,"Rocket League","Psyonix"),(1172470,"Apex Legends","Electronic Arts")]
PRICE={730:0,570:0,620:999,550:999,4000:999,292030:3999,1091500:5999,105600:999,413150:1499,252490:3999,346110:4999,271590:2999,1245620:5999,367520:1499,322330:1499,244850:2499,892970:1999,548430:2999,1086940:5999,108600:1999,252950:0,1172470:0}
random.seed(7)
mem = [("Placeholder Alpha","available"),("Placeholder Bravo","available"),("Placeholder Charlie","available"),("Placeholder Delta","available"),("Placeholder Echo","private"),("Placeholder Foxtrot","pending")]
pm, owners = [], {g[0]: [] for g in G}
for i,(n,st) in enumerate(mem):
    slug = n.lower().replace(" ","-"); gl = random.sample(G, random.randint(8,18)) if st=="available" else []
    for g in gl: owners[g[0]].append(slug)
    (O/"libraries"/f"{slug}.json").write_text(json.dumps({"games":[{"id":g[0],"name":g[1]} for g in gl]}))
    pm.append({"slug":slug,"username":n,"steamid64":f"7656119000000000{i}","registered":"2026-01-01","avatar":"","profile_url":"https://steamcommunity.com/","status":st,"game_count":len(gl),"updated":"2026-01-01T00:00:00+00:00"})
games = [{"id":g[0],"name":g[1],"owners":owners[g[0]],"publishers":[g[2]],"genres":[],"first_seen":f"2026-01-{(k%28)+1:02d}","price":PRICE.get(g[0])} for k,g in enumerate(G) if owners[g[0]]]
(O/"members.json").write_text(json.dumps({"sample":True,"generated":"SAMPLE DATA","members":pm},indent=1))
(O/"games.json").write_text(json.dumps({"generated":"SAMPLE DATA","games":games},indent=1))
(O/"wishlist.json").write_text(json.dumps({"wishlist":[
 {"title":"It Takes Two","url":"https://store.steampowered.com/app/1426210","interested":["placeholder-alpha","placeholder-bravo"],"notes":"Strictly two-player co-op, so buyers need to pair up."},
 {"title":"Lethal Company","url":"https://store.steampowered.com/app/1966720","interested":["placeholder-charlie","placeholder-delta","placeholder-alpha"],"notes":"Three interested; worth waiting for a discount."},
 {"title":"Helldivers 2","url":"https://store.steampowered.com/app/553850","interested":["placeholder-delta"],"notes":"Needs a squad of four for the full experience."}]},indent=1))
