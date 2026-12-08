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

/* Couleurs de la carte : clair = tout blanc, sombre = tout noir */
const PAL={
  jour:{water:'#CFE6F5',waterLine:'#B5D7EE',green:'#E3F1DE',build:'#F0F1F3',land:'#FAFAFA',major:'#FFE7A3',majorCase:'#E9C462',road:'#FFFFFF',roadCase:'#D9DCE1',label:'#3A3F47',halo:'#FFFFFF'},
  nuit:{water:'#0C1E2E',waterLine:'#123049',green:'#0A160D',build:'#15161A',land:'#060606',major:'#4D4020',majorCase:'#2E2612',road:'#2A2C31',roadCase:'#18191C',label:'#D9DCE1',halo:'#000000'}
};
const CAT={
  acc:{l:'Accident',c:'#D93036',fg:'#FFFFFF',ttl:120,p:'<path fill="currentColor" fill-opacity=".22" d="M4 17v-4.2l2-4.3A2 2 0 0 1 7.8 7.4h8.4a2 2 0 0 1 1.8 1.1l2 4.3V17z"/><path d="M4.4 12.8h15.2M7 17v2M17 17v2M12 1.8v2.6M7.3 2.8l1.2 2M16.7 2.8l-1.2 2"/>',sub:['Léger','Grave','Sur l’autre voie']},
  bou:{l:'Bouchon',c:'#E8A317',fg:'#15181D',ttl:30,p:'<rect fill="currentColor" fill-opacity=".22" x="2" y="8.5" width="6.2" height="7.5" rx="2"/><rect fill="currentColor" fill-opacity=".22" x="8.9" y="8.5" width="6.2" height="7.5" rx="2"/><rect fill="currentColor" fill-opacity=".22" x="15.8" y="8.5" width="6.2" height="7.5" rx="2"/><path d="M4 18.5h.01M11 18.5h.01M18 18.5h.01" stroke-width="2.6"/>',sub:['Ralenti','Dense','À l’arrêt']},
  pol:{l:'Police',c:'#2C4FB8',fg:'#FFFFFF',ttl:60,p:'<path fill="currentColor" fill-opacity=".22" d="M12 2.8l7.2 3v5.4c0 4.9-3.4 8.5-7.2 10-3.8-1.5-7.2-5.1-7.2-10V5.8z"/><path d="M12 8.3l1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z" fill="currentColor" stroke-width="1"/>',sub:['Contrôle','Visible','Caché']},
  tra:{l:'Travaux',c:'#EF6C1A',fg:'#FFFFFF',ttl:10080,p:'<path fill="currentColor" fill-opacity=".22" d="M9.6 3.5h4.8l4.3 15.5H5.3z"/><path d="M8.2 9.8h7.6M7 14.2h10M3.5 19.5h17"/>',sub:['Une voie fermée','Alternat','Chaussée abîmée']},
  dan:{l:'Danger',c:'#15181D',fg:'#FFB320',ttl:120,p:'<path fill="currentColor" fill-opacity=".22" d="M10.3 3.9a2 2 0 0 1 3.4 0l8 13.9A2 2 0 0 1 20 20.8H4a2 2 0 0 1-1.7-3z"/><path d="M12 9.5v4.5M12 17.2v.1" stroke-width="2.4"/>',sub:['Objet sur la route','Véhicule arrêté','Nids-de-poule']},
  fer:{l:'Route fermée',c:'#6B7280',fg:'#FFFFFF',ttl:1440,p:'<circle fill="currentColor" fill-opacity=".22" cx="12" cy="12" r="9"/><path d="M7 12h10" stroke-width="3"/>',sub:['Toute la route','Un seul sens','Déviation en place']}
};
const catIcon=(k,s)=>`<span class="cat" style="width:${s}px;height:${s}px;background:${CAT[k].c};color:${CAT[k].fg}"><svg width="${Math.round(s*.55)}" height="${Math.round(s*.55)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CAT[k].p}</svg></span>`;
const FUELS=[['gazole','Gazole'],['e10','SP95-E10'],['sp95','SP95'],['sp98','SP98'],['e85','E85'],['gplc','GPL']];
/* Prix de secours (approximatifs) si aucune station n'est chargée */
const FUEL_FALLBACK={gazole:1.75,e10:1.78,sp95:1.85,sp98:1.92,e85:0.85,gplc:1.05,elec:0.30};
const CAR_ENERGY=[...FUELS,['elec','Électrique']];
const TOLL_EUR_KM=0.11; /* tarif moyen approximatif des autoroutes françaises, voiture */
const LEVELS=[[0,'Débutant'],[50,'Régulier'],[200,'Habitué'],[500,'Expert'],[1500,'Légende de la route']];
const SOUND=[['normal','Normal','Toutes les annonces : directions et alertes'],['less','Moins bavard','Seulement juste avant de tourner, et les alertes'],['alerts','Alertes seulement','Signalements et dos d’âne, sans les directions'],['off','Muet','Aucun son']];
/* Jour / nuit : par défaut l'app passe toute seule en sombre au coucher du soleil et en clair au lever
   (calculés pour l'endroit où tu es). Le bouton lune/soleil force l'autre mode jusqu'au prochain lever ou coucher. */
let autoTheme=store.get('autoTheme',true);
function soleil(lat,lon,date){ // heures de lever et de coucher du soleil (méthode de SunCalc, licence BSD)
  const rad=Math.PI/180,J1970=2440588,J2000=2451545,dayMs=864e5;
  const toJ=d=>d.valueOf()/dayMs-0.5+J1970,fromJ=j=>new Date((j+0.5-J1970)*dayMs);
  const lw=-lon*rad,phi=lat*rad,n=Math.round(toJ(date)-J2000-0.0009-lw/(2*Math.PI)),ds=0.0009+lw/(2*Math.PI)+n;
  const M=rad*(357.5291+0.98560028*ds),C=rad*(1.9148*Math.sin(M)+0.02*Math.sin(2*M)+0.0003*Math.sin(3*M));
  const L=M+C+rad*102.9372+Math.PI,dec=Math.asin(Math.sin(L)*Math.sin(rad*23.4397));
  const noon=J2000+ds+0.0053*Math.sin(M)-0.0069*Math.sin(2*L);
  const w=Math.acos((Math.sin(-0.833*rad)-Math.sin(phi)*Math.sin(dec))/(Math.cos(phi)*Math.cos(dec)));
  const set=J2000+0.0009+(w+lw)/(2*Math.PI)+n+0.0053*Math.sin(M)-0.0069*Math.sin(2*L);
  return {lever:fromJ(noon-(set-noon)),coucher:fromJ(set)}}
function ouSuisJe(){try{if(typeof me!=='undefined'&&me)return{lat:me[1],lon:me[0]}}catch(e){}return{lat:45.159,lon:1.533}}
function themeSoleil(t=new Date()){const p=ouSuisJe(),s=soleil(p.lat,p.lon,t);if(isNaN(s.lever)||isNaN(s.coucher))return'jour';return t>=s.lever&&t<s.coucher?'jour':'nuit'}
function prochainChangement(){const p=ouSuisJe(),n=new Date(),s=soleil(p.lat,p.lon,n);
  if(n<s.lever)return s.lever;if(n<s.coucher)return s.coucher;return soleil(p.lat,p.lon,new Date(n.getTime()+864e5)).lever}
function themeVoulu(){if(!autoTheme)return store.get('theme','jour');
  const f=store.get('themeForce',null);if(f&&Date.now()<f.jusqu)return f.t;return themeSoleil()}
let theme=themeVoulu();
/* Mes lieux (js/lieux.js) : les positions déjà trouvées sont gardées en mémoire */
const LIEUX=(window.MES_LIEUX||[]).filter(x=>x&&x.nom).map(x=>{const g=store.get('geo',{})[x.adresse];return g&&!isFinite(x.lat)?{...x,lon:g[0],lat:g[1]}:{...x}});
const EVTS=(window.EVENEMENTS||[]).filter(x=>x&&x.titre);
const lieuPlace=x=>({name:x.nom,sub:[x.note,x.adresse].filter(Boolean).join(' · '),lat:x.lat,lon:x.lon,zoom:17});

let voiceMode=store.get('voiceMode',store.get('voice',true)?'normal':'off');
let car=Object.assign({nom:'',fuel:'gazole',conso:6.5},store.get('car',{}));
const soundLabel=()=>(SOUND.find(x=>x[0]===voiceMode)||SOUND[0])[1];
const km=m=>m<1000?Math.round(m/10)*10+' m':(m/1000).toFixed(m<10000?1:0).replace('.',',')+' km';
const mins=s=>{const m=Math.max(1,Math.round(s/60));return m<60?m+' min':Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')};
const hhmm=s=>new Date(Date.now()+s*1000).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
const ago=t=>{const m=Math.round((Date.now()-t)/60000);return m<1?'à l’instant':m<60?'il y a '+m+' min':m<1440?'il y a '+Math.round(m/60)+' h':'il y a '+Math.round(m/1440)+' j'};
const eur=(p,d)=>p.toFixed(d).replace('.',',')+' €';
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('on'),3000)}
function speak(t,kind){kind=kind||'info';if(voiceMode==='off'||(voiceMode==='alerts'&&kind!=='alert')||(voiceMode==='less'&&kind!=='near'&&kind!=='alert'))return;try{const u=new SpeechSynthesisUtterance(t);u.lang='fr-FR';speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
const sayDist=m=>km(m).replace(' m',' mètres').replace(' km',' kilomètres');
const I=(k,s=22)=>`<svg class="i" width="${s}" height="${s}" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const X=I('x',20);
const GO=I('go');
const SEARCH=I('search',20);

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
/* Arrondit les virages du tracé (affichage seulement) : coupe chaque angle
   sur quelques mètres et le remplace par une courbe douce. */
function smooth(c){
  if(c.length<3)return c;let pts=c;
  for(let it=0;it<3;it++){const out=[pts[0]];
    for(let i=1;i<pts.length-1;i++){const a=pts[i-1],b=pts[i],n=pts[i+1];
      const t1=Math.min(.25,7/Math.max(dist(a,b),1)),t2=Math.min(.25,7/Math.max(dist(b,n),1));
      out.push([b[0]+(a[0]-b[0])*t1,b[1]+(a[1]-b[1])*t1],[b[0]+(n[0]-b[0])*t2,b[1]+(n[1]-b[1])*t2])}
    out.push(pts[pts.length-1]);pts=out}
  return pts}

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
function verb(s){return instr({...s,name:''}).replace(/ · $/,'')}
/* Panneaux : autoroutes (A) en rouge, toutes les autres routes en jaune */
function shieldsHtml(ref){return String(ref||'').split(';').map(x=>x.trim()).filter(r=>r&&!/^E\s?\d/i.test(r)).slice(0,2).map(r=>`<span class="shield${/^A\s?\d/i.test(r)?' A':''}">${esc(r.replace(/^([A-Z])\s*/i,'$1 '))}</span>`).join('')}
function roadHtml(s){const parts=[];const sh=shieldsHtml(s.ref);if(sh)parts.push(sh);
  if(s.exits)parts.push(`<span class="exit">Sortie ${esc(String(s.exits).split(';')[0])}</span>`);
  if(s.name&&!(sh&&s.ref&&s.name.replace(/\s/g,'')===String(s.ref).split(';')[0].replace(/\s/g,'')))parts.push(`<span>${esc(s.name)}</span>`);
  if(s.destinations)parts.push(`<span>→ ${esc(String(s.destinations).split(':').pop().split(',').slice(0,2).join(', '))}</span>`);
  return parts.join('')}
function lanesHtml(step){const ls=step&&step.intersections&&step.intersections[0]&&step.intersections[0].lanes;if(!ls||ls.length<2)return '';
  return ls.map(l=>{const ind=(l.indications||['straight'])[0];const r=ROT[ind==='none'?'straight':ind]??0;const c=l.valid?'#15181D':'#7A8089';
    return `<span class="lane${l.valid?' ok':''}"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${c}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(${r}deg)"><path d="M12 21V5M6 11l6-6 6 6"/></svg></span>`}).join('')}
function arrowSvg(s,size){const m=(s&&s.maneuver)||{};
  if(m.type==='arrive')return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#15181D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>`;
  if(/roundabout|rotary/.test(m.type||''))return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#15181D" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="4"/><path d="M12 22v-8M16 10h5M18 7l3 3-3 3"/></svg>`;
  const r=ROT[m.modifier]??0;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#15181D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="transform:rotate(${r}deg)"><path d="M12 21V4M6 10l6-6 6 6"/></svg>`}

if(!window.maplibregl){toast('La carte ne peut pas charger ici : ouvre ce fichier dans Chrome ou Safari, avec Internet.')}
else{
const map=new maplibregl.Map({container:'map',style:'https://tiles.openfreemap.org/styles/liberty',center:BRIVE,zoom:13,attributionControl:{compact:true}});
// les mentions de la carte (OpenStreetMap, TomTom) restent derrière un petit « i » replié, au lieu d'un texte affiché en bas à droite
const replierMentions=()=>document.querySelectorAll('.maplibregl-ctrl-attrib.maplibregl-compact-show').forEach(e=>{e.classList.remove('maplibregl-compact-show');e.removeAttribute('open')});
map.on('load',()=>setTimeout(replierMentions,300));

/* ---------- style de la carte ---------- */
const ROADS=/road|highway|street|bridge|tunnel|motorway|trunk|primary|secondary|tertiary|minor|service|path|track/;
function paint(id,p,v){try{map.setPaintProperty(id,p,v)}catch(e){}}
function recolor(){
  const P=PAL[theme],layers=(map.getStyle()||{}).layers||[];
  for(const L of layers){
    const id=L.id.toLowerCase(),t=L.type;
    if(/^(itin|trafic|bumps)/.test(id))continue;
    if(t==='background')paint(L.id,'background-color',P.land);
    else if(t==='fill'){
      if(id.includes('water'))paint(L.id,'fill-color',P.water);
      else if(/park|wood|grass|forest|landcover|green|scrub|meadow/.test(id))paint(L.id,'fill-color',P.green);
      else if(id.includes('building'))paint(L.id,'fill-color',P.build);
      else if(/landuse|residential|aeroway|area/.test(id))paint(L.id,'fill-color',P.land);
    }
    else if(t==='fill-extrusion')paint(L.id,'fill-extrusion-color',P.build);
    else if(t==='line'){
      if(/_rail$/.test(id))paint(L.id,'line-color',theme==='nuit'?'#2B2E34':'#D3D6DB');
      else if(id.includes('water'))paint(L.id,'line-color',P.waterLine);
      else if(ROADS.test(id)&&!/rail|transit/.test(id)){
        const major=/motorway|trunk|primary/.test(id),cas=id.includes('casing');
        paint(L.id,'line-color',cas?(major?P.majorCase:P.roadCase):(major?P.major:P.road));
      }
    }
    else if(t==='symbol'){paint(L.id,'text-color',P.label);paint(L.id,'text-halo-color',P.halo)}
  }
  applyThemeUI();
}
function applyThemeUI(){
  document.body.classList.toggle('dark',theme==='nuit');
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=theme==='nuit'?'#000000':'#FFFFFF';
  $('#theme').setAttribute('aria-label',theme==='jour'?'Passer en mode sombre':'Passer en mode clair');$('#theme').innerHTML=I(theme==='jour'?'moon':'sun');
}
/* Routes et chemins aux bouts et virages arrondis */
function roundRoads(){for(const L of (map.getStyle()||{}).layers||[]){if(L.type==='line'&&ROADS.test(L.id.toLowerCase())){try{map.setLayoutProperty(L.id,'line-join','round');map.setLayoutProperty(L.id,'line-cap','round')}catch(e){}}}}
function french(){
  for(const L of (map.getStyle()||{}).layers||[]){
    if(L.type!=='symbol')continue;
    try{const tf=map.getLayoutProperty(L.id,'text-field');if(tf&&JSON.stringify(tf).includes('name'))map.setLayoutProperty(L.id,'text-field',['coalesce',['get','name:fr'],['get','name:latin'],['get','name']])}catch(e){}
  }
}
/* Carte épurée : que les routes pour voitures, sans pointillés,
   voie ferrée discrète, numéros de départementales cachés en ville */
function cleanMap(){
  const st=map.getStyle();if(!st)return;
  const hide=/path_pedestrian|road_area_pattern|hatching|park_outline|waterway_tunnel|landcover_wetland|one_way_arrow|boundary_3|aeroway_taxiway/;
  const notTrack=['!=',['get','class'],'track'];
  for(const L of st.layers){const id=L.id;
    try{
      if(hide.test(id)){map.setLayoutProperty(id,'visibility','none');continue}
      if(L.type==='line'&&L.paint&&L.paint['line-dasharray']!==undefined)map.setPaintProperty(id,'line-dasharray',null);
      if(/service_track/.test(id))map.setFilter(id,L.filter?['all',L.filter,notTrack]:notTrack);
      if(/_rail$/.test(id)&&L.type==='line'){map.setPaintProperty(id,'line-color',theme==='nuit'?'#2B2E34':'#D3D6DB');map.setPaintProperty(id,'line-width',['interpolate',['linear'],['zoom'],10,0.6,16,1.6,20,2.5])}
    }catch(e){}
  }
  /* numéros de route : autoroutes (A), nationales (N) et européennes partout,
     les départementales seulement en vue éloignée */
  const sh=st.layers.find(l=>l.id==='road_shield');
  if(sh&&!map.getLayer('road_shield_d')){
    const big=['match',['slice',['to-string',['get','ref']],0,1],['A','N','E','M'],true,false];
    try{map.setFilter('road_shield',sh.filter?['all',sh.filter,big]:big);
      map.addLayer({...sh,id:'road_shield_d',maxzoom:11,filter:sh.filter?['all',sh.filter,['!',big]]:['!',big]},'road_shield')}catch(e){}
  }
}
function hidePOI(){
  for(const L of (map.getStyle()||{}).layers||[]){
    if(L.type==='symbol'&&/poi|transit|bus|railway|station|aerialway|ferry|airport|aerodrome/.test(L.id.toLowerCase())){try{map.setLayoutProperty(L.id,'visibility','none')}catch(e){}}
  }
}
function bumpImage(){
  const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');
  x.lineJoin='round';x.beginPath();x.moveTo(24,4);x.lineTo(45,42);x.lineTo(3,42);x.closePath();x.fillStyle='#fff';x.fill();x.lineWidth=5;x.strokeStyle='#C8102E';x.stroke();
  x.beginPath();x.moveTo(12,35);x.lineTo(17,35);x.quadraticCurveTo(24,22,31,35);x.lineTo(36,35);x.lineWidth=3.5;x.strokeStyle='#15181D';x.lineCap='round';x.stroke();
  return x.getImageData(0,0,48,48);
}
const EMPTY={type:'FeatureCollection',features:[]};
function addBumpLayer(){
  if(map.getSource('bumps'))return;
  try{if(!map.hasImage('bump'))map.addImage('bump',bumpImage(),{pixelRatio:2})}catch(e){}
  map.addSource('bumps',{type:'geojson',data:EMPTY});
  map.addLayer({id:'bumps-icon',type:'symbol',source:'bumps',minzoom:14,layout:{'icon-image':'bump','icon-size':['interpolate',['linear'],['zoom'],14,.7,18,1.1],'icon-allow-overlap':true}});
}
/* Trajet : un seul trait bleu, bords et virages arrondis */
const W=(a,b,c)=>['interpolate',['exponential',1.5],['zoom'],10,a,15,b,19,c];
const BLUE='#2F80FF',BLUE_DONE='#A9C4F2';
function addRouteLayers(){
  if(map.getSource('itin'))return;
  map.addSource('itin',{type:'geojson',data:EMPTY,lineMetrics:true});
  const L={'line-cap':'round','line-join':'round'},S=['==',['get','sel'],true];
  map.addLayer({id:'itin-alt',type:'line',source:'itin',filter:['!',S],layout:L,paint:{'line-color':'#9DB4D6','line-width':W(5,9,20),'line-opacity':.85}});
  map.addLayer({id:'itin-line',type:'line',source:'itin',filter:S,layout:L,paint:{'line-width':W(6,11,24),'line-gradient':['interpolate',['linear'],['line-progress'],0,BLUE,1,BLUE]}});
  map.on('click','itin-alt',e=>{const f=e.features&&e.features[0];if(f&&mode==='route')pick(f.properties.i)});
}
function setProgress(p){if(!map.getLayer('itin-line'))return;
  paint('itin-line','line-gradient',p>0.001&&p<0.999?['step',['line-progress'],BLUE_DONE,p,BLUE]:['interpolate',['linear'],['line-progress'],0,p>=0.999?BLUE_DONE:BLUE,1,p>=0.999?BLUE_DONE:BLUE])}

/* ---------- trafic en direct (TomTom) ---------- */
const TT=((window.CONFIG||{}).tomtomKey||'').trim();
let trafficOn=store.get('trafficOn',true);
function addTraffic(){
  if(!TT||map.getSource('trafic'))return;
  map.addSource('trafic',{type:'raster',tileSize:256,minzoom:6,maxzoom:20,attribution:'Trafic © TomTom',
    tiles:['https://api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?tileSize=256&thickness=10&key='+encodeURIComponent(TT)]});
  setTimeout(replierMentions,300); // la mention TomTom s'ajoute : on la garde repliée
  map.addLayer({id:'trafic',type:'raster',source:'trafic',minzoom:9,layout:{visibility:trafficOn?'visible':'none'},paint:{'raster-opacity':.9}},map.getLayer('itin-alt')?'itin-alt':undefined);
}
function setTraffic(on){trafficOn=on;store.set('trafficOn',on);$('#traffic').setAttribute('aria-pressed',!!(on&&TT));try{map.setLayoutProperty('trafic','visibility',on?'visible':'none')}catch(e){}}
$('#traffic').onclick=()=>{if(!TT){toast('Trafic en direct : ajoute ta clé TomTom gratuite dans js/config.js (voir le guide).');return}setTraffic(!trafficOn);toast(trafficOn?'Trafic affiché : vert fluide, orange ralenti, rouge bouché.':'Trafic masqué.')};
$('#traffic').setAttribute('aria-pressed',!!(trafficOn&&TT));
map.on('style.load',()=>{cleanMap();recolor();roundRoads();french();hidePOI();addRouteLayers();addTraffic();addBumpLayer();drawRoutes();drawBumps()});
map.on('error',()=>{if(!recolor.warned){recolor.warned=true;toast('Une partie de la carte n\'a pas chargé. Vérifie ta connexion.')}});
applyThemeUI();

/* ---------- état ---------- */
let mode='idle',place=null,routes=[],sel=0,me=null,meMarker=null,destMarker=null,fromBrive=false,avoidTolls=store.get('avoidTolls',false),found=null,lastQuery='';
let homes=store.get('homes',{}),recent=store.get('recent',[]),favs=store.get('favs',[]),trips=store.get('trips',[]);
let stats=Object.assign({pts:0,reports:0,confirms:0,km:0,trips:0},store.get('stats',{}));
let reports=store.get('reports',[]);
let parked=store.get('parked',null),arrived=null,evOn=store.get('evOn',car.fuel==='elec');

/* Curseur : flèche de navigation, sans rond autour */
const meEl=document.createElement('div');
meEl.innerHTML='<svg class="me-arrow" viewBox="0 0 44 44" aria-label="Ma position"><path d="M22 3 L37 38 L22 30 L7 38 Z" fill="#9CA3AF" stroke="#FFFFFF" stroke-width="3.2" stroke-linejoin="round"/><path d="M22 9 L22 28.5 L11.5 34 Z" fill="#6B7280"/></svg>';
let meHead=0;
function setMe(ll,head){me=ll;if(head!=null&&!isNaN(head))meHead=head;
  if(!meMarker)meMarker=new maplibregl.Marker({element:meEl,rotationAlignment:'map',pitchAlignment:'map'}).setLngLat(ll).addTo(map);else meMarker.setLngLat(ll);
  meMarker.setRotation(meHead)}
/* Hors guidage : on « colle » la position à la route la plus proche */
let snapAt=null,snapBusy=false,lastRaw=null;
async function snapRoad(raw,head){
  lastRaw=raw;
  if(snapBusy||(snapAt&&dist(snapAt,raw)<6))return;
  snapBusy=true;snapAt=raw;
  try{const r=await fetch(`https://router.project-osrm.org/nearest/v1/driving/${raw[0]},${raw[1]}?number=1`);const j=await r.json();
    const w=j&&j.waypoints&&j.waypoints[0];
    if(!nav&&w&&w.distance<40)setMe(w.location,head);else if(!nav)setMe(raw,head)}
  catch(e){if(!nav)setMe(raw,head)}finally{snapBusy=false}
}
let idleWatch=null;
function watchMe(){
  if(!navigator.geolocation||idleWatch!=null)return;
  idleWatch=navigator.geolocation.watchPosition(p=>{if(nav)return;const raw=[p.coords.longitude,p.coords.latitude];if(!me)setMe(raw,p.coords.heading);snapRoad(raw,p.coords.heading)},()=>{},{enableHighAccuracy:true,maximumAge:2000});
}
function locate(fly){
  if(!navigator.geolocation){if(fly)toast('La localisation n\'est pas disponible sur cet appareil.');return}
  watchMe();
  navigator.geolocation.getCurrentPosition(p=>{const raw=[p.coords.longitude,p.coords.latitude];if(!me)setMe(raw);snapRoad(raw);if(fly)map.flyTo({center:raw,zoom:15})},
    ()=>{if(fly)toast('Position refusée ou indisponible : autorise la localisation dans ton navigateur.')},{enableHighAccuracy:true,timeout:10000});
}
const FLAG='<svg class="flag" viewBox="0 0 44 52" aria-hidden="true"><ellipse cx="9" cy="49" rx="7" ry="2.5" fill="#0005"/><rect x="7" y="6" width="4" height="43" rx="2" fill="#15181D"/><path d="M11 7 C 20 3, 26 11, 41 6 L 41 26 C 26 31, 20 23, 11 27 Z" fill="#fff"/><g fill="#15181D"><rect x="11" y="8" width="7.5" height="6"/><rect x="26" y="7.5" width="7.5" height="6"/><rect x="18.5" y="14" width="7.5" height="6"/><rect x="33.5" y="13.5" width="7.5" height="6"/><rect x="11" y="20" width="7.5" height="6"/><rect x="26" y="19.5" width="7.5" height="6"/></g><path d="M11 7 C 20 3, 26 11, 41 6 L 41 26 C 26 31, 20 23, 11 27 Z" fill="none" stroke="#15181D" stroke-width="2.5" stroke-linejoin="round"/><circle cx="9" cy="5" r="4" fill="#9CA3AF" stroke="#15181D" stroke-width="2"/></svg>';
function setDest(p){if(!destMarker){const e=document.createElement('div');e.innerHTML=FLAG;e.setAttribute('aria-label','Destination');destMarker=new maplibregl.Marker({element:e,anchor:'bottom-left',offset:[-9,0]})}destMarker.setLngLat([p.lon,p.lat]).addTo(map)}

/* ---------- points (avec animation) ---------- */
function celebrate(n,what,msg){
  const from=stats.pts;stats.pts+=n;if(what)stats[what]=(stats[what]||0)+1;store.set('stats',stats);
  const fx=$('#ptsfx');fx.innerHTML=`<b>+${n} <span id="ptsn">${from}</span> pts</b><small>${esc(msg||'')}</small>`;
  fx.classList.remove('on');void fx.offsetWidth;fx.classList.add('on');
  const t0=performance.now(),el=$('#ptsn');const step=now=>{const k=Math.min(1,(now-t0-250)/700);if(el)el.textContent=Math.round(from+n*Math.max(0,k));if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step);
  clearTimeout(celebrate.t);celebrate.t=setTimeout(()=>fx.classList.remove('on'),1900);
}
const level=()=>{let L=LEVELS[0],N=null;for(let i=0;i<LEVELS.length;i++){if(stats.pts>=LEVELS[i][0]){L=LEVELS[i];N=LEVELS[i+1]||null}}return {name:L[1],from:L[0],next:N}};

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
  if(rp.type==='sound'){
    P.innerHTML=`<button class="grab" data-rclose aria-label="Fermer"></button><div class="row between"><h2 style="font-size:28px">Son</h2><button class="x" data-rclose aria-label="Fermer">${X}</button></div>
    ${SOUND.map(([k,l,d])=>`<button class="sound" data-snd="${k}" aria-pressed="${k===voiceMode}"><span><b>${l}</b><small>${d}</small></span></button>`).join('')}`;
  }else if(rp.type==='new'){
    const c=CAT[rp.k];
    P.innerHTML=`<button class="grab" data-rclose aria-label="Fermer"></button><div class="row between"><h2 style="font-size:28px">Que se passe-t-il ?</h2><button class="x" data-rclose aria-label="Fermer">${X}</button></div>
    <p class="mute" style="margin-top:4px">${me?'Placé à ta position':'Position inconnue : placé au centre de la carte'}</p>
    <div class="grid3">${Object.keys(CAT).map(k=>`<button class="tile" data-k="${k}" aria-pressed="${k===rp.k}">${catIcon(k,42)}${CAT[k].l}</button>`).join('')}</div>
    <h3>Précise un peu</h3><div class="row">${c.sub.map((s,i)=>`<button class="sm" data-sub="${i}" aria-pressed="${i===rp.sub}">${s}</button>`).join('')}</div>
    <div style="margin-top:16px"><button class="big" data-send>Envoyer</button></div>`;
  }else{
    const r=reports.find(x=>x.id===rp.id);if(!r){rp=null;renderRP();return}
    P.innerHTML=`<button class="grab" data-rclose aria-label="Fermer"></button><div class="row between"><div class="row" style="flex-wrap:nowrap">${catIcon(r.k,48)}<span><h2>${CAT[r.k].l}</h2><small>${esc(r.sub)} · ${ago(r.t)}${r.up?' · confirmé '+r.up+' fois':''}</small></span></div><button class="x" data-rclose aria-label="Fermer">${X}</button></div>
    <h3>C’est toujours là ?</h3><div class="quick" style="margin-top:4px"><button class="big" data-up style="height:52px">Toujours là</button><button class="big alt" data-down style="height:52px">Plus là</button></div>`;
  }
}
function vote(id,up){const r=reports.find(x=>x.id===id);if(!r)return;if(up){r.up++;r.seen=Date.now()}else r.down++;saveReports();celebrate(2,'confirms','Merci pour ta confirmation');if(nav)nav.reps=repsOnRoute()}
$('#rpanel').onclick=e=>{
  const t=e.target.closest('button');if(!t||!rp)return;
  if(t.hasAttribute('data-rclose')){rp=null;renderRP();return}
  if(t.dataset.snd){voiceMode=t.dataset.snd;store.set('voiceMode',voiceMode);$('#voice').textContent='Son : '+soundLabel().toLowerCase();rp=null;renderRP();if(mode==='profile')render();speak('Son réglé','alert');return}
  if(t.dataset.k){rp.k=t.dataset.k;rp.sub=0;renderRP();return}
  if(t.dataset.sub!=null){rp.sub=+t.dataset.sub;renderRP();return}
  if(t.hasAttribute('data-send')){const c=map.getCenter(),pos=me||[c.lng,c.lat];
    reports.push({id:Date.now().toString(36),k:rp.k,sub:CAT[rp.k].sub[rp.sub],lat:pos[1],lon:pos[0],t:Date.now(),up:0,down:0});
    saveReports();rp=null;renderRP();celebrate(5,'reports','Signalement envoyé, merci !');if(nav)nav.reps=repsOnRoute();return}
  if(t.hasAttribute('data-up')||t.hasAttribute('data-down')){const id=rp.id;rp=null;renderRP();vote(id,t.hasAttribute('data-up'))}
};
$('#report').onclick=()=>{rp={type:'new',k:'bou',sub:1};renderRP()};
setInterval(()=>{const n=reports.length;reports=reports.filter(alive);if(reports.length!==n)saveReports()},60000);

/* ---------- prix de l'essence ---------- */
let fuelOn=store.get('fuelOn',true),fuelK=store.get('fuel',car.fuel||'gazole'),fuelMk=[],fuelAt=null,stations=[];
const price=v=>{const n=parseFloat(v);return v==null||isNaN(n)?null:n>10?n/1000:n};
const PUMP='<span class="pump"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M3 21h12M4 10h10"/><path d="M14 8h2a2 2 0 0 1 2 2v6a1.5 1.5 0 0 0 3 0V9l-3-3"/></svg></span>';
async function loadFuel(quiet){
  if(map.getZoom()<11){if(!quiet)toast('Zoome un peu pour voir les prix de l’essence.');return}
  const c=map.getCenter();fuelAt=[c.lng,c.lat];
  const w=`within_distance(geom, geom'POINT(${c.lng.toFixed(5)} ${c.lat.toFixed(5)})', 8km)`;
  try{const r=await fetch('https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets/prix-des-carburants-en-france-flux-instantane-v2/records?limit=100&where='+encodeURIComponent(w));
    if(!r.ok)throw 0;const j=await r.json();
    stations=(j.results||[]).map(s=>({ad:s.adresse||'Station',ville:s.ville||'',lat:s.geom?+s.geom.lat:NaN,lon:s.geom?+s.geom.lon:NaN,s}));
    if(!stations.length&&!quiet)toast('Pas de station ici (les prix couvrent la France).');
    drawFuel();if(mode==='route')render();
  }catch(e){if(!quiet)toast('Les prix de l’essence ne répondent pas pour le moment.')}
}
/* Prix moyen du carburant de ta voiture autour de toi */
function fuelPrice(k){if(k==='elec')return {p:FUEL_FALLBACK.elec,real:false};const ps=stations.map(x=>price(x.s[k+'_prix'])).filter(p=>p!==null);
  return ps.length?{p:ps.reduce((a,b)=>a+b,0)/ps.length,real:true}:{p:FUEL_FALLBACK[k]||1.8,real:false}}
function drawFuel(){
  fuelMk.forEach(m=>m.remove());fuelMk=[];
  $('#fuelchip').textContent=(FUELS.find(f=>f[0]===fuelK)||FUELS[0])[1]+' ▾';
  if(!fuelOn)return;
  const rows=stations.map(x=>({...x,p:price(x.s[fuelK+'_prix'])})).filter(x=>x.p!==null&&isFinite(x.lat)&&isFinite(x.lon)).sort((a,b)=>a.p-b.p);
  if(!rows.length)return;const lo=rows[0].p,hi=rows[rows.length-1].p;
  rows.forEach((x,i)=>{const t=hi>lo?(x.p-lo)/(hi-lo):0,b=document.createElement('button');
    b.className='fuel '+(i===0?'best':t<.5?'mid':'high');b.style.animationDelay=(i===0?'0s,.6s':Math.min(i*35,900)+'ms');
    b.innerHTML=PUMP+esc(eur(x.p,3));b.setAttribute('aria-label',x.ad+', '+eur(x.p,3)+(i===0?', la moins chère':''));
    ['mousedown','touchstart','click'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation()));
    b.addEventListener('click',()=>{if(mode!=='nav')openPlace({name:x.ad,sub:x.ville+' · '+(FUELS.find(f=>f[0]===fuelK)||[])[1]+' '+eur(x.p,3)+(i===0?' · la moins chère ici':''),lat:x.lat,lon:x.lon,zoom:16},false)});
    const m=new maplibregl.Marker({element:b}).setLngLat([x.lon,x.lat]).addTo(map);if(i===0)m.getElement().style.zIndex=3;fuelMk.push(m)});
}
$('#fuel').onclick=()=>{fuelOn=!fuelOn;store.set('fuelOn',fuelOn);$('#fuel').setAttribute('aria-pressed',fuelOn);$('#fuelchip').hidden=!fuelOn||mode==='nav';if(fuelOn)loadFuel();else drawFuel()};
$('#fuel').setAttribute('aria-pressed',fuelOn);$('#fuelchip').hidden=!fuelOn;
$('#fuelchip').onclick=()=>{const i=FUELS.findIndex(f=>f[0]===fuelK);fuelK=FUELS[(i+1)%FUELS.length][0];store.set('fuel',fuelK);drawFuel()};

/* ---------- dos d'âne (OpenStreetMap) ---------- */
let bumps=[],bumpAt=null,bumpBusy=false;
async function loadBumps(bb){
  if(bumpBusy)return [];bumpBusy=true;
  try{const q=`[out:json][timeout:20];node["traffic_calming"~"^(bump|hump|table|cushion|yes)$"](${bb[1].toFixed(4)},${bb[0].toFixed(4)},${bb[3].toFixed(4)},${bb[2].toFixed(4)});out 2000;`;
    const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)});
    if(!r.ok)throw 0;const j=await r.json();const got=(j.elements||[]).map(e=>[+e.lon,+e.lat]).filter(p=>isFinite(p[0]));
    const seen=new Set(bumps.map(p=>p.join()));got.forEach(p=>{if(!seen.has(p.join()))bumps.push(p)});if(bumps.length>6000)bumps=bumps.slice(-6000);
    drawBumps();return got;
  }catch(e){return []}finally{bumpBusy=false}
}
function navBumps(){if(!nav)return;nav.bumps=bumps.map(p=>snap(nav.r.coords,nav.cum,p,1)).filter(o=>o.off<15).map(o=>o.along).sort((a,b)=>a-b)}
function drawBumps(){navBumps();const s=map.getSource&&map.getSource('bumps');if(s)s.setData({type:'FeatureCollection',features:bumps.map(p=>({type:'Feature',properties:{},geometry:{type:'Point',coordinates:p}}))})}
let firstData=false;const initData=()=>{if(firstData)return;firstData=true;if(fuelOn)loadFuel(true);if(map.getZoom()>=14){const b=map.getBounds();bumpAt=[map.getCenter().lng,map.getCenter().lat];loadBumps([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()])}};
map.once('load',initData);map.once('idle',initData);setTimeout(initData,4000);
map.on('moveend',()=>{if(mode==='nav')return;const c=map.getCenter(),here=[c.lng,c.lat];
  if(fuelOn&&(!fuelAt||dist(fuelAt,here)>4000))loadFuel(true);
  if(map.getZoom()>=14&&(!bumpAt||dist(bumpAt,here)>700)){bumpAt=here;const b=map.getBounds();loadBumps([b.getWest(),b.getSouth(),b.getEast(),b.getNorth()])}});

/* ---------- commerces partenaires ---------- */
const partners=(window.PARTENAIRES||[]).filter(x=>x&&isFinite(x.lat)&&isFinite(x.lon)&&(!x.finAbonnement||new Date(x.finAbonnement+'T23:59:59')>=new Date()));
const initials=n=>String(n||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
const partnerPlace=x=>({name:x.nom,sub:[x.categorie,x.offre,x.adresse].filter(Boolean).join(' · '),lat:x.lat,lon:x.lon,zoom:17,partner:true});
partners.forEach(x=>{const b=document.createElement('button');b.className='partner';b.setAttribute('aria-label',x.nom+(x.offre?', '+x.offre:''));
  const logo=document.createElement('span');logo.className='logo';logo.style.background=x.couleur||'#15181D';
  if(x.logo&&/^https:\/\//.test(x.logo))logo.style.backgroundImage=`url("${encodeURI(x.logo)}")`;else logo.textContent=initials(x.nom);
  const nm=document.createElement('span');nm.textContent=x.nom;b.append(logo,nm);
  ['mousedown','touchstart','click'].forEach(ev=>b.addEventListener(ev,e=>e.stopPropagation()));
  b.addEventListener('click',()=>{if(mode!=='nav')openPlace(partnerPlace(x),false)});
  new maplibregl.Marker({element:b}).setLngLat([x.lon,x.lat]).addTo(map)});
let sponsoPick=null;
function sponsoRow(){const withOffer=partners.filter(x=>x.offre);if(!withOffer.length)return '';
  if(!sponsoPick)sponsoPick=withOffer[Math.floor(Math.random()*withOffer.length)];const x=sponsoPick;
  return `<button class="li" data-sponso><span class="ic" style="background:${esc(x.couleur||'#15181D')}"><b style="color:#fff;font:700 14px 'Barlow Condensed'">${esc(initials(x.nom))}</b></span><span>${esc(x.nom)} <span class="sponso">Sponsorisé</span><small>${esc(x.offre)}</small></span></button>`}

/* ---------- fiche du bas ---------- */
const ICON={car:`<path fill="currentColor" fill-opacity=".22" d="M4 16.5v-4l2.1-4.6A2 2 0 0 1 7.9 6.7h8.2a2 2 0 0 1 1.8 1.2l2.1 4.6v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z"/><path d="M4.4 12.5h15.2M6.5 17.5v2M17.5 17.5v2"/><circle fill="currentColor" stroke="none" cx="7.6" cy="14.8" r="1.1"/><circle fill="currentColor" stroke="none" cx="16.4" cy="14.8" r="1.1"/>`,cal:`<rect fill="currentColor" fill-opacity=".22" x="3" y="4.5" width="18" height="16.5" rx="2.5"/><path d="M3 9.5h18M8 2.5v4M16 2.5v4"/>`,home:`<path fill="currentColor" fill-opacity=".22" d="M3.5 10.5 12 3.5l8.5 7V19a1.5 1.5 0 0 1-1.5 1.5h-4v-6h-6v6H5A1.5 1.5 0 0 1 3.5 19z"/>`,work:`<rect fill="currentColor" fill-opacity=".22" x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 5v2M3 12.5h18"/>`,star:`<path fill="currentColor" fill-opacity=".22" d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>`,clock:`<circle fill="currentColor" fill-opacity=".22" cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>`,pin:`<path fill="currentColor" fill-opacity=".22" d="M12 21.5s-7-6.3-7-12a7 7 0 0 1 14 0c0 5.7-7 12-7 12z"/><circle cx="12" cy="9.5" r="2.5" fill="currentColor"/>`,route:`<path d="M8 19h5a4 4 0 0 0 0-8h-2a4 4 0 0 1 0-8h5" stroke-dasharray="0"/><circle fill="currentColor" stroke="none" cx="6" cy="19" r="2.4"/><circle fill="currentColor" stroke="none" cx="18" cy="3.5" r="2.4"/>`};
const ico=k=>`<span class="ic"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${ICON[k]}</svg></span>`;
const isFav=p=>p&&favs.some(f=>f.lat===p.lat&&f.lon===p.lon);
const placeRow=(p,attr,i,icon,q)=>`<li><button class="li" ${attr}="${i}">${ico(icon)}<span>${q?mark(p.name,q):esc(p.name)}<small>${esc(p.sub||'')}</small></span></button></li>`;
function sizeSheet(){const s=$('#sheet');const h=s.hidden||s.classList.contains('open')?0:s.offsetHeight;document.documentElement.style.setProperty('--sheet',h+'px')}
function searchBar(open){
  return open?`<form class="searchbar" id="sf" role="search"><label class="sfield">${SEARCH}<input id="q" value="${esc(lastQuery)}" placeholder="Où vas-tu ?" aria-label="Rechercher une adresse" autocomplete="off" enterkeyhint="search"></label><button class="x" type="button" data-collapse aria-label="Fermer">${X}</button></form>`
    :`<div class="searchbar"><button class="sfield" data-expand>${SEARCH}Où vas-tu ?</button><button class="avatar" data-profile aria-label="Mon profil">G</button></div>`}
function routeCosts(r){
  const elec=car.fuel==='elec',f=fuelPrice(car.fuel||'gazole'),L=r.distance/1000*(+car.conso||6.5)/100,fe=L*f.p;
  const out=[`<span class="cost">${elec?'Électricité':'Essence'} ${L.toFixed(1).replace('.',',')} ${elec?'kWh':'L'} · ${f.real?'':'≈ '}${eur(fe,2)}</span>`];
  out.push(r.tollKm>0.5?`<span class="cost">Péage ≈ ${eur(Math.max(1,Math.round(r.tollKm*TOLL_EUR_KM)),0)}</span>`:'<span class="cost">Sans péage</span>');
  return `<span class="costs">${out.join('')}</span>`}
function searchHome(){
      const q=k=>homes[k]?`<button class="q" data-home="${k}">${ico(k)}<span>${k==='home'?'Maison':'Travail'}<small>${esc(homes[k].name)}</small></span></button>`
        :`<button class="q" data-sethelp>${ico(k)}<span>${k==='home'?'Maison':'Travail'}<small>À définir</small></span></button>`;
      return `<div class="quick">${q('home')}${q('work')}</div>
      ${recent.length?`<h3>Récents</h3><ul class="list">${recent.slice(0,4).map((r,i)=>placeRow(r,'data-r',i,'clock')).join('')}</ul>`:''}
      ${LIEUX.some(x=>isFinite(x.lat))?`<h3>Mes lieux</h3><ul class="list">${LIEUX.map((x,i)=>isFinite(x.lat)?placeRow(lieuPlace(x),'data-lieu',i,'work'):'').join('')}</ul>`:''}
      ${favs.length?`<h3>Favoris</h3><ul class="list">${favs.slice(0,6).map((f,i)=>placeRow(f,'data-favi',i,'star')).join('')}</ul>`:''}
      ${trips.length?`<h3>Derniers trajets</h3><ul class="list">${trips.slice(0,3).map((t,i)=>`<li><button class="li" data-trip="${i}">${ico('route')}<span>${esc(t.name)}<small>${new Date(t.date).toLocaleDateString('fr-FR',{day:'numeric',month:'short'})} · ${km(t.m)} · ${mins(t.s)}</small></span></button></li>`).join('')}</ul>`:''}
      ${todayHtml()}
      ${me?'<button class="li" data-parkhere>'+ico('car')+'<span>Garer ma voiture ici<small>Pour la retrouver facilement plus tard</small></span></button>':''}
      ${sponsoRow()}${installHint()}`}
function render(){
  const S=$('#sheet'),Lv=level();
  S.classList.toggle('open',mode==='search'||mode==='profile');S.classList.toggle('peek',mode==='idle');
  if(mode==='idle'){
    S.innerHTML=`<button class="grab" data-expand aria-label="Dérouler"></button>${searchBar(false)}<div class="peekmore">${searchHome()}</div>`;
    S.style.setProperty('--peekh',(S.querySelector('.peekmore').offsetTop+parseFloat(getComputedStyle(S).paddingBottom))+'px');
  }else if(mode==='search'){
    let body;
    const hadFocus=document.activeElement&&document.activeElement.id==='q';
    body=found?sugHtml():searchHome();
    S.innerHTML=`<button class="grab" data-collapse aria-label="Replier"></button>${searchBar(true)}<div id="sres">${body}</div>`;
    if(hadFocus){const q=$('#q');q.focus();q.setSelectionRange(q.value.length,q.value.length)}
  }else if(mode==='place'){
    S.innerHTML=`<button class="grab" data-close aria-label="Fermer"></button><div class="row between"><span>${place.partner?'<span class="sponso">Partenaire</span>':''}<h2>${esc(place.name)}</h2><small>${esc(place.sub||'')}</small></span><button class="x" data-close aria-label="Fermer">${X}</button></div>
    <div style="margin-top:14px"><button class="big" data-route>${GO}Itinéraire</button></div>
    <div class="row" style="margin-top:10px"><button class="sm" data-fav aria-pressed="${isFav(place)}">${isFav(place)?'Dans tes favoris':'Ajouter aux favoris'}</button><button class="sm" data-set="home">Maison</button><button class="sm" data-set="work">Travail</button></div>`;
  }else if(mode==='route'){
    S.innerHTML=`<button class="grab" data-close aria-label="Fermer"></button><div class="row between"><span><h2>${esc(place.name)}</h2><small>Depuis ${me&&!fromBrive?'ta position':'le centre de Brive'}${car.nom?' · '+esc(car.nom):''}</small></span><button class="x" data-close aria-label="Fermer">${X}</button></div>
    ${routes.length?routes.map((r,i)=>{const n=repsAlong(r).length;return `<button class="opt" data-opt="${i}" aria-pressed="${i===sel}"><span style="flex:1"><b>${mins(r.duration)}</b><small>${km(r.distance)} · arrivée ${hhmm(r.duration)}${n?' · '+n+' signalement'+(n>1?'s':''):''}</small>${routeCosts(r)}</span><span class="tag">${i===0?'Le plus rapide':'Autre trajet'}</span></button>`}).join('')
      +`<label class="toggle"><span>Éviter les péages</span><input type="checkbox" data-avoid ${avoidTolls?'checked':''}></label>
      <div style="margin-top:12px"><button class="big" data-go>${GO}Partir</button></div><div class="row" style="margin-top:8px;justify-content:center"><button class="sm" data-sim>Simuler le trajet (accéléré, pour tester)</button></div>
      <p class="mute" style="margin-top:8px;font-size:12px">Essence : selon ta voiture (profil) et les prix autour de toi. Péages : estimation.</p>`
      :'<p class="mute" style="margin-top:12px">Calcul de l\'itinéraire…</p>'}`;
  }else if(mode==='parked'){
    const d=me?dist(me,[parked.lon,parked.lat]):null;
    S.innerHTML=`<button class="grab" data-close aria-label="Fermer"></button><div class="row between"><span><h2>Ma voiture</h2><small>Garée ${ago(parked.t)}${d!=null?' · à '+km(d):''}${parked.addr?' · '+esc(parked.addr):''}</small></span><button class="x" data-close aria-label="Fermer">${X}</button></div>
    <div style="margin-top:14px"><button class="big" data-walk><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4" r="2"/><path d="M10 21l2-6 3 3v4M7 12l3-4 4 1 2 4M10 8l-1 6"/></svg>Y aller à pied</button></div>
    ${walkInfo?`<p class="mute" style="margin-top:8px">${esc(walkInfo)}</p>`:''}
    <div class="row" style="margin-top:10px"><button class="sm" data-unpark>J’ai repris ma voiture</button></div>`;
  }else if(mode==='arrived'){
    const a=arrived;
    S.innerHTML=`<button class="grab" data-close aria-label="Fermer"></button><div class="row between"><span><h2>Bien arrivé</h2><small>${esc(a.name)} · ${km(a.m)} · ${mins(a.s)}</small></span><button class="x" data-close aria-label="Fermer">${X}</button></div>
    ${a.eco!=null?`<div class="eco"><span class="ring" style="border:5px solid ${a.eco>=85?'#1FA35A':a.eco>=65?'#E8A317':'#D93036'}">${a.eco}</span><span><b>Conduite douce : ${a.eco}/100</b><small>${a.hb} freinage${a.hb>1?'s':''} brusque${a.hb>1?'s':''} · ${a.ha} accélération${a.ha>1?'s':''} brusque${a.ha>1?'s':''}${a.sim?' · simulation':''}</small><small>${ecoTip(a)}</small></span></div>`:''}
    ${a.parked?'<p class="mute" style="margin-top:10px">Position de ta voiture enregistrée : touche « Ma voiture » pour la retrouver.</p>':''}
    <div style="margin-top:12px"><button class="big alt" data-close>Fermer</button></div>`;
  }else if(mode==='profile'){
    const pct=Lv.next?Math.round((stats.pts-Lv.from)/(Lv.next[0]-Lv.from)*100):100;
    S.innerHTML=`<button class="grab" data-collapse aria-label="Fermer"></button><div class="row between"><span><h2>Giovane</h2><small>${Lv.name} · ${stats.pts} points</small></span><button class="x" data-collapse aria-label="Fermer">${X}</button></div>
    <div class="bar" aria-hidden="true"><i style="width:${pct}%"></i></div><small style="margin-top:4px">${Lv.next?`Encore ${Lv.next[0]-stats.pts} points pour « ${Lv.next[1]} »`:'Niveau maximum atteint'}</small>
    <div class="stats"><div class="stat"><b>${stats.reports}</b><small>signalements</small></div><div class="stat"><b>${stats.confirms}</b><small>confirmations</small></div><div class="stat"><b>${stats.km.toFixed(1).replace('.',',')}</b><small>km guidés</small></div><div class="stat"><b>${stats.trips}</b><small>trajets</small></div><div class="stat"><b>${stats.ecoN?Math.round(stats.ecoSum/stats.ecoN):'–'}</b><small>conduite douce (moyenne /100)</small></div><div class="stat"><b>${stats.ecoBest!=null?stats.ecoBest:'–'}</b><small>meilleur score</small></div></div>
    <h3>Ma voiture</h3>
    <div class="form"><label>Modèle<input id="carNom" value="${esc(car.nom)}" placeholder="Ex : Clio 4 dCi 90" autocomplete="off"></label>
    <label>Énergie<select id="carFuel">${CAR_ENERGY.map(([k,l])=>`<option value="${k}"${k===car.fuel?' selected':''}>${l}</option>`).join('')}</select></label>
    <label>Consommation (${car.fuel==='elec'?'kWh':'litres'} aux 100 km)<input id="carConso" type="text" inputmode="decimal" pattern="[0-9]+([.,][0-9]+)?" value="${esc(car.conso)}"></label></div>
    <small style="margin-top:6px">Sert à calculer le coût en essence de chaque trajet. Regarde la consommation moyenne sur ton tableau de bord.</small>
    <h3>Réglages</h3><div class="row"><button class="sm" data-tvoice>Son : ${soundLabel().toLowerCase()}</button><button class="sm" data-tauto aria-pressed="${autoTheme}">Jour / nuit : ${autoTheme?'automatique':'manuel'}</button><button class="sm" data-ttheme>Mode ${theme==='nuit'?'sombre':'clair'}</button><button class="sm warn" data-wipe>${wipeArmed?'Confirmer l’effacement':'Effacer mes données'}</button></div>`;
  }
  const navOn=mode==='nav';
  const full=['search','profile','route','arrived'].includes(mode);
  $('#carbtn').hidden=!parked||mode!=='idle';if(parked&&me)$('#carlbl').textContent='Ma voiture · '+km(dist(me,[parked.lon,parked.lat]));
  S.hidden=navOn;$('#side').hidden=navOn||full;$('#recenter').hidden=navOn||full;$('#fuelchip').hidden=navOn||!fuelOn||full;$('#report').hidden=full;
  ['#banner','#navbar','#speed','#navctl'].forEach(s=>$(s).hidden=!navOn);if(!navOn)$('#alert').hidden=true;document.body.classList.toggle('nav',navOn);
  sizeSheet();
}
let wipeArmed=false;
function openPlace(p,save){
  place=p;mode='place';routes=[];found=null;drawRoutes();setDest(p);
  map.flyTo({center:[p.lon,p.lat],zoom:p.zoom||15,offset:[0,-110]});
  if(save){recent=[p,...recent.filter(x=>x.name!==p.name||x.sub!==p.sub)].slice(0,8);store.set('recent',recent)}
  render();
}
function close(){mode='idle';place=null;routes=[];drawRoutes();if(destMarker)destMarker.remove();render()}
function expand(){mode='search';found=null;render();const q=$('#q');if(q){q.focus();if(q.value.trim())chercher(q.value,false)}}
$('#sheet').addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;
  if(t.hasAttribute('data-expand'))expand();
  else if(t.hasAttribute('data-collapse')){wipeArmed=false;mode='idle';clearTimeout(sugT);if(sugCtl)sugCtl.abort();found=null;lastQuery='';sug.q='';render()}
  else if(t.hasAttribute('data-profile')){mode='profile';render()}
  else if(t.dataset.f!=null)openPlace(found[+t.dataset.f],true);
  else if(t.dataset.r!=null)openPlace(recent[+t.dataset.r],true);
  else if(t.dataset.home)openPlace(homes[t.dataset.home],false);
  else if(t.dataset.lieu!=null){const x=LIEUX[+t.dataset.lieu];if(x&&isFinite(x.lat))openPlace(lieuPlace(x),true)}
  else if(t.dataset.favi!=null)openPlace(favs[+t.dataset.favi],false);
  else if(t.dataset.trip!=null)openPlace(trips[+t.dataset.trip],false);
  else if(t.hasAttribute('data-sponso')&&sponsoPick)openPlace(partnerPlace(sponsoPick),false);
  else if(t.hasAttribute('data-sethelp'))toast('Cherche ton adresse, puis touche « Maison » ou « Travail ».');
  else if(t.hasAttribute('data-close')){clearWalk();close()}
  else if(t.hasAttribute('data-parkhere')){park(me,true)}
  else if(t.hasAttribute('data-unpark')){parked=null;store.set('parked',null);drawParked();clearWalk();close();toast('Bonne route !')}
  else if(t.hasAttribute('data-walk'))walkToCar();
  else if(t.dataset.ev!=null)openEvent(+t.dataset.ev);
  else if(t.dataset.set){homes[t.dataset.set]={...place};store.set('homes',homes);toast((t.dataset.set==='home'?'Maison':'Travail')+' enregistré.')}
  else if(t.hasAttribute('data-fav')){if(isFav(place))favs=favs.filter(f=>!(f.lat===place.lat&&f.lon===place.lon));else favs.unshift({...place});store.set('favs',favs);render()}
  else if(t.hasAttribute('data-route'))getRoutes();
  else if(t.dataset.opt!=null)pick(+t.dataset.opt);
  else if(t.hasAttribute('data-go'))startNav(false);
  else if(t.hasAttribute('data-sim'))startNav(true);
  else if(t.hasAttribute('data-tvoice')){rp={type:'sound'};renderRP()}
  else if(t.hasAttribute('data-ttheme')){toggleTheme();render()}
  else if(t.hasAttribute('data-tauto')){basculerAuto();render()}
  else if(t.hasAttribute('data-wipe')){if(!wipeArmed){wipeArmed=true;render();return}
    wipeArmed=false;['homes','recent','favs','trips','stats','reports','car'].forEach(k=>store.set(k,k==='homes'||k==='stats'||k==='car'?{}:[]));
    homes={};recent=[];favs=[];trips=[];reports=[];stats={pts:0,reports:0,confirms:0,km:0,trips:0};car={nom:'',fuel:'gazole',conso:6.5};drawReports();toast('Données effacées.');render()}
});
$('#sheet').addEventListener('change',e=>{
  const t=e.target;
  if(t.hasAttribute&&t.hasAttribute('data-avoid')){avoidTolls=t.checked;store.set('avoidTolls',avoidTolls);getRoutes();return}
  if(t.id==='carNom'||t.id==='carFuel'||t.id==='carConso'){
    car={nom:$('#carNom').value.trim().slice(0,40),fuel:$('#carFuel').value,conso:Math.min(30,Math.max(2,parseFloat(String($('#carConso').value).replace(',','.'))||6.5))};
    store.set('car',car);if(car.fuel==='elec'){if(!evOn)toggleEV(true)}else{fuelK=car.fuel;store.set('fuel',fuelK);drawFuel()}toast('Voiture enregistrée.');if(e.target.id==='carFuel')render()}
});
/* ---------- Recherche : des propositions à chaque lettre ----------
   - tout de suite : Maison, Travail, favoris, récents, partenaires et événements qui correspondent ;
   - après une courte pause dans la frappe (0,25 s) : les lieux, commerces et entreprises (Photon,
     fait pour la recherche lettre par lettre) et les adresses françaises (Géoplateforme de l'IGN) ;
   - sur Entrée : en plus, la recherche complète d'OpenStreetMap (Nominatim). Nominatim interdit
     d'être interrogé à chaque lettre : il ne sert que pour une vraie recherche validée.
   Les réponses sont gardées en mémoire, et une frappe rapide annule la question précédente. */
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const near=(a,b)=>Math.abs(a.lat-b.lat)<0.0015&&Math.abs(a.lon-b.lon)<0.002;
const SEP=/[\s,'’()\-\/]+/;
function matchQ(p,q){const words=norm(q).split(SEP).filter(Boolean);if(!words.length)return false;
  const hay=norm(p.name+' '+(p.sub||'')).split(SEP);return words.every(w=>hay.some(h=>h.startsWith(w)))}
function mark(txt,q){ // les lettres tapées en gras
  const arr=[...String(txt||'')],n=arr.map(c=>norm(c));if(n.some(c=>c.length!==1))return esc(txt);
  const flat=n.join(''),on=new Array(arr.length).fill(false);
  for(const w of norm(q).split(SEP).filter(Boolean)){let i=flat.indexOf(w);
    while(i>=0){if(i===0||SEP.test(flat[i-1]))for(let k=i;k<i+w.length;k++)on[k]=true;i=flat.indexOf(w,i+1)}}
  let out='',o=false;arr.forEach((c,k)=>{if(on[k]!==o){out+=o?'</mark>':'<mark>';o=on[k]}out+=esc(c)});return out+(o?'</mark>':'')}
function localSug(q){const pool=[];
  for(const k of ['home','work'])if(homes[k])pool.push({...homes[k],name:k==='home'?'Maison':'Travail',sub:homes[k].name,_ic:k});
  favs.forEach(f=>pool.push({...f,_ic:'star'}));recent.forEach(r=>pool.push({...r,_ic:'clock'}));
  LIEUX.forEach(x=>{if(isFinite(x.lat)&&isFinite(x.lon))pool.unshift({...lieuPlace(x),_ic:'work'})});
  partners.forEach(x=>pool.push({...partnerPlace(x),_ic:'star'}));
  EVTS.forEach(x=>{if(isFinite(x.lat)&&isFinite(x.lon))pool.push({name:x.titre,sub:x.adresse||'',lat:x.lat,lon:x.lon,zoom:17,_ic:'cal'})});
  const out=[];for(const p of pool)if(matchQ(p,q)&&!out.some(o=>near(o,p)))out.push(p);
  return out.slice(0,5)}
const CAT={restaurant:'Restaurant',fast_food:'Restauration rapide',cafe:'Café',bar:'Bar',pub:'Bar',bakery:'Boulangerie',butcher:'Boucherie',
  supermarket:'Supermarché',convenience:'Épicerie',fuel:'Station-service',charging_station:'Borne de recharge',pharmacy:'Pharmacie',
  hospital:'Hôpital',clinic:'Clinique',doctors:'Médecin',dentist:'Dentiste',school:'École',college:'Collège',university:'Université',
  kindergarten:'École maternelle',parking:'Parking',station:'Gare',bus_station:'Gare routière',townhall:'Mairie',post_office:'La Poste',
  bank:'Banque',hotel:'Hôtel',cinema:'Cinéma',theatre:'Théâtre',museum:'Musée',library:'Bibliothèque',police:'Police',fire_station:'Pompiers',
  place_of_worship:'Lieu de culte',sports_centre:'Salle de sport',fitness_centre:'Salle de sport',stadium:'Stade',swimming_pool:'Piscine',
  park:'Parc',company:'Entreprise',industrial:'Site industriel',office:'Bureaux',car_repair:'Garage',car:'Concessionnaire',hairdresser:'Coiffeur',
  clothes:'Vêtements',mall:'Centre commercial',department_store:'Grand magasin',doityourself:'Bricolage',hardware:'Quincaillerie',
  city:'Ville',town:'Ville',village:'Village',hamlet:'Hameau',suburb:'Quartier',neighbourhood:'Quartier'};
const zoomOf=t=>t==='country'?5:t==='state'||t==='region'?7:t==='city'||t==='town'||t==='village'||t==='county'||t==='municipality'?12:t==='district'||t==='locality'||t==='suburb'?14:16;
async function photon(q,signal){const c=map.getCenter();
  const r=await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${c.lat.toFixed(4)}&lon=${c.lng.toFixed(4)}&lang=fr&limit=8`,{signal});
  if(!r.ok)throw new Error('photon '+r.status);const j=await r.json();
  return (j.features||[]).filter(f=>f.geometry&&Array.isArray(f.geometry.coordinates)).map(f=>{const p=f.properties||{},[lon,lat]=f.geometry.coordinates;
    const rue=[p.housenumber,p.street].filter(Boolean).join(' '),ville=p.city||p.town||p.village||p.county||'',lieu=[p.postcode,ville].filter(Boolean).join(' ');
    const nom=p.name||rue||ville||q,cat=p.name?(CAT[p.osm_value]||''):'';
    const sub=[cat,p.name&&rue?rue:'',lieu&&lieu!==nom?lieu:'',p.countrycode&&p.countrycode!=='FR'?(p.country||''):''].filter(Boolean).join(' · ');
    return{name:nom,sub,lat:+lat,lon:+lon,zoom:p.housenumber?17:zoomOf(p.type||p.osm_value),_ic:'pin',_k:p.name&&['shop','amenity','office','tourism','leisure','craft','healthcare'].includes(p.osm_key)?'poi':p.osm_key==='highway'||p.street&&!p.name?'rue':'lieu'}})}
const TTCAT={'restaurant':'Restaurant','café/pub':'Café','hotel/motel':'Hôtel','petrol station':'Station-service','pharmacy':'Pharmacie',
  'hospital/polyclinic':'Hôpital','company':'Entreprise','shop':'Magasin','market':'Supermarché','parking garage':'Parking','open parking area':'Parking',
  'railway station':'Gare','school':'École','town hall':'Mairie','post office':'La Poste','bank':'Banque','doctor':'Médecin','electric vehicle station':'Borne de recharge'};
async function tomtom(q,signal){if(!TT)return[];const c=map.getCenter();
  const r=await fetch(`https://api.tomtom.com/search/2/search/${encodeURIComponent(q)}.json?key=${encodeURIComponent(TT)}&typeahead=true&limit=8&language=fr-FR&lat=${c.lat.toFixed(4)}&lon=${c.lng.toFixed(4)}`,{signal});
  if(!r.ok)throw new Error('tomtom '+r.status);const j=await r.json();
  return (j.results||[]).filter(x=>x.position).map(x=>{const a=x.address||{},p=x.poi;
    const rue=[a.streetNumber,a.streetName].filter(Boolean).join(' '),lieu=[a.postalCode,a.municipality].filter(Boolean).join(' ');
    const cat=p&&p.categories&&p.categories[0]?(TTCAT[p.categories[0]]||p.categories[0].replace(/^./,c=>c.toUpperCase())):'';
    return{name:p&&p.name?p.name:(a.freeformAddress||q),sub:p?[cat,rue,lieu].filter(Boolean).join(' · '):lieu,lat:+x.position.lat,lon:+x.position.lon,
      zoom:x.type==='Geography'?12:x.type==='Street'?16:17,_ic:'pin',_k:x.type==='POI'?'poi':x.type==='Street'||x.type==='Point Address'||x.type==='Address Range'||x.type==='Cross Street'?'rue':'lieu'}})}
async function adresses(q,signal){if(q.length<3)return[];const c=map.getCenter();
  const r=await fetch(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(q)}&autocomplete=1&index=address&limit=5&lat=${c.lat.toFixed(4)}&lon=${c.lng.toFixed(4)}`,{signal});
  if(!r.ok)throw new Error('adresses '+r.status);const j=await r.json();
  return (j.features||[]).filter(f=>f.geometry&&(f.properties||{}).score>0.35).map(f=>{const p=f.properties,[lon,lat]=f.geometry.coordinates;
    return{name:p.name||p.label,sub:[p.postcode,p.city].filter(Boolean).join(' '),lat:+lat,lon:+lon,zoom:p.type==='housenumber'?17:zoomOf(p.type),_ic:'pin',_k:p.type==='housenumber'||p.type==='street'?'rue':'lieu'}})}
async function nominatim(q,signal){const c=map.getCenter();
  const r=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=8&accept-language=fr&q=${encodeURIComponent(q)}&viewbox=${c.lng-1},${c.lat+1},${c.lng+1},${c.lat-1}`,{signal});
  if(!r.ok)throw new Error('nominatim '+r.status);const j=await r.json();
  return j.map(x=>{const parts=String(x.display_name||'').split(', ');return{name:parts[0]||q,sub:parts.slice(1,4).join(', '),lat:+x.lat,lon:+x.lon,zoom:zoomOf(x.addresstype),_ic:'pin',_k:['shop','amenity','office','tourism','leisure','craft','healthcare'].includes(x.category)?'poi':x.category==='highway'?'rue':'lieu'}})}
function merge(a,b){const out=[...a];for(const p of b)if(!out.some(o=>near(o,p)&&(norm(o.name)===norm(p.name)||norm(o.name).includes(norm(p.name))||norm(p.name).includes(norm(o.name)))))out.push(p);return out}
let sug={q:'',local:[],net:[],loading:false,err:false},sugT=0,sugCtl=null;const sugCache=new Map();
function sugHtml(){const l=found||[];
  if(l.length)return `<ul class="list">${l.map((f,i)=>placeRow(f,'data-f',i,f._ic||'pin',sug.q)).join('')}</ul>${sug.loading?'<p class="mute sugwait">Recherche…</p>':''}`;
  if(sug.loading)return '<p class="mute sugwait">Recherche…</p>';
  if(sug.err)return '<p class="mute" style="margin-top:12px">La recherche ne répond pas. Vérifie ta connexion.</p>';
  return `<p class="mute" style="margin-top:12px">Aucun résultat pour « ${esc(sug.q)} ». Essaie un autre mot, ou ajoute la ville : « ${esc(sug.q)} Brive ».</p>`}
function showSug(){found=merge(sug.local,sug.net).slice(0,10);if(mode!=='search')return;const box=$('#sres');if(box)box.innerHTML=sugHtml();else render()}
function chercher(q,now){
  clearTimeout(sugT);if(sugCtl){sugCtl.abort();sugCtl=null}
  q=String(q||'').trim();lastQuery=q;
  if(!q){found=null;sug={q:'',local:[],net:[],loading:false,err:false};const box=$('#sres');if(box)box.innerHTML=searchHome();return}
  const c=map.getCenter(),key=norm(q)+'|'+c.lat.toFixed(1)+','+c.lng.toFixed(1)+(now?'|+':'');
  sug.q=q;sug.local=localSug(q);sug.err=false;
  if(sugCache.has(key)){sug.net=sugCache.get(key);sug.loading=false;showSug();return}
  sug.net=sug.net.filter(p=>matchQ(p,q)); // on garde ce qui colle encore, en attendant la réponse
  if(q.length<2&&!now){sug.loading=false;showSug();return}
  sug.loading=true;showSug();
  sugT=setTimeout(async()=>{
    const ctl=sugCtl=new AbortController();
    // chaque service a un temps limité, et les résultats s'affichent dès qu'un service répond :
    // un service lent (Photon surchargé) ne fait plus attendre les autres
    const lim=(pr,ms)=>Promise.race([pr,new Promise((_,rej)=>setTimeout(()=>rej(new Error('lent')),ms))]);
    const R={ph:[],ad:[],no:[],tt:[]};let okN=0;
    const ordre=l=>{const c=map.getCenter(),ici=[c.lng,c.lat],adr=/\d/.test(q),W=adr?{rue:0,poi:1,lieu:2}:{poi:0,rue:1,lieu:2};
      return l.map((p,i)=>({p,i,km:dist(ici,[p.lon,p.lat])/1000})).sort((a,b)=>{const la=a.km>80,lb=b.km>80;if(la!==lb)return la?1:-1;
        const wa=W[a.p._k]??2,wb=W[b.p._k]??2;if(wa!==wb)return wa-wb;return wa===0&&!adr?a.km-b.km:a.i-b.i}).map(o=>o.p)};
    const maj=()=>{const ph=merge(R.tt,R.ph);sug.net=ordre(/\d/.test(q)?merge(merge(R.ad,ph),R.no):merge(merge(ph,R.ad),R.no))};
    const un=(k,pr,ms)=>lim(pr,ms).then(v=>{if(ctl.signal.aborted)return;R[k]=v||[];okN++;maj();if(sug.net.length){sug.loading=true;showSug()}});
    await Promise.allSettled([un('ph',photon(q,ctl.signal),2500),un('ad',adresses(q,ctl.signal),2500),
      now?un('no',nominatim(q,ctl.signal),5000):Promise.resolve(),un('tt',tomtom(q,ctl.signal),4000)]);
    if(ctl.signal.aborted)return;
    maj();sug.loading=false;sug.err=!okN;
    if(okN){sugCache.set(key,sug.net);if(sugCache.size>80)sugCache.delete(sugCache.keys().next().value)}
    showSug()},now?0:250)}
$('#sheet').addEventListener('input',e=>{if(e.target.id==='q')chercher(e.target.value,false)});
$('#sheet').addEventListener('submit',e=>{
  if(e.target.id!=='sf')return;e.preventDefault();const q=$('#q').value.trim();if(!q)return;
  if(matchMedia('(pointer:coarse)').matches)$('#q').blur(); // sur téléphone : le clavier se range, les résultats se voient
  chercher(q,true)});
/* Fiche du bas : elle suit le doigt quand on la fait glisser,
   puis se cale ouverte ou fermée selon où on la lâche */
const SH=$('#sheet');let drag=null;
const DRAG_DOWN=['search','profile','place','parked','arrived','route'];
SH.addEventListener('touchstart',e=>{
  if(mode==='nav'||e.touches.length>1)return;
  const onTop=e.target.closest('.grab,.searchbar,h2')||SH.scrollTop<=0;
  if(!onTop)return;
  drag={y0:e.touches[0].clientY,h0:SH.offsetHeight,dy:0,on:false,from:mode,max:innerHeight*.88};
},{passive:true});
SH.addEventListener('touchmove',e=>{
  if(!drag)return;const dy=e.touches[0].clientY-drag.y0;drag.dy=dy;
  if(!drag.on){
    if(Math.abs(dy)<8)return;
    if(dy>0&&SH.scrollTop>0){drag=null;return}
    if(dy<0&&drag.from!=='idle'&&SH.classList.contains('open')){drag=null;return}
    drag.on=true;SH.style.transition='none';SH.classList.add('dragging');
  }
  e.preventDefault();
  let h=drag.h0-dy;if(h>drag.max)h=drag.max+(h-drag.max)*.2;if(h<60)h=60;
  SH.style.height=h+'px';SH.style.maxHeight='none';
},{passive:false});
SH.addEventListener('touchend',()=>{
  if(!drag)return;const d=drag;drag=null;if(!d.on)return;
  SH.style.transition='height .28s cubic-bezier(.2,.8,.2,1)';
  const h=SH.offsetHeight,end=()=>{SH.classList.remove('dragging');SH.style.height='';SH.style.maxHeight='';SH.style.transition='';sizeSheet()};
  if(d.from==='idle'){
    if(d.dy<-60){SH.style.height=d.max+'px';setTimeout(()=>{mode='search';found=null;render();end()},280)}
    else{SH.style.height=d.h0+'px';setTimeout(end,280)}
  }else if(d.dy>90&&DRAG_DOWN.includes(d.from)){
    SH.style.height='110px';setTimeout(()=>{clearWalk();if(d.from==='search'||d.from==='profile'){mode='idle';found=null;render()}else close();end()},280)
  }else{SH.style.height=(SH.classList.contains('open')?d.max:d.h0)+'px';setTimeout(end,280)}
},{passive:true});

/* ---------- itinéraires ---------- */
function repsAlong(r){const cum=cumul(r.coords);return reports.filter(alive).map(x=>({x,...snap(r.coords,cum,[x.lon,x.lat],1)})).filter(o=>o.off<40)}
function tollKm(steps){return steps.reduce((a,s)=>a+((s.intersections||[]).some(i=>(i.classes||[]).includes('toll'))?s.distance:0),0)/1000}
async function getRoutes(origin){
  fromBrive=!me&&!origin;const o=origin||me||BRIVE;
  if(fromBrive)toast('Position inconnue : départ depuis le centre de Brive.');
  if(mode!=='nav'){mode='route';routes=[];sel=0;render()}
  const base=`https://router.project-osrm.org/route/v1/driving/${o[0]},${o[1]};${place.lon},${place.lat}?overview=full&geometries=geojson&steps=true&alternatives=true`;
  let j=null;
  try{
    let r=await fetch(base+(avoidTolls?'&exclude=toll':''));
    if(!r.ok&&avoidTolls){toast('L’option sans péage n’est pas disponible : trajet normal.');r=await fetch(base)}
    if(!r.ok)throw 0;j=await r.json();if(j.code!=='Ok'||!j.routes||!j.routes.length)throw 1;
  }catch(err){if(mode==='route'){toast('Itinéraire introuvable (route impossible ou service indisponible).');mode='place';render()}return false}
  routes=j.routes.slice(0,3).map(x=>{const steps=(x.legs[0]||{}).steps||[];return {duration:x.duration,distance:x.distance,coords:x.geometry.coordinates,steps,tollKm:tollKm(steps)}});
  if(mode!=='route'&&mode!=='nav')return false;
  drawRoutes();if(mode==='route'){render();requestAnimationFrame(fit)}return true;
}
function drawRoutes(){const s=map.getSource&&map.getSource('itin');if(!s)return;
  s.setData({type:'FeatureCollection',features:routes.map((r,i)=>({type:'Feature',properties:{i,sel:i===sel},geometry:{type:'LineString',coordinates:r.smooth||(r.smooth=smooth(r.coords))}})).sort((a,b)=>a.properties.sel-b.properties.sel)})}
function pick(i){sel=i;drawRoutes();render()}
function fit(){if(!routes[sel])return;map.setPadding({top:0,bottom:0,left:0,right:0});const c=routes[sel].coords;let a=[180,90,-180,-90];c.forEach(p=>{a=[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])]});
  map.fitBounds([[a[0],a[1]],[a[2],a[3]]],{padding:{top:60,left:40,right:70,bottom:$('#sheet').offsetHeight+60},duration:800})}

/* ---------- guidage ---------- */
let nav=null;
function repsOnRoute(){if(!nav)return [];return reports.filter(alive).map(x=>({x,...snap(nav.r.coords,nav.cum,[x.lon,x.lat],1)})).filter(o=>o.off<40)}
function startNav(sim){
  keepAwake(true);
  const r=routes[sel];if(!r)return;
  const cum=cumul(r.coords),total=cum[cum.length-1],stepAt=[];let acc=0;r.steps.forEach(s=>{stepAt.push(acc);acc+=s.distance});
  const k=total/(acc||total);
  nav={r,cum,total,stepAt:stepAt.map(x=>x*k),sim,along:0,last:0,said:{},asked:{},watch:null,timer:null,lastReroute:0,start:Date.now(),hb:0,ha:0,lastHB:0,lastHA:0,pv:null,pt:0};
  nav.reps=repsOnRoute();nav.follow=true;nav.bumps=[];nav.lastStep=-1;
  mode='nav';routes=[r];sel=0;drawRoutes();render();setProgress(0);$('#follow').hidden=true;
  speak('C\'est parti. '+instr(r.steps[1]||r.steps[0]||{}),'near');
  if(total<80000){let bb=[180,90,-180,-90];r.coords.forEach(p=>{bb=[Math.min(bb[0],p[0]),Math.min(bb[1],p[1]),Math.max(bb[2],p[0]),Math.max(bb[3],p[1])]});
    const pad=.002;navBumps();const tryB=()=>{if(!nav||nav.r!==r)return;if(bumpBusy){setTimeout(tryB,1500);return}loadBumps([bb[0]-pad,bb[1]-pad,bb[2]+pad,bb[3]+pad])};tryB()}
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
  const bump=(nav.bumps||[]).find(a=>a>nav.along-5&&a-nav.along<200);
  const show=()=>{A.hidden=false;A.style.top=Math.round($('#banner').getBoundingClientRect().bottom+8)+'px'};
  if(bump!=null&&(!ahead||bump<ahead.along)){const d=Math.max(0,bump-nav.along),key='b'+Math.round(bump);
    if(d<130&&!nav.said[key]){nav.said[key]=1;speak('Dos d’âne','alert')}
    if(A.dataset.key!==key){A.dataset.key=key;A.innerHTML=`<span class="cat" style="width:38px;height:38px;background:#fff;border:2px solid #E6E2DA"><svg width="28" height="28" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4 L45 42 L3 42 Z" fill="#fff" stroke="#C8102E" stroke-width="5" stroke-linejoin="round"/><path d="M12 35 L17 35 Q24 22 31 35 L36 35" fill="none" stroke="#15181D" stroke-width="3.5" stroke-linecap="round"/></svg></span><span style="flex:1"><b id="adist"></b><small>Dos d’âne · ralentis</small></span>`}
    $('#adist').textContent=d<15?'Ici':km(d);show();return}
  if(!ahead){A.hidden=true;A.dataset.key='';return}
  const d=Math.max(0,ahead.along-nav.along),x=ahead.x,c=CAT[x.k];
  if(d<500&&!nav.said['r'+x.id]){nav.said['r'+x.id]=1;speak(c.l+' signalé dans '+sayDist(d),'alert')}
  const key=x.id+(nav.asked[x.id]?'a':'');
  if(A.dataset.key!==key){A.dataset.key=key;A.innerHTML=`${catIcon(x.k,38)}<span style="flex:1"><b id="adist"></b><small>${c.l} · ${esc(x.sub)} · ${ago(x.t)}</small></span>`+
    (nav.asked[x.id]?'<small>Merci !</small>':`<button class="sm" data-aup="${x.id}">Toujours là</button><button class="sm" data-adown="${x.id}">Plus là</button>`)}
  $('#adist').textContent=d<20?'Ici':km(d);show();
}
$('#alert').onclick=e=>{const t=e.target.closest('button');if(!t||!nav)return;const id=t.dataset.aup||t.dataset.adown;nav.asked[id]=1;vote(id,!!t.dataset.aup);showAlert()};
function update(p,head,kmh,simulated){
  if(!nav)return;const {r,cum,total}=nav;let shown=p;
  if(!simulated){const s=snap(r.coords,cum,p,1);nav.along=s.along;
    /* le curseur reste sur la route tant qu'on est sur le trajet */
    if(s.off<35){const q=pointAt(r.coords,cum,nav.along);shown=[q[0],q[1]];head=q[2]}
    if(s.off>60&&Date.now()-nav.lastReroute>15000){nav.lastReroute=Date.now();toast('Nouvel itinéraire…');me=p;const keep=place;
      getRoutes(p).then(ok=>{if(ok&&nav&&place===keep){const was=nav.sim;finishNav(false);sel=0;startNav(was)}});}}
  if(nav.along>nav.last){stats.km+=(nav.along-nav.last)/1000;nav.last=nav.along}
  if(!simulated&&kmh!=null){const now=Date.now(),v=kmh/3.6;if(nav.pv!=null){const dt=(now-nav.pt)/1000;if(dt>0.4&&dt<5){const a=(v-nav.pv)/dt;
      if(a<-3.2&&now-nav.lastHB>3000){nav.hb++;nav.lastHB=now}else if(a>2.8&&now-nav.lastHA>3000){nav.ha++;nav.lastHA=now}}}nav.pv=v;nav.pt=now}
  if(head==null||isNaN(head))head=pointAt(r.coords,cum,nav.along)[2];
  livePush(shown,head);
  setMe(shown,head);
  if(nav.follow)map.easeTo({center:shown,bearing:head,pitch:55,zoom:kmh!=null&&kmh>90?15.5:kmh!=null&&kmh>60?16.3:17,duration:simulated?250:900,easing:t=>t,padding:{top:180,bottom:130}});
  const remaining=Math.max(0,total-nav.along);setProgress(nav.along/total);
  let i=nav.stepAt.findIndex(d=>d>nav.along+3);if(i<0)i=r.steps.length-1;
  const step=r.steps[i]||{},next=r.steps[i+1],dNext=Math.max(0,(nav.stepAt[i]??total)-nav.along);
  const arrive=step.maneuver&&step.maneuver.type==='arrive';
  if(nav.lastStep!==i){nav.lastStep=i;$('#barrow').innerHTML=arrowSvg(step,32);$('#btext').textContent=verb(step);$('#broad').innerHTML=arrive?'':roadHtml(step);
    $('#bnext').textContent=next?'Puis : '+instr(next):'Destination ensuite';nav.lanes=lanesHtml(step)}
  $('#bdist').textContent=arrive?km(remaining):km(dNext);
  const v=kmh!=null&&kmh>8?kmh/3.6:(r.distance/r.duration),sec=Math.round(dNext/Math.max(v,1));
  $('#bsec').textContent=!arrive&&sec<100?'dans '+sec+' s':'';
  const stepLen=Math.max(1,(nav.stepAt[i]??total)-(nav.stepAt[i-1]??0));$('#bprog').style.width=Math.round(Math.min(1,Math.max(0,1-dNext/stepLen))*100)+'%';
  const L=$('#lanes');const showL=nav.lanes&&dNext<900;if(showL&&L.innerHTML!==nav.lanes)L.innerHTML=nav.lanes;L.hidden=!showL;
  const left=r.duration*(remaining/total);$('#eta').textContent=hhmm(left);$('#remt').textContent=mins(left);$('#remk').textContent=(remaining/1000).toFixed(remaining<10000?1:0).replace('.',',');
  $('#spv').textContent=kmh!=null?Math.round(kmh):'–';
  if(dNext<Math.max(220,v*14)&&dNext>Math.max(120,v*8)&&!nav.said[i+'a']){nav.said[i+'a']=1;speak('Dans '+sayDist(Math.round(dNext/50)*50||dNext)+', '+instr(step),'far')}
  if(dNext<Math.max(40,v*3)&&!nav.said[i+'b']){nav.said[i+'b']=1;speak(instr(step),'near')}
  showAlert(); /* pas de pub pendant le guidage : interdit par le Code de la route (R412-6-2) */
  if(remaining<25){speak('Tu es arrivé.','near');finishNav(true)}
}
function showFollow(){if(nav){nav.follow=false;$('#follow').hidden=false}}
map.on('dragstart',e=>{if(nav&&e.originalEvent)showFollow()});
map.on('zoomstart',e=>{if(nav&&e.originalEvent)showFollow()});
$('#follow').onclick=()=>{if(!nav)return;nav.follow=true;$('#follow').hidden=true};
$('#overview').onclick=()=>{if(!nav)return;showFollow();const c=nav.r.coords;const from=Math.max(0,c.findIndex((q,k)=>nav.cum[k]>=nav.along)-1);let a=[180,90,-180,-90];c.slice(from).forEach(q=>{a=[Math.min(a[0],q[0]),Math.min(a[1],q[1]),Math.max(a[2],q[0]),Math.max(a[3],q[1])]});
  map.setPadding({top:0,bottom:0,left:0,right:0});map.fitBounds([[a[0],a[1]],[a[2],a[3]]],{padding:{top:Math.round($('#banner').getBoundingClientRect().bottom+30),bottom:140,left:40,right:80},bearing:0,pitch:0,duration:900})};
function finishNav(done){if(!nav)return;keepAwake(false);setProgress(0);$('#lanes').hidden=true;liveStop();
  let summary=null;
  if(done||nav.along>200){const kmDone=nav.along/1000,eco=nav.sim||kmDone<0.3?(nav.sim?100:null):Math.max(0,Math.min(100,Math.round(100-(nav.hb*6+nav.ha*4)*10/Math.max(kmDone,2))));
    summary={name:place?place.name:'Trajet',m:Math.round(nav.along),s:Math.round((Date.now()-nav.start)/1000),eco,hb:nav.hb,ha:nav.ha,sim:nav.sim};
    trips.unshift({name:summary.name,sub:place?place.sub:'',lat:place?place.lat:0,lon:place?place.lon:0,m:summary.m,s:summary.s,eco,date:Date.now()});trips=trips.slice(0,30);store.set('trips',trips);stats.trips++;
    if(eco!=null&&!nav.sim){stats.ecoSum=(stats.ecoSum||0)+eco;stats.ecoN=(stats.ecoN||0)+1;stats.ecoBest=Math.max(stats.ecoBest||0,eco)}}
  if(done&&summary&&!nav.sim){const spot=me||(place&&[place.lon,place.lat]);if(spot){park(spot,false);summary.parked=true}}
  store.set('stats',stats);clearInterval(nav.timer);if(nav.watch!=null)navigator.geolocation.clearWatch(nav.watch);nav=null;
  map.easeTo({pitch:0,bearing:0,duration:600,padding:{top:0,bottom:0}});$('#alert').hidden=true;$('#alert').dataset.key='';snapAt=null;
  if(done&&summary){arrived=summary;if(destMarker)destMarker.remove();routes=[];drawRoutes();mode='arrived';render()}}
$('#stop').onclick=()=>{finishNav(false);close()};
$('#voice').onclick=()=>{rp={type:'sound'};renderRP()};
$('#voice').textContent='Son : '+soundLabel().toLowerCase();
$('#share').onclick=async()=>{if(!nav)return;
  if(!live)live={topic:'mr-'+Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,'0')).join(''),last:0};
  livePush(me,meHead,true);
  const url=location.origin+location.pathname+'?suivre='+live.topic;
  const t=`Suis mon trajet en direct${place?' vers '+place.name:''} (arrivée prévue ${$('#eta').textContent}) : ${url}`;
  $('#share').setAttribute('aria-pressed','true');
  try{if(navigator.share){await navigator.share({text:t});toast('Partage en direct activé jusqu’à ton arrivée.');return}await navigator.clipboard.writeText(t);toast('Lien copié : partage en direct activé jusqu’à ton arrivée.')}catch(e){toast('Partage en direct activé.')}};

/* ---------- voiture garée ---------- */
let carMk=null,walkInfo='';
function drawParked(){if(carMk){carMk.remove();carMk=null}if(!parked)return;
  const e=document.createElement('button');e.className='carpin';e.setAttribute('aria-label','Ma voiture garée');
  e.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 17h14v-5l-2-5H7l-2 5z"/><circle cx="8" cy="17" r="1.6"/><circle cx="16" cy="17" r="1.6"/></svg>';
  ['mousedown','touchstart','click'].forEach(ev=>e.addEventListener(ev,x=>x.stopPropagation()));e.addEventListener('click',openParked);
  carMk=new maplibregl.Marker({element:e,anchor:'bottom'}).setLngLat([parked.lon,parked.lat]).addTo(map)}
function park(ll,manual){if(!ll)return;parked={lon:ll[0],lat:ll[1],t:Date.now(),addr:''};store.set('parked',parked);drawParked();
  fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=fr&zoom=17&lat=${ll[1]}&lon=${ll[0]}`).then(r=>r.ok?r.json():null).then(j=>{if(j&&j.address&&parked){const a=j.address;parked.addr=[a.house_number,a.road].filter(Boolean).join(' ')||a.suburb||'';store.set('parked',parked);if(mode==='parked')render()}}).catch(()=>{});
  if(manual){toast('Position de ta voiture enregistrée.');mode='idle';render()}}
function openParked(){if(!parked)return;walkInfo='';mode='parked';render();map.flyTo({center:[parked.lon,parked.lat],zoom:16,offset:[0,-110]})}
$('#carbtn').onclick=openParked;
function addWalkLayer(){if(map.getSource('walk'))return;map.addSource('walk',{type:'geojson',data:EMPTY});
  map.addLayer({id:'walk',type:'line',source:'walk',layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#2F80FF','line-width':W(3,5,10),'line-dasharray':[0.1,1.8]}})}
function clearWalk(){const s=map.getSource&&map.getSource('walk');if(s)s.setData(EMPTY);walkInfo=''}
async function walkToCar(){
  if(!parked)return;if(!me){toast('Position inconnue : autorise la localisation.');locate(true);return}
  addWalkLayer();const to=[parked.lon,parked.lat];let line=[me,to],m=dist(me,to),s=m/1.3,exact=false;
  try{const r=await fetch(`https://routing.openstreetmap.de/routed-foot/route/v1/driving/${me[0]},${me[1]};${to[0]},${to[1]}?overview=full&geometries=geojson`);
    const j=await r.json();if(j.code==='Ok'&&j.routes&&j.routes[0]){line=j.routes[0].geometry.coordinates;m=j.routes[0].distance;s=j.routes[0].duration;exact=true}}catch(e){}
  map.getSource('walk').setData({type:'Feature',properties:{},geometry:{type:'LineString',coordinates:smooth(line)}});
  walkInfo=(exact?'À pied : ':'À vol d’oiseau : ')+km(m)+' · environ '+mins(s);render();
  let a=[180,90,-180,-90];line.forEach(p=>{a=[Math.min(a[0],p[0]),Math.min(a[1],p[1]),Math.max(a[2],p[0]),Math.max(a[3],p[1])]});
  map.setPadding({top:0,bottom:0,left:0,right:0});map.fitBounds([[a[0],a[1]],[a[2],a[3]]],{padding:{top:60,left:50,right:70,bottom:$('#sheet').offsetHeight+60},maxZoom:18,duration:800})}

/* ---------- conduite douce ---------- */
function ecoTip(a){if(a.sim)return 'Score de test : en simulation, la vitesse est constante.';
  if(a.eco>=90)return 'Superbe conduite, tout en douceur : c’est aussi ce qui consomme le moins.';
  if(a.hb>a.ha)return 'Anticipe un peu plus : lever le pied tôt évite de freiner fort et économise du carburant.';
  return 'Accélère plus progressivement : les démarrages brusques consomment beaucoup.'}

/* ---------- partage de trajet en direct ---------- */
/* La position passe par ntfy.sh (service gratuit de messages) sur un canal
   au nom aléatoire : seules les personnes qui ont le lien peuvent suivre. */
let live=null;
function livePush(p,h,force){if(!live||!nav||!p)return;const now=Date.now();if(!force&&now-live.last<12000)return;live.last=now;
  const remaining=Math.max(0,nav.total-nav.along),left=nav.r.duration*(remaining/nav.total);
  const msg={lat:+p[1].toFixed(5),lon:+p[0].toFixed(5),h:Math.round(h||0),eta:Date.now()+left*1000,rem:Math.round(remaining),dest:place?{name:place.name,lat:place.lat,lon:place.lon}:null,t:now};
  fetch('https://ntfy.sh/'+live.topic,{method:'POST',body:JSON.stringify(msg)}).catch(()=>{})}
function liveStop(){if(!live)return;fetch('https://ntfy.sh/'+live.topic,{method:'POST',body:JSON.stringify({end:true,t:Date.now()})}).catch(()=>{});live=null;$('#share').removeAttribute('aria-pressed')}
function startViewer(topic){
  document.body.classList.add('viewer');const V=$('#viewer');V.hidden=false;
  V.innerHTML='<span class="live">EN DIRECT</span><div><b>Trajet partagé</b></div><small>En attente de la première position…</small>';
  let last=null,destSet=false;
  const show=()=>{if(!last)return;const ago2=Math.round((Date.now()-last.t)/1000);
    V.innerHTML=last.end?'<div><b>Arrivé à destination</b></div><small>Le partage est terminé.</small>':`<span class="live">EN DIRECT</span><div><b>${last.dest?'En route vers '+esc(last.dest.name):'En route'}</b></div><small>Arrivée prévue ${new Date(last.eta).toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})} · encore ${km(last.rem)} · position d’il y a ${ago2<60?ago2+' s':Math.round(ago2/60)+' min'}</small>`};
  setInterval(show,5000);
  try{const es=new EventSource('https://ntfy.sh/'+encodeURIComponent(topic)+'/sse?since=2h');
    es.onmessage=e=>{let d;try{d=JSON.parse(JSON.parse(e.data).message)}catch(x){return}
      if(d.end){last={...(last||{}),end:true,t:d.t};show();es.close();return}
      if(!isFinite(d.lat)||!isFinite(d.lon))return;last=d;setMe([d.lon,d.lat],d.h);
      if(d.dest&&!destSet){destSet=true;setDest(d.dest)}
      map.easeTo({center:[d.lon,d.lat],zoom:Math.max(map.getZoom(),14),duration:800});show()};
  }catch(e){V.innerHTML='<b>Suivi indisponible</b><small>Ton navigateur ne permet pas le suivi en direct.</small>'}}

/* ---------- bornes de recharge (OpenStreetMap) ---------- */
let evMk=[],evAt=null,evBusy=false;
function evPower(t){let best=0;for(const k in t){const m=/^socket:.*:output$|^charging_station:output$/.test(k)&&String(t[k]).match(/([\d.,]+)\s*(kW|W)?/i);if(m){let v=parseFloat(m[1].replace(',','.'));if(/^W$/i.test(m[2]||'')||v>1000)v/=1000;best=Math.max(best,v)}}return best}
function evSockets(t){const n={'type2':'Type 2','type2_combo':'Combo CCS','chademo':'CHAdeMO','typee':'Prise E','type2_cable':'Type 2 câble','tesla_supercharger':'Tesla'};return Object.keys(t).map(k=>(k.match(/^socket:([^:]+)$/)||[])[1]).filter(Boolean).map(s=>n[s]||s).slice(0,3).join(', ')}
async function loadEV(quiet){
  if(evBusy)return;if(map.getZoom()<12){if(!quiet)toast('Zoome un peu pour voir les bornes.');return}
  evBusy=true;const b=map.getBounds(),c=map.getCenter();evAt=[c.lng,c.lat];
  try{const q=`[out:json][timeout:20];nwr["amenity"="charging_station"](${b.getSouth().toFixed(4)},${b.getWest().toFixed(4)},${b.getNorth().toFixed(4)},${b.getEast().toFixed(4)});out center 300;`;
    const r=await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:'data='+encodeURIComponent(q)});
    if(!r.ok)throw 0;const j=await r.json();evMk.forEach(m=>m.remove());evMk=[];if(!evOn)return;
    (j.elements||[]).forEach((e,i)=>{const lat=e.lat??(e.center&&e.center.lat),lon=e.lon??(e.center&&e.center.lon);if(!isFinite(lat)||!isFinite(lon))return;const t=e.tags||{};
      const kw=evPower(t),b2=document.createElement('button');b2.className='evpin';b2.style.animationDelay=Math.min(i*30,800)+'ms';
      b2.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>'+(kw?esc(Math.round(kw)+' kW'):'');
      const name=t.name||t.operator||t.network||'Borne de recharge';b2.setAttribute('aria-label',name+(kw?', '+Math.round(kw)+' kW':''));
      ['mousedown','touchstart','click'].forEach(ev=>b2.addEventListener(ev,x=>x.stopPropagation()));
      b2.addEventListener('click',()=>{if(mode!=='nav')openPlace({name,sub:['Borne de recharge',kw?Math.round(kw)+' kW':'',evSockets(t),t.capacity?t.capacity+' points de charge':'',t.fee==='no'?'gratuite':''].filter(Boolean).join(' · '),lat,lon,zoom:17},false)});
      evMk.push(new maplibregl.Marker({element:b2}).setLngLat([lon,lat]).addTo(map))});
    if(!quiet&&!evMk.length)toast('Aucune borne connue ici sur OpenStreetMap.');
  }catch(e){if(!quiet)toast('Les bornes ne répondent pas pour le moment.')}finally{evBusy=false}}
function toggleEV(on){evOn=on;store.set('evOn',on);$('#ev').setAttribute('aria-pressed',on);if(on)loadEV();else{evMk.forEach(m=>m.remove());evMk=[]}}
$('#ev').onclick=()=>toggleEV(!evOn);$('#ev').setAttribute('aria-pressed',evOn);
map.on('moveend',()=>{if(!evOn||mode==='nav')return;const c=map.getCenter();if(!evAt||dist(evAt,[c.lng,c.lat])>1500)loadEV(true)});

/* ---------- Mes lieux (js/lieux.js) ---------- */
async function geoLieux(){const g=store.get('geo',{});let change=false;
  for(const x of LIEUX){if(isFinite(x.lat)&&isFinite(x.lon))continue;if(!x.adresse)continue;const k=x.adresse;
    if(g[k]){x.lat=g[k][1];x.lon=g[k][0];continue}
    try{const r=await fetch(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(k)}&limit=1`);const j=await r.json();const f=(j.features||[])[0];
      if(f&&f.geometry){[x.lon,x.lat]=f.geometry.coordinates;g[k]=[x.lon,x.lat];change=true;continue}}catch(e){}
    try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q='+encodeURIComponent(k));const j=await r.json();if(j&&j[0]){x.lat=+j[0].lat;x.lon=+j[0].lon;g[k]=[x.lon,x.lat];change=true}}catch(e){}
    await new Promise(r=>setTimeout(r,1100))}
  if(change)store.set('geo',g);if(mode==='search'||mode==='idle')render()}
setTimeout(geoLieux,0); // après le chargement de tout le fichier (sinon la carte des événements n'est pas encore prête)

/* ---------- Brive aujourd'hui ---------- */
const geo=store.get('geo',{});let evtMk=[];
function dayN(d){return ((d.getDay()+6)%7)+1}
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function evtOn(x,d){if(x.jours)return x.jours.includes(dayN(d));if(x.du){const k=ymd(d);return k>=x.du&&k<=(x.au||x.du)}return false}
function evtNow(x){if(!evtOn(x,new Date()))return false;if(!x.fin)return true;const n=new Date(),hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');return hm<=x.fin}
function nextDate(x){const d=new Date();for(let i=0;i<8;i++){const t=new Date(d.getFullYear(),d.getMonth(),d.getDate()+i);if(evtOn(x,t)&&!(i===0&&!evtNow(x)))return {i,t}}return null}
const EVTCOL={marche:'#7C3AED',evenement:'#DB2777',fermeture:'#D93036'};
const EVTIC={marche:'<path d="M3 9l2-5h14l2 5M4 9v11h16V9M3 9h18M9 20v-6h6v6"/>',evenement:'<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',fermeture:'<circle cx="12" cy="12" r="9"/><path d="M7 12h10"/>'};
const evtIcon=(x,s)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EVTIC[x.type]||EVTIC.evenement}</svg>`;
function evtWhen(x,n){const day=n.i===0?'Aujourd’hui':n.i===1?'Demain':n.t.toLocaleDateString('fr-FR',{weekday:'long'}).replace(/^./,c=>c.toUpperCase());return day+(x.debut?' · '+x.debut.replace(':','h')+(x.fin?'–'+x.fin.replace(':','h'):''):'')}
async function geoEvents(){for(const x of EVTS){if(isFinite(x.lat)&&isFinite(x.lon))continue;if(!x.adresse)continue;const k=x.adresse;
    if(geo[k]){x.lat=geo[k][1];x.lon=geo[k][0];continue}
    try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q='+encodeURIComponent(k));const j=await r.json();if(j&&j[0]){x.lat=+j[0].lat;x.lon=+j[0].lon;geo[k]=[x.lon,x.lat];store.set('geo',geo)}}catch(e){}
    await new Promise(r=>setTimeout(r,1100))}
  drawEvents();if(mode==='search')render()}
function drawEvents(){evtMk.forEach(m=>m.remove());evtMk=[];
  EVTS.forEach((x,i)=>{if(!evtNow(x)||!isFinite(x.lat)||!isFinite(x.lon))return;const b=document.createElement('button');b.className='evt '+(x.type||'evenement');
    b.innerHTML=`<span class="e">${evtIcon(x,15)}</span>${esc(x.titre)}`;b.setAttribute('aria-label',x.titre+' aujourd’hui');
    ['mousedown','touchstart','click'].forEach(ev=>b.addEventListener(ev,z=>z.stopPropagation()));b.addEventListener('click',()=>{if(mode!=='nav')openEvent(i)});
    evtMk.push(new maplibregl.Marker({element:b}).setLngLat([x.lon,x.lat]).addTo(map))})}
function openEvent(i){const x=EVTS[i];if(!x)return;const n=nextDate(x);
  if(!isFinite(x.lat)){toast(x.titre+(n?' · '+evtWhen(x,n):''));return}
  openPlace({name:x.titre,sub:[n?evtWhen(x,n):'',x.info].filter(Boolean).join(' · '),lat:x.lat,lon:x.lon,zoom:16},false)}
function todayHtml(){const list=EVTS.map((x,i)=>({x,i,n:nextDate(x)})).filter(o=>o.n).sort((a,b)=>a.n.i-b.n.i).slice(0,4);if(!list.length)return '';
  return '<h3>Brive aujourd’hui</h3>'+list.map(({x,i,n})=>`<button class="today" data-ev="${i}"><span class="dot" style="background:${EVTCOL[x.type]||EVTCOL.evenement}">${evtIcon(x,19)}</span><span><b>${esc(x.titre)}</b><small>${esc(evtWhen(x,n))}${x.info?' · '+esc(x.info):''}</small></span></button>`).join('')}
setInterval(drawEvents,5*60000);

function toggleTheme(){const t=theme==='jour'?'nuit':'jour';
  if(autoTheme){const j=prochainChangement();store.set('themeForce',{t,jusqu:j.getTime()});
    toast(`Mode ${t==='nuit'?'sombre':'clair'} jusqu’au ${t==='nuit'?'coucher':'lever'} du soleil (${j.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'})}), puis retour à l’automatique.`)}
  else store.set('theme',t);
  theme=t;recolor()}
function majTheme(){const t=themeVoulu();if(t!==theme){theme=t;recolor();if(mode==='profile')render()}}
function basculerAuto(){autoTheme=!autoTheme;store.set('autoTheme',autoTheme);store.set('themeForce',null);if(!autoTheme)store.set('theme',theme);majTheme();
  toast(autoTheme?'Jour / nuit automatique : clair le jour, sombre après le coucher du soleil.':'Jour / nuit automatique coupé : le bouton lune/soleil décide.')}
setInterval(majTheme,60000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)majTheme()});
$('#recenter').onclick=()=>locate(true);
$('#north').onclick=()=>map.easeTo({bearing:0,pitch:0});
$('#theme').onclick=()=>{toggleTheme();if(mode==='profile')render()};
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
addEventListener('beforeinstallprompt',e=>{e.preventDefault();installEvt=e;if(mode==='search')render()});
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

const follow=new URLSearchParams(location.search).get('suivre');
if(follow&&/^[\w-]{6,64}$/.test(follow)){startViewer(follow)}
else{reports=reports.filter(alive);drawReports();drawParked();render();locate(false);geoEvents();if(evOn)map.once('idle',()=>loadEV(true))}
}
}
