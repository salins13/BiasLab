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
  'Did more than half of the medical college doctors meet the target?',
  ['Yes','No','Cannot tell from these responses']),
 revealLabel:'Show the other 24 doctors',
 frames:[reveal('Who answered the survey?',
  'Only 6 of the other 24 doctors met the target. The estimate fell from 75% among respondents to 45% across the college. More active doctors were more likely to respond. This is nonresponse bias.',
  visual('activity',1,6))],
 presenterNote:'In the workshop, who chose to attend? Here, all 40 doctors were invited. Nonresponse bias arises because those who replied were more active than those who did not. Ask how many of the other 24 would need to meet the target for a majority. Try 8, then 9 on the slider.',
 card:review('Cross-sectional surveys',
  'Record how many eligible people respond. Follow up a sample of nonrespondents and compare them with respondents.',
  'Who was invited, who replied and how could their activity levels differ?',[3],[],
  'The response rate was 16 of 40 (40%). Low participation alone cannot tell us the size or direction of bias.')
};
export const smokingHistory={
 ...common,title:'Smoking and lung cancer',questionTitle:'Smoking and Lung Cancer',
 prompt:()=>poll('smoking',
  'Researchers recorded the smoking status of 2,000 adults at enrolment. All were free of lung cancer. The researchers followed everyone for ten years.',
  'What is the 10-year risk ratio for lung cancer comparing people who smoked at baseline with those who did not?',
  ['0.25','2.00','4.00','4.80']),
 revealLabel:'Calculate the risk ratio',
 advanceLabels:['Show changes in smoking status','Compare smoking histories'],
 frames:[
  reveal('How do we calculate the risk ratio?',
   'The 10-year risk of lung cancer was four times as high in people who smoked at baseline as in those who did not. What might a single smoking assessment miss?',
   visual('smoking',1)),
  reveal('Did the same people smoke at each visit?',
   'By year 3, 200 people had quit and 200 had started or resumed smoking. By year 6, both counts had risen to 300. All 80 lung cancer diagnoses occurred after the year 6 visit.',
   visual('smoking',2,1)),
  reveal('Why measure smoking more than once?',
   'Using baseline status to describe smoking at year 6 would misclassify 600 people. The two ratios answer different questions. One compares everyone by baseline status. The other compares only people with consistent reports.',
   visual('smoking',3))
 ],
 presenterNote:'Ask participants to calculate the ratio using the two baseline groups. Then use the slider to compare years 3 and 6. Ask what a single measurement misses. Both calculations use the same cohort but answer different questions.',
 card:review('Cohort studies with exposures that change over time',
  'Repeat smoking assessments before the outcome occurs. Record when people start or quit, how much they smoke and their earlier smoking history.',
  'When was smoking measured? Can the available data distinguish baseline smoking, changes during follow-up and cumulative exposure?',[9,10],[],
  'Baseline status answers the first question. Three visits still cannot establish continuous exposure between visits. These fictional figures do not estimate the causal effect of quitting or starting smoking.')
};

const statuses={A:'Developed diarrhoea',B:'Remained well'};
const kioskAnswers=['Yes','No','Cannot determine'];
export const kioskInterview={
 ...common,title:'Water at the college kiosk',questionTitle:'Water at the College Kiosk',
 arms:['A','B'],readings:statuses,options:kioskAnswers,
 prompt:({a})=>poll('kiosk',
  'During an outbreak investigation, a student who '+statuses[a].toLowerCase()+' gave this account.',
  'Did the student drink water from the kiosk?',kioskAnswers),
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
  'Researchers followed 1,000 coffee drinkers and 1,000 non-drinkers for the same period. In each group, 50% smoked. The analysis adjusted for smoking status.',
  'Has this adjustment fully accounted for smoking?',
  ['Yes, the same proportion smoked in both groups','We need to know how much people smoked','Yes, both groups were the same size']),
 revealLabel:'Compare smoking intensity',advanceLabels:['Adjust for smoking intensity'],
 frames:[
  reveal('Who smoked more heavily?',
   'Four times as many coffee drinkers smoked heavily. Within each smoking category, both groups had the same risk of lung cancer. What would happen if the two groups had the same mix of smokers?',
   visual('coffee',1)),
  reveal('What is the risk ratio after adjusting for smoking intensity?',
   'Adjusting for smoking status alone left the risk ratio at 2.04. When we gave both groups the same distribution of smoking intensity, the risk ratio fell to 1.00. This illustrates residual confounding.',
   visual('coffee',2))
 ],
 presenterNote:'Compare coffee drinkers with non-drinkers. Both groups have 50% smokers. Apply the pooled smoking distribution to each group and add the expected cases. Ask participants to divide the two risks.',
 card:review('Observational cohort and case-control studies',
  'Measure important confounders in enough detail and model their relationships with the outcome appropriately.',
  'Which smoking variables were measured and how were they included in the analysis?',[14],[12],
  'The numbers are simulated. They illustrate residual confounding and cannot establish the effect of coffee on health.')
};

export const factoryStudy={
 ...common,title:'Six months at the factory',questionTitle:'Six Months at the Factory',
 prompt:()=>poll('factory',
  'A factory introduced a new chemical to the manufacturing pathway. Researchers followed 10,000 newly exposed workers and 10,000 comparable unexposed workers. All attended the six-month assessment.',
  'Do these results rule out a difference in cancer risk?',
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
