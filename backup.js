const DATA=['people','loans','txns','settings'];
async function snapshot(){const data={};for(const s of DATA)data[s]=await all(s);
return{app:'aaplaHishob',version:1,created:new Date().toISOString(),counts:Object.fromEntries(DATA.map(s=>[s,data[s].length])),data}}
function download(name,text,type='application/json'){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function makeBackup(kind,slot){const snap=await snapshot(),text=JSON.stringify(snap);
const d=new Date(),name=`hishob_${today()}_${d.toTimeString().slice(0,8).replace(/:/g,'-')}.json`;
let status='अ‍ॅपमध्ये जतन';
if(kind==='मॅन्युअल'&&window.showSaveFilePicker){const h=await showSaveFilePicker({suggestedName:name}),w=await h.createWritable();await w.write(text);await w.close();status='फाईल जतन झाली'}
else if(kind!=='सुरक्षा'){download(name,text);status='डाउनलोड सुरू केले'}
await put('backups',{id:crypto.randomUUID(),created:snap.created,name,kind,slot,size:text.length,status,text});await prune()}
async function prune(){const S=await settings(),days=S.freq==='month'?Math.max(S.keep,365):S.keep,list=(await all('backups')).sort((a,b)=>b.created.localeCompare(a.created));
for(const b of list.slice(1))if(Date.now()-new Date(b.created)>days*864e5)await del('backups',b.id)}
function lastSlot(time,freq){const d=new Date(),[h,m]=time.split(':');if(freq==='month')d.setDate(1);d.setHours(h,m,0,0);if(d>new Date())freq==='month'?d.setMonth(d.getMonth()-1):d.setDate(d.getDate()-1);return d}
let busy=false;
async function autoBackup(){if(busy)return;busy=true;try{const S=await settings(),slot=lastSlot(S.time,S.freq).toISOString();
if(!(await all('backups')).some(b=>b.slot===slot)){await makeBackup('स्वयंचलित',slot);toast('स्वयंचलित बॅकअप तयार झाला')}}catch(e){toast('बॅकअप अयशस्वी: '+e.message)}busy=false}
function validate(s){if(s.app!=='aaplaHishob'||s.version!==1||!DATA.every(k=>Array.isArray(s.data?.[k])&&s.data[k].length===s.counts?.[k]&&s.data[k].every(x=>x&&x.id)))throw Error('अवैध किंवा अपूर्ण बॅकअप');
const has=(k,id)=>s.data[k].some(x=>x.id===id);
if(!s.data.loans.every(l=>has('people',l.person)&&Number.isInteger(l.amount))||!s.data.txns.every(t=>has('loans',t.loan)&&Number.isInteger(t.amount)))throw Error('बॅकअपमधील नोंदी जुळत नाहीत')}
async function restore(text){try{const s=JSON.parse(text);validate(s);
if(!confirm(`बॅकअप: ${new Date(s.created).toLocaleString('mr-IN')}\nव्यक्ती ${s.counts.people}, कर्ज ${s.counts.loans}, व्यवहार ${s.counts.txns}\nसध्याची माहिती बदलायची?`))return;
const safe=await snapshot();download(`hishob_suraksha_${Date.now()}.json`,JSON.stringify(safe));await makeBackup('सुरक्षा');
await write(DATA,g=>DATA.forEach(k=>{g(k).clear();s.data[k].forEach(x=>g(k).put(x))}));
for(const k of DATA)if((await all(k)).length!==s.counts[k])throw Error('नोंदसंख्या जुळत नाही');
toast('बॅकअप पुनर्संचयित झाला');render()}catch(e){toast('त्रुटी: '+e.message)}}
