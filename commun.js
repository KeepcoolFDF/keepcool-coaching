// Partagé par l'appli adhérent et l'espace coach
"use strict";
const PUBLIC='/storage/v1/object/public/exercices/';
const $=q=>document.querySelector(q);
const esc=t=>String(t??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const fr=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
const mn=x=>{x=Math.max(0,Math.ceil(x));return Math.floor(x/60)+':'+String(x%60).padStart(2,'0')};
const fichier=p=>CONFIG.url+PUBLIC+p.split('/').map(encodeURIComponent).join('/');
// Même règle que app_cle() dans la base : « Presse à cuisses » = « presse a  CUISSES »
const cle=t=>String(t??'').toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const ic=d=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
async function rpc(f,args={},jeton){
 const h={apikey:CONFIG.cle,'Content-Type':'application/json'};
 if(jeton)h.Authorization='Bearer '+jeton;else if(CONFIG.cle.startsWith('eyJ'))h.Authorization='Bearer '+CONFIG.cle;
 let r;try{r=await fetch(CONFIG.url+'/rest/v1/rpc/'+f,{method:'POST',headers:h,body:JSON.stringify(args),referrerPolicy:'no-referrer'})}catch{throw Object.assign(new Error('reseau'),{reseau:true})}
 const t=await r.text();let j=null;try{j=t?JSON.parse(t):null}catch{}
 if(!r.ok)throw Object.assign(new Error(j?.message||'erreur '+r.status),{statut:r.status,reseau:r.status>=500});
 return j}

// ---------- Lecture des programmes de KC Dossiers ----------
// Les coachs écrivent librement : « 1 min 30 », « 90 s », « 1'30 », « 1:30 », « 90 », « 2 »
function secs(t,u){if(t==null||t==='')return 0;if(typeof t==='number')t=String(t);t=t.toLowerCase().replace(',','.').trim();let m;
 if(m=t.match(/^(\d+)\s*(?::|'|’|min(?:utes?)?|mn|m)\s*(\d{1,2})(?!\d)(?!\s*(?:min|mn|m\b|'))/))return m[1]*60+ +m[2];
 if(!(m=t.match(/\d+(?:\.\d+)?/)))return 0;const n=+m[0],r=t.slice(m.index+m[0].length);
 // « 30-45 s » ou « 1 à 2 min » : on garde la première valeur, avec l'unité écrite à la fin
 if(/^[^a-z'"’]*(?:à|a|-)?[^a-z'"’]*\d*(?:\.\d+)?\s*(?:h)/.test(r)&&/\bh/.test(r))return n*3600;
 if(/min|mn|'(?!')|’|\bm\b/.test(r)&&!/^\s*s/.test(r))return Math.round(n*60);
 if(/s|"|''/.test(r))return Math.round(n);
 return Math.round(u==='s'||n>=10?n:n*60)}
// Nombre écrit sans unité : « 10 » en cardio veut dire 10 min, « 5 » en distance 5 km
const sansUnite=t=>/\d/.test(t)&&!/[a-z'’":]/i.test(t.replace(/\bà\b/g,''));
function duree(t,type){t=String(t??'');if(sansUnite(t)){const n=+t.replace(',','.').match(/\d+(?:\.\d+)?/)[0];if(type==='cardio'||type==='echauffement'&&n<=20)return Math.round(n*60)}return secs(t)}
const distance=t=>{t=String(t??'').trim();return sansUnite(t)?t+(parseFloat(t.replace(',','.'))<=50?' km':' m'):t};
const calories=t=>{t=String(t??'').trim();return t&&(sansUnite(t)?t+' kcal':t.replace(/\bk?cal(ories)?\b/i,'kcal'))};
const intensite=t=>{t=String(t??'').trim();const m=t.match(/^(?:niv(?:eau)?\.?\s*)?(\d+)$/i);return m?'Niveau '+m[1]:t&&t[0].toUpperCase()+t.slice(1)};
const pouls=t=>{t=String(t??'').trim();return sansUnite(t)?t+' bpm':t};
const objectifs=x=>[['Distance',distance(x.distance)],['Calories',calories(x.calories)],['Intensité',intensite(x.intensite)],['Pouls visé',pouls(x.fc)]].filter(o=>o[1]);
const enClair=O=>O.map(([l,v])=>l==='Intensité'&&!/^niveau/i.test(v)?'intensité '+v[0].toLowerCase()+v.slice(1):l==='Intensité'?v[0].toLowerCase()+v.slice(1):l==='Pouls visé'?'pouls '+v:v).join(', ');
// Intervalle de répétitions : « 10-15 », « 10 à 15 », « 10/15 ». Une suite de trois nombres (pyramide) n'en est pas un.
const plage=r=>{const m=String(r??'').match(/^\s*(\d+)\s*(?:-|–|à|\/)\s*(\d+)\s*$/);return m&&+m[1]<+m[2]?[+m[1],+m[2]]:null};
// Palier de charge : 5 kg pour les gros groupes musculaires, 2,5 kg pour les petits et tout ce qui se fait aux haltères
const palier=(nom,e)=>{const n=cle(nom),z=cle(e?.zone);if(/halter|kettlebell/.test(n+' '+cle(e?.machine)))return 2.5;return/quadri|cuiss|jambe|dos|pector|fess|ischio|corps entier/.test(z)?5:2.5};
// Double progression, à partir de la dernière fois : g = {but, rv: répétitions validées, sn: séries prévues, kg}
// Toutes les séries validées : une répétition de plus. Haut de l'intervalle partout : monter la charge. Sinon : même objectif.
function apres(g,[bas,haut]){const m=Math.min(...g.rv),k=g.kg.at(-1)??null,ok=g.rv.length>=g.sn&&g.rv.every(v=>v>=g.but)&&g.kg.every(v=>v===k);
 return ok?m>=haut?{but:haut,monte:true}:{but:Math.min(haut,Math.max(bas,m+1)),plus:true}:{but:Math.min(haut,Math.max(bas,g.but))}}
// « 4 séries × 8-12 », mais « 1 série : 5 km »
const fois=r=>!r?'':(/^\d+(?:[-/]|$)/.test(r)?' × ':' : ')+esc(r);
const kilos=t=>{const m=String(t??'').match(/^\s*(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?)?\s*$/i);return m?+m[1].replace(',','.'):null};
const entier=(t,d,max=30)=>{const m=String(t??'').match(/\d+/);return m?Math.min(max,Math.max(1,+m[0])):d};
const TITRES={echauffement:'Échauffement',muscu:'Musculation',superset:'Superset',circuit:'Circuit',tabata:'Tabata',cardio:'Cardio',gainage:'Gainage',retour:'Fin de séance'};
// Une séance devient une suite d'efforts : un effort = une série à faire, puis un repos.
function efforts(seance){const L=[],blocs=seance.blocs||[{type:'muscu',exercices:seance.exercices||[]}];
 blocs.forEach((b,bi)=>{const X=(b.exercices||[]).filter(x=>x?.nom).map(x=>{const m=!x.repetitions&&String(x.series??'').match(/^\s*(\d+)\s*[x×]\s*(\d+(?:-\d+)?)\s*$/i);return m?{...x,series:m[1],repetitions:m[2]}:x});if(!X.length)return;
  const base=(x,xi)=>({x:bi+'-'+xi,t:b.type,b:b.titre||TITRES[b.type]||'Séance',bk:b.consignes||'',n:x.nom,r:String(x.repetitions??''),d:duree(x.duree,b.type),c:kilos(x.charge),ct:String(x.charge??''),k:x.consignes||'',tempo:x.tempo||'',o:objectifs(x),i:enClair(objectifs(x)),mot:'Série'});
  if(b.type==='superset'){const N=entier(b.series,1);for(let s=1;s<=N;s++)X.forEach((x,i)=>L.push({...base(x,i),s,sn:N,p:i===X.length-1&&s<N?secs(b.repos):0}))}
  else if(b.type==='circuit'){const N=entier(b.tours,1);for(let s=1;s<=N;s++)X.forEach((x,i)=>L.push({...base(x,i),mot:'Tour',s,sn:N,p:i<X.length-1?secs(b.repos_exercices):s<N?secs(b.repos_tours):0}))}
  else if(b.type==='tabata'){const N=entier(b.series,1),R=entier(b.rounds,8);for(let s=1;s<=N;s++)for(let q=0;q<R;q++)L.push({...base(X[q%X.length],q%X.length),r:'',o:[],i:'',d:secs(b.travail,'s')||20,auto:q>0,mot:'Round',s:(s-1)*R+q+1,sn:N*R,p:q<R-1?secs(b.recuperation,'s')||10:s<N?secs(b.repos_series):0})}
  else X.forEach((x,i)=>{const N=entier(x.series,1);for(let s=1;s<=N;s++)L.push({...base(x,i),s,sn:N,p:secs(x.repos)})})});
 if(L.length)L[L.length-1].p=0;return L}
const estime=e=>{const D=e.o?.find(o=>o[0]==='Distance')?.[1],K=e.o?.find(o=>o[0]==='Calories')?.[1],n=t=>parseFloat(t.replace(',','.'))||0;return D?n(D)*(/km/i.test(D)?300:.3):K?n(K)*6:40};
const minutes=L=>Math.max(5,Math.round(L.reduce((a,e)=>a+(e.d||estime(e))+e.p,0)/300)*5);
// Fichiers du site gardés sur le téléphone : ouverture sans réseau (voir sw.js)
try{navigator.serviceWorker?.register('sw.js').catch(()=>{})}catch{}
