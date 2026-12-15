// A10B. Only the presenter changes the comparison. The projector draws it
// from the same fictional crash register, without sending markup to the room.
import {legStats,helmetComparison} from './helmets.js';

const available=v=>v?.kind==='helmets'&&v.stage===4&&!v.equal;
const modeOf=v=>v.dag==='adm'?'adm':v.dag==='adjust'||v.dag==='weights'?'adjust':'all';

export function helmetControls(v){
 if(!available(v))return [];
 const mode=modeOf(v),weights=v.dag==='weights';
 const options=[
  ['dagAll','All riders','all'],
  ['dagAdmitted','Admitted riders only','adm'],
  ['dagAdjust','Adjust for admission','adjust']
 ];
 if(mode==='adjust')options.push(['dagWeights',weights?'Hide standardisation':'Show standardisation',weights?'adjust':'weights']);
 return options.map(([id,label,value])=>({id,label,value,selected:id==='dagWeights'?weights:mode===value}));
}

const icons=[
 '<path d="M9 40c1-7 6-9 11-10a9 9 0 0 1-5-7l-2-4C10 10 16 4 24 4c9 0 13 6 13 14l4 6-4 1-1 7h-7l2 8M13 18c2-2 5-3 7 1l2-5c4-1 9-1 12-6M31 19h1"/>',
 '<path d="M9 40c1-7 6-9 11-10a9 9 0 0 1-5-7l-2-4C10 10 16 4 24 4c9 0 13 6 13 14l4 6-4 1-1 7h-7l2 8M31 19h1"/><path d="M24 10l-1 5 5 1-5 6M7 7l3 3M4 15h4M14 1l1 4" stroke="#b04124" stroke-width="3"/>',
 '<path d="M2 41h44M12 41V5h24v36M12 16H4v25M36 16h8v25M20 41V30h8v11M24 11v11M18.5 16.5h11" />',
 '<path d="M14 3l1 10c1 6-3 9-1 16l1 11c0 2 1 3 3 3h20q3-4-2-6l-10-5 2-12c1-3 1-6 0-10l-1-7M16 35l6 1 4-4"/><path d="M32 14l5-4M33 19l6 1M32 24l5 5" stroke="#b04124" stroke-width="3"/>'
];
const labels=['No helmet use','Serious head injury','Hospital admission','Leg injury'];
function node(index){
 const icon='<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round">'+icons[index]+'</svg>';
 return '<div class="hp-node">'+icon+'<span>'+labels[index]+'</span></div>';
}
function arrow(left=false){
 // The last arrow always points back into admission. The colour behind
 // the arrows indicates association, without changing causal direction.
 return '<div class="hp-edge">'+(left?'<span>if serious</span>':'')+
  '<svg viewBox="0 0 100 28" aria-hidden="true">'+
  '<path class="hp-arrow" fill="currentColor" d="'+(left?'M0 14L17 3v8h83v6H17v8Z':'M100 14L83 3v8H0v6h83v8Z')+'"/></svg></div>';
}
function trace(open){
 const shackle=open?'M27 22v-7a8 8 0 0 0-16 0v2':'M18 22v-5a6 6 0 0 1 12 0v5';
 return '<div class="hp-trace" aria-hidden="true"><div class="hp-lock">'+
  '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">'+
  '<circle cx="24" cy="24" r="22" stroke-width="2" fill="'+(open?'#ffedce':'#e0f4ee')+'"/>'+
  '<rect x="14" y="22" width="20" height="15" rx="3"/><path d="'+shackle+'M24 28v3"/></svg>'+
  '<strong>'+(open?'Non-causal path open':'Path blocked at the collider')+'</strong></div></div>';
}
export function helmetDAG(v){
 if(!available(v))return '';
 const mode=modeOf(v),open=mode!=='all';
 const description='No helmet use increases the risk of serious head injury. A serious head injury or a serious leg injury can lead to admission. '+
  (open?'Conditioning on admission opens a non-causal path between no helmet use and leg injury.':'The path is blocked at hospital admission.');
 const caption={
  all:'Hospital admission is a collider. Either serious injury can lead to admission.',
  adm:'Restricting the analysis to admitted riders opens the path through hospital admission.',
  adjust:'Comparing riders within each admission group opens the same non-causal path.'
 };
 return '<figure class="hp-dag" data-mode="'+mode+'"><div role="img" aria-label="'+description+'">'+
  '<div class="hp-chain">'+node(0)+arrow()+node(1)+arrow()+node(2)+arrow(true)+node(3)+'</div>'+
  trace(open)+'</div><figcaption>'+caption[mode]+'</figcaption></figure>';
}

const percent=n=>Number(n.toFixed(1))+'%';
const fraction=r=>r.injured+'/'+r.n;
function comparison(helmet){
 const all=legStats(helmet,false),adm=legStats(helmet,true);
 const injured=all.injured-adm.injured,n=all.n-adm.n;
 return {label:helmet?'With helmet':'No helmet',all,adm,other:{n,injured,percent:100*injured/n}};
}
const groups=[comparison(false),comparison(true)];
function stratified(weights){
 const row=(label,key)=>'<tr><th scope="row">'+label+'</th>'+groups.map(g=>{
  const r=g[key];
  return '<td>'+fraction(r)+' ('+percent(r.percent)+')</td>';
 }).join('')+'</tr>';
 const table='<table class="hp-strata"><thead><tr><th scope="col">Riders</th><th scope="col">No helmet</th><th scope="col">With helmet</th></tr></thead>'+
  '<tbody>'+row('Admitted','adm')+row('Not admitted','other')+'</tbody></table>';
 if(!weights)return table+'<p>Among admitted riders, leg injuries appear more common with helmets. Among those who were not admitted, the pattern reverses. Overall, both groups had 30%.</p>';
 const total=key=>groups[0][key].n+groups[1][key].n;
 const all=total('all'),adm=total('adm'),other=total('other');
 const calculations=groups.map(g=>{
  const result=(adm*g.adm.percent+other*g.other.percent)/all;
  return '<div><b>'+g.label+'</b> ('+adm+'/'+all+' × '+fraction(g.adm)+') + ('+other+'/'+all+' × '+fraction(g.other)+') = <strong>'+percent(result)+'</strong></div>';
 }).join('');
 return table+'<div class="hp-weights">Use the same admission mix for both groups.'+calculations+'</div>'+
  '<p>Before adjustment, both groups had 30% leg injuries.</p>';
}
export function helmetAnalysis(v){
 if(!available(v))return '';
 const mode=modeOf(v);
 if(mode==='adjust')return helmetComparison(v,'<h2>Leg injuries by admission status</h2>'+stratified(v.dag==='weights'));
 const admitted=mode==='adm';
 const title=admitted?'Leg injuries among 30 admitted riders':'Leg injuries among all 80 riders';
 const bars=groups.map(group=>{
  const r=group[mode];
  return '<div class="hp-rate"><b>'+group.label+'</b><span aria-hidden="true"><i style="width:'+r.percent+'%"></i></span>'+
   '<span>'+fraction(r)+'</span><strong>'+percent(r.percent)+'</strong></div>';
 }).join('');
 const text=admitted?'Each group has 8 admissions for leg injuries. Head injuries add 12 riders without helmets and 2 with helmets, changing the denominators to 20 and 10.':
  'Each group has 8 serious and 4 minor leg injuries. What happens if we count only riders admitted to hospital?';
 return helmetComparison(v,'<h2>'+title+'</h2>'+bars+'<p>'+text+'</p>');
}
