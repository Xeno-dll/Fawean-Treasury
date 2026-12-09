'use strict';
const $=(s,r=document)=>r.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FB="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 460 215"><rect width="460" height="215" fill="#192538"/><path fill="#D8B56A" opacity=".5" d="M190 140l-8-40 20 16 28-34 28 34 20-16-8 40z"/></svg>');
const IMG=`onerror="this.onerror=null;this.src=FB"`;
const cover=id=>`https://cdn.akamai.steamstatic.com/steam/apps/${id}/header.jpg`;
const store=id=>`https://store.steampowered.com/app/${id}`;
const qs=new URLSearchParams(location.search);
const fmt=c=>'$'+(c/100).toLocaleString(undefined,{minimumFractionDigits:2,maximumFractionDigits:2});
const pl=(n,w)=>`${n} ${w}${n==1?'':'s'}`;
const badge=s=>`<span class="badge ${esc(s)}">${esc(s)}</span>`;
async function J(u){const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw new Error(`${u}: HTTP ${r.status}`);return r.json();}
let M=[],G=[],name={},own={},sample=false,gen='';
async function load(){
  const [m,g]=await Promise.all([J('data/members.json'),J('data/games.json')]);
  M=m.members||[];G=g.games||[];sample=!!m.sample;gen=m.generated||'';
  name=Object.fromEntries(M.map(x=>[x.slug,x.username]));own={};M.forEach(x=>own[x.slug]=[]);
  G.forEach(x=>x.owners.forEach(o=>own[o]&&own[o].push(x)));
}
const avail=m=>m.status==='available';
const gameCard=(g,owners=true)=>`<article class="card"><img class="cv" loading="lazy" src="${cover(g.id)}" alt="" ${IMG}><div class="b"><h3>${esc(g.name)}</h3>${owners?`<p class="m">${pl(g.owners.length,'member')}</p><p class="own">${g.owners.map(o=>esc(name[o]||o)).join(', ')}</p>`:''}<a href="${store(g.id)}" target="_blank" rel="noopener">Steam Store ↗</a></div></article>`;
function paged(el,list,render,size=48,cls='grid'){
  let n=0;el.innerHTML=`<div class="${cls}"></div><div class="center"></div>`;const box=el.firstChild,more=el.lastChild;
  if(!list.length){box.outerHTML='<p class="note">Nothing found.</p>';return;}
  const step=()=>{box.insertAdjacentHTML('beforeend',list.slice(n,n+size).map(render).join(''));n+=size;
    more.innerHTML=n<list.length?`<button>Show more (${list.length-n} remaining)</button>`:'';if(n<list.length)more.firstChild.onclick=step;};step();
}
const bars=(rows,max=Math.max(1,...rows.map(r=>r[1])))=>rows.map(([l,v])=>`<div class="bar"><span title="${esc(l)}">${esc(l)}</span><span><i style="width:${Math.max(2,v/max*100)}%"></i></span><em>${v}</em></div>`).join('')||'<p class="note">No data.</p>';
function chrome(){
  const nav=[['index','Dashboard',''],['members','Members','members.html'],['games','Games','games.html'],['common-ground','Common Ground','common-ground.html'],['statistics','Statistics','statistics.html'],['wishlist','Wishlist','wishlist.html']];
  const pg=document.body.dataset.page;
  $('#chrome-top').innerHTML=`<header><div class="wrap top"><a class="brand" href="index.html"><img src="assets/images/crown.svg" alt=""><span><b>FAWEAN TREASURY</b><small>IMPERIAL GAMING REGISTRY</small></span></a><nav>${nav.map(([k,t,h])=>`<a href="${h||'index.html'}" class="${k==pg||(pg=='member'&&k=='members')?'on':''}">${t}</a>`).join('')}</nav></div></header>`;
  $('#chrome-bottom').innerHTML=`<footer>Fawean Treasury · Steam library records kept by the Fawean Empire (FAW). Only libraries their owners have made public are included.</footer>`;
}
const P={};
P.index=el=>{
  const a=M.filter(avail),recs=G.reduce((x,g)=>x+g.owners.length,0);
  const pr=G.filter(g=>typeof g.price==='number'),val=pr.reduce((x,g)=>x+g.price,0),all=pr.reduce((x,g)=>x+g.price*g.owners.length,0);
  const top=[...G].sort((x,y)=>y.owners.length-x.owners.length||x.name.localeCompare(y.name)).slice(0,8);
  const rec=[...G].sort((x,y)=>(y.first_seen||'').localeCompare(x.first_seen||'')||x.name.localeCompare(y.name)).slice(0,8);
  el.innerHTML=`<h1>The Treasury at a Glance</h1><p class="m">A record of the Steam games held by registered FAW members: who owns what, where libraries overlap, and what the collection is worth.</p>${sample?'<p class="note">This is <b>sample data</b> with placeholder members. Real libraries appear after the first successful update.</p>':''}
  <form action="games.html" class="ctl" style="margin-top:16px"><input type="search" name="q" placeholder="Look up a game or a member…"><button>Search</button></form>
  <div class="tiles"><div class="tile"><b>${G.length}</b><span>Different games across all libraries</span></div>
  <div class="tile"><b>${fmt(val)}</b><span>Cost of one copy of every game at today's price</span></div>
  <div class="tile"><b>${fmt(all)}</b><span>Value of every copy owned, shared games counted per owner</span></div>
  <div class="tile"><b>${recs}</b><span>Copies owned in total</span></div>
  <div class="tile"><b>${M.length}</b><span>Registered members</span></div>
  <div class="tile"><b>${a.length}</b><span>Libraries readable (the rest are private or failed)</span></div></div>
  <p class="m">Values use current US Steam Store prices for ${pr.length} of ${G.length} games. Games without a listed price are left out of the totals.</p>
  <h2>Owned by the most members</h2><div class="grid sm">${top.map(g=>gameCard(g)).join('')}</div>
  <h2>Newest in the Treasury</h2><div class="grid sm">${rec.map(g=>gameCard(g)).join('')}</div>
  <h2>Common Ground</h2><p class="m">Choose a group and see which games every one of them already owns.</p><a class="btn" href="common-ground.html">Compare libraries →</a>
  <p class="m" style="margin-top:28px">Data last refreshed: ${esc(gen||'unknown')}</p>`;
};
function mindmap(){
  const ms=M.filter(avail);if(ms.length<2)return '<p class="note">At least two readable libraries are needed to draw connections.</p>';
  const W=960,H=700,cx=W/2,cy=H/2,R=Math.min(W,H)/2-95,pos={};
  ms.forEach((m,i)=>{const a=2*Math.PI*i/ms.length-Math.PI/2;pos[m.slug]=[cx+R*Math.cos(a),cy+R*Math.sin(a),Math.cos(a)];});
  const sh=G.filter(g=>g.owners.filter(o=>pos[o]).length>=2);
  const dots=sh.map((g,k)=>{const o=g.owners.filter(x=>pos[x]);let x=0,y=0;o.forEach(s=>{x+=pos[s][0];y+=pos[s][1];});x/=o.length;y/=o.length;
    const a=(g.id*2654435761%360)*Math.PI/180,r=10+(g.id%7)*5;return {g,o,x:x+r*Math.cos(a),y:y+r*Math.sin(a)};});
  const lines=dots.map((d,i)=>d.o.map(s=>`<line class="ln" data-d="${i}" data-m="${esc(s)}" x1="${d.x.toFixed(1)}" y1="${d.y.toFixed(1)}" x2="${pos[s][0].toFixed(1)}" y2="${pos[s][1].toFixed(1)}"/>`).join('')).join('');
  const dd=dots.map((d,i)=>`<circle class="dot" data-d="${i}" cx="${d.x.toFixed(1)}" cy="${d.y.toFixed(1)}" r="4.5"/>`).join('');
  const nodes=ms.map((m,i)=>{const [x,y,c]=pos[m.slug],lx=x+(c>=0?1:-1)*(Math.abs(c)<.2?0:34),an=Math.abs(c)<.2?'middle':c>0?'start':'end',ly=y+(Math.abs(c)<.2?(y<cy?-32:44):5);
    return `<g class="nd" data-m="${esc(m.slug)}"><circle class="r" cx="${x}" cy="${y}" r="24"/><text class="ini" x="${x}" y="${y+5}" text-anchor="middle">${esc(m.username[0]||'?')}</text>${m.avatar?`<clipPath id="c${i}"><circle cx="${x}" cy="${y}" r="22"/></clipPath><image href="${esc(m.avatar)}" x="${x-22}" y="${y-22}" width="44" height="44" clip-path="url(#c${i})" preserveAspectRatio="xMidYMid slice"/>`:''}<text x="${lx}" y="${ly}" text-anchor="${an}">${esc(m.username)}</text></g>`;}).join('');
  setTimeout(()=>{const svg=$('#map'),info=$('#info');if(!svg)return;
    const reset=()=>{svg.querySelectorAll('.dim,.lit').forEach(e=>e.classList.remove('dim','lit'));info.textContent='Hover or tap a member to see how many games they share with others, or a dot to see which game it is.';};
    const focus=(sel,txt)=>{svg.querySelectorAll('.ln,.dot').forEach(e=>{const on=sel(e);e.classList.toggle('dim',!on);e.classList.toggle('lit',on&&e.classList.contains('ln'));});info.innerHTML=txt;};
    svg.querySelectorAll('.dot').forEach(c=>{const d=dots[c.dataset.d];c.onmouseenter=c.onclick=()=>focus(e=>e.dataset.d===c.dataset.d,`<b>${esc(d.g.name)}</b>: shared by ${d.o.map(x=>esc(name[x])).join(', ')}`);});
    svg.querySelectorAll('.nd').forEach(n=>{const s=n.dataset.m,mine=dots.filter(d=>d.o.includes(s));n.onmouseenter=n.onclick=()=>focus(e=>dots[e.dataset.d].o.includes(s),`<b>${esc(name[s])}</b> shares ${pl(mine.length,'game')} with at least one other member: ${mine.slice(0,8).map(d=>esc(d.g.name)).join(', ')}${mine.length>8?'…':''}`);});
    svg.onmouseleave=reset;reset();},0);
  return `<svg id="map" viewBox="0 0 ${W} ${H}" role="img" aria-label="Map of shared games">${lines}${dd}${nodes}</svg><div id="info"></div>`;
}
P.members=el=>{
  el.innerHTML=`<h1>Members</h1><p class="m">Every registered member and the size of their library. In the map, each gold dot is a game owned by two or more members, with a line to every owner.</p>${mindmap()}<h2>Roster</h2><div class="ctl"><input type="search" id="q" placeholder="Search members…"><select id="s"><option value="n">Name A–Z</option><option value="g">Most games</option></select></div><div id="l"></div>`;
  const r=()=>{const q=$('#q').value.toLowerCase(),s=$('#s').value;
    const l=M.filter(m=>m.username.toLowerCase().includes(q)).sort((a,b)=>s=='g'?(b.game_count||0)-(a.game_count||0)||a.username.localeCompare(b.username):a.username.localeCompare(b.username));
    paged($('#l'),l,m=>`<article class="card mem"><img src="${esc(m.avatar||'')}" alt="" ${IMG}><div><h3 style="margin:0"><a href="member.html?m=${encodeURIComponent(m.slug)}">${esc(m.username)}</a></h3><p class="m">${avail(m)?pl(m.game_count,'game'):'Library not readable'} ${badge(m.status)}</p><a href="member.html?m=${encodeURIComponent(m.slug)}">View library →</a></div></article>`);};
  $('#q').oninput=$('#s').onchange=r;r();
};
P.member=el=>{
  const m=M.find(x=>x.slug==qs.get('m'));if(!m){el.innerHTML='<h1>Member not found</h1><a href="members.html">← All members</a>';return;}
  const msg={private:'This Steam library is private or not publicly accessible. Nothing is shown or inferred.',error:'Data retrieval failed. The registry will retry on the next update.',pending:'This member has not been processed yet.'}[m.status];
  el.innerHTML=`<p><a href="members.html">← Members</a></p><div class="mem" style="padding:0 0 12px"><img src="${esc(m.avatar||'')}" alt="" ${IMG} style="width:72px;height:72px;border-radius:50%;border:1px solid var(--gold)"><div><h1 style="margin:0">${esc(m.username)}</h1><p class="m">${badge(m.status)} ${avail(m)?pl(m.game_count,'game'):''} ${m.profile_url?`· <a href="${esc(m.profile_url)}" target="_blank" rel="noopener">Steam profile ↗</a>`:''}</p></div></div>${msg?`<p class="note">${msg}</p>`:`<div class="ctl"><input type="search" id="q" placeholder="Search this library…"><select id="s"><option value="a">A–Z</option><option value="z">Z–A</option><option value="o">Most shared</option></select></div><div id="l"></div>`}`;
  if(msg)return;
  const r=()=>{const q=$('#q').value.toLowerCase(),s=$('#s').value;
    const l=(own[m.slug]||[]).filter(g=>g.name.toLowerCase().includes(q)).sort((a,b)=>s=='z'?b.name.localeCompare(a.name):s=='o'?b.owners.length-a.owners.length||a.name.localeCompare(b.name):a.name.localeCompare(b.name));
    paged($('#l'),l,g=>gameCard(g,false));};
  $('#q').oninput=$('#s').onchange=r;r();
};
P.games=el=>{
  el.innerHTML=`<h1>Game Catalogue</h1><p class="m">${pl(G.length,'game')} owned by at least one member with a readable library. Search by title, or by a member's name to see their games.</p><div class="ctl"><input type="search" id="q" value="${esc(qs.get('q')||'')}" placeholder="Search games or owners…"><select id="s"><option value="o">Most owners</option><option value="a">A–Z</option><option value="n">Newest</option></select></div><div id="l"></div>`;
  const r=()=>{const q=$('#q').value.toLowerCase(),s=$('#s').value;
    const l=G.filter(g=>g.name.toLowerCase().includes(q)||g.owners.some(o=>(name[o]||'').toLowerCase().includes(q))).sort((a,b)=>s=='a'?a.name.localeCompare(b.name):s=='n'?(b.first_seen||'').localeCompare(a.first_seen||'')||a.name.localeCompare(b.name):b.owners.length-a.owners.length||a.name.localeCompare(b.name));
    paged($('#l'),l,g=>gameCard(g));};
  $('#q').oninput=$('#s').onchange=r;r();
};
P['common-ground']=el=>{
  const un=M.filter(m=>!avail(m));
  el.innerHTML=`<h1>Common Ground</h1><p class="m">Pick two or more members to see which games they all own, which at least two share, and which belong to only one of them.</p><p class="note">Only members with <b>available</b> libraries can be compared. ${un.length?`Excluded (private, errored or pending): ${un.map(m=>esc(m.username)).join(', ')}.`:''} Results never include inferred data.</p>
  <div class="ctl"><button id="all">Select all</button><button id="none">Clear</button></div>
  <div class="chips">${M.map(m=>`<label class="${avail(m)?'':'dis'}"><input type="checkbox" value="${esc(m.slug)}" ${avail(m)?'':'disabled'}>${esc(m.username)}</label>`).join('')}</div><div id="r"></div>`;
  const boxes=[...el.querySelectorAll('input[type=checkbox]:not(:disabled)')];
  const r=()=>{const sel=boxes.filter(b=>b.checked).map(b=>b.value);const out=$('#r');
    if(sel.length<2){out.innerHTML='<p class="note">Select at least two members.</p>';return;}
    const c=G.map(g=>({g,k:g.owners.filter(o=>sel.includes(o)).length})).filter(x=>x.k);
    const sec=(t,f)=>{const l=c.filter(f).map(x=>x.g).sort((a,b)=>a.name.localeCompare(b.name));return `<h2>${t} (${l.length})</h2><div class="sec" data-n="${l.length}"></div>`;};
    out.innerHTML=sec('Owned by all '+sel.length,x=>x.k==sel.length)+sec('Owned by at least two',x=>x.k>=2)+sec('Owned by only one',x=>x.k==1);
    const fs=[x=>x.k==sel.length,x=>x.k>=2,x=>x.k==1];
    out.querySelectorAll('.sec').forEach((d,i)=>paged(d,c.filter(fs[i]).map(x=>x.g).sort((a,b)=>a.name.localeCompare(b.name)),g=>gameCard(g),24,'grid sm'));};
  boxes.forEach(b=>b.onchange=r);
  $('#all').onclick=()=>{boxes.forEach(b=>b.checked=true);r();};$('#none').onclick=()=>{boxes.forEach(b=>b.checked=false);r();};r();
};
P.statistics=el=>{
  const a=M.filter(avail),top=[...G].sort((x,y)=>y.owners.length-x.owners.length).slice(0,10);
  const big=[...a].sort((x,y)=>y.game_count-x.game_count).slice(0,10);
  const pub={};G.forEach(g=>(g.publishers||[]).forEach(p=>pub[p]=(pub[p]||0)+1));
  const pubs=Object.entries(pub).sort((x,y)=>y[1]-x[1]).slice(0,10);
  const dist={};G.forEach(g=>dist[g.owners.length]=(dist[g.owners.length]||0)+1);
  const avg=a.length?(a.reduce((s,m)=>s+m.game_count,0)/a.length).toFixed(1):'0';
  el.innerHTML=`<h1>Statistics</h1><div class="tiles"><div class="tile"><b>${G.length}</b><span>Unique games</span></div><div class="tile"><b>${avg}</b><span>Avg. games per available library</span></div><div class="tile"><b>${a.length}/${M.length}</b><span>Libraries available</span></div></div>
  <h2>Most commonly owned</h2><p class="m">Games held by the most members, the easiest choices for a group session.</p>${bars(top.map(g=>[g.name,g.owners.length]))}<h2>Largest libraries</h2><p class="m">Members ranked by the number of games in their public library.</p>${bars(big.map(m=>[m.username,m.game_count]))}
  <h2>Popular publishers</h2><p class="m">Publishers with the most distinct games in the Treasury.</p>${pubs.length?bars(pubs):'<p class="note">Publisher data is not available yet (fetched gradually from the Steam Store).</p>'}
  <h2>Ownership distribution</h2><p class="m">Number of games owned by exactly N members.</p>${bars(Object.keys(dist).map(Number).sort((x,y)=>x-y).map(k=>[pl(k,'owner'),dist[k]]))}`;
};
P.wishlist=async el=>{
  const w=(await J('data/wishlist.json')).wishlist||[];
  el.innerHTML=`<h1>Imperial Wishlist</h1><p class="m">Games members want but do not own yet. When several people want the same title, they can buy it together or time a purchase to a sale. Entries are edited in <code>site/data/wishlist.json</code>.</p><div class="grid">${w.map(x=>`<article class="card"><div class="b"><h3>${esc(x.title)}</h3><p class="m">Interested: ${(x.interested||[]).map(s=>esc(name[s]||s)).join(', ')||'—'}</p>${x.notes?`<p class="own">${esc(x.notes)}</p>`:''}${/^https:\/\/store\.steampowered\.com\//.test(x.url||'')?`<a href="${esc(x.url)}" target="_blank" rel="noopener">Steam Store ↗</a>`:''}</div></article>`).join('')||'<p class="note">The wishlist is empty.</p>'}</div>`;
};
(async()=>{chrome();const el=$('#app');
  try{await load();await P[document.body.dataset.page](el);}catch(e){console.error(e);el.innerHTML=`<p class="note err">Could not load registry data (${esc(e.message)}).<br>If you opened this file directly from disk, browsers block data loading. Serve the <code>site</code> folder instead (<code>python -m http.server</code> inside it) or use the GitHub Pages address. If this is already on GitHub Pages, <code>data/members.json</code> is missing: run the workflow once and check that it committed the data.</p>`;}})();
