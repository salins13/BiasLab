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
 let s='<rect width="500" height="290" fill="#faf4e8"/><image href="'+illustrations[file]+'" xlink:href="'+illustrations[file]+'" x="0" y="12" width="500" height="177" preserveAspectRatio="xMidYMid meet"/>'+title(125,212,bike?'1980 cruiser':'Century-old house')+title(375,212,bike?'2025 sports bike':'Contemporary house');
 if(v.reveal){
  const missing=illustrations[bike?'salvage':'demolition'];
  s='<rect width="500" height="290" fill="#faf4e8"/>'+title(250,25,'Outside the picture')+'<image href="'+missing+'" x="0" y="38" width="500" height="190" preserveAspectRatio="xMidYMid slice"/>'+title(250,254,bike?'Scrapped motorcycles':'Demolished houses')+title(250,278,'These were missing from the original comparison.');
 }
 return s;
}
export function painting(){
 return `<image xlink:href="${illustrations.abstractPainting}" width="500" height="294.19" preserveAspectRatio="xMidYMid meet"/>`;
}
export function neighborhood(v){
 const red='#d73731', black='#171717';
 const regions=[...new Set(v.points.map(point=>point[3]))];
 const single=regions.length===1;
 const labels=['Sample A','Neighbourhood 2','Neighbourhood 3','Sample B'];
 const groups=regions.map(region=>{
  const left=single?110:55+(region%2)*250;
  const top=single?98:42+Math.floor(region/2)*123;
  const dx=single?70:35, dy=single?48:19;
  const heading=single?'':title(left+2*dx,top-19,labels[region]);
  const dots=v.points.filter(point=>point[3]===region).map((point,index)=>{
   const x=left+(index%5)*dx, y=top+Math.floor(index/5)*dy;
   return `<circle data-person="${point[2]?'present':'absent'}" cx="${x}" cy="${y}" r="${single?8:5.2}" fill="${point[2]?red:black}"/>`;
  }).join('');
  return heading+dots;
 }).join('');
 const background='<rect width="500" height="290" fill="white"/>';
 if(single)return background+
  '<g font-family="system-ui" font-size="21" font-weight="600" fill="#183748">'+
  '<circle cx="42" cy="35" r="8" fill="'+red+'"/><text x="60" y="42">Disease present</text>'+
  '<circle cx="276" cy="35" r="8" fill="'+black+'"/><text x="294" y="42">Disease absent</text></g>'+groups;
 return background+groups+
  '<circle cx="60" cy="267" r="5.5" fill="'+red+'"/>'+title(137,272,'Disease present')+
  '<circle cx="281" cy="267" r="5.5" fill="'+black+'"/>'+title(356,272,'Disease absent');
}
