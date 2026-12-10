const DATA = {members:"data/members.json", games:"data/games.json", wishlist:"data/wishlist.json"};
const $ = (s,root=document)=>root.querySelector(s);
const esc = s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fmt = n=>Number(n||0).toLocaleString();
const cover = appid=>appid?`https://cdn.cloudflare.steamstatic.com/steam/apps/${encodeURIComponent(appid)}/header.jpg`:"";
const avatarFallback = name=>`https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=24272d&color=e8e8e8&size=96`;
async function getJSON(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw new Error(`Could not load ${path} (${r.status})`);return r.json();}
function shell(){
 const links=[["index.html","Overview"],["members.html","Members"],["games.html","Games"],["common-ground.html","Common Ground"],["statistics.html","Statistics"],["wishlist.html","Wishlist"]];
 const active=document.body.dataset.page;
 $("#site-header").innerHTML=`<header class="site-header"><div class="nav-wrap"><a class="brand" href="index.html"><span class="crest">♛</span><span><span class="brand-name">FAWEAN TREASURY</span><span class="brand-sub">IMPERIAL GAMING REGISTRY</span></span></a><button class="menu-toggle" id="menu-toggle" aria-label="Toggle navigation">MENU</button><nav class="nav-links" id="nav-links">${links.map(([u,n])=>`<a class="${(active==="overview"&&n==="Overview")||(active===n.toLowerCase().replace(" ","-"))?"active":""}" href="${u}">${n}</a>`).join("")}</nav></div></header>`;
 $("#site-footer").innerHTML=`<footer class="site-footer"><div class="footer-inner"><span>FAWEAN TREASURY · OFFICE OF THE TREASURY</span><span>Imperial Gaming Registry · Community project</span></div></footer>`;
 $("#menu-toggle")?.addEventListener("click",()=>$("#nav-links").classList.toggle("open"));
}
function statusLabel(status){const s=status||"pending";const labels={available:"Available",private:"Private",error:"Error",pending:"Pending","private_or_empty":"Private / empty"};return `<span class="status ${s==="available"?"available":s==="error"||s==="private"?"private":""}">${labels[s]||s}</span>`;}
function memberCard(m){return `<a class="member-card" href="member.html?id=${encodeURIComponent(m.id)}"><img class="avatar" loading="lazy" src="${esc(m.avatar||avatarFallback(m.name))}" onerror="this.src='${avatarFallback(m.name)}'" alt=""><span><span class="member-name">${esc(m.name)}</span><br><span class="member-meta">${fmt(m.game_count)} games · ${statusLabel(m.status)}</span></span></a>`;}
function gameCard(g,owners=true){return `<article class="game-card"><a href="${esc(g.store_url||`https://store.steampowered.com/app/${g.appid}/`)}" target="_blank" rel="noopener"><img class="game-cover" loading="lazy" src="${cover(g.appid)}" onerror="this.style.visibility='hidden';this.style.height='0'" alt="${esc(g.name)} cover"></a><div class="game-card-body"><a class="game-title" href="${esc(g.store_url||`https://store.steampowered.com/app/${g.appid}/`)}" target="_blank" rel="noopener">${esc(g.name)}</a><div class="game-meta">${fmt(g.owner_count??g.owners?.length??0)} FAW ${((g.owner_count??g.owners?.length??0)===1)?"member owns":"members own"} · App ${esc(g.appid)}</div>${owners&&g.owners?.length?`<div class="owner-list">${g.owners.map(esc).join(" · ")}</div>`:""}</div></article>`;}
function empty(msg){return `<div class="empty-state">${esc(msg)}</div>`;}
function stat(label,value){return `<div class="stat-card"><div class="stat-label">${esc(label)}</div><div class="stat-value">${fmt(value)}</div></div>`;}
function buildGames(members,libraries){
 const byId=new Map(members.map(m=>[m.id,m.name])), map=new Map();
 for(const [id,lib] of Object.entries(libraries)){if(lib.status!=="available")continue;for(const game of lib.games||[]){const key=String(game.appid);if(!map.has(key))map.set(key,{appid:game.appid,name:game.name,owners:[],publishers:[]});map.get(key).owners.push(byId.get(id)||id);}}
 return [...map.values()].map(g=>({...g,owner_count:g.owners.length})).sort((a,b)=>b.owner_count-a.owner_count||a.name.localeCompare(b.name));
}
async function loadBase(){const [membersData,wishlistData]=await Promise.all([getJSON(DATA.members),getJSON(DATA.wishlist)]);const members=membersData.members||[],libraries=membersData.libraries||{};return {members,libraries,games:buildGames(members,libraries),wishlist:wishlistData.items||[]};}
function renderOverview(d){
 const available=d.members.filter(m=>m.status==="available").length, records=d.games.reduce((n,g)=>n+(g.owner_count||0),0);
 $("#overview-stats").innerHTML=stat("Registered members",d.members.length)+stat("Unique games",d.games.length)+stat("Ownership records",records)+stat("Available libraries",available);
 $("#popular-games").innerHTML=d.games.slice(0,6).map(g=>gameCard(g)).join("")||empty("No game data has been published yet.");
 const recent=[...d.members].sort((a,b)=>(b.registered||"").localeCompare(a.registered||"")).slice(0,3);
 $("#recent-members").innerHTML=recent.map(memberCard).join("")||empty("No members registered yet.");
}
function renderMembers(d){
 const draw=()=>{let arr=[...d.members],q=$("#member-search").value.toLowerCase();arr=arr.filter(m=>m.name.toLowerCase().includes(q));if($("#member-sort").value==="games")arr.sort((a,b)=>b.game_count-a.game_count);else arr.sort((a,b)=>a.name.localeCompare(b.name));$("#members-list").innerHTML=arr.map(memberCard).join("")||empty("No matching members.");};
 $("#member-search").addEventListener("input",draw);$("#member-sort").addEventListener("change",draw);draw();
}
function renderGames(d){
 const draw=()=>{let arr=[...d.games],q=$("#game-search").value.toLowerCase();arr=arr.filter(g=>g.name.toLowerCase().includes(q));if($("#game-sort").value==="name")arr.sort((a,b)=>a.name.localeCompare(b.name));else arr.sort((a,b)=>b.owner_count-a.owner_count||a.name.localeCompare(b.name));$("#games-list").innerHTML=arr.map(g=>gameCard(g)).join("")||empty("No matching games.");};
 $("#game-search").addEventListener("input",draw);$("#game-sort").addEventListener("change",draw);draw();
}
function renderCommon(d){
 const available=d.members.filter(m=>m.status==="available"), picker=$("#member-picker");
 $("#availability-note").textContent=`${available.length} of ${d.members.length} registered libraries are available. Private, empty or unavailable libraries are excluded.`;
 picker.innerHTML=available.map(m=>`<label class="picker-item"><input type="checkbox" value="${esc(m.id)}" checked><span>${esc(m.name)} <span class="muted">(${fmt(m.game_count)})</span></span></label>`).join("")||empty("No available libraries to compare.");
 $("#select-all").addEventListener("click",()=>picker.querySelectorAll("input").forEach(x=>x.checked=true));
 const update=()=>{
  const ids=[...picker.querySelectorAll("input:checked")].map(x=>x.value), mode=$("#common-mode").value;
  $("#selection-count").textContent=`${ids.length} selected`;
  const counts=new Map();
  ids.forEach(id=>(d.libraries[id]?.games||[]).forEach(g=>{const k=String(g.appid);if(!counts.has(k))counts.set(k,{...g,owners:[]});counts.get(k).owners.push(d.members.find(m=>m.id===id)?.name||id);}));
  let results=[...counts.values()];
  if(mode==="all")results=ids.length?results.filter(g=>g.owners.length===ids.length):[];
  if(mode==="two")results=results.filter(g=>g.owners.length>=2);
  if(mode==="one")results=results.filter(g=>g.owners.length===1);
  results.sort((a,b)=>b.owners.length-a.owners.length||a.name.localeCompare(b.name));
  $("#common-title").textContent=mode==="all"?"Games owned by everyone":mode==="two"?"Games owned by at least two":"Games owned by exactly one";
  $("#common-total").textContent=fmt(results.length);
  $("#common-results").innerHTML=results.map(g=>gameCard({...g,owner_count:g.owners.length})).join("")||empty(ids.length?"No games match this selection.":"Select at least one available member.");
 };
 picker.addEventListener("change",update);$("#common-mode").addEventListener("change",update);update();
}
function renderStats(d){
 const records=d.games.reduce((n,g)=>n+g.owner_count,0),avg=d.members.filter(m=>m.status==="available").length?Math.round(records/d.members.filter(m=>m.status==="available").length):0;
 $("#statistics-summary").innerHTML=stat("Registered members",d.members.length)+stat("Unique games",d.games.length)+stat("Ownership records",records)+stat("Average library size",avg);
 const bars=(items,labelFn,valueFn)=>{const max=Math.max(1,...items.map(valueFn));return items.slice(0,10).map(x=>`<div class="bar-row"><div class="bar-label"><span>${esc(labelFn(x))}</span><strong>${fmt(valueFn(x))}</strong></div><div class="bar-track"><div class="bar-fill" style="width:${Math.max(2,valueFn(x)/max*100)}%"></div></div></div>`).join("")||empty("No data available.");};
 $("#stats-games").innerHTML=bars(d.games,g=>g.name,g=>g.owner_count);
 $("#stats-members").innerHTML=bars([...d.members].sort((a,b)=>b.game_count-a.game_count),m=>m.name,m=>m.game_count);
 $("#stats-publishers").innerHTML=`<span class="muted small">Publisher metadata is not currently collected by the Steam owned-games endpoint. Publisher charts can be added later using a separate metadata source.</span>`;
}
function renderWishlist(d){$("#wishlist-list").innerHTML=d.wishlist.map(w=>`<article class="wishlist-card"><p class="eyebrow">IMPERIAL WISHLIST</p><h3>${esc(w.title)}</h3><p class="muted small">${esc(w.notes||"No additional notes.")}</p><div class="owner-list">Interested: ${(w.interested||[]).map(esc).join(" · ")||"Not specified"}</div><p><a class="text-link" href="${esc(w.store_url)}" target="_blank" rel="noopener">View on Steam →</a></p></article>`).join("")||empty("The Imperial Wishlist is currently empty.");}
function renderMember(d){
 const id=new URLSearchParams(location.search).get("id"),m=d.members.find(x=>x.id===id),lib=d.libraries[id];
 if(!m){$("#member-profile").innerHTML=empty("Member not found. Return to the member registry.");return;}
 $("#member-profile").innerHTML=`<div class="profile-head"><img class="avatar" src="${esc(m.avatar||avatarFallback(m.name))}" onerror="this.src='${avatarFallback(m.name)}'" alt=""><div><p class="eyebrow">REGISTERED CITIZEN</p><h2>${esc(m.name)}</h2><div class="member-meta">${statusLabel(m.status)} · ${fmt(m.game_count)} games</div><p><a class="text-link" href="https://steamcommunity.com/profiles/${encodeURIComponent(m.steamid64)}" target="_blank" rel="noopener">Steam profile →</a></p></div></div>`;
 if(!lib||lib.status!=="available"){$("#library-games").innerHTML=empty("This member's library is not publicly available. No game ownership data is displayed.");return;}
 const draw=()=>{let games=[...(lib.games||[])],q=$("#library-search").value.toLowerCase();games=games.filter(g=>g.name.toLowerCase().includes(q));if($("#library-sort").value==="playtime")games.sort((a,b)=>(b.playtime_forever||0)-(a.playtime_forever||0));else games.sort((a,b)=>a.name.localeCompare(b.name));$("#library-games").innerHTML=games.map(g=>gameCard({...g,owner_count:1,owners:[],store_url:`https://store.steampowered.com/app/${g.appid}/`},false)+`<div class="game-meta">${Math.round((g.playtime_forever||0)/60)} hours played</div>`).join("")||empty("No games found.");};
 $("#library-search").addEventListener("input",draw);$("#library-sort").addEventListener("change",draw);draw();
}
async function main(){
 shell();try{const d=await loadBase();const page=document.body.dataset.page;
 ({overview:()=>renderOverview(d),members:()=>renderMembers(d),games:()=>renderGames(d),"common-ground":()=>renderCommon(d),statistics:()=>renderStats(d),wishlist:()=>renderWishlist(d),member:()=>renderMember(d)}[page]||(()=>{}))();
 }catch(e){const main=$("main");if(main)main.insertAdjacentHTML("afterbegin",`<div class="error-note">Treasury data could not be loaded. Check that the JSON files exist and are valid. <span>${esc(e.message)}</span></div>`);console.error(e);}
}
document.addEventListener("DOMContentLoaded",main);
