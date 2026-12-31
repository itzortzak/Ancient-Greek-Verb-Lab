/* Inventory and schema audit; not a substitute for checking each form in a source. */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const changeLog=fs.openSync('morphology-changes.jsonl','w');
const w={console,AGVLAuditRecord:(rule,entry,details)=>fs.writeSync(changeLog,JSON.stringify({rule,entry,details})+'\n')};w.window=w;vm.createContext(w);
const html=fs.readFileSync('index.html','utf8');
for(const [,file] of html.matchAll(/<script src="(data\/[^"]+)"/g)){
  if(file.includes('school_corpus'))continue;
  vm.runInContext(fs.readFileSync(file,'utf8'),w,{filename:file});
}
fs.closeSync(changeLog);
const unresolved=fs.openSync('morphology-unresolved.jsonl','w');
const report={paradigms:{},issues:{},kalos:{},fixtures:[],residual:w.AGVLResidualReview,completion:w.AGVLSchoolMorphology?.stats,completionExamples:w.AGVLSchoolMorphology?.examples};
const flags=report.issues;
const flag=(code,e)=>{const entry=flags[code]||={count:0,examples:[]};entry.count++;if(entry.examples.length<8)entry.examples.push(e);fs.writeSync(unresolved,JSON.stringify({issue:code,...e})+'\n');};
const allowed={
  kind:new Set(['finite','infinitive','participle']),
  tense:new Set(['present','imperfect','future','aorist','perfect','pluperfect','future perfect']),
  voice:new Set(['active','middle','passive','middle/passive']),
  mood:new Set(['indicative','subjunctive','optative','imperative']),
  number:new Set(['sg','pl','du']),
  gender:new Set(['masc','fem','neut']),
  case:new Set(['nom','gen','dat','acc','voc'])
};
for(const name of ['MANUAL_PARADIGMS','GENERATED_PARADIGMS']){
  const store=w[name];let rows=0;const kinds={};
  for(const [lemma,entries] of Object.entries(store)){
    assert(Array.isArray(entries));
    for(const entry of entries){
      rows++;const e={lemma,form:entry.form,kind:entry.kind,tense:entry.tense,voice:entry.voice,mood:entry.mood,person:entry.person,number:entry.number,gender:entry.gender,case:entry.case};
      kinds[e.kind]=(kinds[e.kind]||0)+1;
      for(const field of ['kind','tense','voice'])if(!allowed[field].has(e[field]))flag('missingOrUnknown_'+field,e);
      if(!e.form||typeof e.form!=='string')flag('emptyForm',e);
      else {
        const d=e.form.normalize('NFD');
        if(!/\p{Script=Greek}/u.test(d)||/[A-Za-z0-9]/u.test(d))flag('unexpectedFormCharacters',e);
        if(/\p{M}{4,}/u.test(d))flag('fourOrMoreConsecutiveMarks',e);
      }
      if(entry.lemma!==lemma)flag('lemmaMismatch',e);
      if(e.kind==='finite'){
        if(!allowed.mood.has(e.mood)||!allowed.number.has(e.number)||!/[123](sg|pl|du)$/.test(e.person||''))flag('incompleteFinite',e);
        if(e.person?.slice(1)!==e.number)flag('personNumberMismatch',e);
        if(e.mood==='imperative'&&e.person?.startsWith('1'))flag('firstPersonImperative',e);
        if(['imperfect','pluperfect'].includes(e.tense)&&e.mood!=='indicative')flag('historicalTenseNonIndicative',e);
        if(['future','future perfect'].includes(e.tense)&&['subjunctive','imperative'].includes(e.mood))flag('futureSubjunctiveOrImperative',e);
      }
      if(e.kind==='participle'&&(!allowed.number.has(e.number)||!allowed.gender.has(e.gender)||!allowed.case.has(e.case)))flag('incompleteParticiple',e);
    }
  }
  report.paradigms[name]={lemmas:Object.keys(store).length,rows,kinds};
}
const m=w.KALOS_FINITE_MANIFEST;
const validCode=(n,arr)=>Number.isInteger(n)&&n>=0&&n<arr.length;
for(const prefix of ['form_index_bucket_','lemma_bucket_']){
  const files=fs.readdirSync('data/kalos_finite').filter(f=>f.startsWith(prefix));
  assert.equal(files.length,128);
  let keys=0,rows=0,invalid=0;
  for(const f of files){
    const bucket=JSON.parse(fs.readFileSync('data/kalos_finite/'+f));
    for(const [key,arr] of Object.entries(bucket)){
      keys++;assert(Array.isArray(arr));
      const formIndex=prefix.startsWith('form');
      if(!formIndex&&!validCode(Number(key),m.lemmas))flag('invalidKalosLemmaKey',{f,key});
      for(const row of arr){
        rows++;const [form,tense,voice,mood,person]=formIndex?row.slice(1):row;
        if(!Array.isArray(row)||row.length!==(formIndex?6:5)||formIndex&&!validCode(row[0],m.lemmas)||typeof form!=='string'||!form||!validCode(tense,m.tenseCodes)||!validCode(voice,m.voiceCodes)||!validCode(mood,m.moodCodes)||!validCode(person,m.personCodes))invalid++;
      }
    }
  }
  report.kalos[prefix]={files:files.length,keys,rows,invalid};
  assert.equal(invalid,0,'Structural Kalos errors');
}
assert.equal(report.kalos.form_index_bucket_.rows,report.kalos.lemma_bucket_.rows);
fs.closeSync(unresolved);
const all=l=>[...(w.MANUAL_PARADIGMS[l]||[]),...(w.GENERATED_PARADIGMS[l]||[])];
const display=s=>s.normalize('NFD').replace(/[\u0304\u0306]/g,'').normalize('NFC');
const fixture=(lemma,form,criteria,expected=true)=>{
  const present=all(lemma).some(e=>display(e.form)===form&&Object.entries(criteria).every(([k,v])=>e[k]===v));
  report.fixtures.push({lemma,form,criteria,expected,present});assert.equal(present,expected,lemma+' '+form);
};
const imperative={kind:'finite',tense:'aorist',voice:'active',mood:'imperative',person:'2sg',number:'sg'};
for(const [lemma,form] of [['ἔρχομαι','ἐλθέ'],['εὑρίσκω','εὑρέ'],['λαμβάνω','λαβέ'],['λέγω','εἰπέ'],['ὁράω','ἰδέ']])fixture(lemma,form,imperative);
fixture('εὑρίσκω','εὕρε',imperative,false);
fixture('λέγω','εἰπεῖν',{kind:'infinitive',tense:'aorist',voice:'active'});
fixture('λέγω','εἰπεῖν',{kind:'infinitive',tense:'aorist',voice:'passive'},false);
fixture('λέγω','λεχθῆναι',{kind:'infinitive',tense:'aorist',voice:'passive'});
const eimi={kind:'finite',tense:'present',voice:'active',mood:'imperative',person:'3pl',number:'pl'};
for(const form of ['ἔστων','ἔστωσαν','ὄντων'])fixture('εἰμί',form,eimi);
fixture('εἰμί','ὂντων',eimi,false);
for(const [lemma,form] of [['ἔρχομαι','ἐλθεῖν'],['λαμβάνω','λαβεῖν'],['μανθάνω','μαθεῖν'],['ὁράω','ἰδεῖν']])fixture(lemma,form,{kind:'infinitive',tense:'aorist',voice:'active'});
for(const [form,tense,voice] of [['λύω','present','active'],['ἔλυον','imperfect','active'],['λύσω','future','active'],['ἔλυσα','aorist','active'],['λέλυκα','perfect','active'],['ἐλελύκειν','pluperfect','active'],['ἐλύθην','aorist','passive']])fixture('λύω',form,{kind:'finite',tense,voice,mood:'indicative',person:'1sg',number:'sg'});
// Positive and negative cases from the second review. The exact spelling, not
// accent-insensitive matching, is required for the school paradigms.
const part=(l,f,t,v,g,n,c)=>fixture(l,f,{kind:'participle',tense:t,voice:v,gender:g,number:n,case:c});
part('λύω','λύοντος','present','active','masc','sg','gen');
part('λύω','λυούσῃ','present','active','fem','sg','dat');
part('λύω','λῦον','present','active','neut','sg','acc');
part('λύω','λυσάντων','aorist','active','masc','pl','gen');
part('λύω','λυθεῖσαι','aorist','passive','fem','pl','nom');
part('λύω','λελυκυιῶν','perfect','active','fem','pl','gen');
part('λύω','λελυμένων','perfect','middle/passive','masc','pl','gen');
part('εἰμί','ὄντοιν','present','active','neut','du','dat');
part('δίδωμι','διδούσης','present','active','fem','sg','gen');
part('λαμβάνω','λαβόντων','aorist','active','masc','pl','gen');
part('τιμάω','τιμῶντος','present','active','masc','sg','gen');
part('ποιέω','ποιούμενος','present','middle/passive','masc','sg','nom');
part('αἰτέω','αἰτοῦντος','present','active','masc','sg','gen');
part('ἀρκέω','ἀρκοῦντος','present','active','masc','sg','gen');
fixture('βραβεύω','βραβεύομεν',{kind:'finite',person:'1pl',number:'pl'});
fixture('βραβεύω','βεβραβευμένοι ὦμεν',{kind:'finite',person:'1pl',number:'pl'});
fixture('εἴσομαι','εἴσομαι',{kind:'finite',tense:'future',mood:'subjunctive'},false);
fixture('ἑλκύω','ἑλκύσθαι',{kind:'infinitive',tense:'perfect',voice:'middle/passive'});
for(const l of ['αἰτέω','ἀρκέω'])assert.ok(all(l).every(e=>!e.form.normalize('NFD').replace(/\p{M}/gu,'').includes('ποι')),l+' foreign template');
assert.ok(report.completion.completedByTriplet>49000);
assert.ok(report.completion.schoolSlotsAdded>1600);
assert.ok(!report.issues.incompleteParticiple);
assert.equal(report.residual.processed,228);
part("ἀπόλλυμι","ἀπολλύν","present","active","neut","sg","nom");
fixture("ἀπόλλυμι","ἀπολλυόν",{kind:"participle"},false);
part("μιαίνω","μεμιασμένη","perfect","middle/passive","fem","sg","nom");
part("τειχίζω","τειχιζόμενος","present","middle/passive","masc","sg","nom");
fixture("ϝέχω","ϝέχων",{kind:"participle"},false);
assert.ok(report.completion.correctedParticipleNumber>=3492);
part('βραβεύω','βραβεῦον','present','active','neut','sg','nom');
part('ξηραίνω','ξηραῖνον','present','active','neut','sg','nom');
fixture('βραβεύω','βουλεῦον',{kind:'participle'},false);
fixture('ξηραίνω','σημαῖνον',{kind:'participle'},false);
part('τύπτω','τετυμμένος','perfect','middle/passive','masc','sg','nom');
fixture('τύπτω','τετυμμένος',{kind:'participle',number:'pl'},false);
assert.ok(!report.issues.futureSubjunctiveOrImperative);
assert.ok(!report.issues.lemmaMismatch);
assert.ok(!report.issues.unexpectedFormCharacters);
assert.ok(!report.issues.missingOrUnknown_voice);
assert.ok(!report.issues.personNumberMismatch);
fixture('βάπτω','βεβαμμένοι εἰσί',{kind:'finite',person:'3pl',number:'pl'});
fixture('ποιέω','ποιοῦμενος',{kind:'participle',tense:'present',voice:'middle/passive',gender:'masc',number:'sg',case:'nom'},false);
fs.writeFileSync('morphology-inventory.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({paradigms:report.paradigms,issues:Object.fromEntries(Object.entries(flags).map(([k,v])=>[k,v.count])),kalos:report.kalos,completion:report.completion,residual:report.residual,fixtures:report.fixtures.length},null,2));
console.log('Structural scan and targeted grammar fixtures PASS; philological certification NOT implied.');
