(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const panel = $('guidedPractice');
  if (!panel) return;
  let api, questions = [], results = [], index = 0, strict = false, answered = false, completed = false;
  const shuffle = a => { const b = [...a]; for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b; };
  const labels = id => $(id).selectedOptions[0]?.textContent || '';
  const say = s => { $('guidedStatus').textContent = s; };
  function collect() {
    const count = Number($('guidedCount').value);
    const tense = $('guidedTense').value, voice = $('guidedVoice').value, mood = $('guidedMood').value;
    const book = $('gameBookFilter')?.value || 'all';
    const pool = [];
    for (const lemma of shuffle(api.lemmas())) {
      if (!api.appearsInBook(lemma,book)) continue;
      const groups = new Map();
      for (const e of api.entries(lemma)) {
        const kind = e.kind === 'finite' ? e.mood : e.kind;
        if ((tense !== 'all' && e.tense !== tense) || (voice !== 'all' && e.voice !== voice) || (mood !== 'all' && kind !== mood)) continue;
        const description = String(api.descriptor(e) || '').trim();
        if (!description) continue;
        // Group all registered alternatives for the same displayed descriptor.
        const answers = api.alternatives(e.form).filter(a => typeof a === 'string' && a.trim());
        if (!answers.length) continue;
        if (!groups.has(description)) groups.set(description,{lemma:api.lemmaLabel(lemma),description,tense:e.tense,voice:e.voice,mood:kind,answers:new Set()});
        answers.forEach(a => groups.get(description).answers.add(a));
      }
      const candidates = shuffle([...groups.values()]).slice(0,3);
      for (const q of candidates) pool.push({...q,answers:[...q.answers]});
      if (pool.length >= count*3) break;
    }
    return shuffle(pool).slice(0,count);
  }
  function show() {
    const q = questions[index];
    answered = false;
    $('guidedQuestion').hidden = false;
    $('guidedPrompt').textContent = (index+1)+'/'+questions.length+' — '+q.lemma+': '+q.description;
    $('guidedAnswer').value = '';
    $('guidedFeedback').textContent = '';
    $('guidedAnswer').disabled = false;
    $('guidedCheck').disabled = false;
    $('guidedReveal').disabled = false;
    $('guidedNext').disabled = true;
    $('guidedNext').textContent = index+1 === questions.length ? 'Αποτελέσματα' : 'Επόμενη';
    $('guidedAnswer').focus();
  }
  function begin(items, mode, note) {
    if (!items.length) { say('Δεν υπάρχουν διαθέσιμες εγγραφές για αυτά τα φίλτρα.'); return; }
    questions = items;
    results = [];
    index = 0;
    strict = mode;
    completed = false;
    $('guidedResults').hidden = true;
    $('guidedReview').disabled = true;
    $('guidedWorksheet').disabled = false;
    say(note+' · '+items.length+' ερωτήσεις · '+(strict?'Ακριβής πολυτονική γραφή':'Ανοχή σε τόνους και πνεύματα'));
    show();
  }
  function start() {
    if (questions.length && !completed && !window.confirm('Να αντικατασταθεί η τρέχουσα συνεδρία;')) return;
    try {
      const items = collect();
      begin(items,$('guidedStrict').value==='strict', [labels('guidedTense'),labels('guidedVoice'),labels('guidedMood')].join(' · '));
      if(items.length && items.length<Number($('guidedCount').value)) say('Βρέθηκαν μόνο '+items.length+' κατάλληλες εγγραφές. Η συνεδρία περιορίζεται σε αυτές.');
    } catch (error) { console.error(error); say('Δεν ήταν δυνατή η δημιουργία συνεδρίας. Δοκίμασε ξανά.'); }
  }
  function check(reveal) {
    if (answered || !questions[index]) return;
    const input = $('guidedAnswer').value.trim();
    if (!reveal && !input) { $('guidedFeedback').textContent='Γράψε πρώτα μια απάντηση.'; return; }
    const q = questions[index];
    const matched = !reveal && window.AGVLQuestionIntegrity.answerMatches(input,q.answers,strict);
    const exactMatch = !reveal && window.AGVLQuestionIntegrity.answerMatches(input,q.answers,true);
    results.push({q,input,matched,reveal});
    answered = true;
    $('guidedFeedback').textContent = (matched?(exactMatch?'Αντιστοιχεί στην καταχωρισμένη γραφή. ':'Αποδεκτή με ανοχή στους τόνους και στα πνεύματα· έλεγξε την πολυτονική γραφή. '):reveal?'Εμφάνιση λύσης. ':'Δεν αντιστοιχεί στις καταχωρισμένες γραφές. ')+'Καταχωρισμένοι τύποι: '+q.answers.join(' / ');
    $('guidedAnswer').disabled = true;
    $('guidedCheck').disabled = true;
    $('guidedReveal').disabled = true;
    $('guidedNext').disabled = false;
    $('guidedNext').focus();
  }
  function finish() {
    completed = true;
    $('guidedQuestion').hidden = true;
    const target = $('guidedResults');
    target.replaceChildren();
    target.hidden = false;
    const title = document.createElement('h3');
    const correct = results.filter(r=>r.matched).length;
    title.textContent = 'Αποτέλεσμα: '+correct+'/'+results.length+' ('+Math.round(correct/results.length*100)+'%)';
    target.append(title);
    const stats = new Map();
    for(const r of results) {
      const k=JSON.stringify([r.q.tense,r.q.voice,r.q.mood]);
      const item=stats.get(k)||{correct:0,total:0};
      item.total++;if(r.matched)item.correct++;
      stats.set(k,item);
    }
    const groups = document.createElement('ul');
    const translations={present:'Ενεστώτας',imperfect:'Παρατατικός',future:'Μέλλοντας',aorist:'Αόριστος',perfect:'Παρακείμενος',pluperfect:'Υπερσυντέλικος','future perfect':'Συντελεσμένος μέλλοντας',active:'Ενεργητική',middle:'Μέση',passive:'Παθητική','middle/passive':'Μέση / Παθητική',indicative:'Οριστική',subjunctive:'Υποτακτική',optative:'Ευκτική',imperative:'Προστακτική',infinitive:'Απαρέμφατο',participle:'Μετοχή'};
    for(const [key,val] of stats) {
      const li=document.createElement('li');
      li.textContent=JSON.parse(key).map(k=>translations[k]||k).join(' · ')+': '+val.correct+'/'+val.total;
      groups.append(li);
    }
    target.append(groups);
    const missed=results.filter(r=>!r.matched);
    if(missed.length){
      const h=document.createElement('h4');h.textContent='Τύποι προς επανάληψη';target.append(h);
      const list=document.createElement('ol');
      for(const r of missed){const li=document.createElement('li');li.textContent=r.q.lemma+' — '+r.q.description+': '+r.q.answers.join(' / ');list.append(li);}target.append(list);
    }
    $('guidedReview').disabled = !missed.length;
    say('Η συνεδρία ολοκληρώθηκε.');
    title.tabIndex=-1;title.focus();
  }
  function next(){if(!answered)return;if(index+1<questions.length){index++;show();}else finish();}
  function review(){const missed=results.filter(r=>!r.matched).map(r=>r.q);begin(shuffle(missed),strict,'Επανάληψη μη αντιστοιχισμένων απαντήσεων');}
  function worksheet(){
    if(!questions.length)return;
    const lines=['Ancient Greek Verb Lab — Φύλλο εργασίας','Όνομα: __________________  Ημερομηνία: __________','Παράγαγε τους ζητούμενους τύπους.','',...questions.map((q,i)=>(i+1)+'. '+q.lemma+' — '+q.description+'\\n   __________________________'),'','ΕΝΔΕΙΚΤΙΚΕΣ ΚΑΤΑΧΩΡΙΣΜΕΝΕΣ ΑΠΑΝΤΗΣΕΙΣ',...questions.map((q,i)=>(i+1)+'. '+q.answers.join(' / '))];
    const url=URL.createObjectURL(new Blob([lines.join('\n').replace(/\\n/g,'\n')],{type:'text/plain;charset=utf-8'}));
    const a=document.createElement('a');a.href=url;a.download='agvl-worksheet.txt';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  $('guidedStart').addEventListener('click',start);
  $('guidedAnswerForm').addEventListener('submit',e=>{e.preventDefault();check(false);});
  $('guidedReveal').addEventListener('click',()=>check(true));
  $('guidedNext').addEventListener('click',next);
  $('guidedReview').addEventListener('click',review);
  $('guidedWorksheet').addEventListener('click',worksheet);
  window.AGVLGuidedPractice={attach(bridge){api=bridge;panel.hidden=false;}};
})();
