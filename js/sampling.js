// Each of the four neighbourhoods contributes a single, independently chosen row.
// Keep the population in the original map's display order, including within each row.
export function drawRows(){
 const bytes=new Uint8Array(4);
 crypto.getRandomValues(bytes);
 return Array.from(bytes,b=>b%4); // 256 is exactly divisible by 4
}

export function rowSample(points,rows){
 const width=points.length/16;
 if(![5,10].includes(width)||!Array.isArray(rows)||rows.length!==4)throw Error('Invalid A1 map or draw');
 const areas=Array.from({length:4},(_,j)=>{
  const people=points.filter(p=>p[3]===j),pick=rows[j];
  if(people.length!==4*width||!Number.isInteger(pick)||pick<0||pick>3)throw Error('Invalid A1 neighbourhood or row');
  const lines=Array.from({length:4},(_,r)=>people.slice(r*width,(r+1)*width));
  return {lines,pick,cases:lines[pick].filter(p=>p[2]).length};
 });
 const cases=areas.reduce((n,a)=>n+a.cases,0),size=4*width;
 const all=points.filter(p=>p[2]).length;
 return {areas,width,cases,size,all,estimate:100*cases/size,prevalence:100*all/points.length};
}

export function samplingFrame(points){
 return {title:'One random row per neighbourhood',showOnDashboard:true,
   visual:{kind:'rowSample',points}};
}

export function renderSampling(v,motion=true){
 // A bare template is used for validation only. The presenter supplies the draw.
 if(!v.rows)return '<svg role="img" aria-label="Waiting for a sample"></svg>';
 const {points,rows}=v;
 const {areas,width,cases,size,all,estimate,prevalence}=rowSample(points,rows);
 const squares=width===10;
 const red=squares?'#a62345':'#d73731',ink=squares?'#263645':'#171717';
 const numberList=rows.map(r=>r+1).join(',');
 const description=areas.map((a,j)=>'Neighbourhood '+(j+1)+', row '+(a.pick+1)+', '+a.cases+' of '+width+' with disease.').join(' ');
 const txt=(x,y,t,sz=20,anchor='start',colour='#163d3b',weight=650)=>
   '<text x="'+x+'" y="'+y+'" font-size="'+sz+'" font-weight="'+weight+'" fill="'+colour+'" text-anchor="'+anchor+'">'+t+'</text>';
 const rect=(x,y,w,h,bg,stroke='none',r=12,sw=1.4)=>
   '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+bg+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>';
 function marks(line,j,r,copy){
  return line.map((p,i)=>{
   const x=103+(i-(width-1)/2)*(squares?20:38);
   const key=' data-'+(copy?'copy':'resident')+'="'+j+'-'+r+'-'+i+'" data-case="'+Number(p[2])+'"';
   return p[2]&&squares?'<rect'+key+' x="'+(x-6.8)+'" y="-6.8" width="13.6" height="13.6" rx="1.5" fill="'+red+'"/>':
     '<circle'+key+' cx="'+x+'" cy="0" r="'+(squares?5.9:7.5)+'" fill="'+(p[2]?red:ink)+'"/>';
  }).join('');
 }
 let map='',labels='',copies='';
 const border=rect(0,-14,206,28,'#e2f5ec','#087158',7,2.2);
 const addition=areas.map(a=>a.cases).join(' + ');
 areas.forEach(({lines,pick,cases:n},j)=>{
  const left=(j%2)*266,top=Math.floor(j/2)*186;
  const y=57+pick*31,slot=78+j*59;
  const badge=j===0?'A':j===3?'B':'';
  // Only the highlight scans. It stops on the chosen row before its copy leaves.
  const lock=1150+j*1120,start=lock+230,land=start+770;
  map+='<g transform="translate('+left+' '+top+')" style="--lock:'+lock+'ms">'+
   rect(1,1,252,172,'#fff','#c7dcd4',14)+
   txt(14,30,'Neighbourhood '+(j+1),20)+
   (badge?rect(211,9,29,26,'#e2eee9','none',7)+txt(225.5,29,badge,18,'middle','#24594a',750):'')+
   '<g class="rs-scan" style="--scan:'+(lock-840)+'ms;--stop:'+y+'px">'+rect(36,-14,206,28,'#fff2ce','#bc7810',7,2)+'</g>'+
   '<g class="rs-lock" transform="translate(36 '+y+')">'+border+'</g>';
  lines.forEach((line,r)=>{
   map+='<g transform="translate(36 '+(57+r*31)+')"'+(r!==pick?' class="rs-dim"':'')+'>'+
     txt(-17,6,r+1,18,'middle','#40685d')+marks(line,j,r,false)+'</g>';
  });
  map+='</g>';
  labels+=rect(12,slot-24,436,48,'#fff','none',9)+
   txt(26,slot+7,'N'+(j+1),20,'start','#0b6251',750)+
   rect(148,slot-14,206,28,'#eff5f2','none',7)+
   '<g class="rs-fade" style="--at:'+land+'ms">'+txt(72,slot+7,'Row '+(pick+1),19,'start','#385957',550)+
   txt(432,slot+7,n+'/'+width,21,'end')+'</g>';
  // The animated line contains the same resident IDs, in the same order, as its source.
  // The responsive tray offset cancels out at the first keyframe, including on phones.
  copies+='<g transform="translate(148 '+slot+')"><g class="rs-move" style="--depart:'+start+'ms;--dx:'+(left+36-148)+'px;--dy:'+(top+y-slot)+'px">'+
    border+marks(lines[pick],j,pick,true)+'</g></g>';
 });
 const tray=rect(1,1,458,358,'#edf6f2','#c7dcd4',14)+
  txt(24,35,'Selected rows',23)+txt(432,35,'Cases',19,'end','#356357')+labels+
  '<path d="M20 296H440" stroke="#bcd6cc" stroke-width="1.5"/>'+
  '<g class="rs-fade" style="--at:5660ms">'+txt(24,336,'Total cases',21)+
   txt(432,336,addition+' = '+cases,23,'end','#075d4c',750)+'</g>'+copies;
 const legend='<div class="rs-key"><span><i style="background:'+red+';border-radius:'+(squares?'2px':'50%')+'"></i>With disease</span>'+
  '<span><i style="background:'+ink+'"></i>Without disease</span></div>';
 const result='<div class="rs-result rs-fade" style="--at:6170ms">'+
   '<div><span>Estimated prevalence</span><strong>'+cases+' ÷ '+size+' × 100 = '+estimate+'%</strong></div>'+
   '<div><span>Whole population</span><strong>'+all+' of '+points.length+' = '+prevalence+'%</strong></div></div>';
 return '<section class="rs-demo'+(motion?'':' rs-still')+'" data-sample-rows="'+numberList+'" data-sample-cases="'+cases+'">'+
  '<div class="rs-intro"><span>4 rows × '+width+' people = <b>'+size+' sampled</b></span>'+legend+'</div>'+
  '<div class="rs-stage"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 360" role="img" aria-label="'+description+'" font-family="system-ui, sans-serif">'+
  map+'<g class="rs-tray">'+tray+'</g></svg></div>'+result+
  '<div class="rs-note rs-fade" style="--at:6510ms">We still sample '+size+' people, now from all four neighbourhoods. Everyone has a <b>1 in 4 chance</b> of selection. The estimate can still vary from draw to draw.</div></section>';
}
