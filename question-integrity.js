/* Conservative guards for generated single-answer questions. */
(function(root) {
  'use strict';
  const key = value => String(value ?? '').normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('el').replace(/ς/g,'σ').trim();
  const unique = values => [...new Set(values.filter(Boolean))];
  const exactWriting = value => String(value ?? '').trim().normalize('NFC');
  // Do not collapse the iota subscript or diaeresis: only accent and breathing
  // signs may be ignored in the explicitly selected tolerance mode.
  const tolerantWriting = value => exactWriting(value).toLocaleLowerCase('el').replace(/ς/g,'σ').normalize('NFD').replace(/[\u0300\u0301\u0342\u0313\u0314]/gu,'').normalize('NFC');
  const answerMatches = (input,answers,strict=true) => {
    const normalize = strict ? exactWriting : tolerantWriting;
    return answers.some(answer=>normalize(answer)===normalize(input));
  };

  function create(api) {
    const keysFor = form => unique([form, ...api.alternatives(form)].map(key));
    const overlap = (left,right) => left.some(x => right.includes(x));
    const allFor = lemma => api.entries(lemma).filter(e=>e.form);
    const usable = e => Boolean(e && e.form && api.label(e) && api.descriptor(e));
    function recognize(lemma, entries) {
      const analysesByKey = new Map();
      for (const e of allFor(lemma)) {
        const label = api.label(e);
        for (const k of keysFor(e.form)) {
          if (!analysesByKey.has(k)) analysesByKey.set(k, new Set());
          if (label) analysesByKey.get(k).add(label);
        }
      }
      for (const candidate of api.shuffle(entries.filter(usable))) {
        const form = api.alternatives(candidate.form).map(api.display).find(Boolean);
        if (!form) continue;
        const analyses = unique(keysFor(candidate.form).flatMap(k=>[...(analysesByKey.get(k)||[])]));
        // Even accent-insensitive homographs are treated conservatively.
        if (analyses.length !== 1) continue;
        const correct = analyses[0];
        const distractors = unique(api.shuffle(entries).map(api.label)).filter(l=>l!==correct).slice(0,3);
        if(distractors.length!==3)continue;
        return {type:'recognize',lemma,prompt:'Αναγνώρισε μορφολογικά τον τύπο του ρήματος '+api.lemmaLabel(lemma)+':',form,correct,choices:api.shuffle([correct,...distractors]),greekChoices:false,explanation:api.lemmaLabel(lemma)+' · '+correct};
      }
      return null;
    }
    function produce(lemma, entries) {
      const all = allFor(lemma);
      for (const candidate of api.shuffle(entries.filter(usable))) {
        const descriptor = api.descriptor(candidate);
        const correct = api.alternatives(candidate.form).map(api.display).find(Boolean);
        if (!descriptor || !correct)continue;
        const accepted = unique(all.filter(e=>api.descriptor(e)===descriptor).flatMap(e=>keysFor(e.form)));
        const distractors = [];
        const seen = new Set([key(correct)]);
        for(const e of api.shuffle(entries)){
          const form = api.alternatives(e.form).map(api.display).find(Boolean), k=key(form);
          if(!form || seen.has(k) || overlap(accepted,keysFor(e.form)))continue;
          distractors.push(form);seen.add(k);
          if(distractors.length===3)break;
        }
        if(distractors.length!==3)continue;
        return {type:'produce',lemma,prompt:'Βρες τον καταχωρισμένο τύπο του ρήματος '+api.lemmaLabel(lemma)+':',subprompt:descriptor,correct,choices:api.shuffle([correct,...distractors]),greekChoices:true,explanation:correct+': '+api.label(candidate)};
      }
      return null;
    }
    function source(lemma) {
      const books = unique(api.booksFor(lemma));
      if(books.length!==1)return null;
      const correct=api.bookLabel(books[0]);
      const distractors=unique(api.shuffle(api.allBooks()).map(api.bookLabel)).filter(x=>x!==correct).slice(0,3);
      if(!correct || distractors.length!==3)return null;
      return {type:'source',lemma,prompt:'Σε ποιο από τα ακόλουθα σχολικά εγχειρίδια αντιστοιχίζεται το λήμμα στο ευρετήριο της εφαρμογής;',form:api.lemmaLabel(lemma),correct,choices:api.shuffle([correct,...distractors]),greekChoices:false,explanation:'Καταχώριση του λήμματος στο σχολικό ευρετήριο: '+correct};
    }
    return {recognize,produce,source};
  }
  root.AGVLQuestionIntegrity = Object.freeze({create,key,answerMatches});
})(typeof window === 'undefined' ? globalThis : window);
