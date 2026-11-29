/* =========================================================
   Ma Route (nom provisoire) – application web de conduite
   Pour changer le nom : APP_NAME ci-dessous, <title> dans index.html,
   et "name"/"short_name" dans manifest.webmanifest.
   ========================================================= */
{
const APP_NAME='Ma Route';
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const KEY='carte-monde-v1';
const BRIVE=[1.5321,45.1585];
const store={get(k,d){try{const v=localStorage.getItem(KEY+'-'+k);return v===null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(KEY+'-'+k,JSON.stringify(v))}catch(e){}}};
const PAL={
  jour:{bg:'#ECE8E0',water:'#B7D4DD',waterLine:'#9EC2CE',green:'#CBDDBE',build:'#E3DED4',land:'#E6E1D8',major:'#FBE7A6',majorCase:'#E2C46E',road:'#FFFFFF',roadCase:'#D2CBBE',label:'#4E4A43',halo:'#FFFFFF'},
  nuit:{bg:'#1B1F25',water:'#22364A',waterLine:'#2C4760',green:'#22302A',build:'#262B33',land:'#20252C',major:'#B98A2A',majorCase:'#6E5420',road:'#3A4049',roadCase:'#2A2F37',label:'#D7DDE4',halo:'#15181D'}
};
const CAT={
  acc:{l:'Accident',c:'#D93036',fg:'#FFFFFF',ttl:120,p:'<path d="M4 18v-4l2-5h12l2 5v4z"/><circle cx="8" cy="18" r="1.5"/><circle cx="16" cy="18" r="1.5"/><path d="M12 2v3M8 3l1.5 2.5M16 3l-1.5 2.5"/>',sub:['Léger','Grave','Sur l’autre voie']},
  bou:{l:'Bouchon',c:'#E8A317',fg:'#15181D',ttl:30,p:'<rect x="2" y="9" width="6" height="7" rx="2"/><rect x="9" y="9" width="6" height="7" rx="2"/><rect x="16" y="9" width="6" height="7" rx="2"/>',sub:['Ralenti','Dense','À l’arrêt']},
  pol:{l:'Police',c:'#2C4FB8',fg:'#FFFFFF',ttl:60,p:'<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',sub:['Contrôle','Visible','Caché']},
  tra:{l:'Travaux',c:'#EF6C1A',fg:'#FFFFFF',ttl:10080,p:'<path d="M10 4h4l4 15H6z"/><path d="M8.5 10h7M7.5 14h9M4 19h16"/>',sub:['Une voie fermée','Alternat','Chaussée abîmée']},
  dan:{l:'Danger',c:'#15181D',fg:'#FFB320',ttl:120,p:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',sub:['Objet sur la route','Véhicule arrêté','Nids-de-poule']},
  fer:{l:'Route fermée',c:'#6B7280',fg:'#FFFFFF',ttl:1440,p:'<circle cx="12" cy="12" r="9"/><path d="M7 12h10"/>',sub:['Toute la route','Un seul sens','Déviation en place']}
};
const catIcon=(k,s)=>`<span class="cat" style="width:${s}px;height:${s}px;background:${CAT[k].c};color:${CAT[k].fg}"><svg width="${Math.round(s*.55)}" height="${Math.round(s*.55)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAT[k].p}</svg></span>`;
const FUELS=[['gazole','Gazole'],['e10','SP95-E10'],['sp95','SP95'],['sp98','SP98'],['e85','E85'],['gplc','GPL']];
const LEVELS=[[0,'Débutant'],[50,'Régulier'],[200,'Habitué'],[500,'Expert'],[1500,'Légende de la route']];
let theme=store.get('theme','jour'),voiceOn=store.get('voice',true);
const km=m=>m<1000?Math.round(m/10)*10+' m':(m/1000).toFixed(m<10000?1:0).replace('.',',')+' km';
const mins=s=>{const m=Math.max(1,Math.round(s/60));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const hhmm=s=>new Date(Date.now()+s*1000).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'à l’instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j'};
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),3000)}
function speak(t){if(!voiceOn)return;try{const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
const sayDist=m=>km(m).replace(' m',' mètres').replace(' km',' kilomètres');

/* ---------- géométrie ---------- */
const R=6371000,rad=d=>d*Math.PI/180;
function dist(a,b){const dLat=rad(b[1]-a[1]),dLon=rad(b[0]-a[0]),x=Math.sin(dLat/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(x))}
function bearing(a,b){const y=Math.sin(rad(b[0]-a[0]))*Math.cos(rad(b[1])),x=Math.cos(rad(a[1]))*Math.sin(rad(b[1]))-Math.sin(rad(a[1]))*Math.cos(rad(b[1]))*Math.cos(rad(b[0]-a[0]));return (Math.atan2(y,x)*180/Math.PI+360)%360}
function cumul(c){const out=[0];for(let i=1;i<c.length;i++)out.push(out[i-1]+dist(c[i-1],c[i]));return out}
function pointAt(c,cum,d){let i=1;while(i<c.length-1&&cum[i]<d)i++;const seg=cum[i]-cum[i-1]||1,t=Math.min(1,Math.max(0,(d-cum[i-1])/seg));return [c[i-1][0]+(c[i][0]-c[i-1][0])*t,c[i-1][1]+(c[i][1]-c[i-1][1])*t,bearing(c[i-1],c[i])]}
function snap(c,cum,p,from){let best=Infinity,bd=0;const kx=Math.cos(rad(p[1]))*111320,ky=110540;
  for(let i=Math.max(1,from);i<c.length;i++){const ax=c[i-1][0]*kx,ay=c[i-1][1]*ky,bx=c[i][0]*kx,by=c[i][1]*ky,px=p[0]*kx,py=p[1]*ky,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy||1;
    let t=((px-ax)*dx+(py-ay)*dy)/l;t=Math.max(0,Math.min(1,t));const dd=Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
    if(dd<best){best=dd;bd=cum[i-1]+t*(cum[i]-cum[i-1])}}return {along:bd,off:best}}

/* ---------- consignes en français ---------- */
const MOD={'left':'à gauche','right':'à droite','slight left':'légèrement à gauche','slight right':'légèrement à droite','sharp left':'franchement à gauche','sharp right':'franchement à droite','straight':'tout droit','uturn':'demi-tour'};
const ROT={'straight':0,'slight right':45,'right':90,'sharp right':135,'uturn':180,'sharp left':-135,'left':-90,'slight left':-45};
function instr(s){const m=s.maneuver||{},mod=MOD[m.modifier]||'',name=s.name?' · '+s.name:'';
  switch(m.type){
    case 'depart':return 'Démarre'+(s.name?' sur '+s.name:'');
    case 'arrive':return 'Arrivée à destination';
    case 'roundabout':case 'rotary':case 'roundabout turn':return 'Au rond-point, prends la '+(m.exit?m.exit+(m.exit===1?'re':'e')+' sortie':'sortie')+name;
    case 'exit roundabout':case 'exit rotary':return 'Sors du rond-point'+name;
    case 'merge':return 'Insère-toi '+mod+name;
    case 'on ramp':return 'Prends la bretelle '+mod+name;
    case 'off ramp':return 'Prends la sortie '+mod+name;
    case 'fork':return 'Garde '+mod+name;
    case 'continue':case 'new name':return (m.modifier==='uturn'?'Fais demi-tour':'Continue '+(mod||'tout droit'))+name;
    default:return m.modifier==='uturn'?'Fais demi-tour'+name:m.modifier==='straight'?'Continue tout droit'+name:'Tourne '+mod+name;
  }}
function arrowSvg(s,size){const m=(s&&s.maneuver)||{};
  if(m.type==='arrive')return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#15181D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>`;
  if(/roundabout|rotary/.test(m.type||''))return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#15181D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="4"/><path d="M12 22v-8M16 10h5M18 7l3 3-3 3"/></svg>`;
  const r=ROT[m.modifier]??0;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#15181D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(${r}deg)"><path d="M12 21V4M6 10l6-6 6 6"/></svg>`}

if(!window.maplibregl){toast('La carte ne peut pas charger ici : ouvre ce fichier dans Chrome ou Safari, avec Internet.')}
else{
const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:BRIVE,zoom:13,attributionControl:{compact:true}});

/* ---------- style de la carte ---------- */
function paint(id,p,v){try{map.setPaintProperty(id,p,v)}catch(e){}}
function recolor(){
  const P=PAL[theme],layers=(map.getStyle()||{}).layers||[];
  for(const L of layers){
    const id=L.id.toLowerCase(),t=L.type;
    if(id.startsWith('itin'))continue;
    if(t==='background')paint(L.id,'background-color',P.bg);
    else if(t==='fill'){
      if(id.includes('water'))paint(L.id,'fill-color',P.water);
      else if(/park|wood|grass|forest|landcover|green|scrub|meadow/.test(id))paint(L.id,'fill-color',P.green);
      else if(id.includes('building'))paint(L.id,'fill-color',P.build);
      else if(/landuse|residential|aeroway|area/.test(id))paint(L.id,'fill-color',P.land);
    }
    else if(t==='fill-extrusion')paint(L.id,'fill-extrusion-color',P.build);
    else if(t==='line'){
      if(id.includes('water'))paint(L.id,'line-color',P.waterLine);
      else if(/road|highway|street|bridge|tunnel|motorway|trunk|primary|secondary|tertiary|minor|service|path/.test(id)&&!/rail|transit/.test(id)){
        const major=/motorway|trunk|primary/.test(id),cas=id.includes('casing');
        paint(L.id,'line-color',cas?(major?P.majorCase:P.roadCase):(major?P.major:P.road));
      }
    }
    else if(t==='symbol'){paint(L.id,'text-color',P.label);paint(L.id,'text-halo-color',P.halo)}
  }
  document.body.style.background=P.bg;
  $('#theme').setAttribute('aria-label',theme==='jour'?'Passer en mode nuit':'Passer en mode jour');
}
function french(){
  for(const L of (map.getStyle()||{}).layers||[]){
    if(L.type!=='symbol')continue;
    try{const tf=map.getLayoutProperty(L.id,'text-field');if(tf&&JSON.stringify(tf).includes('name'))map.setLayoutProperty(L.id,'text-field',['coalesce',['get','name:fr'],['get','name:latin'],['get','name']])}catch(e){}
  }
}
const EMPTY={type:'FeatureCollection',features:[]};
function addRouteLayers(){
  if(map.getSource('itin'))return;
  map.addSource('itin',{type:'geojson',data:EMPTY});
  map.addLayer({id:'itin-alt',type:'line',source:'itin',filter:['!=',['get','sel'],true],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#8E97A3','line-width':7,'line-opacity':.8}});
  map.addLayer({id:'itin-case',type:'line',source:'itin',filter:['==',['get','sel'],true],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#15181D','line-width':12}});
  map.addLayer({id:'itin-line',type:'line',source:'itin',filter:['==',['get','sel'],true],layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#FFB320','line-width':7}});
  map.on('click','itin-alt',e=>{const f=e.features&&e.features[0];if(f&&mode==='route'){pick(f.properties.i);clickedRoute=true}});
}
map.on('style.load',()=>{recolor();french();addRouteLayers();drawRoutes()});
map.on('error',()=>{if(!recolor.warned){recolor.warned=true;toast('Une partie de la carte n\'a pas chargé. Vérifie ta connexion.')}});

/* ---------- état ---------- */
let mode='idle',place=null,routes=[],sel=0,me=null,meMarker=null,destMarker=null,clickedRoute=false,fromBrive=false;
let homes=store.get('homes',{}),recent=store.get('recent',[]),favs=store.get('favs',[]),trips=store.get('trips',[]);
let stats=Object.assign({pts:0,reports:0,confirms:0,km:0,trips:0},store.get('stats',{}));
let reports=store.get('reports',[]);
const arrowEl=document.createElement('div');arrowEl.className='dot';arrowEl.innerHTML='<svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L20 21 L12 16 L4 21 Z" fill="#FFFFFF"/></svg>';
function setMe(ll,head){me=ll;if(!meMarker)meMarker=new maplibregl.Marker({element:arrowEl}).setLngLat(ll).addTo(map);else meMarker.setLngLat(ll);
  if(head!=null)arrowEl.firstChild.style.transform=`rotate(${head-map.getBearing()}deg)`}
function setDest(p){if(!destMarker){const e=document.createElement('div');e.className='pin';destMarker=new maplibregl.Marker({element:e,anchor:'bottom'})}destMarker.setLngLat([p.lon,p.lat]).addTo(map)}
function addPts(n,what){stats.pts+=n;if(what)stats[what]=(stats[what]||0)+1;store.set('stats',stats)}
const level=()=>{let L=LEVELS[0],N=null;for(let i=0;i<LEVELS.length;i++){if(stats.pts>=LEVELS[i][0]){L=LEVELS[i];N=LEVELS[i+1]||null}}return {name:L[1],from:L[0],next:N}};
function locate(fly){
  if(!navigator.geolocation){if(fly)toast('La localisation n\'est pas disponible sur cet appareil.');return}
  navigator.geolocation.getCurrentPosition(p=>{setMe([p.coords.longitude,p.coords.latitude]);if(fly)map.flyTo({center:me,zoom:15})},
    ()=>{if(fly)toast('Position refusée ou indisponible : autorise la localisation dans ton navigateur.')},{enableHighAccuracy:true,timeout:10000});
}

/* ---------- signalements ---------- */
const alive=r=>Date.now()<(r.seen||r.t)+CAT[r.k].ttl*60000&&!(r.down>=2&&r.down>r.up);
let repMk={};
function saveReports(){reports=reports.filter(alive);store.set('reports',reports);drawReports()}
function drawReports(){
  Object.values(repMk).forEach(m=>m.remove());repMk={};
  reports.filter(alive).forEach(r=>{
    const b=document.createElement('button');b.className='mk';b.style.background=CAT[r.k].c;b.style.color=CAT[r.k].fg;
    b.setAttribute('aria-label',CAT[r.k].l+' · '+r.sub);
    b.innerHTML=`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAT[r.k].p}</svg>`;
    ['mousedown','touchstart','click'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation()));
    b.addEventListener('click',()=>{if(mode==='nav')toast(CAT[r.k].l+' · '+r.sub+' · '+ago(r.t));else{rp={type:'detail',id:r.id};renderRP()}});
    repMk[r.id]=new maplibregl.Marker({element:b}).setLngLat([r.lon,r.lat]).addTo(map);
  });
}
let rp=null;
function renderRP(){
  const P=$('#rpanel');if(!rp){P.hidden=true;return}
  P.hidden=false;
  if(rp.type==='new'){
    const c=CAT[rp.k];
    P.innerHTML=`<div class="handle"></div><div class="row between"><h2 style="font-size:28px">Que se passe-t-il ?</h2><button class="x" data-rclose aria-label="Fermer">${X}</button></div>
    <p class="mute" style="margin-top:4px">${me?'Placé à ta position':'Position inconnue : placé au centre de la carte'}</p>
    <div class="grid3">${Object.keys(CAT).map(k=>`<button class="tile" data-k="${k}" aria-pressed="${k===rp.k}">${catIcon(k,42)}${CAT[k].l}</button>`).join('')}</div>
    <h3>Précise un peu</h3><div class="row">${c.sub.map((s,i)=>`<button class="sm" data-sub="${i}" aria-pressed="${i===rp.sub}">${s}</button>`).join('')}</div>
    <div style="margin-top:16px"><button class="big" data-send>Envoyer · +5 points</button></div>`;
  }else{
    const r=reports.find(x=>x.id===rp.id);if(!r){rp=null;renderRP();return}
    P.innerHTML=`<div class="handle"></div><div class="row between"><div class="row" style="flex-wrap:nowrap">${catIcon(r.k,48)}<span><h2>${CAT[r.k].l}</h2><small>${esc(r.sub)} · ${ago(r.t)}${r.up?' · confirmé '+r.up+' fois':''}</small></span></div><button class="x" data-rclose aria-label="Fermer">${X}</button></div>
    <h3>C’est toujours là ?</h3><div class="quick" style="margin-top:4px"><button class="big" data-up style="height:52px">Toujours là</button><button class="big" data-down style="height:52px;background:#E6E2DA">Plus là</button></div>`;
  }
}
function vote(id,up){const r=reports.find(x=>x.id===id);if(!r)return;if(up){r.up++;r.seen=Date.now()}else r.down++;addPts(2,'confirms');saveReports();toast('Merci ! +2 points');if(nav)nav.reps=repsOnRoute()}
$('#rpanel').onclick=e=>{
  const t=e.target.closest('button');if(!t||!rp)return;
  if(t.hasAttribute('data-rclose')){rp=null;renderRP();return}
  if(t.dataset.k){rp.k=t.dataset.k;rp.sub=0;renderRP();return}
  if(t.dataset.sub!=null){rp.sub=+t.dataset.sub;renderRP();return}
  if(t.hasAttribute('data-send')){const c=map.getCenter(),pos=me||[c.lng,c.lat];
    reports.push({id:Date.now().toString(36),k:rp.k,sub:CAT[rp.k].sub[rp.sub],lat:pos[1],lon:pos[0],t:Date.now(),up:0,down:0});
    addPts(5,'reports');saveReports();toast('Merci ! Ton signalement est sur la carte · +5 points');rp=null;renderRP();if(nav)nav.reps=repsOnRoute();return}
  if(t.hasAttribute('data-up')||t.hasAttribute('data-down')){const id=rp.id;rp=null;renderRP();vote(id,t.hasAttribute('data-up'))}
};
$('#report').onclick=()=>{rp={type:'new',k:'bou',sub:1};renderRP()};
setInterval(()=>{const n=reports.length;reports=reports.filter(alive);if(reports.length!==n)saveReports()},60000);

/* ---------- prix de l'essence ---------- */
let fuelOn=false,fuelK=store.get('fuel','gazole'),fuelMk=[],fuelAt=null,stations=[];
const price=v=>{const n=parseFloat(v);return v==null||isNaN(n)?null:n>10?n/1000:n};
const eur=(p,d)=>p.toFixed(d).replace('.',',')+' €';
async function loadFuel(){
  if(map.getZoom()<9){toast('Zoome un peu pour voir les prix de l’essence.');return}
  const c=map.getCenter();fuelAt=[c.lng,c.lat];
  const w=`within_distance(geom, geom'POINT(${c.lng.toFixed(5)} ${c.lat.toFixed(5)})', 8km)`;
  try{const r=await fetch('https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records?limit=100&where='+encodeURIComponent(w));
    if(!r.ok)throw 0;const j=await r.json();
    stations=(j.results||[]).map(s=>({ad:s.adresse||'Station',ville:s.ville||'',lat:s.geom?+s.geom.lat:NaN,lon:s.geom?+s.geom.lon:NaN,s}));
    if(!stations.length)toast('Pas de station ici (les prix couvrent la France).');
    drawFuel();
  }catch(e){toast('Les prix de l’essence ne répondent pas pour le moment.')}
}
function drawFuel(){
  fuelMk.forEach(m=>m.remove());fuelMk=[];
  $('#fuelchip').textContent=(FUELS.find(f=>f[0]===fuelK)||FUELS[0])[1]+' ▾';
  if(!fuelOn)return;
  const rows=stations.map(x=>({...x,p:price(x.s[fuelK+'_prix'])})).filter(x=>x.p!==null&&isFinite(x.lat)&&isFinite(x.lon)).sort((a,b)=>a.p-b.p);
  if(!rows.length)return;const lo=rows[0].p,hi=rows[rows.length-1].p;
  rows.forEach((x,i)=>{const t=hi>lo?(x.p-lo)/(hi-lo):0,b=document.createElement('button');b.className='fuel';
    b.style.background=i===0?'#20D27C':t<.5?'#FBE7A6':'#FFC7B8';b.textContent=eur(x.p,3);b.setAttribute('aria-label',x.ad+', '+eur(x.p,3));
    ['mousedown','touchstart','click'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation()));
    b.addEventListener('click',()=>{if(mode!=='nav')openPlace({name:x.ad,sub:x.ville+' · '+(FUELS.find(f=>f[0]===fuelK)||[])[1]+' '+eur(x.p,3)+(i===0?' · la moins chère ici':''),lat:x.lat,lon:x.lon,zoom:16},false)});
    fuelMk.push(new maplibregl.Marker({element:b}).setLngLat([x.lon,x.lat]).addTo(map))});
}
$('#fuel').onclick=()=>{fuelOn=!fuelOn;$('#fuel').setAttribute('aria-pressed',fuelOn);$('#fuelchip').hidden=!fuelOn||mode==='nav';if(fuelOn)loadFuel();else drawFuel()};
$('#fuelchip').onclick=()=>{const i=FUELS.findIndex(f=>f[0]===fuelK);fuelK=FUELS[(i+1)%FUELS.length][0];store.set('fuel',fuelK);drawFuel()};
map.on('moveend',()=>{if(!fuelOn||mode==='nav')return;const c=map.getCenter();if(!fuelAt||dist(fuelAt,[c.lng,c.lat])>4000)loadFuel()});

/* ---------- fiches du bas ---------- */
const ICON={home:'<path d="M3 11l9-7 9 7v9h-6v-6H9v6H3z"/>',work:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',star:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'};
const ico=k=>`<span class="ic"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFB320" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg></span>`;
const X='<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#15181D" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const isFav=p=>p&&favs.some(f=>f.lat===p.lat&&f.lon===p.lon);
function sizeSheet(){const s=$('#sheet');document.documentElement.style.setProperty('--sheet',(s.hidden?0:s.offsetHeight)+'px');document.documentElement.style.setProperty('--navh',($('#tabs').hidden?0:$('#tabs').offsetHeight)+'px')}
const placeRow=(p,attr,i,icon)=>`<li><button class="li" ${attr}="${i}">${ico(icon)}<span>${esc(p.name)}<small>${esc(p.sub||'')}</small></span></button></li>`;
function render(){
  const S=$('#sheet'),h=new Date().getHours(),Lv=level();
  if(mode==='idle'){
    const q=k=>homes[k]?`<button class="q" data-home="${k}">${ico(k)}<span>${k==='home'?'Maison':'Travail'}<small>${esc(homes[k].name)}</small></span></button>`
      :`<button class="q" data-sethelp>${ico(k)}<span>${k==='home'?'Maison':'Travail'}<small>À définir</small></span></button>`;
    const near=reports.filter(alive).length;
    S.innerHTML=`<div class="handle"></div><div class="row between"><h2>${h>=18||h<5?'Bonsoir':'Bonjour'} Giovane</h2><small>${stats.pts} points · ${Lv.name}</small></div><div class="quick">${q('home')}${q('work')}</div>
    <ul class="list">${recent.slice(0,3).map((r,i)=>placeRow(r,'data-r',i,'clock')).join('')||'<li><p class="mute" style="margin-top:6px">Cherche une adresse, ou touche la carte pour choisir un point.</p></li>'}</ul>
    ${near?`<p class="mute" style="margin-top:6px">${near} signalement${near>1?'s':''} actif${near>1?'s':''} sur ta carte.</p>`:''}${installHint()}`;
  }else if(mode==='place'){
    S.innerHTML=`<div class="handle"></div><div class="row between"><span><h2>${esc(place.name)}</h2><small>${esc(place.sub||'')}</small></span><button class="x" data-close aria-label="Fermer">${X}</button></div>
    <div style="margin-top:14px"><button class="big" data-route><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L20 21 L12 16 L4 21 Z" fill="#15181D"/></svg>Itinéraire</button></div>
    <div class="row" style="margin-top:10px"><button class="sm" data-fav aria-pressed="${isFav(place)}">${isFav(place)?'Dans tes favoris':'Ajouter aux favoris'}</button><button class="sm" data-set="home">Maison</button><button class="sm" data-set="work">Travail</button></div>`;
  }else if(mode==='route'){
    S.innerHTML=`<div class="handle"></div><div class="row between"><span><h2>${esc(place.name)}</h2><small>Depuis ${me&&!fromBrive?'ta position':'le centre de Brive'}</small></span><button class="x" data-close aria-label="Fermer">${X}</button></div>
    ${routes.length?routes.map((r,i)=>{const n=repsAlong(r).length;return `<button class="opt" data-opt="${i}" aria-pressed="${i===sel}"><span><b>${mins(r.duration)}</b><small>${km(r.distance)} · arrivée ${hhmm(r.duration)}${n?' · '+n+' signalement'+(n>1?'s':''):''}</small></span><span class="tag">${i===0?'Le plus rapide':'Autre trajet'}</span></button>`}).join('')
      +`<div style="margin-top:12px"><button class="big" data-go><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 L20 21 L12 16 L4 21 Z" fill="#15181D"/></svg>Partir</button></div><div class="row" style="margin-top:8px;justify-content:center"><button class="sm" data-sim>Simuler le trajet (accéléré, pour tester)</button></div>`
      :'<p class="mute" style="margin-top:12px">Calcul de l\'itinéraire…</p>'}`;
  }else if(mode==='trips'){
    S.innerHTML=`<div class="handle"></div><h2>Mes trajets</h2>${trips.length?`<ul class="list">${trips.slice(0,15).map((t,i)=>`<li><button class="li" data-trip="${i}">${ico('clock')}<span>${esc(t.name)}<small>${new Date(t.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} · ${km(t.m)} · ${mins(t.s)}</small></span></button></li>`).join('')}</ul>`:'<p class="mute" style="margin-top:8px">Tes trajets terminés s’afficheront ici.</p>'}`;
  }else if(mode==='favs'){
    const hm=['home','work'].filter(k=>homes[k]).map(k=>placeRow({name:k==='home'?'Maison':'Travail',sub:homes[k].name},'data-home',k,k)).join('');
    S.innerHTML=`<div class="handle"></div><h2>Favoris</h2>${hm||favs.length?`<ul class="list">${hm}${favs.map((f,i)=>placeRow(f,'data-favi',i,'star')).join('')}</ul>`:'<p class="mute" style="margin-top:8px">Ouvre un lieu et touche « Ajouter aux favoris ».</p>'}`;
  }else if(mode==='profile'){
    const pct=Lv.next?Math.round((stats.pts-Lv.from)/(Lv.next[0]-Lv.from)*100):100;
    S.innerHTML=`<div class="handle"></div><div class="row between"><span><h2>Giovane</h2><small>${Lv.name} · ${stats.pts} points</small></span></div>
    <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div><small style="margin-top:4px">${Lv.next?`Encore ${Lv.next[0]-stats.pts} points pour « ${Lv.next[1]} »`:'Niveau maximum atteint'}</small>
    <div class="stats"><div class="stat"><b>${stats.reports}</b><small>signalements</small></div><div class="stat"><b>${stats.confirms}</b><small>confirmations</small></div><div class="stat"><b>${stats.km.toFixed(1).replace('.',',')}</b><small>km guidés</small></div><div class="stat"><b>${stats.trips}</b><small>trajets</small></div></div>
    <h3>Réglages</h3><div class="row"><button class="sm" data-tvoice aria-pressed="${voiceOn}">Voix : ${voiceOn?'oui':'non'}</button><button class="sm" data-ttheme aria-pressed="${theme==='nuit'}">Mode nuit : ${theme==='nuit'?'oui':'non'}</button><button class="sm warn" data-wipe>${wipeArmed?'Confirmer l’effacement':'Effacer mes données'}</button></div>`;
  }
  const navOn=mode==='nav';
  S.hidden=navOn;$('#tabs').hidden=navOn;$('#sf').hidden=navOn;$('#side').hidden=navOn;$('#recenter').hidden=navOn;$('#fuelchip').hidden=navOn||!fuelOn;
  ['#banner','#navbar','#speed'].forEach(s=>$(s).hidden=!navOn);if(!navOn)$('#alert').hidden=true;document.body.classList.toggle('nav',navOn);
  const tab=['trips','favs','profile'].includes(mode)?mode:'idle';document.querySelectorAll('#tabs button').forEach(b=>b.toggleAttribute('aria-current',b.dataset.tab===tab));
  sizeSheet();
}
let wipeArmed=false;
function openPlace(p,save){
  place=p;mode='place';routes=[];drawRoutes();setDest(p);
  map.flyTo({center:[p.lon,p.lat],zoom:p.zoom||15,offset:[0,-110]});
  if(save){recent=[p,...recent.filter(x=>x.name!==p.name||x.sub!==p.sub)].slice(0,8);store.set('recent',recent)}
  render();
}
function close(){mode='idle';place=null;routes=[];drawRoutes();if(destMarker)destMarker.remove();render()}
$('#sheet').onclick=e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.r!=null)openPlace(recent[+t.dataset.r],true);
  else if(t.dataset.home)openPlace(homes[t.dataset.home],false);
  else if(t.dataset.favi!=null)openPlace(favs[+t.dataset.favi],false);
  else if(t.dataset.trip!=null)openPlace(trips[+t.dataset.trip],false);
  else if(t.hasAttribute('data-sethelp'))toast('Cherche ton adresse, puis touche « Maison » ou « Travail ».');
  else if(t.hasAttribute('data-close'))close();
  else if(t.dataset.set){homes[t.dataset.set]={...place};store.set('homes',homes);toast((t.dataset.set==='home'?'Maison':'Travail')+' enregistré.')}
  else if(t.hasAttribute('data-fav')){if(isFav(place))favs=favs.filter(f=>!(f.lat===place.lat&&f.lon===place.lon));else favs.unshift({...place});store.set('favs',favs);render()}
  else if(t.hasAttribute('data-route'))getRoutes();
  else if(t.dataset.opt!=null)pick(+t.dataset.opt);
  else if(t.hasAttribute('data-go'))startNav(false);
  else if(t.hasAttribute('data-sim'))startNav(true);
  else if(t.hasAttribute('data-tvoice')){voiceOn=!voiceOn;store.set('voice',voiceOn);render()}
  else if(t.hasAttribute('data-ttheme')){theme=theme==='jour'?'nuit':'jour';store.set('theme',theme);recolor();render()}
  else if(t.hasAttribute('data-wipe')){if(!wipeArmed){wipeArmed=true;render();return}
    wipeArmed=false;['homes','recent','favs','trips','stats','reports'].forEach(k=>store.set(k,k==='homes'||k==='stats'?{}:[]));
    homes={};recent=[];favs=[];trips=[];reports=[];stats={pts:0,reports:0,confirms:0,km:0,trips:0};drawReports();toast('Données effacées.');render()}
};
$('#tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(!b)return;wipeArmed=false;place=null;routes=[];drawRoutes();if(destMarker)destMarker.remove();mode=b.dataset.tab;render()};
$('#meBtn').onclick=()=>{mode='profile';render()};

/* ---------- itinéraires ---------- */
function repsAlong(r){const cum=cumul(r.coords);return reports.filter(alive).map(x=>({x,...snap(r.coords,cum,[x.lon,x.lat],1)})).filter(o=>o.off<40)}
async function getRoutes(origin){
  fromBrive=!me&&!origin;const o=origin||me||BRIVE;
  if(fromBrive)toast('Position inconnue : départ depuis le centre de Brive.');
  if(mode!=='nav'){mode='route';routes=[];sel=0;render()}
  try{
    const u=`https://router.project-osrm.org/route/v1/driving/${o[0]},${o[1]};${place.lon},${place.lat}?overview=full&geometries=geojson&steps=true&alternatives=true`;
    const r=await fetch(u);if(!r.ok)throw 0;const j=await r.json();if(j.code!=='Ok'||!j.routes||!j.routes.length)throw 1;
    routes=j.routes.slice(0,3).map(x=>({duration:x.duration,distance:x.distance,coords:x.geometry.coordinates,steps:(x.legs[0]||{}).steps||[]}));
  }catch(err){if(mode==='route'){toast('Itinéraire introuvable (route impossible ou service indisponible).');mode='place';render()}return false}
  if(mode!=='route'&&mode!=='nav')return false;
  drawRoutes();if(mode==='route'){render();requestAnimationFrame(fit)}return true;
}
function drawRoutes(){const s=map.getSource&&map.getSource('itin');if(!s)return;
  s.setData({type:'FeatureCollection',features:routes.map((r,i)=>({type:'Feature',properties:{i,sel:i===sel},geometry:{type:'LineString',coordinates:r.coords}}))})}
function pick(i){sel=i;drawRoutes();render()}
function fit(){if(!routes[sel])return;map.setPadding({top:0,bottom:0,left:0,right:0});const c=routes[sel].coords;let a=[180,90,-180,-90];c.forEach(p=>{a=[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])]});
  map.fitBounds([[a[0],a[1]],[a[2],a[3]]],{padding:{top:100,left:40,right:80,bottom:$('#sheet').offsetHeight+100},duration:800})}
map.on('click',e=>{
  $('#res').classList.remove('on');
  if(clickedRoute){clickedRoute=false;return}
  if(mode==='nav'||mode==='route'||rp)return;
  const p={name:'Point sur la carte',sub:e.lngLat.lat.toFixed(5)+', '+e.lngLat.lng.toFixed(5),lat:e.lngLat.lat,lon:e.lngLat.lng,zoom:Math.max(map.getZoom(),14)};
  openPlace(p,false);
  fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=fr&lat=${p.lat}&lon=${p.lon}`).then(r=>r.ok?r.json():null).then(j=>{
    if(!j||place!==p||!j.display_name)return;const parts=j.display_name.split(', ');p.name=parts.slice(0,2).join(' ');p.sub=parts.slice(2,5).join(', ');render()}).catch(()=>{});
});

/* ---------- guidage ---------- */
let nav=null;
function repsOnRoute(){if(!nav)return [];return reports.filter(alive).map(x=>({x,...snap(nav.r.coords,nav.cum,[x.lon,x.lat],1)})).filter(o=>o.off<40)}
function startNav(sim){
  keepAwake(true);
  const r=routes[sel];if(!r)return;
  const cum=cumul(r.coords),total=cum[cum.length-1],stepAt=[];let acc=0;r.steps.forEach(s=>{stepAt.push(acc);acc+=s.distance});
  const k=total/(acc||total);
  nav={r,cum,total,stepAt:stepAt.map(x=>x*k),sim,along:0,last:0,from:1,said:{},asked:{},watch:null,timer:null,lastReroute:0,start:Date.now()};
  nav.reps=repsOnRoute();
  mode='navstart';mode='nav';routes=[r];sel=0;drawRoutes();render();
  speak('C\'est parti. '+instr(r.steps[1]||r.steps[0]||{}));
  if(sim){let last=performance.now();nav.timer=setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;
      nav.along=Math.min(total,nav.along+dt*14*4);const p=pointAt(r.coords,cum,nav.along);update([p[0],p[1]],p[2],50,true)},250)}
  else if(navigator.geolocation){nav.watch=navigator.geolocation.watchPosition(p=>{const c=p.coords;update([c.longitude,c.latitude],c.heading,c.speed!=null?c.speed*3.6:null,false)},
      ()=>toast('Position indisponible : le guidage a besoin de la localisation.'),{enableHighAccuracy:true,maximumAge:1000})}
  else toast('Localisation indisponible : essaie « Simuler le trajet ».');
  update(r.coords[0],bearing(r.coords[0],r.coords[Math.min(1,r.coords.length-1)]),null,true);
}
function showAlert(){
  const A=$('#alert');if(!nav){A.hidden=true;return}
  const ahead=nav.reps.filter(o=>alive(o.x)&&o.along>nav.along-15&&o.along-nav.along<700).sort((a,b)=>a.along-b.along)[0];
  if(!ahead){A.hidden=true;return}
  const d=Math.max(0,ahead.along-nav.along),x=ahead.x,c=CAT[x.k];
  if(d<500&&!nav.said['r'+x.id]){nav.said['r'+x.id]=1;speak(c.l+' signalé dans '+sayDist(d))}
  const key=x.id+(nav.asked[x.id]?'a':'');
  if(A.dataset.key!==key){A.dataset.key=key;A.innerHTML=`${catIcon(x.k,40)}<span style="flex:1"><b id="adist"></b><small>${c.l} · ${esc(x.sub)} · ${ago(x.t)}</small></span>`+
    (nav.asked[x.id]?'<small>Merci !</small>':`<button class="sm" data-aup="${x.id}">Toujours là</button><button class="sm" data-adown="${x.id}">Plus là</button>`)}
  $('#adist').textContent=d<20?'Ici':km(d);A.hidden=false;A.style.top=Math.round($('#banner').getBoundingClientRect().bottom+8)+'px';
}
$('#alert').onclick=e=>{const t=e.target.closest('button');if(!t||!nav)return;const id=t.dataset.aup||t.dataset.adown;nav.asked[id]=1;vote(id,!!t.dataset.aup);showAlert()};
function update(p,head,kmh,simulated){
  if(!nav)return;const {r,cum,total}=nav;
  if(!simulated){const s=snap(r.coords,cum,p,1);nav.along=s.along;
    if(s.off>60&&Date.now()-nav.lastReroute>15000){nav.lastReroute=Date.now();toast('Nouvel itinéraire…');me=p;const keep=place;
      getRoutes(p).then(ok=>{if(ok&&nav&&place===keep){const was=nav.sim;finishNav(false);sel=0;startNav(was)}});}}
  if(nav.along>nav.last){stats.km+=(nav.along-nav.last)/1000;nav.last=nav.along}
  if(head==null||isNaN(head))head=pointAt(r.coords,cum,nav.along)[2];
  setMe(p,head);
  map.easeTo({center:p,bearing:head,pitch:50,zoom:17,duration:simulated?250:900,easing:t=>t,padding:{top:200,bottom:120}});
  const remaining=Math.max(0,total-nav.along);
  let i=nav.stepAt.findIndex(d=>d>nav.along+3);if(i<0)i=r.steps.length-1;
  const step=r.steps[i]||{},next=r.steps[i+1],dNext=Math.max(0,(nav.stepAt[i]??total)-nav.along);
  $('#barrow').innerHTML=arrowSvg(step,40);$('#bdist').textContent=step.maneuver&&step.maneuver.type==='arrive'?km(remaining):km(dNext);$('#btext').textContent=instr(step);
  $('#bnext').textContent=next?'Puis : '+instr(next):'Destination ensuite';
  const left=r.duration*(remaining/total);$('#eta').textContent=hhmm(left);$('#rem').textContent=mins(left)+' · '+km(remaining);
  $('#spv').textContent=kmh!=null?Math.round(kmh):'–';
  if(dNext<220&&dNext>120&&!nav.said[i+'a']){nav.said[i+'a']=1;speak('Dans '+sayDist(dNext)+', '+instr(step))}
  if(dNext<40&&!nav.said[i+'b']){nav.said[i+'b']=1;speak(instr(step))}
  showAlert();
  if(remaining<25){speak('Tu es arrivé.');toast('Tu es arrivé à destination.');finishNav(true);close()}
}
function finishNav(done){if(!nav)return;keepAwake(false);
  if(done||nav.along>200){trips.unshift({name:place?place.name:'Trajet',sub:place?place.sub:'',lat:place?place.lat:0,lon:place?place.lon:0,m:Math.round(nav.along),s:Math.round((Date.now()-nav.start)/1000),date:Date.now()});trips=trips.slice(0,30);store.set('trips',trips);stats.trips++}
  store.set('stats',stats);clearInterval(nav.timer);if(nav.watch!=null)navigator.geolocation.clearWatch(nav.watch);nav=null;
  map.easeTo({pitch:0,bearing:0,duration:600,padding:{top:0,bottom:0}});arrowEl.firstChild.style.transform='';$('#alert').hidden=true;$('#alert').dataset.key=''}
$('#stop').onclick=()=>{finishNav(false);close()};
$('#voice').onclick=()=>{voiceOn=!voiceOn;store.set('voice',voiceOn);$('#voice').textContent='Voix : '+(voiceOn?'oui':'non')};
$('#voice').textContent='Voix : '+(voiceOn?'oui':'non');
$('#share').onclick=async()=>{const t=`J'arrive à ${$('#eta').textContent}${place?' ('+place.name+')':''}.`;
  try{if(navigator.share){await navigator.share({text:t});return}await navigator.clipboard.writeText(t);toast('Copié : « '+t+' »')}catch(e){toast(t)}};

/* ---------- recherche ---------- */
let found=[];
$('#sf').onsubmit=async e=>{
  e.preventDefault();const q=$('#q').value.trim();if(!q)return;
  const Rr=$('#res');Rr.innerHTML='<li><p class="mute" style="padding:10px 12px">Recherche…</p></li>';Rr.classList.add('on');
  try{
    const c=map.getCenter(),r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&accept-language=fr&q=${encodeURIComponent(q)}&viewbox=${c.lng-1},${c.lat+1},${c.lng+1},${c.lat-1}`);
    if(!r.ok)throw 0;const j=await r.json();
    found=j.map(x=>{const parts=String(x.display_name||'').split(', ');const t=x.addresstype;return{name:parts[0]||q,sub:parts.slice(1,4).join(', '),lat:+x.lat,lon:+x.lon,zoom:t==='country'?5:t==='state'||t==='region'?7:t==='city'||t==='town'||t==='village'?12:16}});
    Rr.innerHTML=found.length?found.map((f,i)=>`<li><button data-f="${i}">${esc(f.name)}<small>${esc(f.sub)}</small></button></li>`).join(''):'<li><p class="mute" style="padding:10px 12px">Aucun résultat.</p></li>';
  }catch(err){Rr.innerHTML='<li><p class="mute" style="padding:10px 12px">La recherche ne répond pas. Vérifie ta connexion.</p></li>'}
};
$('#res').onclick=e=>{const b=e.target.closest('[data-f]');if(!b)return;$('#res').classList.remove('on');$('#q').blur();openPlace(found[+b.dataset.f],true)};

$('#recenter').onclick=()=>locate(true);
$('#north').onclick=()=>map.easeTo({bearing:0,pitch:0});
$('#world').onclick=()=>map.flyTo({center:[10,25],zoom:1.3});
$('#theme').onclick=()=>{theme=theme==='jour'?'nuit':'jour';store.set('theme',theme);recolor();if(mode==='profile')render()};
addEventListener('resize',sizeSheet);
/* ---------- écran allumé pendant le guidage ---------- */
let wake=null,wantWake=false;
async function keepAwake(on){wantWake=on;
  try{if(on&&'wakeLock' in navigator&&!wake){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null})}
    if(!on&&wake){await wake.release();wake=null}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&wantWake)keepAwake(true)});

/* ---------- installation sur l'écran d'accueil ---------- */
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iphone|ipad|ipod/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let installEvt=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(mode==='idle')render()});
function installHint(){
  if(standalone||store.get('hideInstall',false))return '';
  if(installEvt)return `<div class="install"><span><b>Installe ${APP_NAME}</b><small>Elle s'ouvrira comme une vraie app, en plein écran.</small></span><button class="sm" data-install>Installer</button><button class="x" data-noinstall aria-label="Masquer">${X}</button></div>`;
  if(isIOS)return `<div class="install"><span><b>Installe ${APP_NAME} sur ton iPhone</b><small>Dans Safari : bouton Partager, puis « Sur l'écran d'accueil ».</small></span><button class="x" data-noinstall aria-label="Masquer">${X}</button></div>`;
  return '';
}
$('#sheet').addEventListener('click',async e=>{const t=e.target.closest('button');if(!t)return;
  if(t.hasAttribute('data-noinstall')){store.set('hideInstall',true);render()}
  if(t.hasAttribute('data-install')&&installEvt){installEvt.prompt();try{await installEvt.userChoice}catch(x){}installEvt=null;render()}});

/* ---------- démarrage rapide et hors ligne (service worker) ---------- */
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

reports=reports.filter(alive);drawReports();render();locate(false);
}
}
