export const SKIP='__skip__';
export const asObj=x=>x&&typeof x==='object'?x:{};
export function rng(seed=1){let s=seed>>>0;return ()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);}
export function shuffle(values,random=Math.random){const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function allocate(existing,ids,arms,random=Math.random){const out={...existing};const counts=Object.fromEntries(arms.map(a=>[a,0]));for(const a of Object.values(existing))if(a in counts)counts[a]++;for(const id of shuffle(ids.filter(id=>!Object.hasOwn(out,id)),random)){const min=Math.min(...Object.values(counts));const a=shuffle(arms.filter(a=>counts[a]===min),random)[0];out[id]=a;counts[a]++;}return out;}
export const percent=(a,b)=>b?100*a/b:null;
export const fmt=x=>x==null||!Number.isFinite(x)?'—':Number(x.toFixed(1)).toString();
export const pct=(a,b)=>b?fmt(percent(a,b))+'%':'—';
export const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
export function median(a){const b=[...a].sort((x,y)=>x-y),i=Math.floor(b.length/2);return !b.length?null:b.length%2?b[i]:(b[i-1]+b[i])/2;}
export function correlation(points){const mx=mean(points.map(p=>p[0])),my=mean(points.map(p=>p[1]));let xy=0,xx=0,yy=0;for(const [x,y] of points){xx+=(x-mx)**2;yy+=(y-my)**2;xy+=(x-mx)*(y-my);}return xx&&yy?xy/Math.sqrt(xx*yy):null;}
export function parse(raw){try{return JSON.parse(raw);}catch{return SKIP;}}
export function clean(v){return typeof v==='string'?v.normalize('NFKC').replace(/[\p{C}<>]/gu,'').trim().slice(0,160):v;}
export function valid(p,v){if(v===SKIP)return true;return p.fields.every(f=>{const x=v?.[f.key];if(f.type==='choice')return f.options.includes(x);if(f.type==='number')return typeof x==='number'&&Number.isFinite(x)&&x>=f.min&&x<=f.max&&Number.isInteger(x);if(f.type==='text')return typeof x==='string'&&x===clean(x)&&x.length<=160;return false;})&&(!p.requireFood||v.q!=='I remember'||foodItems(v.food).length>0)&&(!p.requireTiming||v.q!=='Yes'||(v.interval!=='Not sure / not applicable'&&v.meal!=='Not sure / not applicable'));}
const aliases={'curd rice':'curd rice','curd-rice':'curd rice','idly':'idli','idlis':'idli','chapathi':'chapati','chappati':'chapati','biriyani':'biryani','dhal':'dal'};
export function foodItems(s){return [...new Set((clean(s)||'').toLowerCase().split(',').map(x=>x.trim().replace(/\s+/g,' ')).map(x=>aliases[x]||x).filter(x=>x.length>1&&x.length<=45&&!/[@\d]/.test(x)))].slice(0,12);}
export function matching(screen,ratio=1,random=Math.random){const entries=Object.entries(screen),cases=shuffle(entries.filter(([,v])=>v?.q==='Yes'&&v.interval!=='Not sure / not applicable'&&v.meal!=='Not sure / not applicable'),random),controls=shuffle(entries.filter(([,v])=>v?.q==='No'),random);const out={};let matched=0;for(const [id,v] of cases){if(controls.length<ratio)break;const ref=v.interval+' · '+v.meal;out[id]={group:'Symptomatic',ref};for(let i=0;i<ratio;i++)out[controls.pop()[0]]={group:'Asymptomatic',ref};matched++;}return {out,matched};}
export function classify(rows,positive){const tp=rows.filter(r=>r.truth&&r.answer===positive).length,fn=rows.filter(r=>r.truth&&r.answer!==positive).length,tn=rows.filter(r=>!r.truth&&r.answer!==positive).length,fp=rows.filter(r=>!r.truth&&r.answer===positive).length;return {tp,fn,tn,fp,accuracy:pct(tp+tn,rows.length),sensitivity:pct(tp,tp+fn),specificity:pct(tn,tn+fp)};}
