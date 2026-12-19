# Baeum 배움 — Korean for TOPIK I

A study app that runs on your Mac at `http://localhost:4747`. It plans your preparation backwards from your exam date and covers what TOPIK I tests: reading Hangul, listening, vocabulary and grammar. It also trains the skills under them: writing by hand, pronunciation and building sentences.

## Start it

- **Double-click `Baeum.app`** (in this folder; drag it to the Dock if you like). It starts the server in the background and opens Chrome. In a fresh copy, build it first with `./tools/make-app.sh`.
- Or double-click **`start.command`** (a Terminal window shows the server; close it to stop).
- Or run `python3 server.py` and open <http://localhost:4747>.

Use **Chrome** (or Safari) on the Mac: the pronunciation check uses the browser's Korean speech recogniser. The microphone only works on `localhost`, so open the app with that address.

To stop a server started by `Baeum.app`, run `pkill -f "Baeum/server.py"` (it uses almost no resources while idle).

If you move this folder, run `./tools/make-app.sh` again to rebuild the launcher.

## What is in it

| Screen | What you do there |
| --- | --- |
| **Today** | The day's session, built from your plan: Hangul lessons first, then reviews, new words, a grammar point, pronunciation, writing, sentences and practice questions. The exam runway shows every day from day one to the exam. |
| **Hangul** | 12 lessons from the six basic vowels to the sound-change rules. Each lesson: meet the letters (stroke order animated, each with an example word and its pronunciation by syllable: 아기 *a-gi*, baby), listen and choose, read words, write. A chart of all 40 letters with their own pages. |
| **Writing** | Letters, common syllables, dictation (hear a word, write it), or any text you type. Every stroke is checked as you draw it: where it starts, which way it goes, its shape and its order. Stroke data and block layout are generated for all 11,172 syllables. |
| **Pronunciation** | *Say it*: see how a phrase is really said (`감사합니다` → `[감사함니다]`, with the rule that changed it), say it, and get each block marked: a soft ㄷ heard as ㅌ means too much air. *Record and compare*: your waveform next to the native one. *Sounds alike*: ear training on 24 minimal pairs (불/풀/뿔, 거기/고기, 반/방…). *Sound rules*: type any Korean and see every rule that applies. |
| **Words** | 1,107 TOPIK I words in 22 topics, with spaced repetition. Reviews alternate between recognising the word, hearing it, and typing it in Korean. Verbs show their conjugated forms. |
| **Grammar** | 55 TOPIK I patterns: particles, tenses, negation, requests, connectors, modifiers, honorifics, irregular verbs. Each has an explanation, a live conjugation table and a drill. The drill adds conjugations generated from the words you are learning. |
| **Sentences** | 80 sentences to build from word tiles (with trap tiles such as a wrong particle), type, or say. Any natural word order is accepted. |
| **Numbers** | Prices, times, ages, dates and counters: choose the right reading, or hear it and write the digits. |
| **TOPIK practice** | 87 questions in the TOPIK I formats (listening Q1–30 types, reading Q31–70 types). Practise by type with explanations, or take a timed mock test: 30 listening questions (each played twice, two voices) and 35 reading questions, scored out of 200 with a level estimate. |
| **Progress** | Words met against the plan, minutes, reviews, mock scores, skills. |

### Romanization

Romanization is split by syllable, so you can match each part to its block: 아기 *a-gi*, 감사합니다 *gam-sa-ham-ni-da* (spelled as it is said). *Settings → Reading and typing → Split romanization by syllable* squashes it back into *agi*, *gamsahamnida*. *Show romanization* turns it off outside the Hangul lessons; TOPIK has none.

### Typing Korean

Answer boxes have a built-in Korean keyboard (두벌식, the standard layout), so you do not need to add a Korean input source. Type `dkssudgktpdy` and you get 안녕하세요. **Shift + Space** switches between 한 and A. An on-screen keyboard shows the layout until you know it (turn it off in Settings). If you already use the macOS Korean input source, the boxes leave it alone.

### Writing on an iPad

Writing with a finger or an Apple Pencil is easier than with a trackpad. Start the server with `python3 server.py --lan` and open the address it prints on your iPad (same Wi-Fi). Writing, listening and every drill work there. Speech checking needs the Mac, because browsers only allow the microphone on `localhost` or HTTPS.

## Sound

Korean audio comes from two natural voices on your Mac, and is cached in `cache/tts/`:

- **Yuna (Premium)**, a woman, reads the 여 lines in dialogues and listening questions.
- **Siri Voice 1**, a man, reads the 남 lines.

Single words and sentences take turns between the two, so you get used to both: play a word twice to hear it from each. *Settings → Sound* can give them to one voice instead, and has *Test both voices*.

Every word, phrase and sentence has a **Slow** button beside its play button: the same voice, about one and a half times as long. Single letters have only the play button.

To install the voices, open *System Settings → Accessibility → Read & Speak (Spoken Content on older macOS) → System voice → Manage Voices*, search for Korean, and download **Yuna (Premium)** and **Siri Voice 1**. Then restart Baeum (`pkill -f "Baeum/server.py"`, then open `Baeum.app`); it picks them up by itself.

`say` cannot use Siri voices, and Apple's speech API shows them only to programs Apple has signed. So the server runs `tools/voices.swift` with Apple's own `swift` tool, which comes with Xcode or its Command Line Tools. Without those tools, or if a macOS update hides the Siri voices, Baeum falls back to `say`: Yuna (Premium) reads everything, lowered for the man.

## Dark mode

*Settings → Appearance* has *Match the Mac* (the default: Baeum is dark when the Mac is, and switches with it), *Light* and *Dark*.

## Your data

Progress is saved in `userdata/progress.json`, with one dated backup a day in `userdata/backups/` (the last 21 are kept). Settings has *Download a backup* and *Restore from a backup*. Nothing leaves your Mac, except that Chrome's speech recogniser sends what you say to Google to transcribe it (Safari uses Apple's).

## Honest limits

- **The pronunciation check is a recogniser, not a teacher.** If it writes down the blocks you meant, a Korean listener would most likely understand you. It does not grade accent, and it sometimes "corrects" a slightly wrong sound into the word it expects. Use *Record and compare* to hear the difference yourself.
- **The sound-rule engine** covers the standard rules (linking, nasalisation, tensing, aspiration, palatalisation, ㅎ, ㄹ rules, double finals) and a list of common word-specific cases. Some tensing and ㄴ-insertion depends on the word and is not predictable from spelling. For those it shows the careful reading.
- **The TOPIK questions were written for this app in the official formats.** They are not past papers. In the last weeks, also do real past papers. The official site (topik.go.kr) publishes past exams with audio.
- The vocabulary covers TOPIK I themes but is not the official word list (there isn't a public one); meanings are short glosses.

## For developers

No build step and no dependencies: a Python standard-library server and ES modules.

```
server.py                 static files, /api/progress (JSON file), /api/tts (speech → m4a, cached), /api/voices
web/index.html, css/      the shell and styles
web/js/main.js            router, onboarding, study timer
web/js/lib/               hangul (Unicode), pronounce (sound rules + romanisation), conjugate (endings, irregulars),
                          ime (두벌식 keyboard), strokes (stroke order + layout + matching), writer (writing box),
                          speech (audio, recognition, scoring), srs (spaced repetition), plan (phases, daily tasks), numbers
web/js/data/              vocabulary, grammar, sentences, lessons and minimal pairs, TOPIK questions
web/js/views/             one module per screen
tests/                    node --test tests/
tools/voices.swift        the speech helper: Apple's speech API (Yuna Premium, Siri voices), run by `swift`
tools/e2e.mjs             end-to-end checks in headless Chrome (start a test server first, see below)
```

```
node --test tests/
BAEUM_DATA=/tmp/baeum-test python3 server.py --port 4848 &   # a separate progress folder for tests
node tools/e2e.mjs http://localhost:4848
```

`web/dev/strokes.html` draws a sheet of syllables from the stroke data.

## Credits

The interface is set in [Instrument Sans and Instrument Serif](https://github.com/Instrument) (SIL Open Font License 1.1, see `web/assets/fonts/OFL.txt`). Korean text uses the Mac's Apple SD Gothic Neo.
