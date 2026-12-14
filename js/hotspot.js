// Fictional Kadalpuram. Ward boundaries and case locations are synthetic.
const wards=[
 [[152.4,66.5],[138,59],[130,70],[118,71],[115.8,78.2],[112,91],[104,96],[90.1,88.4],[83,87],[75.4,93],[65,100],[65.8,113.4],[69,127],[64.3,132.5],[51,148],[57,155],[52,167],[58.8,180],[66,186],[55.4,198.3],[58.3,200.7],[74.4,205.4],[80.9,207.3],[92.3,208.1],[99.9,205.2],[114.3,199.5],[116.6,199.2],[131.6,201.2],[133.7,202],[141.3,207.1],[145.7,194.3],[148.5,174.4],[160.7,168.9],[170.6,142.4],[173.6,134.7],[177.2,126.4],[173.6,118],[190.6,85.6],[195.3,76.1],[200.4,65.5],[184,69],[160.4,69.4]],
 [[279.4,32.6],[270,31],[258.6,37.6],[245,44],[224,38],[215,47],[212,63],[202.1,65.1],[200.4,65.5],[195.3,76.1],[190.6,85.6],[173.6,118],[177.2,126.4],[191.2,135.5],[198.9,137.1],[217.7,141.5],[230.9,125.5],[235.2,119.7],[239,107.9],[258.5,122.3],[265.5,126.4],[277.3,132.4],[290.9,125],[302.2,120.7],[301.7,107.4],[303.8,87.7],[321.4,76],[327.8,72.1],[342.1,72.5],[338.1,57.6],[336,48.3],[337.1,20.6],[322.2,21.4],[312,24],[299,36]],
 [[258.5,122.3],[239,107.9],[235.2,119.7],[230.9,125.5],[217.7,141.5],[198.9,137.1],[191.2,135.5],[177.2,126.4],[173.6,134.7],[170.6,142.4],[160.7,168.9],[148.5,174.4],[145.7,194.3],[141.3,207.1],[147.7,211.4],[160.2,213],[170,214.2],[184.4,212.2],[186.7,212.5],[204.9,219.2],[205.4,219.2],[220.7,219.2],[228.2,216.8],[242.6,206.8],[245.2,206.2],[248.8,206.4],[267.2,207.2],[267.6,207.2],[276.1,209.3],[289.7,210.1],[303.4,206.5],[303.9,206.2],[300.8,195.4],[301.2,184.3],[293.7,174.2],[287.2,170.6],[267.1,161.2],[274,145.7],[277.3,132.4],[265.5,126.4]],
 [[349,19],[337.1,20.6],[336,48.3],[338.1,57.6],[342.1,72.5],[358.1,81.1],[359.2,90.3],[363.9,105.2],[382.7,110.8],[388.9,115.7],[401.3,127.2],[409.5,124],[432.3,145.3],[439.6,151.9],[454.9,153.2],[465.2,142.7],[470.4,135.9],[478.6,112.5],[501.2,108.7],[508.3,107.9],[517.9,112.5],[517,110],[521,95],[526,84],[522,75],[525,70],[527,59],[521,58],[519.7,55.9],[512.2,57.9],[505.4,55.7],[481,48],[478.1,46],[460.6,37.2],[455,30],[445.1,33.3],[437.5,34.5],[413,32],[406.7,29],[390.5,23.1],[384,18],[366,24]],
 [[525,133],[517.9,112.5],[508.3,107.9],[501.2,108.7],[478.6,112.5],[470.4,135.9],[465.2,142.7],[454.9,153.2],[439.6,151.9],[432.3,145.3],[409.5,124],[401.3,127.2],[394.4,130.5],[392.2,136.6],[384.8,158.8],[365.9,165.3],[356.2,164.6],[353.3,182.7],[352.4,189.6],[351.3,202.8],[366.9,213.5],[379.5,216.2],[389.6,216.2],[406.2,213.3],[408.8,213.5],[410.7,214.3],[418.8,217.5],[420.6,218.8],[426.6,225.7],[440.5,229],[453.8,223.5],[462.1,219.6],[464.7,219.2],[478.7,221.2],[478.9,221.3],[480.1,221.7],[497.1,230.2],[504.9,230.2],[519,223.7],[520.7,223.2],[531.6,222.5],[531,219],[525,214],[521,205],[522,187],[526,172],[529.1,164.6],[531,160],[531,146]],
 [[327.8,72.1],[321.4,76],[303.8,87.7],[301.7,107.4],[302.2,120.7],[290.9,125],[277.3,132.4],[274,145.7],[267.1,161.2],[287.2,170.6],[293.7,174.2],[301.2,184.3],[300.8,195.4],[303.9,206.2],[324.1,197.6],[326.7,197.3],[346.7,200.3],[348.7,201],[351.3,202.8],[352.4,189.6],[353.3,182.7],[356.2,164.6],[365.9,165.3],[384.8,158.8],[392.2,136.6],[394.4,130.5],[401.3,127.2],[388.9,115.7],[382.7,110.8],[363.9,105.2],[359.2,90.3],[358.1,81.1],[342.1,72.5]],
 [[155.9,219.8],[145.4,220.8],[143.3,220],[129.3,210.6],[123.9,209.9],[116.6,208.9],[106.4,213.1],[94.7,217.5],[92.6,217.8],[79.6,216.8],[78.7,216.6],[59.7,211.1],[67,222],[60,242],[64.8,250.1],[81,262],[75,280],[90.9,280],[92,280],[98.3,296.8],[106,309],[119.2,309.6],[135,307],[151.5,318.2],[166,328],[181,320],[191,337],[193.4,336.6],[206.7,312.3],[210.3,303.3],[213.4,286.4],[202.3,284.3],[195.2,279.7],[173.1,262.5],[179.4,246.1],[180.9,238.8],[182.2,222.2],[170.6,223.8],[169.4,223.8]],
 [[237.2,221.7],[224.4,228.2],[223.8,228.3],[222,228.8],[204,228.8],[202.3,228.5],[184.5,221.9],[182.2,222.2],[180.9,238.8],[179.4,246.1],[173.1,262.5],[195.2,279.7],[202.3,284.3],[213.4,286.4],[210.3,303.3],[206.7,312.3],[193.4,336.6],[215,333],[233.9,342.1],[239.9,345.9],[249,353],[257.5,351.2],[277,347],[287.9,352.6],[300,358],[313.5,350.9],[322.4,343.3],[320.4,317.2],[317.6,305.8],[305.4,280.3],[291.4,278.1],[283.9,275.6],[283.9,248.7],[282.1,238.3],[273,217.6],[266.6,216.8],[246.2,215.9]],
 [[306.2,215.6],[291.2,219.6],[289.4,219.8],[273,217.6],[282.1,238.3],[283.9,248.7],[283.9,275.6],[291.4,278.1],[305.4,280.3],[317.6,305.8],[320.4,317.2],[322.4,343.3],[326,341],[341.1,344.9],[352.5,348.5],[365,352],[375,347],[384.8,354.7],[390.1,358.6],[405,368],[412.9,364.1],[428,356],[433.4,357.8],[426.9,334.8],[424.9,323.9],[423.5,297.2],[434.7,283.3],[445,277],[443.5,262.9],[443.2,255.7],[446.2,237],[442.9,238.4],[439.9,238.7],[422.9,234.7],[420.4,233.2],[414.1,226],[406.5,223],[395.4,224.9],[390.8,225.7],[390,225.8],[379,225.8],[378,225.7],[364,222.7],[362.3,222],[344.2,209.6],[337.1,208.5],[326.6,206.9],[306.9,215.4]],
 [[532,242],[531,232.1],[522.2,232.7],[508,239.3],[506,239.8],[497.5,239.8],[496,239.8],[493.9,239.3],[476.6,230.6],[464.7,228.9],[446.2,237],[443.2,255.7],[443.5,262.9],[445,277],[434.7,283.3],[423.5,297.2],[424.9,323.9],[426.9,334.8],[433.4,357.8],[440,360],[450,345],[468.7,347.4],[476.2,348],[492,349],[493.2,348.4],[510.5,342.9],[520,335],[531,331.4],[554,335],[551,320],[549,305.3],[543,294],[539.8,282.1],[537,272],[538,255]]
];
const polygons=wards.map(w=>'M'+w.map(p=>p.join(',')).join(' ')+'Z');
const focus=5;
const palette=['#ffefbb','#fdc078','#f58c54','#cb4343'];
// A continuous colour scale encodes last year's raw totals, without risk bands.
function colour(total){
 const t=Math.min(1,Math.max(0,total/40))*3;
 const i=Math.min(Math.floor(t),2);
 return '#'+[1,3,5].map(start=>{
  const channel=j=>parseInt(palette[j].slice(start,start+2),16);
  return Math.round(channel(i)+(channel(i+1)-channel(i))*(t-i)).toString(16).padStart(2,'0');
 }).join('');
}
// No answer key. Every arm sees identical case locations in both rounds.
const fixed=[
 [130,123],[97,133],[102,145],[163,124],[96,169],[107,178],[162,91],[137,96],[75,179],
 [295,44],[229,79],[191,114],[267,66],[266,88],[256,79],[200,92],[261,48],
 [246,180],[230,181],[237,164],[198,169],[217,171],[199,184],[181,162],[180,190],[253,165],[171,200],
 [374,67],[414,109],[495,91],[433,132],[402,101],[478,73],[362,55],[461,135],[462,121],[432,68],
 [446,173],[421,186],[398,151],[460,187],[492,206],[498,182],[492,119],[470,167],
 [361,135],[330,153],[316,148],[347,125],[363,149],[347,100],[315,132],[341,180],[334,167],[328,94],
 [157,270],[90,226],[83,241],[123,267],[138,240],[95,265],[124,286],
 [202,253],[227,278],[256,281],[229,241],[222,296],[312,327],[261,232],[244,235],[208,237],
 [403,281],[350,296],[381,320],[341,329],[312,223],[417,285],[380,267],[328,267],[403,336],[352,253],
 [470,260],[443,299],[458,241],[435,325],[453,317],[478,321],[477,291]
];
export function hotspotMap(arm,stage=0){
 const lastYear=[30,12,19,26,9,38,7,18,25,33];
 if(arm==='B')lastYear[focus]=6;
 return {kind:'hotspot',dots:fixed.map(p=>p.slice()),...(stage?{lastYear}:{})};
}
function mapAlt(map){
 const context=map.lastYear?' The outlined ward is shaded '+(map.lastYear[focus]===38?'deep red for a higher':'pale yellow for a lower')+' total last year.':'';
 return 'Dengue cases in Kadalpuram. Each dot is one new dengue case this week. The map shows '+map.dots.length+' dots across ten wards. The outlined central ward has ten dots, two near the top, six across the middle and two near the bottom. Other wards have between seven and ten dots.'+context;
}
const coast='M510,-5 508,12 505,27 509,39 521,58 527,59 525,70 522,75 526,84 521,95 517,110 525,133 531,146 531,160 526,172 522,187 521,205 525,214 531,219 532,225 531,232 532,242 538,255 537,272 543,294 551,320 554,335 567,357 580,382 584,405 660,410 660,-5Z';
const river='M-12,197 10,196 25,190 40,192 56,205 80,212 93,213 116,204 131,206 146,216 170,219 185,217 204,224 222,224 245,211 267,212 290,215 305,211 326,202 346,205 365,218 379,221 390,221 407,218 417,222 424,230 441,234 464,224 478,226 496,235 506,235 521,228 536,227 550,229';
const routes=[
 'M-20 166L83 137L145 115L200 114Q270 100 299 93L355 95L394 80L467 68L500 80',
 'M62 390L119 295L160 220L187 152L210 129L243 105L276 62L296 -12',
 'M48 335L152 288L211 293L253 280L279 269L326 267L389 261L476 249L538 275',
 'M415 -10L397 38L403 102L411 119L431 164L444 194L452 235L483 304L489 338L531 386',
 'M274 380L257 307L253 251L246 190L232 149L195 104L128 43L99 -15',
 'M497 30L496 84L503 113L508 152L499 199L511 244L515 280L535 338L551 393',
 'M-10 265L75 236L112 190L183 168L244 165L297 187L366 164L408 162L499 190',
 'M-15 90L71 70L129 81L179 54L208 -8',
 'M391 389L355 329L350 274L355 227L375 180L364 152L361 104L329 72L293 -12'
];
function atlas(map,reveal=false){
 const key=reveal?(map.lastYear[focus]===38?'warm':'cool'):'current';
 const id='dengue-'+key+'-',fill=n=>'url(#'+id+n+')';
 const path=(d,c,extra='')=>'<path d="'+d+'" fill="'+c+'" '+extra+'/>';
 const line=(d,color,w,extra='')=>path(d,'none','stroke="'+color+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round" '+extra);
 const label=(x,y,txt,style)=>'<text x="'+x+'" y="'+y+'" '+style+'>'+txt+'</text>';
 let s='<defs>'+
 '<pattern id="'+id+'blocks" patternUnits="userSpaceOnUse" width="56" height="39" patternTransform="rotate(-23)"><path d="M0 0H56V39H0ZM0 22H56M22 0V39M44 0V22M34 22V39M0 12H22" fill="none" stroke="#fff" stroke-width="2.4"/><path d="M3 4h11v5H3ZM25 3h15v9H25ZM26 14h11v5H26ZM4 26h9v9H4ZM37 26h9v5H37Z" fill="#607966" opacity=".10"/></pattern>'+
 '<linearGradient id="'+id+'sea" x1="0%" x2="100%"><stop stop-color="#c0e8ef"/><stop offset="1" stop-color="#a8d3e2"/></linearGradient></defs>';
 s+='<rect width="640" height="390" fill="#e9e9de"/><rect width="640" height="390" fill="'+fill('blocks')+'"/>';
 s+=path('M0 67L52 55L82 63L55 97L0 113ZM3 289L38 277L79 309L54 339L0 357ZM166 13L177 1H234L218 25L195 35Z M499 352L529 357L547 390H452Z','#c7dec7');
 s+=path('M12 130L40 122L38 142L30 149L13 156L3 151Z M127 354Q147 328 169 344L180 361L156 364L145 359L116 377Z','#a6d2e0');
 for(const d of routes)s+=line(d,'#d6cfbe',6)+line(d,'white',4);
 s+=path(coast,fill('sea'),'stroke="#89b8c8" stroke-width="1.4"');
 for(const dx of [9,18,32,58])s+=line(coast,'#edfaff',1,'opacity=".45" transform="translate('+dx+' 0)"');
 // A small harbour and breakwater on the east coast.
 s+=path('M519 55L549 49L558 57L553 78L548 78L553 59L548 55L523 63Z M524 71L540 66L541 72L524 78Z M522 83L540 79L541 85L523 90Z','#e9e9de','stroke="#93a9aa" stroke-width="1.1"');
 polygons.forEach((d,i)=>{
  const col=map.lastYear?colour(map.lastYear[i]):'#e2e8e5';
  s+=path(d,col,'data-ward="'+(i+1)+'" stroke="#a2b0b1" stroke-width="1.5" stroke-linejoin="round"');
 });
 // Thin city streets and arterial roads are always subordinate to the boundaries.
 s+='<g opacity=".125">';
 for(const d of polygons)s+=path(d,fill('blocks'));
 s+='</g>';
 for(const d of routes)s+=line(d,'#ffffff',2.6,'opacity=".5"')+line(d,'#b28d61',.82,'opacity=".55"');
 for(const d of polygons)s+=line(d,map.lastYear?'#fffbf7':'#819a9b',map.lastYear?2.4:1.75);
 s+=line(river,'#609bad',11)+line(river,'#a1d9eb',9.2)+line(river,'#dbf7ff',1.3,'opacity=".8"');
 for(const [x,y,rot] of [[160,217,20],[249,211,-7],[358,212,22],[452,230,-12],[504,235,-14]]){
  const d='M'+x+' '+(y-8)+'v16',extra='transform="rotate('+rot+' '+x+' '+y+')"';
  s+=line(d,'#677d78',4.1,extra)+line(d,'#fffae9',2.7,extra);
 }
 s+='<g font-family="Arial, sans-serif" fill="#24434b">';
 s+='<rect x="12" y="11" width="178" height="47" rx="4" fill="#fffef9" opacity=".96" stroke="#bccac4"/>';
 s+=label(23,33,'Kadalpuram','font-weight="bold" font-size="21"')+label(24,49,'WARD MAP','letter-spacing="2" font-weight="bold" font-size="11.8"');
 s+=label(593,91,'Bay of Bengal','font-family="Georgia,serif" font-style="italic" letter-spacing="2.2" font-size="19" fill="#345f72" transform="rotate(79 593 91)"');
 s+=label(588,31,'N','text-anchor="middle" font-weight="bold" font-size="18"')+path('M588 38L577 69L588 63L599 69Z','#234854')+path('M588 42V61L595 65Z','white');
 s+='<g transform="translate(20 364)"><rect x="-8" y="-23" width="130" height="43" rx="3" fill="#fffefa" opacity=".9"/><rect width="100" height="6" fill="#274352"/><rect x="50" y="1" width="49" height="4" fill="#fff"/>'+label(0,-5,'0','font-size="14"')+label(50,-5,'1','font-size="14" text-anchor="middle"')+label(100,-5,'2 km','font-size="14" text-anchor="middle"')+'</g>';
 s+='</g>';
 // Keep the boundary distinct from streets, waterways and all four fills.
 s+=line(polygons[focus],'white',8)+line(polygons[focus],'#142e43',4.7);
 for(const [x,y] of map.dots){
  s+='<circle data-case="week" cx="'+x+'" cy="'+y+'" r="4.15" fill="#102540" stroke="white" stroke-width="1.45"/>';
 }
 const alt=mapAlt(map);
 return '<svg viewBox="0 0 640 390" width="640" height="390" role="img" aria-label="'+alt+'" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:auto" preserveAspectRatio="xMidYMid meet">'+s+'</svg>';
}
function keyHTML(previous){
 const dot='<span aria-hidden="true" style="display:inline-block;width:9px;height:9px;border-radius:50%;background:#102540;flex-shrink:0"></span>';
 const history=previous?'<div style="border-top:1px solid #dce2e4;margin-top:9px;padding-top:8px"><strong>Last year’s total cases per ward</strong><div style="display:flex;align-items:center;gap:10px;margin-top:5px">Fewer<span style="height:13px;flex:1;border-radius:2px;background:linear-gradient(to right,'+palette.join(',')+')"></span>More</div></div>':'';
 return '<div style="background:#fff;color:#19333a;padding:11px 12px;font:500 14px/1.4 system-ui,sans-serif"><div style="display:flex;align-items:center;gap:8px">'+dot+'<strong>One dot = one new case this week</strong></div>'+history+'</div>';
}
export function renderHotspot(v){
 if(v.kind==='hotspot'){
  if(!Array.isArray(v.dots)||v.dots.length!==fixed.length||(v.lastYear&&v.lastYear.length!==wards.length))return '<p>This earlier map has been retired. Please start a new B10 exercise.</p>';
  return '<div class="ward-map">'+atlas(v)+keyHTML(!!v.lastYear)+'</div>';
 }
 const panels=['A','B'].map(arm=>{
  const map=hotspotMap(arm,1);
  const note=arm==='A'?'Higher total last year':'Lower total last year';
  return '<figure style="margin:0;flex:1 1 285px;min-width:0"><figcaption style="padding:10px 14px;color:#123946;background:#ecf4f2;font-size:16px;line-height:1.35"><strong>'+note+'</strong></figcaption>'+atlas(map,true)+'</figure>';
 }).join('');
 return '<div class="ward-map"><div style="display:flex;flex-wrap:wrap;gap:12px;background:white">'+panels+'</div>'+keyHTML(true)+'</div>';
}
