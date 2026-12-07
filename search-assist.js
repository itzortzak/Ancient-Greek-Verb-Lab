(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const input = byId('analyzeInput');
  const main = byId('mainContent');
  if (!input || !main || !byId('searchAssist')) return;
  const normalize = value => String(value).normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('el').replace(/ς/g, 'σ').trim();
  const storagePrefix = 'agvl.search.v1.';
  const limit = 30;
  let storageAvailable = true;
  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(storagePrefix + key) || '[]');
      return Array.isArray(value) ? value.filter(v => typeof v === 'string' && v.length <= 120).slice(0, limit) : [];
    } catch { storageAvailable = false; return []; }
  }
  function write(key, value) {
    try { localStorage.setItem(storagePrefix + key, JSON.stringify(value)); }
    catch { storageAvailable = false; }
  }
  let recent = read('recent');
  let saved = read('saved');
  const announce = msg => { byId('searchAssistStatus').textContent = msg + (storageAvailable ? '' : ' Η αποθήκευση είναι διαθέσιμη μόνο για την τρέχουσα συνεδρία.'); };
  function chip(label, action, accessibleLabel) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'text-chip';
    b.textContent = label;
    if (accessibleLabel) b.setAttribute('aria-label', accessibleLabel);
    b.addEventListener('click', action);
    return b;
  }
  function search(value) {
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    byId('analyzeBtn').click();
    input.focus();
  }
  function renderLists() {
    const recentList = byId('recentSearchList');
    const savedList = byId('savedSearchList');
    recentList.replaceChildren();
    savedList.replaceChildren();
    if (!recent.length) recentList.textContent = 'Δεν υπάρχουν πρόσφατες αναζητήσεις.';
    if (!saved.length) savedList.textContent = 'Δεν υπάρχουν αποθηκευμένοι τύποι.';
    for (const value of recent) recentList.append(chip(value, () => search(value)));
    for (const value of saved) {
      const group = document.createElement('span');
      group.className = 'saved-search-item';
      group.append(chip(value, () => search(value)), chip('×', () => {
        saved = saved.filter(v => v !== value);
        write('saved', saved);
        renderLists();
        byId('savedSearches').querySelector('summary').focus();
        announce('Ο τύπος αφαιρέθηκε.');
      }, 'Αφαίρεση του τύπου ' + value));
      savedList.append(group);
    }
    byId('clearRecentSearches').disabled = !recent.length;
  }
  function record() {
    const value = input.value.trim().normalize('NFC');
    if (!value || value.length > 120 || !/\p{Script=Greek}/u.test(value)) return;
    recent = [value, ...recent.filter(v => v !== value)].slice(0, 12);
    write('recent', recent);
    renderLists();
  }
  function lowerBound(entries, key) {
    let lo = 0, hi = entries.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (entries[mid][0] < key) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }
  let entries = [];
  function suggestions() {
    const prefix = normalize(input.value);
    const panel = byId('schoolSuggestions');
    const list = byId('schoolSuggestionList');
    list.replaceChildren();
    panel.hidden = true;
    if (prefix.length < 2 || !/^\p{Script=Greek}+$/u.test(prefix)) return;
    let i = lowerBound(entries, prefix);
    for (; i < entries.length && entries[i][0].startsWith(prefix) && list.childElementCount < 8; i++) {
      const display = entries[i][1];
      list.append(chip(display, () => search(display)));
    }
    panel.hidden = !list.childElementCount;
  }
  function init() {
    if (main.hasAttribute('inert')) return false;
    const tokens = window.SCHOOL_CORPUS?.tokens;
    if (!Array.isArray(tokens)) return false;
    entries = tokens.filter(row => Array.isArray(row) && typeof row[0] === 'string').map(row => [normalize(row[0]), row[0]]);
    entries.sort((a,b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
    const keyboard = byId('polytonicKeys');
    const vowels = ['α','ε','η','ι','ο','υ','ω'];
    const marks = ['', '\u0301','\u0300','\u0342','\u0313','\u0314','\u0313\u0301','\u0314\u0301','\u0313\u0300','\u0314\u0300','\u0313\u0342','\u0314\u0342','\u0345','\u0301\u0345','\u0342\u0345','\u0313\u0345','\u0314\u0345','\u0313\u0301\u0345','\u0314\u0301\u0345','\u0313\u0300\u0345','\u0314\u0300\u0345','\u0313\u0342\u0345','\u0314\u0342\u0345'];
    const keys = new Set(['ς','ῥ','ϊ','ϋ','ΐ','ΰ']);
    for (const vowel of vowels) for (const mark of marks) {
      if (mark.includes('\u0345') && !'αηω'.includes(vowel)) continue;
      if (mark.includes('\u0342') && 'εο'.includes(vowel)) continue;
      const value = (vowel + mark).normalize('NFC');
      if ([...value].length === 1) keys.add(value);
    }
    for (const key of keys) keyboard.append(chip(key, () => {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? start;
      input.setRangeText(key, start, end, 'end');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    }, 'Εισαγωγή ' + key));
    let timer;
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(suggestions, 100); });
    byId('analyzeBtn').addEventListener('click', record, true);
    input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) record(); }, true);
    byId('clearAnalyzeInput').addEventListener('click', () => {
      input.value = '';
      suggestions();
      input.focus();
    });
    byId('saveSearchBtn').addEventListener('click', () => {
      const value = input.value.trim().normalize('NFC');
      if (!value || value.length > 120 || !/\p{Script=Greek}/u.test(value)) { announce('Γράψε πρώτα έναν ελληνικό τύπο.'); return; }
      if (!saved.includes(value) && saved.length >= limit) { announce('Έχεις αποθηκεύσει 30 τύπους. Αφαίρεσε έναν πριν προσθέσεις νέο.'); return; }
      saved = [value, ...saved.filter(v => v !== value)];
      write('saved', saved);
      renderLists();
      announce('Ο τύπος αποθηκεύτηκε: ' + value);
    });
    byId('clearRecentSearches').addEventListener('click', () => {
      recent = [];
      write('recent', recent);
      renderLists();
      byId('recentSearches').querySelector('summary').focus();
      announce('Το ιστορικό διαγράφηκε.');
    });
    renderLists();
    byId('searchAssist').hidden = false;
    return true;
  }
  if (!init()) {
    const observer = new MutationObserver(() => { if (init()) observer.disconnect(); });
    observer.observe(main, { attributes: true, attributeFilter: ['inert'] });
  }
})();
