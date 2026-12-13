import {illustrations} from './illustrations.js';
// Original classroom scenes. The search background never creates additional targets.
import {rng} from './core.js';
const star='<path d="m0 -6 1.8 4 4.5 .4 -3.4 3 .9 4.5L0 3.6l-3.8 2.3.9-4.5-3.4-3 4.5-.4z" fill="#ffe7a3"/>';
export function targetKey(){return '<svg viewBox="-10 -10 20 20" width="40" height="40" aria-hidden="true" style="vertical-align:middle;border-radius:50%;background:#193550">'+star+'</svg>';}
export function searchScene(v){
 const rand=rng(801);let s='<rect width="500" height="290" fill="#132e47"/>';
  s+='<path d="M-20 210Q130 183 240 107T530 40" fill="none" stroke="#406281" stroke-width="58" opacity=".28"/>';
  for(let i=0;i<135;i++)s+='<circle cx="'+rand()*500+'" cy="'+rand()*290+'" r="'+(.45+rand()*.7)+'" fill="#b4d1d9" opacity=".65"/>';
  const sky=['<circle r="2.5" fill="#c4d5cf"/>','<path d="m0-4 3.5 6h-7z" fill="#e5cd93"/>','<path d="M0-4 2 0 0 4-2 0z" fill="#bfd5dc"/>','<path d="M-3 0h6M0-3v6" stroke="#e6cfa6"/>'];
 for(const [x,y,k] of v.points){
  const angle=Math.round((x*3+y)%360);
  s+='<g transform="translate('+x+' '+y+') rotate('+angle+')">'+(k==='star'?star:sky[k])+'</g>';
  if(k==='star'&&v.reveal)s+='<circle data-answer-ring="true" cx="'+x+'" cy="'+y+'" r="10" fill="none" stroke="#6ff4da" stroke-width="1.6"/>';
 }
 return s;
}
// Same woven swatch and spot outlines in both arms. Only the contrast model changes.
// This is a teaching simulation, not an optical model or a test for blood.
export function bloodScene(points,ultraviolet,mark=false){
 const base=ultraviolet?'#8981ff':'#953b39',ink=ultraviolet?'#0c0d36':'#330e19';
 const id=ultraviolet?'clothUV':'clothVL',url=k=>'url(#'+id+k+')';
 const grad=(name,dir,stops)=>'<linearGradient id="'+id+name+'" '+dir+'>'+stops.map(([p,c,o])=>'<stop offset="'+p+'%" stop-color="'+c+'" stop-opacity="'+o+'"/>').join('')+'</linearGradient>';
 const W='#ffffff',D='#110e16',rand=rng(4713);
 let s='<defs>'+grad('light','x1="0" x2="1" y1="0.35" y2="0.62"',[
  [0,D,.32],[7,D,.09],[14,W,.05],[22,D,.09],[34,W,.04],[47,D,.1],[55,D,.30],[63,W,.08],[77,D,.11],[85,D,.03],[94,W,.035],[100,D,.27]
 ])+grad('fold','x1="0.62" x2="0.42" y1="0" y2="1"',[
  [0,D,.13],[14,W,.05],[31,D,.04],[42,W,.06],[58,D,.22],[63,D,.04],[71,W,.075],[85,D,.03],[100,D,.26]
 ])+'<pattern id="'+id+'thread" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-3)">'+
 '<path d="M.5 0V4 M2.5 0V4 M0 .5H4 M0 2.5H4" stroke="#160e12" stroke-width=".6" opacity=".17"/>'+
 '<path d="M0 1.4H2 M2 3.4H4 M3.4 0V2 M1.4 2V4" stroke="white" stroke-width=".65" opacity=".26"/></pattern>'+
 '<pattern id="'+id+'grain" width="123" height="91" patternUnits="userSpaceOnUse">';
 for(const color of [W,D]){
  let d='';
  for(let i=0;i<155;i++){
   const x=Math.floor(rand()*123),y=Math.floor(rand()*91),length=1+Math.floor(rand()*8);
   d+='M'+x+' '+y+(i%3?'l'+length+' -.3':'l.3 '+length);
  }
  s+='<path d="'+d+'" fill="none" stroke="'+color+'" opacity=".13" stroke-width=".65"/>';
 }
 s+='</pattern></defs>';
 const layer=fill=>'<rect width="500" height="290" fill="'+fill+'"/>';
 s+=layer(base)+layer(url('light'))+layer(url('fold'));
 // A hem and two rows of stitching give both views the same reference edges.
 const seam='M-2 269Q140 274 283 268T502 269';
 s+='<path d="'+seam+'" fill="none" stroke="#130d12" opacity=".18" stroke-width="2.2"/>'+
 '<path d="'+seam+'" transform="translate(0 2)" fill="none" stroke="white" opacity=".21" stroke-width="1.2"/>';
 for(const dy of [5,12])s+='<path d="'+seam+'" transform="translate(0 '+dy+')" fill="none" stroke="#170f15" stroke-width="1.7" opacity=".38" stroke-linecap="round" stroke-dasharray="5 3"/><path d="'+seam+'" transform="translate(0 '+(dy-.65)+')" fill="none" stroke="white" stroke-linecap="round" stroke-width=".95" stroke-dasharray="4 4" opacity=".46"/>';
 const density=[.28,.79,.14,.52,.33,.88,.19,.13,.73,.45,.22,.38];
 const radii=[6.2,7,5.2,6,6.8,7.5,5,5.9,6.5,7.2,4.8,5.9];
 points.forEach(([x,y],i)=>{
  // The seeded edge varies between spots, never between viewing methods.
  const r=rng(941+x*233+y*31),rad=radii[i%radii.length],strength=density[i%density.length];
  const opacity=ultraviolet ? .4375+strength*.2625 : .70*strength;
  const turn=Math.floor(r()*180),squash=.77+r()*.23;
  let shape='';
  for(let j=0;j<52;j++){
   const a=2*Math.PI*j/52,l=rad*(.87+.19*r()+.045*Math.cos(5*a));
   shape+=(j?'L':'M')+(Math.cos(a)*l).toFixed(2)+' '+(Math.sin(a)*l*squash).toFixed(2);
  }
  shape+='Z';
  s+='<g data-spot="true" transform="translate('+x+' '+y+') rotate('+turn+')" fill="'+ink+'" opacity="'+opacity.toFixed(3)+'">'+
    '<path d="'+shape+'" transform="scale(1.22)" opacity=".23"/><path d="'+shape+'" transform="scale(1.1)" opacity=".4"/>'+
    '<path d="'+shape+'" opacity=".9"/><path d="'+shape+'" transform="scale(.91)" fill="none" stroke="'+ink+'" stroke-width="1.1"/></g>';
 });
 s+=layer(url('thread'))+layer(url('grain'));
 if(mark)for(const [x,y] of points)s+='<circle data-answer-ring="true" cx="'+x+'" cy="'+y+'" r="10" stroke="#fff6ad" stroke-width="1.8" fill="none"/>';
 return s;
}
const title=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="system-ui" font-size="15" font-weight="650" fill="#183748">'+t+'</text>';
export function survivorScene(v){
 const bike=v.kind==='motor',file=bike?'motorcycles':'buildings';
 let s='<rect width="500" height="290" fill="#faf4e8"/><image href="'+illustrations[file]+'" xlink:href="'+illustrations[file]+'" x="0" y="12" width="500" height="177" preserveAspectRatio="xMidYMid meet"/>'+title(125,212,bike?'Classic motorcycle':'Century-old house')+title(375,212,bike?'Modern motorcycle':'Contemporary house');
 if(v.reveal){
  const missing=illustrations[bike?'salvage':'demolition'];
  s='<rect width="500" height="290" fill="#faf4e8"/>'+title(250,25,'Outside the picture')+'<image href="'+missing+'" x="0" y="38" width="500" height="190" preserveAspectRatio="xMidYMid slice"/>'+title(250,254,bike?'Scrapped motorcycles':'Demolished houses')+title(250,278,'These were missing from the original comparison.');
 }
 return s;
}
export function painting(){let s='<defs><clipPath id="canvas-edge"><rect x="21" y="12" width="458" height="266"/></clipPath></defs><rect width="500" height="290" fill="#ede7db"/><g clip-path="url(#canvas-edge)"><rect width="500" height="290" fill="#edcfa4"/><circle cx="341" cy="68" r="47" fill="#bc5133"/><path d="M-10 173Q82 74 142 125T281 148Q398 81 521 131V300H-10" fill="#2f7375"/><path d="M-20 199Q91 121 188 191T373 184Q453 150 525 174V300H-20" fill="#173f4a"/><path d="M-12 235Q96 173 190 216T365 228Q451 189 516 218V300H-12" fill="#b95739"/>';
 const r=rng(838);
 for(let i=0;i<24;i++){const y=215+i*2;s+='<path d="M-8 '+y+' Q90 '+(y-46)+' 174 '+(y-5)+' T350 '+(y+3)+' T520 '+(y-11)+'" fill="none" stroke="#f2d097" stroke-width=".8" opacity=".72"/>';}
 for(let i=0;i<1100;i++){const x=r()*500,y=r()*290;s+='<path d="M'+x.toFixed(1)+' '+y.toFixed(1)+'l1.4 -.4" stroke="#fff2cc" opacity=".21"/>';}return s+'</g>';}
export function neighborhood(v){
 const one=new Set(v.points.map(p=>p[3])).size===1,region=v.points[0][3];
 function block(x,y,j,zoom){
 const transform=zoom?'translate(22 8) scale(2.08)':'translate('+x+' '+y+')';
 const homes=Array.from({length:40},(_,i)=>'<rect x="'+(9+(i%10)*19)+'" y="'+(20+Math.floor(i/10)*24)+'" width="15" height="12" rx="2" fill="'+['#e0d7bd','#dedec6','#d6ddc9'][(i+2*j)%3]+'"/>').join('');
 return '<g transform="'+transform+'"><rect x="0" y="0" width="218" height="108" rx="5" fill="#ebeddd"/>'+homes+'<path d="M2 37Q88 40 216 37M2 63Q96 60 216 63M2 86H216M84 3V108M145 3V108" stroke="#fffdf7" stroke-width="3" fill="none"/><path d="M205 0q-13 31 1 58t-3 50" fill="none" stroke="#9fc9d3" stroke-width="4"/>'+
 v.points.filter(p=>p[3]===j).map(([px,py,sick])=>{const a=px-(17+j%2*225),b=py-(8+Math.floor(j/2)*120);return sick?'<rect x="'+(a-3.4)+'" y="'+(b-3.4)+'" width="6.8" height="6.8" rx=".8" fill="#a62345" stroke="#fff" stroke-width=".6"/>':'<circle cx="'+a+'" cy="'+b+'" r="3" fill="#263645" stroke="#fff" stroke-width=".6"/>';}).join('')+
 (!zoom&&v.regions&&(j===0||j===3)?'<rect x="1" y="1" width="216" height="106" rx="5" stroke="#14675c" stroke-width="2" fill="none" stroke-dasharray="6 3"/><text x="8" y="14" fill="#124f49" font-family="system-ui" font-size="11">Sample '+(j===0?'A':'B')+'</text>':'')+'</g>';
 }
 return '<rect width="500" height="290" fill="#f8f5ec"/>'+(one?block(0,0,region,true):[0,1,2,3].map(j=>block(17+j%2*225,8+Math.floor(j/2)*120,j,false)).join(''))+'<rect x="42" y="257" width="9" height="9" fill="#a62345"/>'+title(111,268,'Disease present')+'<circle cx="264" cy="262" r="4" fill="#263645"/>'+title(332,268,'Disease absent');
}
