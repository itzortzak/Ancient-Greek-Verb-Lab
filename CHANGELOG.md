# Ancient Greek Verb Lab v8.0.0

## Changes
- Startup status, retry and deferred ordered scripts; verified independent bundle loading.
- School-index prefix suggestions, polytonic keyboard, locally stored recent and saved forms.
- Two-lemma comparison using existing rendered paradigms.
- Targeted production sessions (10, 20 or 30 questions), grammar filters, registered variants, review, results and UTF-8 worksheet export.
- Conservative single-answer safeguards for recognition, production and school-source questions.
- Persistent text size, high contrast and classroom display, keyboard focus, responsive tables and print improvements.
- Static integrity tests, question-integrity fixtures and browser smoke tests for Chromium, Firefox and WebKit.

## Data and scope
The 11,530 normalized school-index keys, seven textbook sources and original compressed app/corpus payloads remain unchanged. The index establishes book-level associations, not exact pages. Missing forms are not proof of grammatical impossibility. This release does not claim exhaustive independent philological validation or WCAG 2.2 AA certification. The large morphology datasets still load at startup; per-lemma lazy loading is deferred. Saved searches and display preferences remain local; practice and comparison sessions are not persisted across reloads. A new Zenodo version DOI must be independently verified before citation.

## Release gate
The release archive is created from the exact production commit only after successful static and three-browser checks for that commit.
