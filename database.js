const STORES=['people','loans','txns','backups','settings'];let DB;
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function openDB(){const r=indexedDB.open('aaplaHishob',1);r.onupgradeneeded=()=>STORES.forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));DB=await req(r)}
const all=s=>req(DB.transaction(s).objectStore(s).getAll());
function write(stores,fn){return new Promise((ok,no)=>{const t=DB.transaction(stores,'readwrite');t.oncomplete=ok;t.onabort=t.onerror=()=>no(t.error);fn(s=>t.objectStore(s))})}
const put=(s,o)=>write([s],g=>g(s).put(o)),del=(s,id)=>write([s],g=>g(s).delete(id));
