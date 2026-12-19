// Engine tests: run with `node --test tests/`
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decompose, compose, toJamo, particle } from '../web/js/lib/hangul.js';
import { pronounce, romanize } from '../web/js/lib/pronounce.js';
import { conjugate, classify, copula, accepted } from '../web/js/lib/conjugate.js';
import { typeKeys } from '../web/js/lib/ime.js';
import { sino, native, withCounter, time, price, phone, date } from '../web/js/lib/numbers.js';

test('hangul compose/decompose', () => {
  assert.deepEqual(decompose('한'), { l: 'ㅎ', v: 'ㅏ', t: 'ㄴ' });
  assert.equal(compose('ㄱ', 'ㅘ', 'ㅇ'), '광');
  assert.equal(compose('ㄷ', 'ㅏ', 'ㄺ'), '닭');
  assert.deepEqual(toJamo('닭'), ['ㄷ', 'ㅏ', 'ㄹ', 'ㄱ']);
  assert.equal(particle('학생', '은', '는'), '은');
  assert.equal(particle('의사', '은', '는'), '는');
});

const SAID = {
  // linking
  '한국어': '한구거', '음악': '으막', '읽어요': '일거요', '앉으세요': '안즈세요', '없어요': '업써요', '값이': '갑씨', '닭이': '달기',
  '젊은': '절믄', '넋이': '넉씨', '있어요': '이써요', '했어요': '해써요', '맛있어요': '마시써요', '꽃이': '꼬치', '부엌에': '부어케',
  '앞에': '아페', '밖에': '바께', '맛없어요': '마덥써요', '겉옷': '거돋',
  // final sounds
  '꽃': '꼳', '부엌': '부억', '있다': '읻따', '닭': '닥', '여덟': '여덜', '값': '갑', '끝나다': '끈나다',
  // clusters before consonants
  '읽다': '익따', '읽고': '일꼬', '닭고기': '닥꼬기', '넓다': '널따', '밟다': '밥따', '앉다': '안따', '젊다': '점따', '맑다': '막따',
  '읽습니다': '익씀니다', '없습니다': '업씀니다',
  // ㅎ
  '좋아요': '조아요', '좋고': '조코', '좋다': '조타', '좋지': '조치', '좋습니다': '조씀니다', '괜찮아요': '괜차나요', '많이': '마니',
  '싫어요': '시러요', '놓는': '논는', '않네': '안네', '앓는': '알른', '축하해요': '추카해요', '생각해요': '생가캐요', '못해요': '모태요',
  '따뜻해요': '따뜨태요', '깨끗하다': '깨끄타다', '입학': '이팍', '급히': '그피', '백화점': '배콰점', '닫히다': '다치다',
  '앉히다': '안치다', '밝히다': '발키다', '넓히다': '널피다', '어떻게': '어떠케', '싫다': '실타', '많다': '만타', '넣어요': '너어요',
  // palatalisation
  '같이': '가치', '굳이': '구지', '밭이': '바치', '끝이': '끄치',
  // nasalisation
  '국물': '궁물', '작년': '장년', '합니다': '함니다', '입니다': '임니다', '있는': '인는', '없는': '엄는', '읽는': '잉는', '십만': '심만',
  '옷만': '온만', '앞문': '암문', '감사합니다': '감사함니다', '고맙습니다': '고맙씀니다', '먹습니다': '먹씀니다',
  // ㄹ
  '심리': '심니', '종로': '종노', '대통령': '대통녕', '음료수': '음뇨수', '정류장': '정뉴장', '국립': '궁닙', '독립': '동닙', '협력': '혐녁',
  '신라': '실라', '연락': '열락', '설날': '설랄', '한류': '할류', '편리': '펼리', '관리': '괄리', '원래': '월래',
  // tensing
  '학교': '학꾜', '식당': '식땅', '학생': '학쌩', '숙제': '숙쩨', '잡지': '잡찌', '옷장': '옫짱', '꽃병': '꼳뼝', '떡볶이': '떡뽀끼',
  '극장': '극짱',
  // vowels
  '가져요': '가저요', '다쳐요': '다처요', '희망': '히망', '의사': '의사', '편의점': '펴니점', '띄어쓰기': '띠어쓰기',
  // word-specific
  '색연필': '생년필', '서울역': '서울력', '식용유': '시굥뉴', '꽃잎': '꼰닙', '문법': '문뻡', '일주일': '일쭈일', '여권': '여꿘', '그럼요': '그럼뇨',
};

test('pronunciation of single words', () => {
  const wrong = [];
  for (const [w, said] of Object.entries(SAID)) {
    const got = pronounce(w).text;
    if (got !== said) wrong.push(`${w}: expected [${said}] got [${got}]`);
  }
  assert.deepEqual(wrong, []);
});

test('pronunciation across words', () => {
  const cases = {
    '갈 거예요': '갈 꺼예요', '먹을 수 있어요': '머글 쑤 이써요', '할게요': '할께요', '알게 됐어요': '알게 돼써요',
    '밥 먹어요': '밤 머거요', '한국 사람': '한국 싸람', '못 가요': '몯 까요', '못 먹어요': '몬 머거요', '못 와요': '모 돠요',
    '못 해요': '모 태요', '몇 월': '며 둴', '몇 시': '멷 씨', '몇 명': '면 명', '집 앞에': '지 바페', '저는 학생이에요': '저는 학쌩이에요',
    '한국 음식을 좋아해요': '한구 금시글 조아해요', '물 한 잔 주세요': '물 한 잔 주세요', '할 일이 많아요': '할 리리 마나요',
  };
  const wrong = [];
  for (const [w, said] of Object.entries(cases)) {
    const got = pronounce(w).text;
    if (got !== said) wrong.push(`${w}: expected [${said}] got [${got}]`);
  }
  assert.deepEqual(wrong, []);
});

test('pronunciation records its rules', () => {
  const r = pronounce('합니다');
  assert.ok(r.rules.some((x) => x.id === 'nasal'));
  assert.deepEqual(r.changed, [true, false, false]);
  assert.ok(pronounce('같이').rules.some((x) => x.id === 'palatal'));
});

test('revised romanization', () => {
  const cases = {
    '안녕하세요': 'annyeonghaseyo', '감사합니다': 'gamsahamnida', '한국어': 'hangugeo', '학교': 'hakgyo', '신라': 'silla',
    '종로': 'jongno', '같이': 'gachi', '좋아요': 'joayo', '서울': 'seoul', '부산': 'busan', '설날': 'seollal', '김치': 'gimchi',
    '떡볶이': 'tteokbokki', '독립문': 'dongnimmun', '왕십리': 'wangsimni', '의사': 'uisa', '희망': 'huimang',
  };
  const wrong = [];
  for (const [w, rr] of Object.entries(cases)) { const got = romanize(w); if (got !== rr) wrong.push(`${w}: ${rr} ≠ ${got}`); }
  assert.deepEqual(wrong, []);
});

test('romanization by syllable, for beginners', () => {
  const cases = {
    '아기': 'a-gi', '나무': 'na-mu', '가방': 'ga-bang', '감사합니다': 'gam-sa-ham-ni-da', '한국어': 'han-gu-geo',
    '신라': 'sil-la', '빨리': 'ppal-li', '음악': 'eu-mak', '오이': 'o-i', '저는 학생이에요.': 'jeo-neun hak-saeng-i-e-yo.',
  };
  const wrong = [];
  for (const [w, rr] of Object.entries(cases)) { const got = romanize(w, { syllables: true }); if (got !== rr) wrong.push(`${w}: ${rr} ≠ ${got}`); }
  assert.deepEqual(wrong, []);
  assert.equal(romanize('아기'), 'agi'); // the default stays unbroken
});

const CONJ = [
  // [dict, pos, irr, ending, expected]
  ['가다', 'v', undefined, 'present', '가요'], ['오다', 'v', undefined, 'present', '와요'], ['보다', 'v', undefined, 'present', '봐요'],
  ['주다', 'v', undefined, 'present', '줘요'], ['마시다', 'v', undefined, 'present', '마셔요'], ['배우다', 'v', undefined, 'present', '배워요'],
  ['되다', 'v', undefined, 'present', '돼요'], ['쉬다', 'v', undefined, 'present', '쉬어요'], ['서다', 'v', undefined, 'present', '서요'],
  ['켜다', 'v', undefined, 'present', '켜요'], ['보내다', 'v', undefined, 'present', '보내요'], ['기다리다', 'v', undefined, 'present', '기다려요'],
  ['가르치다', 'v', undefined, 'present', '가르쳐요'], ['먹다', 'v', undefined, 'present', '먹어요'], ['읽다', 'v', undefined, 'present', '읽어요'],
  ['앉다', 'v', undefined, 'present', '앉아요'], ['좋다', 'a', undefined, 'present', '좋아요'], ['괜찮다', 'a', undefined, 'present', '괜찮아요'],
  ['있다', 'v', undefined, 'present', '있어요'], ['입다', 'v', undefined, 'present', '입어요'], ['좁다', 'a', undefined, 'present', '좁아요'],
  ['닫다', 'v', undefined, 'present', '닫아요'], ['받다', 'v', undefined, 'present', '받아요'], ['씻다', 'v', undefined, 'present', '씻어요'],
  ['웃다', 'v', undefined, 'present', '웃어요'], ['하다', 'v', undefined, 'present', '해요'], ['공부하다', 'v', undefined, 'present', '공부해요'],
  ['쓰다', 'v', undefined, 'present', '써요'], ['크다', 'a', undefined, 'present', '커요'], ['바쁘다', 'a', undefined, 'present', '바빠요'],
  ['예쁘다', 'a', undefined, 'present', '예뻐요'], ['아프다', 'a', undefined, 'present', '아파요'], ['슬프다', 'a', undefined, 'present', '슬퍼요'],
  ['모르다', 'v', undefined, 'present', '몰라요'], ['부르다', 'v', undefined, 'present', '불러요'], ['빠르다', 'a', undefined, 'present', '빨라요'],
  ['다르다', 'a', undefined, 'present', '달라요'], ['서두르다', 'v', undefined, 'present', '서둘러요'], ['따르다', 'v', undefined, 'present', '따라요'],
  ['덥다', 'a', undefined, 'present', '더워요'], ['춥다', 'a', undefined, 'present', '추워요'], ['돕다', 'v', undefined, 'present', '도와요'],
  ['가깝다', 'a', undefined, 'present', '가까워요'], ['아름답다', 'a', undefined, 'present', '아름다워요'], ['눕다', 'v', undefined, 'present', '누워요'],
  ['듣다', 'v', undefined, 'present', '들어요'], ['걷다', 'v', undefined, 'present', '걸어요'], ['묻다', 'v', undefined, 'present', '물어요'],
  ['낫다', 'v', undefined, 'present', '나아요'], ['짓다', 'v', undefined, 'present', '지어요'], ['그렇다', 'a', undefined, 'present', '그래요'],
  ['어떻다', 'a', undefined, 'present', '어때요'], ['빨갛다', 'a', undefined, 'present', '빨개요'], ['하얗다', 'a', undefined, 'present', '하얘요'],
  ['살다', 'v', undefined, 'present', '살아요'], ['만들다', 'v', undefined, 'present', '만들어요'], ['알다', 'v', undefined, 'present', '알아요'],
  // past
  ['가다', 'v', undefined, 'past', '갔어요'], ['먹다', 'v', undefined, 'past', '먹었어요'], ['하다', 'v', undefined, 'past', '했어요'],
  ['보다', 'v', undefined, 'past', '봤어요'], ['마시다', 'v', undefined, 'past', '마셨어요'], ['모르다', 'v', undefined, 'past', '몰랐어요'],
  ['그렇다', 'a', undefined, 'past', '그랬어요'], ['덥다', 'a', undefined, 'past', '더웠어요'], ['듣다', 'v', undefined, 'past', '들었어요'],
  ['쉬다', 'v', undefined, 'past', '쉬었어요'], ['되다', 'v', undefined, 'past', '됐어요'], ['쓰다', 'v', undefined, 'past', '썼어요'],
  // formal
  ['가다', 'v', undefined, 'formal', '갑니다'], ['먹다', 'v', undefined, 'formal', '먹습니다'], ['살다', 'v', undefined, 'formal', '삽니다'],
  ['만들다', 'v', undefined, 'formal', '만듭니다'], ['덥다', 'a', undefined, 'formal', '덥습니다'], ['모르다', 'v', undefined, 'formal', '모릅니다'],
  ['하다', 'v', undefined, 'formal', '합니다'], ['가다', 'v', undefined, 'formal-q', '갑니까'], ['먹다', 'v', undefined, 'formal-past', '먹었습니다'],
  // (으) endings
  ['가다', 'v', undefined, 'future', '갈 거예요'], ['먹다', 'v', undefined, 'future', '먹을 거예요'], ['살다', 'v', undefined, 'future', '살 거예요'],
  ['듣다', 'v', undefined, 'future', '들을 거예요'], ['돕다', 'v', undefined, 'future', '도울 거예요'], ['짓다', 'v', undefined, 'future', '지을 거예요'],
  ['하다', 'v', undefined, 'future', '할 거예요'], ['춥다', 'a', undefined, 'future', '추울 거예요'],
  ['가다', 'v', undefined, 'please', '가세요'], ['읽다', 'v', undefined, 'please', '읽으세요'], ['살다', 'v', undefined, 'please', '사세요'],
  ['만들다', 'v', undefined, 'please', '만드세요'], ['듣다', 'v', undefined, 'please', '들으세요'], ['돕다', 'v', undefined, 'please', '도우세요'],
  ['먹다', 'v', undefined, 'please', '드세요'], ['자다', 'v', undefined, 'please', '주무세요'], ['앉다', 'v', undefined, 'please', '앉으세요'],
  ['가다', 'v', undefined, 'hon-past', '가셨어요'], ['살다', 'v', undefined, 'hon-past', '사셨어요'], ['읽다', 'v', undefined, 'hon-past', '읽으셨어요'],
  ['먹다', 'v', undefined, 'can', '먹을 수 있어요'], ['가다', 'v', undefined, 'cannot', '갈 수 없어요'], ['만들다', 'v', undefined, 'can', '만들 수 있어요'],
  ['가다', 'v', undefined, 'shall', '갈까요?'], ['먹다', 'v', undefined, 'shall', '먹을까요?'], ['살다', 'v', undefined, 'shall', '살까요?'],
  ['가다', 'v', undefined, 'lets', '갑시다'], ['먹다', 'v', undefined, 'lets', '먹읍시다'], ['만들다', 'v', undefined, 'lets', '만듭시다'],
  ['듣다', 'v', undefined, 'lets', '들읍시다'], ['돕다', 'v', undefined, 'lets', '도웁시다'],
  ['하다', 'v', undefined, 'will', '할게요'], ['먹다', 'v', undefined, 'will', '먹을게요'],
  ['먹다', 'v', undefined, 'if', '먹으면'], ['가다', 'v', undefined, 'if', '가면'], ['살다', 'v', undefined, 'if', '살면'], ['덥다', 'a', undefined, 'if', '더우면'],
  ['그렇다', 'a', undefined, 'if', '그러면'], ['듣다', 'v', undefined, 'if', '들으면'], ['낫다', 'v', undefined, 'if', '나으면'],
  ['가다', 'v', undefined, 'because', '가니까'], ['살다', 'v', undefined, 'because', '사니까'], ['먹다', 'v', undefined, 'because', '먹으니까'],
  ['춥다', 'a', undefined, 'because', '추우니까'],
  ['먹다', 'v', undefined, 'to-go', '먹으러 가요'], ['보다', 'v', undefined, 'to-go', '보러 가요'], ['놀다', 'v', undefined, 'to-go', '놀러 가요'],
  ['먹다', 'v', undefined, 'intend', '먹으려고 해요'], ['살다', 'v', undefined, 'intend', '살려고 해요'],
  ['먹다', 'v', undefined, 'while', '먹으면서'], ['걷다', 'v', undefined, 'while', '걸으면서'],
  ['먹다', 'v', undefined, 'after', '먹은 후에'], ['가다', 'v', undefined, 'after', '간 후에'], ['만들다', 'v', undefined, 'after', '만든 후에'],
  ['가다', 'v', undefined, 'experience', '간 적이 있어요'], ['듣다', 'v', undefined, 'experience', '들은 적이 있어요'],
  ['먹다', 'v', undefined, 'when', '먹을 때'], ['춥다', 'a', undefined, 'when', '추울 때'],
  ['먹다', 'v', undefined, 'mustnot', '먹으면 안 돼요'],
  // 아/어 endings
  ['가다', 'v', undefined, 'must', '가야 해요'], ['먹다', 'v', undefined, 'must', '먹어야 해요'], ['하다', 'v', undefined, 'must', '해야 해요'],
  ['먹다', 'v', undefined, 'may', '먹어도 돼요'], ['돕다', 'v', undefined, 'for-me', '도와 주세요'], ['보다', 'v', undefined, 'try', '봐 보세요'],
  ['먹다', 'v', undefined, 'tried', '먹어 봤어요'], ['춥다', 'a', undefined, 'so', '추워서'], ['가다', 'v', undefined, 'so', '가서'],
  ['모르다', 'v', undefined, 'so', '몰라서'],
  // plain endings
  ['먹다', 'v', undefined, 'and', '먹고'], ['살다', 'v', undefined, 'and', '살고'], ['크다', 'a', undefined, 'but', '크지만'],
  ['먹다', 'v', undefined, 'want', '먹고 싶어요'], ['살다', 'v', undefined, 'want', '살고 싶어요'], ['먹다', 'v', undefined, 'progressive', '먹고 있어요'],
  ['가다', 'v', undefined, 'neg', '가지 않아요'], ['가다', 'v', undefined, 'dont', '가지 마세요'], ['먹다', 'v', undefined, 'before', '먹기 전에'],
  ['덥다', 'a', undefined, 'wow', '덥네요'], ['살다', 'v', undefined, 'wow', '사네요'], ['길다', 'a', undefined, 'wow', '기네요'],
  ['먹다', 'v', undefined, 'right', '먹지요'], ['먹다', 'v', undefined, 'will-guess', '먹겠어요'],
  // modifiers
  ['먹다', 'v', undefined, 'mod-now', '먹는'], ['살다', 'v', undefined, 'mod-now', '사는'], ['크다', 'a', undefined, 'mod-now', '큰'],
  ['작다', 'a', undefined, 'mod-now', '작은'], ['덥다', 'a', undefined, 'mod-now', '더운'], ['길다', 'a', undefined, 'mod-now', '긴'],
  ['다르다', 'a', undefined, 'mod-now', '다른'], ['그렇다', 'a', undefined, 'mod-now', '그런'], ['맛있다', 'a', undefined, 'mod-now', '맛있는'],
  ['재미없다', 'a', undefined, 'mod-now', '재미없는'], ['좋다', 'a', undefined, 'mod-now', '좋은'],
  ['먹다', 'v', undefined, 'mod-past', '먹은'], ['만들다', 'v', undefined, 'mod-past', '만든'], ['가다', 'v', undefined, 'mod-future', '갈'],
  ['먹다', 'v', undefined, 'background', '먹는데요'], ['덥다', 'a', undefined, 'background', '더운데요'], ['살다', 'v', undefined, 'background', '사는데요'],
  // explicit lexical class
  ['묻다', 'v', '', 'present', '묻어요'],
];

test('conjugation', () => {
  const wrong = [];
  for (const [d, p, i, e, want] of CONJ) {
    const got = conjugate(d, e, p, i);
    if (got !== want) wrong.push(`${d} + ${e}: expected ${want}, got ${got}`);
  }
  assert.deepEqual(wrong, []);
});

test('conjugation classes and extras', () => {
  assert.equal(classify('공부하다'), 'hada');
  assert.equal(classify('덥다', 'a'), 'ㅂ');
  assert.equal(classify('입다', 'v'), 'regular');
  assert.equal(classify('모르다'), '르');
  assert.equal(copula('학생'), '학생이에요');
  assert.equal(copula('의사'), '의사예요');
  assert.equal(copula('의사', 'neg'), '의사가 아니에요');
  assert.equal(copula('학생', 'past'), '학생이었어요');
  assert.ok(accepted('먹다', 'please', 'v').includes('먹으세요'));
  assert.ok(accepted('먹다', 'right', 'v').includes('먹죠'));
});

test('2-beolsik keyboard', () => {
  assert.equal(typeKeys('dkssudgktpdy'), '안녕하세요');
  assert.equal(typeKeys('rkatkgkqslek'), '감사합니다');
  assert.equal(typeKeys('gksrnrdj'), '한국어');
  assert.equal(typeKeys('ekfrk'), '달가');
  assert.equal(typeKeys('dlfrdj'), '읽어');
  assert.equal(typeKeys('dhk'), '와');
  assert.equal(typeKeys('dnjs'), '원');
  assert.equal(typeKeys('Tkf'), '쌀');
  assert.equal(typeKeys('rr'), 'ㄱㄱ');
  assert.equal(typeKeys('Rk'), '까');
  assert.equal(typeKeys('rkqt'), '값');
  assert.equal(typeKeys('rkqtdl'), '값이');
  assert.equal(typeKeys('rkqtl'), '갑시');
  assert.equal(typeKeys('gks\b'), '하');
  assert.equal(typeKeys('gks\b\b'), 'ㅎ');
  assert.equal(typeKeys('dhk\b'), '오');
  assert.equal(typeKeys('wjsms gkrtoddlqslek.'), '저는 학생입니다.');
  assert.equal(typeKeys('Qkd'), '빵');
  assert.equal(typeKeys('ehdtod'), '동생');
  assert.equal(typeKeys('dml'), '의');
});

test('numbers', () => {
  assert.equal(sino(15000), '만 오천');
  assert.equal(sino(2027), '이천이십칠');
  assert.equal(sino(110000), '십일만');
  assert.equal(sino(100000000), '일억');
  assert.equal(sino(10), '십');
  assert.equal(sino(16), '십육');
  assert.equal(native(1, true), '한');
  assert.equal(native(20, true), '스무');
  assert.equal(native(21, true), '스물한');
  assert.equal(native(34), '서른넷');
  assert.equal(withCounter(3, '개'), '세 개');
  assert.equal(withCounter(6, '월'), '유월');
  assert.equal(withCounter(10, '월'), '시월');
  assert.equal(withCounter(25, '살'), '스물다섯 살');
  assert.equal(withCounter(3, '층'), '삼 층');
  assert.equal(time(3, 30), '세 시 삼십 분');
  assert.equal(time(12, 0), '열두 시');
  assert.equal(time(1, 5), '한 시 오 분');
  assert.equal(price(3500), '삼천오백 원');
  assert.equal(price(12000), '만 이천 원');
  assert.equal(phone('010-1234-5678'), '공일공 일이삼사 오육칠팔');
  assert.equal(date(2027, 3, 18), '이천이십칠 년 삼월 십팔 일');
});
