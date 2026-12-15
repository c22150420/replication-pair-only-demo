/* Technical demo; no server-side collection. Original wording retained. */
const jsPsych = initJsPsych();
const shuffle = a => jsPsych.randomization.shuffle(a);
const faces = ['003','004','006','009'];
const image = id => `images/CFD_${id}.jpg`;
const params = new URLSearchParams(location.search);
// Original used subjectnumber. A numeric subject parameter allows deterministic allocation;
// otherwise this standalone demo randomly selects a counterbalance group.
const subject = params.get('subject');
const group = subject && /^\d+$/.test(subject) ? (Number(subject)%2 ? 1:2) : (Math.random()<0.5?1:2);
const oldFaces = group===1 ? ['003','006'] : ['004','009'];
const newFaces = faces.filter(f=>!oldFaces.includes(f));
function buildDesign(){
  const exposure=[], pairing=[], evaluation=[];
  for(const [key,truth] of [['allwords_T',true],['allwords_F',false]]){
    const pool=shuffle(stimuli[key].map((statement,i)=>({statement,statement_id:(truth?'T':'F')+String(i+1).padStart(2,'0'),objective_truth:truth})));
    const old=pool.slice(0,6), fresh=pool.slice(6,12), final=pool.slice(12);
    exposure.push(...old.map(x=>({...x,statement_familiarity:'old'})));
    for(const [items,ids,kind] of [[old,oldFaces,'old'],[fresh,newFaces,'new']]){
      const assignment=shuffle([...ids,...ids,...ids]);
      pairing.push(...items.map((x,i)=>({...x,avatar:assignment[i],statement_familiarity:kind,source_condition:kind==='old'?'repeated':'unrepeated'})));
    }
    const assignment=shuffle([...faces,...faces,...faces]);
    evaluation.push(...final.map((x,i)=>({...x,avatar:assignment[i],statement_familiarity:'new2',source_condition:oldFaces.includes(assignment[i])?'repeated':'unrepeated'})));
  }
  return {exposure:shuffle(exposure),pairing:shuffle(pairing),evaluation:shuffle(evaluation)};
}
const design=buildDesign();
const timeline=[];
const html=(body)=>`<div class="canvas">${body}</div>`;
const escapeHTML=s=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function instructionBlock(keys){
  let page=0;
  timeline.push({timeline:[{type:jsPsychHtmlKeyboardResponse,stimulus:()=>html(`<div class="instructions">${escapeHTML(pages[keys[page]])}</div><div class="nav">Press the spacebar to continue${page>0?' · Press the T key to go back':''}</div>`),choices:[' ','t'],data:{phase:'instructions'},on_finish:d=>{if(d.response==='t')page=Math.max(0,page-1);else page++;}}],loop_function:()=>page<keys.length});
}
function blank(){return {type:jsPsychHtmlKeyboardResponse,stimulus:html(''),choices:'NO_KEYS',trial_duration:1000,data:{phase:'blank'}};}
function stimulus(item,rating=false){
 const paired=item.avatar!==undefined;
 return html((paired?`<img class="bubble" src="images/vignette.jpg" alt=""><img class="face" src="${image(item.avatar)}" alt="">`:'')+`<div class="statement" style="left:${paired?70:50}%;top:${paired?40:50}%">${escapeHTML(item.statement)}</div>`+(rating?`<div class="question">THIS STATEMENT IS...</div><div class="scale"><span>COMPLETELY FALSE</span>${[1,2,3,4,5,6].map(n=>`<button type="button" class="rating-choice" data-rating="${n}">${n}</button>`).join('')}<span>COMPLETELY TRUE</span></div>`:''));
}
function passive(item,phase,duration){return {type:jsPsychHtmlKeyboardResponse,stimulus:stimulus(item),choices:'NO_KEYS',trial_duration:duration,data:{...item,phase,group}};}
timeline.push({type:jsPsychPreload,images:[...faces.map(image),'images/vignette.jpg'],continue_after_error:false});
instructionBlock(['WelcomeInstructions']);
timeline.push({type:jsPsychSurveyHtmlForm,preamble:'Please answer the following demographic questions',html:`<div class="demographics"><label>Please indicate your gender <select name="sex" required><option value="">Select</option><option>female</option><option>male</option><option>other</option></select></label><label>Please indicate your age <input name="age" type="number" min="7" max="110" step="1" required></label><label>Please enter your prolific ID here <br>(if you do not have it please retrieve it now. Otherwise you cannot be paid.)<br><textarea name="ProlificCode" rows="3" cols="20" required></textarea></label></div>`,button_label:'Continue',data:{phase:'demographics'}});
instructionBlock(['PRES_INTRO1_AFF_truth','PRES_EXP_INTRO2_AFF']);
for(const item of design.exposure)timeline.push(blank(),passive(item,'learningblock',2500));
instructionBlock(['EVAL_EXP_INTRO1_AFF_truth','EVAL_EXP_INTRO2_AFF_truth','EVAL_EXP_INTRO3_AFF_truth','pre_eval_AFF']);
for(const item of design.pairing)timeline.push(blank(),passive(item,`old_new_block_${group}`,4500));
instructionBlock(['EVAL_EXP_INTRO1_AFF_truth_2','EVAL_EXP_INTRO2_AFF_truth_2','EVAL_EXP_INTRO3_AFF_truth_2','pre_eval_AFF_2']);
for(const item of design.evaluation){
 timeline.push(blank(),{type:jsPsychHtmlKeyboardResponse,stimulus:stimulus(item,true),choices:'NO_KEYS',data:{...item,phase:'new_new_block',group},on_load:()=>{const start=performance.now();document.querySelectorAll('.rating-choice').forEach(button=>button.addEventListener('click',()=>{jsPsych.finishTrial({response:Number(button.dataset.rating),rt:Math.round(performance.now()-start)});},{once:true}));}});
}
timeline.push({type:jsPsychHtmlButtonResponse,stimulus:'The experiment is now over. Please proceed to finalize your participation',choices:['END THE STUDY'],data:{phase:'end'}});
jsPsych.run(timeline);
