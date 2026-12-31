import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const sandbox = {};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync('question-integrity.js','utf8'),sandbox);
const {create,key,answerMatches} = sandbox.AGVLQuestionIntegrity;
const rows = [
  {form:'ἔλαβον',label:'Α΄ ενικό',descriptor:'αόριστος α΄ ενικό'},
  {form:'ἔλαβον',label:'Γ΄ πληθυντικό',descriptor:'αόριστος γ΄ πληθυντικό'},
  {form:'λάβω',label:'Υποτακτική',descriptor:'υποτακτική'},
  {form:'λάβοιμι',label:'Ευκτική',descriptor:'ευκτική'},
  {form:'λαβεῖν',label:'Απαρέμφατο',descriptor:'απαρέμφατο'},
  {form:'ἐλάβομεν',label:'Α΄ πληθυντικό',descriptor:'αόριστος α΄ πληθυντικό'},
  {form:'ἔλαβες',label:'Β΄ ενικό',descriptor:'αόριστος β΄ ενικό'},
  {form:'ἔλαβεν',label:'Γ΄ ενικό',descriptor:'αόριστος γ΄ ενικό'},
  {form:'ἔλαβε',label:'Γ΄ ενικό',descriptor:'αόριστος γ΄ ενικό'},
];
const api = {
  entries:()=>rows, alternatives:s=>[s], display:s=>s, label:e=>e.label,
  descriptor:e=>e.descriptor, lemmaLabel:s=>s, shuffle:a=>[...a],
  booksFor:l=>l==='multiple'?['a','b']:l==='none'?[]:['a'],
  allBooks:()=>['a','b','c','d'],bookLabel:s=>s
};
const guard=create(api);
assert.equal(key('ἔλαβον'),key('ελαβον'));
assert.equal(guard.recognize('λαμβάνω',rows.slice(0,2)),null);
const r=guard.recognize('λαμβάνω',rows);
assert.equal(r.form,'λάβω');
assert.equal(new Set(r.choices).size,4);
const reordered=[rows[7],rows[8],...rows.slice(0,7)];
const p=guard.produce('λαμβάνω',reordered);
assert.equal(p.correct,'ἔλαβεν');
assert.ok(!p.choices.includes('ἔλαβε'));
assert.equal(new Set(p.choices).size,4);
assert.equal(guard.source('multiple'),null);
assert.equal(guard.source('none'),null);
assert.equal(guard.source('single').correct,'a');
assert.equal(new Set(guard.source('single').choices).size,4);
console.log('Question integrity: ambiguity, alternatives and school source fixtures PASS');

assert.equal(answerMatches('εὑρεῖν'.normalize('NFD'),['εὑρεῖν']),true);
assert.equal(answerMatches('εὕρε',['εὑρέ']),false);
assert.equal(answerMatches('ευρε',['εὑρέ'],false),true);
assert.equal(answerMatches('λυσῃ',['λύσῃ'],false),true);
assert.equal(answerMatches('λυση',['λύσῃ'],false),false);
assert.equal(answerMatches('αι',['αϊ'],false),false);
assert.equal(answerMatches('ἔλαβε',['ἔλαβε','ἔλαβεν']),true);
assert.equal(answerMatches('ἔλαβεν',['ἔλαβε','ἔλαβεν']),true);
console.log('Strict and tolerant polytonic answer matching PASS');
