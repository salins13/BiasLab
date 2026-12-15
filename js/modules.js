import {activitySurvey,smokingHistory,kioskInterview,coffeeStudy,factoryStudy} from './studies.js';
import {opening,closing} from './drinks.js';
import {aerial} from './aerial.js';
import {streetVote,streetChoices,streetQuestion,streetFrames,streetButtons} from './street.js';
import {helmetExercise} from './helmets.js';
import {followupExercise} from './followup.js';
import {samplingFrame} from './sampling.js';
import {netExercise} from './nets.js';
import {sleepTimes,firstUse} from './sleep.js';
import {hospitalTitle,hospitalExercise} from './hospital.js';
import {hotspotMap} from './hotspot.js';
import {aircraftChoices} from './aircraft.js';
import {collisionCues} from './collision.js';
import {SKIP,pct,fmt} from './core.js';
import {geography,hidden} from './visuals.js';
const q=(text,options,key='q')=>({key,text,type:'choice',options});
const num=(text,min,max)=>({key:'q',text,type:'number',min,max});
const p=(fields,extra={})=>({fields,...extra});
const yn=['Yes','No'];
const expertReadings={A:'Negative',B:'Positive'};
const rapidChoices=['Positive','Negative'];
const handwashingIntro='Sometimes people forget to wash their hands before a meal.';
const plus=['Yes','No','Not enough information'];
// Realtime Database rejects undefined values, including optional fields on a reveal.
const frame=(title,text,visual,table)=>({title,text,...(visual?{visual}:{}),...(table?{table}:{})});
const nh=(obs=[],cc=[])=>({obs,cc});
const card=(design,prevent,review,items,caveat)=>({design,prevent,review,items,caveat});
const geo=geography();
const map=(points,regions=false)=>({kind:'map',points,regions});
const table=(head,...rows)=>({head,rows});
const sample=(j)=>geo.filter(x=>x[3]===j);
const arm=['A','B'], four=['A','B','C','D'];
// Keep the original twelve drops in place and add three in the open areas.
function fabricSpots(count){
 const template=[[153,30],[311,55],[439,63],[33,88],[215,97],[130,130],[314,123],[58,153],[375,160],[257,185],[446,180],[346,218],[85,47],[161,216],[404,107]];
 if(count<=template.length)return template.slice(0,count);
 return hidden(1224,count,'blood').filter(t=>t[2]==='blood').map(([x,y])=>[x,Math.round(y*.94)]);
}
const quizStart=3;
export const quizReward=1,quizPenalty=2;
const riskInterpretation='The estimated risk was 25% lower, but the interval includes no difference.';
const quiz=[
 q('Researchers select people with and without a disease, then ask about past exposure. Which measure would they usually report for the link between exposure and disease?',['Risk difference','Incidence proportion','Odds ratio','Prevalence ratio']),
 q('A cohort study reports an adjusted risk ratio of 0.75 (95% CI 0.55–1.02) for illness in the exposed group compared with the unexposed group. Which interpretation is most accurate?',[
  'The estimated risk was 25% lower, and the interval rules out equal risks.',
  riskInterpretation,
  'The estimated risk was 75% lower, but the interval includes no difference.',
  'The interval shows that the two groups had equal risks.'
 ]),
 q('A cohort study records whether each person became ill. Which method directly estimates a risk ratio while accounting for differences such as age?',['Modified Poisson with robust standard errors','Ordinary logistic regression by exponentiating the exposure coefficient','Cox regression without time data','Multinomial logistic regression'])
], key=['Odds ratio',riskInterpretation,'Modified Poisson with robust standard errors'];
const quizExplanations=[
 'This is a case-control study. Researchers compare the odds of past exposure in cases with the odds in controls. The measure is the odds ratio.',
 'An adjusted risk ratio of 0.75 suggests a 25% lower risk. The 95% confidence interval includes 1, so the data are also compatible with no difference in risk.',
 'Modified Poisson regression uses a log link to estimate adjusted risk ratios. Robust standard errors account for the binary outcome.'
];
export const quizPoints=n=>(n<0?'−':'')+Math.abs(n)+(Math.abs(n)===1?' point':' points');
function quizMark(s,score,answer){
 const correct=answer.q===key[s];
 return {score:score+(correct?quizReward:-quizPenalty),correct,explanation:quizExplanations[s]};
}
export function quizReview(packet,answer){
 const {level,history=[]}=packet.quiz;
 if(answer!==SKIP&&level!==quiz.length)return null;
 const responses=answer===SKIP?history:[...history,answer.q];
 let score=quizStart;
 const items=responses.map((q,i)=>{
  const mark=quizMark(i,score,{q});
  score=mark.score;
  return {answer:q,correct:mark.correct,explanation:mark.explanation};
 });
 return {score,items};
}
export function quizFeedback(packet,answer,standalone=false){
 const {level,score,previous}=packet.quiz;
 if(answer===SKIP)return 'You kept '+quizPoints(score)+'.'+(previous?' '+previous.explanation:'')+(standalone?'':' Wait for the next activity.');
 const mark=quizMark(level-1,score,answer);
 return (mark.correct?'Correct! ':'Incorrect. ')+(level===quiz.length
  ?'You finished with '+quizPoints(mark.score)+'. '+mark.explanation
  :'You have '+quizPoints(mark.score)+'. You can continue to Level '+(level+1)+' or stop and review the explanation.');
}
function quizPrompt({s,own}){
 const history=[];
 let score=quizStart,previous;
 for(let i=0;i<s;i++){
  const answer=own[i];
  if(!quiz[i].options.includes(answer?.q)||(answer.stay&&answer.stay!=='Continue'))return null;
  previous=quizMark(i,score,answer);
  history.push(answer.q);
  score=previous.score;
 }
 return p([quiz[s]],{
  quiz:{level:s+1,score,...(previous?{previous,history}:{})}
 });
}
export const choiceLabels={A:'Group A',B:'Group B',C:'Group C',D:'Group D',All:'All respondents'};
export const references={
 nhlbi:['NHLBI. Study Quality Assessment Tools','https://www.nhlbi.nih.gov/health-topics/study-quality-assessment-tools'],
 loftus:['Loftus & Palmer (1974), Reconstruction of automobile destruction','https://doi.org/10.1016/S0022-5371(74)80011-3'],
 kirk:['Kirk et al. (2009), Modulation of aesthetic value by semantic context','https://pubmed.ncbi.nlm.nih.gov/19010423/'],
 malouff:['Malouff, Emmerton & Schutte (2013), The Risk of a Halo Bias as a Reason to Keep Students Anonymous During Grading','https://doi.org/10.1177/0098628313487425']
};
export const itemNotes={
 obs:{2:'Define study population',3:'Participation among eligible people',4:'Comparable source populations and uniform eligibility',6:'Exposure measured before outcome',7:'Adequate timeframe',8:'Exposure levels',9:'Valid and consistent exposure measurement',10:'Repeated exposure assessment',11:'Valid and consistent outcome measurement',12:'Outcome assessor blinding',13:'Loss to follow-up',14:'Key confounder measurement and adjustment'},
 cc:{2:'Define source population',4:'Controls from the source population and timeframe that gave rise to cases',5:'Valid and consistent case/control identification',6:'Clear case and control definitions',7:'Random selection of eligible cases/controls if sampled',8:'Concurrent controls',9:'Exposure precedes onset',10:'Valid and consistent exposure measurement',11:'Exposure assessor blinded to case status',12:'Confounding adjustment and accounting for matching'}
};
export const modules={
B6:opening,
A1:{title:'Geographical sampling',questionTitle:'Estimate the disease prevalence',arms:arm,kind:'numeric',revealLabel:'Show full map and results',frames:[
 {...frame('The whole population','Each group saw just one neighbourhood. Sample A gives 45% and Sample B gives 5%. Across all four neighbourhoods, 18 of 80 people have the disease (22.5%). How could both groups count correctly and still miss the population percentage?',map(geo,true),table(['Area','People with disease','Percentage'],['Sample A','9 of 20','45%'],['Sample B','1 of 20','5%'],['Whole population','18 of 80','22.5%'])),showOnDashboard:true},
 samplingFrame(geo)
 ],prompt:({a})=>p([
  {...num('Based on your survey findings, what would you estimate the prevalence of the disease to be in the entire study area?',0,100),
   hint:'Enter your estimate as a percentage.'}
 ],{
  caption:'You are conducting a community-based survey to estimate the prevalence of a disease in a large geographical area. Your field team has visited 20 households and assessed one individual from each household.\n\nThe map below shows your survey findings. Each dot represents one participant.',
  visual:map(sample(a==='A'?0:3))
 }),
 card:card('Cross-sectional prevalence surveys','Define the target population and use a sampling frame covering all regions.','Compare the frame with the target. Look for cluster selection, weights and geographical exclusions.',nh([2,4],[2,4,7]),'Transportability and sampling bias are not the same as inaccurate measurement.')},
A2:{title:'Learning Systematic Reviews',showVotesOnClose:true,revealLabel:'Reveal infographic',frames:[
 {...frame('Who was available to answer?','The people who answered chose to attend this workshop. How might researchers who did not attend have answered the same question?',{kind:'workshopSample'}),showOnDashboard:true}],
 prompt:()=>p([q('Do you think attending a workshop is a useful way to learn how to conduct a systematic review?',yn)]),
 presenterNote:'Volunteer bias can arise before the poll opens. Even if every attendee voted, whose views would still be missing?',
 card:card('Cross-sectional surveys and volunteer cohorts','Sample the target community and report uptake.','Look for the recruitment channel, denominator and evidence that volunteers differ from nonvolunteers.',nh([2,3,4]),'Volunteer selection need not bias every estimand.')},
A11:activitySurvey,
A3:{title:'Returned aircraft',questionTitle:'Assessing Aircraft Damage',frames:[
 {...frame('Which planes influenced your choice?','Every dot came from a plane that made it back. If the location of damage affected the chance of returning, some damage patterns would be missing from the inspection records. Would that change your choice?',{kind:'aircraft',reveal:true}),showOnDashboard:true},
 {...frame('What if we had the missing records?','In this hypothetical example, adding the missing records changes the pattern. The first picture showed only survivors. How did relying on that group shape your decision?',{kind:'missingAircraft'}),showOnDashboard:true}],
 prompt:()=>p([q('If you could reinforce just one zone before the next flight, which would you choose?',aircraftChoices)],{caption:'As planes return to the airfield from a mission over a war zone, inspectors check each one for damage. They plot their findings on a single diagram, using one red dot for each mark. The rectangles outline the three zones.',visual:{kind:'aircraft'}}),
 card:card('Prevalent cohorts and other studies restricted to survivors','Define time zero and include eligible units regardless of later survival.','Look for who had to survive to be observed and whether that affects the estimate.',nh([2,4,13]),'The diagram alone does not establish hit probabilities or optimal armour placement.')},
A4:{title:'Motorcycle lifespan',questionTitle:'Which Motorcycle Will Last Longer?',frames:[frame('The scrapyard is missing','This 1980 cruiser is still on the road. The cruisers that wore out and went to the scrapyard are missing from the picture. To compare lifespans fairly, we would need to follow both groups from when they were new and include the bikes that wore out early.',{kind:'motor',reveal:true})],
 prompt:()=>p([q('If both motorcycles were brand new, which would you expect to last longer with daily use?',['1980 cruiser','2025 sports bike'])],{visual:{kind:'motor'}}),
 card:card('Retrospective cohorts','Track all models from a common starting point.','Ask whether the cohort includes discarded or failed units and whether follow-up is comparable.',nh([2,4,13]),'Typical lifespan depends on how long motorcycles across each generation stayed in use.')},
A5:{title:'House lifespan',questionTitle:'Built to Last?',kind:'street',frames:streetFrames,revealLabel:streetButtons[0],
 prompt:()=>p([q(streetVote,[...streetChoices,'Cannot tell from these examples'])],{caption:streetQuestion,visual:{kind:'street',stage:'today'}}),
 card:card('Retrospective cohorts','Include buildings identified from historical construction records, not only current inventories.','Look for exclusions caused by demolition, collapse, redevelopment or missing records.',nh([2,4,13]),'Maintenance and redevelopment can influence survival independently of initial quality.')},
A5B:{title:aerial.title,questionTitle:'The Three Red Roofs',kind:'street',frames:aerial.frames,revealLabel:aerial.buttons[0],animationLabel:aerial.buttons[1],
 prompt:()=>p([q(aerial.vote,aerial.choices)],{caption:aerial.question,visual:aerial.visual('today')}),
 card:card('Retrospective cohorts','Follow all 20 houses from 1926, including those since demolished.','Ask whether the study could have included a building that disappeared before the survey.',nh([2,4,13]),'The newer buildings have had less time to fail. Demolition may reflect redevelopment, so these counts alone cannot establish durability.')},
A6:{title:'Medication tolerance',questionTitle:'Five Years After Starting Treatment',revealLabel:'Show who was surveyed',frames:[
 {...frame('Who answered the survey?','Of the 100 patients who started treatment, the clinic surveyed only the 60 who were still taking the medicine five years later. Why might the other 40 have stopped?',{kind:'medication',stage:'followup'}),showOnDashboard:true},
 {...frame('Why did patients stop?','Of the 40 patients who stopped, 30 did so because of side effects. The survey missed all 30, so the three reports at the five-year visit give an incomplete picture of how patients tolerated the medicine.',{kind:'medication',stage:'reasons'}),showOnDashboard:true}],
 prompt:()=>p([q('What can you say about the medicine side effects?', ['Most tolerated it well','Most had side effects','Too little information to tell'])],{caption:'A clinic surveyed 60 patients about side effects five years after they started a medicine.',visual:{kind:'medication',stage:'visit'}}),
 card:card('Observational pharmacoepidemiology','Use an appropriate new-user design with a defined time zero and follow adverse effects after discontinuation as appropriate to the estimand.','Look for inclusion of incident versus prevalent users and reasons for stopping.',nh([2,4,6,13]),'Discontinuation may depend on other factors, not just adverse effects.')},
A7:{title:'The methodology challenge',quizVersion:'case-control-ci',startingScore:quizStart,stages:3,kind:'quiz',key,revealLabel:'Show first answers from finishers',frames:[
 frame('How did the finishers do at the start?','These are the first answers from people who completed all three levels. How well do they represent everyone who started?'),
 frame('Who stayed in the challenge?','Look back at the first question. How often did people who finished all three questions get it right, compared with those who stopped earlier? A difference would suggest that those who finished were already different at the start.')],
 prompt:quizPrompt,
 presenterNote:'Participants see their own scores. Only group results appear on the projector. Participants move through the levels at their own pace. Keep this dashboard open and connected until everyone has finished or stopped. Compare Level 1 accuracy across groups. Confidence and willingness to risk points may both affect who stays. If the percentages are similar, ask whether losing participants always biases the estimate. A8 shows how missing outcomes can reverse a comparison.',
 card:card('Cohorts and longitudinal surveys','Preserve follow-up and compare baseline predictors in retained and lost participants.','Inspect missingness by group and baseline prognosis, and assess sensitivity analyses.',nh([13]),'A small live sample cannot establish a population retention effect.')},
A8:{...followupExercise,
 card:card('Longitudinal cohorts','Follow up all participants and prespecify analysis and sensitivity analyses for missing outcomes.','Check proportions and reasons for loss by group, outcome tracing and missing-data assumptions.',nh([11,13]),'Do not assume missing outcomes are all unfavourable in real studies.')},
A10B:{...helmetExercise,questionTitle:'Helmets and Leg Injuries',
 card:card('Hospital-based injury studies','Include riders who were not admitted. Link hospital data to a crash register that covers all riders in the study population.','Could helmet use and injury type both influence which riders entered the hospital sample?',nh([2,4],[2,4,5]),'The numbers are simulated. They cannot establish what helmets do to injury risk in real crashes.')},
B1:{title:'Estimating speed',questionTitle:'Estimating Vehicle Speed',arms:arm,kind:'numeric',
 frames:[{...frame('Same speed, different cues','The yellow and blue cars moved at the same speed in both versions. How might the wording and the star at impact have influenced your estimate? Did you use the 30 or 60 km/h speed limit as a starting point?',{kind:'collisionPair'}),showOnDashboard:true}],
 prompt:({a})=>p([num('How fast were the yellow and blue cars travelling when they '+collisionCues[a].wording+' each other? Enter your best estimate in kilometres per hour.',0,300)],{visual:{kind:'cars',showStar:a==='B'}}),
 ref:'loftus',card:card('Interview-based observational studies','Use the same neutral wording and visuals for everyone. Avoid suggesting a number before asking for an estimate.','Did interviewers use leading questions or provide different numerical cues across groups?',nh([9,11],[10]),'The wording can suggest how severe the collision was (leading question bias). The sign can pull estimates towards 30 or 60 km/h (anchoring bias). The wording, sign and star changed together, so we cannot separate their effects.')},
B2:{title:'Grading student work',questionTitle:'You’re the Examiner',arms:arm,kind:'numeric',
 frames:[frame('Expectation bias in grading','Group A was told a second-year MD Community Medicine (PSM) student wrote the answer. Group B was told a second-year MBBS student wrote it. Both groups graded exactly the same answer using the same marking guide.\n\nWould you give both students full credit for “we do not know which came first”? Or would you expect one of them to add that back pain itself could reduce physical activity?\n\nIf our expectations about a student’s level of training change the mark we give the same answer, that is a form of observer bias.')],
 prompt:({a})=>p([num('How many marks would you award this answer out of 10?',0,10)],{caption:[
  'A second-year '+(a==='A'?'MD Community Medicine (PSM)':'MBBS')+' student wrote this answer in a common research methodology exam.',
  'Exam question\nA cross-sectional study found that people with back pain were less physically active than those without back pain. Can we conclude that physical inactivity caused their back pain? Why?',
  'Student’s answer\n“No, because we do not know which came first.”',
  'Marking guide\n0–3   Incorrect or inadequate answer\n4–7   Partially correct answer\n8–10   Correct and well-explained answer'
 ].join('\n\n')}),
 card:card('Studies with subjective outcome assessment','Hide the student’s level of training and agree on examples for each score band before grading. In research, blind outcome assessors to group assignment where feasible.','Check whether assessors knew each participant’s group and applied the same criteria to everyone.',nh([11,12],[10,11]),'Compare the marks in both groups. A difference can go in either direction, and chance can also produce a gap in a small class.')},
B3:{title:'Abstract painting',questionTitle:'Rate the Painting',arms:arm,kind:'numeric',frames:[frame('One painting, two labels','Both groups saw the same AI-generated painting. Group A read about a fictional visit to Ca’ Pesaro in Venice. Group B learned how the painting was made. Would the other description have changed your rating?',{kind:'art'})],
 prompt:({a})=>p([num('How visually appealing do you find this painting? Choose a score from 1 (not at all appealing) to 10 (extremely appealing).',1,10)],{caption:a==='A'?'You’re viewing this painting at Ca’ Pesaro – Galleria Internazionale d’Arte Moderna in Venice, Italy.':'This is an AI generated painting',visual:{kind:'art'}}),
 ref:'kirk',card:card('Studies using subjective outcome assessments','Mask assessors to group or contextual labels where feasible.','Look for what raters knew and whether ratings used standard criteria.',nh([11,12]),'Aesthetic ratings have no objective reference standard. Context can be relevant outside this exercise.')},
B4:{title:'Hidden stars',questionTitle:'Count the Stars',arms:arm,kind:'numeric',frames:[frame('Same sky, different viewing times','Group A had 5 seconds to count them and Group B had 20 seconds. In a cohort study, one group has a higher rate of new diagnoses. What would you check before concluding that this group has a higher risk of disease?')],
 prompt:({a,opts})=>p([num('How many five-pointed stars did you see? Enter your best count.',0,108)],{visual:{kind:'hidden',points:hidden(42,opts.stars,'star')},duration:a==='A'?5000:20000}),
 card:card('Observational cohorts and surveillance studies','Use comparable testing schedules and definitions or account for ascertainment.','Check diagnostic intensity, frequency and whether it differs by exposure.',nh([11,12],[5,10]),'More recorded disease need not mean more underlying disease.')},
B5:{title:'Finding blood spots',questionTitle:'Count the Blood Spots',arms:arm,kind:'numeric',
 presenterNote:'The images simulate normal and UV light by changing the contrast. Both groups see the same spots for the same length of time.',
 frames:[{...frame('Same fabric, different lighting','Group A examined the fabric under normal light. Group B used UV light, which made the dark spots stand out.\n\nIf researchers use a more sensitive test in one group, how might that affect the comparison of disease risk?'),showOnDashboard:true}],
 prompt:({a,opts})=>p([num('How many blood spots did you see on the fabric?',0,108)],{
  caption:a==='A'?'Examine the fabric under normal light.':'Examine the fabric under UV light.',
  visual:{kind:'bloodSpots',ultraviolet:a==='B',points:fabricSpots(opts.spots)},
  duration:opts.spotTime*1000}),
 card:card('Studies using different outcome detection methods across groups','Use the same assessment method, timing and thresholds in both groups.','Check whether one group received more sensitive testing. Look for validation against a common reference standard.',nh([11,12],[5,6]),'Detection bias can arise when a more sensitive test picks up more cases in one group, even if the true risk is the same in both groups. Counts alone cannot tell us which spots were missed or counted twice.')},
B7:{title:'Handwashing before meals',questionTitle:'Handwashing Before Meals',arms:arm,kind:'handwashing',sensitive:true,
 frames:[
  {title:'How many admitted skipping handwashing?',text:'Did the two groups differ in their actual behaviour, or did the wording make one group more willing to admit it?',intro:handwashingIntro,showOnDashboard:true},
  {title:'Social Desirability Bias',text:'Someone who skipped handwashing may still answer “No” because it sounds more socially acceptable. Hearing that others sometimes forget may make it easier to answer “Yes”. We cannot tell from these answers alone which group reported more accurately.',showOnDashboard:true}
 ],
 prompt:({a})=>p([q('In the past month, did you ever eat a meal without washing your hands first?',yn)],{sensitive:true,caption:a==='B'?handwashingIntro:''}),
 card:card('Self-reported behaviour surveys','Use neutral wording, voluntary private answers and validated measures.','Look for privacy, framing and comparison with a relevant reference measure.',nh([9,11],[10]),'Recall and social desirability can coexist.')},
B8:{title:'Headaches in the past month',questionTitle:'Headaches in the Past 30 Days',arms:arm,stages:2,kind:'probe',frames:[frame('Who got a second question?','Only people in Group B who first answered “No” were asked about mild or brief headaches. How could that extra reminder change the percentage reporting headaches?')],
 prompt:({a,s,own})=>s===0?p([q('Think back over the past 30 days. Did you have a headache at any point during that time?',yn)],{sensitive:true}):a==='B'&&own[0]?.q==='No'?p([q('In the past 30 days, did you have a headache, even if it lasted only a few minutes?',yn)],{sensitive:true,caption:'It could be something as simple as a mild headache after a long day, travelling or getting too little sleep.'}):null,
 card:card('Interviewer-administered observational studies','Use an identical script and standardized probes across groups.','Check interviewer training, protocol fidelity and comparability across participants.',nh([9,11],[10,11]),'Additional reports can reflect higher sensitivity, different interpretation or false positives.')},
B9:{title:'Reading a rapid test',questionTitle:'Reading a Rapid Test',arms:arm,kind:'expert',
 readings:expertReadings,options:rapidChoices,
 prompt:({a,s})=>s?null:p([q('In your opinion, is this test positive or negative?',rapidChoices)],{
  caption:'An expert marked this test as '+expertReadings[a].toLowerCase()+'.',
  visual:{kind:'rapidTest'}
 }),
 frames:[{title:'One image, two expert opinions',visual:{kind:'rapidTest',reveal:true},showOnDashboard:true,
  text:'Both groups saw the same image. Group A was told the expert marked it negative. Group B was told the expert marked it positive. Both opinions were scripted for this exercise.\n\nDid the expert’s opinion influence how you interpreted the faint line at T?'}],
 presenterNote:'Compare the percentage who chose Positive in each group. Ask whether the expert’s opinion affected their judgement. This exercise measures how people interpret the image. A difference could also arise by chance or from differences in screen brightness.',
 card:card('Studies that rely on an observer’s judgement','Ask observers to record an independent reading before sharing anyone else’s assessment.','Check whether assessors knew the group or an earlier reading, and compare their judgements against a common reference.',nh([9,11,12],[10]),'Knowing an earlier opinion can influence how an observer interprets an ambiguous result. A difference here cannot tell us whether participants saw the image differently or deferred to the expert.')},
B10:{title:'Dengue hotspots',questionTitle:'Mapping Dengue Cases',arms:arm,stages:2,kind:'hotspot',
 prompt:({a,s,own})=>s&&(!own[0]||own[0]===SKIP)?null:p([q('Looking only at the distribution of this week’s dengue cases, do you see unusual clustering within the outlined ward?',yn)],{
  caption:'Each dot shows one new dengue case reported this week in Kadalpuram. Look at the ward with the dark outline.',
  ...(s?{captionStrong:'The colours show last year’s total cases in each ward.'}:{}),
  visual:hotspotMap(a,s),
  ...(s&&yn.includes(own[0]?.q)?{preselected:own[0].q,selectionHint:'You may change the previous selection.'}:{})
 }),
 frames:[{title:'Did the colours change what you saw?',visual:{kind:'hotspotReview'},showOnDashboard:true,
  text:'The dots stayed in exactly the same places. In round 2, Group A saw the outlined ward in red, indicating more cases last year. Group B saw it in pale yellow, indicating fewer cases.\n\nDid one group become more likely to see a cluster? When expectations systematically influence what we see, this is called observer expectancy bias.'}],
 presenterNote:'Compare the change in the percentage answering Yes in each group. There is no fixed cutoff for unusual clustering here. A changed answer alone cannot establish bias or a classification error.',
 card:card('Observer expectancy bias in disease surveillance','Ask observers to assess the current distribution independently before showing historical case totals.','Check which background information observers received and whether their judgements changed systematically across groups.',nh([11,12],[5,10]),'This exercise explores how expectations affect perception. Without an independent reference standard, we cannot label an answer as a false positive or a false negative.')},
B11:{title:'Food poisoning in a medical college hostel',questionTitle:'Investigating a Food Poisoning Outbreak',arms:arm,stages:2,kind:'hostel',
 prompt:({a,s,own})=>{
  if(s&&(!own[0]||own[0]===SKIP))return null;
  const rule='For this investigation, a case is a student who had three or more loose stools within 24 hours.';
  const symptoms='A student had two loose stools and vomited once during that period.';
  const context=s?'A follow-up interview revealed that the student had '+(a==='A'?'':'not ')+'eaten chicken biryani from the food counter suspected to be the source of the outbreak.':'A food poisoning outbreak is being investigated in a medical college hostel.';
  return p([q(s?'Based on this additional information, would you classify the student as a case?':'Would you classify this student as a case?',yn)],{caption:s?context:[context,rule,symptoms].join('\n\n')});
 },
 frames:[{title:'Did the meal history change your decision?',showOnDashboard:true,
  text:'The correct answer is No in both rounds. The student had two loose stools. Vomiting does not count as a third loose stool under this definition.\n\nGroup A heard that the student ate the biryani. Group B heard that the student did not. If knowing who ate the suspected food makes investigators more likely to label those students as cases, the food can appear more strongly linked to illness than it really is. This is differential misclassification of the outcome.'}],
 presenterNote:'Compare how often participants switched from No to Yes in each group. A change by itself does not establish bias. Both groups saw a non-case, so this example can show false positives only.',
 card:card('Outbreak investigations','Apply the same symptom criteria to everyone before reviewing food histories.','Check whether knowing the suspected exposure influenced who was counted as a case.',nh([9,11,12],[5,10,11]),'The definition is specific to this fictional exercise. With one non-case, the activity cannot assess missed cases.')},
B14:smokingHistory,
B15:kioskInterview,
C1:{title:hospitalTitle,...hospitalExercise},
C2:coffeeStudy,
D1:{title:'Mobile phone use and sleep',questionTitle:'Mobile Phones and Sleep',stages:2,kind:'reverse',
 prompt:({s,own})=>s===0?p([
  q('Last night, did you use your mobile phone while lying in bed before falling asleep?',yn),
  q('After you first tried to sleep, approximately how long did it take you to fall asleep?',sleepTimes,'latency')
 ],{sensitive:true}):s===1&&own[0]?.q==='Yes'?p([
  q('Last night, when did you first use your phone in bed?',firstUse)
 ],{sensitive:true}):null,
 frames:[
  {title:'How long did it take to fall asleep?',caption:'',text:'Compare the percentages in the last column. The table alone can’t tell us whether using a phone delayed sleep.'},
  {title:'Which came first?',timing:true,text:'Using a phone before trying to sleep could contribute to a delay. If someone reached for a phone because they couldn’t fall asleep, the difficulty came first. That suggests reverse causation.'}
 ],
 presenterNote:'Earlier phone use is a possible contributor. Trouble falling asleep may prompt phone use, which could then keep someone awake longer. The percentages describe the sequence people reported.',
 card:card('Cross-sectional studies and prospective cohorts','Record the first attempt to sleep, each phone session and when sleep began. Repeat this over several nights.','Did phone use begin before the person tried to sleep, or after they were already struggling to fall asleep?',nh([6,7,10],[9]),'Timing helps assess reverse causation. Other factors, such as stress, could also influence both phone use and sleep.')},
D2:factoryStudy,
E1:netExercise,
B6Final:closing,
};
export const defaults={stars:15,spots:15,spotTime:18};
export const teachingCards=[
 ['Inadequate latency','Check whether enough time elapsed for the outcome to develop. NHLBI observational Q7.'],
 ['Changing exposures','Baseline exposure can become outdated. Verify repeated assessment where relevant. NHLBI observational Q10.'],
 ['Temporal selection','Ask whether calendar periods, eligibility or time zero differ across groups. NHLBI observational Q4; case-control Q4 and Q8.'],
 ['Residual confounding','A measured covariate may be too imprecise or crudely modeled to remove meaningful confounding. NHLBI observational Q14; case-control Q12.'],
 ['Different source populations','Ask whether both groups could have been recruited through comparable processes in the same period. NHLBI observational Q4; case-control Q4.']
];
// Assign the same participant heading to every version and follow-up.
export function makePrompt(m,a,s,own,opts){
 const packet=m.prompt({a,s,own,opts});
 if(!packet||packet.drinkGroup||packet.drinkRecall)return packet;
 return {...packet,questionTitle:m.questionTitle??m.title};
}
