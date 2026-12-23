// Appli adhérent
"use strict";
{
const vue=$('#vue'),nav=$('#nav');
const lis=(k,d=null)=>{try{return JSON.parse(localStorage.getItem('kc_'+k))??d}catch{return d}},ecris=(k,v)=>{try{v==null?localStorage.removeItem('kc_'+k):localStorage.setItem('kc_'+k,JSON.stringify(v))}catch{}};
const I={maison:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',prog:'M3 9v6M6.5 6v12M17.5 6v12M21 9v6M6.5 12h11',bal:'M4 4h16v16H4zM8 9a5.5 5.5 0 018 0l-3 3h-2z',cad:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',x:'M6 6l12 12M18 6L6 18',g:'M15 5l-7 7 7 7',d:'M9 5l7 7-7 7',bas:'M5 9l7 7 7-7',hist:'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M8.5 15l2.5 2.5 4.5-4.5',oeil:'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 100 6 3 3 0 000-6z',oeilx:'M4 4l16 16M9.5 5.9A9 9 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 01-3 3.7M6 7.5A17 17 0 002.5 12S6 18.5 12 18.5a9 9 0 003.5-.7',eff:'M9 6h11v12H9l-6-6zM12 10l4 4M16 10l-4 4',play:'M8 5l11 7-11 7z',ok:'M5 12.5l4.5 4.5L19 7.5'};
const MES=[['poids','Poids','kg'],['grasse','Masse grasse','%'],['musculaire','Masse musculaire','kg'],['hydrique','Masse hydrique','%'],['viscerale','Graisse viscérale',''],['metabolisme','Métabolisme de base','kcal'],['age_metabolique','Âge métabolique','ans'],['osseuse','Masse osseuse','kg']];
const logo='<img class="logo" src="logo.png" alt="">';
let jeton=lis('jeton'),session=lis('session'),d=null,P=[],code='',premier=null,etape='',err='',occupe=false,horsLigne=false;
let H=[],plusH=false;
let s={v:'accueil',mesure:'poids'},L=[],son=null,verrou=null,fiche=null,retour=null;
const jour=t=>{const m=String(t).match(/^(\d{4})-(\d\d)-(\d\d)$/),x=m?new Date(+m[1],m[2]-1,+m[3]):new Date(t);return x.toLocaleDateString('fr-FR',{day:'numeric',month:'short'})};
const lundi=()=>{const x=new Date;x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return x};

// ---------- Installation ----------
// Android : le manifeste. iPhone : l'icône garde l'adresse affichée, qui doit donc contenir le lien personnel
// (l'appli installée n'y partage pas la mémoire de Safari).
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>1,INST=matchMedia('(display-mode:standalone)').matches||navigator.standalone===true;let invite=null;
if(!IOS){const l=document.createElement('link');l.rel='manifest';l.href='appli.webmanifest';document.head.append(l)}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;if(s.v==='accueil'&&d)dessine()});
addEventListener('appinstalled',()=>{invite=null;if(s.v==='accueil'&&d)dessine()});
const install=()=>INST||lis('pasinst')||!(invite||IOS)?'':`<div class="inst"><img src="icone.png" alt=""><div><b>Installe l’appli sur ton téléphone</b><p>${IOS?'Touche le bouton Partager, puis « Sur l’écran d’accueil ». À la première ouverture, retape ton code.':'Elle s’ouvre en un geste, comme les autres.'}</p><div>${IOS?'':'<button class="go" data-a="installer">Installer</button>'}<button class="b2" data-a="plustard">${IOS?'J’ai compris':'Plus tard'}</button></div></div></div>`;

// ---------- Connexion ----------
async function demarre(){
 const h=location.hash.match(/^#a=([0-9a-f]{48})$/)?.[1];
 if(h&&h!==jeton){['session','data','encours','attente','histo','cache'].forEach(k=>ecris(k));session=null;jeton=h;ecris('jeton',h)}
 if(!jeton)return message('Ouvre le lien envoyé par ton coach','Cette appli s’ouvre avec ton lien personnel ou ton QR code.');
 if(IOS&&!INST&&!h)try{history.replaceState(null,'','#a='+jeton)}catch{}
 if(session)return charge();
 connexion()}
async function connexion(){session=null;ecris('session');code='';premier=null;
 try{const e=await rpc('app_etat',{p_jeton:jeton});
  if(e.etat==='inconnu')return message('Ce lien ne marche plus','Demande un nouveau lien à ton coach.');
  if(e.etat==='expire')return message('Ce lien a expiré','Il fallait l’ouvrir dans les 14 jours. Demande à ton coach de te le renvoyer.');
  if(e.etat==='coach')return message('Accès bloqué','Trop de codes faux. Ton coach peut réinitialiser ton code.');
  if(e.etat==='bloque')return message('Accès en pause',`Trop de codes faux. Réessaie dans ${e.minutes} min, ou demande à ton coach de réinitialiser ton code.`,1);
  etape=e.etat;s.v='code';dessine(1)}catch{message('Pas de connexion','Vérifie ton réseau, puis réessaie.',1)}}
function message(t,p,re){s.v='message';nav.hidden=true;nav.style.display='none';vue.innerHTML=`<div class="centre noir" style="height:100%"><img class="marque grand" src="marque.png" alt="Keepcool"><h2>${t}</h2><p>${p}</p>${re?'<button class="go" data-a="reessaie">Réessayer</button>':''}</div>`}
async function valide(){occupe=true;err='';let r;
 if(etape==='nouveau'&&!premier){premier=code;code='';occupe=false;return dessine()}
 if(etape==='nouveau'&&premier!==code){premier=null;code='';err='Les deux codes sont différents. Recommence.';occupe=false;return dessine()}
 try{r=await rpc(etape==='nouveau'?'app_definir_code':'app_ouvrir',{p_jeton:jeton,p_code:code})}catch{err='Pas de connexion. Réessaie.'}
 occupe=false;code='';premier=null;
 if(r?.session){session=r.session;ecris('session',session);return charge()}
 if(r)switch(r.erreur){case'facile':err='Ce code est trop facile à deviner.';break;case'faux':err=`Code faux. Encore ${r.reste} essai${r.reste>1?'s':''}.`;break;default:return connexion()}
 dessine()}
async function charge(){
 try{const r=await rpc('app_lire',{p_session:session});if(r.erreur)return connexion();d=r;horsLigne=false;ecris('data',{...r,balance:[]})}
 catch{d=lis('data');horsLigne=true;if(!d)return message('Pas de connexion','Vérifie ton réseau, puis réessaie.',1)}
 for(const x of lis('attente',[]))if(!(d.seances||[]).some(y=>y.faite_le===x.faite_le)){d.seances=[x,...(d.seances||[])];if(new Date(x.faite_le)>new Date(d.publie_le))d.charges={...d.charges,...x.charges}}
 EXOS=d.exercices||{};P=(d.programme?.seances||[]).map((x,i)=>({nom:x.nom||'Séance '+(i+1),L:efforts(x)})).filter(x=>x.L.length);
 const e=lis('encours');if(e&&e.pub===d.publie_le&&P[e.i]&&Date.now()-e.deb<4*36e5){s=e;L=P[s.i].L;eveil(1)}else{ecris('encours');s={v:'accueil',mesure:'poids'}}
 dessine(1);envoie()}
async function histo(suite){let r;const loc=lis('attente',[]);
 try{r=await rpc('app_historique',{p_session:session,p_avant:suite?H[H.length-1].faite_le:null});if(r.erreur)return connexion();plusH=r.seances.length===30;const S=suite?[...H,...r.seances]:r.seances;H=[...loc.filter(x=>!S.some(y=>y.id===x.id)),...S];if(!suite)ecris('histo',H.slice(0,30))}
 catch{if(!suite)H=lis('histo',[])}
 s.att1=0;if(s.v==='seances'||s.v==='revoir'){const y=vue.scrollTop;dessine();vue.scrollTop=y}}
async function envoie(){let A=lis('attente',[]);for(const x of[...A]){try{const r=await rpc('app_seance_enregistrer',{p_session:session,p:x});if(r?.erreur==='session')return}catch(e){if(e.reseau)return}
  A=lis('attente',[]).filter(y=>y.id!==x.id);ecris('attente',A.length?A:null)}}
addEventListener('online',()=>session&&d&&envoie());

// ---------- Séance ----------
const ef=()=>L[s.p],fait=i=>s.f.includes(i),ck=(e,nom=P[s.i].nom)=>`${cle(nom).slice(0,40)}|${e.x}|${cle(e.n).slice(0,60)}`,POIDS=['muscu','superset','circuit','gainage'];
// Charge en cours : celle de l'adhérent, sinon celle du coach, sinon la dernière notée pour cet exercice
const actu=(e,nom)=>d.charges?.[ck(e,nom)]??e.c??(POIDS.includes(e.t)?d.dernieres?.[cle(e.n)]:null)??null,charge0=e=>{const v=s.ch[ck(e)]??actu(e);return e.c==null&&!v?null:v};
const peutPeser=e=>POIDS.includes(e.t)&&!(e.d&&!e.r);
const pas=v=>v<10?1:2.5;
// Ce qui a été fait, exercice par exercice : gardé dans l'historique et montré au coach
const detail=()=>exos().map(x=>{const I=s.f.filter(i=>L[i].x===x).sort((a,b)=>a-b),e=L.find(y=>y.x===x);return{k:ck(e),b:e.b,n:e.n,s:I.length,sn:L.filter(y=>y.x===x).length,r:e.r||(e.d?mn(e.d):e.i),prevu:e.c,...(e.d&&!e.r?{d:e.d}:{}),f:I.map(i=>s.r?.[i]??null),kg:charge0(e)!=null?I.map(i=>s.kg[i]):[]}});
const exos=()=>[...new Set(L.map(e=>e.x))],finis=x=>L.every((e,i)=>e.x!==x||fait(i));
const faites=()=>{const M=new Map;for(const x of d.seances||[])if(new Date(x.faite_le)>=lundi()&&!M.has(x.nom))M.set(x.nom,new Date(x.faite_le));return M};
const leJour=t=>t.toDateString()===new Date().toDateString()?'aujourd’hui':t.toLocaleDateString('fr-FR',{weekday:'long'});
const garde=()=>['seance','repos','fin'].includes(s.v)&&ecris('encours',s);
const det=e=>e.d&&!e.r?mn(e.d):`${esc(e.r)||esc(e.i)||'—'}${/^\d/.test(e.r)?' répétitions':''}${charge0(e)!=null?` à ${fr(charge0(e))} kg`:e.ct?` (${esc(e.ct)})`:''}`;
// Programme : la charge utilisée en ce moment, et celle du coach si l'adhérent l'a changée
const quoi=(e,nom)=>{const k=actu(e,nom),t=e.d&&!e.r?(e.d<60?e.d+' s':e.d%60?mn(e.d)+' min':e.d/60+' min'):`${esc(e.r)||esc(e.i)||'libre'}${e.c!=null?` · ${k===e.c?`${fr(k)} kg`:`<b>${fr(k)} kg</b>`}`:(e.ct?` · ${esc(e.ct)}`:'')+(k?` · <b>${fr(k)} kg</b>`:'')}`;return(e.sn>1?e.sn+' × ':'')+t+(e.c!=null&&k!==e.c?`<br>prévu : ${fr(e.c)} kg`:'')+(e.i&&(e.r||e.d)?`<br>${esc(e.i)}`:'')};
const V={
accueil(){const F=faites(),p=P.findIndex(x=>!F.has(x.nom)),i=P[s.sel]?s.sel:p<0?0:p,b=d.balance||[],l=b[b.length-1];return`${horsLigne?'<p class="avis">Hors connexion : tu peux quand même faire ta séance.</p>':''}<div class="noir hero"><div class="tete"><img class="marque" src="marque.png" alt="Keepcool"><button class="rond" data-a="verrou" aria-label="Verrouiller">${ic(I.cad)}</button></div>
<h1>Bonjour ${esc(d.prenom)}</h1><p class="petit">${!P.length?'Ton programme arrive bientôt.':P[s.sel]?'Voici la séance que tu as choisie.':p<0?'Toutes tes séances de la semaine sont faites, bravo.':'Ta prochaine séance est prête.'}</p>
${P.length?`<div class="carte">${logo}<p style="font-weight:700">${F.has(P[i].nom)?`Déjà faite ${leJour(F.get(P[i].nom))}`:`Environ ${minutes(P[i].L)} min`}</p><h2>${esc(P[i].nom)}</h2><button class="go" data-a="start" data-i="${i}">${F.has(P[i].nom)?'Refaire la séance':'Commencer la séance'}</button></div>`:''}</div>
<div class="pad">${install()}${P.length?(()=>{const n=P.filter(x=>F.has(x.nom)).length;return`<div class="semaine${n===P.length?' tout':''}"><div><h2>Ta semaine</h2><p>${n===P.length?'Toutes tes séances sont faites, bravo !':n?`${n} séance${n>1?'s':''} faite${n>1?'s':''}, encore ${P.length-n}`:'Aucune séance faite pour l’instant'}</p></div><b class="big">${n}/${P.length}</b><div class="jauge" aria-hidden="true">${P.map((x,q)=>`<i class="${q<n?'f':''}"></i>`).join('')}</div></div>
<h2 style="margin-top:24px">Choisis ta séance</h2><div class="sem">${P.map((x,q)=>{const f=F.get(x.nom);return`<button class="${f?'faite':''}" data-a="choisir" data-i="${q}" aria-pressed="${q===i}"><i aria-hidden="true">${f?ic(I.ok):q+1}</i><span><b>${esc(x.nom)}</b>${f?`<span class="ok">Faite ${leJour(f)}</span>`:`À faire, environ ${minutes(x.L)} min`}</span></button>`}).join('')}</div>`})():''}
${d.mot?`<div class="mot"><h2>Le mot de ton coach</h2><p style="white-space:pre-line">${esc(d.mot)}</p></div>`:''}
${l?.poids?`<div class="pese"><button data-a="balance"><span>Dernière pesée<br><span class="petit">${jour(l.date)}</span></span>${lis('cache')?'<span class="petit">Poids caché</span>':`<b class="big">${fr(l.poids)} kg</b>`}</button><button class="oeil" data-a="cachepoids" aria-pressed="${!!lis('cache')}" aria-label="${lis('cache')?'Afficher mon poids':'Cacher mon poids'}">${ic(lis('cache')?I.oeilx:I.oeil)}</button></div>`:''}</div>`},
programme(){return`<div class="noir hero"><img class="marque" src="marque.png" alt="Keepcool"><h1>Mon programme</h1><p class="petit">${esc(d.programme?.titre)||''}${d.programme?.du?` à partir du ${jour(d.programme.du)}`:''}</p></div><div class="pad" style="padding-top:6px">${d.programme?.consignes?`<p style="white-space:pre-line;padding:16px 0;border-bottom:1px solid var(--l)">${esc(d.programme.consignes)}</p>`:''}${P.map((x,i)=>{let b='',vu=new Set;return`<details><summary><span><h2>${esc(x.nom)}</h2><span class="petit">${new Set(x.L.map(e=>e.x)).size} exercices, environ ${minutes(x.L)} min</span></span>${ic(I.bas)}</summary>${x.L.map(y=>{if(vu.has(y.x))return'';vu.add(y.x);const t=y.b+y.x.split('-')[0];return`${t!==b?(b=t,`<div class="bloc">${esc(y.b)}</div>`):''}<div class="li">${media(y.n)?`<button data-a="demo" data-i="${esc(y.n)}">${ic(I.play)}${esc(y.n)}</button>`:`<span>${esc(y.n)}</span>`}<span>${quoi(y,x.nom)}${y.p?`<br>repos ${mn(y.p)}`:''}</span></div>`}).join('')}<button class="go" data-a="start" data-i="${i}">Commencer</button></details>`}).join('')||'<p style="padding:20px 0">Ton coach n’a pas encore envoyé de programme.</p>'}</div>`},
seance(){const x=ef(),E=exos(),k=E.indexOf(x.x),C=2*Math.PI*100,n=Math.min(x.sn,40),tr=C/n,ec=n>1?Math.min(16,tr*.3):0,ser=L.map((e,i)=>i).filter(i=>L[i].x===x.x),ok=fait(s.p),m=image(x.n),chrono=x.d&&!x.r,cg=s.att??charge0(x),fini=L.every((e,i)=>fait(i));
return`<div class="sea noir"><div class="tete"><button class="rond" data-a="quitter" aria-label="Arrêter la séance">${ic(I.x)}</button><div class="seg">${E.map(y=>`<i class="${finis(y)?'f':y===x.x?'c':''}"></i>`).join('')}</div><span class="num" style="font-weight:700">${k+1}/${E.length}</span></div>
<p class="bl">${esc(x.b)}</p><h1>${esc(x.n)}</h1>
<div class="${m?'duo':''}"><div class="anneau"><svg viewBox="0 0 228 228" width="100%" height="100%" aria-hidden="true"><g transform="rotate(-90 114 114)" fill="none" stroke-width="17">${Array.from({length:n},(_,q)=>`<circle cx="114" cy="114" r="100" stroke="${q+1<x.s||(q+1===x.s&&ok)?'#4cc9a0':q+1===x.s?'#fff':'#33403b'}" stroke-dasharray="${tr-ec} ${C}" stroke-dashoffset="${-(q*tr+ec/2)}"/>`).join('')}</g></svg><div>${chrono&&!ok?`<small>${x.sn>1?`${x.mot} ${x.s}/${x.sn}`:'Durée'}</small><span class="big num" id="tps" style="font-size:40px">${mn(s.chrono?(s.chrono-Date.now())/1000:x.d)}</span>`:`<small>${ok?'Fait':x.mot}</small><span class="big num">${x.s}/${x.sn}</span>`}</div></div>
${m?`<button class="film" data-a="demo" data-i="${esc(x.n)}" aria-label="Voir le mouvement : ${esc(x.n)}">${m}<span>Voir le mouvement</span></button>`:''}</div>
<div class="trio">${(T=>T.map(([l,v],q)=>`<div class="${T.length%2&&q===T.length-1?'seul':q%2?'dr':''}"><small>${l}</small><b class="num${v.length>9?' long':''}">${esc(v)}</b></div>`).join(''))([...(chrono?[['Durée',mn(x.d)]]:x.r||!x.o.length?[['Répétitions',x.r||'Libre']]:[]),...x.o,...(x.p||!x.o.length?[['Repos',x.p?mn(x.p):'Aucun']]:[])])}${cg!=null?`<div class="large"><div class="chg"><button data-a="moins" aria-label="Moins de charge">−</button><button class="val" data-a="poids" aria-label="Écrire la charge, ${fr(cg)} kg"><span>Charge</span> <b class="num">${fr(cg)} kg</b></button><button data-a="plus" aria-label="Plus de charge">+</button></div>${x.c!=null&&cg!==x.c?`<p class="prevu">Prévu par ton coach : ${fr(x.c)} kg</p>`:''}</div>`:x.ct||peutPeser(x)?`<div class="large">${x.ct?`<p class="prevu">Charge prévue : ${esc(x.ct)}</p>`:''}${peutPeser(x)?'<button class="note" data-a="poids">+ Noter mon poids</button>':''}</div>`:''}</div>
<p class="cons">${esc([x.k,x.bk,x.tempo&&`Tempo ${x.tempo}.`].filter(Boolean).join(' '))}</p>
${s.sai?`<div class="conf" role="dialog" aria-label="Noter mon poids"><label for="pds">Poids utilisé, en kg</label><input id="pds" inputmode="decimal" autocomplete="off" maxlength="6" value="${cg?fr(cg).replace(/\s/g,''):''}" placeholder="Ex. 12,5"><p class="perr" role="alert"></p><div><button class="b2" data-a="pnon">Annuler</button><button class="go" data-a="pok">Valider</button></div></div>`:s.att!=null?`<div class="conf" role="alertdialog" aria-label="Confirmer la charge"><p>Passer de ${fr(charge0(x))} à <b>${fr(s.att)} kg</b> ? Ton coach le verra.</p><div><button class="b2" data-a="garder">Garder ${fr(charge0(x))} kg</button><button class="go" data-a="confirmer">Confirmer</button></div></div>`:s.rate!=null?`<div class="conf" role="dialog" aria-label="Série pas réussie"><p>Combien de répétitions as-tu faites, sur ${parseInt(x.r)} ?</p><div class="chg rep"><button data-a="rmoins" aria-label="Moins">−</button><b class="big num">${s.rate}</b><button data-a="rplus" aria-label="Plus" ${s.rate>=parseInt(x.r)-1?'disabled':''}>+</button></div><div><button class="b2" data-a="rnon">Annuler</button><button class="go" data-a="rok">Valider</button></div></div>`:`<div class="bas"><button class="cote" data-a="prec" aria-label="Exercice précédent" ${k?'':'disabled'}>${ic(I.g)}</button><button class="go" data-a="${fini?'finir':ok?'reste':chrono&&!s.chrono?'chrono':'serie'}">${fini?'Voir le résumé':ok?'Continuer':chrono?(s.chrono?'Terminé':'Démarrer'):'Série terminée'}</button><button class="cote" data-a="suiv" aria-label="Exercice suivant" ${k<E.length-1?'':'disabled'}>${ic(I.d)}</button></div>${!ok&&(chrono?s.chrono:parseInt(x.r)>0)?`<button class="pasok" data-a="echec">${chrono?'Je n’ai pas tenu jusqu’au bout':'Série pas réussie'}</button>`:''}`}</div>`},
repos(){const x=ef(),m=image(x.n);return`<div class="repos noir"><div class="niv" id="niv"></div><div class="couche"><div class="pill" ${m?'':'style="display:block"'}><div><small>Ensuite</small><strong>${esc(x.n)}</strong>${x.mot} ${x.s}/${x.sn}, ${det(x)}</div>${m?`<button class="film" data-a="demo" data-i="${esc(x.n)}" aria-label="Voir le mouvement">${m}</button>`:''}</div>
<div class="chrono" role="timer"><span>Récupération</span><span class="big num" id="rst" style="color:#fff">${mn((s.fin-Date.now())/1000)}</span></div>
<div class="trois"><button data-a="r-">−15 s</button><button class="p" data-a="passer">Je reprends</button><button data-a="r+">+15 s</button></div><button class="ann" data-a="annuler">Annuler la dernière série</button></div></div>`},
fin(){const kg=total();return`<div class="noir hero"><img class="marque" src="marque.png" alt="Keepcool"><h1>Séance terminée</h1><p class="petit">${esc(P[s.i].nom)}</p><div class="chiffres" ${kg?'':'style="grid-template-columns:1fr 1fr"'}><div><b class="big">${s.f.length}</b>séries</div>${kg?`<div><b class="big">${fr(kg)}</b>kg soulevés</div>`:''}<div><b class="big">${Math.max(1,Math.round((s.arr-s.deb)/6e4))}</b>min</div></div></div>
<div class="pad"><h2>C’était comment ?</h2><div class="choix">${['Facile','Bien','Dur'].map(a=>`<button data-a="avis" data-i="${a}" aria-pressed="${s.avis===a}">${a}</button>`).join('')}</div><label for="note" style="font-weight:700">Un mot pour ton coach</label><textarea id="note" maxlength="1000" placeholder="Une charge trop lourde, une question…">${esc(s.note)}</textarea><button class="go" data-a="terminer">Enregistrer la séance</button><button class="b2" data-a="reprendre" style="width:100%;margin-top:10px">Revenir à la séance</button></div>`},
seances(){let m='';return`<div class="noir hero"><img class="marque" src="marque.png" alt="Keepcool"><h1>Mes séances</h1><p class="petit">Touche une séance pour voir le détail.</p></div><div class="pad" style="padding-top:4px">${H.map(x=>{const q=new Date(x.faite_le).toLocaleDateString('fr-FR',{month:'long',year:'numeric'}),t=q!==m?`<h2 class="mois">${m=q}</h2>`:'';return`${t}<button class="sea1" data-a="revoir" data-i="${esc(x.id)}"><span class="date"><b class="big">${new Date(x.faite_le).getDate()}</b>${new Date(x.faite_le).toLocaleDateString('fr-FR',{weekday:'short'})}</span><span><strong>${esc(x.nom)}</strong><span class="petit">${x.minutes} min, ${x.series} séries${+x.kg?`, ${fr(x.kg)} kg`:''}</span></span>${ic(I.d)}</button>`}).join('')||`<p style="padding:22px 0">${s.att1?'Chargement…':horsLigne?'Tes séances s’affichent avec une connexion.':'Tes séances apparaîtront ici dès la première terminée.'}</p>`}${plusH?'<button class="b2" data-a="encore" style="width:100%;margin-top:16px;justify-content:center">Voir les plus anciennes</button>':''}</div>`},
revoir(){const x=H.find(y=>y.id===s.hi);if(!x){s.v='seances';return V.seances()}const D2=complete(x),pr=D2.reduce((a,y)=>a+(y.sn||y.s),0),fa=D2.reduce((a,y)=>a+y.s,0),q=pr?fa/pr:1,C=2*Math.PI*52;let b=null;
return`<div class="noir hero"><div class="tete"><button class="rond" data-a="seances" aria-label="Retour">${ic(I.g)}</button><span class="petit" style="font-size:15px">${new Date(x.faite_le).toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</span></div>
<div class="bilan"><div><h1>${esc(x.nom)}</h1>${x.avis?`<span class="etiq">Ressenti : ${esc(x.avis)}</span>`:''}</div><div class="tour" role="img" aria-label="${fa} séries faites sur ${pr}"><svg viewBox="0 0 120 120" aria-hidden="true"><g fill="none" stroke-width="12" transform="rotate(-90 60 60)"><circle cx="60" cy="60" r="52" stroke="#33403b"/><circle cx="60" cy="60" r="52" stroke="#4cc9a0" stroke-dasharray="${C*q} ${C}"/></g></svg><span><b class="big">${D2.length?fa:x.series}</b>${pr>fa?`sur ${pr}`:'séries'}</span></div></div>
<div class="trois3"><div><b class="big">${x.minutes}</b> min</div>${+x.kg?`<div><b class="big">${fr(x.kg)}</b> kg soulevés</div>`:''}${D2.length?`<div><b class="big">${D2.filter(y=>y.s).length}</b> exercice${D2.filter(y=>y.s).length>1?'s':''}</div>`:''}</div></div>
<div class="pad" style="padding-top:8px">${D2.map(y=>{const t=y.b&&y.b!==b?`<h2 class="mois">${esc(b=y.b)}</h2>`:'';return t+carteExo(y,x)}).join('')||'<p style="padding:16px 0">Le détail des exercices est gardé depuis la dernière mise à jour. Il manque pour cette séance.</p>'}${x.note?`<div class="motadh"><strong>Ton mot au coach</strong><br>${esc(x.note)}</div>`:''}</div>`},
balance(){const b=d.balance||[],M=MES.filter(m=>b.some(x=>x[m[0]]!=null));if(!M.length)return`<div class="noir hero"><img class="marque" src="marque.png" alt="Keepcool"><h1>Ma balance</h1></div><p class="pad">${horsLigne?'Tes mesures s’affichent avec une connexion.':'Tes mesures apparaîtront après ta prochaine pesée.'}</p>`;
if(!M.some(m=>m[0]===s.mesure))s.mesure=M[0][0];const[k,n,u]=M.find(m=>m[0]===s.mesure),v=b.filter(x=>x[k]!=null),z=v[v.length-1],e=z[k]-v[0][k];
return`<div class="noir hero" style="border-radius:0"><img class="marque" src="marque.png" alt="Keepcool"><h1>Ma balance</h1><p class="petit">Dernière pesée le ${jour(b[b.length-1].date)}</p></div>
<div class="graph"><p style="font-weight:700">${n}</p><span class="big num">${fr(z[k])}</span> <b>${u}</b><p>${v.length<2?'Première mesure':ecart(e)==='stable'?`Stable depuis le ${jour(v[0].date)}`:`${ecart(e)} ${u} depuis le ${jour(v[0].date)}`}</p><svg id="courbe" role="img" aria-label="${n} : ${v.map(x=>jour(x.date)+' '+fr(x[k])).join(', ')}"></svg></div>
<div class="pad" style="padding-inline:10px">${M.map(([k,n,u])=>{const v=b.filter(x=>x[k]!=null);return`<button class="mes" data-a="mesure" data-i="${k}" aria-pressed="${k===s.mesure}"><span>${n}</span><b class="num">${fr(v[v.length-1][k])} ${u}</b><span class="num">${v.length>1?ecart(v[v.length-1][k]-v[0][k]):''}</span></button>`}).join('')}</div>`},
code(){return`<div class="code noir"><img class="marque grand" src="marque.png" alt="Keepcool"><h2 style="margin-top:34px">${etape==='nouveau'?premier?'Retape ton code':'Choisis ton code':'Ton code'}</h2><p style="color:#b9c5c1;margin-top:6px">${etape==='nouveau'&&!premier?'6 chiffres, à retenir pour tes prochaines visites':'6 chiffres'}</p><div class="pts" role="status" aria-label="${code.length} chiffres sur 6">${[0,1,2,3,4,5].map(i=>`<i class="${i<code.length?'f':''}"></i>`).join('')}</div><p class="erreur" role="alert">${occupe?'Un instant…':err}</p><div class="pave">${[1,2,3,4,5,6,7,8,9].map(n=>`<button data-a="ch" data-i="${n}">${n}</button>`).join('')}<span></span><button data-a="ch" data-i="0">0</button><button class="vide" data-a="eff" aria-label="Effacer" style="display:grid;place-items:center">${ic(I.eff)}</button></div>${etape==='code'?'<p style="color:#b9c5c1;font-size:14px;margin-top:18px">Code oublié ? Ton coach peut le réinitialiser.</p>':''}</div>`}};
// Séances enregistrées sans le nom des blocs ni les séries prévues : on les retrouve dans le programme,
// s'il n'a pas été renvoyé depuis et si tous les exercices correspondent encore.
function complete(x){const D2=x.detail||[];if(!D2.length||D2.every(y=>y.b)||new Date(x.faite_le)<new Date(d.publie_le))return D2;
 const p=P.find(y=>y.nom===x.nom);if(!p)return D2;const M=new Map;
 p.L.forEach(e=>{const k=`${cle(p.nom).slice(0,40)}|${e.x}|${cle(e.n).slice(0,60)}`,o=M.get(k);if(o)o.sn++;else M.set(k,{k,b:e.b,n:e.n,s:0,sn:1,r:e.r||(e.d?mn(e.d):e.i),prevu:e.c,kg:[]})});
 if(!D2.every(y=>M.has(y.k)))return D2;
 return[...M.values()].map(m=>{const y=D2.find(z=>z.k===m.k);return y?{...y,b:m.b,sn:Math.max(m.sn,y.s)}:m})}
// Un exercice d'une séance passée : image, séries une par une, total soulevé
const dur=v=>v<60?v+' s':mn(v);
// Évolution : charge la plus lourde comparée à la fois d'avant pour le même exercice
function evolution(y,x){const m=Math.max(0,...y.kg);if(!m)return'';const a=H.filter(z=>new Date(z.faite_le)<new Date(x.faite_le)).sort((p,q)=>new Date(q.faite_le)-new Date(p.faite_le)).find(z=>z.detail?.some(w=>cle(w.n)===cle(y.n)&&Math.max(0,...w.kg)));if(!a)return'';
 const v=Math.max(...a.detail.filter(w=>cle(w.n)===cle(y.n)).flatMap(w=>w.kg)),e=Math.round((m-v)*100)/100;return`<p class="evo${e>0?' plus':''}">${e?`${e>0?'+':'−'}${fr(Math.abs(e))} kg`:'Même charge'} par rapport au ${jour(a.faite_le)}</p>`}
function carteExo(y,x){const m=image(y.n),N=Math.max(y.sn||0,y.s),rep=parseInt(y.r)||0,F=y.f||[],nf=F.filter(v=>v!=null).length,tot=y.kg.reduce((a,k,q)=>a+k*(F[q]??rep),0),plein=y.s>=N,change=y.prevu!=null&&y.kg.some(k=>k!==y.prevu);
 const case1=q=>{const r=F[q],bas=r!=null?`${y.d?dur(r):r} sur ${y.d?dur(y.d):rep}`:y.r?`× ${esc(y.r)}`:'';return`<div class="${r!=null?'rat':y.prevu!=null&&y.kg[q]!==y.prevu?'autre':''}"><small>Série ${q+1}${r!=null?' ✕':''}</small><b>${y.kg.length?fr(y.kg[q])+' kg':r!=null?bas:esc(y.r)||'Fait'}</b>${y.kg.length&&bas?`<span>${bas}</span>`:''}${r!=null?'<span class="sr">pas réussie</span>':''}</div>`};
 return`<article class="cexo${y.s?'':' rate'}"><div class="cexo1">${m?`<button class="mini" data-a="demo" data-i="${esc(y.n)}" aria-label="Voir le mouvement : ${esc(y.n)}">${m}</button>`:''}<div><h3>${esc(y.n)}</h3><span class="petit">${!y.s?'Pas fait':`${y.s}${plein?'':` sur ${N}`} série${N>1?'s':''}${fois(y.r)}`}</span>${nf?`<span class="etiq att">${nf} série${nf>1?'s':''} pas réussie${nf>1?'s':''}</span>`:''}</div>${y.s&&plein&&!nf?`<span class="coche" role="img" aria-label="Terminé">${ic(I.ok)}</span>`:''}</div>
${!y.s||(N===1&&!y.kg.length&&!nf)?'':N>10?`<div class="barre10"><i style="width:${y.s/N*100}%"></i></div>`:`<div class="series">${Array.from({length:N},(_,q)=>q<y.s?case1(q):`<div class="non"><small>Série ${q+1}</small><b>–</b></div>`).join('')}</div>`}
${evolution(y,x)}${change||tot?`<p class="tot">${tot?`<span>Total : <b>${fr(tot)} kg</b></span>`:''}${change?`<span>Prévu par ton coach : ${fr(y.prevu)} kg</span>`:''}</p>`:''}</article>`}
const charges=k=>k.every(v=>v===k[0])?fr(k[0])+' kg':k.map(fr).join(' / ')+' kg';
const ecart=e=>Math.abs(e)<.05?'stable':(e>0?'+':'−')+fr(Math.abs(e));
const total=()=>s.f.reduce((a,i)=>{const e=L[i],n=s.r?.[i]??(parseInt(e.r)||0);return a+n*(s.kg[i]||0)},0);
function dessine(haut){if(!V[s.v])return;vue.innerHTML=V[s.v]();
 const m=['accueil','programme','seances','revoir','balance'].includes(s.v);nav.hidden=!m;nav.style.display=m?'':'none';
 nav.innerHTML=[['accueil','Accueil',I.maison],['programme','Programme',I.prog],['seances','Séances',I.hist],['balance','Balance',I.bal]].map(([a,t,q])=>`<button data-a="${a}" ${s.v===a||(a==='seances'&&s.v==='revoir')?'aria-current="page"':''}>${ic(q)}${t}</button>`).join('');
 if(haut&&!fiche){vue.scrollTop=0;vue.focus({preventScroll:true})}
 if(s.v==='balance')courbe();if(s.v==='repos')tic();garde()}
function courbe(){const g=$('#courbe');if(!g)return;const v=d.balance.filter(x=>x[s.mesure]!=null).slice(-6),q=v.map(x=>x[s.mesure]),w=g.clientWidth,a=Math.min(...q),b=Math.max(...q),X=i=>q.length<2?w/2:26+i*(w-52)/(q.length-1),Y=y=>b===a?84:46+(b-y)/(b-a)*88,pt=q.map((y,i)=>X(i)+' '+Y(y)).join('L');
 g.innerHTML=(q.length>1?`<path d="M${pt}L${X(q.length-1)} 162L${X(0)} 162Z" fill="#101413" opacity=".12"/><path d="M${pt}" fill="none" stroke="#101413" stroke-width="4" stroke-linejoin="round"/>`:'')+q.map((y,i)=>`<circle cx="${X(i)}" cy="${Y(y)}" r="7" fill="#fff" stroke="#101413" stroke-width="4"/><text x="${X(i)}" y="${Y(y)-16}" text-anchor="middle" font-size="14" font-weight="800">${fr(y)}</text>${q.length<5||i%2===(q.length-1)%2?`<text x="${X(i)}" y="184" text-anchor="middle" font-size="13" font-weight="600">${jour(v[i].date)}</text>`:''}`).join('')}
function bip(){try{navigator.vibrate?.([250,120,250])}catch{}if(son)[0,.22,.44].forEach((t,i)=>{const o=son.createOscillator(),g=son.createGain();o.frequency.value=i<2?740:1100;g.gain.value=.25;o.connect(g).connect(son.destination);o.start(son.currentTime+t);o.stop(son.currentTime+t+.14)})}
async function eveil(on){try{if(on&&!verrou){verrou=await navigator.wakeLock.request('screen');verrou.addEventListener('release',()=>verrou=null)}else if(!on)await verrou?.release()}catch{}}
const suivant=()=>{let n=L.findIndex((e,i)=>i>s.p&&!fait(i));return n<0?L.findIndex((e,i)=>!fait(i)):n};
function serie(){const e=ef(),p=s.p;if(fait(p))return;s.f.push(p);s.kg[p]=charge0(e)||0;if(charge0(e)!=null)s.uti[ck(e)]=charge0(e);s.chrono=0;s.att=null;s.rate=null;s.sai=0;
 const n=suivant();if(n<0)return A.finir();s.p=n;if(e.p){s.tot=e.p;s.fin=Date.now()+e.p*1000;s.v='repos'}else arrive();dessine(1)}
function arrive(){s.v='seance';const e=ef();s.chrono=e.auto&&e.d?Date.now()+e.d*1000:0}
function tic(){if(s.v==='repos'){const r=(s.fin-Date.now())/1000;if(r<=0){bip();arrive();return dessine(1)}$('#rst').textContent=mn(r);$('#niv').style.transform=`scaleY(${Math.min(1,r/s.tot)})`}
 else if(s.v==='seance'&&s.chrono){const r=(s.chrono-Date.now())/1000;if(r<=0){bip();return serie()}const t=$('#tps');if(t)t.textContent=mn(r)}}
function ouvre(n){if(!fiche)retour=document.activeElement;fiche=n;const m=media(n),e=EXOS[cle(n)],x=D[m?.n],q=$('#fiche');if(!m)return ferme();q.hidden=false;vue.inert=nav.inert=true;const z=e?.zone||x?.z,k=e?.consignes?.length?e.consignes:x?.k||[],ds=m.t==='dessin';
 q.innerHTML=`<div class="fh"><h2 id="ftitre">${esc(n)}</h2><button class="rond noir" data-a="ferme" aria-label="Fermer" style="flex:none">${ic(I.x)}</button></div><div class="film">${image(n)}</div>${ds?'<div class="phase big"><span id="phase"></span></div>':''}<div class="pad">${ds?`<div class="outils"><button data-a="pause" aria-pressed="${pause}">${pause?'Lecture':'Pause'}</button><button data-a="lent" aria-pressed="${lent}">Au ralenti</button></div>`:''}${z?`<p style="font-weight:800">${esc(z)}</p>`:''}${ds?'<p class="petit">En rouge sur le dessin : la zone qui travaille.</p>':''}${k.length?`<h2 style="margin-top:22px">Bien se placer</h2><ol>${k.map(y=>`<li>${esc(y)}</li>`).join('')}</ol>`:''}</div>`;
 q.scrollTop=0;phase();q.querySelector('[data-a=ferme]').focus({preventScroll:true})}
function ferme(){fiche=null;$('#fiche').hidden=true;$('#fiche').innerHTML='';vue.inert=nav.inert=false;retour?.isConnected&&retour.focus({preventScroll:true})}
function phase(){const q=$('#phase'),n=fiche&&media(fiche)?.n;if(q&&n){const a=etat(n),x=D[n].m[a.i]||D[n].m[0];if(q.textContent!==x)q.textContent=x}}
surImage=phase;apresPanne=()=>{if(!d)return;if(fiche)ouvre(fiche);dessine()};
const va=v=>()=>{s.v=v;dessine(1)},saute=k=>{const E=exos(),x=E[E.indexOf(ef().x)+k];if(!x)return;s.chrono=0;s.att=null;s.rate=null;s.sai=0;const i=L.findIndex((e,i)=>e.x===x&&!fait(i));s.p=i<0?L.findIndex(e=>e.x===x):i;dessine(1)};
const A={accueil:va('accueil'),programme:va('programme'),seances(){if(s.v!=='revoir'){H=lis('histo',[]);s.att1=!H.length;histo()}s.v='seances';dessine(1)},revoir(i){s.hi=i;s.v='revoir';dessine(1)},encore:()=>histo(true),choisir(i){s.sel=+i;dessine();vue.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})},balance:va('balance'),reessaie:()=>demarre(),
 async verrou(){const x=session;session=null;ecris('session');ecris('data');try{await rpc('app_fermer',{p_session:x})}catch{}connexion()},
 start(i){L=P[i].L;s={v:'seance',mesure:'poids',i:+i,p:0,f:[],kg:{},ch:{},uti:{},att:null,r:{},rate:null,chrono:0,avis:'',note:'',deb:Date.now(),pub:d.publie_le,id:crypto.randomUUID()};eveil(1);dessine(1)},
 poids(){s.sai=1;s.att=null;s.rate=null;dessine();const i=$('#pds');i?.focus();i?.select()},pnon(){s.sai=0;dessine()},
 pok(){const v=Math.round(parseFloat($('#pds').value.replace(',','.'))*100)/100,e=ef();if(!(v>=0&&v<=1000)){document.querySelector('.perr').textContent='Écris un nombre, par exemple 12,5.';return}
  // séries déjà faites sans poids noté : elles prennent celui-ci
  if(charge0(e)==null)s.f.forEach(i=>{if(L[i].x===e.x&&!s.kg[i])s.kg[i]=v});s.ch[ck(e)]=v;if(s.f.some(i=>L[i].x===e.x)&&v)s.uti[ck(e)]=v;s.sai=0;dessine()},
 quitter(){s.sai=0;s.chrono=0;s.att=null;s.rate=null;if(s.f.length)A.finir();else{eveil(0);ecris('encours');s={v:'accueil',mesure:'poids'};dessine(1)}},
 bouge(v){s.att=v===charge0(ef())?null:v;dessine()},moins(){const v=s.att??charge0(ef());A.bouge(Math.max(0,v-(v<=10?1:2.5)))},plus(){const v=s.att??charge0(ef());A.bouge(v+pas(v))},echec(){const e=ef();if(s.chrono){(s.r??={})[s.p]=Math.max(0,Math.min(e.d-1,Math.round(e.d-(s.chrono-Date.now())/1000)));return serie()}s.rate=Math.max(0,(parseInt(e.r)||1)-1);dessine()},
 rplus(){s.rate=Math.min((parseInt(ef().r)||1)-1,s.rate+1);dessine()},rmoins(){s.rate=Math.max(0,s.rate-1);dessine()},rnon(){s.rate=null;dessine()},rok(){(s.r??={})[s.p]=s.rate;serie()},garder(){s.att=null;dessine()},confirmer(){s.ch[ck(ef())]=s.att;s.att=null;dessine()},
 prec:()=>saute(-1),suiv:()=>saute(1),reste(){s.p=suivant();dessine(1)},chrono(){s.chrono=Date.now()+ef().d*1000;dessine()},serie,
 'r-'(){s.fin-=15000;tic();garde()},'r+'(){s.fin+=15000;s.tot=Math.max(s.tot,(s.fin-Date.now())/1000);tic();garde()},
 passer(){arrive();dessine(1)},annuler(){const p=s.f.pop();if(p!=null){s.p=p;if(s.r)delete s.r[p]}s.chrono=0;s.v='seance';dessine(1)},
 finir(){s.arr=Date.now();s.v='fin';eveil(0);dessine(1)},reprendre(){const n=suivant();if(n>=0)s.p=n;s.chrono=0;s.v='seance';eveil(1);dessine(1)},avis(a){s.avis=a;dessine()},
 terminer(){const x={id:s.id,faite_le:new Date(s.arr).toISOString(),nom:P[s.i].nom,minutes:Math.max(1,Math.round((s.arr-s.deb)/6e4)),series:s.f.length,kg:total(),avis:s.avis,note:s.note,charges:s.uti,detail:detail()};
  ecris('attente',[...lis('attente',[]),x]);ecris('encours');d.seances=[x,...(d.seances||[])];d.charges={...d.charges,...s.uti};d.dernieres={...d.dernieres,...Object.fromEntries(x.detail.filter(y=>y.kg.at(-1)).map(y=>[cle(y.n),y.kg.at(-1)]))};ecris('data',{...d,balance:[]});ecris('histo',[x,...lis('histo',[])].slice(0,30));s={v:'accueil',mesure:'poids'};dessine(1);envoie()},
 async installer(){const q=invite;invite=null;await q?.prompt();dessine()},plustard(){ecris('pasinst',1);dessine()},
 cachepoids(){ecris('cache',lis('cache')?null:1);const y=vue.scrollTop;dessine();vue.scrollTop=y;vue.querySelector('.oeil')?.focus({preventScroll:true})},mesure(k){s.mesure=k;dessine();vue.scrollTop=0},demo:ouvre,ferme,pause(){pause=!pause;ouvre(fiche)},lent(){lent=!lent;ouvre(fiche)},
 ch(n){if(occupe||code.length>5)return;err='';code+=n;dessine();if(code.length===6)valide()},eff(){code=code.slice(0,-1);dessine()}};
$('#app').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;try{son??=new(window.AudioContext||window.webkitAudioContext)();son.resume()}catch{}A[b.dataset.a](b.dataset.i)});
document.addEventListener('input',e=>{if(e.target.id==='note'){s.note=e.target.value;garde()}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&fiche)ferme();if(e.key==='Enter'&&e.target.id==='pds')A.pok();if(s.v==='code'&&!e.repeat){if(/^\d$/.test(e.key))A.ch(e.key);else if(e.key==='Backspace')A.eff()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden||!d)return;if(['seance','repos'].includes(s.v)){eveil(1);tic()}else if(['accueil','programme','balance'].includes(s.v)&&session)charge()});
addEventListener('hashchange',()=>{d=null;demarre()});
const ro=new ResizeObserver(()=>s.v==='balance'&&d&&courbe());ro.observe(vue);
// Nouvelle version en ligne : on recharge, mais jamais pendant une séance, une saisie ou hors connexion
const VERS=document.querySelector('script[src^="app.js"]').src.split('v=')[1];
async function maj(){if(!VERS||['seance','repos','fin','code'].includes(s.v)||lis('encours'))return;
 try{const h=await(await fetch('index.html',{cache:'no-store'})).text(),v=h.match(/app\.js\?v=(\d+)/)?.[1];
  if(v&&v!==VERS&&!['seance','repos','fin','code'].includes(s.v)&&sessionStorage.getItem('kc_maj')!==v){sessionStorage.setItem('kc_maj',v);location.reload()}}catch{}}
document.addEventListener('visibilitychange',()=>document.hidden||maj());
setInterval(tic,200);demarre().finally(maj);
}
