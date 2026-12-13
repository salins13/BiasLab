import {gliderImage} from './aircraft-art.js';

const zones = [
  {id:'A', name:'Wings', badges:[[68,113],[432,113]],
    marks:[[31,114],[108,106],[145,126],[193,112],[307,125],[353,105],[389,122],[467,114]]},
  {id:'B', name:'Body', badges:[[250,92]],
    marks:[[248,125],[253,163],[247,203]]},
  {id:'C', name:'Tail', badges:[[160,302],[340,302]],
    marks:[[208,300],[293,305]]}
];

export const aircraftChoices = zones.map(zone => zone.id+' · '+zone.name);

export function aircraftAlt(reveal=false){
  return 'Inspection record for returned aircraft. Damage marks on the wings, body and tail total '+
    zones.map(zone => zone.marks.length).join(', ')+', respectively.' + (reveal?' For planes that did not return, damage in all three zones is unknown.':'');
}

function badge(x,y,letter){
  return `<g transform="translate(${x} ${y})">
    <rect x="-12" y="-12" width="24" height="24" rx="5" fill="#152d3a" stroke="white" stroke-width="1.4"/>
    <text y="6" fill="white" font-size="17" font-weight="750" text-anchor="middle">${letter}</text>
  </g>`;
}

export function aircraftScene(reveal=false){
  const overlay = zones.map((zone,index) => {
    const letters = zone.badges.map(([x,y]) => badge(x,y,zone.id)).join('');
    const dots = zone.marks.map(([x,y]) =>
      `<circle data-mark="${zone.id}" cx="${x}" cy="${y}" r="5.5" fill="#b31b26" stroke="white" stroke-width="2"/>`
    ).join('');
    const keyX = 12+index*162;
    const keyLabel = reveal ? zone.name+' · '+zone.marks.length : zone.name;
    return `<g data-zone="${zone.id}">${letters}${dots}
      <rect x="${keyX}" y="339" width="151" height="34" rx="6" fill="#fff" stroke="#c8c6bd"/>
      ${badge(keyX+27,356,zone.id)}
      <text x="${keyX+46}" y="363" font-size="19" font-weight="650">${keyLabel}</text>
    </g>`;
  }).join('');
  const missing = reveal ? `<g transform="translate(12 408)" font-family="system-ui,sans-serif" fill="#233c48">
    <rect width="476" height="67" rx="7" fill="#edf1f2" stroke="#647b85" stroke-dasharray="6 3"/>
    <text x="15" y="25" font-size="18" font-weight="700">Planes that did not return</text>
    <text x="15" y="50" font-size="16">Wings ?</text><text x="145" y="50" font-size="16">Body ?</text><text x="265" y="50" font-size="16">Tail ?</text>
  </g>` : '';
  return `<rect width="500" height="${reveal?485:405}" fill="#ffffff"/>
    <image x="0" y="0" width="500" height="333.33" xlink:href="${gliderImage}"/>
    <g font-family="system-ui,sans-serif" fill="#152d3a">${overlay}
      <circle cx="22" cy="389" r="5.5" fill="#b31b26" stroke="white" stroke-width="2"/>
      <text x="37" y="395" font-size="16">Each dot is a mark on a returned plane</text>
    </g>${missing}`;
}

// Invented missing records for the second teaching reveal.
const hypotheticalMarks = [
  [[123,124]],
  [[247,129],[252,187]],
  [[147,300],[169,306],[192,295],[216,307],[280,296],[303,307],[327,295],[351,304]]
];

export function missingAircraftComparison(){
  const groups = [
    {x:6, label:'Returned planes', records:zones.map(zone=>zone.marks)},
    {x:254, label:'Missing planes', records:hypotheticalMarks}
  ];
  const panels = groups.map(({x,label,records})=>{
    const dots = records.flatMap((marks,i)=>marks.map(([cx,cy])=>
      `<circle data-mark="${zones[i].id}" cx="${cx}" cy="${cy}" r="8" fill="#b31b26" stroke="white" stroke-width="3"/>`
    )).join('');
    return `<g transform="translate(${x} 48)">
      <rect width="240" height="195" rx="8" fill="#ffffff" stroke="#bec7c8"/>
      <text x="120" y="25" text-anchor="middle" font-size="19" font-weight="700">${label}</text>
      <g transform="translate(3 33) scale(.468)">
        <image width="500" height="333.33" xlink:href="${gliderImage}"/>${dots}
      </g>
    </g>`;
  }).join('');
  const columns = zones.map((zone,i)=>{
    const x=267+i*89, observed=zone.marks.length, missing=hypotheticalMarks[i].length;
    return `<g text-anchor="middle"><text x="${x}" y="276" font-weight="700">${zone.name}</text>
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

export const comparisonAlt = 'Simulated comparison. In wings, body and tail order, returned planes have '+
  zones.map(z=>z.marks.length).join(', ')+ ' marks. In this example the missing planes have '+
  hypotheticalMarks.map(m=>m.length).join(', ')+'. The totals are '+
  zones.map((z,i)=>z.marks.length+hypotheticalMarks[i].length).join(', ')+'.';
