// Simulated five-year follow-up. Branches show observed groups, not event times.
export function medicationFlow(stage){
 const label=(x,y,t,size=17,bold=false,fill='#193a3b') =>
   `<text x="${x}" y="${y}" font-family="system-ui,sans-serif" font-size="${size}" font-weight="${bold?700:450}" fill="${fill}">${t}</text>`;
 const panel=(x,y,w,h,fill,stroke)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
 if(stage==='visit'){
   const report=panel(24,22,452,214,'#ffffff','#c2d4cf')+
     label(48,63,'Five-year follow-up survey',23,true)+
     '<path d="M48 82H452M48 149H452" stroke="#ccddd7"/>'+
     label(48,125,'Patients surveyed',21)+label(400,126,'60',29,true)+
     label(48,193,'Reported side effects',21)+label(416,194,'3',29,true);
   return {body:report,height:258,alt:'At the five-year follow-up, 3 of the 60 patients surveyed reported side effects.'};
 }
 const reasons=stage==='reasons';
 let body=label(12,30,'When treatment began',18,true)+label(252,30,'Five years later',18,true)+
   '<path d="M164 144h27q16 0 16-16V99q0-16 16-16h22m-81 61h27q16 0 16 16v53q0 16 16 16h22" fill="none" stroke="#66877d" stroke-width="3"/>'+
   panel(10,105,155,85,'#f0f4f2','#a7b9b3')+label(23,141,'100 patients',22,true)+label(23,167,'started treatment',15)+
   panel(245,49,245,101,'#e6f2eb','#73a58b')+label(260,81,'60 still taking it',22,true)+label(260,109,'3 reported side effects',16)+label(260,130,'at the five-year visit.',16)+
   panel(245,180,245,104,'#f9ecdf','#c69d75')+label(260,214,'40 had stopped',22,true);
 if(reasons)body+=label(260,242,'30 cited side effects.',15.5,true)+label(260,266,'10 gave other reasons.',15.5);
 else body+=label(260,242,'The clinic did not survey',15.5)+label(260,265,'these 40 patients.',15.5);
 return {body,height:300,alt:'100 patients started. At five years, 60 were still taking the medicine and 40 had stopped. Three of the 60 reported side effects at the visit.'+(reasons?' Of the 40, 30 stopped because of side effects and 10 for other reasons.':'')};
}
