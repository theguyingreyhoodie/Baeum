// Numbers: Sino-Korean (일 이 삼) and native Korean (하나 둘 셋), counters, times, dates and prices —
// a large share of TOPIK I listening questions turn on them.

const SINO_DIGIT = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const NATIVE_ONES = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const NATIVE_ONES_ATTR = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'];
const NATIVE_TENS = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];

function sinoUnder10000(n) {
  let s = '';
  const units = [[1000, '천'], [100, '백'], [10, '십']];
  for (const [u, name] of units) {
    const d = Math.floor(n / u) % 10;
    if (d) s += (d === 1 ? '' : SINO_DIGIT[d]) + name;
  }
  return s + SINO_DIGIT[n % 10];
}

// 15000 → "만 오천", 2027 → "이천이십칠", 0 → "영". Spaces fall between the 만 groups.
export function sino(n, { spaced = true } = {}) {
  n = Math.floor(Math.abs(n));
  if (n === 0) return '영';
  const groups = [];
  const names = ['', '만', '억', '조'];
  let i = 0;
  while (n > 0) { groups.push([n % 10000, names[i]]); n = Math.floor(n / 10000); i++; }
  const parts = [];
  for (let g = groups.length - 1; g >= 0; g--) {
    const [val, name] = groups[g];
    if (!val) continue;
    if (name === '만' && val === 1) parts.push('만');
    else parts.push(sinoUnder10000(val) + name);
  }
  return parts.join(spaced ? ' ' : '');
}

// Native numbers 1–99. attributive: the form before a counter (한 개, 두 명, 스무 살).
export function native(n, attributive = false) {
  if (n < 1 || n > 99) return sino(n);
  const t = Math.floor(n / 10), o = n % 10;
  if (attributive && n === 20) return '스무';
  return NATIVE_TENS[t] + (attributive ? NATIVE_ONES_ATTR[o] : NATIVE_ONES[o]);
}

// Counters: which number system each one takes.
export const COUNTERS = {
  '개': { system: 'native', en: 'things', example: '사과' },
  '명': { system: 'native', en: 'people', example: '사람' },
  '분_people': { system: 'native', en: 'people (polite)', word: '분' },
  '살': { system: 'native', en: 'years of age' },
  '시': { system: 'native', en: "o'clock" },
  '시간': { system: 'native', en: 'hours (duration)' },
  '권': { system: 'native', en: 'books' },
  '장': { system: 'native', en: 'sheets, tickets, photos' },
  '잔': { system: 'native', en: 'cups, glasses' },
  '병': { system: 'native', en: 'bottles' },
  '마리': { system: 'native', en: 'animals' },
  '번_times': { system: 'native', en: 'times (how often)', word: '번' },
  '대': { system: 'native', en: 'cars, machines' },
  '벌': { system: 'native', en: 'clothes' },
  '켤레': { system: 'native', en: 'pairs (shoes, socks)' },
  '송이': { system: 'native', en: 'flowers' },
  '달': { system: 'native', en: 'months (duration)' },
  '분': { system: 'sino', en: 'minutes' },
  '초': { system: 'sino', en: 'seconds' },
  '원': { system: 'sino', en: 'won' },
  '년': { system: 'sino', en: 'years' },
  '월': { system: 'sino', en: 'month (name)' },
  '일': { system: 'sino', en: 'day of the month' },
  '층': { system: 'sino', en: 'floor' },
  '번_number': { system: 'sino', en: 'number (bus, line, question)', word: '번' },
  '호': { system: 'sino', en: 'room number' },
  '인분': { system: 'sino', en: 'servings' },
  '개월': { system: 'sino', en: 'months (duration)' },
  '주일': { system: 'sino', en: 'weeks' },
  '학년': { system: 'sino', en: 'school year' },
  '킬로그램': { system: 'sino', en: 'kilograms' },
  '미터': { system: 'sino', en: 'metres' },
};

const MONTHS = ['', '일월', '이월', '삼월', '사월', '오월', '유월', '칠월', '팔월', '구월', '시월', '십일월', '십이월'];

export function month(m) { return MONTHS[m]; }

// Read a number with a counter: (3, '개') → "세 개", (15000, '원') → "만 오천 원", (6, '월') → "유월".
export function withCounter(n, counterKey) {
  const c = COUNTERS[counterKey];
  const word = c?.word || counterKey;
  if (counterKey === '월') return MONTHS[n] || sino(n) + '월';
  if (!c) return sino(n) + ' ' + word;
  if (c.system === 'native' && n >= 1 && n <= 99) return native(n, true) + ' ' + word;
  return sino(n) + ' ' + word;
}

// 3:30 → "세 시 삼십 분"; 12:00 → "열두 시"; 1:05 → "한 시 오 분". half: 30 → "반".
export function time(h, m = 0, { half = false } = {}) {
  const hour = native(h === 0 ? 12 : h > 12 ? h - 12 : h, true) + ' 시';
  if (!m) return hour;
  if (half && m === 30) return hour + ' 반';
  return hour + ' ' + sino(m) + ' 분';
}

export function date(y, m, d) {
  return `${sino(y, { spaced: false })} 년 ${MONTHS[m]} ${sino(d)} 일`;
}

// 15000 → "만 오천 원"
export function price(n) { return sino(n) + ' 원'; }

// Phone numbers are read digit by digit, 0 as 공: 010-1234 → "공일공 일이삼사"
export function phone(str) {
  return str.split('-').map((g) => [...g].map((d) => (d === '0' ? '공' : SINO_DIGIT[+d])).join('')).join(' ');
}

// Typed answers: compare readings without spaces.
export const sameReading = (a, b) => a.replace(/\s+/g, '') === b.replace(/\s+/g, '');
