// Hangul: Unicode syllable composition and decomposition, jamo tables and the facts about each letter
// that the lessons, the pronunciation engine, the keyboard and the writing practice share.

export const INITIALS = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
export const VOWELS = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ'];
export const FINALS = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];

const BASE = 0xac00;
const COUNT = 11172;

// Two-letter final clusters and two-part vowels, as the parts they are typed and written from.
export const CLUSTERS = {
  'ㄳ': ['ㄱ', 'ㅅ'], 'ㄵ': ['ㄴ', 'ㅈ'], 'ㄶ': ['ㄴ', 'ㅎ'], 'ㄺ': ['ㄹ', 'ㄱ'], 'ㄻ': ['ㄹ', 'ㅁ'], 'ㄼ': ['ㄹ', 'ㅂ'],
  'ㄽ': ['ㄹ', 'ㅅ'], 'ㄾ': ['ㄹ', 'ㅌ'], 'ㄿ': ['ㄹ', 'ㅍ'], 'ㅀ': ['ㄹ', 'ㅎ'], 'ㅄ': ['ㅂ', 'ㅅ'],
};
export const DOUBLES = { 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' };
export const VOWEL_PARTS = {
  'ㅘ': ['ㅗ', 'ㅏ'], 'ㅙ': ['ㅗ', 'ㅐ'], 'ㅚ': ['ㅗ', 'ㅣ'], 'ㅝ': ['ㅜ', 'ㅓ'], 'ㅞ': ['ㅜ', 'ㅔ'], 'ㅟ': ['ㅜ', 'ㅣ'], 'ㅢ': ['ㅡ', 'ㅣ'],
};

export const CONSONANTS = new Set([...INITIALS, ...Object.keys(CLUSTERS)]);
export const VOWEL_SET = new Set(VOWELS);

export function isSyllable(ch) {
  if (!ch) return false;
  const c = ch.codePointAt(0);
  return c >= BASE && c < BASE + COUNT;
}
export const isJamo = (ch) => CONSONANTS.has(ch) || VOWEL_SET.has(ch);
export const isHangul = (ch) => isSyllable(ch) || isJamo(ch);

export function decompose(ch) {
  if (!isSyllable(ch)) return null;
  const i = ch.codePointAt(0) - BASE;
  return { l: INITIALS[Math.floor(i / 588)], v: VOWELS[Math.floor((i % 588) / 28)], t: FINALS[i % 28] };
}

export function compose(l, v, t = '') {
  const li = INITIALS.indexOf(l), vi = VOWELS.indexOf(v), ti = FINALS.indexOf(t || '');
  if (li < 0 || vi < 0 || ti < 0) return null;
  return String.fromCharCode(BASE + (li * 21 + vi) * 28 + ti);
}

export const hasFinal = (ch) => { const d = decompose(ch); return !!(d && d.t); };
export const finalOf = (ch) => { const d = decompose(ch); return d ? d.t : ''; };
export const vowelOf = (ch) => { const d = decompose(ch); return d ? d.v : ''; };

export function withFinal(ch, t) {
  const d = decompose(ch);
  return d ? compose(d.l, d.v, t) : ch;
}

// Text → flat jamo list, splitting clusters, double consonants kept whole ("닭" → ㄷ ㅏ ㄹ ㄱ).
export function toJamo(text, { splitClusters = true, splitVowels = false } = {}) {
  const out = [];
  for (const ch of text) {
    const d = decompose(ch);
    if (!d) { out.push(ch); continue; }
    out.push(d.l === 'ㅇ' ? 'ㅇ' : d.l);
    if (splitVowels && VOWEL_PARTS[d.v]) out.push(...VOWEL_PARTS[d.v]); else out.push(d.v);
    if (d.t) { if (splitClusters && CLUSTERS[d.t]) out.push(...CLUSTERS[d.t]); else out.push(d.t); }
  }
  return out;
}

export const hangulOnly = (s) => [...String(s)].filter(isSyllable).join('');

// The layout of a block: which way the vowel sits decides where the consonants go.
export function vowelShape(v) {
  if (['ㅗ', 'ㅛ', 'ㅜ', 'ㅠ', 'ㅡ'].includes(v)) return 'horizontal';
  if (['ㅘ', 'ㅙ', 'ㅚ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅢ'].includes(v)) return 'mixed';
  return 'vertical';
}

// Josa helpers: the right particle form for a noun ("학생" → 은, "의사" → 는).
export function particle(noun, withFinalForm, withoutFinalForm) {
  const last = [...noun].pop();
  if (!isSyllable(last)) return withoutFinalForm;
  return hasFinal(last) ? withFinalForm : withoutFinalForm;
}
// (으)로: a noun ending in ㄹ takes 로 like a vowel ending.
export function particleRo(noun) {
  const last = [...noun].pop();
  const t = finalOf(last);
  return !t || t === 'ㄹ' ? '로' : '으로';
}

// ---------------------------------------------------------------------------------------------
// The letters themselves, for the chart and the lessons. Sound notes are written for an English
// speaker; "ex" is a short real word that starts with (or shows) the letter.
export const LETTERS = {
  // basic consonants
  'ㄱ': { name: '기역', rr: 'g / k', kind: 'basic', sound: 'Between g and k at the start of a word; a soft g between vowels; an unreleased k at the end.', ex: ['가방', 'bag'] },
  'ㄴ': { name: '니은', rr: 'n', kind: 'basic', sound: 'n as in "no".', ex: ['나무', 'tree'] },
  'ㄷ': { name: '디귿', rr: 'd / t', kind: 'basic', sound: 'Between d and t; a soft d between vowels; an unreleased t at the end.', ex: ['다리', 'leg; bridge'] },
  'ㄹ': { name: '리을', rr: 'r / l', kind: 'basic', sound: 'A quick tap (like the tt in American "butter") between vowels; l at the end of a syllable.', ex: ['라면', 'instant noodles'] },
  'ㅁ': { name: '미음', rr: 'm', kind: 'basic', sound: 'm as in "mother".', ex: ['머리', 'head; hair'] },
  'ㅂ': { name: '비읍', rr: 'b / p', kind: 'basic', sound: 'Between b and p; a soft b between vowels; an unreleased p at the end.', ex: ['바다', 'sea'] },
  'ㅅ': { name: '시옷', rr: 's', kind: 'basic', sound: 's as in "sun"; close to "sh" before ㅣ (시).', ex: ['사과', 'apple'] },
  'ㅇ': { name: '이응', rr: '– / ng', kind: 'basic', sound: 'Silent at the start of a block (a placeholder before a vowel); ng as in "sing" at the end.', ex: ['아이', 'child'] },
  'ㅈ': { name: '지읒', rr: 'j', kind: 'basic', sound: 'Between j and ch, with no puff of air.', ex: ['지도', 'map'] },
  'ㅎ': { name: '히읗', rr: 'h', kind: 'basic', sound: 'h as in "hat".', ex: ['하나', 'one'] },
  // aspirated
  'ㅋ': { name: '키읔', rr: 'k', kind: 'aspirated', sound: 'k with a strong puff of air, as in "kite".', ex: ['커피', 'coffee'] },
  'ㅌ': { name: '티읕', rr: 't', kind: 'aspirated', sound: 't with a strong puff of air, as in "top".', ex: ['토마토', 'tomato'] },
  'ㅍ': { name: '피읖', rr: 'p', kind: 'aspirated', sound: 'p with a strong puff of air, as in "pie".', ex: ['포도', 'grapes'] },
  'ㅊ': { name: '치읓', rr: 'ch', kind: 'aspirated', sound: 'ch with a strong puff of air, as in "church".', ex: ['치마', 'skirt'] },
  // tense
  'ㄲ': { name: '쌍기역', rr: 'kk', kind: 'tense', sound: 'A tight, hard k with no air: tense the throat, as in "sky".', ex: ['까치', 'magpie'] },
  'ㄸ': { name: '쌍디귿', rr: 'tt', kind: 'tense', sound: 'A tight t with no air, as in "stop".', ex: ['딸기', 'strawberry'] },
  'ㅃ': { name: '쌍비읍', rr: 'pp', kind: 'tense', sound: 'A tight p with no air, as in "spy".', ex: ['빵', 'bread'] },
  'ㅆ': { name: '쌍시옷', rr: 'ss', kind: 'tense', sound: 'A sharp, hissed s, held tight.', ex: ['싸요', 'it is cheap'] },
  'ㅉ': { name: '쌍지읒', rr: 'jj', kind: 'tense', sound: 'A tight j with no air, like the ts-j in "pizza" said hard.', ex: ['짜요', 'it is salty'] },
  // basic vowels
  'ㅏ': { name: '아', rr: 'a', kind: 'vowel', sound: 'a as in "father".', ex: ['아기', 'baby'] },
  'ㅓ': { name: '어', rr: 'eo', kind: 'vowel', sound: 'An open "uh" with the jaw dropped, close to the o in British "hot". Lips are not rounded.', ex: ['어머니', 'mother'] },
  'ㅗ': { name: '오', rr: 'o', kind: 'vowel', sound: 'o as in "go", but pure, with rounded lips and no w at the end.', ex: ['오이', 'cucumber'] },
  'ㅜ': { name: '우', rr: 'u', kind: 'vowel', sound: 'oo as in "moon", lips rounded and pushed forward.', ex: ['우유', 'milk'] },
  'ㅡ': { name: '으', rr: 'eu', kind: 'vowel', sound: 'oo with the lips spread flat, as if smiling. No English equivalent.', ex: ['으악', 'eek! (a scream)'] },
  'ㅣ': { name: '이', rr: 'i', kind: 'vowel', sound: 'ee as in "see".', ex: ['이름', 'name'] },
  'ㅐ': { name: '애', rr: 'ae', kind: 'vowel', sound: 'e as in "bed". In everyday Seoul speech it sounds the same as ㅔ.', ex: ['개', 'dog'] },
  'ㅔ': { name: '에', rr: 'e', kind: 'vowel', sound: 'e as in "bed". Spelled apart from ㅐ, said alike.', ex: ['게', 'crab'] },
  // y-vowels
  'ㅑ': { name: '야', rr: 'ya', kind: 'y-vowel', sound: 'ya as in "yard": a y glide before ㅏ.', ex: ['야구', 'baseball'] },
  'ㅕ': { name: '여', rr: 'yeo', kind: 'y-vowel', sound: 'y + ㅓ, as in "young" with an open mouth.', ex: ['여자', 'woman'] },
  'ㅛ': { name: '요', rr: 'yo', kind: 'y-vowel', sound: 'yo as in "yoga".', ex: ['요리', 'cooking'] },
  'ㅠ': { name: '유', rr: 'yu', kind: 'y-vowel', sound: 'you as in "youth".', ex: ['우유', 'milk'] },
  'ㅒ': { name: '얘', rr: 'yae', kind: 'y-vowel', sound: 'ye as in "yes". Rare.', ex: ['얘기', 'talk, story'] },
  'ㅖ': { name: '예', rr: 'ye', kind: 'y-vowel', sound: 'ye as in "yes". After a consonant it often sounds like ㅔ (시계 [시게]).', ex: ['예뻐요', 'it is pretty'] },
  // w-vowels and ㅢ
  'ㅘ': { name: '와', rr: 'wa', kind: 'w-vowel', sound: 'wa as in "wander": ㅗ + ㅏ said quickly.', ex: ['과자', 'snack'] },
  'ㅙ': { name: '왜', rr: 'wae', kind: 'w-vowel', sound: 'we as in "wet". Sounds like ㅚ and ㅞ.', ex: ['왜', 'why'] },
  'ㅚ': { name: '외', rr: 'oe', kind: 'w-vowel', sound: 'Said "we" as in "wet" in modern speech.', ex: ['회사', 'company'] },
  'ㅝ': { name: '워', rr: 'wo', kind: 'w-vowel', sound: 'wo as in "wonder": ㅜ + ㅓ.', ex: ['뭐', 'what'] },
  'ㅞ': { name: '웨', rr: 'we', kind: 'w-vowel', sound: 'we as in "wet".', ex: ['웨이터', 'waiter'] },
  'ㅟ': { name: '위', rr: 'wi', kind: 'w-vowel', sound: 'wee as in "week": ㅜ + ㅣ.', ex: ['귀', 'ear'] },
  'ㅢ': { name: '의', rr: 'ui', kind: 'w-vowel', sound: 'ㅡ gliding into ㅣ. After a consonant it is said ㅣ (희망 [히망]); the particle 의 is often said 에.', ex: ['의사', 'doctor'] },
  // double finals (겹받침): only one of the two is said before a consonant or at the end
  'ㄳ': { name: '기역시옷', rr: 'k', kind: 'cluster', sound: 'Said ㄱ (k). Before a vowel the ㅅ moves over and is tensed: 넋이 [넉씨].', ex: ['넋', 'soul, spirit'] },
  'ㄵ': { name: '니은지읒', rr: 'n', kind: 'cluster', sound: 'Said ㄴ. Before a vowel the ㅈ moves over: 앉아요 [안자요].', ex: ['앉다', 'to sit'] },
  'ㄶ': { name: '니은히읗', rr: 'n', kind: 'cluster', sound: 'Said ㄴ; the ㅎ makes a following ㄱ ㄷ ㅈ aspirated (많다 [만타]) and goes silent before a vowel (많이 [마니]).', ex: ['많다', 'to be many'] },
  'ㄺ': { name: '리을기역', rr: 'k / l', kind: 'cluster', sound: 'Usually said ㄱ (닭 [닥], 읽다 [익따]); in verbs before ㄱ it is said ㄹ (읽고 [일꼬]).', ex: ['닭', 'chicken'] },
  'ㄻ': { name: '리을미음', rr: 'm', kind: 'cluster', sound: 'Said ㅁ: 삶 [삼], 젊다 [점따].', ex: ['삶', 'life'] },
  'ㄼ': { name: '리을비읍', rr: 'l', kind: 'cluster', sound: 'Usually said ㄹ (여덟 [여덜], 넓다 [널따]); 밟다 is the exception [밥따].', ex: ['여덟', 'eight'] },
  'ㅀ': { name: '리을히읗', rr: 'l', kind: 'cluster', sound: 'Said ㄹ; the ㅎ aspirates a following ㄱ ㄷ ㅈ (싫다 [실타]) and goes silent before a vowel (싫어요 [시러요]).', ex: ['싫다', 'to dislike'] },
  'ㅄ': { name: '비읍시옷', rr: 'p', kind: 'cluster', sound: 'Said ㅂ. Before a vowel the ㅅ moves over and is tensed: 없어요 [업써요].', ex: ['값', 'price'] },
};

// A syllable that shows a letter's sound on its own: consonants with ㅏ, vowels with the silent ㅇ.
export function sampleSyllable(j) {
  if (VOWEL_SET.has(j)) return compose('ㅇ', j);
  if (INITIALS.includes(j)) return compose(j, 'ㅏ');
  return j;
}
