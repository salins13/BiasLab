import {aerial} from './aerial.js';
import {streetVote,streetChoices,streetQuestion,streetFrames,streetButtons} from './street.js';
import {helmetExercise} from './helmets.js';
import {followupExercise} from './followup.js';
import {admissionsExercise} from './admissions.js';
import {samplingFrame} from './sampling.js';
import {netExercise} from './nets.js';
import {sleepTimes,firstUse} from './sleep.js';
import {hospitalTitle,hospitalExercise} from './hospital.js';
import {hotspotMap} from './hotspot.js';
import {aircraftChoices} from './aircraft.js';
import {SKIP,pct,fmt} from './core.js';
import {geography,hidden} from './visuals.js';
const q=(text,options,key='q')=>({key,text,type:'choice',options});
const num=(text,min,max)=>({key:'q',text,type:'number',min,max});
const txt=(text,key='food')=>({key,text,type:'text'});
const p=(fields,extra={})=>({fields,...extra});
const yn=['Yes','No'];
const plus=['Yes','No','Not enough information'];
// Realtime Database rejects undefined values, including optional fields on a reveal.
const frame=(title,text,visual,table)=>({title,text,...(visual?{visual}:{}),...(table?{table}:{})});
const nh=(obs=[],cc=[])=>({obs,cc});
const card=(design,prevent,review,items,caveat)=>({design,prevent,review,items,caveat});
const geo=geography();
const map=(points,regions=false)=>({kind:'map',points,regions});
const people=(...groups)=>({kind:'people',groups});
const table=(head,...rows)=>({head,rows});
const sample=(j)=>geo.filter(x=>x[3]===j);
const arm=['A','B'], four=['A','B','C','D'];
// Keep the original twelve drops in place and add three in the open areas.
function fabricSpots(count){
 const template=[[153,30],[311,55],[439,63],[33,88],[215,97],[130,130],[314,123],[58,153],[375,160],[257,185],[446,180],[346,218],[85,47],[161,216],[404,107]];
 if(count<=template.length)return template.slice(0,count);
 return hidden(1224,count,'blood').filter(t=>t[2]==='blood').map(([x,y])=>[x,Math.round(y*.94)]);
}
const quiz=[
 q('Compared with Block A, by what percentage was the risk of illness lower in Block B?',['5%','15%','25%','75%']),
 q('Researchers select people with and without a disease, then ask about past exposure. Which measure would they usually report for the link between exposure and disease?',['Risk difference','Incidence proportion','Odds ratio','Prevalence ratio']),
 q('The outcome is whether each person became ill. Which method can estimate a risk ratio while accounting for differences such as age?',['Modified Poisson with robust standard errors','Ordinary logistic regression by exponentiating the exposure coefficient','Cox regression without time data','Multinomial logistic regression'])
], key=['25%','Odds ratio','Modified Poisson with robust standard errors'];
const quizExplanations=[
 'The risk fell from 20% to 15%, a difference of 5 percentage points. Relative to Block A, the reduction was (20 − 15) ÷ 20 × 100 = 25%.',
 'This is a case-control study. Researchers compare the odds of past exposure in cases with the odds in controls. The measure is the odds ratio.',
 'Modified Poisson regression uses a log link to estimate adjusted risk ratios. Robust standard errors account for the binary outcome.'
];
export const quizPoints=n=>n+(n===1?' point':' points');
function quizMark(s,score,answer){
 const correct=answer.q===key[s];
 return {score:score+(correct?1:-1),correct,explanation:quizExplanations[s]};
}
export function quizFeedback(packet,answer,standalone=false){
 const {level,score,previous}=packet.quiz;
 if(answer===SKIP)return 'You kept '+quizPoints(score)+'.'+(previous?' '+previous.explanation:'')+(standalone?'':' Wait for the next activity.');
 const mark=quizMark(level-1,score,answer);
 return (mark.correct?'Correct! ':'Incorrect. ')+(level===quiz.length
  ?'You finished with '+quizPoints(mark.score)+'. '+mark.explanation
  :'You have '+quizPoints(mark.score)+'. When the presenter opens Level '+(level+1)+', you can continue or stop and review the explanation.');
}
function quizPrompt({s,own}){
 let score=3,previous;
 for(let i=0;i<s;i++){
  const answer=own[i];
  if(!quiz[i].options.includes(answer?.q)||(answer.stay&&answer.stay!=='Continue'))return null;
  previous=quizMark(i,score,answer);
  score=previous.score;
 }
 return p([quiz[s]],{
  quiz:{level:s+1,score,...(previous?{previous}:{})},
  caption:s?'You have '+quizPoints(score)+'. A correct answer adds 1 point. A wrong answer costs 1 point.':'During a diarrhoeal outbreak in a hostel, 20% of students in Block A and 15% in Block B fell ill.',
  ...(s?{}:{instructions:'You start with 3 points. A correct answer adds 1 point. A wrong answer costs 1 point.'})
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
A1:{title:'Geographical sampling',arms:arm,revealLabel:'Show full map and results',frames:[
 {...frame('The whole population','Both groups saw just one of the four neighbourhoods. The outlines mark their samples. Across all four neighbourhoods, 36 of 160 people have the disease (22.5%).',map(geo,true),table(['Area','People with disease','Percentage'],['Sample A','19 of 40','47.5%'],['Sample B','2 of 40','5%'],['Whole population','36 of 160','22.5%'])),showOnDevices:true},
 samplingFrame(geo)
 ],prompt:({a})=>p([num('Of the 40 people on this map, about what percentage have the disease? Enter your estimate as a whole number.',0,100)],{caption:'Each square is one person with the disease. Each dot is one person without it.',visual:map(sample(a==='A'?0:3))}),
 card:card('Cross-sectional prevalence surveys','Define the target population and use a sampling frame covering all regions.','Compare the frame with the target. Look for cluster selection, weights and geographical exclusions.',nh([2,4],[2,4,7]),'Transportability and sampling bias are not the same as inaccurate measurement.')},
A2:{title:'Volunteer selection',frames:[frame('Who was available to answer?','The people in the room chose to attend. The poll describes the respondents, not the entire research community. People outside the workshop may have different views.')],
 prompt:()=>p([q('In your opinion, is attending a workshop on systematic reviews a useful way to learn about them?',yn)]),card:card('Cross-sectional surveys and volunteer cohorts','Sample the target community and report uptake.','Look for the recruitment channel, denominator and evidence that volunteers differ from nonvolunteers.',nh([2,3,4]),'Volunteer selection need not bias every estimand.')},
A3:{title:'Returned aircraft',frames:[
 {...frame('What could the inspectors see?','D · We cannot tell from these inspections. The wings had the most marks among the returning planes. The question marks stand for the missing inspection records.',{kind:'aircraft',reveal:true}),showOnDevices:true},
 {...frame('What if we had the missing records?','In this simulation, adding the missing records puts the tail first overall. The same picture of returning planes was compatible with a different ranking across all planes. This illustrates survivorship bias.',{kind:'missingAircraft'}),showOnDevices:true}],
 prompt:()=>p([q('Across all the planes that took off, which zone had the most damage marks?',[...aircraftChoices,'D · We cannot tell from these inspections'])],{caption:'As planes return to the airfield from a mission over a war zone, inspectors check each one for damage. They plot their findings on a single diagram, using one red dot for each mark.',visual:{kind:'aircraft'}}),
 card:card('Prevalent cohorts and other studies restricted to survivors','Define time zero and include eligible units regardless of later survival.','Look for who had to survive to be observed and whether that affects the estimate.',nh([2,4,13]),'The diagram alone does not establish hit probabilities or optimal armour placement.')},
A4:{title:'Old motorcycles',frames:[frame('The scrapyard is missing','Reliable-looking older motorcycles on display are selected survivors. Discarded older models are absent. Compare cohorts from manufacture and document repairs, disposal and use.',{kind:'motor',reveal:true})],
 prompt:()=>p([q('Look at the classic and modern motorcycles. From these examples, which generation would you expect to break down less often?',['Older models','Modern models','Cannot tell from these examples'])],{visual:{kind:'motor'}}),
 card:card('Retrospective cohorts','Track all models from a common starting point.','Ask whether the cohort includes discarded or failed units and whether follow-up is comparable.',nh([2,4,13]),'The schematic images do not measure reliability.')},
A5:{title:'House lifespan',kind:'street',frames:streetFrames,revealLabel:streetButtons[0],
 prompt:()=>p([q(streetVote,[...streetChoices,'Cannot tell from these examples'])],{caption:streetQuestion,visual:{kind:'street',stage:'today'}}),
 card:card('Retrospective cohorts','Include buildings identified from historical construction records, not only current inventories.','Look for exclusions caused by demolition, collapse, redevelopment or missing records.',nh([2,4,13]),'Maintenance and redevelopment can influence survival independently of initial quality.')},
A5B:{title:aerial.title,kind:'street',frames:aerial.frames,revealLabel:aerial.buttons[0],animationLabel:aerial.buttons[1],
 prompt:()=>p([q(aerial.vote,aerial.choices)],{caption:aerial.question,visual:aerial.visual('today')}),
 card:card('Retrospective cohorts','Follow all 20 houses from 1926, including those since demolished.','Ask whether the study could have included a building that disappeared before the survey.',nh([2,4,13]),'The newer buildings have had less time to fail. Demolition may reflect redevelopment, so these counts alone cannot establish durability.')},
A6:{title:'Medication tolerance',frames:[frame('Expand the denominator','Simulated cohort. Only 60 of the original 100 remain on treatment at five years. Of the 40 who discontinued, 30 stopped because of adverse effects; 3 of 60 persisters reported adverse effects. The 5% among persisters is not the risk among initiators.',people(['Persisters · 60',[[57,'good'],[3,'bad']]],['Discontinued · 40',[[30,'bad'],[10,'unknown']]]))],
 prompt:()=>p([q('What can you say about everyone who started the medicine five years ago?', ['Most tolerated it well','Most had side effects','Too little information to tell'])],{caption:'Five years later, 60 people are still taking a medicine. Of those 60, three report side effects.',visual:people(['Still taking medication',[[57,'good'],[3,'bad']]])}),
 card:card('Observational pharmacoepidemiology','Use an appropriate new-user design with a defined time zero and follow adverse effects after discontinuation as appropriate to the estimand.','Look for inclusion of incident versus prevalent users and reasons for stopping.',nh([2,4,6,13]),'Discontinuation may depend on other factors, not just adverse effects.')},
A7:{title:'The methodology challenge',stages:3,kind:'quiz',key,frames:[frame('Who stayed in the challenge?','Compare initial accuracy in all round-one respondents, completers and non-completers. The groups may look similar. A difference suggests selective retention with respect to baseline performance, not proof of bias in every estimate.')],
 prompt:quizPrompt,
 presenterNote:'The audience sees each score privately. Open the next level to offer a choice before the question appears. Compare Level 1 accuracy across groups. Confidence and willingness to risk points may both affect who stays.',
 card:card('Cohorts and longitudinal surveys','Preserve follow-up and compare baseline predictors in retained and lost participants.','Inspect missingness by group and baseline prognosis, and assess sensitivity analyses.',nh([13]),'A small live sample cannot establish a population retention effect.')},
A8:{...followupExercise,
 card:card('Longitudinal cohorts','Follow up all participants and prespecify analysis and sensitivity analyses for missing outcomes.','Check proportions and reasons for loss by group, outcome tracing and missing-data assumptions.',nh([11,13]),'Do not assume missing outcomes are all unfavourable in real studies.')},
A10:{...admissionsExercise,
 card:card('Hospital-based cross-sectional and case-control studies','Clarify referral and admission mechanisms; choose controls that represent the exposure distribution in the source population.','Ask how sampling through a hospital depends on both conditions.',nh([2,4],[2,4,5]),'This is one simplified form of Berkson selection, not a model of all hospital studies.')},
A10B:{...helmetExercise,
 card:card('Hospital-based injury studies','Include riders who were not admitted. Link hospital data to a crash register that covers all riders in the study population.','Could helmet use and injury type both influence which riders entered the hospital sample?',nh([2,4],[2,4,5]),'The numbers are simulated. They cannot establish what helmets do to injury risk in real crashes.')},
A11:{title:'Non-response (tentative)',stages:2,kind:'nonresponse',frames:[frame('When non-response matters','Compare reports from initial respondents and people reached on a second request. People who explicitly skipped were not asked again. Later respondents need not represent people never reached. Simulated fallback: 60/80 initial responders and 5/20 traced nonresponders were active (75% vs 25%). Combined: 65/100 active.')],
 prompt:({s,own})=>s===1&&own[0]?null:p([q('In a typical week, do you get at least 150 minutes of moderate activity, such as brisk walking? Count each minute of vigorous activity as two moderate minutes.',yn)],{sensitive:true}),
 card:card('Population surveys','Use follow-up contacts and defensible weighting or sensitivity analyses.','Check denominators, attempted follow-up and whether outcomes differ by propensity to respond.',nh([2,3]),'A low response rate alone does not establish non-response bias.')},
B1:{title:'Collision wording',arms:arm,kind:'numeric',frames:[frame('Same animation, different verb','Group A read “hit”. Group B read “smashed into”. This classroom adaptation of Loftus and Palmer uses one schematic animation and immediate km/h estimates. It does not reproduce the original films or delayed broken-glass question.',{kind:'cars'})],
 prompt:({a})=>p([num('How fast were the cars travelling when they '+(a==='A'?'hit':'smashed into')+' each other? Enter your best estimate in kilometres per hour.',0,300)],{visual:{kind:'cars'},duration:3200}),
 ref:'loftus',card:card('Interview-based observational studies','Use the same neutral wording and train interviewers.','Compare instruments and wording across groups and sites.',nh([9,11],[10]),'A difference indicates sensitivity to wording, not which estimate is more accurate.')},
B2:{title:'Grading student work',arms:arm,kind:'numeric',
 frames:[frame('Expectation bias in grading','Group A was told a second-year MD Community Medicine (PSM) student wrote the answer. Group B was told a second-year MBBS student wrote it. Both groups graded exactly the same answer using the same marking guide.\n\nWould you give both students full credit for “we do not know which came first”? Or would you expect one of them to add that back pain itself could reduce physical activity?\n\nIf our expectations about a student’s level of training change the mark we give the same answer, that is a form of observer bias.')],
 prompt:({a})=>p([num('How many marks would you award this answer out of 10?',0,10)],{caption:[
  'A second-year '+(a==='A'?'MD Community Medicine (PSM)':'MBBS')+' student wrote this answer in a common research methodology exam.',
  'Exam question\nA cross-sectional study found that people with back pain were less physically active than those without back pain. Can we conclude that physical inactivity caused their back pain? Why?',
  'Student’s answer\n“No, because we do not know which came first.”',
  'Marking guide\n0–3   Incorrect or inadequate answer\n4–7   Partially correct answer\n8–10   Correct and well-explained answer'
 ].join('\n\n')}),
 card:card('Studies with subjective outcome assessment','Hide the student’s level of training and agree on examples for each score band before grading. In research, blind outcome assessors to group assignment where feasible.','Check whether assessors knew each participant’s group and applied the same criteria to everyone.',nh([11,12],[10,11]),'Compare the marks in both groups. A difference can go in either direction, and chance can also produce a gap in a small class.')},
B3:{title:'Abstract painting',arms:arm,kind:'numeric',frames:[frame('One painting, two labels','Group A saw a gallery attribution; Group B saw a computer attribution. Inspired by Kirk et al. The stimulus is generated programmatically and was identical for both groups.',{kind:'art'})],
 prompt:({a})=>p([num('How visually appealing do you find this painting? Choose a score from 1 (not at all appealing) to 10 (extremely appealing).',1,10)],{caption:a==='A'?'This piece comes from a prestigious gallery.':'This piece was generated by a computer.',visual:{kind:'art'}}),
 ref:'kirk',card:card('Studies using subjective outcome assessments','Mask assessors to group or contextual labels where feasible.','Look for what raters knew and whether ratings used standard criteria.',nh([11,12]),'Aesthetic ratings have no objective reference standard. Context can be relevant outside this exercise.')},
B4:{title:'Hidden stars',arms:arm,kind:'numeric',frames:[frame('Different surveillance intensity','Both groups saw the same scene. Group A had 5 seconds; Group B had 20 seconds. More opportunity to look can change detection, as with more frequent renal testing in patients with diabetes.')],
 prompt:({a,opts})=>p([num('How many five-pointed stars did you see? Enter your best count.',0,108)],{visual:{kind:'hidden',points:hidden(42,opts.stars,'star')},duration:a==='A'?5000:20000}),
 card:card('Observational cohorts and surveillance studies','Use comparable testing schedules and definitions or account for ascertainment.','Check diagnostic intensity, frequency and whether it differs by exposure.',nh([11,12],[5,10]),'More recorded disease need not mean more underlying disease.')},
B5:{title:'Finding blood spots',arms:arm,kind:'numeric',
 presenterNote:'The images simulate normal and UV light by changing the contrast. Both groups see the same spots for the same length of time.',
 frames:[{...frame('Same fabric, different lighting','Group A used normal light. Group B used UV light. Both groups had the same viewing time. The circles mark the spots in normal light. Under UV light, the fabric glows and the spots stay dark.\n\nDid one group count more? When a study uses different methods to detect the same outcome, a difference in detection can look like a difference in risk. This is detection bias.'),showOnDevices:true}],
 prompt:({a,opts})=>p([num('How many blood spots did you see on the fabric?',0,108)],{
  caption:a==='A'?'Examine the fabric under normal light.':'Examine the fabric under UV light.',
  visual:{kind:'bloodSpots',ultraviolet:a==='B',points:fabricSpots(opts.spots)},
  duration:opts.spotTime*1000}),
 card:card('Studies using different outcome detection methods across groups','Use the same assessment method, timing and thresholds in both groups.','Check whether one group received more sensitive testing. Look for validation against a common reference standard.',nh([11,12],[5,6]),'Counts alone cannot tell us which spots were missed or counted twice.')},
B6:{title:'Recall of meals (feasibility gated)',stages:2,kind:'recall',frames:[frame('Recall completeness, not accuracy','Symptoms may cue more elaborate meal recall, but the pattern need not occur. The reference meal was aligned by recall interval and meal timing, not verified against a food record. Counts and terms are summarized only in aggregates.')],
 prompt:({s,match})=>s===0?p([q('In the past 7 days, have you had nausea, vomiting, loose stools, stomach pain or indigestion?',yn),q('Think of the most recent episode. How long ago did you eat the last meal or snack before those symptoms began?',['Today or yesterday','2–3 days ago','4–7 days ago','Not sure / not applicable'],'interval'),q('Was that meal breakfast, lunch, dinner or a snack?',['Breakfast','Lunch','Dinner','Snack / other','Not sure / not applicable'],'meal')],{sensitive:true,requireTiming:true,caption:'If you answer No, choose Not sure / not applicable for the next two questions.'}):match?p([q('Think about the meal described above. Do you remember any foods you ate at that meal?',['I remember','Don’t remember','Prefer not to answer']),txt('If you remember any foods, list them here. Put a comma between items.')],{sensitive:true,requireFood:true,caption:'Meal to think back to: '+match.ref+'. If more than one meal fits, think of the most recent one.'}):null,
 card:card('Case-control and retrospective studies','Use common recall windows and standardized prompts; validate with contemporaneous records if possible.','Compare recall intervals, exposure ascertainment and whether matched analyses are appropriate.',nh([9],[4,8,10,11,12]),'Matched time windows do not match every determinant of recall. This is not a dietary accuracy exercise.')},
B7:{title:'Handwashing before meals',arms:arm,sensitive:true,
 frames:[frame('Would the introduction change your answer?','Both groups answered the same question. Only Group B first read, “Sometimes people forget to wash their hands before a meal.”\n\nDid that make it easier to say “Yes”? Someone who feels pressure to give a socially acceptable answer may say “No” despite having skipped handwashing. This is social desirability bias. The answers alone cannot tell us which group reported its behaviour more accurately.')],
 prompt:({a})=>p([q('In the past month, did you ever eat a meal without washing your hands first?',yn)],{sensitive:true,caption:a==='B'?'Sometimes people forget to wash their hands before a meal.':''}),
 card:card('Self-reported behaviour surveys','Use neutral wording, voluntary private answers and validated measures.','Look for privacy, framing and comparison with a relevant reference measure.',nh([9,11],[10]),'Recall and social desirability can coexist.')},
B8:{title:'Unequal headache probing',arms:arm,stages:2,kind:'probe',frames:[frame('One group received a second probe','The extra prompt may elicit additional headaches. Initial prevalence uses all valid first answers; final prevalence uses known final statuses and reports unresolved probed cases.')],
 prompt:({a,s,own})=>s===0?p([q('Think back over the past 30 days. Did you have a headache at any point during that time?',yn)],{sensitive:true}):a==='B'&&own[0]?.q==='No'?p([q('In the past 30 days, did you have a headache, even if it lasted only a few minutes?',yn)],{sensitive:true,caption:'It could be something as simple as a mild headache after a long day, travelling or getting too little sleep.'}):null,
 card:card('Interviewer-administered observational studies','Use an identical script and standardized probes across groups.','Check interviewer training, protocol fidelity and comparability across participants.',nh([9,11],[10,11]),'Additional reports can reflect higher sensitivity, different interpretation or false positives.')},
B9:{title:'Reading a rapid test',arms:arm,kind:'expert',
 readings:{A:'One line',B:'Two lines'},
 prompt:({a,s})=>s?null:p([q('How many coloured lines can you see in the test window?',['One line','Two lines'])],{
  caption:a==='A'?'An expert marked this test as showing one coloured line.':'An expert marked this test as showing two coloured lines.',
  visual:{kind:'rapidTest'}
 }),
 frames:[{title:'One image, two expert readings',visual:{kind:'rapidTest',reveal:true},showOnDevices:true,
  text:'Both groups saw the same image. The line under C is dark and the line under T is faint.\n\nGroup A was told an expert saw one line. Group B was told the expert saw two. Both readings were scripted for this exercise.\n\nDid the expert’s reading influence what you saw?'}],
 presenterNote:'Compare the percentage who reported one line in each group. If prior information systematically changes how often observers miss the faint line, this illustrates differential misclassification. Screen brightness and chance can also affect the results. This is a visual exercise using a mock test.',
 card:card('Studies that rely on an observer’s judgement','Ask observers to record an independent reading before sharing anyone else’s assessment.','Check whether assessors knew the group or an earlier reading, and compare their errors against a common reference.',nh([9,11,12],[10]),'One image can illustrate a missed line. Assessing false alarms would also require images with only one line.')},
B10:{title:'Dengue hotspots',arms:arm,stages:2,kind:'hotspot',
 prompt:({a,s,own})=>s&&(!own[0]||own[0]===SKIP)?null:p([q('Looking only at the distribution of this week’s dengue cases, do you see unusual clustering within the outlined ward?',yn)],{
  caption:'Each dot shows one new dengue case reported this week in Kadalpuram. Look at the ward with the dark outline.',
  ...(s?{captionStrong:'The colours show last year’s total cases in each ward.'}:{}),
  visual:hotspotMap(a,s),
  ...(s&&yn.includes(own[0]?.q)?{preselected:own[0].q,selectionHint:'You may change the previous selection.'}:{})
 }),
 frames:[{title:'Did the colours change what you saw?',visual:{kind:'hotspotReview'},showOnDevices:true,
  text:'The dots stayed in exactly the same places. In round 2, Group A saw the outlined ward in red, indicating more cases last year. Group B saw it in pale yellow, indicating fewer cases.\n\nDid one group become more likely to see a cluster? When expectations systematically influence what we see, this is called observer expectancy bias.'}],
 presenterNote:'Compare the change in the percentage answering Yes in each group. There is no fixed cutoff for unusual clustering here. A changed answer alone cannot establish bias or a classification error.',
 card:card('Observer expectancy bias in disease surveillance','Ask observers to assess the current distribution independently before showing historical case totals.','Check which background information observers received and whether their judgements changed systematically across groups.',nh([11,12],[5,10]),'This exercise explores how expectations affect perception. Without an independent reference standard, we cannot label an answer as a false positive or a false negative.')},
B11:{title:'Food poisoning in a medical college hostel',arms:arm,stages:2,kind:'hostel',
 prompt:({a,s,own})=>{
  if(s&&(!own[0]||own[0]===SKIP))return null;
  const rule='For this investigation, a case is a student who had three or more loose stools within 24 hours.';
  const symptoms='A student had two loose stools and vomited once during that period.';
  const context=s?'A follow-up interview revealed that the student had '+(a==='A'?'':'not ')+'eaten chicken biryani from the food counter suspected to be the source of the outbreak.':'A food poisoning outbreak is being investigated in a medical college hostel.';
  return p([q(s?'Based on this additional information, would you classify the student as a case?':'Would you classify this student as a case?',yn)],{caption:[context,rule,symptoms].join('\n\n')});
 },
 frames:[{title:'Did the meal history change your decision?',showOnDevices:true,
  text:'The correct answer is No in both rounds. The student had two loose stools. Vomiting does not count as a third loose stool under this definition.\n\nGroup A heard that the student ate the biryani. Group B heard that the student did not. If knowing who ate the suspected food makes investigators more likely to label those students as cases, the food can appear more strongly linked to illness than it really is. This is differential misclassification of the outcome.'}],
 presenterNote:'Compare how often participants switched from No to Yes in each group. A change by itself does not establish bias. Both groups saw a non-case, so this example can show false positives only.',
 card:card('Outbreak investigations','Apply the same symptom criteria to everyone before reviewing food histories.','Check whether knowing the suspected exposure influenced who was counted as a case.',nh([9,11,12],[5,10,11]),'The definition is specific to this fictional exercise. With one non-case, the activity cannot assess missed cases.')},
C1:{title:hospitalTitle,...hospitalExercise},
D1:{title:'Mobile phone use and sleep',stages:2,kind:'reverse',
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
E1:netExercise,
};
export const defaults={stars:15,spots:15,spotTime:18,ratio:1,minPairs:4};
export const teachingCards=[
 ['Inadequate latency','Check whether enough time elapsed for the outcome to develop. NHLBI observational Q7.'],
 ['Changing exposures','Baseline exposure can become outdated. Verify repeated assessment where relevant. NHLBI observational Q10.'],
 ['Temporal selection','Ask whether calendar periods, eligibility or time zero differ across groups. NHLBI observational Q4; case-control Q4 and Q8.'],
 ['Residual confounding','A measured covariate may be too imprecise or crudely modeled to remove meaningful confounding. NHLBI observational Q14; case-control Q12.'],
 ['Different source populations','Ask whether both groups could have been recruited through comparable processes in the same period. NHLBI observational Q4; case-control Q4.']
];
export const makePrompt=(m,a,s,own,opts,match)=>m.prompt({a,s,own,opts,match});
