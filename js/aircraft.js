import {aircraftImage} from './aircraft-art.js';

const zones = [
  {id:'A', name:'Engines and cockpit', color:'#007468', dash:'none',
    boxes:[[144,55,44,124],[220,6,59,59],[312,55,44,124]],
    marks:[[167,109]]},
  {id:'B', name:'Wings', color:'#34559c', dash:'9 4',
    boxes:[[4,99,136,62],[360,99,136,62]],
    marks:[[23,131],[40,124],[52,138],[65,120],[77,132],[95,118],[105,143],[120,128],[132,151],
           [367,121],[378,141],[390,126],[400,147],[412,118],[423,136],[442,124],[459,138],[478,132]]},
  {id:'C', name:'Tail', color:'#80518a', dash:'2 3',
    boxes:[[137,271,225,54]],
    marks:[[152,301],[167,294],[183,307],[201,290],[221,305],[275,296],[291,308],[309,292],[328,305],[346,299]]}
];

function outlines(zone){
  return zone.boxes.map(([x,y,w,h]) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="${zone.color}" stroke-width="2.3" stroke-dasharray="${zone.dash}"/>`
  ).join('');
}

const aircraftChoices = zones.map(zone => zone.id+' · '+zone.name);

function aircraftAlt(reveal=false){
  return 'Inspection record for returned aircraft. Damage marks in zones A (engines and cockpit), B (wings) and C (tail) total '+
    zones.map(zone => zone.marks.length).join(', ')+', respectively.' + (reveal?' For planes that did not return, damage in all three zones is unknown.':'');
}

function badge(x,y,letter){
  return `<g transform="translate(${x} ${y})">
    <rect x="-12" y="-12" width="24" height="24" rx="5" fill="#152d3a" stroke="white" stroke-width="1.4"/>
    <text y="6" fill="white" font-size="17" font-weight="750" text-anchor="middle">${letter}</text>
  </g>`;
}

function aircraftScene(reveal=false){
  const overlay = zones.map((zone,index) => {
    const dots = zone.marks.map(([x,y]) =>
      `<circle data-mark="${zone.id}" cx="${x}" cy="${y}" r="4.7" fill="#b31b26" stroke="white" stroke-width="2"/>`
    ).join('');
    const keyX = [7,238,370][index];
    const width = [225,126,123][index];
    const keyLabel = reveal ? zone.name+' · '+zone.marks.length : zone.name;
    return `<g data-zone="${zone.id}">${outlines(zone)}${dots}
      <rect x="${keyX}" y="339" width="${width}" height="34" rx="5" fill="#fff" stroke="${zone.color}" stroke-width="2.3" stroke-dasharray="${zone.dash}"/>
      ${badge(keyX+27,356,zone.id)}
      <text x="${keyX+42}" y="362" font-size="${reveal?14:16}" font-weight="650">${keyLabel}</text>
    </g>`;
  }).join('');
  const missing = reveal ? `<g transform="translate(12 408)" font-family="system-ui,sans-serif" fill="#233c48">
    <rect width="476" height="67" rx="7" fill="#edf1f2" stroke="#647b85" stroke-dasharray="6 3"/>
    <text x="15" y="25" font-size="18" font-weight="700">Planes that did not return</text>
    <text x="15" y="50" font-size="16">Engines and cockpit ?</text><text x="219" y="50" font-size="16">Wings ?</text><text x="374" y="50" font-size="16">Tail ?</text>
  </g>` : '';
  return `<rect width="500" height="${reveal?485:405}" fill="#ffffff"/>
    <image x="0" y="0" width="500" height="333.33" xlink:href="${aircraftImage}"/>
    <g font-family="system-ui,sans-serif" fill="#152d3a">${overlay}
      <circle cx="22" cy="389" r="4.7" fill="#b31b26" stroke="white" stroke-width="2"/>
      <text x="37" y="395" font-size="16">Each dot is a mark on a returned plane</text>
    </g>${missing}`;
}

// Fictional counts for the second reveal. Both panels contain 29 marks.
const hypotheticalMarks = [
  [
    [166,66],[156,84],[175,89],[162,103],[177,115],[155,121],[169,132],[159,146],[169,161],
    [250,15],[239,28],[261,28],[250,40],[235,48],[265,49],[250,56],
    [331,67],[341,82],[323,91],[336,102],[322,114],[343,119],[331,129],[339,145],[330,160]
  ],
  [[119,131],[410,128]],
  [[191,306],[316,308]]
];

function missingAircraftComparison(){
  const groups = [
    {x:6, label:'Returned planes', records:zones.map(zone=>zone.marks)},
    {x:254, label:'Missing planes', records:hypotheticalMarks}
  ];
  const panels = groups.map(({x,label,records})=>{
    const dots = records.flatMap((marks,i)=>marks.map(([cx,cy])=>
      `<circle data-mark="${zones[i].id}" cx="${cx}" cy="${cy}" r="5" fill="#b31b26" stroke="white" stroke-width="1.3"/>`
    )).join('');
    return `<g transform="translate(${x} 48)">
      <rect width="240" height="195" rx="8" fill="#ffffff" stroke="#bec7c8"/>
      <text x="120" y="25" text-anchor="middle" font-size="19" font-weight="700">${label}</text>
      <g transform="translate(3 33) scale(.468)">
        <image width="500" height="333.33" xlink:href="${aircraftImage}"/>${zones.map(outlines).join('')}${dots}
      </g>
    </g>`;
  }).join('');
  const columns = zones.map((zone,i)=>{
    const x=[260,390,463][i], observed=zone.marks.length, missing=hypotheticalMarks[i].length;
    return `<g text-anchor="middle"><text x="${x}" y="276" font-size="15" font-weight="700">${zone.name}</text>
      <text x="${x}" y="304">${observed}</text><text x="${x}" y="331">${missing}</text>
      <text x="${x}" y="363" font-weight="700">${observed+missing}</text></g>`;
  }).join('');
  return `<g font-family="system-ui,sans-serif" fill="#173648">
    <rect width="500" height="378" fill="#ffffff"/>
    <text x="250" y="30" text-anchor="middle" font-size="22" font-weight="700">One simulated damage pattern</text>
    ${panels}<g font-size="17">
    <rect x="7" y="340" width="486" height="34" rx="5" fill="#deebe7"/>
    <text x="17" y="276" font-weight="700">Damage marks</text>
    <text x="17" y="304">Returned planes</text><text x="17" y="331">Missing planes</text>
    <text x="17" y="363" font-weight="700">All planes</text>${columns}</g></g>`;
}

const comparisonAlt = 'Simulated comparison. In engines and cockpit, wings, and tail order, returned planes have '+
  zones.map(z=>z.marks.length).join(', ')+ ' marks. In this example the missing planes have '+
  hypotheticalMarks.map(m=>m.length).join(', ')+'. The totals are '+
  zones.map((z,i)=>z.marks.length+hypotheticalMarks[i].length).join(', ')+'.';

export {aircraftChoices,aircraftAlt,aircraftScene,missingAircraftComparison,comparisonAlt};
