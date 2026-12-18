// Conjugation: dictionary form + ending → the conjugated word, for the TOPIK I endings, with the
// irregular classes (ㅂ ㄷ ㅅ ㅎ 르 ㄹ 으, 하다) and the copula 이다. Every ending is written as a
// recipe on three bases: the 아/어 form, the (으) form and the bare stem.

import { decompose, compose, isSyllable, hasFinal, finalOf, vowelOf, withFinal } from './hangul.js';

const lastOf = (s) => s[s.length - 1];
const init = (s) => s.slice(0, -1);

// Lexical facts the spelling cannot tell.
const IRR_B_VERBS = new Set(['돕', '눕', '줍', '굽']); // ㅂ verbs that are irregular (most ㅂ verbs are regular)
const REG_B_ADJ = new Set(['좁']); // ㅂ adjectives that are regular (most are irregular)
const IRR_D = new Set(['듣', '걷', '묻', '싣', '깨닫', '일컫']); // 묻다 "to ask" (to bury is regular: pass irr: '')
const IRR_S = new Set(['낫', '짓', '붓', '긋', '잇', '젓']);
const REG_H = new Set(['좋', '놓', '넣', '낳', '쌓', '닿', '찧', '빻']);
const REG_REU = new Set(['따르', '치르', '들르', '우러르']); // 르 stems that only drop ㅡ
const WA_B = new Set(['돕', '곱']); // ㅂ irregulars that take 와 rather than 워

export function stemOf(dict) {
  return dict.endsWith('다') ? dict.slice(0, -1) : dict;
}

// Which class a verb or adjective belongs to. irr may be given by the word list to settle a case.
export function classify(dict, pos = 'v', irr) {
  const stem = stemOf(dict);
  if (dict === '이다') return 'copula';
  if (irr === '' || irr === 'reg') return regularClass(stem);
  if (irr) return irr;
  const last = lastOf(stem);
  const d = decompose(last);
  if (!d) return 'regular';
  if (stem.endsWith('하')) return 'hada';
  if (d.t === 'ㅂ') {
    if (pos === 'a') return REG_B_ADJ.has(stem) ? 'regular' : 'ㅂ';
    return IRR_B_VERBS.has(stem) ? 'ㅂ' : 'regular';
  }
  if (d.t === 'ㄷ' && IRR_D.has(stem)) return 'ㄷ';
  if (d.t === 'ㅅ' && IRR_S.has(stem)) return 'ㅅ';
  if (d.t === 'ㅎ' && !REG_H.has(stem) && pos === 'a') return 'ㅎ';
  if (d.t === 'ㄹ') return 'ㄹ';
  if (last === '르' && stem.length > 1) return REG_REU.has(stem) ? '으' : '르';
  if (d.v === 'ㅡ' && !d.t) return '으';
  return 'regular';
}
function regularClass(stem) {
  const d = decompose(lastOf(stem));
  if (stem.endsWith('하')) return 'hada';
  if (d && d.t === 'ㄹ') return 'ㄹ';
  if (d && d.v === 'ㅡ' && !d.t) return '으';
  return 'regular';
}

const BRIGHT = new Set(['ㅏ', 'ㅑ', 'ㅗ', 'ㅛ', 'ㅘ']);

// The 아/어 form ("infinitive"): 가 → 가, 먹 → 먹어, 하 → 해, 듣 → 들어 ...
export function infinitive(dict, pos, irr) {
  const cls = classify(dict, pos, irr);
  const stem = stemOf(dict);
  const last = lastOf(stem);
  const d = decompose(last);
  switch (cls) {
    case 'copula': return '이어';
    case 'hada': return init(stem) + '해';
    case 'ㅂ': return init(stem) + compose(d.l, d.v) + (WA_B.has(stem) ? '와' : '워');
    case 'ㄷ': { const s = init(stem) + withFinal(last, 'ㄹ'); return s + (BRIGHT.has(d.v) ? '아' : '어'); }
    case 'ㅅ': return init(stem) + compose(d.l, d.v) + (BRIGHT.has(d.v) ? '아' : '어');
    case 'ㅎ': {
      const v = d.v === 'ㅑ' || d.v === 'ㅕ' ? 'ㅒ' : 'ㅐ';
      return init(stem) + compose(d.l, v);
    }
    case '르': {
      const prev = stem[stem.length - 2];
      const pd = decompose(prev);
      const head = stem.slice(0, -2) + withFinal(prev, 'ㄹ');
      return head + (BRIGHT.has(pd.v) ? '라' : '러');
    }
    case '으': {
      if (stem.length === 1) return compose(d.l, 'ㅓ');
      const pd = decompose(stem[stem.length - 2]);
      return init(stem) + compose(d.l, pd && BRIGHT.has(pd.v) ? 'ㅏ' : 'ㅓ');
    }
    default: {
      if (d.t) return stem + (BRIGHT.has(d.v) ? '아' : '어');
      // open syllable: contract
      const c = { 'ㅏ': 'ㅏ', 'ㅓ': 'ㅓ', 'ㅕ': 'ㅕ', 'ㅐ': 'ㅐ', 'ㅔ': 'ㅔ', 'ㅗ': 'ㅘ', 'ㅜ': 'ㅝ', 'ㅣ': 'ㅕ', 'ㅚ': 'ㅙ' }[d.v];
      if (c) return init(stem) + compose(d.l, c);
      return stem + (BRIGHT.has(d.v) ? '아' : '어'); // ㅟ ㅢ and others stay apart: 쉬어, 띄어
    }
  }
}

// Join a base and a suffix that may start with a bare final (ㄴ ㄹ ㅁ ㅂ) to merge into the base.
function join(base, suffix) {
  const first = suffix[0];
  if (['ㄴ', 'ㄹ', 'ㅁ', 'ㅂ'].includes(first)) {
    const last = lastOf(base);
    if (isSyllable(last) && !hasFinal(last)) return init(base) + withFinal(last, first) + suffix.slice(1);
    if (isSyllable(last) && finalOf(last) === 'ㄹ' && first === 'ㄹ') return base + suffix.slice(1); // 살 + ㄹ → 살
    return base + suffix.slice(1);
  }
  return base + suffix;
}

// The (으) form: the stem as it stands before -(으)세요, -(으)면, -(으)ㄹ ... ; rest is the part after 으.
// The consonant a suffix starts with, whether it is a bare final (ㄹ in -(으)ㄹ) or a block (세 in -세요).
function onset(rest) {
  const c = rest[0];
  if (!isSyllable(c)) return c;
  return decompose(c).l;
}

export function withEu(dict, pos, irr, rest) {
  const cls = classify(dict, pos, irr);
  const stem = stemOf(dict);
  const last = lastOf(stem);
  const d = decompose(last);
  switch (cls) {
    case 'copula': return join('이', rest);
    case 'ㅂ': return join(init(stem) + compose(d.l, d.v) + '우', rest);
    case 'ㄷ': return join(init(stem) + withFinal(last, 'ㄹ') + '으', rest);
    case 'ㅅ': return join(init(stem) + compose(d.l, d.v) + '으', rest);
    case 'ㅎ': return join(init(stem) + compose(d.l, d.v), rest);
    case 'ㄹ': {
      // no 으; ㄹ merges with a bare ㄹ, drops before ㄴ ㅂ ㅅ, and stays before ㅁ and 러/려
      if (rest[0] === 'ㄹ') return stem + rest.slice(1);
      if (['ㄴ', 'ㅂ', 'ㅅ'].includes(onset(rest))) return join(init(stem) + compose(d.l, d.v), rest);
      return stem + rest;
    }
    default:
      return join(d.t ? stem + '으' : stem, rest);
  }
}
const fixMarker = (s) => s;

// The bare stem before consonant endings (-고, -지, -네요, -는): ㄹ drops before ㄴ.
export function plain(dict, pos, irr, rest) {
  const cls = classify(dict, pos, irr);
  const stem = cls === 'copula' ? '이' : stemOf(dict);
  if (cls === 'ㄹ' && onset(rest) === 'ㄴ') {
    const d = decompose(lastOf(stem));
    return join(init(stem) + compose(d.l, d.v), rest);
  }
  return join(stem, rest);
}

export function past(dict, pos, irr) {
  const cls = classify(dict, pos, irr);
  if (cls === 'copula') return '이었';
  const inf = infinitive(dict, pos, irr);
  return init(inf) + withFinal(lastOf(inf), 'ㅆ');
}

// Formal -(스)ㅂ니다
export function formal(dict, pos, irr, q = false) {
  const cls = classify(dict, pos, irr);
  const tail = q ? '니까' : '니다';
  if (cls === 'copula') return '입' + tail;
  const stem = stemOf(dict);
  const last = lastOf(stem);
  const d = decompose(last);
  if (cls === 'ㄹ') return init(stem) + compose(d.l, d.v, 'ㅂ') + tail;
  if (d.t) return stem + '습' + tail;
  return init(stem) + compose(d.l, d.v, 'ㅂ') + tail;
}

// Honorific stems that replace the verb itself.
const HONORIFIC = { '먹다': '드시다', '마시다': '드시다', '자다': '주무시다', '있다': '계시다', '말하다': '말씀하시다' };

// The endings a TOPIK I learner drills. f(dict, pos, irr) → string. For adjectives only the endings
// with adj: true apply; for verbs those with verb: true.
const V = { verb: true, adj: false }, VA = { verb: true, adj: true };
export const ENDINGS = {
  'present': { ...VA, label: '-아/어요', en: 'present (polite)', f: (w, p, i) => w === '이다' ? '이에요' : infinitive(w, p, i) + '요' },
  'past': { ...VA, label: '-았/었어요', en: 'past (polite)', f: (w, p, i) => past(w, p, i) + '어요' },
  'formal': { ...VA, label: '-(스)ㅂ니다', en: 'present (formal)', f: (w, p, i) => formal(w, p, i) },
  'formal-q': { ...VA, label: '-(스)ㅂ니까?', en: 'question (formal)', f: (w, p, i) => formal(w, p, i, true) },
  'formal-past': { ...VA, label: '-았/었습니다', en: 'past (formal)', f: (w, p, i) => past(w, p, i) + '습니다' },
  'future': { ...VA, label: '-(으)ㄹ 거예요', en: 'future / plan', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄹ')) + ' 거예요' },
  'want': { ...V, label: '-고 싶어요', en: 'want to', f: (w, p, i) => plain(w, p, i, '고') + ' 싶어요' },
  'progressive': { ...V, label: '-고 있어요', en: 'is doing', f: (w, p, i) => plain(w, p, i, '고') + ' 있어요' },
  'neg': { ...VA, label: '-지 않아요', en: 'do not', f: (w, p, i) => plain(w, p, i, '지') + ' 않아요' },
  'please': { ...V, label: '-(으)세요', en: 'please do (polite request)', f: (w, p, i) => honorific(w, p, i, '세요') },
  'hon-past': { ...VA, label: '-(으)셨어요', en: 'past (honorific)', f: (w, p, i) => honorific(w, p, i, '셨어요') },
  'dont': { ...V, label: '-지 마세요', en: "please don't", f: (w, p, i) => plain(w, p, i, '지') + ' 마세요' },
  'can': { ...V, label: '-(으)ㄹ 수 있어요', en: 'can', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄹ')) + ' 수 있어요' },
  'cannot': { ...V, label: '-(으)ㄹ 수 없어요', en: 'cannot', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄹ')) + ' 수 없어요' },
  'must': { ...VA, label: '-아/어야 해요', en: 'must', f: (w, p, i) => infinitive(w, p, i) + '야 해요' },
  'may': { ...V, label: '-아/어도 돼요', en: 'may, it is okay to', f: (w, p, i) => infinitive(w, p, i) + '도 돼요' },
  'mustnot': { ...V, label: '-(으)면 안 돼요', en: 'must not', f: (w, p, i) => fixMarker(withEu(w, p, i, '면')) + ' 안 돼요' },
  'shall': { ...V, label: '-(으)ㄹ까요?', en: 'shall we / shall I?', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄹ까요?')) },
  'lets': { ...V, label: '-(으)ㅂ시다', en: "let's (formal)", f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㅂ시다')) },
  'will': { ...V, label: '-(으)ㄹ게요', en: 'I will (promise)', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄹ게요')) },
  'for-me': { ...V, label: '-아/어 주세요', en: 'please do for me', f: (w, p, i) => infinitive(w, p, i) + ' 주세요' },
  'try': { ...V, label: '-아/어 보세요', en: 'try doing', f: (w, p, i) => infinitive(w, p, i) + ' 보세요' },
  'tried': { ...V, label: '-아/어 봤어요', en: 'have tried', f: (w, p, i) => infinitive(w, p, i) + ' 봤어요' },
  'experience': { ...V, label: '-(으)ㄴ 적이 있어요', en: 'have ever done', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄴ')) + ' 적이 있어요' },
  'and': { ...VA, label: '-고', en: 'and', f: (w, p, i) => plain(w, p, i, '고') },
  'but': { ...VA, label: '-지만', en: 'but', f: (w, p, i) => plain(w, p, i, '지만') },
  'so': { ...VA, label: '-아/어서', en: 'so, because; and then', f: (w, p, i) => w === '이다' ? '이라서' : infinitive(w, p, i) + '서' },
  'because': { ...VA, label: '-(으)니까', en: 'because (reason for a request)', f: (w, p, i) => fixMarker(withEu(w, p, i, '니까')) },
  'if': { ...VA, label: '-(으)면', en: 'if, when', f: (w, p, i) => fixMarker(withEu(w, p, i, '면')) },
  'while': { ...V, label: '-(으)면서', en: 'while', f: (w, p, i) => fixMarker(withEu(w, p, i, '면서')) },
  'to-go': { ...V, label: '-(으)러 가요', en: 'go (somewhere) to do', f: (w, p, i) => fixMarker(withEu(w, p, i, '러')) + ' 가요' },
  'intend': { ...V, label: '-(으)려고 해요', en: 'intend to, plan to', f: (w, p, i) => fixMarker(withEu(w, p, i, '려고')) + ' 해요' },
  'before': { ...V, label: '-기 전에', en: 'before doing', f: (w, p, i) => plain(w, p, i, '기') + ' 전에' },
  'after': { ...V, label: '-(으)ㄴ 후에', en: 'after doing', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄴ')) + ' 후에' },
  'when': { ...VA, label: '-(으)ㄹ 때', en: 'when', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄹ')) + ' 때' },
  'wow': { ...VA, label: '-네요', en: 'oh, I see that... (surprise)', f: (w, p, i) => plain(w, p, i, '네요') },
  'right': { ...VA, label: '-지요 (-죠)', en: "..., right?", f: (w, p, i) => plain(w, p, i, '지요') },
  'background': { ...VA, label: '-는데요 / -(으)ㄴ데요', en: 'background, softening', f: (w, p, i) => (isAdjLike(w, p) ? fixMarker(withEu(w, p, i, 'ㄴ데요')) : plain(w, p, i, '는데요')) },
  'bg': { ...VA, label: '-는데 / -(으)ㄴ데', en: 'background; but (mid-sentence)', f: (w, p, i) => (isAdjLike(w, p) ? fixMarker(withEu(w, p, i, 'ㄴ데')) : plain(w, p, i, '는데')) },
  'mod-now': { ...VA, label: '-는 / -(으)ㄴ + noun', en: 'modifier (present)', f: (w, p, i) => (isAdjLike(w, p) ? fixMarker(withEu(w, p, i, 'ㄴ')) : plain(w, p, i, '는')) },
  'mod-past': { ...V, label: '-(으)ㄴ + noun', en: 'modifier (past)', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄴ')) },
  'mod-future': { ...VA, label: '-(으)ㄹ + noun', en: 'modifier (future)', f: (w, p, i) => fixMarker(withEu(w, p, i, 'ㄹ')) },
  'will-guess': { ...VA, label: '-겠어요', en: 'will / must be (guess)', f: (w, p, i) => plain(w, p, i, '겠어요') },
};

// Adjectives take -(으)ㄴ as their modifier; 있다/없다 and the adjectives built on them take -는.
const isAdjLike = (w, p) => (p === 'a' && !/(있|없)다$/.test(w)) || w === '이다';

function honorific(dict, pos, irr, rest) {
  const h = HONORIFIC[dict];
  if (h) return stemOf(h).slice(0, -1) + ({ '세요': '세요', '셨어요': '셨어요' }[rest]);
  return fixMarker(withEu(dict, pos, irr, rest));
}

export function conjugate(dict, ending, pos = 'v', irr) {
  const e = ENDINGS[ending];
  if (!e) throw new Error('Unknown ending ' + ending);
  return fixMarker(e.f(dict, pos, irr));
}

// Answers accepted for a drill: the standard form, plus forms that are also correct.
export function accepted(dict, ending, pos, irr) {
  const main = conjugate(dict, ending, pos, irr);
  const out = new Set([main]);
  if (ending === 'right') out.add(main.replace(/지요$/, '죠'));
  if (HONORIFIC[dict] && (ending === 'please' || ending === 'hon-past')) {
    out.add(fixMarker(withEu(dict, pos, irr, ending === 'please' ? '세요' : '셨어요')));
  }
  if (dict === '놓다' && (ending === 'present' || ending === 'past')) out.add(ending === 'present' ? '놔요' : '놨어요');
  return [...out];
}

// The copula with a noun: 학생 → 학생이에요, 의사 → 의사예요
export function copula(noun, form = 'present') {
  const last = lastOf(noun);
  const batchim = isSyllable(last) && hasFinal(last);
  switch (form) {
    case 'present': return noun + (batchim ? '이에요' : '예요');
    case 'past': return noun + (batchim ? '이었어요' : '였어요');
    case 'formal': return noun + '입니다';
    case 'neg': return noun + (batchim ? '이' : '가') + ' 아니에요';
    default: return noun;
  }
}

export function vowelHarmonyNote(dict, pos, irr) {
  const cls = classify(dict, pos, irr);
  const notes = {
    hada: '하다 verbs: 하 + 여 → 해.',
    'ㅂ': 'ㅂ irregular: ㅂ turns into 우 before a vowel (덥다 → 더워요, 더우면).',
    'ㄷ': 'ㄷ irregular: ㄷ turns into ㄹ before a vowel (듣다 → 들어요, 들으면).',
    'ㅅ': 'ㅅ irregular: ㅅ drops before a vowel and the vowels do not merge (낫다 → 나아요).',
    'ㅎ': 'ㅎ irregular: ㅎ drops; before 아/어 the vowel becomes ㅐ (그렇다 → 그래요, 그러면).',
    '르': '르 irregular: 르 → ㄹ라/ㄹ러 before 아/어 (모르다 → 몰라요).',
    'ㄹ': 'ㄹ stems: ㄹ drops before ㄴ, ㅂ, ㅅ (살다 → 사세요, 삽니다, 사는) and takes no 으.',
    '으': 'ㅡ drops before 아/어 (쓰다 → 써요, 바쁘다 → 바빠요).',
    copula: '이다: 이에요 after a consonant, 예요 after a vowel.',
    regular: decompose(lastOf(stemOf(dict)))?.t ? 'Consonant-final stem: 아 after ㅏ/ㅗ, 어 otherwise; 으 before (으) endings.' : 'Vowel-final stem: the vowels merge (가 + 아요 → 가요, 보 + 아요 → 봐요, 마시 + 어요 → 마셔요).',
  };
  return notes[cls] || '';
}
