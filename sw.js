// Today's Three: keeps the app working offline.
// Bump VERSION whenever you upload a new index.html so phones pick up the update.
const VERSION = 'tt-v2';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  // the page itself: try the network first so updates arrive, fall back to the saved copy offline
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(r => { const copy = r.clone(); caches.open(VERSION).then(c => c.put('index.html', copy)); return r; })
      .catch(() => caches.match('index.html')));
    return;
  }
  // everything else (icons, fonts): use the saved copy, fetch and save it the first time
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === 'opaque') { const copy = r.clone(); caches.open(VERSION).then(c => c.put(req, copy)); }
    return r;
  })));
});

// ---------- notifications ----------
// A push only says which reminder it is; the text is written here from the tasks and habits saved on this phone.
function readState(){return new Promise(res=>{try{const r=indexedDB.open('tt',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');
  r.onsuccess=()=>{try{const g=r.result.transaction('kv').objectStore('kv').get('state');g.onsuccess=()=>{try{res(JSON.parse(g.result||'null'))}catch(e){res(null)}};g.onerror=()=>res(null)}catch(e){res(null)}};r.onerror=()=>res(null)}catch(e){res(null)}})}
const pad=n=>String(n).padStart(2,'0'),dkey=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const list=a=>a.length<=1?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
function compose(type,S){
  const t=dkey(new Date());
  if(type==='test')return{title:'Today’s Three',body:'Notifications are working. You’ll get your reminders at the times you picked.'};
  if(!S)return{title:'Today’s Three',body:type==='morning'?'Pick your Big 3 for today.':type==='evening'?'Wrap up the day and plan tomorrow.':'Time for a habit check-in.'};
  const tasks=S.tasks||[],habits=S.habits||[],focus=tasks.filter(x=>x.focus===t),open=focus.filter(x=>!x.done);
  const due=tasks.filter(x=>!x.done&&!x.someday&&x.due===t).length,over=tasks.filter(x=>!x.done&&!x.someday&&x.due&&x.due<t).length;
  const did=h=>(h.log&&h.log[t]||0)>=(h.freq==='week'?1:h.target),rest=h=>h.rest&&h.rest[t];
  const left=habits.filter(h=>!did(h)&&!rest(h)).map(h=>h.freq!=='week'&&h.target>1?`${h.name} (${h.log&&h.log[t]||0}/${h.target})`:h.name);
  if(type==='morning'){
    if(focus.length>=3)return{title:'Good morning',body:`Your Big 3: ${list(focus.slice(0,3).map(x=>x.title))}.`};
    const bits=[due?`${due} due today`:'',over?`${over} overdue`:''].filter(Boolean).join(', ');
    return{title:'Good morning',body:`Pick your Big 3 for today${bits?` (${bits})`:''}.`};
  }
  if(type==='evening'){
    const a=focus.length&&!open.length?'All of your Big 3 are done.':open.length?`${open.length} of your Big 3 still open.`:'No Big 3 today.';
    const b=left.length?` Not logged yet: ${list(left.slice(0,3))}${left.length>3?' and more':''}.`:habits.length?' Every habit logged.':'';
    return{title:'Wrapping up the day',body:a+b+' Plan tomorrow’s three?'};
  }
  return{title:'Habit check-in',body:left.length?`Still to do today: ${list(left.slice(0,4))}${left.length>4?' and more':''}.`:'All your habits are done today. Nice.'};
}
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(err){d={}}
  const type=d.type||'morning';
  e.waitUntil(readState().then(S=>{
    // skip a habit nudge when everything is already logged
    const n=compose(type,S);
    return self.registration.showNotification(n.title,{body:n.body,icon:'icon-192.png',badge:'icon-192.png',tag:type,data:{url:type==='habits'?'./#habits':'./#today'}});
  }));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();const url=new URL((e.notification.data&&e.notification.data.url)||'./',self.registration.scope).href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{for(const c of cs){if('focus' in c){if(c.navigate)c.navigate(url).catch(()=>{});return c.focus()}}return clients.openWindow(url)}));
});
