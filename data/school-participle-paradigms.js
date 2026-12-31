/* Explicitly delimited school examples: nominal inflection according to
   Οικονόμου §§158, 185–188, 274–275, 323. Forms are isolated (grave -> acute).
   Each table lists nom/gen/dat/acc/voc, masculine/feminine/neuter. */
(function(root){
  'use strict';
  const review=root.AGVLSchoolMorphology;
  const row=s=>s.split(' ');
  const matrix=(sg,pl,du)=>({sg:sg.map(row),pl:pl.map(row),du:du.map(row)});
  const dual=(direct,oblique)=>[direct,oblique,oblique,direct,direct].join(' ');
  const pref=(p,s)=>s.split(' ').map(cell=>cell.split('/').map(x=>p+x).join('/')).join(' ');
  function add(l,t,v,tab){if(root.MANUAL_PARADIGMS[l]||root.GENERATED_PARADIGMS[l])review.addSchoolParticiple(l,t,v,tab);}
  function second(p,accented,fixed=false){
    const sh=x=>fixed?p+'μέ'+x:accented+'με'+x, lg=x=>p+'μέ'+x;
    const series=(...a)=>a.join(' ');
    return matrix([
      series(sh('νος'),lg('νου'),lg('νῳ'),sh('νον'),sh('νε')),
      series(lg('νη'),lg('νης'),lg('νῃ'),lg('νην'),lg('νη')),
      series(sh('νον'),lg('νου'),lg('νῳ'),sh('νον'),sh('νον'))
    ],[
      series(sh('νοι'),lg('νων'),lg('νοις'),lg('νους'),sh('νοι')),
      series(sh('ναι'),lg('νων'),lg('ναις'),lg('νας'),sh('ναι')),
      series(sh('να'),lg('νων'),lg('νοις'),sh('να'),sh('να'))
    ],[dual(lg('νω'),lg('νοιν')),dual(lg('να'),lg('ναιν')),dual(lg('νω'),lg('νοιν'))]);
  }
  function baryOn(stem,acute,neuter){
    return matrix([
      [acute+'ων',acute+'οντος',acute+'οντι',acute+'οντα',acute+'ων'].join(' '),
      [acute+'ουσα',stem+'ούσης',stem+'ούσῃ',acute+'ουσαν',acute+'ουσα'].join(' '),
      [neuter+'ον',acute+'οντος',acute+'οντι',neuter+'ον',neuter+'ον'].join(' ')
    ],[
      [acute+'οντες',stem+'όντων',acute+'ουσι/'+acute+'ουσιν',acute+'οντας',acute+'οντες'].join(' '),
      [acute+'ουσαι',stem+'ουσῶν',stem+'ούσαις',stem+'ούσας',acute+'ουσαι'].join(' '),
      [acute+'οντα',stem+'όντων',acute+'ουσι/'+acute+'ουσιν',acute+'οντα',acute+'οντα'].join(' ')
    ],[dual(acute+'οντε',stem+'όντοιν'),dual(stem+'ούσα',stem+'ούσαιν'),dual(acute+'οντε',stem+'όντοιν')]);
  }
  function baryAs(stem,acute,neuter){
    return matrix([
      [acute+'ας',acute+'αντος',acute+'αντι',acute+'αντα',acute+'ας'].join(' '),
      [acute+'ασα',stem+'άσης',stem+'άσῃ',acute+'ασαν',acute+'ασα'].join(' '),
      [neuter+'αν',acute+'αντος',acute+'αντι',neuter+'αν',neuter+'αν'].join(' ')
    ],[
      [acute+'αντες',stem+'άντων',acute+'ασι/'+acute+'ασιν',acute+'αντας',acute+'αντες'].join(' '),
      [acute+'ασαι',stem+'ασῶν',stem+'άσαις',stem+'άσας',acute+'ασαι'].join(' '),
      [acute+'αντα',stem+'άντων',acute+'ασι/'+acute+'ασιν',acute+'αντα',acute+'αντα'].join(' ')
    ],[dual(acute+'αντε',stem+'άντοιν'),dual(stem+'άσα',stem+'άσαιν'),dual(acute+'αντε',stem+'άντοιν')]);
  }
  function oxOn(stem,masc='ών'){
    return matrix([
      pref(stem,masc+' όντος όντι όντα '+masc),pref(stem,'οῦσα ούσης ούσῃ οῦσαν οῦσα'),pref(stem,'όν όντος όντι όν όν')
    ],[
      pref(stem,'όντες όντων οῦσι/οῦσιν όντας όντες'),pref(stem,'οῦσαι ουσῶν ούσαις ούσας οῦσαι'),pref(stem,'όντα όντων οῦσι/οῦσιν όντα όντα')
    ],[dual(stem+'όντε',stem+'όντοιν'),dual(stem+'ούσα',stem+'ούσαιν'),dual(stem+'όντε',stem+'όντοιν')]);
  }
  function passive(stem){
    return matrix([
      pref(stem,'είς έντος έντι έντα είς'),pref(stem,'εῖσα είσης είσῃ εῖσαν εῖσα'),pref(stem,'έν έντος έντι έν έν')
    ],[
      pref(stem,'έντες έντων εῖσι/εῖσιν έντας έντες'),pref(stem,'εῖσαι εισῶν είσαις είσας εῖσαι'),pref(stem,'έντα έντων εῖσι/εῖσιν έντα έντα')
    ],[dual(stem+'έντε',stem+'έντοιν'),dual(stem+'είσα',stem+'είσαιν'),dual(stem+'έντε',stem+'έντοιν')]);
  }
  function perfect(stem){
    return matrix([
      pref(stem,'ώς ότος ότι ότα ώς'),pref(stem,'υῖα υίας υίᾳ υῖαν υῖα'),pref(stem,'ός ότος ότι ός ός')
    ],[
      pref(stem,'ότες ότων όσι/όσιν ότας ότες'),pref(stem,'υῖαι υιῶν υίαις υίας υῖαι'),pref(stem,'ότα ότων όσι/όσιν ότα ότα')
    ],[dual(stem+'ότε',stem+'ότοιν'),dual(stem+'υία',stem+'υίαιν'),dual(stem+'ότε',stem+'ότοιν')]);
  }
  function contract(stem,type){
    if(type==='a')return matrix([
      pref(stem,'ῶν ῶντος ῶντι ῶντα ῶν'),pref(stem,'ῶσα ώσης ώσῃ ῶσαν ῶσα'),pref(stem,'ῶν ῶντος ῶντι ῶν ῶν')
    ],[
      pref(stem,'ῶντες ώντων ῶσι/ῶσιν ῶντας ῶντες'),pref(stem,'ῶσαι ωσῶν ώσαις ώσας ῶσαι'),pref(stem,'ῶντα ώντων ῶσι/ῶσιν ῶντα ῶντα')
    ],[dual(stem+'ῶντε',stem+'ώντοιν'),dual(stem+'ώσα',stem+'ώσαιν'),dual(stem+'ῶντε',stem+'ώντοιν')]);
    return matrix([
      pref(stem,'ῶν οῦντος οῦντι οῦντα ῶν'),pref(stem,'οῦσα ούσης ούσῃ οῦσαν οῦσα'),pref(stem,'οῦν οῦντος οῦντι οῦν οῦν')
    ],[
      pref(stem,'οῦντες ούντων οῦσι/οῦσιν οῦντας οῦντες'),pref(stem,'οῦσαι ουσῶν ούσαις ούσας οῦσαι'),pref(stem,'οῦντα ούντων οῦσι/οῦσιν οῦντα οῦντα')
    ],[dual(stem+'οῦντε',stem+'ούντοιν'),dual(stem+'ούσα',stem+'ούσαιν'),dual(stem+'οῦντε',stem+'ούντοιν')]);
  }
  add('λύω','present','active',baryOn('λυ','λύ','λῦ'));
  add('λύω','future','active',baryOn('λυσ','λύσ','λῦσ'));
  add('λύω','aorist','active',baryAs('λυσ','λύσ','λῦσ'));
  add('λύω','perfect','active',perfect('λελυκ'));
  add('λύω','present','middle/passive',second('λυο','λυό'));
  add('λύω','future','middle',second('λυσο','λυσό'));
  add('λύω','aorist','middle',second('λυσα','λυσά'));
  add('λύω','perfect','middle/passive',second('λελυ','λελυ',true));
  add('λύω','future','passive',second('λυθησο','λυθησό'));
  add('λύω','aorist','passive',passive('λυθ'));
  add('εἰμί','present','active',matrix(
    ['ὤν ὄντος ὄντι ὄντα ὤν','οὖσα οὔσης οὔσῃ οὖσαν οὖσα','ὄν ὄντος ὄντι ὄν ὄν'],
    ['ὄντες ὄντων οὖσι/οὖσιν ὄντας ὄντες','οὖσαι οὐσῶν οὔσαις οὔσας οὖσαι','ὄντα ὄντων οὖσι/οὖσιν ὄντα ὄντα'],
    [dual('ὄντε','ὄντοιν'),dual('οὔσα','οὔσαιν'),dual('ὄντε','ὄντοιν')]));
  add('εἰμί','future','middle',second('ἐσο','ἐσό'));
  for(const [l,stem,acute,neuter] of [['γράφω','γραφ','γράφ','γράφ'],['φεύγω','φευγ','φεύγ','φεῦγ']])add(l,'present','active',baryOn(stem,acute,neuter));
  add('γράφω','aorist','active',baryAs('γραψ','γράψ','γράψ'));
  add('βραβεύω','present','active',baryOn('βραβευ','βραβεύ','βραβεῦ'));
  add('βραβεύω','future','active',baryOn('βραβευσ','βραβεύσ','βραβεῦσ'));
  add('βραβεύω','aorist','active',baryAs('βραβευσ','βραβεύσ','βραβεῦσ'));
  add('ξηραίνω','present','active',baryOn('ξηραιν','ξηραίν','ξηραῖν'));

  add('γράφω','aorist','passive',passive('γραφ'));
  add('γράφω','perfect','active',perfect('γεγραφ'));
  for(const [l,stem] of [['λαμβάνω','λαβ'],['φεύγω','φυγ'],['μανθάνω','μαθ'],['βάλλω','βαλ'],['ἔρχομαι','ἐλθ'],['λέγω','εἰπ'],['ὁράω','ἰδ'],['αἱρέω','ἑλ']])add(l,'aorist','active',oxOn(stem));
  for(const [l,stem,t] of [['δίδωμι','διδ','present'],['δίδωμι','δ','aorist'],['γιγνώσκω','γν','aorist'],['ἁλίσκομαι','ἁλ','aorist']])add(l,t,'active',oxOn(stem,'ούς'));
  for(const [l,stem] of [['τιμάω','τιμ'],['ὁράω','ὁρ'],['φοιτάω','φοιτ']])add(l,'present','active',contract(stem,'a'));
  for(const [l,stem] of [['ποιέω','ποι'],['δηλόω','δηλ'],['αἰτέω','αἰτ'],['ἀρκέω','ἀρκ']])add(l,'present','active',contract(stem,'eo'));
  for(const [l,p,acc] of [['τιμάω','τιμω','τιμώ'],['ποιέω','ποιου','ποιού'],['δηλόω','δηλου','δηλού'],['αἰτέω','αἰτου','αἰτού'],['ἀρκέω','ἀρκου','ἀρκού']])add(l,'present','middle/passive',second(p,acc));
  for(const [l,stem] of [['οἶδα','εἰδ'],['γίγνομαι','γεγον']])add(l,'perfect','active',perfect(stem));
  review.finish();
})(window);
