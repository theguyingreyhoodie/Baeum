// Pronunciation: spelling → how it is said (표준 발음법, the rules a TOPIK learner meets), with a
// record of every rule applied so the screen can explain it, plus Revised Romanization.
//
// The rules run in passes over every boundary between two blocks: ㅎ rules, linking (연음) and
// palatalisation, the seven final sounds, ㄹ rules and nasalisation, tensing, then two vowel rules.
// Across a space ("connected" speech) only the rules that natives apply between words in one breath
// run: linking with the neutral sound before ㅏㅓㅗㅜㅟ-type vowels, nasalisation, tensing and ㅎ.
// Word-specific facts (ㄴ insertion, tensing inside compounds and Sino-Korean words) come from a short
// respelling list, applied first.

import { decompose, compose, isSyllable, CLUSTERS } from './hangul.js';

const REP = {
  'ㄱ': 'ㄱ', 'ㄲ': 'ㄱ', 'ㅋ': 'ㄱ', 'ㄳ': 'ㄱ', 'ㄺ': 'ㄱ',
  'ㄴ': 'ㄴ', 'ㄵ': 'ㄴ', 'ㄶ': 'ㄴ',
  'ㄷ': 'ㄷ', 'ㅅ': 'ㄷ', 'ㅆ': 'ㄷ', 'ㅈ': 'ㄷ', 'ㅊ': 'ㄷ', 'ㅌ': 'ㄷ', 'ㅎ': 'ㄷ',
  'ㄹ': 'ㄹ', 'ㄼ': 'ㄹ', 'ㄽ': 'ㄹ', 'ㄾ': 'ㄹ', 'ㅀ': 'ㄹ',
  'ㅁ': 'ㅁ', 'ㄻ': 'ㅁ',
  'ㅂ': 'ㅂ', 'ㅍ': 'ㅂ', 'ㅄ': 'ㅂ', 'ㄿ': 'ㅂ',
  'ㅇ': 'ㅇ',
};
const TENSE = { 'ㄱ': 'ㄲ', 'ㄷ': 'ㄸ', 'ㅂ': 'ㅃ', 'ㅅ': 'ㅆ', 'ㅈ': 'ㅉ' };
const NASAL = { 'ㄱ': 'ㅇ', 'ㄷ': 'ㄴ', 'ㅂ': 'ㅁ' };
const Y_VOWELS = new Set(['ㅣ', 'ㅑ', 'ㅕ', 'ㅛ', 'ㅠ', 'ㅒ', 'ㅖ']);
// Nouns whose ㄺ stays ㄱ before ㄱ (닭고기 [닥꼬기]); verb stems say ㄹ (읽고 [일꼬]).
const RG_NOUNS = new Set(['닭', '흙', '칡', '삵']);

export const RULES = {
  liaison: { ko: '연음', name: 'Linking', text: 'A final consonant moves into the next block when that block starts with a silent ㅇ.' },
  neutral: { ko: '받침 소리', name: 'Final sounds', text: 'A block can only end in seven sounds: ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅇ. Other finals collapse into one of them.' },
  cluster: { ko: '겹받침', name: 'Double finals', text: 'Of two final consonants only one is said before a consonant or at the end; before a vowel the second one moves over.' },
  nasal: { ko: '비음화', name: 'Nasalisation', text: 'ㄱ, ㄷ, ㅂ sounds turn into ㅇ, ㄴ, ㅁ before ㄴ or ㅁ.' },
  'nasal-r': { ko: 'ㄹ의 비음화', name: 'ㄹ becomes ㄴ', text: 'After ㅁ, ㅇ (and after ㄱ, ㅂ) a following ㄹ is said ㄴ.' },
  liquid: { ko: '유음화', name: 'ㄴ becomes ㄹ', text: 'ㄴ next to ㄹ is said ㄹ, giving a long l.' },
  tense: { ko: '경음화', name: 'Tensing', text: 'After a ㄱ, ㄷ or ㅂ sound, the next ㄱ ㄷ ㅂ ㅅ ㅈ is said tense: ㄲ ㄸ ㅃ ㅆ ㅉ.' },
  'tense-adn': { ko: '경음화 (-(으)ㄹ)', name: 'Tensing after -(으)ㄹ', text: 'After the future modifier -(으)ㄹ, the next ㄱ ㄷ ㅂ ㅅ ㅈ is said tense: 갈 거예요 [갈 꺼예요].' },
  'tense-lex': { ko: '경음화 (단어)', name: 'Tensing in this word', text: 'This word is said with a tense consonant that the spelling does not show. Learn it as part of the word.' },
  aspirate: { ko: '격음화', name: 'Aspiration', text: 'ㅎ next to ㄱ, ㄷ, ㅂ, ㅈ merges with it into ㅋ, ㅌ, ㅍ, ㅊ.' },
  'h-drop': { ko: 'ㅎ 탈락', name: 'Silent ㅎ', text: 'A final ㅎ is not said before a vowel, and goes silent after ㄴ or ㄹ before ㄴ.' },
  palatal: { ko: '구개음화', name: 'Palatalisation', text: 'A final ㄷ or ㅌ before 이 (or 히) is said ㅈ or ㅊ: 같이 [가치].' },
  'n-insert': { ko: 'ㄴ 첨가', name: 'Added ㄴ', text: 'In some compounds an extra ㄴ sound is added before 이, 야, 여, 요, 유.' },
  vowel: { ko: '모음', name: 'Vowel change', text: 'ㅕ after ㅈ ㅉ ㅊ is said ㅓ (가져 [가저]); ㅢ after a consonant is said ㅣ (희망 [히망]).' },
};

// Respellings: [spelling, respelling for the regular rules, rule]. Every pair keeps its block count.
const RESPELL = [
  ['맛없', '맏없', 'liaison'], ['멋없', '먿없', 'liaison'], ['겉옷', '걷옷', 'liaison'], ['첫인상', '첟인상', 'liaison'], ['헛웃음', '헏웃음', 'liaison'],
  ['색연필', '색년필', 'n-insert'], ['서울역', '서울녁', 'n-insert'], ['강남역', '강남녁', 'n-insert'], ['시청역', '시청녁', 'n-insert'],
  ['부산역', '부산녁', 'n-insert'], ['식용유', '식용뉴', 'n-insert'], ['담요', '담뇨', 'n-insert'], ['꽃잎', '꽃닢', 'n-insert'],
  ['한여름', '한녀름', 'n-insert'], ['솜이불', '솜니불', 'n-insert'], ['물약', '물냑', 'n-insert'], ['알약', '알냑', 'n-insert'],
  ['휘발유', '휘발뉴', 'n-insert'], ['그럼요', '그럼뇨', 'n-insert'], ['집안일', '집안닐', 'n-insert'], ['볼일', '볼닐', 'n-insert'],
  ['할 일', '할 릴', 'n-insert'], ['무슨 일', '무슨 닐', 'n-insert'], ['생산량', '생산냥', 'nasal-r'], ['입원료', '입원뇨', 'nasal-r'],
  ['의견란', '의견난', 'nasal-r'], ['결단력', '결딴녁', 'nasal-r'],
  ['문법', '문뻡', 'tense-lex'], ['손가락', '손까락', 'tense-lex'], ['물고기', '물꼬기', 'tense-lex'], ['눈사람', '눈싸람', 'tense-lex'],
  ['비빔밥', '비빔빱', 'tense-lex'], ['일주일', '일쭈일', 'tense-lex'], ['열심', '열씸', 'tense-lex'], ['발달', '발딸', 'tense-lex'],
  ['갈등', '갈뜽', 'tense-lex'], ['출석', '출썩', 'tense-lex'], ['결정', '결쩡', 'tense-lex'], ['실수', '실쑤', 'tense-lex'],
  ['절대', '절때', 'tense-lex'], ['발전', '발쩐', 'tense-lex'], ['일시', '일씨', 'tense-lex'], ['글자', '글짜', 'tense-lex'],
  ['물가', '물까', 'tense-lex'], ['술집', '술찝', 'tense-lex'], ['밤길', '밤낄', 'tense-lex'], ['산길', '산낄', 'tense-lex'],
  ['강가', '강까', 'tense-lex'], ['여권', '여꿘', 'tense-lex'], ['인기', '인끼', 'tense-lex'], ['사건', '사껀', 'tense-lex'],
  ['조건', '조껀', 'tense-lex'], ['성격', '성껵', 'tense-lex'], ['점수', '점쑤', 'tense-lex'], ['안과', '안꽈', 'tense-lex'],
  ['치과', '치꽈', 'tense-lex'], ['내과', '내꽈', 'tense-lex'], ['문자', '문짜', 'tense-lex'], ['용돈', '용똔', 'tense-lex'],
  ['길가', '길까', 'tense-lex'], ['봄비', '봄삐', 'tense-lex'], ['아침밥', '아침빱', 'tense-lex'], ['오늘밤', '오늘빰', 'tense-lex'],
  ['노래방', '노래빵', 'tense-lex'], ['찜질방', '찜질빵', 'tense-lex'], ['빵집', '빵찝', 'tense-lex'], ['물병', '물뼝', 'tense-lex'],
  ['장점', '장쩜', 'tense-lex'], ['단점', '단쩜', 'tense-lex'], ['가능성', '가능썽', 'tense-lex'], ['보름달', '보름딸', 'tense-lex'],
  ['산불', '산뿔', 'tense-lex'], ['등불', '등뿔', 'tense-lex'], ['초점', '초쩜', 'tense-lex'], ['인격', '인껵', 'tense-lex'],
].sort((a, b) => b[0].length - a[0].length);

// Words after an -(으)ㄹ modifier whose first sound is said tense (갈 거예요, 할 수 있어요).
const DEPENDENT = new Set(['거', '거예요', '거야', '거지', '거죠', '거고', '거면', '거니까', '거라고', '겁니다', '겁니까', '걸', '걸요', '건', '건가요',
  '것', '것을', '것이', '것은', '것도', '것이다', '것입니다', '수', '수가', '수는', '수도', '수밖에', '줄', '줄을', '줄은', '줄도', '데', '데가',
  '데는', '데도', '적', '적이', '적은', '적도', '곳', '곳이', '곳에', '곳은', '바', '바가', '바를', '지']);

function applyRespell(text, tensify) {
  const marks = []; // [startIndex, length, rule]
  let out = text;
  for (const [from, to, rule] of RESPELL) {
    if (!tensify && rule === 'tense-lex') continue;
    let idx = out.indexOf(from);
    while (idx !== -1) {
      const before = out[idx - 1];
      // only at the start of a word, or inside a compound for the place-name + 역 kind
      const atStart = idx === 0 || !isSyllable(before);
      if (atStart || rule === 'n-insert') {
        out = out.slice(0, idx) + to + out.slice(idx + from.length);
        marks.push([idx, from.length, rule]);
      }
      idx = out.indexOf(from, idx + to.length);
    }
  }
  return { text: out, marks };
}

export function pronounce(input, opts = {}) {
  const { connected = true, tensify = true, vowels = true, respell = true } = opts;
  const original = String(input).normalize('NFC');
  const { text, marks } = respell ? applyRespell(original, tensify) : { text: original, marks: [] };
  const chars = [...text];
  const origChars = [...original];
  const units = chars.map((ch, i) => {
    const d = decompose(ch);
    if (!d) return { sep: ch, i };
    return { ...d, orig: decompose(origChars[i]) || d, ch: origChars[i], i };
  });
  const rules = [];
  const add = (id, a, b, detail) => rules.push({ id, at: [a, b].filter((x) => x != null), detail });
  for (const [start, len, rule] of marks) add(rule, start, start + len - 1);

  // pairs of syllable indices that touch: [a, b, crossWord]
  const pairs = [];
  for (let i = 0; i < units.length; i++) {
    if (units[i].sep !== undefined) continue;
    if (units[i + 1] && units[i + 1].sep === undefined) pairs.push([i, i + 1, false]);
    else if (connected && units[i + 1]?.sep === ' ' && units[i + 2] && units[i + 2].sep === undefined) pairs.push([i, i + 2, true]);
  }
  const wordEnd = (i) => !(units[i + 1] && units[i + 1].sep === undefined);
  const nextWord = (i) => { // the word that starts after a space following index i
    let j = i + 2, w = '';
    while (units[j] && units[j].sep === undefined) { w += units[j].ch; j++; }
    return w;
  };
  const sentenceEnds = (i) => { // nothing but punctuation or the end after this word
    let j = i + 1;
    while (units[j] && units[j].sep !== undefined && units[j].sep !== ' ') j++;
    if (!units[j]) return true;
    if (units[j].sep === ' ') return j > i + 1; // punctuation then space
    return false;
  };

  // 1. ㅎ rules
  for (const [a, b, cross] of pairs) {
    const A = units[a], B = units[b];
    if (!A.t) continue;
    if (!cross && (A.t === 'ㅎ' || A.t === 'ㄶ' || A.t === 'ㅀ')) {
      const rest = A.t === 'ㅎ' ? '' : A.t === 'ㄶ' ? 'ㄴ' : 'ㄹ';
      if (B.l === 'ㄱ' || B.l === 'ㄷ' || B.l === 'ㅈ') { B.l = { 'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅈ': 'ㅊ' }[B.l]; A.t = rest; add('aspirate', a, b); }
      else if (B.l === 'ㅅ') { B.l = 'ㅆ'; A.t = rest; add('tense', a, b); }
      else if (B.l === 'ㄴ') { if (A.t === 'ㅎ') { A.t = 'ㄴ'; add('nasal', a, b); } else { A.t = rest; add('h-drop', a, b); } }
      else if (B.l === 'ㅇ') { A.t = rest; add('h-drop', a, b); }
      continue;
    }
    if (B.l !== 'ㅎ') continue;
    if (cross) {
      const rep = REP[A.t];
      if (rep === 'ㄱ' || rep === 'ㄷ' || rep === 'ㅂ') { B.l = { 'ㄱ': 'ㅋ', 'ㄷ': 'ㅌ', 'ㅂ': 'ㅍ' }[rep]; A.t = ''; add('aspirate', a, b); }
      continue;
    }
    const t = A.t;
    let asp = null, keep = '';
    if (t === 'ㄱ' || t === 'ㄲ') asp = 'ㅋ';
    else if (t === 'ㄺ') { asp = 'ㅋ'; keep = 'ㄹ'; }
    else if (t === 'ㄷ' || t === 'ㅅ' || t === 'ㅆ' || t === 'ㅌ') asp = (t === 'ㄷ' || t === 'ㅌ') && B.v === 'ㅣ' ? 'ㅊ' : 'ㅌ';
    else if (t === 'ㅈ' || t === 'ㅊ') asp = 'ㅊ';
    else if (t === 'ㄵ') { asp = 'ㅊ'; keep = 'ㄴ'; }
    else if (t === 'ㅂ' || t === 'ㅍ') asp = 'ㅍ';
    else if (t === 'ㄼ') { asp = 'ㅍ'; keep = 'ㄹ'; }
    if (asp) { B.l = asp; A.t = keep; add(asp === 'ㅊ' && B.v === 'ㅣ' && (t === 'ㄷ' || t === 'ㅌ') ? 'palatal' : 'aspirate', a, b); }
  }

  // 2. linking and palatalisation
  for (const [a, b, cross] of pairs) {
    const A = units[a], B = units[b];
    if (B.l !== 'ㅇ' || !A.t || A.t === 'ㅇ' || A.t === 'ㅎ') continue;
    if (!cross) {
      if ((A.t === 'ㄷ' || A.t === 'ㅌ' || A.t === 'ㄾ') && B.v === 'ㅣ') {
        B.l = A.t === 'ㄷ' ? 'ㅈ' : 'ㅊ'; A.t = A.t === 'ㄾ' ? 'ㄹ' : ''; add('palatal', a, b);
      } else if (CLUSTERS[A.t]) {
        const [x, y] = CLUSTERS[A.t]; A.t = x; B.l = y; add('cluster', a, b);
      } else { B.l = A.t; A.t = ''; add('liaison', a, b); }
    } else {
      if (Y_VOWELS.has(B.v)) continue;
      const rep = REP[A.t];
      if (rep === 'ㅇ') continue;
      B.l = rep; A.t = ''; add('liaison', a, b);
    }
  }

  // 3. the seven final sounds
  for (let i = 0; i < units.length; i++) {
    const U = units[i];
    if (U.sep !== undefined || !U.t) continue;
    const pair = pairs.find((p) => p[0] === i && !p[2]);
    const N = pair ? units[pair[1]] : null;
    let rep;
    if (U.t === 'ㄺ') {
      rep = N && N.l === 'ㄱ' && !RG_NOUNS.has(U.ch) ? 'ㄹ' : 'ㄱ';
      if (rep === 'ㄹ') U.tenseNext = true;
    } else if (U.t === 'ㄼ') {
      const isBalp = U.ch === '밟' || (U.ch === '넓' && N && (N.ch === '죽' || N.ch === '둥'));
      rep = isBalp ? 'ㅂ' : 'ㄹ';
      if (rep === 'ㄹ') U.tenseNext = true;
    } else {
      rep = REP[U.t] || U.t;
      if (U.t === 'ㄵ' || U.t === 'ㄻ' || U.t === 'ㄾ' || U.t === 'ㄽ') U.tenseNext = true;
    }
    if (rep !== U.t) { add(CLUSTERS[U.t] ? 'cluster' : 'neutral', i, null); U.t = rep; }
  }

  // 4. ㄹ after ㅁ ㅇ ㄱ ㅂ → ㄴ; ㄴ next to ㄹ → ㄹ; nasalisation
  for (const [a, b, cross] of pairs) {
    const A = units[a], B = units[b];
    if (B.l === 'ㄹ' && ['ㅁ', 'ㅇ', 'ㄱ', 'ㄷ', 'ㅂ'].includes(A.t)) { B.l = 'ㄴ'; add('nasal-r', a, b); }
    if (!cross) {
      if (A.t === 'ㄴ' && B.l === 'ㄹ') { A.t = 'ㄹ'; add('liquid', a, b); }
      else if (A.t === 'ㄹ' && B.l === 'ㄴ') { B.l = 'ㄹ'; add('liquid', a, b); }
    }
    if (NASAL[A.t] && (B.l === 'ㄴ' || B.l === 'ㅁ')) { A.t = NASAL[A.t]; add('nasal', a, b); }
  }

  // 5. tensing
  if (tensify) {
    for (const [a, b, cross] of pairs) {
      const A = units[a], B = units[b];
      if (!TENSE[B.l]) continue;
      if (A.t === 'ㄱ' || A.t === 'ㄷ' || A.t === 'ㅂ' || (A.tenseNext && B.l !== 'ㅂ' && !cross)) { B.l = TENSE[B.l]; add('tense', a, b); continue; }
      if (A.t !== 'ㄹ') continue;
      if (cross && wordEnd(a) && DEPENDENT.has(nextWord(a))) { B.l = TENSE[B.l]; add('tense-adn', a, b); continue; }
      if (!cross) {
        const after = units[b + 1];
        const endsHere = wordEnd(b);
        if ((B.ch === '게' && ((after && after.ch === '요' && wordEnd(b + 1)) || (endsHere && sentenceEnds(b)))) ||
            (B.ch === '걸' && (endsHere || (after && after.ch === '요'))) ||
            (B.ch === '수' && after && after.ch === '록')) { B.l = TENSE[B.l]; add('tense-adn', a, b); }
      }
    }
  }

  // 6. vowels
  if (vowels) {
    for (let i = 0; i < units.length; i++) {
      const U = units[i];
      if (U.sep !== undefined) continue;
      if ((U.l === 'ㅈ' || U.l === 'ㅉ' || U.l === 'ㅊ') && U.v === 'ㅕ') { U.v = 'ㅓ'; add('vowel', i, null); }
      else if (U.l !== 'ㅇ' && U.v === 'ㅢ') { U.v = 'ㅣ'; add('vowel', i, null); }
    }
  }

  const out = units.map((u) => (u.sep !== undefined ? u.sep : compose(u.l, u.v, u.t))).join('');
  const changed = units.map((u) => u.sep === undefined && (u.l !== u.orig.l || u.v !== u.orig.v || u.t !== u.orig.t));
  // For display, words whose sounds run together (a consonant moved across the space) are written
  // as one breath group, as pronunciation dictionaries do: [매이라침], not [매이 라침].
  const joined = new Set(rules.filter((r) => (r.id === 'liaison' || r.id === 'aspirate') && r.at.length === 2 && r.at[1] - r.at[0] === 2 && units[r.at[0] + 1]?.sep === ' ').map((r) => r.at[0] + 1));
  const display = [], displayChanged = [];
  units.forEach((u, i) => {
    if (joined.has(i)) return;
    display.push(u.sep !== undefined ? u.sep : compose(u.l, u.v, u.t));
    displayChanged.push(changed[i]);
  });
  // keep one record per rule and place, in reading order
  const seen = new Set();
  const list = rules.filter((r) => { const k = r.id + ':' + r.at.join(','); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((x, y) => x.at[0] - y.at[0]);
  return { input: original, text: out, changed, display: display.join(''), displayChanged, rules: list, units };
}

// The rules applied to a text, grouped per word for display: [{ word, said, rules: [ids] }].
export function explain(text, opts) {
  const res = pronounce(text, opts);
  const words = [];
  let start = 0;
  const chars = [...res.input], said = [...res.text];
  for (let i = 0; i <= chars.length; i++) {
    if (i === chars.length || chars[i] === ' ') {
      if (i > start) {
        const ids = [...new Set(res.rules.filter((r) => r.at.some((p) => p >= start && p < i)).map((r) => r.id))];
        words.push({ word: chars.slice(start, i).join(''), said: said.slice(start, i).join(''), rules: ids });
      }
      start = i + 1;
    }
  }
  return { ...res, words };
}

const RR_L = { 'ㄱ': 'g', 'ㄲ': 'kk', 'ㄴ': 'n', 'ㄷ': 'd', 'ㄸ': 'tt', 'ㄹ': 'r', 'ㅁ': 'm', 'ㅂ': 'b', 'ㅃ': 'pp', 'ㅅ': 's', 'ㅆ': 'ss', 'ㅇ': '', 'ㅈ': 'j', 'ㅉ': 'jj', 'ㅊ': 'ch', 'ㅋ': 'k', 'ㅌ': 't', 'ㅍ': 'p', 'ㅎ': 'h' };
const RR_V = { 'ㅏ': 'a', 'ㅐ': 'ae', 'ㅑ': 'ya', 'ㅒ': 'yae', 'ㅓ': 'eo', 'ㅔ': 'e', 'ㅕ': 'yeo', 'ㅖ': 'ye', 'ㅗ': 'o', 'ㅘ': 'wa', 'ㅙ': 'wae', 'ㅚ': 'oe', 'ㅛ': 'yo', 'ㅜ': 'u', 'ㅝ': 'wo', 'ㅞ': 'we', 'ㅟ': 'wi', 'ㅠ': 'yu', 'ㅡ': 'eu', 'ㅢ': 'ui', 'ㅣ': 'i' };
const RR_T = { 'ㄱ': 'k', 'ㄴ': 'n', 'ㄷ': 't', 'ㄹ': 'l', 'ㅁ': 'm', 'ㅂ': 'p', 'ㅇ': 'ng' };

// Revised Romanization, written from the pronunciation without tensing (as the system requires).
// syllables: a hyphen between the blocks of a word (아기 → a-gi), so a beginner can match each block
// to its sound. The spelling is still that of the pronounced blocks (감사합니다 → gam-sa-ham-ni-da).
export function romanize(text, { syllables = false } = {}) {
  const { units } = pronounce(text, { tensify: false, vowels: false });
  let out = '', prevT = '', inWord = false;
  for (const u of units) {
    if (u.sep !== undefined) { out += u.sep; prevT = ''; inWord = false; continue; }
    let l = RR_L[u.l];
    if (u.l === 'ㄹ' && prevT === 'ㄹ') l = 'l';
    out += (syllables && inWord ? '-' : '') + l + RR_V[u.v] + (u.t ? (RR_T[u.t] ?? '') : '');
    prevT = u.t;
    inWord = true;
  }
  return out;
}
