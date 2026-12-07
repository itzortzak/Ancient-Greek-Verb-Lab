(async function () {
  'use strict';

  const manifest = window.SCHOOL_CORPUS || {};
  const corpusFiles = manifest.packedPartFiles || [
    'data/school_corpus_compact_01.js',
    'data/school_corpus_compact_02.js',
    'data/school_corpus_compact_03.js',
    'data/school_corpus_compact_04.js',
    'data/school_corpus_compact_05.js',
    'data/school_corpus_compact_06.js'
  ];
  const appFiles = manifest.appPartFiles || [
    'data/app_bundle_packed_01.js',
    'data/app_bundle_packed_02.js',
    'data/app_bundle_packed_03.js',
    'data/app_bundle_packed_04.js'
  ];

  const startupPanel = document.getElementById('startupPanel');
  const startupStatus = document.getElementById('startupStatus');
  const mainContent = document.getElementById('mainContent');
  const retry = document.getElementById('startupRetry');
  if (retry) retry.addEventListener('click', () => window.location.reload());

  function setStartupStatus(message) {
    if (startupStatus) startupStatus.textContent = message;
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = false;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Αποτυχία φόρτωσης του αρχείου ${src}.`));
      document.head.appendChild(script);
    });
  }

  async function loadParts(globalName, files) {
    window[globalName] = [];
    for (const file of files) await loadScript(file);
    const parts = window[globalName];
    if (!Array.isArray(parts) || parts.length !== files.length) {
      throw new Error(`Το πακέτο ${globalName} είναι ελλιπές: ${parts?.length || 0}/${files.length} τμήματα.`);
    }
    return parts;
  }

  async function gunzipBase64(parts, label) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('Ο φυλλομετρητής δεν υποστηρίζει αποσυμπίεση gzip. Χρησιμοποίησε ενημερωμένο Chrome, Edge, Firefox ή Safari.');
    }
    const encoded = parts.join('');
    if (!/^[A-Za-z0-9+/=]+$/.test(encoded)) {
      throw new Error(`Το πακέτο ${label} περιέχει μη έγκυρο base64.`);
    }
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }

  async function sha256(bytes) {
    if (!globalThis.crypto?.subtle) return null;
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  }

  async function verify(bytes, expected, label) {
    if (!expected) return;
    const actual = await sha256(bytes);
    if (actual && actual !== expected) {
      throw new Error(`Αποτυχία ελέγχου ακεραιότητας για ${label}.`);
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function showFatal(error) {
    console.error(error);
    const message = error?.message || String(error);
    setStartupStatus('Η εφαρμογή δεν μπόρεσε να ξεκινήσει. ' + message);
    if (retry) retry.hidden = false;
    if (mainContent) mainContent.setAttribute('aria-busy', 'false');
    const status = document.getElementById('analyzeStatus');
    if (status) status.textContent = message;
    const target = document.getElementById('analyzeResults') || document.body;
    target.innerHTML = `<div class="empty-state"><strong>Η εφαρμογή δεν μπόρεσε να ξεκινήσει.</strong><br>${escapeHtml(message)}</div>`;
  }

  try {
    setStartupStatus('Φόρτωση και έλεγχος του σχολικού σώματος και της εφαρμογής…');
    // These two groups use independent globals. Preserve order within each group.
    const [corpusParts, appParts] = await Promise.all([
      loadParts('SCHOOL_CORPUS_PACKED_PARTS', corpusFiles),
      loadParts('AGVL_APP_PACKED_PARTS', appFiles)
    ]);
    const corpusBytes = await gunzipBase64(corpusParts, 'σχολικού σώματος');
    await verify(corpusBytes, manifest.corpusSha256, 'το σχολικό σώμα');
    const corpus = JSON.parse(new TextDecoder().decode(corpusBytes));
    if (!Array.isArray(corpus) || corpus.length !== Number(manifest.tokenCount)) {
      throw new Error(`Ασυμφωνία σχολικών εγγραφών: ${Array.isArray(corpus) ? corpus.length : 'μη έγκυρη δομή'}/${manifest.tokenCount}.`);
    }
    manifest.tokens = corpus;

    const appBytes = await gunzipBase64(appParts, 'εφαρμογής');
    await verify(appBytes, manifest.appSourceSha256, 'την εφαρμογή');
    setStartupStatus('Προετοιμασία των μορφολογικών δεικτών…');
    const source = new TextDecoder().decode(appBytes);
    // Attach a narrow read-only bridge to the verified legacy closure.
    // The packed source and its manifest hash remain unchanged.
    const ending = '})();';
    const original = source.trimEnd();
    if (!original.endsWith(ending)) throw new Error('Μη αναμενόμενη δομή του σχολικού κώδικα.');
    const bridge = `
  const integrity = window.AGVLQuestionIntegrity?.create({
    entries: lemma => gameEntriesForLemma(lemma, 'complete'),
    alternatives: value => expandAlternativeForms(value).map(displayForm),
    display: displayForm,
    label: labelFor,
    descriptor: descriptorFor,
    lemmaLabel: getDisplayLemma,
    shuffle,
    booksFor: lemma => [...(schoolLemmaData.get(lemma)?.books.keys() || [])],
    allBooks: () => (schoolCorpus.books || []).map(book => resolveCorpusBookId(book.id)),
    bookLabel: shortBookLabel
  });
  if (!integrity) throw new Error('Λείπει ο έλεγχος μοναδικότητας απαντήσεων.');
  buildRecognizeQuestion = integrity.recognize;
  buildProduceQuestion = integrity.produce;
  buildSourceQuestion = integrity.source;
  const originalRenderGameQuestion = renderGameQuestion;
  renderGameQuestion = function (question) {
    if (!question) {
      gameState.currentQuestion = null;
      gameState.answered = true;
    }
    return originalRenderGameQuestion(question);
  };
  window.AGVLGuidedPractice?.attach({
    lemmas: () => schoolLemmaList.slice(),
    appearsInBook: (lemma, book) => book === 'all' || lemmaAppearsInBook(lemma, book),
    entries: lemma => gameEntriesForLemma(lemma, 'complete'),
    lemmaLabel: getDisplayLemma,
    descriptor: descriptorFor,
    alternatives: value => expandAlternativeForms(value).map(displayForm)
  });
`;
    (0, eval)(original.slice(0, -ending.length) + bridge + ending + '\n//# sourceURL=agvl-school-app.js');

    delete window.AGVL_APP_PACKED_PARTS;
    delete window.SCHOOL_CORPUS_PACKED_PARTS;
    if (mainContent) {
      mainContent.removeAttribute('inert');
      mainContent.setAttribute('aria-busy', 'false');
    }
    if (startupPanel) startupPanel.hidden = true;
  } catch (error) {
    showFatal(error);
  }
}());
