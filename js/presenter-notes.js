// These discussion prompts belong to the presenter. Keep them outside the
// exercise frames and teaching cards, which are shared with the projector.
export const presenterNotes={
 A1:{
  name:'Sampling bias',
  definition:'The way people are selected systematically leaves parts of the target population underrepresented.',
  example:'A district estimates immunisation coverage by surveying only villages near health centres. Families living farther away have no chance of being included.',
  question:'How is leaving out whole neighbourhoods different from getting a different estimate with each random draw?'
 },
 A2:{
  name:'Volunteer bias',
  definition:'People who choose to take part may differ from the wider population in ways that affect the result.',
  example:'Researchers assess vaccine acceptance by asking parents who volunteered to attend a vaccination awareness session.',
  question:'Even if every parent in the room answered, whose views would still be missing?'
 },
 A11:{
  name:'Nonresponse bias',
  definition:'The estimate is distorted when people who reply differ from those who do not on the very thing being measured.',
  example:'All parents receive a vaccination survey. Parents of fully vaccinated children reply more often, making coverage look higher than it is.',
  question:'Who chose to attend the workshop? Who was emailed the survey link, and who replied?'
 },
 A3:{
  name:'Survivorship bias',
  definition:'Studying only survivors can hide characteristics of those who did not survive.',
  example:'Researchers interview snakebite survivors about how long it took to reach hospital. They miss people who died on the way, potentially overlooking the longest delays.',
  question:'Whose journey to hospital will never appear in these interviews?'
 },
 A5B:{
  name:'Survivorship bias',
  definition:'When we start with people who are alive today, we miss those who died earlier.',
  example:'Suppose you conduct a cross-sectional study among people aged 80 years and above. You find that many are lifelong smokers with no major health problems. You might conclude that smoking has little effect on longevity. But smokers who died before age 80 could never enter your study. By looking only at those who survived despite smoking, you could underestimate its harmful effects.',
  question:'Can we tell whether smoking affects the chance of reaching 80 by studying only people who have already reached 80?'
 },
 A6:{
  name:'Prevalent-user bias',
  definition:'People still taking a medicine are more likely to be those who tolerated it. Those prone to side effects may have stopped early, a process called depletion of susceptibles.',
  example:'A survey asks women currently taking iron tablets about nausea. It misses women who stopped taking the tablets because of nausea.',
  question:'Who should we include to understand side effects among everyone who started treatment?'
 },
 A7:{
  name:'Selective retention',
  definition:'People who finish a study may already differ from those who leave. This is a warning sign for attrition bias.',
  example:'People who complete a weight-loss programme may have been more motivated at enrolment than those who dropped out.',
  question:'If the finishers did better on the very first question, what might that tell us about who stayed?'
 },
 A8:{
  name:'Attrition bias',
  definition:'Loss to follow-up can distort a result when the chance of being followed up depends on how people are doing.',
  example:'People who resume smoking stop returning to a smoking cessation clinic. Counting only those who return makes the quit rate look higher.',
  question:'Would losing 30% of participants necessarily introduce bias? What would you want to know about them?'
 },
 A10B:{
  name:'Berkson’s bias (collider bias)',
  definition:'Hospital admission is a collider because either serious injury can lead to it. Restricting the comparison to admitted riders creates an apparent link between helmet use and leg injury.',
  example:'Either severe diarrhoea or pneumonia can lead to admission. Among hospitalised children, the two illnesses may appear inversely related even if they are unrelated in the community.',
  question:'In the original comparison, eight riders in each group were admitted with leg injuries. Why did they account for 80% in one group and 40% in the other?'
 },
 B1:{
  name:'Leading question bias',
  definition:'The wording of a question steers people towards a particular answer.',
  example:'“How severe were your symptoms after vaccination?” assumes the person had symptoms.',
  related:{
   name:'Anchoring bias',
   definition:'An initial number pulls later estimates towards it.',
   example:'“Did you wait about 60 minutes?” may influence how patients estimate their waiting time at the outpatient clinic.'
  },
  question:'The wording, speed limit and star changed together. Can we tell which cue influenced the estimates?'
 },
 B7:{
  name:'Social desirability bias',
  definition:'People may report the behaviour they think others will approve of.',
  example:'Patients may underreport missed doses of TB medication when their own healthcare worker asks about adherence.',
  question:'Could the wording change how willing someone is to admit missing a dose?'
 },
 B8:{
  name:'Interviewer bias from unequal probing',
  definition:'When interviewers probe more in one group, they can collect more information from that group.',
  example:'Interviewers repeatedly ask mothers of babies with birth defects about medicines taken during pregnancy. They ask other mothers only once.',
  question:'Would the difference persist if both groups received the same prompts?'
 },
 B3:{
  name:'Framing effect',
  definition:'How we describe something can influence how people perceive and rate it.',
  example:'Two groups taste the same water. One is told it is premium bottled mineral water. The other is told it is treated municipal tap water. Both rate its taste and quality.',
  question:'If the water was identical, how might the label have influenced their ratings?'
 },
 B2:{
  name:'Observer bias',
  definition:'Expectations can influence how assessors apply the same assessment criteria.',
  example:'Two groups use the same checklist to grade a photograph of a village street. One hears that the village won a sanitation award. The other hears about complaints of poor sanitation.',
  question:'Would both groups apply the same standard of cleanliness to the same photograph?'
 },
 B9:{
  name:'Observer bias from a prior opinion',
  definition:'Another assessor’s opinion can influence how someone interprets an ambiguous finding.',
  example:'A radiologist reviewing a borderline chest X-ray sees a senior colleague’s report suggesting TB and may be more likely to call the film abnormal.',
  question:'How could we obtain two independent readings?'
 },
 B10:{
  name:'Observer expectancy bias',
  definition:'What observers expect to find can influence the patterns they see.',
  example:'Two surveillance officers see the same fever cases on a map. The officer told about previous outbreaks may be more likely to flag a cluster.',
  question:'How could we decide whether a cluster is unusual without relying on visual impressions alone?'
 },
 B4:{
  name:'Surveillance bias',
  definition:'Looking more often or for longer gives one group more chances to have disease detected.',
  example:'Village A screens for malaria every month. Village B screens once a year. Both use the same test, but Village A records more cases.',
  question:'Before comparing case counts, what would you check about how often each village was screened?'
 },
 B5:{
  name:'Detection bias',
  definition:'Different methods of detecting the same outcome can make one group appear to have more disease.',
  example:'Two villages screen for malaria on the same day. One uses a more sensitive test and detects more infections.',
  question:'Could the villages have the same prevalence even if one test finds more infections?'
 },
 B11:{
  name:'Differential outcome misclassification',
  definition:'Errors in deciding who has the disease differ according to exposure.',
  example:'After a wedding, mild nausea alone does not meet the case definition. Investigators still count it as food poisoning more often among guests who ate the suspected ice cream.',
  question:'Would you count the same symptoms as a case if you did not know what the guest ate?'
 },
 B15:{
  name:'Differential exposure misclassification',
  definition:'Errors in recording an exposure differ according to whether the person became ill.',
  example:'A wedding guest says, “I was served ice cream.” Investigators are more likely to record that the guest ate it if they know the guest became ill.',
  question:'Did the guest confirm eating it, or did the investigator fill in the gap?'
 },
 B14:{
  name:'Exposure misclassification over time',
  definition:'A baseline measurement can misrepresent later exposure when people change their behaviour.',
  example:'A study records cooking fuel once. Ten years later it still counts households that switched to LPG as firewood users.',
  question:'Are we comparing people by their fuel at enrolment or by what they used throughout follow-up?'
 },
 D1:{
  name:'Reverse causation',
  definition:'The outcome or its early symptoms can change the behaviour we are studying as a possible cause.',
  example:'A survey finds more hypertension among people who eat less salt. Many reduced their salt intake after their diagnosis.',
  question:'Which came first, the change in diet or the diagnosis?'
 },
 D2:{
  name:'Inadequate follow-up duration',
  definition:'A study may end before the outcome has had time to develop, even if every participant returns.',
  example:'Researchers follow workers newly exposed to asbestos for one year and conclude that there is no increased cancer risk.',
  question:'If every worker attended the assessment, what important limitation would still remain?'
 },
 C1:{
  name:'Confounding',
  definition:'A third factor influences both the exposure and the outcome, distorting the comparison.',
  example:'Tea drinkers appear to have a higher risk of lung cancer. They also smoke more, which could explain the association.',
  related:{
   name:'Simpson’s paradox',
   definition:'The overall comparison reverses when we compare people within each subgroup.',
   example:'A referral hospital has lower mortality in each severity group but higher mortality overall because it receives more critically ill patients.'
  },
  question:'How did the mix of patients affect the overall ranking of the hospitals?'
 },
 C2:{
  name:'Residual confounding',
  definition:'Some confounding remains after adjustment when a factor is measured or accounted for too crudely.',
  example:'Researchers adjust for age using only two categories, under 60 and 60 or older. Within the older category, one group is mostly 61-year-olds and the other mostly 85-year-olds.',
  question:'How could age still affect the comparison after this adjustment?'
 },
 B6Final:{
  name:'Recall bias',
  definition:'Recall bias occurs when groups differ systematically in how accurately they remember past exposures.',
  example:'After a wedding, guests who develop food poisoning may remember eating the ice cream more clearly than guests who stayed well.',
  question:'Who supplied the detail this time, the guest remembering the meal or the investigator interpreting the account?'
 }
};

// Use the active run, even if the presenter has already selected another
// demonstration for the next vote.
export function teachingNoteHTML(id,escape){
 const note=presenterNotes[id];
 if(!note)return '';
 const concept=({name,definition,example})=>
  '<section><h3>'+escape(name)+'</h3><p>'+escape(definition)+'</p>'+
  '<p><strong>Public health example</strong> '+escape(example)+'</p></section>';
 return '<aside class="teaching-note" aria-label="Presenter teaching note">'+
  '<p class="eyebrow">Teaching note · Presenter only</p>'+
  '<div class="teaching-concepts">'+concept(note)+(note.related?concept(note.related):'')+'</div>'+
  '<p class="teaching-question"><strong>Ask the audience</strong> '+escape(note.question)+'</p></aside>';
}
