// A5B. The pond and plot centres stay fixed as the landscape develops. Each record is one 1926 plot.
// Model the buildings on each plot separately so subdivision never changes the
// original number at risk. Times below are animation time, not historical data.
export const aerial=(()=>{
 // Use only the smaller set on narrow screens. Embedded offline copies
 // carry one set of data URLs and do not make network requests.
 const small=typeof matchMedia==='function'&&matchMedia('(max-width: 760px)').matches;
 const image=url=>small&&url.startsWith('assets/')?url.replace('.webp','-sm.webp'):url;
 const art=image('assets/aerial-houses.webp'),land=image('assets/aerial-land.webp');
 const homes=[
  [17,1,456,340],[534,0,427,323],[1038,5,465,308],
  [54,341,366,303],[518,325,443,334],[1074,339,390,322],
  [63,673,359,341],[563,661,343,363],[1050,663,410,360]
 ];
 // Centre x and y, roof type, width, work order (-1 = retained), replacement types,
 // then the point at which the driveway meets a lane.
 const plots=[
  [310,159,3,126, 9,[5,7],473,177],
  [211,355,1,184,-1,[],175,463],
  [625,225,0,160, 2,[6,5],479,170],
  [881,119,2,151,13,[7],760,356],
  [831,284,3,127, 4,[5],795,365],
  [1082,180,4,202,-1,[],1284,209],
  [1160,327,3,119, 0,[6],1156,417],
  [1447,205,0,166, 6,[8,5],1295,253],
  [1569,357,2,172,15,[7],1507,484],
  [1332,389,3,132, 8,[8],1284,309],
  [214,587,0,169, 1,[6,5],271,478],
  [372,707,2,159,12,[8],543,656],
  [654,507,1,161, 7,[5,7],684,359],
  [866,572,3,134,16,[8],889,400],
  [1075,541,0,154,11,[6,5],1096,430],
  [1291,620,1,192,-1,[],1346,478],
  [662,683,3,136,14,[8,6],556,640],
  [952,745,2,160, 3,[5,6],787,421],
  [1134,759,3,121,10,[5],1156,427],
  [1582,660,4,167, 5,[8],1447,677]
 ];
 const duration=27.5,delay=1.04,cycle=4.62;
 const start=i=>plots[i][4]===-1?Infinity:5.8+delay*plots[i][4];
 // Use the same time precision for the counter, playback and seeking at completion boundaries.
 const elapsed=(t,i)=>Math.round((t-start(i))*1e7)/1e7;
 const clamp=x=>Math.max(0,Math.min(1,x)),r=n=>Math.round(n*10)/10;
 const year=t=>Math.min(2026,Math.floor(1926+44*clamp((t-.55)/5.25)+56*clamp((t-5.8)/21.26)));
 const removeAt=2,finishAt=j=>j===0?4.03:cycle;
 function census(t){
  let lost=0,built=0;
  plots.forEach((p,i)=>{
   const age=elapsed(t,i);
   if(age>=removeAt)lost++;
   p[5].forEach((_,j)=>{if(age>=finishAt(j))built++;});
  });
  return {year:year(t),left:plots.length-lost,lost,built};
 }
 let serial=0;
 const use=id=>`<use href="#${id}" xlink:href="#${id}"/>`;
 function defs(k){
  const cells=homes.map(([x,y,w,h],i)=>`<clipPath id="${k}crop${i}"><rect width="${w}" height="${h}"/></clipPath><g id="${k}tile${i}" clip-path="url(#${k}crop${i})"><g transform="translate(${-x} ${-y})">${use(k+'sheet')}</g></g>`).join('');
  return `<defs><image id="${k}sheet" width="1536" height="1024" xlink:href="${art}"/>${cells}
   <radialGradient id="${k}shade"><stop stop-color="#2f2419" stop-opacity=".7"/><stop offset=".65" stop-color="#3e321b" stop-opacity=".32"/><stop offset="1" stop-color="#5e4620" stop-opacity="0"/></radialGradient>
   ${wearDefs(k)}
   <radialGradient id="${k}soil"><stop stop-color="#ab8764"/><stop offset=".56" stop-color="#a27848" stop-opacity=".63"/><stop offset="1" stop-color="#97704f" stop-opacity="0"/></radialGradient></defs>`;
 }
 // A5B landscape uses the same plot clock as the buildings. The pond, lane
 // junctions and property centres stay fixed as the surrounding land changes.
 const treeSheet=image('assets/aerial-trees.webp');
 const crowns=[[8,9,489,477],[509,0,512,489],[1032,3,502,483],[0,498,504,503],[519,504,489,490],[1021,513,515,474]];
 const road='M-20 511 C115 401 147 498 295 469 C396 448 425 420 501 398 C635 362 688 340 800 374 C944 418 977 442 1095 428 C1192 412 1245 444 1345 480 C1507 542 1633 425 1796 382';
 const branches=[
  'M378 443 C394 372 415 337 432 263 Q438 191 484 152 C556 98 590 77 536 -14',
  'M1160 423 C1193 327 1312 364 1287 232 C1273 135 1435 157 1373 -17',
  'M497 396 C497 462 452 510 507 561 C583 618 563 696 506 740 Q486 850 435 903',
  'M1478 494 C1515 590 1409 678 1455 777 Q1484 844 1438 907'
 ];
 // The lanes north and south of the main road are surfaced in different decades.
 const roads=[
  ['northwest',branches[0],5.6],['southwest',branches[2],7.9],
  ['northeast',branches[1],9.3],['southeast',branches[3],11.75]
 ];
 const shadeTrees=[
  [152,196,124,0],[364,284,78,5],[406,368,83,1],[100,394,92,3],[86,510,88,4],[340,541,103,3],
  [388,615,77,1],[221,727,88,2],[448,787,93,0],[534,792,94,1],[525,292,99,3],[708,117,92,0],
  [899,226,88,4],[957,335,104,5],[1225,117,102,1],[1254,308,99,3],[1361,93,95,4],[1386,312,82,1],
  [1590,229,123,0],[1661,373,86,3],[1416,396,96,4],[1680,544,100,1],[1529,541,83,0],[1547,785,112,3],
  [735,593,106,1],[601,606,66,5],[774,721,108,3],[995,627,112,0],[951,486,76,1],[1181,537,81,4],
  [1019,821,111,4],[1232,790,95,3],[1402,693,90,0],[1360,548,104,1],[799,51,71,4],[571,135,93,4],
  [256,253,91,4],[48,591,90,3],[700,324,86,2],[1591,79,109,1],[879,662,67,4],[1090,672,94,5]
 ];
 const planted=[
  [100,246,61,2],[343,298,56,4],[425,224,50,1],[395,507,53,5],[188,706,68,0],
  [509,129,65,2],[719,319,51,0],[777,207,59,1],[940,250,60,5],[1003,307,53,4],
  [1210,124,87,1],[1251,282,58,4],[1427,334,54,2],[1555,251,55,4],
  [747,586,53,4],[919,454,62,1],[988,669,67,2],[1231,501,64,0],
  [1271,777,61,5],[1392,677,70,1],[1619,516,64,5],[1682,740,62,4],
  [642,813,53,1],[740,798,53,4],[89,698,60,4],[470,739,55,4],[578,750,49,5]
 ];
 const fields=[
  ['M138 121L397 75L420 177L359 267L181 274Z',1],
  ['M576 109L746 122L721 316L521 342L500 232Z',2],
  ['M788 70L964 29L998 186L922 227L760 215Z',0],
  ['M986 69L1199 95L1218 250L951 265Z',2],
  ['M1351 110L1589 188L1555 324L1325 274Z',0],
  ['M122 507L345 511L448 615L377 724L218 707L145 634Z',0],
  ['M566 445L757 400L775 560L592 604Z',2],
  ['M782 409L973 463L948 630L803 637Z',1],
  ['M1000 467L1204 465L1190 620L973 597Z',0],
  ['M582 604L761 607L746 735L545 795Z',1],
  ['M795 645L1146 672L1171 840L930 809L815 778Z',2],
  ['M1253 513L1447 536L1401 730L1227 701Z',1],
  ['M1498 560L1665 488L1673 737L1498 749Z',0]
 ];
 function terrainDefs(k){
  const clips=crowns.map(([x,y,w,h],i)=>`<clipPath id="${k}leafcut${i}"><rect width="${w}" height="${h}"/></clipPath><g id="${k}tree${i}" clip-path="url(#${k}leafcut${i})"><g transform="translate(-${x} -${y})">${use(k+'trees')}</g></g>`).join('');
  const rows=['#739442','#b59a45','#8daa59'].map((colour,i)=>`<pattern id="${k}field${i}" width="13" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(${[18,-12,78][i]})"><rect width="13" height="11" fill="${colour}" opacity=".68"/><path d="M0 2H13" stroke="#48662e" stroke-width="2" opacity=".34"/><path d="M0 5H13" stroke="#f8ed98" stroke-width="2" opacity=".42"/></pattern>`).join('');
  return `<defs><image id="${k}trees" width="1536" height="1024" xlink:href="${treeSheet}"/>${clips}${rows}
  <pattern id="${k}pavers" width="13" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(10)">
   <rect width="13" height="11" fill="#cfb48b"/><rect width="7" height="5" fill="#dec59e"/><path d="M0 0H13M0 5H13M0 0V5M7 5V11" fill="none" stroke="#9c8466" stroke-width=".9"/></pattern>
  <pattern id="${k}grit" width="22" height="20" patternUnits="userSpaceOnUse"><rect width="22" height="20" fill="#626c6d"/><path d="M4 8h2M18 4h1M11 17h3" stroke="#a7acaa" stroke-width="1.2" opacity=".42"/></pattern>
  <radialGradient id="${k}lawn"><stop stop-color="#8f9d56"/><stop offset=".65" stop-color="#8f9d56" stop-opacity=".55"/><stop offset="1" stop-color="#8f9d56" stop-opacity="0"/></radialGradient></defs>`;
 }
 function tree(k,[x,y,w,i]){
  const [,,a,b]=crowns[i];
  return `<g transform="translate(${x} ${y})"><ellipse cx="${r(w*.16)}" cy="${r(w*.2)}" rx="${r(w*.62)}" ry="${r(w*.48)}" fill="url(#${k}shade)" opacity=".74"/><g transform="scale(${w/a}) translate(${-a/2} ${-b/2})">${use(k+'tree'+i)}</g></g>`;
 }
 function paintPath(d,width,color,opacity=1,dash=''){
  return `<path d="${d}" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke="${color}" stroke-width="${width}" opacity="${opacity}"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
 }
 function roadbed(k,d,w,main=false){
  return paintPath(d,w+18,'#69562e',.14)+paintPath(d,w+10,'#cbb48c',.82)+paintPath(d,w+4,'#a3987b')+paintPath(d,w,main?'url(#'+k+'grit)':'#858784')+paintPath(d,w-5,main?'#626d72':'#91958f',.52);
 }
 function car(x,y,a,c){
  return `<g transform="translate(${x} ${y}) rotate(${a})"><rect x="-12" y="-4" width="27" height="13" rx="5" fill="#393631" opacity=".48"/><rect x="-13" y="-7" width="26" height="13" rx="4" fill="${c}" stroke="#455052" stroke-width=".8"/><path d="M-8 -5H5L9 -3V3L5 4H-8L-10 1V-2Z" fill="#34505d"/><rect x="-5" y="-5" width="9" height="9" rx="2" fill="${c}"/><path d="M11 -4V-2M11 1V3" stroke="#fff2b6" stroke-width="2"/></g>`;
 }
 function driveway(i){
  const [x,y,,,,,u,v]=plots[i],bend=12*Math.sin(i*17);
  if(i===17)return 'M952 765 Q799 744 772 675 T768 367';
  if(i===18)return 'M1134 759 Q1215 689 1197 602 T1179 418';
  if(i===3)return 'M881 129 Q771 141 747 217 L732 357';
  return `M${x} ${y+15} Q${(x+u)/2+bend} ${(y+v)/2+22} ${u} ${v}`;
 }

 // Short walks follow the footprints. Narrow edges let the surrounding ground
 // show through instead of placing a separate rectangular pad under each plot.
 function pave(k,d,w){
  return paintPath(d,w+13,'#72783e',.09)+paintPath(d,w+7,'#7f7547',.16)+
   paintPath(d,w+3,'#907956',.34)+paintPath(d,w,'#d8bf94',.68)+
   paintPath(d,w,'url(#'+k+'pavers)',.48);
 }
 function courtyard(k,i){
  const [x,y,,,,styles]=plots[i],pair=styles.length===2;
  const side=[0,2,4,8,10,14,19].includes(i)?1:-1;
  const a=pair?93:([7,8].includes(styles[0])?61:51),b=pair?38:(a===61?50:43);
  const slope=pair?11:6+(i*11%6);
  let s=`<g transform="translate(${x} ${y}) rotate(${slope})">`;
  // Separate, tapered edges for each front garden. Retain planted ground at the corners.
  const d=`M${-a+3} ${-b*.50} Q${-a-7} ${b*.74} ${-a+6} ${b-1} Q-21 ${b+7} ${a-9} ${b-3} Q${a+6} ${b-6} ${a-3} ${-b*.29}`;
  s+=`<ellipse rx="${a*1.34}" ry="${b*1.52}" cy="4" fill="url(#${k}lawn)" opacity=".68"/>`;
  s+=pave(k,d,13+i%4);
  if(pair)s+=pave(k,`M-46 24Q-21 32 1 15Q25 34 48 26M1 15V${b}`,13);
  else s+=pave(k,`M${-a+18} ${b-4}L${a-21} ${b-5}`,15);
  const bushes=[[-a+4,-b-1,40,(i+1)%5],[a-4,-b+2,36,i%5]];
  if(i%3!==0)bushes.push([side*(a+9),b-3,28,i%2?0:5]);
  if(i%4===0)bushes.push([-a+21,-b,24,5]);
  for(const p of bushes)s+=tree(k,p);
  return s+'</g>';
 }

 // Each layer has an absolute interval. Jumping along the timeline produces
 // exactly the same scenery as playing forward from the start.
 function levels(t){
  const values={};
  function ramp(from,to){
   const x=clamp((t-from)/(to-from));
   return Math.round(x*x*(3-2*x)*1000)/1000;
  }
  values.meadow=1-ramp(.75,10.55);
  values.district=ramp(7.3,26.6);
  for(let i=0;i<fields.length;i++){
   const at=[8,4,5,7,10,3.6,6.8,13.6,11,14.2,7.5,10.6,7.9][i];
   values['field'+i]=1-ramp(at*1.34-2.8,at*1.34);
  }
  values.widen=ramp(1.0,2.8);
  values.main=ramp(2.85,4.9);
  values.marks=ramp(5.0,5.9);
  values.verge=ramp(10.7,15.6);
  values.crossings=ramp(14.1,16.7);
  values.traffic=ramp(15.1,17.4);
  values.waterfront=ramp(11.9,15.3);
  values.garden=ramp(19.1,24.5);
  for(const [key,,a] of roads)values[key]=ramp(a,a+1.42);
  plots.forEach((p,i)=>{
   const at=start(i);
   values['drive'+i]=p[4]===-1?ramp(11,14):ramp(at+1.8,at+3.1);
   if(p[4]!==-1)values['yard'+i]=ramp(at+2.65,at+4.04);
  });
  shadeTrees.forEach((p,i)=>{
   const at=2.8+(i*17%41)*.49;
   values['grove'+i]=1-ramp(at,at+1.16);
  });
  planted.forEach((p,i)=>{
   const at=7+(i*11%27)*.68;
   values['plant'+i]=ramp(at,at+1.25);
  });
  return values;
 }
 function landscape(k,t){
  const v=levels(t);
  const show=(key,content)=>`<g data-land-key="${key}" opacity="${v[key]}">${content}</g>`;
  let s=terrainDefs(k)+show('meadow','<rect width="1774" height="887" fill="#7cab53" opacity=".22"/>')+
   show('district','<rect width="1774" height="887" fill="#ccc8ae" opacity=".27"/>');
  fields.forEach(([d,n],i)=>{
   s+=show('field'+i,`<path d="${d}" fill="url(#${k}field${n})" stroke="#e1d294" stroke-width="4" stroke-linejoin="round" opacity=".75"/>`);
  });
  plots.forEach((p,i)=>{
   const d=driveway(i);
   s+=paintPath(d,13,'#ae8b54',.17)+paintPath(d,8,'#f1ce96',.67);
   s+=show('drive'+i,pave(k,d,p[4]===-1?11:16));
  });
  shadeTrees.forEach((p,i)=>{s+=show('grove'+i,tree(k,p));});
  s+=show('waterfront',paintPath('M-10 685Q139 661 237 742Q297 790 332 901',22,'#8b785a')+
   paintPath('M-10 685Q139 661 237 742Q297 790 332 901',16,'#f3d4a2')+
   paintPath('M-10 685Q139 661 237 742Q297 790 332 901',11,'#d08864',.92));
  s+=show('garden',`<path d="M863 894Q904 854 979 849T1208 843Q1279 836 1297 900" fill="#93b164" stroke="#eeddb6" stroke-width="10"/>`+
   [[58,730,56,0],[151,735,57,2],[240,789,58,4],[327,834,51,4],[1029,849,57,4],[1115,865,49,5],[1228,839,63,0]].map(p=>tree(k,p)).join(''));
  s+=show('widen',paintPath(road,36,'#bc9d64',.7)+paintPath(road,30,'#efcf93'));
  roads.forEach(([key,d])=>{s+=show(key,roadbed(k,d,22));});
  plots.forEach((p,i)=>{if(p[4]!==-1)s+=show('yard'+i,courtyard(k,i));});
  s+=show('main',roadbed(k,road,37,true));
  s+=show('marks',paintPath(road,2.3,'#f4e6aa',.94,'14 13'));
  const posts=[[57,441],[309,497],[433,391],[604,339],[817,406],[961,388],[1100,456],[1258,416],[1410,526],[1562,508],[1689,399]];
  s+=show('verge',posts.map(([x,y])=>`<g transform="translate(${x} ${y})"><path d="M0 0l19 13" stroke="#4e4935" opacity=".4" stroke-width="4"/><path d="M0 0l-3 -19h-9" stroke="#535c54" stroke-width="3.3" fill="none"/><rect x="-16" y="-22" width="12" height="5" rx="2.5" fill="#fffbdd" stroke="#777967" stroke-width="1.5"/></g>`).join(''));
  s+=show('crossings',[[409,430,-25],[1128,424,-4],[1509,489,-10]].map(([x,y,a])=>`<g transform="translate(${x} ${y}) rotate(${a})"><path d="M-12 -16v32m6 -32v32m6 -32v32m6 -32v32m6 -32v32" stroke-width="3" stroke="#fffcef"/></g>`).join(''));
  s+=show('traffic',car(98,450,-4,'#e5a94a')+car(605,376,-10,'#eaeade')+car(937,406,14,'#9ec8d7')+car(1392,501,13,'#f1eeea')+car(1645,443,-24,'#a95443'));
  planted.forEach((p,i)=>{s+=show('plant'+i,tree(k,p));});
  return s;
 }
 function piece(k,style,w){
  const [, ,sw,sh]=homes[style];
  return `<g transform="scale(${w/sw}) translate(${-sw/2} ${-sh/2})">${use(k+'tile'+style)}</g>`;
 }
 function shadow(k,w,modern){
  return `<ellipse cx="${r(w*.12)}" cy="${r(w*(modern ? .29 : .21))}" rx="${r(w*.60)}" ry="${r(w*.34)}" fill="url(#${k}shade)" transform="rotate(9)"/>`;
 }
 function oldHouse(k,i){
  const [,,style,w]=plots[i];
  return `<g data-house="original" data-home-id="old-${i}">${shadow(k,w,false)}${piece(k,style,w)}</g>`;
 }

 // Geometry is in local coordinates 100 units wide, aligned to each tile sheet roof.
 // Reuse the same outlines as the tiles come off and the timber becomes visible.
 const shapes=[
  ['M3 38L8 30L5 27L21 5L92 23L84 45L80 55L53 49L42 39L31 45Z',
   'M6 54L6 40L31 46L42 40L53 50L80 56L92 28L92 38L79 73Z',
   'M7 53L22 29L91 43L77 70Z',31,22,71,34,21,45],
  ['M3 35L20 3L32 8L37 2L82 10L82 15L97 18L84 49L58 45L43 35L28 42Z',
   'M5 37L28 43L43 36L58 46L83 50L96 21L96 31L83 72L5 58Z',
   'M6 57L21 31L94 43L82 70Z',31,28,66,31,18,43],
  ['M3 42L29 3L97 17L88 38L50 30L37 48L20 36Z',
   'M7 43L20 38L38 50L50 31L89 40L96 20L96 32L88 51L50 44L40 62L7 55Z',
   'M7 54L29 24L94 35L86 51L52 44L39 60Z',32,28,72,25,79,38],
  ['M3 36L21 3L88 22L73 53L52 48L47 56L17 49L24 42Z',
   'M7 39L23 43L17 49L48 57L53 49L72 55L88 23L94 27L93 49L72 79L7 60Z',
   'M8 60L28 34L92 49L72 77Z',31,24,65,34,56,52],
  ['M3 47L29 4L92 13L98 17L84 58Z M39 19L37 30L63 35L70 23Z',
   'M5 49L83 59L95 28L96 37L82 72L5 61Z',
   'M6 60L24 32L92 43L80 72Z',24,33,68,48,13,50]
 ];
 function wearDefs(k){
  return shapes.map(([roof,wall,base],style)=>{
   const id=k+'roof'+style;
   // The surviving roofs stay untouched. Damaged houses gradually lose tiles.
   return `<clipPath id="${id}"><path clip-rule="evenodd" d="${roof}"/></clipPath>
    <clipPath id="${id}wall"><path d="${wall}"/></clipPath>
    <clipPath id="${id}floor"><path d="${base}"/></clipPath>
    <g id="${id}foundation">
     <path d="${base}" transform="translate(1 2)" fill="#7e6549" stroke="#73503b" stroke-width="2"/>
     <path d="${base}" fill="url(#${k}pavers)" stroke="#d6b897" stroke-width="2"/>
     <g clip-path="url(#${id}floor)">
      <path d="M42 27L15 71M72 24L42 74M2 36L93 56" stroke="#866049" stroke-width="3.7" fill="none"/>
      <path d="M41 26L14 70M71 23L41 73M1 35L92 55" stroke="#edd3a9" stroke-width="1.8" fill="none"/>
     </g>
    </g>`;
  }).join('')+`<pattern id="${k}laths" width="10" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(12) skewX(-13)">
   <rect width="10" height="7" fill="#433428"/><path d="M0 2H10M2 0V7" fill="none" stroke="#281d15" stroke-width="2.7"/>
   <path d="M0 1H10M1 0V7" stroke="#bd9260" stroke-width="1.25" fill="none"/></pattern>
   <pattern id="${k}moss" width="26" height="20" patternUnits="userSpaceOnUse" patternTransform="rotate(13)">
    <path d="M1 6L3 3H7V5H11L9 8L3 10Z M19 13H24L22 17L15 18L17 15Z" fill="#4f5636" opacity=".71"/>
    <path d="M6 9H9M12 14H16M17 6H23M1 12H4" stroke="#cdbe83" stroke-width="1.6" opacity=".68"/>
   </pattern>`;
 }
 function missingTiles(k,x,y,size){
  return `<g transform="translate(${x} ${y}) rotate(13) scale(${size})">
   <path d="M-11 -3H-7V-7H4V-5H10V2H6V6H-5V4H-11Z" fill="#2c251f" stroke="#5f4132" stroke-width="1"/>
   <path d="M-6 -6L-9 3M0 -6L-3 5M6 -4L3 5M-10 -1H9" stroke="#946843" stroke-width="1.1" fill="none"/>
   <path d="M-11 4H-5V6H6M6 2H10" stroke="#c99564" stroke-width="1.2" fill="none"/></g>`;
 }
 const wearSpan=4.8;
 function aged(k,i,age){
  const [,,style,w]=plots[i],[,,sw,sh]=homes[style],h=100*sh/sw;
  const [roof,wall,,ax,ay,bx,by,cx,cy]=shapes[style],id=k+'roof'+style;
  const p=clamp((age+wearSpan)/wearSpan),severity=.77+.23*(i%4)/3;
  const a=r(Math.min(1,1.5*p)*severity),b=r(clamp((p-.38)*2.1)),c=r(clamp((p-.65)*3.5));
  const left=i%2===0;
  const timber=clamp(age/1.08),lower=clamp((age-1.08)/(removeAt-1.08));
  const intact=age<0;
  const map=`translate(${-w/2} ${-w*h/200}) scale(${w/100})`;
  const roofMark=`<g transform="${map}">
    <g clip-path="url(#${id})">
     <path d="${roof}" fill="#574e40" opacity="${r(.62*a)}" fill-rule="evenodd"/>
     <path d="${roof}" fill="url(#${k}moss)" opacity="${r(.8*a)}" fill-rule="evenodd"/>
     ${b?missingTiles(k,left?ax:bx,left?ay:by,b*severity):''}
     ${c?missingTiles(k,left?bx:ax,left?by:ay,c*.83):''}
    </g>
    <g clip-path="url(#${id}wall)">
     <path d="${wall}" fill="#76664e" opacity="${r(.45*a)}"/>
     <path d="M${cx} ${cy}l-2 5 3 1 -2 4 3 5m-3 -5 -4 2" fill="none" stroke="#423833" stroke-width="1.35" opacity="${b}"/>
    </g></g>`;
  const house=piece(k,style,w)+roofMark;
  if(intact)return `<g data-house="original" data-home-id="old-${i}" data-wear="${p<.54?'early':'late'}">${shadow(k,w,false)}${house}</g>`;
  // Strip the tiles in adjoining bays, then take the rafters and walls down.
  // Nothing flies away. The foundation stays at the coordinates of the house.
  const clip=k+'strip'+i;
  let bays='';
  for(let j=0;j<6;j++){
   const rank=left?j:5-j;
   const phase=clamp((timber-.09*rank)*1.82);
   const y=age<1.08?phase*h*.76:(.76+.24*clamp(lower*1.36-.06*rank))*h;
   bays+=`<rect x="${j*100/6}" y="${y}" width="16.71" height="${Math.max(0,h-y)}"/>`;
  }
  const frame=r(clamp((1.31-age)/.54));
  const cut=h*(.26+.74*clamp(lower*1.09));
  const outline=`<g transform="${map}">
   <clipPath id="${clip}base"><rect x="0" y="${cut}" width="100" height="${h-cut}"/></clipPath>
   <g clip-path="url(#${id}wall)"><g clip-path="url(#${clip}base)">
    <g transform="scale(${100/w}) translate(${w/2} ${w*h/200})">${piece(k,style,w)}</g>
    <path d="${wall}" fill="#746451" opacity=".43"/>
   </g></g>
   ${frame?`<path d="${roof}" fill-rule="evenodd" fill="url(#${k}laths)" opacity="${frame}"/>`:''}
   <clipPath id="${clip}">${bays}</clipPath>
   <g clip-path="url(#${clip})"><g transform="scale(${100/w}) translate(${w/2} ${w*h/200})">${house}</g></g>
  </g>`;
  return `<g data-house="original" data-home-id="old-${i}" data-work="demolition">
   <g opacity="${r(.9*clamp(1-age))}">${shadow(k,w,false)}</g>${outline}</g>`;
 }
 function foundation(k,i,age){
  const [,,style,w]=plots[i],[,,sw,sh]=homes[style];
  const p=r(clamp((age-.72)*2.2)*clamp((3.05-age)*1.8));
  if(!p)return '';
  return `<g opacity="${p}" transform="translate(${-w/2} ${-w*sh/(2*sw)}) scale(${w/100})">
   ${use(k+'roof'+style+'foundation')}
   <path d="M33 40h5m9 3h6m-5 10h5m17 1h4m-43-6h4m29 11h4m-49-7h4" fill="none" stroke="#a46646" stroke-width="2.1" opacity=".8"/>
   <g transform="translate(9 63) rotate(12)" opacity="${r(clamp(age-.25))}">
    <path d="M0 0H19V6H0Z" fill="#85533a"/><path d="M0 1H18M0 4H18" stroke="#cb9063" stroke-width="1.4"/></g></g>`;
 }

 function replacement(k,i,j,age){
  const [,,,size,,styles]=plots[i],style=styles[j],pair=styles.length===2;
  const x=pair?(j?54:-54):0,y=pair?(j?13:-13):0;
  const w=pair?(style===5?103:91):Math.min(144,size*.84);
  const h=w*homes[style][3]/homes[style][2];
  const progress=clamp(1+(age-finishAt(j))/1.56);
  if(progress<=0)return '';
  const moved=`translate(${x} ${y})`;
  const house=piece(k,style,w);
  const floorShadow=shadow(k,w,true);
  if(progress>=1)return `<g data-house="new" data-home-id="new-${i}-${j}" transform="${moved}">${floorShadow}${house}</g>`;
  const id=k+'rise'+i+'_'+j;
  // Build from the footprint upward. The final terrace and rooftop details
  // are uncovered only when the floor plates and columns reach full height.
  const high=r(h*clamp(progress*1.15)),z=r(h/2-high),x0=-w*.42;
  let frame='';
  const top=r(Math.min(h,h*progress*1.45));
  for(let n=0;n<5;n++)frame+=`<path d="M${r(x0+n*w*.21)} ${r(h/2)}v-${top}"/>`;
  for(let q=0;q<top;q+=h*.24)frame+=`<path d="M${r(x0)} ${r(h/2-q)}h${r(w*.84)}l${r(-w*.21)} -${r(Math.min(h*.24,top-q))}"/>`;
  return `<g data-work="construction" transform="${moved}">
   <g opacity="${r(progress)}">${floorShadow}</g>
   <clipPath id="${id}"><rect x="${-w/2}" y="${z}" width="${w}" height="${high+.2}"/></clipPath>
   <g clip-path="url(#${id})">${house}</g>
   <g stroke="#7f633d" stroke-width="2" fill="none" opacity="${r(clamp((1-progress)*5))}">${frame}<path stroke="#e8be6a" stroke-width="4" d="M${r(x0-4)} ${r(h/2-top)}h${r(.84*w+8)}"/></g></g>`;
 }
 function lot(k,i,t){
  const age=elapsed(t,i),p=plots[i];
  if(age<=-wearSpan)return oldHouse(k,i);
  if(age<0)return aged(k,i,age);
  const w=p[3];
  const soil=age<cycle?`<ellipse cy="17" rx="${r(w*.60)}" ry="${r(w*.29)}" fill="url(#${k}soil)" opacity="${r(clamp((age-.68)*.8)*clamp((cycle-age)*.64)*.58)}"/>`:'';
  return soil+foundation(k,i,age)+(age<removeAt?aged(k,i,age):'')+p[5].map((_,j)=>replacement(k,i,j,age)).join('');
 }
 function map(k,t,stage){
  const buildings=plots.map(([x,y],i)=>`<g data-plot="${i}" transform="translate(${x} ${y})">${lot(k,i,t)}</g>`).join('');
  const alt=stage==='today'?'Three red-roofed houses stand among newer buildings, paved roads and courtyards.':stage==='past'?'Twenty houses with red roofs are scattered among fields, trees and dirt tracks.':'Fields give way to paved lanes and courtyards on the same 20 plots. Roofs weather and lose tiles before the houses come down and new buildings take their place.';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" data-map-id="${k}" viewBox="0 0 1774 887" role="img" aria-label="${alt}">${defs(k)}<image width="1774" height="887" xlink:href="${land}"/>${landscape(k,t)}${buildings}</svg>`;
 }
 const title='The three red roofs';
 const question='A resident points to the three red roofs. “Those houses are 100 years old. They don’t build them like that anymore.”';
 const vote='Does this view show that houses built a century ago generally lasted longer than newer ones?';
 const choices=['Yes','No','Unsure'];
 const buttons=['Go back to 1926','Watch the neighbourhood change','Next exercise'];
 const visual=stage=>({kind:'street',view:'aerial',stage});
 const frames=[
  {title:'The same neighbourhood in 1926',text:'All 20 houses were built in 1926. Can you spot the three that you saw in the first view?',showOnDashboard:true,visual:visual('past')},
  {title:'A century of change',text:'',showOnDashboard:true,visual:visual('change')}
 ];
 function render(v,motion=true){
  const stage=v.stage==='past'?'past':v.stage==='change'?'change':'today';
  const moving=stage==='change',t=stage==='past'||moving&&motion?0:duration;
  const c=census(t),k='aero'+(++serial)+'_';
  const meter=stage==='today'?'<span class="ae-tag">Aerial view</span>':
   `<span class="ae-old"><b data-left>${c.left}</b> Original houses</span><span><b data-lost>${c.lost}</b> Demolished</span><span><b data-built>${c.built}</b> New buildings</span>`;
  const controls=moving?`<div class="street-transport">
   <button type="button" data-toggle-street>${motion?'Pause':'Replay'}</button>
   <input aria-label="Neighbourhood timeline from 1926 to 2026" type="range" min="0" max="${duration*100}" step="1" value="${t*100}" aria-valuetext="${c.year}">
   <button type="button" data-end-street>Show 2026</button></div>
   <div class="street-conclusion" ${motion?'hidden':''}><strong>Survivorship bias</strong> Only 3 of the 20 original houses are still standing (15%). Judging the whole generation by those three leaves out the 17 that were demolished.</div>
   <p class="street-context" ${motion?'hidden':''}>A house may have been demolished to make way for a new building, even if it was still in good condition. To fairly compare the durability of older and newer houses, we need to know how long each house stood and why it was demolished.</p>`:'';
  return `<div class="street-demo ae-demo" data-aerial-stage="${stage}" data-street-stage="${stage}" data-street-autoplay="${moving&&motion?'yes':'no'}"><div class="ae-bar"><strong data-year>${c.year}</strong>${meter}</div><div class="street-window">${map(k,t,stage)}</div>${controls}</div>`;
 }
 function attach(box){
  const svg=box.querySelector('svg'),k=svg.dataset.mapId;
  const nodes=Array.from(svg.querySelectorAll('[data-plot]'));
  const last=[];
  const layers=Array.from(svg.querySelectorAll('[data-land-key]'));
  const labels=['year','left','lost','built'].map(key=>[key,box.querySelector('[data-'+key+']')]);
  return (t,previous)=>{
   for(let i=0;i<nodes.length;i++){
    const prev=elapsed(previous,i),now=elapsed(t,i);
    if((prev<=-wearSpan&&now<=-wearSpan)||(prev>=cycle&&now>=cycle))continue;
    const content=lot(k,i,t);
    if(last[i]!==content){nodes[i].innerHTML=content;last[i]=content;}
   }
   const opacity=levels(t);
   for(const node of layers){
    const value=opacity[node.dataset.landKey];
    if(node.getAttribute?.('opacity')!==String(value))node.setAttribute('opacity',value);
   }
   const c=census(t);
   for(const [key,node] of labels)if(node.textContent!==String(c[key]))node.textContent=c[key];
   return c.year+', '+c.left+' original houses, '+c.lost+' demolished, '+c.built+' new buildings';
  };
 }
 return {title,question,vote,choices,buttons,visual,frames,render,attach,duration,census,map};
})();
