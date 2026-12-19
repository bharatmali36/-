const DAY=864e5,num=s=>Date.parse(s+'T00:00:00Z');
function addMonths(s,n){const[y,m,d]=s.split('-').map(Number),last=new Date(Date.UTC(y,m+n,0)).getUTCDate();return new Date(Date.UTC(y,m-1+n,Math.min(d,last))).toISOString().slice(0,10)}
// Simple interest per monthly cycle, pro-rated by day on the principal actually outstanding.
function calc(l,txns,on=today()){const tx=txns.filter(t=>t.loan===l.id&&!t.void),pr=tx.filter(t=>t.type==='मुद्दल'),sum=a=>a.reduce((x,t)=>x+t.amount,0);
const repaid=sum(pr),paid=sum(tx.filter(t=>t.type==='व्याज'));
const full=repaid>=l.amount?pr.map(t=>t.date).sort().pop():null;
const periods=[];let s=l.date,e=addMonths(l.date,1),n=1;
while(e<=on&&(!full||s<full)){const S=num(s),E=num(e),N=(E-S)/DAY;let interest;
if(l.mode==='fixed')interest=l.rate*(full?Math.max(0,Math.min(N,(num(full)-S)/DAY)):N)/N;
else{let pd=l.amount*N;for(const p of pr)pd-=p.amount*Math.max(0,Math.min(N,(E-num(p.date))/DAY));interest=Math.max(0,pd)/N*l.rate/100}
periods.push({from:s,to:e,interest:Math.round(interest)});s=e;e=addMonths(l.date,++n)}
let left=paid;for(const p of periods){p.paid=Math.min(left,p.interest);left-=p.paid;p.due=p.interest-p.paid}
const accrued=periods.reduce((x,p)=>x+p.interest,0),due=Math.max(0,accrued-paid),bal=l.amount-repaid;
return{repaid,paid,bal,due,periods,overdue:periods.filter(p=>p.to<on).reduce((x,p)=>x+p.due,0),next:bal>0?e:null,closed:bal<=0&&!due}}
function csv(name,rows){const q=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'};download(name,'\ufeff'+rows.map(r=>r.map(q).join(',')).join('\r\n'),'text/csv')}
