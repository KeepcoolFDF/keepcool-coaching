// Garde les fichiers du site pour ouvrir l'appli sans réseau. Aucune donnée d'adhérent ne passe ici :
// tout ce qui vient de Supabase est laissé au navigateur.
const C='kc-site';
const adresse=q=>{const u=new URL(q);return u.origin+u.pathname.replace(/\/index\.html$/,'/')+(u.searchParams.has('v')?'?v='+u.searchParams.get('v'):'')};
async function range(q,r){if(!r.ok||r.redirected)return;const c=await caches.open(C),a=adresse(q),nu=a.split('?')[0];
 for(const k of await c.keys())if(k.url!==a&&k.url.split('?')[0]===nu)await c.delete(k);
 await c.put(a,r)}
addEventListener('install',e=>{skipWaiting();e.waitUntil((async()=>{const r=await fetch('./index.html',{cache:'no-store'}),h=await r.clone().text();
 await range(new URL('./',location).href,r);
 const L=[...h.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m=>m[1]).concat('logo.png','marque.png','police.woff2','police-italique.woff2');
 await Promise.all(L.map(async f=>{const u=new URL(f,location).href;try{await range(u,await fetch(u))}catch{}}))})())});
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin||q.cache==='no-store'||q.headers.has('range'))return;
 e.respondWith((async()=>{const a=await(await caches.open(C)).match(adresse(q.url)),fixe=u.searchParams.has('v');
  if(a&&fixe)return a;
  const n=fetch(q).then(r=>{const k=r.clone();e.waitUntil(range(q.url,k).catch(()=>{}));return r});
  if(!a)return n;
  n.catch(()=>{});
  // réseau lent ou coupé : la copie gardée prend le relais après 3 secondes
  return Promise.race([n.catch(()=>a),new Promise(f=>setTimeout(()=>f(a),3000))])})())});
