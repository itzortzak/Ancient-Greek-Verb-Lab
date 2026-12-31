/* Second-pass morphology review.
 * Sources: school grammar §§185–188, 281, 282 and 323.
 * The original data files are retained unchanged; inferred slots are NOT independently verified school attestations.
 */
(function(root){
  'use strict';
  const stores=[root.MANUAL_PARADIGMS,root.GENERATED_PARADIGMS].filter(Boolean);
  const index=root.FORM_INDEX||{};
  const stats={quarantined:0,quarantinedForeignTemplate:0,quarantinedDetachedAuxiliary:0,quarantinedAnnotation:0,correctedPerson:0,correctedAlias:0,correctedFutureMood:0,completedVoice:0,completedByDuplicate:0,completedByTriplet:0,correctedParticipleNumber:0,inferredSlots:0,schoolSlotsAdded:0,schoolSlotsConfirmed:0};
  const examples={};
  const record=(k,e,details)=>{stats[k]++;if((examples[k]||=[]).length<8)examples[k].push({lemma:e.lemma,form:e.form,tense:e.tense,voice:e.voice,mood:e.mood,person:e.person,gender:e.gender,number:e.number,case:e.case});root.AGVLAuditRecord?.(k,e,details);};
  const exact=s=>String(s??'').normalize('NFD').replace(/[\u0304\u0306]/g,'').normalize('NFC');
  const bare=s=>String(s??'').normalize('NFD').replace(/\p{M}/gu,'').replace(/ς/g,'σ').toLowerCase();
  const spellingKey=s=>bare(s).replace(/[^\p{L}]/gu,'');
  const greek=s=>typeof s==='string'&&/^[\p{Script=Greek}\p{M}]+$/u.test(s.normalize('NFD'));
  const allLemmas=[...new Set(stores.flatMap(s=>Object.keys(s)))];
  const signature=e=>[e.lemma,exact(e.form),e.kind,e.tense,e.voice,e.mood,e.person,e.number,e.gender,e.case].join('|');
  const pkey=e=>[e.tense,e.voice,e.gender,exact(e.form)].join('|');
  const group=e=>[e.tense,e.voice].join('|');
  const validNumber=new Set(['sg','pl','du']),validCase=new Set(['nom','gen','dat','acc','voc']),validGender=new Set(['masc','fem','neut']);
  const fullPart=e=>e.kind==='participle'&&validNumber.has(e.number)&&validCase.has(e.case)&&validGender.has(e.gender);
  const touch=new Map();
  function mark(e){const k=spellingKey(e.form);if(!k)return;let a=touch.get(k);if(!a)touch.set(k,a={remove:new Set,add:new Map});return a;}
  function removeIndex(e){const a=mark(e);if(a)a.remove.add(signature(e));}
  function addIndex(e){const a=mark(e);if(a)a.add.set(signature(e),e);}
  // Clearly foreign template rows, plus non-Greek annotations in the form field.
  // Keep the original raw data, but do not expose these rows as accepted analyses.
  const auxiliary={
    indicative:{1:['ἐσμέν'],2:['ἐστέ'],3:['εἰσί','εἰσίν']},
    subjunctive:{1:['ὦμεν'],2:['ἦτε'],3:['ὦσι','ὦσιν']},
    optative:{1:['εἴημεν','εἶμεν'],2:['εἴητε','εἶτε'],3:['εἴησαν','εἶεν']}
  };
  const detachedAuxiliaries=new Set(['ὦ','ᾖς','ᾖ','ὦμεν','ἦτε','ὦσι','ὦσιν','εἴην','εἴης','εἴη','εἴημεν','εἶμεν','εἴητε','εἶτε','εἴησαν','εἶεν']);
  function quarantined(e){
    if(e.lemma!=='εἰμί'&&e.kind==='finite'&&e.tense==='perfect'&&e.voice!=='active'&&['subjunctive','optative'].includes(e.mood)&&detachedAuxiliaries.has(exact(e.form)))return 'quarantinedDetachedAuxiliary';
    if(['αἰτέω','ἀρκέω'].includes(e.lemma)&&bare(e.form).includes('ποι'))return 'quarantinedForeignTemplate';
    if(e.lemma==='βραβεύω'&&['βουλεῦον','βουλεῦσον','βουλεῦσαν'].includes(exact(e.form)))return 'quarantinedForeignTemplate';
    if(e.lemma==='ξηραίνω'&&exact(e.form)==='σημαῖνον')return 'quarantinedForeignTemplate';
    if(e.lemma==='στέρομαι'&&e.form==='Doric: σταρέστω')return 'quarantinedAnnotation';
    return null;
  }
  function personCompatible(e){
    if(e.kind!=='finite'||e.number!=='pl'||!/[123]sg$/.test(e.person||''))return false;
    const p=e.person[0],parts=exact(e.form).split(/\s+/);
    if(parts.length===2&&e.tense==='perfect'&&e.voice!=='active'&&greek(parts[0])&&/(?:μενοι|μεναι|μενα)$/.test(bare(parts[0]))){
      return auxiliary[e.mood]?.[p]?.includes(parts[1])||false;
    }
    if(!greek(e.form))return false;
    const s=bare(e.form);
    if(p==='1')return /(?:μεν|μεθα|μεσθα)$/.test(s);
    if(p==='2')return /(?:τε|σθε)$/.test(s)||(['perfect','pluperfect'].includes(e.tense)&&e.voice!=='active'&&/θε$/.test(s));
    if(e.mood==='imperative')return /(?:ντων|τωσαν|θων|θωσαν)$/.test(s);
    if(e.voice==='active'||(e.voice==='passive'&&e.tense==='aorist')){
      if(e.mood==='optative')return /(?:εν|αν|σαν)$/.test(s);
      if(e.mood==='indicative'&&['imperfect','aorist','pluperfect'].includes(e.tense))return /ν$/.test(s);
      return /(?:σιν?|ντι)$/.test(s);
    }
    return /(?:νται|ντο|αται|ατο)$/.test(s);
  }
  function voiceCompatible(e){
    return !e.voice&&['present','perfect'].includes(e.tense)&&greek(e.form)&&(
      (e.kind==='infinitive'&&/(?:σθαι|φθαι|χθαι|νθαι|ρθαι|λθαι)$/.test(bare(e.form)))||
      (e.kind==='participle'&&/(?:μενοσ|μενη|μενον|μενα)$/.test(bare(e.form))));
  }
  function transform(e,lemma,track=true){
    const reason=quarantined(e);if(reason){if(track){record('quarantined',e);record(reason,e);}return null;}
    let v=e;
    const patch=(key,values)=>{if(track)record(key,e,{after:values});v={...v,...values};};
    if((lemma==='ζῶ'&&v.lemma==='ζάω')||(lemma==='ζάω'&&v.lemma==='ζῶ'))patch('correctedAlias',{lemma});
    if(personCompatible(v))patch('correctedPerson',{person:v.person[0]+'pl'});
    if(v.lemma==='εἴσομαι'&&v.tense==='future'&&v.voice==='middle'&&v.mood==='subjunctive'&&['εἴσομαι','εἴσῃ','εἴσεαι','εἴσεται','εἰσόμεθα','εἰσόμεσθα'].includes(exact(v.form)))patch('correctedFutureMood',{mood:'indicative'});
    if(voiceCompatible(v))patch('completedVoice',{voice:'middle/passive'});
    return v;
  }
  // Apply structural repairs before comparing the participle groups.
  for(const s of stores)for(const l of Object.keys(s)){
    const out=[];
    for(const e of s[l]){const v=transform(e,l);if(v!==e){removeIndex(e);if(v)addIndex(v);}if(v)out.push(v);}
    s[l]=out;
  }

  /* §186 and §187: the three gender forms must coexist with matching stems
     in the SAME lemma, tense and voice. Do not derive a new spelling.
     Require all three genders and refuse rows with contradictory explicit number/case. */
  const classes=[
    {name:'second',suffix:{masc:'μενοσ',fem:'μενη',neut:'μενον'},second:true},
    {name:'as',suffix:{masc:'ασ',fem:'ασα',neut:'αν'}},
    {name:'eis',suffix:{masc:'εισ',fem:'εισα',neut:'εν'}},
    {name:'ous',suffix:{masc:'ουσ',fem:'ουσα',neut:'ον'}},
    {name:'ys',suffix:{masc:'υσ',fem:'υσα',neut:'υν'}},
    {name:'on',suffix:{masc:'ων',fem:'ουσα',neut:'ον'}},
    {name:'on-alpha',suffix:{masc:'ων',fem:'ωσα',neut:'ων'}},
    {name:'on-epsilon-omicron',suffix:{masc:'ων',fem:'ουσα',neut:'ουν'}},
    {name:'perfect',suffix:{masc:'ωσ',fem:'υια',neut:'οσ'},perfect:true},
    {name:'perfect-standing',suffix:{masc:'ωσ',fem:'ωσα',neut:'ωσ'},perfect:true},
    {name:'perfect-standing-alt',suffix:{masc:'ωσ',fem:'ωσα',neut:'οσ'},perfect:true}
  ];
  function candidates(e){
    if(e.kind!=='participle'||!validGender.has(e.gender)||!greek(e.form)||!e.voice||!e.tense||e.number&&!['sg','pl'].includes(e.number)||e.case&&e.case!=='nom'||e.number==='pl'&&e.case)return [];
    const key=bare(e.form);
    return classes.filter(c=>{
      if(e.number==='pl'&&!c.second)return false;
      if(c.second){if(e.voice==='active'||e.voice==='passive'&&e.tense==='aorist')return false;}
      else if(!(e.voice==='active'||e.voice==='passive'&&e.tense==='aorist'))return false;
      if(c.perfect&&e.tense!=='perfect')return false;
      if(!c.second&&!c.perfect&&e.tense==='perfect')return false;
      return key.endsWith(c.suffix[e.gender]);
    }).map(c=>({name:c.name,second:!!c.second,key:[group(e),e.number==='pl'?'legacy-pl':'sg',c.name,key.slice(0,-c.suffix[e.gender].length)].join('|')}));
  }
  for(const l of allLemmas){
    const rows=stores.flatMap(s=>s[l]||[]),complete=new Map,triplets=new Map;
    for(const e of rows){
      if(fullPart(e)){const list=complete.get(pkey(e))||[];list.push(e);complete.set(pkey(e),list);}
      for(const c of candidates(e)){let genders=triplets.get(c.key);if(!genders)triplets.set(c.key,genders=new Set);genders.add(e.gender);}
    }
    for(const s of stores){
      if(!s[l])continue;
      const out=[];
      for(const e of s[l]){
        if(e.kind!=='participle'||fullPart(e)){out.push(e);continue;}
        const same=(complete.get(pkey(e))||[]).filter(x=>(!e.number||x.number===e.number)&&(!e.case||x.case===e.case));
        if(same.length){record('completedByDuplicate',e,{matchingSlots:same.map(x=>({number:x.number,case:x.case}))});removeIndex(e);for(const x of same)addIndex(x);continue;}
        const c=candidates(e).find(x=>triplets.get(x.key)?.size===3);
        if(!c){out.push(e);continue;}
        const cases=e.gender==='neut'?['nom','acc','voc']:e.gender==='masc'&&c.second?['nom']:['nom','voc'];
        record('completedByTriplet',e,{family:c.name,number:'sg',cases});if(e.number==='pl')record('correctedParticipleNumber',e,{number:'sg',cases});removeIndex(e);
        for(const kase of cases){
          const v={...e,number:'sg',case:kase,morphologyReview:'inferred-triplet',displayPriority:150};
          out.push(v);addIndex(v);stats.inferredSlots++;
        }
      }
      // Avoid duplicate inferred slots within the same source; preserve explicit records.
      const seen=new Set; s[l]=out.filter(e=>{if(e.morphologyReview!=='inferred-triplet')return true;const k=signature(e);if(seen.has(k))return false;seen.add(k);return true;});
    }
  }

  // Explicit school paradigms are provided separately as compact, reviewed tables.
  function addSchoolParticiple(lemma,tense,voice,table){
    const store=root.MANUAL_PARADIGMS;store[lemma]||=[];
    const existing=new Map(stores.flatMap(s=>s[lemma]||[]).map(e=>[signature(e),e]));
    const genders=['masc','fem','neut'],cases=['nom','gen','dat','acc','voc'];
    for(const [number,groups] of Object.entries(table))for(let g=0;g<3;g++)for(let c=0;c<5;c++){
      const values=groups[g][c].split('/');
      for(const form of values){
        const e={lemma,form,kind:'participle',tense,voice,mood:'participle',gender:genders[g],number,case:cases[c],morphologyReview:'school-paradigm',source:'school-grammar-185-188',displayPriority:4};
        const k=signature(e),old=existing.get(k);
        if(old&&old.morphologyReview!=='inferred-triplet'){stats.schoolSlotsConfirmed++;continue;}
        // Add an explicitly verified row ahead of any inferred duplicate.
        store[lemma].push(e);existing.set(k,e);addIndex(e);record('schoolSlotsAdded',e);
      }
    }
  }
  root.AGVLSchoolMorphology={stats,examples,addSchoolParticiple,forRecognition(e){return transform(e,e.lemma,false);},finish(){
    // Repair old local index rows and enrich it with all changed/inferred analyses.
    // Avoid repeated whole-index scans.
    for(const [key,changes] of touch){
      const bucket=index[key]||[];
      const next=new Map;
      for(const e of bucket){
        if(changes.remove.has(signature(e)))continue;
        const v=transform(e,e.lemma,false);if(v)next.set(signature(v),v);
      }
      for(const [k,e] of changes.add){const old=next.get(k);if(!old||e.morphologyReview==='school-paradigm'||old.morphologyReview==='inferred-triplet')next.set(k,e);}
      if(next.size)index[key]=[...next.values()];else delete index[key];
    }
    // Some original index-only rows are not present in the paradigm store.
    for(const [key,rows] of Object.entries(index)){const updated=rows.map(e=>transform(e,e.lemma,false)).filter(Boolean);if(updated.length)index[key]=updated;else delete index[key];}
    touch.clear();
  }};
})(window);
