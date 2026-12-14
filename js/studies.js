// Five fictional studies. A phone receives the question only. Each later
// stage is chosen by the presenter and rendered from the same data on both screens.
const visual=(name,stage=0,value)=>({kind:'study',name,stage,...(value==null?{}:{value})});
function poll(name,caption,text,options){
 return {caption,visual:visual(name),fields:[{key:'q',type:'choice',text,options}]};
}
const reveal=(title,text,visual)=>({title,text,visual,showOnDashboard:true});
const review=(design,prevent,review,obs,cc,caveat)=>({design,prevent,review,items:{obs,cc},caveat});
const common={kind:'study',ref:'nhlbi'};

export const activitySurvey={
 ...common,title:'The doctors’ activity survey',questionTitle:'The Doctors’ Activity Survey',
 prompt:()=>poll('activity',
  'A medical college invited all 40 doctors to a survey on physical activity. Of the 16 who responded, 12 met the weekly activity target.',
  'Did more than half of all 40 doctors meet the target?',
  ['Yes','No','Cannot tell from these responses']),
 revealLabel:'Show the other 24 doctors',
 frames:[reveal('Who answered the survey?',
  'Only 6 of the other 24 doctors met the target. The estimate fell from 75% among respondents to 45% across the college. More active doctors were more likely to respond. This is nonresponse bias.',
  visual('activity',1,6))],
 presenterNote:'Ask how many of the other 24 would need to meet the target for a majority. Move the slider to 8, then 9. The initial survey alone allows any proportion from 30% to 90%.',
 card:review('Cross-sectional surveys',
  'Record how many eligible people respond. Follow up a sample of nonrespondents and compare them with respondents.',
  'Who was invited, who replied and how could their activity levels differ?',[3],[],
  'The response rate was 16 of 40 (40%). Low participation alone cannot tell us the size or direction of bias.')
};
export const smokingHistory={
 ...common,title:'Smoking over ten years',questionTitle:'Ten Years Later',
 prompt:()=>poll('smoking',
  'Researchers asked the same 200 adults about smoking at enrolment and again ten years later. Exactly 100 reported smoking at each visit.',
  'If we used the first survey to classify smoking at year 10, how many people would we classify incorrectly?',
  ['Nobody','Exactly 100 people','Cannot tell without linking individual records']),
 revealLabel:'Link the two surveys',
 frames:[reveal('Who changed their smoking status?',
  'Thirty people stopped smoking and 30 started. Carrying the original answers forward would misclassify 60 of 200 people at year 10, even though smoking prevalence stayed at 50%.',
  visual('smoking',1,30))],
 presenterNote:'Vary the number who quit. Each time, the same number start. Ask which research questions need updated smoking status.',
 card:review('Longitudinal cohorts with changing exposures',
  'Repeat exposure measurements at intervals that capture meaningful changes. Record start and stop dates when duration matters.',
  'Does the analysis use smoking at baseline, current smoking or cumulative exposure? Do the measurements support that choice?',[9,10],[],
  'Baseline measurement can be appropriate when the research question concerns exposure at enrolment.')
};

const statuses={A:'Developed diarrhoea',B:'Remained well'};
const kioskAnswers=['Yes','No','Cannot determine'];
export const kioskInterview={
 ...common,title:'Water at the college kiosk',questionTitle:'Water at the College Kiosk',
 arms:['A','B'],readings:statuses,options:kioskAnswers,
 prompt:({a})=>poll('kiosk',
  'During an outbreak investigation, a student who '+statuses[a].toLowerCase()+' gave this account.',
  'Based on this statement, did the student drink water from the kiosk?',kioskAnswers),
 revealLabel:'Compare both interview notes',advanceLabels:['Show how coding changes the result'],
 frames:[
  reveal('What did the student actually say?',
   'Both groups read the same statement. Filling a bottle tells us nothing about whether the student drank from it. The best answer is “Cannot determine”. Did knowing the student’s illness status influence your decision?',
   visual('kiosk',1)),
  reveal('How could the label affect the result?',
   'In this simulation, each group had 6 confirmed drinkers, 8 non-drinkers and 6 unclear reports. An assessor counted all unclear cases as exposed and all unclear controls as unexposed. This is differential exposure misclassification.',
   visual('kiosk',2)),
  reveal('Ask everyone the same follow-up question',
   '“Did you drink any water from that bottle?” Three of the six students with unclear reports in each group said yes. The apparent association disappeared.',
   visual('kiosk',3))
 ],
 presenterNote:'Ask participants to read the account once and tap Show question. It disappears when the question opens. Keep the two versions private until voting closes. Compare the Yes percentages even if they are identical. The next two screens use fictional study records, separate from the audience votes.',
 card:review('Case-control studies and outbreak investigations',
  'Blind exposure assessors to illness status where feasible. Use a common coding rule and the same follow-up questions.',
  'Could an assessor’s knowledge of case status have influenced how they recorded past exposure?',[],[10,11],
  'The two versions test the assessor’s interpretation. A difference in classroom votes can also arise by chance.')
};

export const coffeeStudy={
 ...common,title:'Coffee and lung cancer',questionTitle:'Coffee and Lung Cancer',
 prompt:()=>poll('coffee',
  'Researchers followed 1,000 coffee drinkers and 1,000 non-drinkers for the same period. In each group, 50% smoked. The analysis adjusted for smoking as yes or no.',
  'Has this adjustment fully accounted for smoking?',
  ['Yes, the same proportion smoked in both groups','We need to know how much people smoked','Yes, both groups were the same size']),
 revealLabel:'Compare smoking intensity',advanceLabels:['Use the same smoking mix'],
 frames:[
  reveal('Who smoked more heavily?',
   'Four times as many coffee drinkers smoked heavily. Within each smoking category, both groups had the same risk of lung cancer. What would happen if the two groups had the same mix of smokers?',
   visual('coffee',1)),
  reveal('What if both groups had the same mix?',
   'After standardising for smoking intensity, each group has 35 expected cases per 1,000. Adjusting for smoking as yes or no left residual confounding.',
   visual('coffee',2))
 ],
 presenterNote:'Ask why the same percentage of smokers can conceal a difference. Standardisation uses the combined distribution of smoking intensity across both groups.',
 card:review('Observational cohort and case-control studies',
  'Measure important confounders in enough detail and model their relationships with the outcome appropriately.',
  'Which smoking variables were measured and how were they included in the analysis?',[14],[12],
  'The numbers are simulated. They illustrate residual confounding and cannot establish the effect of coffee on health.')
};

export const factoryStudy={
 ...common,title:'Six months at the factory',questionTitle:'Six Months at the Factory',
 prompt:()=>poll('factory',
  'A factory introduced a new material. Researchers followed 10,000 newly exposed workers and 10,000 comparable unexposed workers. All attended the six-month assessment.',
  'Do these results rule out a difference in long-term cancer risk?',
  ['Yes, every worker was assessed','Yes, the numbers of cases are equal','No, six months may be too short']),
 revealLabel:'Follow the workers for 20 years',
 frames:[reveal('Was six months long enough?',
  'Both groups had complete follow-up. In this simulated study, a difference emerged only after several years. A short study can miss an outcome that takes years to develop.',
  visual('factory',1,3))],
 presenterNote:'Trace the cumulative cases at six months and at 5, 10 and 20 years. Ask the audience to distinguish inadequate observation time from losing participants during follow-up.',
 card:review('Cohort studies of outcomes with long latency',
  'Choose an observation period that fits the likely time between exposure and disease.',
  'Was there enough time for an association to become detectable, given the exposure and the outcome?',[7],[],
  'The appropriate duration depends on the research question. The fictional counts alone cannot establish causation.')
};
