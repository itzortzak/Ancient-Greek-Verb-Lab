/* Targeted corrections supported by the official school grammar and textbooks.
   Loaded after the original patches. No claims of exhaustive philological validation. */
(function(root) {
  'use strict';
  const baseKey = value => String(value || '').normalize('NFD').replace(/\p{M}/gu,'').replace(/ς/g,'σ').toLowerCase();
  const exact = value => String(value || '').normalize('NFD').replace(/[\u0304\u0306]/g,'').normalize('NFC');
  const stores = [root.MANUAL_PARADIGMS,root.GENERATED_PARADIGMS].filter(Boolean);
  const index = root.FORM_INDEX || {};
  const rules = [
    {lemma:'εὑρίσκω',kind:'finite',tense:'aorist',voice:'active',mood:'imperative',person:'2sg',number:'sg',old:'εὕρε',form:'εὑρέ'},
    {lemma:'εἰμί',kind:'finite',tense:'present',voice:'active',mood:'imperative',person:'3pl',number:'pl',old:'ὂντων',form:'ὄντων'},
    {lemma:'λέγω',kind:'infinitive',tense:'aorist',voice:'passive',old:'εἰπεῖν',form:'λεχθῆναι'},
    {lemma:'ὁράω',kind:'finite',tense:'aorist',voice:'active',mood:'imperative',person:'2sg',number:'sg',form:'ἰδέ'},
  ];
  const fields=['lemma','kind','tense','voice','mood','person','number'];
  const matches=(e,r)=>fields.every(f=>r[f]===undefined||e[f]===r[f]);
  const sig=e=>[...fields.map(f=>e[f]||''),exact(e.form)].join('|');
  root.AGVLGrammarCorrections=Object.freeze({
    forRecognition(entry) {
      const rule=rules.find(r=>r.old&&matches(entry,r)&&exact(entry.form)===r.old);
      // A replacement with a different spelling key is already in the local index.
      if(rule&&baseKey(rule.old)!==baseKey(rule.form))return null;
      return rule?{...entry,form:rule.form}:entry;
    }
  });
  for(const rule of rules){
    const changed=[];
    for(const store of stores){
      const records=store[rule.lemma];
      if(!Array.isArray(records))continue;
      for(let i=0;i<records.length;i++){
        const entry=records[i];
        if(rule.old&&matches(entry,rule)&&exact(entry.form)===rule.old){
          records[i]={...entry,form:rule.form,source:'school-grammar-correction',displayPriority:5};changed.push(records[i]);
        }
      }
    }
    const meta=Object.fromEntries(fields.filter(f=>rule[f]!==undefined).map(f=>[f,rule[f]]));
    if(!changed.length&&!stores.some(store=>(store[rule.lemma]||[]).some(e=>matches(e,rule)&&exact(e.form)===rule.form))){
      const entry={...meta,form:rule.form,source:'school-grammar-correction',displayPriority:5};
      const target=root.MANUAL_PARADIGMS;
      target[rule.lemma]=target[rule.lemma]||[];
      target[rule.lemma].push(entry);changed.push(entry);
    }
    // Remove the erroneous analysis from the local form index, not unrelated homographs.
    if(rule.old){
      const key=baseKey(rule.old);
      if(Array.isArray(index[key]))index[key]=index[key].filter(e=>!(matches(e,rule)&&exact(e.form)===rule.old));
    }
    for(const e of changed){
      const key=baseKey(e.form);
      const bucket=index[key]||(index[key]=[]);
      if(!bucket.some(x=>sig(x)===sig(e)))bucket.push(e);
    }
  }
})(window);
