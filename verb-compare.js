(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel = byId('verbCompare');
  const main = byId('mainContent');
  const select = byId('lemmaSelect');
  if (!panel || !main || !select) return;

  // Copy the currently rendered evidence, not generated or inferred forms.
  // Read-only snapshots must not duplicate IDs or retain actionable controls.
  function snapshot(source) {
    const copy = source.cloneNode(true);
    const originalRows = source.querySelectorAll('.dual-row,.dual-table,.empty-row');
    const copiedRows = copy.querySelectorAll('.dual-row,.dual-table,.empty-row');
    originalRows.forEach((row, i) => {
      copiedRows[i].style.setProperty('display', getComputedStyle(row).display, 'important');
    });
    for (const el of [copy, ...copy.querySelectorAll('*')]) {
      for (const attr of Array.from(el.attributes)) {
        if (/^(id|for|aria-controls|aria-labelledby|aria-describedby|aria-owns|aria-activedescendant|autofocus|tabindex|on.*)$/i.test(attr.name)) el.removeAttribute(attr.name);
      }
    }
    for (const el of copy.querySelectorAll('button,a,input,select,textarea')) {
      const replacement = document.createElement('span');
      replacement.textContent = el.textContent.trim();
      el.replaceWith(replacement);
    }
    copy.querySelectorAll('script,iframe,object,embed,form').forEach(el => el.remove());
    copy.querySelectorAll('details').forEach(el => { el.open = false; });
    return copy;
  }
  const slots = { A: null, B: null };
  function announce(message) { byId('compareStatus').textContent = message; }
  function capture(slot) {
    const option = select.selectedOptions[0];
    const sources = ['lemmaOverview', 'finiteSection', 'nonFiniteSection'].map(byId);
    if (!option || !option.value || sources.some(el => !el) || !sources.slice(1).some(el => el.querySelector('table'))) {
      announce('Επίλεξε πρώτα λήμμα με διαθέσιμο πίνακα κλίσης.');
      return;
    }
    const label = option.textContent.trim();
    const other = slot === 'A' ? 'B' : 'A';
    if (slots[other] === option.value) {
      announce('Επίλεξε διαφορετικό λήμμα για τη δεύτερη στήλη.');
      return;
    }
    const target = byId('compareContent' + slot);
    const fragment = document.createDocumentFragment();
    const settings = document.createElement('p');
    settings.className = 'minor-note';
    settings.textContent = ['showDualToggle', 'hideEmptyToggle', 'schoolFormsToggle'].map(id => {
      const field = byId(id);
      return field ? (field.closest('label')?.textContent || id).trim() + ': ' + (field.checked ? 'Ναι' : 'Όχι') : '';
    }).filter(Boolean).join(' · ');
    fragment.append(settings);
    for (const source of sources) {
      const copy = snapshot(source);
      // The original renderer may use a CSS ancestor class for these options.
      // Freeze the captured visibility rather than following future toggles.
      if (!byId('showDualToggle')?.checked) copy.classList.add('hide-dual');
      if (byId('hideEmptyToggle')?.checked) copy.classList.add('hide-empty');
      fragment.append(copy);
    }
    target.replaceChildren(fragment);
    slots[slot] = option.value;
    byId('compareHeading' + slot).textContent = slot + ' — ' + label;
    announce('Καταχωρίστηκε: ' + label + ' στη στήλη ' + slot + '.');
  }
  function clear() {
    for (const slot of ['A', 'B']) {
      slots[slot] = null;
      byId('compareHeading' + slot).textContent = slot === 'A' ? 'Α — Πρώτο ρήμα' : 'Β — Δεύτερο ρήμα';
      byId('compareContent' + slot).textContent = 'Δεν έχει καταχωριστεί λήμμα.';
    }
    announce('Η σύγκριση εκκαθαρίστηκε.');
  }
  byId('compareCaptureA').addEventListener('click', () => capture('A'));
  byId('compareCaptureB').addEventListener('click', () => capture('B'));
  byId('compareClear').addEventListener('click', clear);
  function ready() {
    if (main.hasAttribute('inert')) return false;
    panel.hidden = false;
    byId('compareControls').hidden = false;
    return true;
  }
  if (!ready()) {
    const observer = new MutationObserver(() => { if (ready()) observer.disconnect(); });
    observer.observe(main, { attributes: true, attributeFilter: ['inert'] });
  }
})();
