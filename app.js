const $=s=>document.querySelector(s),esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt()};`);
const today=()=>new Date().toLocaleDateString('en-CA');
const en=v=>String(v).trim().replace(/[०-९]/g,d=>d.charCodeAt()-2406);
const rs=p=>'₹'+(p/100).toLocaleString('en-IN');
const paise=v=>{v=en(v);if(!/^\d+(\.\d{1,2})?$/.test(v)||!+v)throw Error('योग्य रक्कम भरा');return Math.round(v*100)};
function toast(m){$('#toast').textContent=m;setTimeout(()=>$('#toast').textContent='',4000)}
const settings=async()=>(await all('settings'))[0]||{id:'main',time:'23:00',keep:30};
const table=(h,rows)=>`<div class="wrap"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${h.length}">नोंद नाही</td></tr>`}</table></div>`;
const input=(name,label,type='text',val='',extra='required')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(val)}" ${extra}></label>`;
const select=(name,label,opts)=>`<label>${label}<select name="${name}">${opts.map(([v,t])=>`<option value="${v}">${esc(t)}</option>`).join('')}</select></label>`;
const cards=a=>`<div class="cards">${a.map(([k,v])=>`<div class="card">${k}<b>${v}</b></div>`).join('')}</div>`;
const PATHS={dash:'M3 11l9-8 9 8M5 10v10h14V10',people:'M16 21v-2a4 4 0 00-8 0v2M12 11a4 4 0 100-8 4 4 0 000 8',loans:'M6 4h12M6 9h12M6 4c10 0 10 10 0 10l9 7',pay:'M12 5v14M5 12h14',txns:'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',set:'M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4',edit:'M4 20h4L20 8l-4-4L4 16z',del:'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14',receipt:'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',void:'M6 6l12 12M18 6L6 18'};
const icon=k=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${PATHS[k]}"/></svg>`;
const btn=(k,label,attr)=>`<button class="ic" ${attr} title="${label}" aria-label="${label}">${icon(k)}</button>`;
const PAGES={dash:'होम',people:'व्यक्ती',loans:'कर्ज',pay:'जमा',txns:'व्यवहार',set:'सेटिंग्स'};
let page='dash',P,L,T,editing;
async function render(){[P,L,T]=await Promise.all(['people','loans','txns'].map(all));
const S=await settings(),C=L.map(l=>({l,...calc(l,T),p:P.find(p=>p.id===l.person)})),add=(a,f)=>a.reduce((x,y)=>x+f(y),0),live=T.filter(t=>!t.void);
$('#nav').innerHTML=Object.entries(PAGES).map(([k,v])=>`<button data-go="${k}" class="${k===page?'on':''}">${icon(k)}<span>${v}</span></button>`).join('');
let h=`<h1>${page==='dash'?'आपला हिशोब':PAGES[page]}</h1>`;
if(page==='dash')h+=cards([['बाकी मुद्दल',rs(add(C,c=>c.bal))],['बाकी व्याज',rs(add(C,c=>c.due))],['थकीत व्याज',rs(add(C,c=>c.overdue))],['या महिन्याची वसुली',rs(add(live.filter(t=>t.date.startsWith(today().slice(0,7))),t=>t.amount))]])+
'<h2>व्याज देय</h2>'+table(['व्यक्ती','पुढील तारीख','बाकी व्याज'],C.filter(c=>!c.closed).sort((a,b)=>String(a.next).localeCompare(b.next)).map(c=>[esc(c.p.name),c.next||'-',rs(c.due)]));
if(page==='people'){const p=P.find(x=>x.id===editing)||{};
h+=`<form data-f="person">${input('name','नाव','text',p.name)}${input('mobile','मोबाईल','tel',p.mobile)}${input('address','पत्ता (ऐच्छिक)','text',p.address,'')}<button class="main">जतन करा</button></form><input data-search placeholder="नाव किंवा मोबाईल शोधा">`+
table(['नाव','मोबाईल','बाकी',''],P.map(p=>{const m=C.filter(c=>c.p===p);return[esc(p.name),esc(p.mobile),rs(add(m,c=>c.bal+c.due)),btn('edit','संपादन',`data-edit="${p.id}"`)+(m.length?'':btn('del','हटवा',`data-del="${p.id}"`))]}))}
if(page==='loans')h+=`<form data-f="loan">${select('person','व्यक्ती',P.map(p=>[p.id,p.name]))}${input('amount','रक्कम ₹')}${input('date','तारीख','date',today())}${select('mode','व्याज प्रकार',[['pct','मासिक %'],['fixed','मासिक ₹']])}${input('rate','व्याज दर')}<button class="main">कर्ज जोडा</button></form>`+
C.map(c=>`<details class="card"><summary><b>${esc(c.p.name)}</b> ${rs(c.l.amount)} (${c.closed?'बंद':'चालू'})<br>मुद्दल ${rs(c.bal)}, व्याज ${rs(c.due)}</summary>${table(['कालावधी','व्याज','बाकी'],c.periods.map(p=>[p.from+' ते '+p.to,rs(p.interest),rs(p.due)]))}</details>`).join('');
if(page==='pay')h+=`<form data-f="pay">${select('loan','कर्ज खाते',C.filter(c=>!c.closed).map(c=>[c.l.id,`${c.p.name}: मुद्दल ${rs(c.bal)}, व्याज ${rs(c.due)}`]))}${select('type','प्रकार',[['व्याज','व्याज'],['मुद्दल','मुद्दल']])}${input('amount','रक्कम ₹')}${input('date','तारीख','date',today())}${select('method','पद्धत',[['रोख','रोख'],['UPI','UPI'],['बँक','बँक']])}<button class="main">पैसे जमा करा</button></form>`;
if(page==='txns')h+=`<input data-search placeholder="शोधा"> <button data-csv="t">व्यवहार CSV</button> <button data-csv="l">बाकी CSV</button> <button data-print>प्रिंट / PDF</button>`+
table(['तारीख','नाव','प्रकार','रक्कम',''],[...T].sort((a,b)=>b.date.localeCompare(a.date)).map(t=>[t.date,esc(C.find(c=>c.l.id===t.loan).p.name),t.type+(t.void?' (रद्द)':''),rs(t.amount),t.void?'':btn('receipt','पावती',`data-receipt="${t.id}"`)+btn('void','रद्द',`data-void="${t.id}"`)]));
if(page==='set'){const B=(await all('backups')).sort((a,b)=>b.created.localeCompare(a.created)),opts=[['day','दररोज'],['month','दर महिन्याला']];
h+=`<form data-f="set">${select('freq','बॅकअप कधी',S.freq==='month'?opts.reverse():opts)}${input('time','वेळ','time',S.time)}${input('keep','किती दिवस ठेवायचे','number',S.keep,'min="1" required')}<button class="main">जतन करा</button></form><p><button data-backup>आता बॅकअप घ्या</button> <button data-theme>लाईट / डार्क</button></p><label>बॅकअप पुनर्संचयित करा <input type="file" accept=".json" data-file></label><h2>बॅकअप इतिहास</h2>`+
table(['तारीख व वेळ','प्रकार',''],B.map(b=>[new Date(b.created).toLocaleString('mr-IN'),b.kind,`<button data-restore="${b.id}">पुनर्संचयित</button>`]))}
$('#main').innerHTML=h}
const save={
async person(d){d.mobile=en(d.mobile);if(!/^\d{10}$/.test(d.mobile))throw Error('१० अंकी मोबाईल भरा');if(P.some(p=>p.mobile===d.mobile&&p.id!==editing))throw Error('हा मोबाईल आधीच नोंदलेला आहे');
const old=P.find(p=>p.id===editing);await put('people',{date:today(),...old,...d,id:old?.id||crypto.randomUUID(),code:old?.code||'C'+String(Math.max(0,...P.map(p=>+p.code.slice(1)))+1).padStart(4,'0'),history:old?[...old.history||[],{...old,history:undefined}]:[]});editing=null},
async loan(d){if(!d.person)throw Error('आधी व्यक्ती जोडा');if(d.date>today())throw Error('भविष्यातील तारीख नको');const rate=d.mode==='pct'?+en(d.rate):paise(d.rate);if(!(rate>=0))throw Error('योग्य दर भरा');await put('loans',{...d,id:crypto.randomUUID(),amount:paise(d.amount),rate})},
async pay(d){const l=L.find(l=>l.id===d.loan);if(!l)throw Error('कर्ज खाते निवडा');d.amount=paise(d.amount);if(d.date<l.date||d.date>today())throw Error('तारीख तपासा');
const c=calc(l,T);if(d.amount>(d.type==='मुद्दल'?c.bal:c.due))throw Error('रक्कम बाकीपेक्षा जास्त आहे');
if(T.some(t=>!t.void&&['loan','type','amount','date','method'].every(k=>t[k]===d[k]))){if(!confirm('अशीच नोंद आहे. पुन्हा जमा करायची?'))throw Error('दुबार नोंद थांबवली')}
await put('txns',{...d,id:crypto.randomUUID(),no:'T'+String(T.length+1).padStart(5,'0'),at:new Date().toISOString()})},
async set(d){await put('settings',{id:'main',freq:d.freq,time:d.time,keep:+d.keep})}};
document.onsubmit=async e=>{e.preventDefault();const f=e.target,b=f.querySelector('button');b.disabled=true;try{await save[f.dataset.f](Object.fromEntries(new FormData(f)));toast('जतन झाले');await render()}catch(x){toast(x.message);b.disabled=false}};
document.onclick=async e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
if(d.go){page=d.go;editing=null;render()}
if(d.edit){editing=d.edit;render()}
if(d.del&&confirm('ही व्यक्ती हटवायची?')){await del('people',d.del);render()}
if(d.void){const why=prompt('रद्द करण्याचे कारण (दुरुस्तीसाठी रद्द करून नवीन नोंद करा)');if(why){await put('txns',{...T.find(t=>t.id===d.void),void:why,voidAt:new Date().toISOString()});render()}}
if(d.receipt){const t=T.find(t=>t.id===d.receipt),l=L.find(l=>l.id===t.loan),p=P.find(p=>p.id===l.person),c=calc(l,T);$('#main').innerHTML=`<div class="card"><h2>आपला हिशोब: पेमेंट पावती</h2><p>${t.no}, ${t.date}<br>${esc(p.name)} (${p.code})<br>${t.type}: <b>${rs(t.amount)}</b> ${t.method} ${esc(t.ref)}<br>आजची बाकी मुद्दल ${rs(c.bal)}, व्याज ${rs(c.due)}</p></div><button data-print>प्रिंट / PDF</button> <button data-go="txns">मागे</button>`}
if('print'in d)print();
if('theme'in d)localStorage.dark=document.body.classList.toggle('dark')?1:'';
if('backup'in d)try{await makeBackup('मॅन्युअल');toast('बॅकअप पूर्ण');render()}catch(x){toast('बॅकअप झाला नाही: '+x.message)}
if(d.restore)restore((await all('backups')).find(x=>x.id===d.restore).text);
if(d.csv==='t')csv('vyavahar.csv',[['क्रमांक','तारीख','नाव','प्रकार','रक्कम','पद्धत','रद्द'],...T.map(t=>[t.no,t.date,P.find(p=>p.id===L.find(l=>l.id===t.loan).person).name,t.type,t.amount/100,t.method,t.void])]);
if(d.csv==='l')csv('karj.csv',[['नाव','कर्ज तारीख','कर्ज','बाकी मुद्दल','जमा व्याज','बाकी व्याज','थकीत'],...L.map(l=>{const c=calc(l,T);return[P.find(p=>p.id===l.person).name,l.date,l.amount/100,c.bal/100,c.paid/100,c.due/100,c.overdue/100]})])};
document.oninput=e=>{if('search'in e.target.dataset)document.querySelectorAll('tr+tr').forEach(r=>r.hidden=!r.textContent.toLowerCase().includes(e.target.value.toLowerCase()))};
document.onchange=async e=>{if('file'in e.target.dataset&&e.target.files[0])restore(await e.target.files[0].text())};
if(localStorage.dark)document.body.classList.add('dark');
if('serviceWorker'in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js');
navigator.storage?.persist?.();
openDB().then(async()=>{await render();await autoBackup();setInterval(autoBackup,60000)}).catch(e=>toast('त्रुटी: '+e.message));
